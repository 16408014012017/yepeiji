/* ============================================================
   工具盒子 · 站点数据概览
   真实数据：在线人数 / 累计访问 / 累计访客（云数据库）
   工具数量 / 数据数量（本地数据实时统计）
   依赖：app.js（cloud, currentSession）、TOOLS、UNI_DATA
   ============================================================ */

const STATS_KEY = 'toolbox_visitor_id_v1';

function getVisitorKey() {
  let key = null;
  try { key = localStorage.getItem(STATS_KEY); } catch (e) {}
  if (!key) {
    // 生成稳定的匿名访客标识
    if (window.crypto && window.crypto.randomUUID) {
      key = 'v_' + window.crypto.randomUUID().replace(/-/g, '');
    } else {
      key = 'v_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }
    try { localStorage.setItem(STATS_KEY, key); } catch (e) {}
  }
  return key;
}

function fmtNum(n) {
  n = Number(n) || 0;
  return n.toLocaleString('zh-CN');
}

// 工具数量 & 数据数量（真实统计）
function renderLocalStats() {
  const toolCountEl = document.getElementById('statTools');
  const toolFootEl = document.getElementById('statToolsFoot');
  const dataEl = document.getElementById('statData');
  const dataFootEl = document.getElementById('statDataFoot');

  const tools = (typeof TOOLS !== 'undefined') ? TOOLS : [];
  const catCount = (typeof CATEGORIES !== 'undefined') ? CATEGORIES.filter(c => c.key !== 'all').length : 0;
  if (toolCountEl) toolCountEl.textContent = fmtNum(tools.length);
  if (toolFootEl) toolFootEl.textContent = `覆盖 ${catCount} 个分类`;

  // 数据条目：高校名单（真实 3240）+ 外链资源工具数
  const uniCount = (typeof UNI_DATA !== 'undefined' && Array.isArray(UNI_DATA)) ? UNI_DATA.length : 0;
  const linkCount = tools.filter(t => t.link).length;
  const dataTotal = uniCount + linkCount;
  if (dataEl) dataEl.textContent = fmtNum(dataTotal);
  if (dataFootEl) dataFootEl.textContent = `${fmtNum(uniCount)} 所高校 + ${fmtNum(linkCount)} 个资源`;
}

// 从云端读取并渲染在线/访问数据
async function renderCloudStats() {
  if (!cloud) return;
  try {
    const { data, error } = await cloud.database.rpc('get_site_stats', {});
    if (error || !data) return;
    const res = typeof data === 'string' ? JSON.parse(data) : data;
    if (!res || !res.ok) return;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = fmtNum(val); };
    set('statOnline', res.online);
    set('statViews', res.total_views);
    set('statVisitors', res.unique_visitors);
  } catch (e) {
    // 统计失败不影响主功能，静默处理
  }
}

// 上报一次访问（幂等按访客标识去重独立访客）
async function reportVisit() {
  if (!cloud) return;
  const key = getVisitorKey();
  try {
    await cloud.database.rpc('report_visit', { p_visitor_key: key });
    await renderCloudStats();
  } catch (e) {}
}

function initSiteStats() {
  renderLocalStats();
  renderCloudStats();   // 先展示已累计数据
  reportVisit();        // 再上报本次访问并刷新
  // 每 60 秒刷新在线人数与累计数据
  setInterval(renderCloudStats, 60000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(initSiteStats, 50));
} else {
  setTimeout(initSiteStats, 50);
}
