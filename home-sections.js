/* ============================================================
   工具盒子 · 首页内容板块
   今日概览 / 快捷入口 / 分类专区 / 热门推荐 / 最近更新
   依赖：app.js（TOOLS、CATEGORIES、escapeHtml、openTool、goCategory）
   ============================================================ */

// 每日一言（按当天日期取，稳定不跳变）
const DAILY_QUOTES = [
  '把简单的事做到极致，就是绝活。',
  '工欲善其事，必先利其器。',
  '今天也要元气满满地搞点事情～',
  '磨刀不误砍柴工，选对工具事半功倍。',
  '每一个高效的今天，都是未来的复利。',
  '慢一点没关系，只要方向是对的。',
  '少一点重复劳动，多一点创造价值。',
  '好工具，让复杂的事变简单。',
  '你专注思考，剩下的交给工具。',
  '日拱一卒，功不唐捐。',
  '把时间花在重要的事上。',
  '灵感来自积累，效率来自工具。'
];

function renderToday() {
  const now = new Date();
  const dayEl = document.getElementById('todayDay');
  const monthEl = document.getElementById('todayMonth');
  const weekEl = document.getElementById('todayWeek');
  const lunarEl = document.getElementById('todayLunar');
  const quoteEl = document.getElementById('todayQuote');
  if (!dayEl) return;

  dayEl.textContent = String(now.getDate()).padStart(2, '0');
  monthEl.textContent = `${now.getFullYear()}年 ${now.getMonth() + 1}月`;
  const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  weekEl.textContent = weeks[now.getDay()];

  // 农历（库已引入；失败则优雅降级）
  try {
    if (window.Solar && window.Solar.fromDate) {
      const lunar = Solar.fromDate(now).getLunar();
      lunarEl.textContent = `农历 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} · ${lunar.getYearShengXiao()}年`;
    } else {
      lunarEl.textContent = '愿你每天都有好心情';
    }
  } catch (e) {
    lunarEl.textContent = '愿你每天都有好心情';
  }

  const start = Date.UTC(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  quoteEl.textContent = '「 ' + DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length] + ' 」';
}

// 常用工具快捷入口（id 列表，按存在性过滤）
function renderQuickBar() {
  const bar = document.getElementById('quickBar');
  if (!bar) return;
  const ids = ['counter', 'qrcode', 'imgcompress', 'almanac', 'pdfmerge', 'novel_counter', 'bmi', 'danmaku', 'browser', 'university', 'password', 'curl2code'];
  const items = ids.map(id => TOOLS.find(t => t.id === id)).filter(Boolean).slice(0, 12);
  bar.innerHTML = items.map(t => `
    <button class="quick-item" data-id="${t.id}" title="${escapeHtml(t.name)}">
      <span class="quick-ico ${t.color || 'navy'}">${t.icon}</span>
      <span class="quick-name">${escapeHtml(t.name)}</span>
    </button>`).join('');
  bar.querySelectorAll('.quick-item').forEach(el => {
    el.addEventListener('click', () => openTool(el.dataset.id));
  });
}

// 分类专区宫格：每个分类取其下若干代表工具
function renderZones() {
  const grid = document.getElementById('zoneGrid');
  if (!grid) return;
  const cats = CATEGORIES.filter(c => c.key !== 'all');
  grid.innerHTML = cats.map(c => {
    const tools = TOOLS.filter(t => t.cat === c.key);
    const count = tools.length;
    const preview = tools.slice(0, 4);
    return `
      <div class="zone-card" data-cat="${c.key}">
        <div class="zone-card-head">
          <span class="zone-card-ico">${c.icon}</span>
          <div class="zone-card-name"><b>${escapeHtml(c.name)}</b><small>${count} 个工具</small></div>
          <span class="zone-arrow">→</span>
        </div>
        <div class="zone-card-tags">${preview.map(t => `<span class="zone-tag">${escapeHtml(t.name)}</span>`).join('')}</div>
      </div>`;
  }).join('');
  grid.querySelectorAll('.zone-card').forEach(el => {
    el.addEventListener('click', () => goCategory(el.dataset.cat));
  });
}

// 热门推荐 / 最近更新
function renderDuo() {
  const hotIds = ['qrcode', 'imgcompress', 'pdfmerge', 'counter', 'almanac', 'novel_name', 'bmi', 'browser'];
  const newIds = ['novel_counter', 'novel_check', 'novel_outline', 'holiday', 'plate', 'university', 'audiocut', 'gridpaper'];

  function fill(containerId, ids) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const items = ids.map(id => TOOLS.find(t => t.id === id)).filter(Boolean).slice(0, 8);
    box.innerHTML = items.map((t, i) => `
      <button class="duo-item" data-id="${t.id}">
        <span class="duo-rank ${i < 3 ? 'top' : ''}">${i + 1}</span>
        <span class="duo-ico">${t.icon}</span>
        <span class="duo-name">${escapeHtml(t.name)}</span>
        <span class="duo-go">›</span>
      </button>`).join('');
    box.querySelectorAll('.duo-item').forEach(el => {
      el.addEventListener('click', () => openTool(el.dataset.id));
    });
  }
  fill('hotList', hotIds);
  fill('newList', newIds);
}

function initHomeSections() {
  renderToday();
  renderQuickBar();
  renderZones();
  renderDuo();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomeSections);
} else {
  initHomeSections();
}
