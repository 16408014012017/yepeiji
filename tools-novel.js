/* ============================================================
   小说创作工具集 · tools-novel.js
   免费工具：码字统计 / 人物取名 / 文笔体检 / 大纲管理器
   AI 工具：续写 / 人设 / 大纲 / 对话 / 书名简介 / 润色
   依赖 app.js 全局：TOOLS, escapeHtml, toast, openModal,
     copyText, checkAiQuota, callAI, currentSession, currentPlan
   依赖 tools.js：resultArea, textAreaField, wireCopy, escapeRegex
   ============================================================ */

// ---------- 本地存储安全封装 ----------
function _lsGet(k, fallback) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
  catch (e) { return fallback; }
}
function _lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; }
  catch (e) { return false; }
}

/* ==================== 免费工具 ==================== */

// 1. 码字统计器
TOOLS.push({
  id: 'novel_counter', name: '码字统计器', icon: '✍️', cat: 'novel', color: 'navy',
  desc: '实时统计字数、段落、预计阅读时长，设定每日码字目标，记录进度', keywords: '码字 字数 统计 小说 写作 目标 阅读时长',
  build(body) {
    body.innerHTML = `
      <div class="field-row">
        <div class="field"><label>每日码字目标</label><input id="nc_goal" type="number" min="1" placeholder="如：3000" value="3000"></div>
        <div class="field"><label>今日已写（可手动填，也可由下方文本自动统计）</label><input id="nc_manual" type="number" min="0" placeholder="留空则用下方文本字数"></div>
      </div>
      <div class="field"><label>粘贴或输入你的正文</label><textarea id="nc_text" placeholder="在这里写作或粘贴章节内容…" style="min-height:180px"></textarea></div>
      <div class="stat-chips" id="nc_stats"></div>
      <div class="nc-goal" id="nc_goalbox"></div>
      <div class="hint">进度保存在本机浏览器，刷新不丢失。所有内容仅在本机统计，不上传。</div>`;
  },
  wire(body) {
    const text = body.querySelector('#nc_text');
    const goal = body.querySelector('#nc_goal');
    const manual = body.querySelector('#nc_manual');
    const stats = body.querySelector('#nc_stats');
    const goalbox = body.querySelector('#nc_goalbox');
    const KEY = 'toolbox_novel_goal_v1';
    const saved = _lsGet(KEY, null);
    if (saved && saved.goal) goal.value = saved.goal;
    const update = () => {
      const v = text.value;
      const chars = v.replace(/\s/g, '').length;
      const cn = (v.match(/[\u4e00-\u9fa5]/g) || []).length;
      const paras = v.split(/\n+/).filter(x => x.trim()).length;
      const minutes = Math.max(1, Math.round(chars / 300));
      const manualVal = parseInt(manual.value, 10);
      const written = !isNaN(manualVal) && manual.value !== '' ? manual : chars;
      stats.innerHTML = `
        <div class="stat-chip">总字符 <b>${v.length}</b></div>
        <div class="stat-chip">正文汉字 <b>${cn}</b></div>
        <div class="stat-chip">不含空格 <b>${v.replace(/\s/g, '').length}</b></div>
        <div class="stat-chip">段落 <b>${paras}</b></div>
        <div class="stat-chip">预计阅读 <b>约 ${minutes} 分钟</b></div>`;
      const g = parseInt(goal.value, 10) || 3000;
      const pct = Math.min(100, Math.round(written / g * 100));
      goalbox.innerHTML = `
        <div class="nc-goal-head"><span>今日码字进度</span><b>${written} / ${g} 字（${pct}%）</b></div>
        <div class="nc-bar"><div class="nc-bar-fill" style="width:${pct}%"></div></div>
        <div class="nc-goal-foot">${pct >= 100 ? '🎉 今日目标达成，辛苦了！' : '还差 ' + (g - written) + ' 字达成目标'}</div>`;
      _lsSet(KEY, { goal: g });
    };
    [text, goal, manual].forEach(el => el.addEventListener('input', update));
    update();
  }
});

// 2. 人物取名生成器
TOOLS.push({
  id: 'novel_name', name: '人物取名', icon: '📛', cat: 'novel', color: 'blue',
  desc: '古风、现代、仙侠、科幻等风格姓名一键生成，批量抽取可复制', keywords: '取名 起名 名字 人物 角色 古风 仙侠 小说',
  build(body) {
    body.innerHTML = `
      <div class="field-row">
        <div class="field"><label>取名风格</label>
          <select id="nn_style">
            <option value="gufeng_m">古风 · 男</option>
            <option value="gufeng_f">古风 · 女</option>
            <option value="xiandai_m">现代 · 男</option>
            <option value="xiandai_f">现代 · 女</option>
            <option value="xianxia">仙侠 / 修真</option>
            <option value="wuxia">江湖 / 武侠</option>
            <option value="kehuan">科幻 / 未来</option>
          </select>
        </div>
        <div class="field"><label>生成数量</label><input id="nn_count" type="number" min="1" max="30" value="10"></div>
      </div>
      <div class="field"><label>指定姓氏（可选）</label><input id="nn_surname" placeholder="留空则随机，可填：李、欧阳、慕容…"></div>
      <div class="btn-row">
        <button class="btn btn-primary" id="nn_run">生成名字</button>
        <button class="btn btn-outline" id="nn_copy">复制全部</button>
      </div>
      <div class="nn-grid" id="nn_grid"><div class="hint">选择风格后点击生成，名字在本地随机组合产生。</div></div>`;
  },
  wire(body) {
    const S = {
      single: '李王张刘陈杨赵黄周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾萧田董潘袁于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严武戴莫孔向汤'.split(''),
      double: '欧阳上官司马诸葛东方独孤南宫宇文长孙慕容司徒公孙轩辕令狐夏侯澹台皇甫尉迟公羊'.split('|'),
      gufeng_m: '轩然辰逸寒渊清玄墨云风夜凌霄泽霖景珩瑜瑾峥嵘翊翔鲲鹏宸翰耕耘谦牧之恒彦彬哲启明远行知白慕辞谨言景行高山流水'.match(/..?/g),
      gufeng_f: '雨萱瑶琴书画诗词歌舞纤柔婉静雅娴淑慧敏灵秀媚嫣妍丽华纯真善美梦幻雪月花影凝盼眉眸芷若汐澜霏薇蔷菱荷莲菡岚霁霞缨络绫素锦瑟笙箫笛筝'.match(/..?/g),
      xiandai_m: '伟强军磊洋勇杰涛明超平刚文辉俊峰浩宇轩豪泽晨阳帆航睿哲涵博宇恒毅诚诺言'.match(/..?/g),
      xiandai_f: '芳娜敏静丽娟艳霞兰玉雪梅琳婷洁颖璐瑶怡欣妍涵语梦雅诗若曦薇萱晴悦'.match(/..?/g),
      xianxia: '无极太虚紫宸青阳玄霄凌天慕仙云隐清虚道玄灵霆星辰浩劫鸿蒙太乙纯阳九幽赤霄寒潭孤影长歌'.match(/..?/g),
      wuxia: '无情无涯孤城笑傲长风逐月惊鸿踏雪断水流云铁山寒江落日孤雁飞花摘叶问剑听雨'.match(/..?/g),
      kehuan: '星河光年量子矩阵深空轨道极光星尘源能赛博零度维度光速脉冲量子裂空彗星'.match(/..?/g)
    };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const run = () => {
      const style = body.querySelector('#nn_style').value;
      let n = parseInt(body.querySelector('#nn_count').value, 10) || 10;
      n = Math.max(1, Math.min(30, n));
      const forced = body.querySelector('#nn_surname').value.trim();
      const pool = ['xianxia', 'wuxia', 'kehuan'].includes(style) ? S.xianxia.concat(S.wuxia, S.kehuan) : S[style];
      const out = [];
      for (let i = 0; i < n * 3 && out.length < n; i++) {
        const sur = forced ? forced : (Math.random() < 0.12 ? pick(S.double) : pick(S.single));
        const a = pick(pool), b = Math.random() < 0.45 ? pick(pool) : '';
        const name = sur + a + b;
        if (!out.includes(name)) out.push(name);
      }
      body.querySelector('#nn_grid').innerHTML = out.map(x => `<span class="nn-chip" data-name="${escapeHtml(x)}">${escapeHtml(x)}</span>`).join('');
    };
    body.querySelector('#nn_run').addEventListener('click', run);
    body.querySelector('#nn_copy').addEventListener('click', () => {
      const names = Array.from(body.querySelectorAll('.nn-chip')).map(x => x.dataset.name);
      if (!names.length) { toast('请先生成名字'); return; }
      copyText(names.join('\n'));
    });
    body.querySelector('#nn_grid').addEventListener('click', (e) => {
      const chip = e.target.closest('.nn-chip');
      if (chip) copyText(chip.dataset.name);
    });
  }
});

// 3. 文笔体检
TOOLS.push({
  id: 'novel_check', name: '文笔体检', icon: '🩺', cat: 'novel', color: 'teal',
  desc: '检测重复用词、超长句、的得地滥用、口水词，给出文笔评分与改进建议', keywords: '文笔 检测 体检 重复 病句 的得地 小说 润色',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>粘贴需要体检的正文</label><textarea id="nk_text" placeholder="粘贴一段小说正文…" style="min-height:180px"></textarea></div>
      <div class="btn-row"><button class="btn btn-primary" id="nk_run">开始体检</button></div>
      <div id="nk_result"></div>`;
  },
  wire(body) {
    body.querySelector('#nk_run').addEventListener('click', () => {
      const v = body.querySelector('#nk_text').value.trim();
      if (!v) { toast('请先粘贴正文'); return; }
      const chars = v.replace(/\s/g, '').length;
      // 分句
      const sents = v.split(/[。！？!?；;\n]+/).map(s => s.trim()).filter(Boolean);
      const longSents = sents.filter(s => s.replace(/\s/g, '').length > 40);
      // 高频双字词（排除虚词）
      const stop = new Set('我们你们他们自己这个那个因为所以但是如果就是而且然后一个一些没有可以知道什么怎么这样那样这时候已经还是只是对于通过以及其实觉得好像可能也许'.match(/..?/g));
      const freq = {};
      const clean = v.replace(/[^\u4e00-\u9fa5]/g, '');
      for (let i = 0; i < clean.length - 1; i++) {
        const w = clean.slice(i, i + 2);
        if (stop.has(w)) continue;
        freq[w] = (freq[w] || 0) + 1;
      }
      const top = Object.entries(freq).filter(([w, c]) => c >= 4).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const de = (v.match(/的/g) || []).length;
      const de2 = (v.match(/得/g) || []).length;
      const di = (v.match(/地/g) || []).length;
      const fillers = ['然后', '就是', '其实', '总之', '不知道为什么', '不知道怎么', '一下子', '不知道不觉', '不由得', '仿佛似乎'];
      const fillerHits = fillers.map(f => [f, (v.split(f).length - 1)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
      const avg = sents.length ? Math.round(chars / sents.length) : 0;
      // 评分
      let score = 100;
      score -= Math.min(20, longSents.length * 4);
      score -= Math.min(15, top.length * 2);
      score -= Math.min(15, fillerHits.reduce((s, x) => s + x[1], 0) * 2);
      score -= de > chars / 12 ? 10 : 0;
      score = Math.max(30, score);
      const level = score >= 85 ? '优秀' : score >= 70 ? '良好' : score >= 55 ? '及格' : '待提升';
      const tips = [];
      if (longSents.length) tips.push(`有 ${longSents.length} 个超过 40 字的长句，建议拆分，读起来更顺畅。`);
      if (top.length) tips.push(`高频词「${top.slice(0, 3).map(x => x[0]).join('、')}」重复偏多，可换用近义词。`);
      if (fillerHits.length) tips.push(`口水词「${fillerHits.slice(0, 3).map(x => x[0]).join('、')}」出现较多，适当删减更利落。`);
      if (de > chars / 12) tips.push('「的」使用偏密集，部分可省略或用更具体的动词替代。');
      if (!tips.length) tips.push('没有发现明显问题，文笔流畅，继续保持！');
      body.querySelector('#nk_result').innerHTML = `
        <div class="nk-score">
          <div class="nk-score-num">${score}<span>分</span></div>
          <div class="nk-score-meta"><b>文笔评级：${level}</b><div>共检测 ${chars} 字 / ${sents.length} 句，平均句长 ${avg} 字</div></div>
        </div>
        <div class="stat-chips">
          <div class="stat-chip">超长句 <b>${longSents.length}</b></div>
          <div class="stat-chip">的 / 得 / 地 <b>${de} / ${de2} / ${di}</b></div>
          <div class="stat-chip">口水词 <b>${fillerHits.reduce((s, x) => s + x[1], 0)}</b></div>
          <div class="stat-chip">高频重复词 <b>${top.length}</b></div>
        </div>
        <div class="nk-tips"><b>改进建议</b><ul>${tips.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>
        ${longSents.length ? `<div class="nk-long"><b>超长句示例（前 3 条）</b>${longSents.slice(0, 3).map(s => `<div class="nk-long-item">${escapeHtml(s.slice(0, 60))}${s.length > 60 ? '…' : ''}</div>`).join('')}</div>` : ''}
        <div class="hint">评分是基于文本的机械检测，仅供写作参考，不代表作品质量。</div>`;
    });
  }
});

// 4. 大纲管理器
TOOLS.push({
  id: 'novel_outline', name: '大纲管理器', icon: '🗂️', cat: 'novel', color: 'violet',
  desc: '分章节管理故事大纲，本地自动保存，支持排序、导出为文本', keywords: '大纲 章节 规划 剧情 小说 管理器',
  build(body) {
    body.innerHTML = `
      <div class="hint" style="margin-bottom:12px">大纲自动保存在本机浏览器，刷新不丢失。数据仅存本地，不上传。</div>
      <div class="field"><label>新章节标题</label><div class="no-addrow"><input id="no_title" placeholder="如：第一章 命运的相遇"><button class="btn btn-primary" id="no_add">添加章节</button></div></div>
      <div class="field"><label>章节内容 / 要点</label><textarea id="no_content" placeholder="写下这一章的剧情要点…" style="min-height:80px"></textarea></div>
      <div id="no_list" class="no-list"></div>
      <div class="btn-row">
        <button class="btn btn-outline" id="no_export">📄 导出全文</button>
        <button class="btn btn-outline" id="no_copy">📋 复制大纲</button>
        <button class="btn btn-outline no-danger" id="no_clear">🗑 清空全部</button>
      </div>`;
  },
  wire(body) {
    const KEY = 'toolbox_novel_outline_v1';
    let items = _lsGet(KEY, []);
    if (!Array.isArray(items)) items = [];
    const list = body.querySelector('#no_list');
    const save = () => _lsSet(KEY, items);
    const render = () => {
      if (!items.length) {
        list.innerHTML = '<div class="hint">还没有章节，先在上方添加一个吧。</div>';
        return;
      }
      list.innerHTML = items.map((it, i) => `
        <div class="no-item" data-i="${i}">
          <div class="no-item-head">
            <span class="no-idx">${i + 1}</span>
            <input class="no-title-in" data-i="${i}" value="${escapeHtml(it.title)}" placeholder="章节标题">
            <span class="no-ops">
              <button data-op="up" data-i="${i}" title="上移">↑</button>
              <button data-op="down" data-i="${i}" title="下移">↓</button>
              <button data-op="del" data-i="${i}" title="删除">✕</button>
            </span>
          </div>
          <textarea class="no-content-in" data-i="${i}" placeholder="剧情要点…">${escapeHtml(it.content || '')}</textarea>
        </div>`).join('');
    };
    render();
    body.querySelector('#no_add').addEventListener('click', () => {
      const t = body.querySelector('#no_title').value.trim() || ('第 ' + (items.length + 1) + ' 章');
      const c = body.querySelector('#no_content').value.trim();
      items.push({ title: t, content: c });
      save();
      body.querySelector('#no_title').value = '';
      body.querySelector('#no_content').value = '';
      render();
      toast('已添加章节');
    });
    list.addEventListener('input', (e) => {
      const i = e.target.dataset.i;
      if (i === undefined) return;
      if (e.target.classList.contains('no-title-in')) items[+i].title = e.target.value;
      else if (e.target.classList.contains('no-content-in')) items[+i].content = e.target.value;
      save();
    });
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-op]');
      if (!btn) return;
      const i = +btn.dataset.i, op = btn.dataset.op;
      if (op === 'del') items.splice(i, 1);
      else if (op === 'up' && i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; }
      else if (op === 'down' && i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; }
      save(); render();
    });
    const asText = () => items.map((it, i) => `${it.title}\n${it.content || ''}`).join('\n\n');
    body.querySelector('#no_export').addEventListener('click', () => {
      if (!items.length) { toast('大纲为空'); return; }
      const blob = new Blob([asText()], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '小说大纲.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    body.querySelector('#no_copy').addEventListener('click', () => {
      if (!items.length) { toast('大纲为空'); return; }
      copyText(asText());
    });
    body.querySelector('#no_clear').addEventListener('click', () => {
      if (!items.length) { toast('大纲已是空的'); return; }
      if (!window.confirm('确定清空全部章节？此操作不可恢复。')) return;
      items = []; save(); render(); toast('已清空');
    });
  }
});

/* ==================== AI 创作工具 ==================== */
const NOVEL_AI_PROMPTS = {
  ncontinue: {
    title: 'AI 剧情续写', icon: '✒️', color: 'navy',
    ph: '粘贴前文片段，例如：他推开门，屋里一片漆黑，突然…',
    sys: '你是一位资深网络小说作家，擅长紧凑的剧情推进和悬念设置。请根据用户提供的前文，自然流畅地续写后续情节，保持原有的人称、语气和风格，字数在 400-800 字之间。直接输出正文，不要解释。',
    btn: '续写剧情'
  },
  nchar: {
    title: 'AI 人物设定', icon: '🧩', color: 'blue',
    ph: '描述角色概念，例如：一位背负家族血仇的年轻剑客…',
    sys: '你是一位小说人物设计专家。请根据用户给出的角色概念，生成一份完整的人物设定，包含：姓名、身份背景、外貌特征、性格特点、核心动机、人物弱点、标志性习惯或口头禅。条理清晰，直接输出设定内容。',
    btn: '生成人设'
  },
  noutline: {
    title: 'AI 故事大纲', icon: '📖', color: 'teal',
    ph: '输入题材与想法，例如：都市异能，主角能听见物品的心声…',
    sys: '你是一位小说策划编辑。请根据用户给出的题材和想法，设计一份完整的故事大纲，包含：故事梗概、世界观设定、主要人物（3-5 个）、分卷或分章节的剧情脉络（至少 8 个节点）、高潮与结局设计。结构清晰，直接输出。',
    btn: '生成大纲'
  },
  ndialog: {
    title: 'AI 角色对话', icon: '💬', color: 'violet',
    ph: '描述场景与人物关系，例如：师徒二人在雨夜诀别，师父隐瞒了真相…',
    sys: '你是一位擅长写对话的小说作者。请根据用户描述的场景和人物关系，写一段生动的角色对话，人物说话要符合各自身份与性格，有情绪张力和潜台词，字数 300-600 字。直接输出对话正文，不要解释。',
    btn: '生成对话'
  },
  ntitle: {
    title: 'AI 书名简介', icon: '🏷️', color: 'rose',
    ph: '输入小说题材与核心看点，例如：穿越成古代仵作，靠验尸破案…',
    sys: '你是一位网文运营专家，擅长起吸引人的书名和简介。请根据用户给出的题材，生成 5 个有吸引力的书名（风格各异），并为其中最好的一个写一段 100-150 字的精彩简介，突出核心看点和钩子。直接输出结果。',
    btn: '生成书名简介'
  },
  npolish: {
    title: 'AI 文风润色', icon: '✨', color: 'navy',
    ph: '粘贴需要润色的正文片段…',
    sys: '你是一位文字润色专家。请在保持用户原文核心意思和情节不变的前提下，润色文字：优化用词、调整句式节奏、增强画面感和感染力，使文笔更流畅生动。不要改变情节，不要过度堆砌辞藻。直接输出润色后的正文，不要解释。',
    btn: '润色文字'
  }
};

Object.entries(NOVEL_AI_PROMPTS).forEach(([key, cfg]) => {
  TOOLS.push({
    id: 'novel_ai_' + key, name: cfg.title, icon: cfg.icon, cat: 'novel', color: cfg.color,
    desc: cfg.sys.slice(0, 22) + '…', keywords: 'ai 小说 ' + cfg.title + ' 创作 写作', pro: true,
    build(body) {
      body.innerHTML = `<div class="upgrade-hint" id="nai_hint">🤖 此功能由 AI 驱动，登录后可免费使用。</div>` +
        `<div class="field"><label>请输入内容</label><textarea id="nai_input" placeholder="${cfg.ph}" style="min-height:150px"></textarea></div>` +
        `<div class="btn-row"><button class="btn btn-primary" id="nai_run">${cfg.btn}</button></div>` +
        `<div class="result-box"><label>创作结果<span class="copy-float" data-copy="nai_out">📋 复制</span></label>
          <div class="ai-result" id="nai_out">等待生成…</div></div>`;
    },
    wire(body) {
      const runBtn = body.querySelector('#nai_run');
      const out = body.querySelector('#nai_out');
      const hint = body.querySelector('#nai_hint');
      const refreshHint = () => {
        if (!currentSession) {
          hint.innerHTML = '🔒 请先登录再使用 AI 功能 <button class="btn btn-primary btn-sm" id="nai_login">去登录</button>';
          const lg = body.querySelector('#nai_login');
          if (lg) lg.addEventListener('click', () => openModal('authModal'));
          return;
        }
        hint.innerHTML = '✅ 已登录，AI 功能免费使用';
      };
      refreshHint();
      runBtn.addEventListener('click', async () => {
        const text = body.querySelector('#nai_input').value.trim();
        if (!text) { toast('请输入内容'); return; }
        const quota = await checkAiQuota();
        if (!quota.allowed) { refreshHint(); return; }
        await callAI(cfg.sys, text, out, runBtn);
        refreshHint();
      });
      const cp = body.querySelector('[data-copy="nai_out"]');
      if (cp) cp.addEventListener('click', () => {
        const t = out.textContent;
        if (t && t !== '等待生成…') copyText(t); else toast('暂无内容');
      });
    }
  });
});
