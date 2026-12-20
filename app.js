/* ============================================================
   工具盒子 · 应用逻辑
   云服务：认证 / 会员档案 / AI 助手（免密钥）
   ============================================================ */

// 由 WorkBuddy 云服务 publicConfig 注入（发布域名不变，endpoint 直接写死平台分配值）
const PUBLIC_CONFIG = {
  endpoint: 'https://online-toolbox-23759.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_37MFlA1tn8Bqfntutmcko1_H4ym0Bv6bxnaD2tcfgJjR08uOz82DpJe'
};

let cloud = null;
let currentSession = null;   // { user } 或 null
let pendingOtp = null;       // { phone, verificationId, isExistingUser }

// ---------- 云客户端初始化 ----------
function initCloud() {
  const SDK = window.WorkBuddyCloud;
  if (!SDK || typeof SDK.createWorkBuddyCloud !== 'function') {
    console.error('Cloud SDK not loaded');
    return;
  }
  cloud = SDK.createWorkBuddyCloud({
    endpoint: PUBLIC_CONFIG.endpoint,
    oauthRelayBaseUrl: PUBLIC_CONFIG.oauthRelayBaseUrl,
    publishableKey: PUBLIC_CONFIG.publishableKey
  });
}

// ---------- 会话 / 用户状态 ----------
async function restoreSession() {
  if (!cloud) return;
  const { data, error } = await cloud.auth.getSession();
  if (!error && data && data.session) {
    currentSession = data.session;
  }
  renderAuthState();

  cloud.auth.onAuthStateChange((event, session) => {
    currentSession = session || null;
    renderAuthState();
  });
}

function renderAuthState() {
  const authBtn = document.getElementById('authBtn');
  const chip = document.getElementById('userChip');
  if (currentSession && currentSession.user) {
    authBtn.classList.add('hidden');
    chip.classList.remove('hidden');
    const phone = currentSession.user.phone || currentSession.user.email || '已登录用户';
    document.getElementById('userPhone').textContent = maskPhone(phone);
    // 纯净版：无会员等级概念
  } else {
    authBtn.classList.remove('hidden');
    chip.classList.add('hidden');
  }
}

function maskPhone(s) {
  const str = String(s);
  return str.length >= 7 ? str.slice(0, 3) + '****' + str.slice(-4) : str;
}

// ---------- 弹窗工具 ----------
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ---------- 认证流程 ----------
function setupAuth() {
  const phoneInput = document.getElementById('phoneInput');
  const codeInput = document.getElementById('codeInput');
  const phoneError = document.getElementById('phoneError');
  const authError = document.getElementById('authError');

  phoneInput.addEventListener('input', () => { phoneError.textContent = ''; authError.textContent = ''; });

  document.getElementById('sendCodeBtn').addEventListener('click', async (e) => {
    const phone = phoneInput.value.trim();
    authError.textContent = '';
    if (!/^1\d{10}$/.test(phone)) {
      phoneError.textContent = '请输入正确的 11 位手机号';
      return;
    }
    phoneError.textContent = '';
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = '发送中…';
    const { data, error } = await cloud.auth.sendOtp({ phone });
    btn.disabled = false;
    btn.textContent = '获取验证码';
    if (error) { authError.textContent = error.message || '验证码发送失败，请重试'; return; }
    pendingOtp = { phone, verificationId: data.verificationId, isExistingUser: data.isExistingUser };
    toast('验证码已发送，请注意查收短信');
    startCountdown(btn, 60);
  });

  document.getElementById('loginBtn').addEventListener('click', async (e) => {
    const phone = phoneInput.value.trim();
    const code = codeInput.value.trim();
    authError.textContent = '';
    if (!/^1\d{10}$/.test(phone)) { phoneError.textContent = '请输入正确的 11 位手机号'; return; }
    if (!pendingOtp || pendingOtp.phone !== phone) {
      authError.textContent = '请先获取验证码';
      return;
    }
    if (!/^\d{6}$/.test(code)) { authError.textContent = '请输入 6 位验证码'; return; }
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = '登录中…';
    const { data, error } = await cloud.auth.verifyOtp({
      phone: pendingOtp.phone,
      verificationId: pendingOtp.verificationId,
      isExistingUser: pendingOtp.isExistingUser,
      token: code
    });
    btn.disabled = false; btn.textContent = '登录 / 注册';
    if (error) { authError.textContent = error.message || '验证码错误或已过期'; return; }
    pendingOtp = null;
    closeModal('authModal');
    toast('登录成功，欢迎使用！');
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await cloud.auth.signOut();
      toast('已退出登录');
  });
}

function startCountdown(btn, sec) {
  let n = sec;
  btn.disabled = true;
  const t = setInterval(() => {
    btn.textContent = n + 's 后重发';
    if (--n <= 0) { clearInterval(t); btn.disabled = false; btn.textContent = '重新获取'; }
  }, 1000);
}


async function checkAiQuota() {
  if (!currentSession) {
    openModal('authModal');
    toast('请先登录再使用 AI 助手');
    return { allowed: false };
  }
  return { allowed: true, plan: 'free' };
}

// ---------- AI 调用（流式） ----------
async function callAI(systemPrompt, userPrompt, outputEl, btn) {
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = '生成中…';
  outputEl.textContent = '';
  try {
    const controller = new AbortController();
    btn.dataset.abort = '1';
    let got = false;
    for await (const chunk of cloud.llm.chat.completions.create({
      model: 'auto',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      stream: true,
      signal: controller.signal
    })) {
      const delta = chunk.choices[0] && chunk.choices[0].delta;
      if (delta && delta.content) {
        outputEl.textContent += delta.content;
        got = true;
        outputEl.scrollTop = outputEl.scrollHeight;
      }
    }
    if (!got) outputEl.textContent = '未生成内容，请重试。';
  } catch (err) {
    const code = err && err.error && err.error.code;
    if (code === 'login_required') { toast('请先登录'); openModal('authModal'); }
    else if (code === 'quota_rate_limited') { toast('请求太频繁，请稍后再试'); }
    else { outputEl.textContent = '生成失败：' + ((err && err.message) || '未知错误') + '\n请稍后重试。'; }
  } finally {
    btn.disabled = false;
    btn.textContent = original;
    delete btn.dataset.abort;
  }
}

// ---------- 工具箱定义 ----------
const CATEGORIES = [
  { key: 'all', name: '全部', icon: '✦' },
  { key: 'text', name: '文本处理', icon: '📝' },
  { key: 'novel', name: '小说创作', icon: '📖' },
  { key: 'convert', name: '格式转换', icon: '🔄' },
  { key: 'generate', name: '生成工具', icon: '✨' },
  { key: 'calc', name: '计算换算', icon: '🧮' },
  { key: 'image', name: '图片处理', icon: '🖼️' },
  { key: 'pdf', name: 'PDF 工具', icon: '📄' },
  { key: 'audio', name: '音视频', icon: '🎧' },
  { key: 'life', name: '生活查询', icon: '📅' },
  { key: 'fun', name: '趣味工具', icon: '🎪' },
  { key: 'web', name: '上网必备', icon: '🌐' },
  { key: 'ai', name: 'AI 助手', icon: '🤖' },
  { key: 'design', name: '设计资源', icon: '🎨' },
  { key: 'font', name: '字体图标', icon: '🔤' },
  { key: 'learn', name: '学习教育', icon: '📚' },
  { key: 'office', name: '效率办公', icon: '💼' }
];

// 每个工具：id, name, icon, cat, color, desc, pro?, build(body)->HTML, wire(body)
const TOOLS = [];

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 窄屏下切换分类后自动收起悬浮侧栏，避免遮挡内容
function collapseSideOnMobile() {
  if (window.innerWidth <= 900) {
    document.body.classList.add('side-collapsed');
    const ex = document.getElementById('sideExpandBtn');
    if (ex) ex.classList.remove('hidden');
  }
}

let activeCategory = 'all';
let searchQuery = '';

// 分类跳转（供顶部导航 / 推广位调用）
function goCategory(key) {
  activeCategory = key;
  searchQuery = '';
  const s = document.getElementById('searchInput');
  if (s) s.value = '';
  collapseSideOnMobile();
  renderCategories();
  renderTools();
  const tools = document.getElementById('tools');
  if (tools) tools.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCategories() {
  const bar = document.getElementById('categoryBar');
  bar.innerHTML = CATEGORIES.map(c =>
    `<button class="cat-chip ${c.key === activeCategory ? 'active' : ''}" data-cat="${c.key}">${c.icon} ${c.name}</button>`
  ).join('');
  bar.querySelectorAll('.cat-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      activeCategory = chip.dataset.cat;
      collapseSideOnMobile();
      renderCategories();
      renderTools();
    });
  });
}

function renderTools() {
  const q = searchQuery.trim().toLowerCase();
  const list = TOOLS.filter(t =>
    (activeCategory === 'all' || t.cat === activeCategory) &&
    (!q || (t.name + t.desc + t.keywords).toLowerCase().includes(q))
  );
  const grid = document.getElementById('toolGrid');
  grid.innerHTML = list.map(t => `
    <div class="tool-card ${t.color || 'navy'}" data-id="${t.id}">
      ${t.link ? '<span class="pro-tag" style="background:linear-gradient(135deg,#495057,#212529)">外链</span>' : (t.pro ? '<span class="pro-tag">PRO</span>' : '')}
      <div class="t-icon">${t.icon}</div>
      <h3>${escapeHtml(t.name)}</h3>
      <p>${escapeHtml(t.desc)}</p>
    </div>`).join('');
  document.getElementById('emptyState').classList.toggle('hidden', list.length > 0);
  document.getElementById('sectionTitle').textContent =
    CATEGORIES.find(c => c.key === activeCategory)?.name || '全部工具';
  document.getElementById('resultCount').textContent = `共 ${list.length} 个工具`;
  grid.querySelectorAll('.tool-card').forEach(card => {
    card.addEventListener('click', () => openTool(card.dataset.id));
  });
}

// 工具点击埋点：匿名上报到云数据库，供站主后台「热门工具」统计
function trackToolClick(id) {
  if (!cloud) return;
  try {
    const p = cloud.database.rpc('report_tool_click', { p_tool_id: id });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) {}
}

function openTool(id) {
  const t = TOOLS.find(x => x.id === id);
  if (!t) return;
  trackToolClick(id);
  if (t.link) { window.open(t.link, '_blank', 'noopener,noreferrer'); return; }
  document.getElementById('toolModalIcon').textContent = t.icon;
  document.getElementById('toolModalTitle').textContent = t.name;
  document.getElementById('toolModalDesc').textContent = t.desc;
  const dialog = document.querySelector('#toolModal .modal-dialog');
  if (dialog) dialog.classList.toggle('wide-dialog', !!t.wide);
  const body = document.getElementById('toolModalBody');
  body.innerHTML = '';
  t.build(body);
  if (t.wire) t.wire(body);
  openModal('toolModal');
}

// 通用：复制
function copyText(text) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('已复制到剪贴板'));
  else toast('复制失败，请手动选择');
}
