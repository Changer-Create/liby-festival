-- Isolated relay for the web console. No access to the existing competition tables.
-- Apply once as an administrator. Only the Edge Function can call the RPC.
create schema stage_mobile;
revoke all on schema stage_mobile from public, anon, authenticated;
grant usage on schema stage_mobile to service_role;

create table stage_mobile.rooms (
  id text primary key,
  owner_hash text not null,
  creator_hash text not null,
  touched timestamptz not null default now(),
  serial bigint not null default 0
);
create index stage_mobile_last_seen on stage_mobile.rooms(touched);
create table stage_mobile.channels (
  room text not null references stage_mobile.rooms(id) on delete cascade,
  cap text not null,
  etag text not null,
  envelope text not null,
  primary key(room,cap)
);
create table stage_mobile.tickets (
  room text not null,
  cap text not null,
  nonce text not null,
  created timestamptz not null default now(),
  payload text not null,
  receipt text,
  primary key(room,nonce),
  foreign key(room,cap) references stage_mobile.channels(room,cap) on delete cascade
);
create index stage_mobile_by_channel on stage_mobile.tickets(room,cap);
create index stage_mobile_pending on stage_mobile.tickets(room,created) where receipt is null;
create index stage_mobile_ticket_time on stage_mobile.tickets(created);

alter table stage_mobile.rooms enable row level security;
alter table stage_mobile.channels enable row level security;
alter table stage_mobile.tickets enable row level security;
revoke all on all tables in schema stage_mobile from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema stage_mobile to service_role;

create function public.stage_mobile_exchange(packet jsonb)
returns jsonb language plpgsql security invoker set search_path = ''
as $stage$
declare
  action text := packet->>'op';
  rid text := packet->>'room';
  channel_key text := packet->>'cap';
  request_id text := packet->>'id';
  host_hash text := packet->>'owner';
  epoch bigint;
  head stage_mobile.rooms%rowtype;
  ch stage_mobile.channels%rowtype;
  ticket stage_mobile.tickets%rowtype;
  messages jsonb;
  response jsonb;
begin
  if rid is null or rid !~ '^[0-9a-f]{32}$' then return '{"error":"invalid"}'::jsonb; end if;
  if action in ('open','sync','close') then
    if host_hash is null or host_hash !~ '^[0-9a-f]{64}$' then return '{"error":"invalid"}'::jsonb; end if;
    if action = 'open' then
      -- The browser creates an unguessable id and a separate private owner key.
      perform pg_catalog.pg_advisory_xact_lock(147152103, 29417);
      delete from stage_mobile.rooms where touched < now() - interval '30 minutes';
      if not exists(select 1 from stage_mobile.rooms where id=rid) then
        if (select count(*) from stage_mobile.rooms where creator_hash=packet->>'creator') >= 16
         or (select count(*) from stage_mobile.rooms) >= 200 then
          return '{"error":"busy"}'::jsonb;
        end if;
        insert into stage_mobile.rooms(id,owner_hash,creator_hash) values(rid,host_hash,packet->>'creator');
      end if;
    end if;
    select * into head from stage_mobile.rooms where id=rid and owner_hash=host_hash for update;
    if not found then return '{"error":"closed"}'::jsonb; end if;
    if action = 'close' or head.touched < now() - interval '30 minutes' then
      delete from stage_mobile.rooms where id=rid;
      return case when action='close' then '{"ok":true}'::jsonb else '{"error":"closed"}'::jsonb end;
    end if;
    epoch := (packet->>'serial')::bigint;
    if epoch is null or epoch <= head.serial then return '{"error":"stale"}'::jsonb; end if;
    update stage_mobile.rooms set serial=epoch,touched=now() where id=rid;
    -- Rotation/closure removes the old channel and its pending requests in the same transaction.
    if packet ? 'keep' then
      delete from stage_mobile.channels c where c.room=rid and not ((packet->'keep') ? c.cap);
    end if;
    insert into stage_mobile.channels(room,cap,etag,envelope)
      select rid, x.cap, x.etag, x.box from jsonb_to_recordset(packet->'updates') as x(cap text,etag text,box text)
      on conflict(room,cap) do update set etag=excluded.etag,envelope=excluded.envelope;
    update stage_mobile.tickets t set receipt=x.box,payload=''
      from jsonb_to_recordset(packet->'acks') as x(id text,cap text,box text)
      where t.room=rid and t.nonce=x.id and t.cap=x.cap and t.receipt is null;
    delete from stage_mobile.tickets where room=rid and created < now() - interval '90 seconds';
    if random() < 0.02 then
      delete from stage_mobile.rooms where touched < now() - interval '30 minutes' and id<>rid;
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('id',q.nonce,'cap',q.cap,'box',q.payload) order by q.created,q.nonce),'[]'::jsonb)
      into messages from (
        select nonce,cap,payload,created from stage_mobile.tickets
          where room=rid and receipt is null and created > now() - interval '18 seconds'
          order by created,nonce limit 100
      ) q;
    return jsonb_build_object('items',messages);
  end if;

  if action not in ('read','submit','wait') or channel_key is null then return '{"error":"invalid"}'::jsonb; end if;
  select * into head from stage_mobile.rooms where id=rid;
  if not found then return '{"error":"closed"}'::jsonb; end if;
  if head.touched < now() - interval '25 seconds' then return '{"error":"offline"}'::jsonb; end if;
  select * into ch from stage_mobile.channels where room=rid and cap=channel_key;
  if not found then return '{"error":"closed"}'::jsonb; end if;
  if action='read' and ch.etag=packet->>'etag' then return '{"same":true}'::jsonb; end if;
  response := jsonb_build_object('etag',ch.etag,'box',ch.envelope);
  if action = 'read' then return response; end if;
  if request_id is null or request_id !~ '^[0-9a-f]{32}$' then return '{"error":"invalid"}'::jsonb; end if;
  if action = 'submit' then
    if (select count(*) from stage_mobile.tickets where room=rid) >= 2000
       and not exists(select 1 from stage_mobile.tickets where room=rid and nonce=request_id)
       then return '{"error":"busy"}'::jsonb; end if;
    insert into stage_mobile.tickets(room,cap,nonce,payload) values(rid,channel_key,request_id,packet->>'box')
      on conflict(room,nonce) do nothing;
  end if;
  select * into ticket from stage_mobile.tickets where room=rid and nonce=request_id and cap=channel_key;
  if not found then return '{"error":"missing"}'::jsonb; end if;
  if ticket.receipt is not null then
    -- Read the projection from the same or a newer committed exchange as this receipt.
    select * into ch from stage_mobile.channels where room=rid and cap=channel_key;
    if not found then return '{"error":"closed"}'::jsonb; end if;
    return jsonb_build_object('etag',ch.etag,'box',ch.envelope,'receipt',ticket.receipt);
  end if;
  if ticket.created <= now() - interval '18 seconds' then return '{"error":"expired"}'::jsonb; end if;
  return '{"pending":true}'::jsonb;
end;
$stage$;
revoke all on function public.stage_mobile_exchange(jsonb) from public, anon, authenticated;
grant execute on function public.stage_mobile_exchange(jsonb) to service_role;

-- Explicitly keep browser roles out, including after later grant changes.
create policy no_direct_clients on stage_mobile.rooms
  as restrictive for all to anon, authenticated using (false) with check (false);
create policy no_direct_clients on stage_mobile.channels
  as restrictive for all to anon, authenticated using (false) with check (false);
create policy no_direct_clients on stage_mobile.tickets
  as restrictive for all to anon, authenticated using (false) with check (false);
