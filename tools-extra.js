/* ============================================================
   工具盒子 · 生成 / 计算 / AI 工具
   ============================================================ */

/* ==================== 生成工具 ==================== */
TOOLS.push(
{
  id: 'password', name: '随机密码生成', icon: '🔑', cat: 'generate', color: 'navy',
  desc: '生成高强度随机密码，自定义长度与字符', keywords: '密码 随机 强度 生成',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>密码长度</label><input id="pw_len" type="number" value="16" min="4" max="64"></div>
        <div class="field"><label>生成数量</label><input id="pw_count" type="number" value="5" min="1" max="20"></div>
      </div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:16px;font-size:13px">
        <label><input type="checkbox" id="pw_lower" checked style="width:auto"> 小写字母</label>
        <label><input type="checkbox" id="pw_upper" checked style="width:auto"> 大写字母</label>
        <label><input type="checkbox" id="pw_num" checked style="width:auto"> 数字</label>
        <label><input type="checkbox" id="pw_sym" checked style="width:auto"> 特殊符号</label>
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="pw_run">生成密码</button></div>` +
      resultArea('pw_out', '生成的密码');
  },
  wire(body) {
    body.querySelector('#pw_run').addEventListener('click', () => {
      let chars = '';
      if (body.querySelector('#pw_lower').checked) chars += 'abcdefghijkmnpqrstuvwxyz';
      if (body.querySelector('#pw_upper').checked) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      if (body.querySelector('#pw_num').checked) chars += '23456789';
      if (body.querySelector('#pw_sym').checked) chars += '!@#$%^&*()-_=+';
      if (!chars) { toast('请至少选择一种字符类型'); return; }
      const len = Math.min(64, Math.max(4, +body.querySelector('#pw_len').value || 16));
      const count = Math.min(20, Math.max(1, +body.querySelector('#pw_count').value || 5));
      const arr = [];
      for (let i = 0; i < count; i++) {
        let s = '';
        for (let j = 0; j < len; j++) s += chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
        arr.push(s);
      }
      body.querySelector('#pw_out').value = arr.join('\n');
    });
    wireCopy(body, 'pw_out');
  }
},
{
  id: 'uuid', name: 'UUID 生成器', icon: '🆔', cat: 'generate', color: 'blue',
  desc: '批量生成标准 UUID 唯一标识符', keywords: 'uuid guid 唯一 id 生成',
  build(body) {
    body.innerHTML = `<div class="field"><label>生成数量</label><input id="uuid_count" type="number" value="10" min="1" max="100"></div>
      <div class="btn-row"><button class="btn btn-primary" id="uuid_run">生成 UUID</button></div>` +
      resultArea('uuid_out', 'UUID 列表');
  },
  wire(body) {
    const gen = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = crypto.getRandomValues(new Uint32Array(1))[0] % 16, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    body.querySelector('#uuid_run').addEventListener('click', () => {
      const n = Math.min(100, Math.max(1, +body.querySelector('#uuid_count').value || 10));
      body.querySelector('#uuid_out').value = Array.from({ length: n }, gen).join('\n');
    });
    wireCopy(body, 'uuid_out');
  }
},
{
  id: 'qrcode', name: '二维码生成器', icon: '▦', cat: 'generate', color: 'teal',
  desc: '把文字或链接生成二维码图片', keywords: '二维码 qr 生成 链接',
  build(body) {
    body.innerHTML = `<div class="field"><label>输入内容（文字或网址）</label><input id="qr_text" placeholder="https://example.com"></div>
      <div class="btn-row"><button class="btn btn-primary" id="qr_run">生成二维码</button>
      <button class="btn btn-outline" id="qr_download">下载图片</button></div>
      <div style="text-align:center;padding:16px;background:#f8f9fd;border-radius:12px">
        <canvas id="qr_canvas" width="240" height="240" style="max-width:100%"></canvas>
        <p class="hint" id="qr_hint" style="margin-top:12px">输入内容后点击生成</p>
      </div>`;
  },
  wire(body) {
    const canvas = body.querySelector('#qr_canvas');
    let lastDataUrl = '';
    const doGenerate = () => {
      const text = body.querySelector('#qr_text').value.trim();
      if (!text) { toast('请输入要编码的内容'); return; }
      const hint = body.querySelector('#qr_hint');
      try {
        // 优先使用 qrcode-generator（已本地自绘，不依赖额外 canvas 库）
        if (typeof window.qrcode === 'function') {
          const qr = window.qrcode(0, 'M');
          qr.addData(text);
          qr.make();
          const n = qr.getModuleCount();
          const cell = Math.max(2, Math.floor(240 / (n + 4)));
          const size = cell * (n + 4);
          canvas.width = size; canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('canvas 不可用');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = '#1d1f2c';
          for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
              if (qr.isDark(r, c)) ctx.fillRect((c + 2) * cell, (r + 2) * cell, cell, cell);
            }
          }
          lastDataUrl = canvas.toDataURL('image/png');
          hint.textContent = '✅ 生成成功，可下载保存';
          return;
        }
        // 兼容旧的 qrcode 包
        if (typeof window.QRCode !== 'undefined' && window.QRCode.toCanvas) {
          window.QRCode.toCanvas(canvas, text, { width: 240, margin: 2, color: { dark: '#1d1f2c', light: '#ffffff' } })
            .then(() => { lastDataUrl = canvas.toDataURL('image/png'); hint.textContent = '✅ 生成成功，可下载保存'; })
            .catch(() => toast('内容过长，生成失败'));
          return;
        }
        toast('二维码组件加载失败，请刷新页面重试');
      } catch (e) { toast('生成失败：' + (e.message || '内容过长')); }
    };
    body.querySelector('#qr_run').addEventListener('click', doGenerate);
    body.querySelector('#qr_text').addEventListener('keydown', (e) => { if (e.key === 'Enter') doGenerate(); });
    body.querySelector('#qr_download').addEventListener('click', () => {
      if (!lastDataUrl) { toast('请先生成二维码'); return; }
      const a = document.createElement('a'); a.href = lastDataUrl; a.download = 'qrcode.png'; a.click();
    });
  }
}
);

/* ==================== 计算换算 ==================== */
TOOLS.push(
{
  id: 'bmi', name: 'BMI 健康计算', icon: '⚖️', cat: 'calc', color: 'amber',
  desc: '计算身体质量指数并给出健康建议', keywords: 'bmi 体重 身高 健康 计算',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>身高（cm）</label><input id="bmi_h" type="number" placeholder="170"></div>
        <div class="field"><label>体重（kg）</label><input id="bmi_w" type="number" placeholder="65"></div>
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="bmi_run">计算 BMI</button></div>` +
      `<div class="stat-chips" id="bmi_out"></div>`;
  },
  wire(body) {
    body.querySelector('#bmi_run').addEventListener('click', () => {
      const h = +body.querySelector('#bmi_h').value / 100, w = +body.querySelector('#bmi_w').value;
      if (!h || !w) { toast('请输入身高和体重'); return; }
      const bmi = w / (h * h);
      let label, color, advice;
      if (bmi < 18.5) { label = '偏瘦'; color = '#1c7ed6'; advice = '建议适当增加营养摄入'; }
      else if (bmi < 24) { label = '正常'; color = '#2b8a3e'; advice = '恭喜，保持好习惯！'; }
      else if (bmi < 28) { label = '偏胖'; color = '#f08c00'; advice = '建议控制饮食、增加运动'; }
      else { label = '肥胖'; color = '#e03131'; advice = '建议咨询医生，制定减重计划'; }
      body.querySelector('#bmi_out').innerHTML = `
        <div class="stat-chip" style="background:${color};color:#fff">BMI <b>${bmi.toFixed(1)}</b></div>
        <div class="stat-chip" style="background:${color};color:#fff">${label}</div>
        <div class="stat-chip">${advice}</div>`;
    });
  }
},
{
  id: 'mortgage', name: '房贷计算器', icon: '🏠', cat: 'calc', color: 'violet',
  desc: '等额本息 / 等额本金月供计算', keywords: '房贷 月供 贷款 计算 利息',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>贷款金额（万元）</label><input id="mg_p" type="number" placeholder="100"></div>
        <div class="field"><label>贷款年限（年）</label><input id="mg_y" type="number" placeholder="30"></div>
      </div>
      <div class="field"><label>年利率（%），如 3.5</label><input id="mg_r" type="number" step="0.01" placeholder="3.5"></div>
      <div class="btn-row">
        <button class="btn btn-primary" id="mg_equal">等额本息</button>
        <button class="btn btn-outline" id="mg_principal">等额本金</button>
      </div>` + resultArea('mg_out', '计算结果');
  },
  wire(body) {
    const calc = (mode) => {
      const P = +body.querySelector('#mg_p').value * 10000, years = +body.querySelector('#mg_y').value, annual = +body.querySelector('#mg_r').value;
      if (!P || !years || annual < 0) { toast('请完整填写贷款信息'); return; }
      const n = years * 12, r = annual / 100 / 12;
      let out = '';
      if (mode === 'equal') {
        const m = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
        const total = m * n;
        out = `还款方式：等额本息\n贷款总额：¥${(P / 10000).toFixed(2)} 万\n贷款期限：${years} 年（${n} 期）\n年利率：${annual}%\n\n每月月供：¥${m.toFixed(2)}\n总还款：¥${total.toFixed(2)}\n总利息：¥${(total - P).toFixed(2)}`;
      } else {
        const principal = P / n;
        let totalInterest = 0;
        for (let i = 0; i < n; i++) totalInterest += (P - principal * i) * r;
        const first = principal + P * r, last = principal + (P - principal * (n - 1)) * r;
        out = `还款方式：等额本金\n贷款总额：¥${(P / 10000).toFixed(2)} 万\n贷款期限：${years} 年（${n} 期）\n年利率：${annual}%\n\n首月月供：¥${first.toFixed(2)}\n末月月供：¥${last.toFixed(2)}\n每月递减：¥${(principal * r).toFixed(2)}\n总利息：¥${totalInterest.toFixed(2)}`;
      }
      body.querySelector('#mg_out').value = out;
    };
    body.querySelector('#mg_equal').addEventListener('click', () => calc('equal'));
    body.querySelector('#mg_principal').addEventListener('click', () => calc('principal'));
    wireCopy(body, 'mg_out');
  }
},
{
  id: 'tax', name: '个人所得税计算', icon: '💰', cat: 'calc', color: 'rose',
  desc: '估算工资个税与税后到手收入', keywords: '个税 工资 所得税 税后 计算',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>月税前工资（元）</label><input id="tx_salary" type="number" placeholder="10000"></div>
        <div class="field"><label>五险一金（元/月）</label><input id="tx_ins" type="number" placeholder="1500"></div>
      </div>
      <div class="field"><label>专项附加扣除（元/月）</label><input id="tx_ded" type="number" placeholder="1000"></div>
      <div class="btn-row"><button class="btn btn-primary" id="tx_run">计算</button></div>` +
      resultArea('tx_out', '计算结果');
  },
  wire(body) {
    body.querySelector('#tx_run').addEventListener('click', () => {
      const salary = +body.querySelector('#tx_salary').value, ins = +body.querySelector('#tx_ins').value || 0, ded = +body.querySelector('#tx_ded').value || 0;
      if (!salary) { toast('请输入工资'); return; }
      const taxable = Math.max(0, salary - ins - ded - 5000);
      const brackets = [[36000, .03, 0], [144000, .1, 2520], [300000, .2, 16920], [420000, .25, 31920], [660000, .3, 52920], [960000, .35, 85920], [Infinity, .45, 181920]];
      // 按月度换算（年综合所得简化估算）
      const annualTaxable = taxable * 12;
      let tax = 0;
      for (const [cap, rate, quick] of brackets) if (annualTaxable <= cap) { tax = Math.max(0, annualTaxable * rate - quick); break; }
      const monthTax = tax / 12;
      body.querySelector('#tx_out').value = `月税前工资：¥${salary.toFixed(2)}\n五险一金：¥${ins.toFixed(2)}\n专项附加扣除：¥${ded.toFixed(2)}\n起征点：¥5000\n\n应纳税所得额（月）：¥${taxable.toFixed(2)}\n预估月个税：¥${monthTax.toFixed(2)}\n税后到手：¥${(salary - ins - monthTax).toFixed(2)}\n\n注：此为简化估算，实际以个税 App 为准。`;
    });
    wireCopy(body, 'tx_out');
  }
},
{
  id: 'unit', name: '长度重量换算', icon: '📐', cat: 'calc', color: 'navy',
  desc: '常用长度、重量、温度单位换算', keywords: '单位 换算 长度 重量 温度',
  build(body) {
    body.innerHTML = `<div class="field"><label>换算类型</label><select id="un_type">
        <option value="len">长度</option><option value="weight">重量</option><option value="temp">温度</option>
      </select></div>
      <div class="field-row">
        <div class="field"><label>数值</label><input id="un_val" type="number" placeholder="100"></div>
        <div class="field"><label>从</label><select id="un_from"></select></div>
      </div>
      <div class="field"><label>换算为</label><select id="un_to"></select></div>
      <div class="btn-row"><button class="btn btn-primary" id="un_run">换算</button></div>` +
      resultArea('un_out', '结果');
  },
  wire(body) {
    const units = {
      len: { name: '长度', base: 'm', map: { 'm': 1, 'km': 1000, 'cm': 0.01, 'mm': 0.001, 'inch(英寸)': 0.0254, 'ft(英尺)': 0.3048 } },
      weight: { name: '重量', base: 'kg', map: { 'kg': 1, 'g': 0.001, '斤': 0.5, 'lb(磅)': 0.453592, 'oz(盎司)': 0.0283495 } },
      temp: { name: '温度', base: 'C', map: { '摄氏度℃': 1, '华氏度℉': 1, '开尔文K': 1 } }
    };
    const fill = () => {
      const type = body.querySelector('#un_type').value;
      const keys = Object.keys(units[type].map);
      body.querySelector('#un_from').innerHTML = keys.map(k => `<option>${k}</option>`).join('');
      body.querySelector('#un_to').innerHTML = keys.map((k, i) => `<option${i === 1 ? ' selected' : ''}>${k}</option>`).join('');
    };
    body.querySelector('#un_type').addEventListener('change', fill); fill();
    body.querySelector('#un_run').addEventListener('click', () => {
      const v = +body.querySelector('#un_val').value;
      const type = body.querySelector('#un_type').value;
      const from = body.querySelector('#un_from').value, to = body.querySelector('#un_to').value;
      if (isNaN(v)) { toast('请输入数值'); return; }
      let out;
      if (type === 'temp') {
        let c;
        if (from.startsWith('摄氏')) c = v; else if (from.startsWith('华氏')) c = (v - 32) * 5 / 9; else c = v - 273.15;
        if (to.startsWith('摄氏')) out = c; else if (to.startsWith('华氏')) out = c * 9 / 5 + 32; else out = c + 273.15;
      } else {
        const m = units[type].map;
        out = v * m[from] / m[to];
      }
      body.querySelector('#un_out').value = `${v} ${from} = ${out.toPrecision(8).replace(/\.?0+$/, '')} ${to}`;
    });
    wireCopy(body, 'un_out');
  }
}
);

/* ==================== AI 助手 ==================== */
const AI_PROMPTS = {
  polish: { title: 'AI 文案润色', icon: '✨', color: 'amber', ph: '粘贴需要润色的文字…',
    sys: '你是一位专业的中文文案润色专家。请改进用户文字的表达，使其更流畅、生动、有感染力，但保持原意不变。直接输出润色后的文本，不要解释。',
    btn: '开始润色' },
  translate: { title: 'AI 中英互译', icon: '🌐', color: 'blue', ph: '输入中文或英文…',
    sys: '你是一位专业翻译。检测用户输入语言：如果是中文则翻译成地道英文，如果是英文则翻译成自然中文。直接输出译文，不要解释。',
    btn: '开始翻译' },
  rewrite: { title: 'AI 文案改写', icon: '🔄', color: 'violet', ph: '粘贴需要改写的文字…',
    sys: '你是一位创意写手。请用不同的表达方式改写用户提供的文字，保持核心含义但更换措辞和句式。直接输出改写结果，不要解释。',
    btn: '开始改写' },
  email: { title: 'AI 邮件助手', icon: '✉️', color: 'teal', ph: '描述邮件目的和要点，例如：向客户道歉并说明延期原因…',
    sys: '你是一位商务写作专家。根据用户的要点撰写一封专业、得体、清晰的中文邮件，包含合适的称呼、正文和结尾。直接输出邮件正文。',
    btn: '生成邮件' },
  summarize: { title: 'AI 文本摘要', icon: '📝', color: 'rose', ph: '粘贴需要摘要的长文本…',
    sys: '你是一位信息提炼专家。请将用户提供的长文本精炼成简洁的摘要，保留关键信息，条理清晰。直接输出摘要，不要解释。',
    btn: '生成摘要' },
  idea: { title: 'AI 创意灵感', icon: '💡', color: 'navy', ph: '输入一个主题，例如：母亲节营销活动…',
    sys: '你是一位创意策划专家。围绕用户给出的主题，提供 5 个有创意、可执行的点子，每个点子一句话说明。直接输出。',
    btn: '生成灵感' }
};

Object.entries(AI_PROMPTS).forEach(([key, cfg]) => {
  TOOLS.push({
    id: 'ai_' + key, name: cfg.title, icon: cfg.icon, cat: 'ai', color: cfg.color,
    desc: cfg.sys.slice(0, 24) + '…', keywords: 'ai 智能 ' + cfg.title, pro: true,
    build(body) {
      body.innerHTML = `<div class="upgrade-hint" id="ai_hint">🤖 此功能由 AI 驱动，登录后可免费使用。</div>` +
        `<div class="field"><label>请输入内容</label><textarea id="ai_input" placeholder="${cfg.ph}" style="min-height:120px"></textarea></div>` +
        `<div class="btn-row"><button class="btn btn-primary" id="ai_run">${cfg.btn}</button></div>` +
        `<div class="result-box"><label>AI 生成结果<span class="copy-float" data-copy="ai_out">📋 复制</span></label>
          <div class="ai-result" id="ai_out">等待生成…</div></div>`;
    },
    wire(body) {
      const runBtn = body.querySelector('#ai_run');
      const out = body.querySelector('#ai_out');
      const hint = body.querySelector('#ai_hint');
      // 更新额度提示
      const refreshHint = async () => {
        if (!currentSession) { hint.innerHTML = '🔒 请先登录再使用 AI 功能 <button class="btn btn-primary btn-sm" id="ai_login">去登录</button>';
          const lg = body.querySelector('#ai_login');
          if (lg) lg.addEventListener('click', () => openModal('authModal')); return; }
        hint.innerHTML = '✅ 已登录，AI 功能免费使用';
      };
      refreshHint();
      runBtn.addEventListener('click', async () => {
        const text = body.querySelector('#ai_input').value.trim();
        if (!text) { toast('请输入内容'); return; }
        const quota = await checkAiQuota();
        if (!quota.allowed) { refreshHint(); return; }
        await callAI(cfg.sys, text, out, runBtn);
        refreshHint();
      });
      wireCopy(body, 'ai_out');
      // 覆盖复制：ai_out 是 div
      const cp = body.querySelector('[data-copy="ai_out"]');
      if (cp) cp.onclick = () => { const t = out.textContent; if (t && t !== '等待生成…') copyText(t); else toast('暂无内容'); };
    }
  });
});

/* ==================== 启动 ==================== */
document.addEventListener('DOMContentLoaded', async () => {
  initCloud();
  await restoreSession();
  setupAuth();

  document.getElementById('toolCount').textContent = TOOLS.length;
  renderCategories();
  renderTools();

  // 搜索
  const search = document.getElementById('searchInput');
  search.addEventListener('input', (e) => { searchQuery = e.target.value; activeCategory = 'all'; renderCategories(); renderTools(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault(); search.focus();
    }
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal:not(.hidden)').forEach(m => m.classList.add('hidden'));
    }
  });

  // 关闭弹窗
  document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => {
    el.closest('.modal').classList.add('hidden');
  }));

  // 顶部按钮
  document.getElementById('authBtn').addEventListener('click', () => openModal('authModal'));

  // 左侧分类栏 收起 / 展开
  const sideCollapse = document.getElementById('sideCollapseBtn');
  const sideExpand = document.getElementById('sideExpandBtn');
  if (sideCollapse && sideExpand) {
    const collapseSide = () => {
      document.body.classList.add('side-collapsed');
      sideExpand.classList.remove('hidden');
    };
    const expandSide = () => {
      document.body.classList.remove('side-collapsed');
      sideExpand.classList.add('hidden');
    };
    sideCollapse.addEventListener('click', collapseSide);
    sideExpand.addEventListener('click', expandSide);
    // 窄屏（手机 / 平板竖屏）默认收起侧栏，避免悬浮分类栏遮挡工具列表
    if (window.innerWidth <= 900) collapseSide();
    // 从窄屏旋转/缩放回宽屏时自动恢复展开
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && document.body.classList.contains('side-collapsed')) {
        expandSide();
      }
    });
  }
});
