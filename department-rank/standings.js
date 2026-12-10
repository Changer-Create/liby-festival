const tiers = ['A', 'B', 'C'];
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 });
const round = points => Math.round((points + Number.EPSILON) * 100) / 100;
const sumPoints = rows => round(rows.reduce((sum, row) => sum + (row.points ?? 0), 0));
const valueText = value => value === 0 ? '暂无' : number.format(value);
const pointsText = points => points === null ? '待核' : points === 0 ? '暂无' : `${valueText(points)} 分`;
const rateText = rate => rate === 0 ? '暂无' : percent.format(rate);
const countText = (count, label) => count === 0 ? `暂无${label}人员` : `${label} ${number.format(count)} 人`;
const entry = (label, points = null, basis = '') => ({ label, points, basis });

function calculateScore(input, tier) {
  const { name, headcount, activated, unactivated, registered, performers, shows } = input;
  const covered = activated + unactivated;
  const activationRate = covered ? activated / covered : null;
  const registrationRate = registered / headcount;
  const performerRate = performers / headcount;
  const activityItems = [
    entry('动员会'),
    entry('报名接龙'),
    entry(
      '麒麟战纪激活',
      activationRate === null ? null : round(5 * activationRate),
      `${countText(activated, '已激活')}，${countText(unactivated, '未激活')}。按可核对人员激活率 × 5 计入当前积分。`
    ),
    entry('观演到场', null, '到场率 ≥95% 得 15 分'),
    entry(
      '赛事报名',
      registrationRate >= 0.15 ? 10 : null,
      registered ? `去重报名 ${registered} 人，占在岗人数 ${percent.format(registrationRate)}。达到 15% 得 10 分。` : '暂无报名人员。'
    ),
    entry('每日素材'),
    entry('转发战报')
  ];
  const talentItems = [
    entry('贡献节目', Math.min(12, shows * 3), shows ? `涉及 ${shows} 个计划节目，实际登台及联合节目归属待核。` : '暂无计划节目。'),
    entry(
      '参与广度',
      performerRate >= 0.05 ? 10 : null,
      performers ? `名单参演 ${performers} 人，占在岗人数 ${percent.format(performerRate)}。达到 5% 得 10 分。` : '暂无参演人员。'
    ),
    entry('节目评级')
  ];
  const dimensions = [
    { name: '部门活力', maximum: 50, items: activityItems },
    { name: '多才多艺', maximum: 30, items: talentItems },
    { name: '永做第一', maximum: 20, items: ['金牌', '银牌', '铜牌', '完赛'].map(label => entry(label)) }
  ];
  const total = sumPoints(dimensions.flatMap(dimension => dimension.items));
  return { name, tier, headcount, covered, activationRate, dimensions, total };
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
  for (const { label, points, basis } of items) {
    const term = document.createElement('dt');
    term.textContent = label;
    if (basis) {
      const detail = document.createElement('small');
      detail.textContent = basis;
      term.append(detail);
    }
    const value = document.createElement('dd');
    value.textContent = pointsText(points);
    list.append(term, value);
  }
  section.append(heading, list);
  return section;
}

function openDetail(department) {
  const { name, tier, rank, total, headcount, covered, activationRate, dimensions } = department;
  document.querySelector('#detail-name').textContent = name;
  document.querySelector('#detail-position').textContent = `${tier}档 · 第${rank}名`;
  document.querySelector('#detail-total').textContent = pointsText(total);
  document.querySelector('#detail-summary').textContent =
    `${countText(headcount, '在岗')} · ${countText(covered, '战纪激活可核对')}`
    + (activationRate === null ? '' : ` · 可核对人员激活率 ${rateText(activationRate)}`);

  const cards = dimensions.map(({ name, maximum, items }) => {
    const points = sumPoints(items);
    const subtotal = items.some(item => item.points !== null)
      ? points === 0 ? '暂无' : `${valueText(points)} / ${maximum}`
      : '待核';
    return breakdown(name, subtotal, items);
  });
  const additional = breakdown('额外加扣分', '待核', [entry('额外加分'), entry('保底扣分')]);
  document.querySelector('#breakdowns').replaceChildren(...cards, additional);
  dialog.showModal();
  dialog.querySelector('.detail-panel').scrollTop = 0;
}

function attachDepartment(button, department) {
  button.textContent = department.name;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openDetail(department));
}

for (const rank of [1, 2, 3]) {
  const card = podiumTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.rank = rank;
  const place = card.querySelector('.place');
  place.textContent = String(rank).padStart(2, '0');
  place.setAttribute('aria-label', `第${rank}名`);
  const entries = card.querySelector('.podium-entries');
  for (const tier of tiers) {
    for (const department of byTier[tier].filter(department => department.rank === rank)) {
      const item = podiumEntryTemplate.content.firstElementChild.cloneNode(true);
      item.querySelector('.tier-label').textContent = `${tier}档`;
      attachDepartment(item.querySelector('.department-link'), department);
      item.querySelector('.podium-score').textContent = valueText(department.total);
      item.querySelector('.podium-points small').hidden = department.total === 0;
      entries.append(item);
    }
  }
  podium.append(card);
}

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
