/* ============================================================
   工具盒子 · 迷你浏览器
   说明：纯前端 iframe 预览。多数大型网站（百度/淘宝/知乎等）
   设置 X-Frame-Options 会拒绝被嵌入，此时自动提示改用新窗口打开。
   ============================================================ */

(function () {
  const ENGINES = {
    baidu: { name: '百度', q: 'https://www.baidu.com/s?wd=' },
    bing: { name: '必应', q: 'https://www.bing.com/search?q=' },
    google: { name: '谷歌', q: 'https://www.google.com/search?q=' },
    sogou: { name: '搜狗', q: 'https://www.sogou.com/web?query=' }
  };
  const QUICK = [
    { name: '百度', url: 'https://www.baidu.com' },
    { name: '必应', url: 'https://www.bing.com' },
    { name: '知乎', url: 'https://www.zhihu.com' },
    { name: '哔哩哔哩', url: 'https://www.bilibili.com' },
    { name: '微博', url: 'https://weibo.com' },
    { name: '豆瓣', url: 'https://www.douban.com' },
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'MDN 文档', url: 'https://developer.mozilla.org/zh-CN/' },
    { name: '菜鸟教程', url: 'https://www.runoob.com' },
    { name: '腾讯文档', url: 'https://docs.qq.com' }
  ];

  function toSearchOrUrl(raw, engine) {
    const s = String(raw || '').trim();
    if (!s) return null;
    // 已经是完整网址
    if (/^https?:\/\//i.test(s)) return s;
    // 看起来像域名（含点且最后一段是常见后缀）
    if (/^[^\s]+\.[a-z]{2,}([/:?#].*)?$/i.test(s)) return 'https://' + s;
    // 否则当关键词搜索
    return ENGINES[engine].q + encodeURIComponent(s);
  }

  TOOLS.push({
    id: 'browser', name: '迷你浏览器', icon: '🌐', cat: 'web', color: 'blue', wide: true,
    desc: '地址栏上网与搜索，网页内嵌预览，打不开自动引导新窗口',
    keywords: '浏览器 上网 网页 搜索 网址 导航 iframe 浏览',
    build(body) {
      const engineOpts = Object.keys(ENGINES).map(k => `<option value="${k}">${ENGINES[k].name}</option>`).join('');
      const quickBtns = QUICK.map(q => `<button type="button" class="bw-quick" data-url="${q.url}">${q.name}</button>`).join('');
      body.innerHTML = `
        <div class="upgrade-hint" style="background:linear-gradient(135deg,#eef4ff,#e8f0fe);border-color:#cfe0ff;color:#3451a8">
          ℹ️ 受网站安全策略限制，百度、淘宝、知乎等大站禁止被嵌入，会显示空白——这时点右上角「新窗口打开」即可正常访问。可直接输入网址或关键词搜索。
        </div>
        <div class="bw-bar">
          <button type="button" class="bw-ctrl" id="bw_back" title="后退">←</button>
          <button type="button" class="bw-ctrl" id="bw_fwd" title="前进">→</button>
          <button type="button" class="bw-ctrl" id="bw_reload" title="刷新">↻</button>
          <input id="bw_addr" class="bw-addr" type="text" placeholder="输入网址（如 example.com）或搜索关键词，回车访问" autocomplete="off">
          <select id="bw_engine" class="bw-engine" title="搜索引擎">${engineOpts}</select>
          <button type="button" class="bw-ctrl" id="bw_go" title="访问">搜索</button>
        </div>
        <div class="bw-quicks"><span class="bw-quick-label">快捷：</span>${quickBtns}</div>
        <div class="bw-frame-wrap">
          <iframe id="bw_frame" class="bw-frame" src="about:blank" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>
          <div id="bw_blocked" class="bw-blocked hidden">
            <div class="bw-blocked-icon">🔗</div>
            <h4>该网站不允许被嵌入预览</h4>
            <p>这是网站自身的安全设置，不是工具故障。点下方按钮在新窗口正常打开。</p>
            <button type="button" class="btn btn-primary btn-sm" id="bw_openwin">在新窗口打开 ↗</button>
          </div>
          <div id="bw_home" class="bw-home">
            <div class="bw-home-icon">🌐</div>
            <h4>迷你浏览器</h4>
            <p>在上方输入网址或关键词开始浏览<br>点快捷按钮可直接访问常用网站</p>
          </div>
        </div>
        <p class="hint">提示：部分网站（尤其需要登录或支付的）出于安全考虑禁止嵌入，工具会自动检测并提示；此时请用「新窗口打开」。</p>`;
    },
    wire(body) {
      const addr = body.querySelector('#bw_addr');
      const engine = body.querySelector('#bw_engine');
      const frame = body.querySelector('#bw_frame');
      const blocked = body.querySelector('#bw_blocked');
      const home = body.querySelector('#bw_home');
      const backBtn = body.querySelector('#bw_back');
      const fwdBtn = body.querySelector('#bw_fwd');
      const reloadBtn = body.querySelector('#bw_reload');
      const openwinBtn = body.querySelector('#bw_openwin');

      let history = [];
      let idx = -1;
      let currentUrl = '';
      let checkTimer = null;

      const updateNav = () => {
        backBtn.disabled = idx <= 0;
        fwdBtn.disabled = idx >= history.length - 1;
      };

      const hideOverlays = () => { blocked.classList.add('hidden'); home.classList.add('hidden'); };

      const navigate = (url, fromHistory) => {
        if (!url) return;
        currentUrl = url;
        if (!fromHistory) {
          history = history.slice(0, idx + 1);
          history.push(url);
          idx = history.length - 1;
        }
        addr.value = url;
        updateNav();
        hideOverlays();
        frame.style.display = '';
        frame.src = url;
        // iframe 被 X-Frame-Options 拒绝时会加载 about:blank 并触发 load；
        // 用超时兜底：若 2.5s 内没有外部 load 事件，认为是被拦截。
        clearTimeout(checkTimer);
        checkTimer = setTimeout(() => {
          if (currentUrl !== url) return;
          try {
            const loc = frame.contentWindow.location.href;
            if (loc === 'about:blank' || loc === 'chrome-error://chromewebdata/') {
              blocked.classList.remove('hidden');
              frame.style.display = 'none';
            }
          } catch (e) {
            // 能访问 location 说明同源或空白被拦截；跨域读取会抛错，视为正常加载
          }
        }, 2500);
      };

      const go = () => {
        const url = toSearchOrUrl(addr.value, engine.value);
        if (!url) { toast('请输入网址或搜索关键词'); return; }
        navigate(url, false);
      };

      body.querySelector('#bw_go').addEventListener('click', go);
      addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });

      backBtn.addEventListener('click', () => {
        if (idx > 0) { idx--; navigate(history[idx], true); }
      });
      fwdBtn.addEventListener('click', () => {
        if (idx < history.length - 1) { idx++; navigate(history[idx], true); }
      });
      reloadBtn.addEventListener('click', () => {
        if (!currentUrl) { toast('请先访问一个网址'); return; }
        hideOverlays(); frame.style.display = '';
        frame.src = currentUrl;
      });
      openwinBtn.addEventListener('click', () => {
        if (currentUrl) window.open(currentUrl, '_blank', 'noopener,noreferrer');
      });
      body.querySelectorAll('.bw-quick').forEach(btn => {
        btn.addEventListener('click', () => navigate(btn.dataset.url, false));
      });

      frame.addEventListener('load', () => {
        // 外部网站成功加载时，读取 location 会抛跨域错误 —— 视为正常
        try {
          const loc = frame.contentWindow.location.href;
          if (loc === 'about:blank' && currentUrl) {
            blocked.classList.remove('hidden');
            frame.style.display = 'none';
          }
        } catch (e) { /* 跨域，正常加载 */ }
      });

      updateNav();
      home.classList.remove('hidden');
    }
  });
})();
