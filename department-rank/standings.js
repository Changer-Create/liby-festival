const tiers = ['A', 'B', 'C'];
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const round = points => Math.round((points + Number.EPSILON) * 100) / 100;
const sumPoints = rows => round(rows.reduce((sum, row) => sum + (row.points ?? 0), 0));
const valueText = value => value === 0 ? '暂无' : number.format(value);
const pointsText = points => points === null || points === 0 ? '暂无' : `${number.format(points)} 分`;
const entry = (label, points = null) => ({ label, points });

// 2026-12-16：本批确认赛果。按队伍、按已纳入榜单的一级部门各记一次；奖牌分与有效完赛分叠加。
const confirmedFinishes = [
  ["足球","飞鹰队","金牌",["数智中心","生产管理中心"]],
  ["足球","闪电队","银牌",["生产管理中心","数智中心"]],
  ["足球","绿茵队","铜牌",["数智中心","经营管理部"]],
  ["足球","星火队",null,["中台计划部"]],
  ["篮球","赢销队","金牌",["数智中心","销售总公司","赢胜策划部","营销经营管理部"]],
  ["篮球","追风少年队","银牌",["数智中心","营销经营管理部"]],
  ["篮球","立网联队","铜牌",["采购管理部"]]
];
const medals = new Map([['金牌', 5], ['银牌', 3], ['铜牌', 2]]);
const sportMaximum = 20;

function sportEntries(department) {
  const scores = new Map([...Array.from(medals.keys(), label => [label, 0]), ['完赛', 0]]);
  for (const [, , medal, departments] of confirmedFinishes) {
    if (!departments.includes(department)) continue;
    if (medal) scores.set(medal, scores.get(medal) + medals.get(medal));
    scores.set('完赛', scores.get('完赛') + 1);
  }
  const items = [...scores].map(([label, points]) => entry(label, points || null));
  const excess = sumPoints(items) - sportMaximum;
  if (excess > 0) items.push(entry('超出上限的积分', -excess));
  return items;
}

function calculateScore(input, tier) {
  const { name, headcount, activated, unactivated, registered, performers, shows } = input;
  const covered = activated + unactivated;
  const activationRate = covered ? activated / covered : null;
  const registrationRate = registered / headcount;
  const performerRate = performers / headcount;
  const activityItems = [
    entry('动员会'),
    entry('报名接龙'),
    entry('麒麟战纪激活', activationRate === null ? null : round(5 * activationRate)),
    entry('观演到场', 15),
    entry('赛事报名', registrationRate >= 0.15 ? 10 : null),
    entry('每日素材'),
    entry('转发战报')
  ];
  const talentItems = [
    entry('贡献节目', Math.min(12, shows * 3)),
    entry('参与广度', performerRate >= 0.05 ? 10 : null),
    entry('节目评级', shows > 0 ? 8 : null)
  ];
  const dimensions = [
    { name: '部门活力', maximum: 50, items: activityItems },
    { name: '多才多艺', maximum: 30, items: talentItems },
    { name: '永做第一', maximum: sportMaximum, items: sportEntries(name) }
  ];
  const total = sumPoints(dimensions.flatMap(dimension => dimension.items));
  return { name, tier, dimensions, total };
}

function rankDepartments(tier) {
  const ordered = scoreData[tier].map(input => calculateScore(input, tier)).sort((a, b) => b.total - a.total);
  let rank = 0;
  return ordered.map((department, index) => {
    if (index === 0 || department.total !== ordered[index - 1].total) rank = index + 1;
    return { ...department, rank };
  });
}

const byTier = Object.fromEntries(tiers.map(tier => [tier, rankDepartments(tier)]));

const podium = document.querySelector('#podium');
const podiumSlideTemplate = document.querySelector('#podium-slide');
const podiumTemplate = document.querySelector('#podium-card');
const podiumEntryTemplate = document.querySelector('#podium-entry');
const tierTableTemplate = document.querySelector('#tier-table');
const rowTemplate = document.querySelector('#standing-row');
const dialog = document.querySelector('.score-dialog');

function breakdown(title, subtotal, items) {
  const section = document.createElement('section');
  section.className = 'breakdown';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const badge = document.createElement('span');
  badge.textContent = subtotal;
  heading.append(badge);
  const list = document.createElement('dl');
  for (const { label, points } of items) {
    const term = document.createElement('dt');
    term.textContent = label;
    const value = document.createElement('dd');
    value.textContent = pointsText(points);
    list.append(term, value);
  }
  section.append(heading, list);
  return section;
}

function openDetail(department) {
  const { name, tier, rank, total, dimensions } = department;
  document.querySelector('#detail-name').textContent = name;
  document.querySelector('#detail-position').textContent = `${tier}档 · 第${rank}名`;
  document.querySelector('#detail-total').textContent = pointsText(total);

  const cards = dimensions.map(({ name, maximum, items }) => {
    const points = sumPoints(items);
    const subtotal = points === 0 ? '暂无' : `${number.format(points)} / ${maximum}`;
    return breakdown(name, subtotal, items);
  });
  const additional = breakdown('额外加扣分', '暂无', [entry('额外加分'), entry('保底扣分')]);
  document.querySelector('#breakdowns').replaceChildren(...cards, additional);
  dialog.showModal();
  dialog.querySelector('.detail-panel').scrollTop = 0;
}

function attachDepartment(button, department) {
  button.textContent = department.name;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openDetail(department));
}

for (const tier of tiers) {
  const slide = podiumSlideTemplate.content.firstElementChild.cloneNode(true);
  slide.id = `podium-${tier}`;
  slide.setAttribute('aria-label', `${tier}档前三名`);
  const medals = slide.querySelector('.podium');
  for (const rank of [1, 2, 3]) {
    const departments = byTier[tier].filter(department => department.rank === rank);
    if (!departments.length) continue;

    const card = podiumTemplate.content.firstElementChild.cloneNode(true);
    card.dataset.rank = rank;
    const place = card.querySelector('.place');
    place.textContent = String(rank).padStart(2, '0');
    place.setAttribute('aria-label', `第${rank}名`);
    const entries = card.querySelector('.podium-entries');
    for (const department of departments) {
      const item = podiumEntryTemplate.content.firstElementChild.cloneNode(true);
      const link = item.querySelector('.department-link');
      link.style.setProperty('--department-length', Array.from(department.name).length);
      attachDepartment(link, department);
      item.querySelector('.podium-score').textContent = valueText(department.total);
      item.querySelector('.podium-points small').hidden = department.total === 0;
      entries.append(item);
    }
    medals.append(card);
  }
  podium.append(slide);
}

const tierButtons = [...document.querySelectorAll('.podium-nav button')];
const activeSlideIndex = () => Math.round(podium.scrollLeft / podium.clientWidth);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function goToSlide(index) {
  if (index < 0 || index >= tiers.length) return;
  podium.scrollTo({ left: index * podium.clientWidth, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

tierButtons.forEach((button, index) => {
  button.addEventListener('click', () => goToSlide(index));
});

podium.addEventListener('scroll', () => {
  const active = activeSlideIndex();
  tierButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(active === index)));
}, { passive: true });

podium.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  goToSlide(activeSlideIndex() + (event.key === 'ArrowRight' ? 1 : -1));
});

const tables = document.querySelector('#tier-tables');
for (const tier of tiers) {
  const section = tierTableTemplate.content.firstElementChild.cloneNode(true);
  const title = section.querySelector('h3');
  title.id = `tier-${tier}-title`;
  title.textContent = `${tier}档积分榜`;
  section.setAttribute('aria-labelledby', title.id);
  section.querySelector('table').setAttribute('aria-labelledby', title.id);
  const body = section.querySelector('tbody');
  for (const department of byTier[tier]) {
    const row = rowTemplate.content.firstElementChild.cloneNode(true);
    if (department.rank <= 3) row.dataset.rank = department.rank;
    row.querySelector('.rank').textContent = department.rank;
    attachDepartment(row.querySelector('.department-link'), department);
    row.querySelector('.row-points').textContent = pointsText(department.total);
    body.append(row);
  }
  tables.append(section);
}
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
