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
  ["篮球","立网联队","铜牌",["采购管理部"]],
  ["王者荣耀","我爸给我打电话了","金牌",["液洗品类事业部","销售总公司","零售事业部"]],
  // 亚军的报名归属为厦门立豆高，未纳入当前部门榜；保留赛果，不为其他部门计分。
  ["王者荣耀","厦门立豆高","银牌",[]],
  ["王者荣耀","有请下一队","铜牌",["数智中心","财务管理部"]]
];
// 已核对到榜单部门的参赛名单补计完赛分。跨部门组队各部门各计一次。
const additionalFinishes = [
  ["王者线上初赛","销售总公司",null,["销售总公司"]],
  ["王者线下初赛","绝对野区入侵",null,["销售总公司"]],
  ["王者线下初赛","心之刚",null,["数智中心","赢胜策划部","零售事业部"]],
  ["王者线下初赛","芳村AG超会玩",null,["人力资源经营管理部"]],
  ["王者线下初赛","银河火箭护卫队",null,["数智中心"]],
  ["王者线下初赛","水晶拆迁办",null,["财务管理部","销售总公司"]],
  ["王者线下初赛","广州LBG",null,["创新研发中心","生产管理中心","综合管理部","财务管理部"]],
  ["王者线下初赛","AUV",null,["财务管理部","赢胜策划部"]],
  ["王者线下初赛","夜猫子摸鱼队",null,["创新研发中心","综合管理部","营销经营管理部"]],
  ["足球","A1 逐风队 （8）",null,["数智中心","销售总公司"]],
  ["足球","B1 破浪队 （8）",null,["品牌营销中台","数智中心"]],
  ["篮球","供应链联队（白色）",null,["中台计划部","创新研发中心","战略管理部","物流管理部","采购管理部"]],
  ["羽毛球","711队（9）",null,["创新研发中心","战略管理部","数智中心","赢胜策划部"]],
  ["羽毛球","li个小目标队（8）","铜牌",["创新研发中心","数智中心","财务管理部","销售总公司"]],
  ["羽毛球","羽我有关队（7）",null,["生产管理中心","经营管理部"]],
  ["羽毛球","绝不偷后场队（9）","金牌",["人力资源经营管理部","数智中心","特通事业部","财务管理部","采购管理部","销售总公司"]],
  ["羽毛球","社长带队（9）",null,["创新研发中心","数智中心","生产管理中心","财务管理部","赢胜策划部"]],
  ["羽毛球","跳起来平抽队（8）",null,["创新研发中心","销售拓展部"]],
  ["羽毛球","志在参与队（8）",null,["品牌营销中台","技术法规部","数智中心","物流管理部"]],
  ["羽毛球","诸葛辉战队（9）","银牌",["生产管理中心","经营管理部"]]
];
// 歌王按个人或组合各计一次，组合按部门去重。仅保存部门汇总。
const singerFinishCounts = {
  "品牌营销中台": 1,
  "人力资源经营管理部": 1,
  "创新研发中心": 1,
  "数智中心": 7,
  "洗衣皂品类事业部": 1,
  "洗衣粉品类事业部": 1,
  "液洗品类事业部": 1,
  "物流管理部": 1,
  "生产管理中心": 1,
  "综合管理部": 6,
  "营销经营管理部": 2,
  "财务管理部": 8,
  "质量管理部": 1,
  "采购管理部": 2,
  "销售总公司": 3,
  "零售事业部": 1
};
const medals = new Map([['金牌', 5], ['银牌', 3], ['铜牌', 2]]);
// 歌王奖牌单独入账；选手完赛已按合并名单计入上表，不重复加。
const singerMedals = [
  ['金牌', '品牌营销中台'],
  ['银牌', '综合管理部'],
  ['铜牌', '人力资源经营管理部']
];
const sportMaximum = 20;

function sportEntries(department) {
  const scores = new Map([...Array.from(medals.keys(), label => [label, 0]), ['完赛', 0]]);
  for (const [, , medal, departments] of [...confirmedFinishes, ...additionalFinishes]) {
    if (!departments.includes(department)) continue;
    if (medal) scores.set(medal, scores.get(medal) + medals.get(medal));
    scores.set('完赛', scores.get('完赛') + 1);
  }
  for (const [medal, awardDepartment] of singerMedals) {
    if (awardDepartment === department) scores.set(medal, scores.get(medal) + medals.get(medal));
  }
  scores.set('完赛', scores.get('完赛') + (singerFinishCounts[department] ?? 0));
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
    entry('报名接龙', 5),
    entry('麒麟战纪激活', activationRate === null ? null : round(5 * activationRate)),
    entry('观演到场', 15),
    entry('赛事报名', registrationRate >= 0.15 ? 10 : null),
    entry('每日素材', 6),
    entry('转发战报', 4)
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
  const { name, tier, groupLabel, rank, total, dimensions } = department;
  document.querySelector('#detail-name').textContent = name;
  document.querySelector('#detail-position').textContent = `${groupLabel ?? `${tier}档`} · 第${rank}名`;
  document.querySelector('#detail-total').textContent = pointsText(total);

  const cards = dimensions.map(({ name, maximum, items }) => {
    const points = sumPoints(items);
    const subtotal = points === 0 ? '暂无' : maximum === null ? pointsText(points) : `${number.format(points)} / ${maximum}`;
    return breakdown(name, subtotal, items);
  });
  document.querySelector('#breakdowns').replaceChildren(...cards);
  dialog.showModal();
  dialog.querySelector('.detail-panel').scrollTop = 0;
}

function attachDepartment(button, department) {
  button.textContent = department.name;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openDetail(department));
}

const podiumGroups = tiers.map(tier => ({
  id: tier, label: `${tier}档`, entries: byTier[tier],
}));
const companyScoreData = JSON.parse(document.querySelector('#company-score-data')?.textContent ?? '{}');
function companyDimensions(score) {
  const dimensions = [
    { name: '部门活力', maximum: 50, items: [
      entry('动员会'), entry('报名接龙', 5), entry('麒麟战纪激活', score.activation),
      entry('观演到场', 15), entry('赛事报名', score.registration), entry('每日素材', 6), entry('转发战报', 4),
    ] },
    { name: '多才多艺', maximum: 30, items: [
      entry('贡献节目', score.performance), entry('参与广度', score.breadth), entry('节目评级', score.rating),
    ] },
    { name: '永做第一', maximum: sportMaximum, items: [
      entry('奖牌积分', score.medals), entry('完赛', score.finish),
      ...(score.deduction ? [entry('超出上限的积分', score.deduction)] : []),
    ] },
  ];
  if (score.internal) dimensions.push({
    name: '内部赛事组织', maximum: null, items: [entry('组织内部篮球联赛', score.internal)],
  });
  return dimensions;
}
for (const [id, label] of [['affiliate', '旗下企业'], ['subsidiary', '生产型分子公司']]) {
  const source = document.querySelector(`#${id}-rank`);
  if (!source || !document.querySelector(`[aria-controls="podium-${id}"]`)) continue;
  const entries = [...source.querySelectorAll('tbody tr')].map(row => {
    const cell = row.querySelector('th[scope="row"]');
    const name = cell.textContent.trim();
    const score = companyScoreData[name];
    const department = {
      name, groupLabel: label, rank: Number(row.querySelector('.rank').textContent),
      total: Number.parseFloat(row.querySelector('.row-points').textContent),
      dimensions: score ? companyDimensions(score) : null,
    };
    if (department.dimensions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'department-link';
      attachDepartment(button, department);
      cell.replaceChildren(button);
    }
    return department;
  });
  podiumGroups.push({ id, label, entries });
}

for (const group of podiumGroups) {
  const slide = podiumSlideTemplate.content.firstElementChild.cloneNode(true);
  slide.id = `podium-${group.id}`;
  slide.setAttribute('aria-label', `${group.label}前三名`);
  const medals = slide.querySelector('.podium');
  for (const rank of [1, 2, 3]) {
    const departments = group.entries.filter(department => department.rank === rank);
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
      if (department.dimensions) {
        attachDepartment(link, department);
      } else {
        const name = document.createElement('span');
        name.className = link.className;
        name.style.setProperty('--department-length', Array.from(department.name).length);
        name.textContent = department.name;
        link.replaceWith(name);
      }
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
  if (index < 0 || index >= podiumGroups.length) return;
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
