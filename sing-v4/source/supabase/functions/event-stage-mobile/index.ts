// An anonymous scanner has a single opaque capability. Only the creating browser
// knows the independent room owner key. Never log headers, credentials or packets.
const origin = "https://changer-create.github.io"
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Max-Age": "3600",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
  "Vary": "Origin",
}
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers })
const short = (s: unknown) => typeof s === "string" && /^[0-9a-f]{32}$/.test(s)
const long = (s: unknown) => typeof s === "string" && /^[0-9a-f]{64}$/.test(s)
const box = (s: unknown, max: number) =>
  typeof s === "string" && s.length >= 40 && s.length <= max && /^[a-zA-Z0-9+/]+={0,2}$/.test(s)
async function digest(s: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))
  return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("")
}
async function read(req: Request) {
  const max = 4 * 1024 * 1024
  if (Number(req.headers.get("content-length")) > max || !req.body) throw Error()
  const stream = req.body.getReader()
  const decoder = new TextDecoder()
  let size = 0, text = ""
  for (;;) {
    const part = await stream.read()
    if (part.done) break
    size += part.value.byteLength
    if (size > max) { await stream.cancel(); throw Error() }
    text += decoder.decode(part.value, {stream:true})
  }
  return JSON.parse(text + decoder.decode())
}
async function authorize(req: Request) {
  const data = await read(req)
  const {op, room, cap, id, etag} = data
  if (!short(room)) throw Error()
  if (op === "read" || op === "submit" || op === "wait") {
    if (!long(cap)) throw Error()
    if (op === "read") return {op, room, cap, etag:short(etag) ? etag : ""}
    if (!short(id) || (op === "submit" && !box(data.box, 2048))) throw Error()
    return {op, room, cap, id, box:op === "submit" ? data.box : undefined}
  }
  if (!["open", "sync", "close"].includes(op) || !long(data.owner)) throw Error()
  const owner = await digest("stage/owner/" + room + "/" + data.owner)
  if (op === "close") return {op, room, owner}
  const {serial, keep, updates, acks} = data
  if (!Number.isSafeInteger(serial) || serial < 1 ||
    !Array.isArray(keep) || keep.length > 1024 || !keep.every(long) ||
    !Array.isArray(updates) || updates.length > keep.length ||
    !Array.isArray(acks) || acks.length > 150) throw Error()
  const valid = new Set(keep)
  if (valid.size !== keep.length) throw Error()
  const updated = new Set<string>()
  const views = updates.map(({cap, etag, box:body}) => {
    if (!valid.has(cap) || updated.has(cap) || !short(etag) || !box(body, 65536)) throw Error()
    updated.add(cap)
    return {cap, etag, box:body}
  })
  const replies = acks.map(({id, cap, box:body}) => {
    if (!short(id) || !long(cap) || !box(body, 2048)) throw Error()
    return {id, cap, box:body}
  })
  // Group creation is bounded independently of the number of phones on a venue Wi-Fi.
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
  const creator = op === "open" ? await digest("stage/open/" + new Date().toISOString().slice(0,10) + "/" + ip) : undefined
  return {op, room, owner, serial, keep, updates:views, acks:replies, creator}
}
Deno.serve(async (req: Request) => {
  if (req.headers.get("origin") !== origin) return json({error:"invalid"}, 403)
  if (req.method === "OPTIONS") return new Response(null, {status:204, headers})
  if (req.method !== "POST" || !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") || "")) {
    return json({error:"invalid"}, 400)
  }
  let packet
  try { packet = await authorize(req) } catch { return json({error:"invalid"}, 400) }
  try {
    const url = Deno.env.get("SUPABASE_URL")
    const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ||
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    if (!url || !secret) throw Error()
    const auth: Record<string, string> = {apikey: secret, "Content-Type": "application/json"}
    if (!secret.startsWith("sb_secret_")) auth.Authorization = "Bearer " + secret
    const result = await fetch(url + "/rest/v1/rpc/stage_mobile_exchange", {
      method:"POST", headers:auth, body:JSON.stringify({packet}), signal:AbortSignal.timeout(6500),
    })
    if (!result.ok) { await result.body?.cancel(); throw Error() }
    return json(await result.json())
  } catch { return json({error:"service"}, 503) }
})
