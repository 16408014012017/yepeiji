/* ============================================================
   工具盒子 · 全部工具定义
   （依赖 app.js 中的全局辅助函数：TOOLS, escapeHtml, toast,
     openModal, copyText, checkAiQuota, callAI 等）
   ============================================================ */

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function resultArea(id, label) {
  return `<div class="result-box"><label>${label}<span class="copy-float" data-copy="${id}">📋 复制</span></label>
    <textarea id="${id}" readonly placeholder="结果将显示在这里…" style="min-height:100px"></textarea></div>`;
}
function textAreaField(id, label, ph, rows) {
  return `<div class="field"><label>${label}</label><textarea id="${id}" placeholder="${ph}" style="min-height:${rows * 24}px"></textarea></div>`;
}
function wireCopy(root, id) {
  const el = root.querySelector(`[data-copy="${id}"]`);
  if (el) el.addEventListener('click', () => {
    const val = root.querySelector('#' + id).value;
    if (!val) { toast('暂无内容可复制'); return; }
    copyText(val);
  });
}

/* ==================== 文本处理 ==================== */
TOOLS.push(
{
  id: 'counter', name: '字数统计', icon: '📊', cat: 'text', color: 'navy',
  desc: '实时统计字符数、中文、单词、行数', keywords: '字数 字符 统计 行数 词数',
  build(body) {
    body.innerHTML = textAreaField('cnt_input', '输入或粘贴文本', '在这里输入文本，实时统计字数…', 8) +
      `<div class="stat-chips" id="cnt_stats"></div>`;
  },
  wire(body) {
    const calc = () => {
      const v = body.querySelector('#cnt_input').value;
      const chars = v.length;
      const noSpace = v.replace(/\s/g, '').length;
      const cn = (v.match(/[\u4e00-\u9fa5]/g) || []).length;
      const words = (v.match(/[a-zA-Z0-9]+/g) || []).length;
      const lines = v ? v.split('\n').length : 0;
      body.querySelector('#cnt_stats').innerHTML = `
        <div class="stat-chip">总字符 <b>${chars}</b></div>
        <div class="stat-chip">不含空格 <b>${noSpace}</b></div>
        <div class="stat-chip">中文 <b>${cn}</b></div>
        <div class="stat-chip">英文单词 <b>${words}</b></div>
        <div class="stat-chip">行数 <b>${lines}</b></div>`;
    };
    body.querySelector('#cnt_input').addEventListener('input', calc);
    calc();
  }
},
{
  id: 'dedupe', name: '文本去重', icon: '🧹', cat: 'text', color: 'teal',
  desc: '按行去重，去除重复内容', keywords: '去重 重复 行 文本',
  build(body) {
    body.innerHTML = textAreaField('dd_input', '每行一条内容', '苹果\n香蕉\n苹果\n橘子', 8) +
      `<div class="btn-row"><button class="btn btn-primary" id="dd_run">去重</button></div>` +
      resultArea('dd_out', '去重结果（保留原顺序）');
  },
  wire(body) {
    body.querySelector('#dd_run').addEventListener('click', () => {
      const lines = body.querySelector('#dd_input').value.split('\n');
      const seen = new Set(), out = [];
      lines.forEach(l => { const k = l.trim(); if (k && !seen.has(k)) { seen.add(k); out.push(l); } });
      body.querySelector('#dd_out').value = out.join('\n');
      toast(`已去除 ${lines.filter(l => l.trim()).length - out.length} 条重复`);
    });
    wireCopy(body, 'dd_out');
  }
},
{
  id: 'caseconv', name: '大小写转换', icon: 'Aa', cat: 'text', color: 'blue',
  desc: '英文大小写、首字母大写、驼峰命名互转', keywords: '大小写 英文 驼峰 转换',
  build(body) {
    body.innerHTML = textAreaField('cc_input', '输入英文文本', 'hello world example', 5) +
      `<div class="btn-row">
        <button class="btn btn-outline cc-btn" data-op="upper">全部大写</button>
        <button class="btn btn-outline cc-btn" data-op="lower">全部小写</button>
        <button class="btn btn-outline cc-btn" data-op="title">首字母大写</button>
        <button class="btn btn-outline cc-btn" data-op="camel">转驼峰</button>
      </div>` + resultArea('cc_out', '转换结果');
  },
  wire(body) {
    body.querySelectorAll('.cc-btn').forEach(btn => btn.addEventListener('click', () => {
      const v = body.querySelector('#cc_input').value, op = btn.dataset.op;
      let out = '';
      if (op === 'upper') out = v.toUpperCase();
      else if (op === 'lower') out = v.toLowerCase();
      else if (op === 'title') out = v.replace(/\b\w/g, c => c.toUpperCase());
      else if (op === 'camel') out = v.trim().split(/\s+/).map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      body.querySelector('#cc_out').value = out;
    }));
    wireCopy(body, 'cc_out');
  }
},
{
  id: 'replace', name: '文本查找替换', icon: '🔎', cat: 'text', color: 'violet',
  desc: '批量查找并替换文本', keywords: '查找 替换 文本 批量',
  build(body) {
    body.innerHTML = textAreaField('rp_input', '原始文本', '在这里输入文本…', 5) +
      `<div class="field-row">
        <div class="field"><label>查找内容</label><input id="rp_find" placeholder="要查找的文字"></div>
        <div class="field"><label>替换为</label><input id="rp_repl" placeholder="替换后的文字"></div>
      </div>
      <label style="font-size:13px;display:flex;align-items:center;gap:6px;margin-bottom:14px"><input type="checkbox" id="rp_case" style="width:auto"> 区分大小写</label>
      <div class="btn-row"><button class="btn btn-primary" id="rp_run">全部替换</button></div>` +
      resultArea('rp_out', '替换结果');
  },
  wire(body) {
    body.querySelector('#rp_run').addEventListener('click', () => {
      const v = body.querySelector('#rp_input').value;
      const find = body.querySelector('#rp_find').value;
      const repl = body.querySelector('#rp_repl').value;
      const cs = body.querySelector('#rp_case').checked;
      if (!find) { toast('请输入要查找的内容'); return; }
      body.querySelector('#rp_out').value = cs ? v.split(find).join(repl) : v.replace(new RegExp(escapeRegex(find), 'gi'), repl);
      toast('替换完成');
    });
    wireCopy(body, 'rp_out');
  }
}
);

/* ==================== 格式转换 ==================== */
TOOLS.push(
{
  id: 'jsonfmt', name: 'JSON 格式化', icon: '{ }', cat: 'convert', color: 'navy',
  desc: '美化、压缩 JSON，并校验格式', keywords: 'json 格式化 美化 压缩 校验',
  build(body) {
    body.innerHTML = textAreaField('jf_input', '输入 JSON', '{ "name": "工具盒子", "count": 60 }', 7) +
      `<div class="btn-row">
        <button class="btn btn-primary" id="jf_beauty">美化格式</button>
        <button class="btn btn-outline" id="jf_min">压缩</button>
        <button class="btn btn-outline" id="jf_check">校验</button>
      </div>` + resultArea('jf_out', '结果');
  },
  wire(body) {
    const parse = () => { try { return { ok: true, val: JSON.parse(body.querySelector('#jf_input').value) }; }
      catch (e) { return { ok: false, msg: e.message }; } };
    body.querySelector('#jf_beauty').addEventListener('click', () => {
      const r = parse(); body.querySelector('#jf_out').value = r.ok ? JSON.stringify(r.val, null, 2) : '❌ JSON 无效：' + r.msg;
    });
    body.querySelector('#jf_min').addEventListener('click', () => {
      const r = parse(); body.querySelector('#jf_out').value = r.ok ? JSON.stringify(r.val) : '❌ JSON 无效：' + r.msg;
    });
    body.querySelector('#jf_check').addEventListener('click', () => {
      const r = parse(); toast(r.ok ? '✅ JSON 格式正确' : '❌ JSON 格式错误');
      body.querySelector('#jf_out').value = r.ok ? '✅ 校验通过，JSON 格式正确' : '❌ JSON 无效：' + r.msg;
    });
    wireCopy(body, 'jf_out');
  }
},
{
  id: 'base64', name: 'Base64 编码解码', icon: '🔐', cat: 'convert', color: 'blue',
  desc: '文本与 Base64 互转，支持中文', keywords: 'base64 编码 解码',
  build(body) {
    body.innerHTML = textAreaField('bs_input', '输入文本', '你好，工具盒子！', 5) +
      `<div class="btn-row">
        <button class="btn btn-primary" id="bs_enc">编码 → Base64</button>
        <button class="btn btn-outline" id="bs_dec">← 解码</button>
      </div>` + resultArea('bs_out', '结果');
  },
  wire(body) {
    body.querySelector('#bs_enc').addEventListener('click', () => {
      try { body.querySelector('#bs_out').value = btoa(unescape(encodeURIComponent(body.querySelector('#bs_input').value))); }
      catch (e) { toast('编码失败'); }
    });
    body.querySelector('#bs_dec').addEventListener('click', () => {
      try { body.querySelector('#bs_out').value = decodeURIComponent(escape(atob(body.querySelector('#bs_input').value.trim()))); }
      catch (e) { toast('解码失败，请检查 Base64 内容'); }
    });
    wireCopy(body, 'bs_out');
  }
},
{
  id: 'urlencode', name: 'URL 编码解码', icon: '🔗', cat: 'convert', color: 'teal',
  desc: 'URL 参数编码与解码', keywords: 'url 编码 解码 encode',
  build(body) {
    body.innerHTML = textAreaField('ue_input', '输入文本', 'https://example.com/?q=工具盒子', 4) +
      `<div class="btn-row">
        <button class="btn btn-primary" id="ue_enc">编码</button>
        <button class="btn btn-outline" id="ue_dec">解码</button>
      </div>` + resultArea('ue_out', '结果');
  },
  wire(body) {
    body.querySelector('#ue_enc').addEventListener('click', () => { body.querySelector('#ue_out').value = encodeURIComponent(body.querySelector('#ue_input').value); });
    body.querySelector('#ue_dec').addEventListener('click', () => {
      try { body.querySelector('#ue_out').value = decodeURIComponent(body.querySelector('#ue_input').value); }
      catch (e) { toast('解码失败'); }
    });
    wireCopy(body, 'ue_out');
  }
},
{
  id: 'timestamp', name: '时间戳转换', icon: '🕐', cat: 'convert', color: 'violet',
  desc: 'Unix 时间戳与日期时间互转', keywords: '时间戳 日期 时间 转换 unix',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>时间戳（秒 / 毫秒）</label><input id="ts_in" type="text" placeholder="${Math.floor(Date.now() / 1000)}"></div>
        <div class="field"><label>日期时间</label><input id="ts_date" type="text" placeholder="2026-12-18 13:00:00"></div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" id="ts_toDate">时间戳 → 日期</button>
        <button class="btn btn-outline" id="ts_toTs">日期 → 时间戳</button>
        <button class="btn btn-outline" id="ts_now">当前时间</button>
      </div>` + resultArea('ts_out', '结果');
  },
  wire(body) {
    body.querySelector('#ts_toDate').addEventListener('click', () => {
      let n = Number(body.querySelector('#ts_in').value.trim());
      if (!n) { toast('请输入时间戳'); return; }
      if (String(Math.abs(n)).length <= 10) n *= 1000;
      const d = new Date(n);
      body.querySelector('#ts_out').value = isNaN(d.getTime()) ? '无效时间戳' :
        d.toLocaleString('zh-CN', { hour12: false }) + '\nUTC: ' + d.toISOString();
    });
    body.querySelector('#ts_toTs').addEventListener('click', () => {
      const d = new Date(body.querySelector('#ts_date').value.trim().replace(/-/g, '/'));
      body.querySelector('#ts_out').value = isNaN(d.getTime()) ? '无效日期' :
        '秒: ' + Math.floor(d.getTime() / 1000) + '\n毫秒: ' + d.getTime();
    });
    body.querySelector('#ts_now').addEventListener('click', () => {
      const now = Date.now();
      body.querySelector('#ts_in').value = Math.floor(now / 1000);
      body.querySelector('#ts_date').value = new Date().toLocaleString('zh-CN', { hour12: false });
      body.querySelector('#ts_out').value = '秒: ' + Math.floor(now / 1000) + '\n毫秒: ' + now;
    });
    wireCopy(body, 'ts_out');
  }
},
{
  id: 'colorconv', name: '颜色转换', icon: '🎨', cat: 'convert', color: 'rose',
  desc: 'HEX / RGB 颜色值互相转换', keywords: '颜色 hex rgb 转换 色值',
  build(body) {
    body.innerHTML = `<div class="field-row">
        <div class="field"><label>HEX 色值</label><input id="cl_hex" type="text" placeholder="#5b5bd6"></div>
        <div class="field"><label>RGB 色值</label><input id="cl_rgb" type="text" placeholder="91, 91, 214"></div>
      </div>
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
        <input type="color" id="cl_picker" value="#5b5bd6" style="width:56px;height:44px;border:none;background:none;cursor:pointer">
        <span class="hint">点击左侧色块取色，或在上方输入色值</span>
      </div>` + resultArea('cl_out', '结果');
  },
  wire(body) {
    const hex2rgb = (hex) => { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const update = (hex) => {
      try {
        const [r, g, bl] = hex2rgb(hex);
        body.querySelector('#cl_hex').value = '#' + [r, g, bl].map(x => x.toString(16).padStart(2, '0')).join('');
        body.querySelector('#cl_rgb').value = `${r}, ${g}, ${bl}`;
        body.querySelector('#cl_picker').value = body.querySelector('#cl_hex').value;
        body.querySelector('#cl_out').value = `HEX: ${body.querySelector('#cl_hex').value}\nRGB: rgb(${r}, ${g}, ${bl})`;
      } catch (e) { toast('请输入有效的 HEX 色值'); }
    };
    body.querySelector('#cl_hex').addEventListener('input', (e) => { if (/^#?[0-9a-fA-F]{6}$/.test(e.target.value)) update(e.target.value); });
    body.querySelector('#cl_picker').addEventListener('input', (e) => update(e.target.value));
    body.querySelector('#cl_rgb').addEventListener('input', (e) => {
      const m = e.target.value.match(/(\d+)\D+(\d+)\D+(\d+)/);
      if (m) update('#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''));
    });
    update('#5b5bd6');
    wireCopy(body, 'cl_out');
  }
}
);
