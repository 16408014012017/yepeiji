/* ============================================================
   工具盒子 · 趣味 / 开发工具
   （手持弹幕 / 格子纸 / curl 转代码）
   ============================================================ */

/* ==================== 手持弹幕 ==================== */
TOOLS.push({
  id: 'danmaku', name: '手持弹幕', icon: '📱', cat: 'fun', color: 'rose',
  desc: '滚动大字弹幕，接机应援、醒目提示', keywords: '弹幕 手持 滚动 大字 应援 接机 屏幕',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>弹幕文字</label>
        <textarea id="dm_text" rows="2" placeholder="输入要滚动显示的文字">欢迎光临！</textarea></div>
      <div class="field-row">
        <div class="field"><label>文字颜色</label><input type="color" id="dm_color" value="#ffffff" style="width:100%;height:42px;padding:2px"></div>
        <div class="field"><label>背景颜色</label><input type="color" id="dm_bg" value="#e03131" style="width:100%;height:42px;padding:2px"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>滚动速度：<span id="dm_sval">10</span>秒/圈</label>
          <input id="dm_speed" type="range" min="2" max="30" value="10" style="width:100%;padding:0"></div>
        <div class="field"><label>字号：<span id="dm_fval">80</span>px</label>
          <input id="dm_font" type="range" min="30" max="160" value="80" style="width:100%;padding:0"></div>
      </div>
      <label style="font-size:13px;display:flex;align-items:center;gap:6px;margin-bottom:14px"><input type="checkbox" id="dm_reverse" style="width:auto"> 反向滚动（从右到左）</label>
      <div class="btn-row"><button class="btn btn-primary" id="dm_start">▶ 全屏显示</button></div>
      <p class="hint">点击全屏后，再用手机或电脑全屏显示即可。按 Esc 退出。</p>`;
  },
  wire(body) {
    body.querySelector('#dm_speed').addEventListener('input', e => body.querySelector('#dm_sval').textContent = e.target.value);
    body.querySelector('#dm_font').addEventListener('input', e => body.querySelector('#dm_fval').textContent = e.target.value);
    body.querySelector('#dm_start').addEventListener('click', () => {
      const text = body.querySelector('#dm_text').value.trim() || ' ';
      const color = body.querySelector('#dm_color').value;
      const bg = body.querySelector('#dm_bg').value;
      const dur = +body.querySelector('#dm_speed').value;
      const font = +body.querySelector('#dm_font').value;
      const reverse = body.querySelector('#dm_reverse').checked;
      const overlay = document.createElement('div');
      overlay.id = 'dm_overlay';
      overlay.style.cssText = `position:fixed;inset:0;z-index:99999;background:${bg};overflow:hidden;display:flex;align-items:center;cursor:pointer`;
      const track = document.createElement('div');
      track.style.cssText = `white-space:nowrap;font-size:${font}px;font-weight:700;color:${color};will-change:transform;animation:dmScroll ${dur}s linear infinite${reverse ? ' reverse' : ''}`;
      const span = document.createElement('span');
      span.textContent = text + '　　' + text + '　　';
      track.appendChild(span);
      overlay.appendChild(track);
      const style = document.createElement('style');
      style.id = 'dm_style';
      style.textContent = `@keyframes dmScroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}`;
      document.head.appendChild(style);
      const close = () => { overlay.remove(); style.remove(); document.removeEventListener('keydown', onKey); };
      const onKey = e => { if (e.key === 'Escape') close(); };
      overlay.addEventListener('click', close);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(overlay);
    });
  }
});

/* ==================== 格子纸 ==================== */
TOOLS.push({
  id: 'gridpaper', name: '格子纸生成', icon: '▦', cat: 'fun', color: 'navy',
  desc: '生成方格、田字格、米字格、五线谱并下载', keywords: '格子纸 方格 田字格 米字格 五线谱 练字 打印',
  build(body) {
    body.innerHTML = `
      <div class="field-row">
        <div class="field"><label>格子类型</label><select id="gp_type">
          <option value="square">方格纸</option>
          <option value="tian">田字格</option>
          <option value="mi">米字格</option>
          <option value="music">五线谱</option>
        </select></div>
        <div class="field"><label>纸张方向</label><select id="gp_orient">
          <option value="portrait">竖向</option>
          <option value="landscape">横向</option>
        </select></div>
      </div>
      <div class="field-row">
        <div class="field"><label>格子大小（px）</label><input id="gp_size" type="number" value="60" min="20" max="120"></div>
        <div class="field"><label>线条颜色</label><input type="color" id="gp_color" value="#4a90d9" style="width:100%;height:42px;padding:2px"></div>
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="gp_run">生成预览</button>
        <button class="btn btn-outline" id="gp_dl">下载 PNG</button></div>
      <div style="text-align:center;background:#f8f9fd;border-radius:12px;padding:12px;max-height:420px;overflow:auto">
        <canvas id="gp_canvas" style="max-width:100%;background:#fff"></canvas></div>
      <p class="hint">按 A4 比例生成，下载后可直接打印。</p>`;
  },
  wire(body) {
    const canvas = body.querySelector('#gp_canvas');
    const draw = () => {
      const portrait = body.querySelector('#gp_orient').value === 'portrait';
      const W = portrait ? 1240 : 1754, H = portrait ? 1754 : 1240;
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      const color = body.querySelector('#gp_color').value;
      const size = +body.querySelector('#gp_size').value || 60;
      const type = body.querySelector('#gp_type').value;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      const margin = 60;
      if (type === 'music') {
        const groupH = size * 1.6;
        for (let gy = margin; gy + groupH < H - margin; gy += groupH) {
          for (let l = 0; l < 5; l++) {
            const y = gy + l * (size / 5);
            ctx.beginPath(); ctx.moveTo(margin, y); ctx.lineTo(W - margin, y); ctx.stroke();
          }
          const barW = (W - 2 * margin) / 4;
          for (let b = 0; b < 4; b++) {
            const x = margin + b * barW;
            ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + size * 0.8); ctx.stroke();
          }
        }
      } else {
        for (let y = margin; y + size <= H - margin; y += size) {
          for (let x = margin; x + size <= W - margin; x += size) {
            ctx.strokeRect(x, y, size, size);
            if (type === 'tian') {
              ctx.beginPath(); ctx.moveTo(x + size / 2, y); ctx.lineTo(x + size / 2, y + size);
              ctx.moveTo(x, y + size / 2); ctx.lineTo(x + size, y + size / 2); ctx.stroke();
            } else if (type === 'mi') {
              ctx.beginPath();
              ctx.moveTo(x + size / 2, y); ctx.lineTo(x + size / 2, y + size);
              ctx.moveTo(x, y + size / 2); ctx.lineTo(x + size, y + size / 2);
              ctx.moveTo(x, y); ctx.lineTo(x + size, y + size);
              ctx.moveTo(x + size, y); ctx.lineTo(x, y + size);
              ctx.stroke();
            }
          }
        }
      }
      body.querySelector('#gp_dl').dataset.url = canvas.toDataURL('image/png');
    };
    body.querySelector('#gp_run').addEventListener('click', draw);
    body.querySelector('#gp_dl').addEventListener('click', function () {
      const url = this.dataset.url || canvas.toDataURL('image/png');
      const a = document.createElement('a'); a.href = url; a.download = '格子纸.png'; a.click();
    });
    draw();
  }
});

/* ==================== curl 命令转代码 ==================== */
TOOLS.push({
  id: 'curl2code', name: 'curl 转代码', icon: '⌨️', cat: 'fun', color: 'blue',
  desc: '把 curl 命令转成 Python / JS / Go 等代码', keywords: 'curl 转 代码 python javascript go php 请求',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>粘贴 curl 命令</label>
        <textarea id="c2c_input" rows="5" placeholder="curl -X POST https://api.example.com/v1 -H &quot;Authorization: Bearer xxx&quot; -d '{"a":1}'">curl -X POST 'https://api.example.com/v1/user' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"name":"张三","age":18}'</textarea></div>
      <div class="field"><label>目标语言</label><select id="c2c_lang">
        <option value="python">Python (requests)</option>
        <option value="js">JavaScript (fetch)</option>
        <option value="node">Node.js (axios)</option>
        <option value="go">Go (net/http)</option>
        <option value="php">PHP (cURL)</option>
      </select></div>
      <div class="btn-row"><button class="btn btn-primary" id="c2c_run">转换代码</button></div>
      <div class="result-box"><label>生成的代码<span class="copy-float" data-copy="c2c_out">📋 复制</span></label>
        <textarea id="c2c_out" readonly style="min-height:200px;font-family:monospace"></textarea></div>`;
  },
  wire(body) {
    const parseCurl = (raw) => {
      const tokens = raw.replace(/\\\s*\n/g, ' ').match(/(?:'[^']*'|"[^"]*"|\S+)/g) || [];
      let method = '', url = '', headers = [], data = null, i = 0;
      if (tokens[0] === 'curl') i = 1;
      while (i < tokens.length) {
        const t = tokens[i];
        if (t === '-X' || t === '--request') { method = (tokens[++i] || '').toUpperCase(); }
        else if (t === '-H' || t === '--header') { const h = (tokens[++i] || '').replace(/^['"]|['"]$/g, ''); const idx = h.indexOf(':'); if (idx > 0) headers.push([h.slice(0, idx).trim(), h.slice(idx + 1).trim()]); }
        else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') { data = (tokens[++i] || '').replace(/^['"]|['"]$/g, ''); }
        else if (t === '-u' || t === '--user') { const u = tokens[++i] || ''; headers.push(['Authorization', 'Basic ' + btoa(u)]); }
        else if (t === '-A' || t === '--user-agent') { headers.push(['User-Agent', tokens[++i] || '']); }
        else if (t.startsWith('http://') || t.startsWith('https://')) { url = t.replace(/^['"]|['"]$/g, ''); }
        i++;
      }
      if (!method) method = data ? 'POST' : 'GET';
      return { method, url, headers, data };
    };
    const gen = (r, lang) => {
      const q = s => JSON.stringify(s || '');
      const hdrs = r.headers.reduce((o, [k, v]) => (o[k] = v, o), {});
      if (lang === 'python') {
        const lines = ['import requests', '', 'url = ' + q(r.url)];
        if (Object.keys(hdrs).length) lines.push('headers = ' + JSON.stringify(hdrs, null, 4).replace(/"/g, "'"));
        let call = `requests.${r.method.toLowerCase()}(url`;
        if (Object.keys(hdrs).length) call += ', headers=headers';
        if (r.data) call += ', data=' + q(r.data);
        call += ')';
        lines.push('', 'response = ' + call, 'print(response.status_code)', 'print(response.text)');
        return lines.join('\n');
      }
      if (lang === 'js') {
        const lines = [];
        const opts = { method: q(r.method) };
        if (Object.keys(hdrs).length) opts.headers = hdrs;
        if (r.data) opts.body = q(r.data);
        lines.push('const response = await fetch(' + q(r.url) + ', {');
        lines.push('  method: ' + q(r.method) + ',');
        if (Object.keys(hdrs).length) lines.push('  headers: ' + JSON.stringify(hdrs, null, 2) + ',');
        if (r.data) lines.push('  body: ' + q(r.data) + ',');
        lines.push('});', 'const data = await response.json();', 'console.log(data);');
        return lines.join('\n');
      }
      if (lang === 'node') {
        const lines = ["const axios = require('axios');", ''];
        const cfg = { method: r.method.toLowerCase(), url: r.url };
        if (Object.keys(hdrs).length) cfg.headers = hdrs;
        if (r.data) cfg.data = r.data;
        lines.push('axios({', JSON.stringify(cfg, null, 2), '})', '  .then(res => console.log(res.data))', '  .catch(err => console.error(err));');
        return lines.join('\n');
      }
      if (lang === 'go') {
        const lines = ['package main', '', 'import (', '  "fmt"', '  "net/http"', '  "strings"', ')', '', 'func main() {',
          `  req, _ := http.NewRequest(${q(r.method)}, ${q(r.url)}, ` + (r.data ? `strings.NewReader(${q(r.data)})` : 'nil') + ')'];
        Object.entries(hdrs).forEach(([k, v]) => lines.push(`  req.Header.Set(${q(k)}, ${q(v)})`));
        lines.push('  client := &http.Client{}', '  resp, err := client.Do(req)', '  if err != nil { fmt.Println(err); return }',
          '  defer resp.Body.Close()', '  fmt.Println("Status:", resp.Status)', '}');
        return lines.join('\n');
      }
      if (lang === 'php') {
        const lines = ['<?php', '$ch = curl_init();', `curl_setopt($ch, CURLOPT_URL, ${q(r.url)});`,
          `curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${q(r.method)});`, 'curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);'];
        if (Object.keys(hdrs).length) lines.push('curl_setopt($ch, CURLOPT_HTTPHEADER, ' + JSON.stringify(Object.entries(hdrs).map(([k, v]) => k + ': ' + v)) + ');');
        if (r.data) lines.push(`curl_setopt($ch, CURLOPT_POSTFIELDS, ${q(r.data)});`);
        lines.push('$result = curl_exec($ch);', 'curl_close($ch);', 'echo $result;');
        return lines.join('\n');
      }
      return '';
    };
    body.querySelector('#c2c_run').addEventListener('click', () => {
      const raw = body.querySelector('#c2c_input').value.trim();
      if (!raw) { toast('请粘贴 curl 命令'); return; }
      try {
        const r = parseCurl(raw);
        if (!r.url) { toast('未识别到 URL，请检查命令'); return; }
        body.querySelector('#c2c_out').value = gen(r, body.querySelector('#c2c_lang').value);
        toast('✅ 转换完成');
      } catch (e) { toast('转换失败：' + e.message); }
    });
    body.querySelector('#c2c_lang').addEventListener('change', () => {
      const raw = body.querySelector('#c2c_input').value.trim();
      if (raw) body.querySelector('#c2c_run').click();
    });
    wireCopy(body, 'c2c_out');
  }
});
