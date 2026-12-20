# 工具盒子 · 在线工具导航站（纯净版）

一个纯静态、非商业的在线工具导航站：239 个实用工具、17 个分类、3240 所高校数据，以及站点数据看板。

> **这是去除广告招商与 VIP 收费后的纯净版**，不含任何商业推广、收款码、激活码兑换或后台管理功能，适合部署到 GitHub Pages 等禁止商业用途的静态托管平台。

## 技术栈

纯 HTML + CSS + 原生 JavaScript，无需构建工具，无需后端服务器。

## 本地预览

直接双击 `index.html` 用浏览器打开即可；或在目录下运行：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 目录说明

| 文件 | 用途 |
|---|---|
| `index.html` | 主站首页 |
| `tools.html` | 纯静态工具目录页（供搜索引擎抓取） |
| `app.js` | 主站逻辑（登录、工具渲染、AI 调用） |
| `tools*.js` | 各类工具实现（共 239 个） |
| `universities-data.js` | 全国高校数据 |
| `robots.txt` / `sitemap.xml` | 搜索引擎配置 |
| `vendor-qrcode.js` | 二维码生成本地库 |

## 部署说明

这是静态站点，可部署到任意静态托管平台：GitHub Pages、Cloudflare Pages、Netlify 等。

**上传到 GitHub Pages**：仓库 Settings → Pages → Source 选 `main` 分支 + `/root`，保存后即可通过 `https://用户名.github.io/仓库名/` 访问。

**说明**：站点内的云端功能（访问统计、AI 助手登录）通过 `app.js` 顶部的 `PUBLIC_CONFIG` 连接 WorkBuddy 云服务。这些是前端公开发布用的配置，不是私密密钥。若云端服务不可用，全部 239 个本地工具仍可正常使用，仅统计和 AI 助手受影响。

**独立域名**：`canonical`、`sitemap.xml`、`robots.txt` 目前指向 `https://yanpjuan.cn/`。若用 GitHub Pages 或其他域名，请全局替换这些文件里的域名。

## SEO 验证

`index.html` 和 `tools.html` 的 `<head>` 里预留了 `SEO_VERIFY_SLOT` 注释，用于粘贴 Google / 百度的站点验证 meta 标签。
