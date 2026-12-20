/* ============================================================
   外部组件自愈加载器
   主 CDN 偶发失败时自动从备用 CDN 补载，避免工具静默卡在"加载中"。
   同时暴露 window.libStatus() 供工具给出明确提示。
   ============================================================ */
(function () {
  var CHECKS = [
    { key: 'qrcode', ok: function () { return typeof window.qrcode === 'function'; },
      urls: ['https://unpkg.com/qrcode-generator@1.4.4/qrcode.js', 'https://fastly.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'] },
    { key: 'jspdf', ok: function () { return !!(window.jspdf && window.jspdf.jsPDF); },
      urls: ['https://unpkg.com/jspdf@2.5.2/dist/jspdf.umd.min.js', 'https://fastly.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'] },
    { key: 'jszip', ok: function () { return typeof window.JSZip !== 'undefined'; },
      urls: ['https://unpkg.com/jszip@3.10.1/dist/jszip.min.js', 'https://fastly.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'] },
    { key: 'pdflib', ok: function () { return typeof window.PDFLib !== 'undefined'; },
      urls: ['https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js', 'https://fastly.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'] },
    { key: 'pdfjs', ok: function () { return typeof window.pdfjsLib !== 'undefined'; },
      urls: ['https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js', 'https://fastly.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'] },
    { key: 'lunar', ok: function () { return typeof window.Solar !== 'undefined'; },
      urls: ['https://unpkg.com/lunar-javascript@1.7.1/lunar.min.js', 'https://fastly.jsdelivr.net/npm/lunar-javascript@1.7.1/lunar.min.js'] }
  ];

  function load(url) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = url; s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  var status = {};
  window.libStatus = function () { return status; };
  // 返回缺失组件的可读名称，供工具提示使用
  window.libMissing = function (keys) {
    var s = window.libStatus();
    var bad = (keys || []).filter(function (k) { return s[k] === false; });
    return bad.length ? bad.join('、') + ' 组件加载失败，请检查网络后刷新页面' : '';
  };

  async function ensure() {
    for (var i = 0; i < CHECKS.length; i++) {
      var c = CHECKS[i];
      if (c.ok()) { status[c.key] = true; continue; }
      for (var j = 0; j < c.urls.length; j++) {
        await load(c.urls[j]);
        if (c.ok()) break;
      }
      status[c.key] = c.ok();
      if (!status[c.key]) console.warn('[工具盒子] 组件加载失败：' + c.key);
    }
  }

  function start() { setTimeout(ensure, 400); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
