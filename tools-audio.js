/* ============================================================
   工具盒子 · 音频剪辑
   （裁剪片段 / 拼接 / 导出 WAV，纯 Web Audio API）
   ============================================================ */

function _encodeWav(audioBuffer, startSec, endSec) {
  const rate = audioBuffer.sampleRate;
  const channels = audioBuffer.numberOfChannels;
  const start = Math.max(0, Math.floor(startSec * rate));
  const end = Math.min(audioBuffer.length, Math.ceil(endSec * rate));
  const len = Math.max(0, end - start);
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, channels, true); view.setUint32(24, rate, true);
  view.setUint32(28, rate * blockAlign, true); view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, dataSize, true);
  const chans = [];
  for (let c = 0; c < channels; c++) chans.push(audioBuffer.getChannelData(c));
  let off = 44;
  for (let i = start; i < end; i++) {
    for (let c = 0; c < channels; c++) {
      let s = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function _fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60), ms = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

TOOLS.push({
  id: 'audiocut', name: '音频剪辑', icon: '🎧', cat: 'audio', color: 'violet',
  desc: '裁剪音频片段、导出 WAV，无需上传', keywords: '音频 剪辑 裁剪 截取 音乐 铃声 wav mp3',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>选择音频文件（MP3 / WAV / M4A / AAC）</label>
        <input type="file" id="ac_file" accept="audio/*" style="padding:10px"></div>
      <div id="ac_info" class="hint" style="margin-bottom:14px"></div>
      <canvas id="ac_wave" width="800" height="140" style="width:100%;height:140px;background:#f8f9fd;border-radius:10px"></canvas>
      <div class="field-row" style="margin-top:14px">
        <div class="field"><label>开始时间（秒）</label><input id="ac_start" type="number" value="0" min="0" step="0.1"></div>
        <div class="field"><label>结束时间（秒）</label><input id="ac_end" type="number" value="0" min="0" step="0.1"></div>
      </div>
      <div class="hint" id="ac_range" style="margin-bottom:14px"></div>
      <div class="field-row">
        <div class="field"><label>片段起点微调</label><input id="ac_seek" type="range" min="0" max="100" value="0" style="width:100%;padding:0"></div>
        <div class="field"><label>&nbsp;</label><button class="btn btn-outline" id="ac_preview" style="width:100%">▶ 试听片段</button></div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" id="ac_export">导出选中片段 (WAV)</button>
        <button class="btn btn-outline" id="ac_full">导出完整音频 (WAV)</button>
      </div>
      <p class="hint">音频仅在本地浏览器处理，不会上传。导出为无损 WAV 格式；如需 MP3 请用其他工具二次转换。</p>`;
  },
  wire(body) {
    let audioBuffer = null;
    let audioCtx = null;
    const canvas = body.querySelector('#ac_wave');
    const info = body.querySelector('#ac_info');
    const rangeHint = body.querySelector('#ac_range');

    const drawWave = (buf, start, end) => {
      const w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f8f9fd'; ctx.fillRect(0, 0, w, h);
      if (!buf) {
        ctx.fillStyle = '#adb5bd'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('选择音频文件后显示波形', w / 2, h / 2);
        return;
      }
      const data = buf.getChannelData(0);
      const s = Math.max(0, Math.floor(start * buf.sampleRate));
      const e = Math.min(data.length, Math.ceil(end * buf.sampleRate));
      const len = Math.max(1, e - s);
      const step = Math.max(1, Math.floor(len / w));
      ctx.strokeStyle = '#5b5bd6'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        let min = 1, max = -1;
        const from = s + x * step, to = Math.min(e, from + step);
        for (let i = from; i < to; i++) { const v = data[i]; if (v < min) min = v; if (v > max) max = v; }
        const y1 = (1 - max) * h / 2, y2 = (1 - min) * h / 2;
        ctx.moveTo(x, y1); ctx.lineTo(x, y2);
      }
      ctx.stroke();
      ctx.strokeStyle = '#adb5bd'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); ctx.setLineDash([]);
    };
    drawWave(null);

    body.querySelector('#ac_file').addEventListener('change', async (e) => {
      const f = (e.target.files || [])[0];
      if (!f) return;
      info.textContent = `正在读取：${f.name}（${_fmtSize(f.size)}）…`;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const arr = await f.arrayBuffer();
        audioBuffer = await audioCtx.decodeAudioData(arr);
        const dur = audioBuffer.duration;
        body.querySelector('#ac_start').value = 0;
        body.querySelector('#ac_end').value = dur.toFixed(1);
        body.querySelector('#ac_end').max = dur;
        info.textContent = `文件：${f.name} · 时长 ${_fmtTime(dur)} · ${audioBuffer.sampleRate} Hz · ${audioBuffer.numberOfChannels === 1 ? '单声道' : '立体声'}`;
        rangeHint.textContent = `选中片段：${_fmtTime(0)} → ${_fmtTime(dur)}（时长 ${_fmtTime(dur)}）`;
        drawWave(audioBuffer, 0, dur);
      } catch (err) { info.textContent = '读取失败：' + err.message + '，请确认是有效的音频文件。'; }
    });

    const updateRange = () => {
      if (!audioBuffer) return;
      let s = +body.querySelector('#ac_start').value || 0;
      let en = +body.querySelector('#ac_end').value || 0;
      const dur = audioBuffer.duration;
      s = Math.max(0, Math.min(s, dur));
      en = Math.max(s + 0.01, Math.min(en, dur));
      rangeHint.textContent = `选中片段：${_fmtTime(s)} → ${_fmtTime(en)}（时长 ${_fmtTime(en - s)}）`;
      drawWave(audioBuffer, s, en);
    };
    body.querySelector('#ac_start').addEventListener('input', updateRange);
    body.querySelector('#ac_end').addEventListener('input', updateRange);

    let playing = null;
    body.querySelector('#ac_preview').addEventListener('click', () => {
      if (!audioBuffer) { toast('请先选择音频文件'); return; }
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const s = +body.querySelector('#ac_start').value || 0;
      const en = +body.querySelector('#ac_end').value || audioBuffer.duration;
      if (en <= s) { toast('结束时间需大于开始时间'); return; }
      if (playing) { try { playing.stop(); } catch (_) {} playing = null; }
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(audioCtx.destination);
      src.start(0, s, en - s);
      playing = src;
      body.querySelector('#ac_preview').textContent = '■ 停止';
      src.onended = () => { playing = null; body.querySelector('#ac_preview').textContent = '▶ 试听片段'; };
    });

    body.querySelector('#ac_export').addEventListener('click', () => {
      if (!audioBuffer) { toast('请先选择音频文件'); return; }
      const s = +body.querySelector('#ac_start').value || 0;
      const en = +body.querySelector('#ac_end').value || 0;
      if (en <= s) { toast('结束时间需大于开始时间'); return; }
      try {
        const blob = _encodeWav(audioBuffer, s, en);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = '音频片段.wav'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        toast(`✅ 已导出片段（${_fmtTime(en - s)}）`);
      } catch (e) { toast('导出失败：' + e.message); }
    });

    body.querySelector('#ac_full').addEventListener('click', () => {
      if (!audioBuffer) { toast('请先选择音频文件'); return; }
      try {
        const blob = _encodeWav(audioBuffer, 0, audioBuffer.duration);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = '完整音频.wav'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        toast('✅ 已导出完整音频');
      } catch (e) { toast('导出失败：' + e.message); }
    });
  }
});
