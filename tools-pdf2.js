/* ============================================================
   工具盒子 · PDF 进阶工具（合并 / 拆分 / 转图片）
   （依赖：window.PDFLib、window.pdfjsLib）
   ============================================================ */

/* ==================== PDF 合并 ==================== */
TOOLS.push({
  id: 'pdfmerge', name: 'PDF 合并', icon: '📚', cat: 'pdf', color: 'navy',
  desc: '多个 PDF 按顺序合并为一个文件', keywords: 'pdf 合并 拼接 多个 合成',
  build(body) {
    body.innerHTML = `
      <div class="upgrade-hint" style="background:linear-gradient(135deg,#eef1ff,#e7f5ff);border-color:#d4d4f5;color:#3b5bdb">
        ℹ️ 按下面的顺序合并多个 PDF。合并后在列表里还可用 ↑ ↓ 调整顺序。
      </div>
      <div class="field"><label>选择 PDF 文件（可多选）</label>
        <input type="file" id="pm_file" accept=".pdf,application/pdf" multiple style="padding:10px"></div>
      <div id="pm_list" class="pdf-filelist"></div>
      <div class="btn-row"><button class="btn btn-primary" id="pm_run">合并 PDF</button></div>
      <p class="hint" id="pm_status">文件仅在本地浏览器处理，不会上传。</p>`;
  },
  wire(body) {
    let files = [];
    const list = body.querySelector('#pm_list');
    const status = body.querySelector('#pm_status');
    const render = () => {
      if (!files.length) { list.innerHTML = ''; return; }
      list.innerHTML = files.map((f, i) => `<div class="pdf-fileitem" data-i="${i}">
        <span class="pdf-fileidx">${i + 1}</span>
        <span class="pdf-filename">${escapeHtml(f.name)}</span>
        <span class="pdf-filesize">${_fmtSize(f.size)}</span>
        <span class="pdf-thumb-ops">
          <button data-op="up" title="上移">↑</button>
          <button data-op="down" title="下移">↓</button>
          <button data-op="del" title="移除">✕</button>
        </span></div>`).join('');
      list.querySelectorAll('.pdf-fileitem').forEach(el => {
        el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
          const i = +el.dataset.i, op = b.dataset.op;
          if (op === 'del') files.splice(i, 1);
          else if (op === 'up' && i > 0) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; }
          else if (op === 'down' && i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; }
          render();
        }));
      });
    };
    body.querySelector('#pm_file').addEventListener('change', (e) => {
      const add = Array.from(e.target.files || []).filter(f => f.name.toLowerCase().endsWith('.pdf'));
      files.push(...add); e.target.value = ''; render();
      status.textContent = `已选择 ${files.length} 个 PDF 文件。`;
    });
    body.querySelector('#pm_run').addEventListener('click', async () => {
      if (files.length < 2) { toast('请至少选择 2 个 PDF 文件'); return; }
      if (!window.PDFLib) { toast('PDF 组件加载中，请稍后重试'); return; }
      const btn = body.querySelector('#pm_run'); btn.disabled = true; btn.textContent = '合并中…';
      status.textContent = '正在合并…';
      try {
        const { PDFDocument } = PDFLib;
        const merged = await PDFDocument.create();
        for (const f of files) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const src = await PDFDocument.load(bytes);
          const pages = await merged.copyPages(src, src.getPageIndices());
          pages.forEach(p => merged.addPage(p));
        }
        const out = await merged.save();
        const blob = new Blob([out], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = '合并后的文件.pdf'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        status.textContent = `✅ 合并完成，共 ${files.length} 个文件。`;
        toast('✅ 合并完成');
      } catch (e) { toast('合并失败：' + e.message); status.textContent = '合并失败：' + e.message; }
      finally { btn.disabled = false; btn.textContent = '合并 PDF'; }
    });
  }
});

/* ==================== PDF 拆分 ==================== */
TOOLS.push({
  id: 'pdfsplit', name: 'PDF 拆分', icon: '✂️', cat: 'pdf', color: 'rose',
  desc: '按页码范围拆分 PDF，或每页拆成单独文件', keywords: 'pdf 拆分 分割 提取 页面 页码',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>选择 PDF 文件</label>
        <input type="file" id="ps_file" accept=".pdf,application/pdf" style="padding:10px"></div>
      <div id="ps_info" class="hint" style="margin-bottom:14px"></div>
      <div class="field"><label>拆分方式</label><select id="ps_mode">
        <option value="each">每一页拆成单独 PDF</option>
        <option value="range">按页码范围提取</option>
      </select></div>
      <div id="ps_range" class="field" style="display:none"><label>页码范围（如 1-3, 5, 8-10）</label>
        <input id="ps_pages" type="text" placeholder="1-3,5,8-10"></div>
      <div class="btn-row"><button class="btn btn-primary" id="ps_run">拆分 PDF</button></div>
      <p class="hint" id="ps_status">文件仅在本地浏览器处理，不会上传。</p>`;
  },
  wire(body) {
    let fileObj = null, pageCount = 0;
    const mode = body.querySelector('#ps_mode');
    const rangeWrap = body.querySelector('#ps_range');
    mode.addEventListener('change', () => { rangeWrap.style.display = mode.value === 'range' ? '' : 'none'; });
    body.querySelector('#ps_file').addEventListener('change', async (e) => {
      fileObj = (e.target.files || [])[0] || null;
      if (!fileObj) { body.querySelector('#ps_info').textContent = ''; return; }
      if (!window.PDFLib) { toast('PDF 组件加载中，请稍后重试'); return; }
      try {
        const bytes = new Uint8Array(await fileObj.arrayBuffer());
        const doc = await PDFLib.PDFDocument.load(bytes);
        pageCount = doc.getPageCount();
        body.querySelector('#ps_info').textContent = `文件：${fileObj.name} · 共 ${pageCount} 页 · ${_fmtSize(fileObj.size)}`;
        body.querySelector('#ps_pages').placeholder = `1-${pageCount}`;
        body.querySelector('#ps_status').textContent = '';
      } catch (err) { toast('读取 PDF 失败：' + err.message); }
    });
    body.querySelector('#ps_run').addEventListener('click', async () => {
      if (!fileObj) { toast('请先选择 PDF 文件'); return; }
      if (!window.PDFLib) { toast('PDF 组件加载中，请稍后重试'); return; }
      const btn = body.querySelector('#ps_run'); btn.disabled = true; btn.textContent = '拆分中…';
      const status = body.querySelector('#ps_status'); status.textContent = '正在拆分…';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = new Uint8Array(await fileObj.arrayBuffer());
        const src = await PDFDocument.load(bytes);
        const total = src.getPageCount();
        const baseName = fileObj.name.replace(/\.pdf$/i, '');
        const downloads = [];

        if (mode.value === 'each') {
          for (let i = 0; i < total; i++) {
            const out = await PDFDocument.create();
            const [page] = await out.copyPages(src, [i]);
            out.addPage(page);
            const data = await out.save();
            downloads.push({ name: `${baseName}_第${i + 1}页.pdf`, data });
          }
        } else {
          const raw = body.querySelector('#ps_pages').value.trim();
          if (!raw) { toast('请输入页码范围'); btn.disabled = false; btn.textContent = '拆分 PDF'; return; }
          const indices = new Set();
          raw.split(/[,，]/).forEach(part => {
            const seg = part.trim(); if (!seg) return;
            if (/^\d+\s*[-～~]\s*\d+$/.test(seg)) {
              const [a, b] = seg.split(/\s*[-～~]\s*/).map(Number);
              for (let n = Math.max(1, a); n <= Math.min(total, b); n++) indices.add(n - 1);
            } else if (/^\d+$/.test(seg)) {
              const n = +seg; if (n >= 1 && n <= total) indices.add(n - 1);
            }
          });
          if (!indices.size) { toast('页码范围无效'); btn.disabled = false; btn.textContent = '拆分 PDF'; return; }
          const out = await PDFDocument.create();
          const pages = await out.copyPages(src, Array.from(indices).sort((a, b) => a - b));
          pages.forEach(p => out.addPage(p));
          const data = await out.save();
          downloads.push({ name: `${baseName}_提取${indices.size}页.pdf`, data });
        }

        downloads.forEach((d, i) => setTimeout(() => {
          const blob = new Blob([d.data], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = d.name; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        }, i * 250));
        status.textContent = `✅ 已拆分出 ${downloads.length} 个文件。`;
        toast(`✅ 拆分完成，共 ${downloads.length} 个文件`);
      } catch (e) { toast('拆分失败：' + e.message); status.textContent = '拆分失败：' + e.message; }
      finally { btn.disabled = false; btn.textContent = '拆分 PDF'; }
    });
  }
});

/* ==================== PDF 转图片 ==================== */
TOOLS.push({
  id: 'pdftoimg', name: 'PDF 转图片', icon: '🖼️', cat: 'pdf', color: 'teal',
  desc: '把 PDF 每页转成图片，可选 JPG / PNG', keywords: 'pdf 转 图片 jpg png 页面 导出',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>选择 PDF 文件</label>
        <input type="file" id="p2i_file" accept=".pdf,application/pdf" style="padding:10px"></div>
      <div class="field-row">
        <div class="field"><label>输出格式</label><select id="p2i_fmt">
          <option value="png">PNG（清晰）</option>
          <option value="jpeg">JPG（体积小）</option>
        </select></div>
        <div class="field"><label>清晰度</label><select id="p2i_scale">
          <option value="1.5">标准（1.5 倍）</option>
          <option value="2">高清（2 倍）</option>
          <option value="1">普通（1 倍）</option>
        </select></div>
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="p2i_run">转换为图片</button></div>
      <p class="hint" id="p2i_status">文件仅在本地浏览器处理，不会上传。页数较多时请耐心等待。</p>`;
  },
  wire(body) {
    let fileObj = null;
    body.querySelector('#p2i_file').addEventListener('change', (e) => {
      fileObj = (e.target.files || [])[0] || null;
      body.querySelector('#p2i_status').textContent = fileObj ? `已选择：${fileObj.name}（${_fmtSize(fileObj.size)}）` : '文件仅在本地浏览器处理，不会上传。';
    });
    body.querySelector('#p2i_run').addEventListener('click', async () => {
      if (!fileObj) { toast('请先选择 PDF 文件'); return; }
      if (typeof pdfjsLib === 'undefined' || !window.pdfjsLib) { toast('PDF 组件加载中，请稍后重试'); return; }
      const btn = body.querySelector('#p2i_run'); btn.disabled = true; btn.textContent = '转换中…';
      const status = body.querySelector('#p2i_status');
      const fmt = body.querySelector('#p2i_fmt').value;
      const scale = +body.querySelector('#p2i_scale').value;
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        const bytes = new Uint8Array(await fileObj.arrayBuffer());
        const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        const baseName = fileObj.name.replace(/\.pdf$/i, '');
        const ext = fmt === 'png' ? 'png' : 'jpg';
        for (let i = 1; i <= pdf.numPages; i++) {
          status.textContent = `正在转换第 ${i} / ${pdf.numPages} 页…`;
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (fmt === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
          await page.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = canvas.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', 0.92);
          const a = document.createElement('a'); a.href = dataUrl; a.download = `${baseName}_第${i}页.${ext}`; a.click();
          await new Promise(r => setTimeout(r, 250));
        }
        status.textContent = `✅ 转换完成，共 ${pdf.numPages} 页图片。`;
        toast(`✅ 已转换 ${pdf.numPages} 页`);
      } catch (e) { toast('转换失败：' + e.message); status.textContent = '转换失败：' + e.message; }
      finally { btn.disabled = false; btn.textContent = '转换为图片'; }
    });
  }
});
