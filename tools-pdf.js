/* ============================================================
   工具盒子 · PDF 文档工具 + 资源入口
   （依赖：window.jspdf.jsPDF、window.JSZip）
   ============================================================ */

/* ==================== 资源入口 ==================== */
TOOLS.push({
  id: 'adobe', name: 'Adobe 全家桶资源', icon: '🅰️', cat: 'design', color: 'rose',
  desc: 'Adobe 全家桶下载与安装教程文档', keywords: 'adobe ps ai pr ae 全家桶 软件 安装 教程',
  link: 'https://www.yuque.com/yuanjiajia-b0v67/uxn4vr/hwvzz1i7fik749v3?singleDoc#'
});

/* ==================== 照片转 PDF ==================== */
TOOLS.push({
  id: 'img2pdf', name: '照片转 PDF', icon: '🖼️', cat: 'pdf', color: 'navy',
  desc: '多张照片合成一个 PDF，可调页面尺寸与顺序', keywords: '照片 图片 转 pdf 合成 jpg png 图片转pdf',
  build(body) {
    body.innerHTML = `
      <div class="field">
        <label>选择照片（可多选，支持 JPG / PNG / WEBP）</label>
        <input type="file" id="i2p_file" accept="image/*" multiple style="padding:10px">
      </div>
      <div class="field-row">
        <div class="field"><label>页面尺寸</label><select id="i2p_size">
          <option value="a4">A4</option>
          <option value="letter">Letter</option>
          <option value="fit">跟随第一张图片</option>
        </select></div>
        <div class="field"><label>方向</label><select id="i2p_orient">
          <option value="auto">自动</option>
          <option value="portrait">竖向</option>
          <option value="landscape">横向</option>
        </select></div>
      </div>
      <div class="field-row">
        <div class="field"><label>填充方式</label><select id="i2p_fit">
          <option value="contain">完整显示（留白）</option>
          <option value="cover">铺满页面（裁切）</option>
        </select></div>
        <div class="field"><label>页边距（mm）</label><input id="i2p_margin" type="number" value="0" min="0" max="40"></div>
      </div>
      <div id="i2p_list" class="pdf-thumbs"></div>
      <div class="btn-row">
        <button class="btn btn-primary" id="i2p_run">生成 PDF</button>
        <button class="btn btn-outline" id="i2p_clear">清空</button>
      </div>
      <p class="hint" id="i2p_status">图片仅在本地浏览器处理，不会上传。</p>`;
  },
  wire(body) {
    let items = []; // { dataUrl, type, w, h }
    const list = body.querySelector('#i2p_list');
    const status = body.querySelector('#i2p_status');

    const renderList = () => {
      if (!items.length) { list.innerHTML = ''; return; }
      list.innerHTML = items.map((it, i) => `
        <div class="pdf-thumb" data-i="${i}">
          <img src="${it.dataUrl}" alt="第${i + 1}张">
          <div class="pdf-thumb-bar">
            <span>${i + 1}</span>
            <span class="pdf-thumb-ops">
              <button data-op="up" title="上移">↑</button>
              <button data-op="down" title="下移">↓</button>
              <button data-op="del" title="删除">✕</button>
            </span>
          </div>
        </div>`).join('');
      list.querySelectorAll('.pdf-thumb').forEach(el => {
        el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
          const i = +el.dataset.i, op = btn.dataset.op;
          if (op === 'del') items.splice(i, 1);
          else if (op === 'up' && i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; }
          else if (op === 'down' && i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; }
          renderList();
        }));
      });
      status.textContent = `已选择 ${items.length} 张图片，将生成 ${items.length} 页 PDF。`;
    };

    body.querySelector('#i2p_file').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
      if (!files.length) return;
      let pending = files.length;
      files.forEach(f => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const m = reader.result.match(/data:image\/([a-zA-Z0-9]+)/) || [];
            const ext = (m[1] || 'jpeg').toLowerCase();
            const type = ext === 'png' ? 'PNG' : (ext === 'webp' ? 'WEBP' : 'JPEG');
            items.push({ dataUrl: reader.result, type, w: img.width, h: img.height });
            if (--pending === 0) { e.target.value = ''; renderList(); }
          };
          img.onerror = () => { if (--pending === 0) { e.target.value = ''; renderList(); } };
          img.src = reader.result;
        };
        reader.readAsDataURL(f);
      });
    });

    body.querySelector('#i2p_clear').addEventListener('click', () => {
      items = []; renderList(); status.textContent = '已清空，请重新选择照片。';
    });

    body.querySelector('#i2p_run').addEventListener('click', () => {
      if (!items.length) { toast('请先选择照片'); return; }
      if (!window.jspdf) { toast('PDF 组件加载中，请稍后重试'); return; }
      const btn = body.querySelector('#i2p_run');
      btn.disabled = true; btn.textContent = '生成中…';
      try {
        const { jsPDF } = window.jspdf;
        const sizeSel = body.querySelector('#i2p_size').value;
        const orientSel = body.querySelector('#i2p_orient').value;
        const fit = body.querySelector('#i2p_fit').value;
        const margin = Math.max(0, +body.querySelector('#i2p_margin').value || 0);

        let format = sizeSel === 'letter' ? 'letter' : 'a4';
        let orientation = orientSel;
        const first = items[0];
        if (sizeSel === 'fit') {
          format = [first.w * 0.264583, first.h * 0.264583]; // px -> mm @96dpi
          orientation = orientSel === 'auto' ? (first.w >= first.h ? 'landscape' : 'portrait') : orientSel;
        } else if (orientation === 'auto') {
          orientation = 'portrait';
        }
        const doc = new jsPDF({ orientation, unit: 'mm', format });

        items.forEach((it, i) => {
          if (i > 0) doc.addPage();
          const pw = doc.internal.pageSize.getWidth();
          const ph = doc.internal.pageSize.getHeight();
          const availW = pw - margin * 2, availH = ph - margin * 2;
          const imgRatio = it.w / it.h, boxRatio = availW / availH;
          let w, h, x, y;
          if (fit === 'cover') {
            if (imgRatio > boxRatio) { h = availH; w = h * imgRatio; x = margin + (availW - w) / 2; y = margin; }
            else { w = availW; h = w / imgRatio; x = margin; y = margin + (availH - h) / 2; }
          } else {
            if (imgRatio > boxRatio) { w = availW; h = w / imgRatio; x = margin; y = margin + (availH - h) / 2; }
            else { h = availH; w = h * imgRatio; x = margin + (availW - w) / 2; y = margin; }
          }
          doc.addImage(it.dataUrl, it.type, x, y, w, h, undefined, 'FAST');
        });
        doc.save('照片合并.pdf');
        toast(`✅ 已生成 PDF，共 ${items.length} 页`);
      } catch (e) {
        toast('生成失败：' + (e.message || '未知错误'));
      } finally {
        btn.disabled = false; btn.textContent = '生成 PDF';
      }
    });
  }
});

/* ==================== PPT 转 PDF ==================== */
TOOLS.push({
  id: 'ppt2pdf', name: 'PPT 转 PDF', icon: '📽️', cat: 'pdf', color: 'violet',
  desc: '将 PPTX 幻灯片转为 PDF，保留每页文字与图片', keywords: 'ppt pptx 转 pdf 幻灯片 演示文稿 转换',
  build(body) {
    body.innerHTML = `
      <div class="upgrade-hint" style="background:linear-gradient(135deg,#eef1ff,#e7f5ff);border-color:#d4d4f5;color:#3b5bdb">
        ℹ️ 本地转换：提取每页幻灯片的文字与图片排版成 PDF。复杂动画、SmartArt、图表特效可能无法完全还原，建议转换后检查。
      </div>
      <div class="field">
        <label>选择 PPTX 文件（.pptx，暂不支持旧版 .ppt）</label>
        <input type="file" id="p2p_file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" style="padding:10px">
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="p2p_run">转换为 PDF</button></div>
      <p class="hint" id="p2p_fileinfo"></p>
      <p class="hint" id="p2p_status">文件仅在本地浏览器处理，不会上传到服务器。</p>`;
  },
  wire(body) {
    let fileObj = null;
    body.querySelector('#p2p_file').addEventListener('change', (e) => {
      fileObj = (e.target.files || [])[0] || null;
      body.querySelector('#p2p_fileinfo').textContent = fileObj
        ? `已选择：${fileObj.name}（${(fileObj.size / 1024 / 1024).toFixed(2)} MB）` : '';
    });

    body.querySelector('#p2p_run').addEventListener('click', async () => {
      if (!fileObj) { toast('请先选择 PPTX 文件'); return; }
      if (!fileObj.name.toLowerCase().endsWith('.pptx')) { toast('目前仅支持 .pptx，请把旧版 .ppt 另存为 .pptx'); return; }
      if (typeof JSZip === 'undefined') { toast('转换组件加载中，请稍后重试'); return; }
      if (!window.jspdf) { toast('PDF 组件加载中，请稍后重试'); return; }
      const btn = body.querySelector('#p2p_run');
      const status = body.querySelector('#p2p_status');
      btn.disabled = true; btn.textContent = '转换中…';

      try {
        const { jsPDF } = window.jspdf;
        status.textContent = '正在解析文件…';
        const buf = await fileObj.arrayBuffer();
        const zip = await JSZip.loadAsync(buf);

        // 幻灯片 XML，按页码排序
        const slideFiles = Object.keys(zip.files)
          .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
          .sort((a, b) => +a.match(/slide(\d+)\.xml/)[1] - +b.match(/slide(\d+)\.xml/)[1]);
        if (!slideFiles.length) throw new Error('未找到幻灯片，文件可能不是有效的 PPTX');

        // 媒体映射：路径 -> { dataUrl, type }
        const mediaMap = {};
        for (const mf of Object.keys(zip.files).filter(n => /^ppt\/media\//.test(n))) {
          const lower = mf.toLowerCase();
          let type = null;
          if (/\.png$/.test(lower)) type = 'PNG';
          else if (/\.(jpe?g)$/.test(lower)) type = 'JPEG';
          else if (/\.gif$/.test(lower)) type = 'GIF';
          else if (/\.webp$/.test(lower)) type = 'WEBP';
          if (!type) continue; // 跳过浏览器不支持的 emf/wmf 矢量图
          const b64 = await zip.file(mf).async('base64');
          mediaMap[mf] = { dataUrl: `data:image/${type === 'JPEG' ? 'jpeg' : type.toLowerCase()};base64,${b64}`, type };
        }

        // 幻灯片宽高比（EMU），默认 16:9
        let slideW = 12192000, slideH = 6858000;
        const presXml = zip.file('ppt/presentation.xml');
        if (presXml) {
          const px = await presXml.async('string');
          const sz = px.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
          if (sz) { slideW = +sz[1]; slideH = +sz[2]; }
        }
        const doc = new jsPDF({
          orientation: slideW / slideH >= 1 ? 'landscape' : 'portrait',
          unit: 'mm', format: 'a4'
        });

        const decodeXml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

        // 解析 rels：把相对路径规范成 ppt/media/...
        const resolveMediaPath = (target, relBase) => {
          const stack = relBase.split('/');
          stack.pop();
          target.split('/').forEach(seg => {
            if (seg === '..') stack.pop();
            else if (seg !== '.' && seg) stack.push(seg);
          });
          return stack.join('/');
        };

        for (let idx = 0; idx < slideFiles.length; idx++) {
          if (idx > 0) doc.addPage();
          status.textContent = `正在处理第 ${idx + 1} / ${slideFiles.length} 页…`;
          const xml = await zip.file(slideFiles[idx]).async('string');

          // 文字
          const texts = [];
          const tRe = /<a:t>([\s\S]*?)<\/a:t>/g;
          let tm;
          while ((tm = tRe.exec(xml))) {
            const t = decodeXml(tm[1]).trim();
            if (t) texts.push(t);
          }

          // 该页图片（通过 rels 关联）
          const slideNo = slideFiles[idx].match(/slide(\d+)\.xml/)[1];
          const relPath = `ppt/slides/_rels/slide${slideNo}.xml.rels`;
          const pageImgs = [];
          const relFile = zip.file(relPath);
          if (relFile) {
            const relXml = await relFile.async('string');
            const rRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g;
            let rm;
            while ((rm = rRe.exec(relXml))) {
              const resolved = resolveMediaPath(rm[2], relPath);
              if (mediaMap[resolved]) pageImgs.push(mediaMap[resolved]);
            }
          }
          const seen = new Set();
          const uniqueImgs = pageImgs.filter(m => {
            const k = m.dataUrl.slice(0, 100);
            if (seen.has(k)) return false; seen.add(k); return true;
          });

          const pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight();
          const margin = 10;
          let textTop = margin;

          if (uniqueImgs.length) {
            const cols = uniqueImgs.length === 1 ? 1 : 2;
            const rows = Math.ceil(uniqueImgs.length / cols);
            const gap = 4;
            const imgAreaH = (ph - margin * 2) * (uniqueImgs.length === 1 ? 0.82 : 0.62);
            const imgAreaW = pw - margin * 2;
            const cellW = (imgAreaW - gap * (cols - 1)) / cols;
            const cellH = (imgAreaH - gap * (rows - 1)) / rows;
            uniqueImgs.slice(0, cols * rows).forEach((m, mi) => {
              const col = mi % cols, row = Math.floor(mi / cols);
              doc.addImage(m.dataUrl, m.type, margin + col * (cellW + gap), margin + row * (cellH + gap), cellW, cellH, undefined, 'FAST');
            });
            textTop = margin + imgAreaH + 6;
          }

          if (texts.length) {
            const font = 11;
            doc.setFont('helvetica', 'normal').setFontSize(font).setTextColor(40, 40, 50);
            const lines = doc.splitTextToSize(texts.join('  ·  '), pw - margin * 2);
            const maxLines = Math.max(1, Math.floor((ph - textTop - margin) / (font * 0.42)));
            doc.text(lines.slice(0, maxLines), margin, textTop);
            if (lines.length > maxLines) {
              doc.setFontSize(8).setTextColor(150, 150, 160);
              doc.text('…（文字过长，部分已省略）', margin, ph - margin);
            }
          } else if (!uniqueImgs.length) {
            doc.setFontSize(12).setTextColor(160, 160, 170);
            doc.text('（此页无可提取的文字或图片）', margin, margin + 8);
          }
        }

        const outName = fileObj.name.replace(/\.pptx$/i, '') + '.pdf';
        doc.save(outName);
        status.textContent = `✅ 已生成 ${outName}，共 ${slideFiles.length} 页。请检查排版效果。`;
        toast(`✅ 转换完成，共 ${slideFiles.length} 页`);
      } catch (e) {
        toast('转换失败：' + (e.message || '未知错误'));
        status.textContent = '转换失败：' + (e.message || '未知错误') + '，请确认是有效的 .pptx 文件。';
      } finally {
        btn.disabled = false; btn.textContent = '转换为 PDF';
      }
    });
  }
});
