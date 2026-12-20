/* ============================================================
   工具盒子 · 图片处理工具（压缩 / 格式转换 / 尺寸调整）
   纯 canvas 实现，无需外部库
   ============================================================ */

function _imgFileToBitmap(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve({ img, url: reader.result, name: file.name, size: file.size, type: file.type });
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function _canvasToBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(b => resolve(b), type, quality));
}

function _fmtSize(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

/* ==================== 图片压缩 ==================== */
TOOLS.push({
  id: 'imgcompress', name: '图片压缩', icon: '🗜️', cat: 'image', color: 'navy',
  desc: '压缩图片体积，保持清晰度，可批量处理', keywords: '图片 压缩 减小 体积 jpg png 照片 变 小',
  build(body) {
    body.innerHTML = `
      <div class="field">
        <label>选择图片（可多选）</label>
        <input type="file" id="ic_file" accept="image/*" multiple style="padding:10px">
      </div>
      <div class="field-row">
        <div class="field"><label>压缩质量：<span id="ic_qval">75</span>%</label>
          <input id="ic_quality" type="range" min="10" max="95" value="75" style="width:100%;padding:0"></div>
        <div class="field"><label>输出格式</label><select id="ic_format">
          <option value="image/jpeg">JPG（体积更小）</option>
          <option value="image/webp">WEBP（更优压缩）</option>
          <option value="image/png">PNG（无损）</option>
        </select></div>
      </div>
      <p class="hint">质量越低体积越小。JPG/WEBP 支持质量调节；PNG 为无损格式，压缩主要靠缩小尺寸。</p>
      <div id="ic_list" class="pdf-thumbs"></div>
      <div class="btn-row"><button class="btn btn-primary" id="ic_run">开始压缩</button></div>
      <div id="ic_result" class="ic-result"></div>`;
  },
  wire(body) {
    let items = [];
    const list = body.querySelector('#ic_list');
    const result = body.querySelector('#ic_result');
    body.querySelector('#ic_quality').addEventListener('input', e => {
      body.querySelector('#ic_qval').textContent = e.target.value;
    });
    const render = () => {
      if (!items.length) { list.innerHTML = ''; return; }
      list.innerHTML = items.map((it, i) => `
        <div class="pdf-thumb" data-i="${i}">
          <img src="${it.url}" alt="${i + 1}">
          <div class="pdf-thumb-bar"><span>${it.name.slice(0, 10)}</span>
            <button data-op="del" title="移除" style="border:none;background:transparent;cursor:pointer;color:#e03131">✕</button>
          </div>
        </div>`).join('');
      list.querySelectorAll('button[data-op="del"]').forEach(btn => btn.addEventListener('click', () => {
        items.splice(+btn.closest('.pdf-thumb').dataset.i, 1); render();
      }));
    };
    body.querySelector('#ic_file').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
      for (const f of files) {
        try { items.push(await _imgFileToBitmap(f)); } catch (_) {}
      }
      e.target.value = '';
      result.innerHTML = ''; render();
    });
    body.querySelector('#ic_run').addEventListener('click', async () => {
      if (!items.length) { toast('请先选择图片'); return; }
      const btn = body.querySelector('#ic_run');
      btn.disabled = true; btn.textContent = '压缩中…';
      const quality = +body.querySelector('#ic_quality').value / 100;
      const fmt = body.querySelector('#ic_format').value;
      const ext = fmt === 'image/png' ? 'png' : (fmt === 'image/webp' ? 'webp' : 'jpg');
      const rows = [];
      try {
        for (const it of items) {
          const c = document.createElement('canvas');
          c.width = it.img.width; c.height = it.img.height;
          const ctx = c.getContext('2d');
          if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
          ctx.drawImage(it.img, 0, 0);
          const blob = await _canvasToBlob(c, fmt, quality);
          const dataUrl = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
          rows.push({ name: it.name.replace(/\.[^.]+$/, '') + '.' + ext, dataUrl, before: it.size, after: blob.size });
        }
        const totalBefore = rows.reduce((s, r) => s + r.before, 0);
        const totalAfter = rows.reduce((s, r) => s + r.after, 0);
        const pct = totalBefore ? Math.max(0, (1 - totalAfter / totalBefore) * 100) : 0;
        result.innerHTML = `<div class="ic-summary">✅ 压缩完成：${_fmtSize(totalBefore)} → <b>${_fmtSize(totalAfter)}</b>，共减小 <b>${pct.toFixed(1)}%</b></div>
          ${rows.map((r, i) => `<div class="ic-row"><span>${escapeHtml(r.name)}</span>
            <span class="ic-dim">${_fmtSize(r.before)} → ${_fmtSize(r.after)}</span>
            <button class="btn btn-outline btn-sm" data-dl="${i}">下载</button></div>`).join('')}
          <div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" id="ic_all">全部下载</button></div>`;
        result.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
          const r = rows[+b.dataset.dl]; const a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name; a.click();
        }));
        result.querySelector('#ic_all').addEventListener('click', () => {
          rows.forEach((r, i) => setTimeout(() => { const a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name; a.click(); }, i * 250));
        });
        toast('✅ 压缩完成');
      } catch (e) { toast('压缩失败：' + e.message); }
      finally { btn.disabled = false; btn.textContent = '开始压缩'; }
    });
  }
});

/* ==================== 图片格式转换 ==================== */
TOOLS.push({
  id: 'imgformat', name: '图片格式转换', icon: '🔀', cat: 'image', color: 'teal',
  desc: 'JPG / PNG / WEBP 互转，支持批量', keywords: '图片 格式 转换 jpg png webp 互转',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>选择图片（可多选）</label>
        <input type="file" id="if_file" accept="image/*" multiple style="padding:10px"></div>
      <div class="field"><label>转换为</label><select id="if_format">
        <option value="image/jpeg">JPG</option>
        <option value="image/png">PNG</option>
        <option value="image/webp">WEBP</option>
      </select></div>
      <div class="field" id="if_qwrap"><label>质量：<span id="if_qval">90</span>%</label>
        <input id="if_quality" type="range" min="10" max="100" value="90" style="width:100%;padding:0"></div>
      <div id="if_list" class="pdf-thumbs"></div>
      <div class="btn-row"><button class="btn btn-primary" id="if_run">开始转换</button></div>
      <div id="if_result" class="ic-result"></div>`;
  },
  wire(body) {
    let items = [];
    const list = body.querySelector('#if_list');
    const result = body.querySelector('#if_result');
    const fmtSel = body.querySelector('#if_format');
    const qwrap = body.querySelector('#if_qwrap');
    const updateQ = () => { body.querySelector('#if_qval').textContent = body.querySelector('#if_quality').value; qwrap.style.display = fmtSel.value === 'image/png' ? 'none' : ''; };
    fmtSel.addEventListener('change', updateQ);
    body.querySelector('#if_quality').addEventListener('input', updateQ);
    updateQ();
    const render = () => {
      if (!items.length) { list.innerHTML = ''; return; }
      list.innerHTML = items.map((it, i) => `<div class="pdf-thumb" data-i="${i}"><img src="${it.url}" alt="${i + 1}">
        <div class="pdf-thumb-bar"><span>${it.name.slice(0, 10)}</span>
        <button data-del title="移除" style="border:none;background:transparent;cursor:pointer;color:#e03131">✕</button></div></div>`).join('');
      list.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => {
        items.splice(+btn.closest('.pdf-thumb').dataset.i, 1); render();
      }));
    };
    body.querySelector('#if_file').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
      for (const f of files) { try { items.push(await _imgFileToBitmap(f)); } catch (_) {} }
      e.target.value = ''; result.innerHTML = ''; render();
    });
    body.querySelector('#if_run').addEventListener('click', async () => {
      if (!items.length) { toast('请先选择图片'); return; }
      const btn = body.querySelector('#if_run'); btn.disabled = true; btn.textContent = '转换中…';
      const fmt = fmtSel.value;
      const ext = fmt === 'image/png' ? 'png' : (fmt === 'image/webp' ? 'webp' : 'jpg');
      const quality = +body.querySelector('#if_quality').value / 100;
      const rows = [];
      try {
        for (const it of items) {
          const c = document.createElement('canvas'); c.width = it.img.width; c.height = it.img.height;
          const ctx = c.getContext('2d');
          if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
          ctx.drawImage(it.img, 0, 0);
          const blob = await _canvasToBlob(c, fmt, quality);
          const dataUrl = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
          rows.push({ name: it.name.replace(/\.[^.]+$/, '') + '.' + ext, dataUrl });
        }
        result.innerHTML = `<div class="ic-summary">✅ 已转换 ${rows.length} 张图片</div>` +
          rows.map((r, i) => `<div class="ic-row"><span>${escapeHtml(r.name)}</span>
            <button class="btn btn-outline btn-sm" data-dl="${i}">下载</button></div>`).join('') +
          `<div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" id="if_all">全部下载</button></div>`;
        result.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
          const r = rows[+b.dataset.dl]; const a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name; a.click();
        }));
        result.querySelector('#if_all').addEventListener('click', () => {
          rows.forEach((r, i) => setTimeout(() => { const a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name; a.click(); }, i * 250));
        });
        toast('✅ 转换完成');
      } catch (e) { toast('转换失败：' + e.message); }
      finally { btn.disabled = false; btn.textContent = '开始转换'; }
    });
  }
});

/* ==================== 图片尺寸调整 ==================== */
TOOLS.push({
  id: 'imgresize', name: '图片尺寸调整', icon: '📐', cat: 'image', color: 'violet',
  desc: '按比例缩放图片，自定义宽高或缩放百分比', keywords: '图片 尺寸 调整 缩放 大小 宽高 分辨率',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>选择图片</label>
        <input type="file" id="ir_file" accept="image/*" style="padding:10px"></div>
      <div id="ir_info" class="hint" style="margin-bottom:14px"></div>
      <div class="field"><label>调整方式</label><select id="ir_mode">
        <option value="percent">按百分比缩放</option>
        <option value="pixels">指定宽高（px）</option>
        <option value="preset">常用尺寸预设</option>
      </select></div>
      <div id="ir_percent" class="field"><label>缩放比例：<span id="ir_pval">50</span>%</label>
        <input id="ir_p" type="range" min="1" max="400" value="50" style="width:100%;padding:0"></div>
      <div id="ir_pixels" class="field-row" style="display:none">
        <div class="field"><label>宽度（px）</label><input id="ir_w" type="number" placeholder="宽"></div>
        <div class="field"><label>高度（px）</label><input id="ir_h" type="number" placeholder="高"></div>
      </div>
      <label id="ir_lockwrap" style="font-size:13px;display:flex;align-items:center;gap:6px;margin-bottom:14px">
        <input type="checkbox" id="ir_lock" checked style="width:auto"> 锁定宽高比</label>
      <div id="ir_preset" class="field" style="display:none"><label>预设尺寸</label><select id="ir_ps">
        <option value="1920x1080">1920 × 1080（全高清）</option>
        <option value="1280x720">1280 × 720（720P）</option>
        <option value="1080x1080">1080 × 1080（方形）</option>
        <option value="750x1334">750 × 1334（手机壁纸）</option>
        <option value="413x579">413 × 579（一寸照）</option>
        <option value="295x413">295 × 413（小一寸）</option>
      </select></div>
      <div class="btn-row"><button class="btn btn-primary" id="ir_run">调整尺寸</button></div>
      <div id="ir_result" class="ic-result"></div>`;
  },
  wire(body) {
    let item = null;
    const mode = body.querySelector('#ir_mode');
    const pWrap = body.querySelector('#ir_percent'), pxWrap = body.querySelector('#ir_pixels');
    const presetWrap = body.querySelector('#ir_preset'), lockWrap = body.querySelector('#ir_lockwrap');
    const syncMode = () => {
      pWrap.style.display = mode.value === 'percent' ? '' : 'none';
      pxWrap.style.display = mode.value === 'pixels' ? '' : 'none';
      presetWrap.style.display = mode.value === 'preset' ? '' : 'none';
      lockWrap.style.display = mode.value === 'pixels' ? '' : 'none';
    };
    mode.addEventListener('change', syncMode);
    body.querySelector('#ir_p').addEventListener('input', e => body.querySelector('#ir_pval').textContent = e.target.value);
    body.querySelector('#ir_file').addEventListener('change', async (e) => {
      const f = (e.target.files || [])[0];
      if (!f) return;
      item = await _imgFileToBitmap(f);
      body.querySelector('#ir_info').textContent = `原图：${item.img.width} × ${item.img.height} px · ${_fmtSize(item.size)}`;
      body.querySelector('#ir_w').placeholder = item.img.width;
      body.querySelector('#ir_h').placeholder = item.img.height;
      body.querySelector('#ir_result').innerHTML = '';
    });
    body.querySelector('#ir_w').addEventListener('input', () => {
      if (!item || !body.querySelector('#ir_lock').checked) return;
      const w = +body.querySelector('#ir_w').value;
      if (w > 0) body.querySelector('#ir_h').value = Math.round(w * item.img.height / item.img.width);
    });
    body.querySelector('#ir_h').addEventListener('input', () => {
      if (!item || !body.querySelector('#ir_lock').checked) return;
      const h = +body.querySelector('#ir_h').value;
      if (h > 0) body.querySelector('#ir_w').value = Math.round(h * item.img.width / item.img.height);
    });
    body.querySelector('#ir_run').addEventListener('click', async () => {
      if (!item) { toast('请先选择图片'); return; }
      const modeVal = mode.value;
      let w, h;
      if (mode.value === 'percent') {
        const p = +body.querySelector('#ir_p').value / 100;
        w = Math.round(item.img.width * p); h = Math.round(item.img.height * p);
      } else if (mode.value === 'pixels') {
        w = +body.querySelector('#ir_w').value || item.img.width;
        h = +body.querySelector('#ir_h').value || item.img.height;
      } else {
        const [pw, ph] = body.querySelector('#ir_ps').value.split('x').map(Number);
        const r = Math.min(pw / item.img.width, ph / item.img.height);
        w = Math.round(item.img.width * r); h = Math.round(item.img.height * r);
      }
      if (!w || !h || w < 1 || h < 1 || w > 8000 || h > 8000) { toast('尺寸无效，请在 1–8000 px 之间'); return; }
      const btn = body.querySelector('#ir_run'); btn.disabled = true; btn.textContent = '处理中…';
      try {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(item.img, 0, 0, w, h);
        const fmt = /png/i.test(item.type) ? 'image/png' : 'image/jpeg';
        const ext = fmt === 'image/png' ? 'png' : 'jpg';
        const blob = await _canvasToBlob(c, fmt, 0.92);
        const dataUrl = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
        const outName = item.name.replace(/\.[^.]+$/, '') + '_' + w + 'x' + h + '.' + ext;
        body.querySelector('#ir_info').innerHTML = `原始尺寸：${item.img.width} × ${item.img.height} → 调整后：${w} × ${h}`;
        let resultBox = body.querySelector('#ir_result');
        if (!resultBox) {
          resultBox = document.createElement('div'); resultBox.id = 'ir_result'; resultBox.className = 'ic-result';
          body.appendChild(resultBox);
        }
        resultBox.innerHTML = `<div class="ic-row"><span>${escapeHtml(outName)}</span><button class="btn btn-primary btn-sm" id="ir_dl">下载图片</button></div>`;
        resultBox.querySelector('#ir_dl').addEventListener('click', () => { const a = document.createElement('a'); a.href = dataUrl; a.download = outName; a.click(); });
        toast('✅ 尺寸调整完成');
      } catch (e) { toast('调整失败：' + e.message); }
      finally { btn.disabled = false; btn.textContent = '调整尺寸'; }
    });
  }
});
