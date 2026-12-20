/* ============================================================
   工具盒子 · 全行业资源导航
   数据驱动生成外链卡片，合并进现有分类，不新增分类。
   内置已收录网址去重，避免和现有资源卡片重复。
   ============================================================ */

(function () {
  // 已收录网址（规范化后比较：去协议、去 www、去尾斜杠）
  var EXISTING = [
    'unsplash.com','pexels.com','pixabay.com','iconfont.cn','canva.cn','gaoding.com',
    'colorhunt.co','undraw.co','icourse163.org','basic.smartedu.cn','runoob.com',
    'bilibili.com','nlc.cn','photopea.com','tinypng.com','remove.bg','docs.qq.com',
    'processon.com','wenshushu.cn','123apps.com','fontawesome.com','iconpark.oceanengine.com',
    'github.com','stackoverflow.com','zcool.com.cn','huaban.com','gtn9.com','ui.cn',
    'uisdc.com','bigbigwork.com','js.design','pixso.cn','chuangkit.com','hellofont.cn',
    'maoken.com','coolors.co','color.adobe.com','zhongguose.com','iconify.design',
    'lucide.dev','svgrepo.com','58pic.com','588ku.com','ibaotu.com','nipic.com',
    'ooopic.com','51yuansu.com','51miz.com','90sheji.com','qiuziti.com','100font.com',
    'zihun.com','fonts.net.cn','nipponcolors.com','huemint.com','uicolors.app',
    'storyset.com','blush.design','3dicons.co','mockupworld.co','mastergo.com',
    'modao.cc','lanhuapp.com','huke88.com','poocg.com','mihuashi.com','shejijingsai.com',
    'yuque.com/yuanjiajia-b0v67/uxn4vr/hwvzz1i7fik749v3'
  ];

  function normalize(u) {
    return String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();
  }
  var seen = {};
  EXISTING.forEach(function (u) { seen[normalize(u)] = true; });

  // 每条：[名称, 图标, 网址, 简介, 搜索关键词]
  var GROUPS = [
    {
      cat: 'web', color: 'blue', items: [
        ['Gitee 码云','🈶','https://gitee.com','国内最大代码托管平台，访问快','gitee 代码 托管 开源 仓库'],
        ['SegmentFault 思否','💬','https://segmentfault.com','国内技术问答社区','segmentfault 思否 问答 技术 开发'],
        ['CSDN','📖','https://www.csdn.net','最大中文技术博客社区','csdn 博客 教程 技术 问答'],
        ['掘金','🥇','https://juejin.cn','开发者技术分享社区','掘金 前端 技术 文章 开发'],
        ['V2EX','🗣️','https://v2ex.com','创意工作者与开发者社区','v2ex 社区 技术 讨论 创意'],
        ['开源中国','🇨🇳','https://www.oschina.net','国内开源技术资讯社区','开源中国 oschina 开源 资讯 技术'],
        ['InfoQ','📰','https://www.infoq.cn','高质量软件开发知识平台','infoq 架构 技术 资讯 开发'],
        ['博客园','📝','https://www.cnblogs.com','老牌中文技术博客','博客园 博客 技术 教程 开发'],
        ['MDN Web Docs','📚','https://developer.mozilla.org','Web 技术权威文档','mdn web html css js 文档'],
        ['W3School','🌐','https://www.w3school.com.cn','前端语法速查，可在线运行','w3school html css 前端 教程 速查'],
        ['廖雪峰的官方网站','✍️','https://www.liaoxuefeng.com','Git/Python/Java 中文教程','廖雪峰 git python java 教程 编程'],
        ['LeetCode 力扣','💪','https://leetcode.cn','算法刷题与面试题库','leetcode 力扣 算法 刷题 面试'],
        ['牛客网','🐮','https://www.nowcoder.com','求职刷题、面经、内推','牛客 刷题 面经 求职 招聘'],
        ['Postman','📮','https://www.postman.com','API 接口调试工具','postman api 接口 调试 测试'],
        ['CodeSandbox','📦','https://codesandbox.io','在线前端开发运行环境','codesandbox 在线 前端 沙盒 代码'],
        ['Can I Use','✅','https://caniuse.com','查浏览器特性兼容性','caniuse 浏览器 兼容性 css js'],
        ['Git 官方文档','🔧','https://git-scm.com','Git 命令手册含中文版','git 文档 命令 版本管理 手册']
      ]
    },
    {
      cat: 'learn', color: 'teal', items: [
        ['慕课网','🎓','https://www.imooc.com','IT 技能在线课程','慕课网 it 课程 编程 学习 视频'],
        ['中国知网 CNKI','📄','https://www.cnki.net','中文学术文献数据库','知网 cnki 论文 文献 学术 查重'],
        ['万方数据','📊','https://www.wanfangdata.com.cn','全学科学术资源平台','万方 数据 论文 文献 学术'],
        ['维普','📖','https://qikan.cqvip.com','中文学术期刊平台','维普 期刊 论文 文献 学术'],
        ['NoteExpress','📎','https://www.inoteexpress.com','参考文献管理工具','noteexpress 文献 管理 引用 参考文献'],
        ['Zotero','📚','https://www.zotero.org','免费开源文献管理工具','zotero 文献 管理 引用 开源'],
        ['国家哲学社会科学文献中心','🏛️','https://www.ncpssd.org','社科文献免费获取','社科 文献 免费 哲学 学术'],
        ['读秀','📕','https://www.duxiu.com','图书文献检索与传递','读秀 图书 文献 检索 电子书'],
        ['谷歌学术','🔍','https://scholar.google.com','学术文献搜索（国内不稳）','谷歌学术 scholar 论文 文献 搜索']
      ]
    },
    {
      cat: 'ai', color: 'violet', items: [
        ['DeepSeek','🧠','https://www.deepseek.com','推理型 AI，长文改写策划','deepseek ai 写作 推理 问答 大模型'],
        ['豆包','🫘','https://www.doubao.com','字节 AI，文案脚本批量创作','豆包 ai 文案 脚本 创作 字节'],
        ['腾讯元宝','💎','https://yuanbao.tencent.com','融合微信生态的 AI 助手','元宝 ai 腾讯 写作 问答'],
        ['Kimi','🌙','https://www.kimi.com','长文档解析与写作助手','kimi ai 长文 文档 写作 阅读'],
        ['讯飞星火','🔥','https://xinghuo.xfyun.cn','语音转写与文案生成','讯飞 星火 ai 语音 转写 写作'],
        ['智谱清言','📡','https://chatglm.cn','通用对话与写作助手','智谱 清言 glm ai 对话 写作'],
        ['通义千问','☁️','https://tongyi.aliyun.com','阿里大模型助手','通义 千问 阿里 ai 大模型 问答'],
        ['秘塔 AI 搜索','🔎','https://metaso.cn','结构化 AI 搜索找素材','秘塔 ai 搜索 素材 观点 研究']
      ]
    },
    {
      cat: 'office', color: 'amber', items: [
        ['今日热榜','🔥','https://tophub.today','聚合全网热榜一站看热点','今日热榜 热搜 热点 榜单 聚合'],
        ['百度指数','📈','https://index.baidu.com','关键词趋势与人群画像','百度指数 关键词 趋势 热度 人群'],
        ['巨量算数','📊','https://trendinsight.oceanengine.com','抖音头条内容趋势洞察','巨量算数 抖音 指数 趋势 数据'],
        ['360 趋势','📉','https://trends.so.com','搜索热度与人群洞察','360趋势 搜索 热度 人群 数据'],
        ['新榜','🏆','https://www.newrank.cn','全平台新媒体账号榜单','新榜 新媒体 榜单 公众号 数据'],
        ['新榜有数','📊','https://data.newrank.cn','新抖新红新视数据工具','新榜有数 新抖 新红 数据 分析'],
        ['千瓜数据','🍉','https://www.qian-gua.com','小红书数据分析','千瓜 小红书 数据 达人 种草'],
        ['飞瓜数据','🍉','https://www.feigua.cn','抖音快手B站数据分析','飞瓜 抖音 快手 数据 直播 电商'],
        ['蝉妈妈','🦗','https://www.chanmama.com','抖音电商与直播数据','蝉妈妈 抖音 电商 选品 直播 数据'],
        ['清博指数','📡','https://www.gsdata.cn','多平台新媒体指数与舆情','清博 指数 舆情 新媒体 榜单'],
        ['5118','🔢','https://www.5118.com','关键词挖掘与SEO选词','5118 关键词 seo 长尾词 挖掘'],
        ['艾瑞咨询','📑','https://www.iresearch.com.cn','互联网行业研究报告','艾瑞 咨询 行业 报告 研究'],
        ['QuestMobile','📱','https://www.questmobile.com.cn','移动互联网数据与洞察','questmobile 移动 互联网 数据 报告'],
        ['135 编辑器','✏️','https://www.135editor.com','公众号图文排版','135编辑器 公众号 排版 微信 文章'],
        ['秀米 XIUMI','🌸','https://xiumi.us','图文排版与H5制作','秀米 xiumi 排版 h5 公众号'],
        ['壹伴','🧩','https://yiban.io','公众号后台增强插件','壹伴 公众号 插件 排版 数据'],
        ['微小宝','📣','https://www.wxb.com','公众号多账号矩阵管理','微小宝 公众号 矩阵 管理 群发'],
        ['草料二维码','🔳','https://cli.im','二维码与活码生成管理','草料 二维码 活码 生成 签到'],
        ['易撰','✍️','https://www.yizhuan5.com','爆文库与原创度检测','易撰 爆文 原创 检测 标题 素材'],
        ['微信公众平台','💬','https://mp.weixin.qq.com','公众号官方后台','微信 公众号 后台 公众平台 发文'],
        ['抖音创作者中心','🎵','https://creator.douyin.com','抖音官方创作后台','抖音 创作者 后台 发布 数据'],
        ['小红书创作服务平台','📕','https://creator.xiaohongshu.com','小红书官方创作后台','小红书 创作 后台 笔记 数据'],
        ['剪映','🎬','https://www.capcut.cn','短视频剪辑AI字幕配音抠像','剪映 capcut 剪辑 视频 字幕 配音'],
        ['淘宝生意参谋','🛒','https://sycm.taobao.com','淘宝天猫官方数据平台','生意参谋 淘宝 天猫 数据 选品'],
        ['千牛','🐂','https://myseller.taobao.com','淘宝商家工作台','千牛 淘宝 商家 后台 客服'],
        ['1688 货源','📦','https://www.1688.com','国内最大B2B货源平台','1688 货源 批发 选品 阿里巴巴'],
        ['京东商智','🐶','https://jdsz.jd.com','京东商家数据分析','京东商智 京东 商家 数据 分析'],
        ['拼多多商家后台','🧧','https://mms.pinduoduo.com','拼多多商家工作台','拼多多 商家 后台 店铺 数据'],
        ['灰豚数据','🐬','https://www.huitun.com','多平台直播带货数据分析','灰豚 数据 直播 带货 抖音 快手'],
        ['阿里指数','📊','https://index.1688.com','1688行业指数与趋势','阿里指数 1688 行业 趋势 数据'],
        ['问卷星','📋','https://www.wjx.cn','在线问卷考试报名平台','问卷星 问卷 考试 报名 调查'],
        ['腾讯问卷','📝','https://wj.qq.com','腾讯官方调研平台免费','腾讯问卷 调查 问卷 免费'],
        ['金数据','💾','https://jinshuju.net','表单问卷考试一体','金数据 表单 问卷 数据 收集'],
        ['麦客 CRM','👥','https://www.mikecrm.com','表单加联系人加营销','麦客 crm 表单 客户 营销'],
        ['金山文档','📄','https://www.kdocs.cn','WPS在线协作文档','金山文档 kdocs 在线 文档 协作'],
        ['石墨文档','✒️','https://shimo.im','简洁的在线协作文档','石墨文档 shimo 协作 文档 在线'],
        ['飞书','🪶','https://www.feishu.cn','文档协作与项目管理','飞书 文档 协作 项目 办公'],
        ['语雀','🦉','https://www.yuque.com','知识库与团队文档','语雀 知识库 文档 团队 笔记'],
        ['Notion','📓','https://www.notion.so','全能笔记与知识管理','notion 笔记 知识 管理 协作'],
        ['企业微信','🏢','https://work.weixin.qq.com','私域运营与团队协作','企业微信 私域 客户 团队 协作'],
        ['有赞','🛍️','https://www.youzan.com','私域电商开店与营销','有赞 私域 电商 开店 微商城'],
        ['微盟','🌐','https://www.weimob.com','智慧商业SaaS','微盟 私域 商城 saas 营销'],
        ['知识星球','⭐','https://www.zsxq.com','付费社群与内容沉淀','知识星球 社群 付费 内容 圈子'],
        ['小鹅通','🦢','https://www.xiaoe-tech.com','知识付费与课程直播','小鹅通 知识付费 课程 直播 社群']
      ]
    },
    {
      cat: 'life', color: 'green', items: [
        ['财政部','🏛️','https://www.mof.gov.cn','财经政策发布源头','财政部 财经 政策 会计 准则'],
        ['国家税务总局','🧾','https://www.chinatax.gov.cn','税收政策法规权威来源','税务总局 税务 政策 法规 纳税'],
        ['12366 纳税服务平台','☎️','https://12366.chinatax.gov.cn','在线办税与纳税咨询','12366 纳税 办税 咨询 税务'],
        ['增值税发票查验平台','🧾','https://inv-veri.chinatax.gov.cn','查验发票真伪','发票 查验 增值税 真伪 税务'],
        ['会计准则委员会','📐','https://www.casc.org.cn','企业会计准则与解读','会计准则 casc 准则 解读 会计'],
        ['国家企业信用信息公示系统','🏢','https://www.gsxt.gov.cn','查企业工商信息免费','企业 信用 公示 工商 信息 查询'],
        ['信用中国','✅','https://www.creditchina.gov.cn','查行政处罚与失信记录','信用中国 失信 处罚 企业 查询'],
        ['天眼查','👁️','https://www.tianyancha.com','企业信息与股权关系查询','天眼查 企业 股权 工商 查询'],
        ['税屋','🏠','https://www.shui5.cn','财税政策法规与交流','税屋 财税 政策 法规 解读'],
        ['巨潮资讯网','📰','https://www.cninfo.com.cn','上市公司公告法定披露平台','巨潮 资讯 公告 上市公司 财报'],
        ['中国会计网','🧮','https://www.kuaiji.com','会计资讯与财会工具','会计网 会计 财会 资讯 工具'],
        ['国家统计局','📊','https://www.stats.gov.cn','GDP/CPI等宏观经济数据','统计局 gdp cpi 宏观 经济 数据'],
        ['国家数据','📈','https://data.stats.gov.cn','统计数据查询平台','国家数据 统计 数据 查询 经济'],
        ['中国裁判文书网','⚖️','https://wenshu.court.gov.cn','全国法院裁判文书公开','裁判文书 法院 判决 案例 法律'],
        ['国家法律法规数据库','📜','https://flk.npc.gov.cn','全国人大官方法规库','法律法规 数据库 人大 法条 查询'],
        ['中国执行信息公开网','🔍','https://zxgk.court.gov.cn','查失信被执行人','失信 被执行人 执行 法院 查询'],
        ['中国政府网','🇨🇳','https://www.gov.cn','政策法规与国务院文件','政府网 政策 法规 国务院 文件'],
        ['丁香园','🩺','https://www.dxy.cn','国内知名医学专业社区','丁香园 医学 医生 社区 临床'],
        ['用药助手','💊','https://drugs.dxy.cn','临床用药查询','用药助手 药物 说明书 用药 医学'],
        ['医脉通','📋','https://www.medlive.cn','医学资讯与临床指南','医脉通 医学 指南 资讯 临床'],
        ['SinoMed 生物医学文献','📚','https://www.sinomed.ac.cn','生物医学文献检索','sinomed 生物医学 文献 检索 医学'],
        ['PubMed','🔬','https://pubmed.ncbi.nlm.nih.gov','全球生物医学文献数据库','pubmed 医学 文献 论文 检索 生物'],
        ['中国医院知识总库','🏥','https://www.chkd.cnki.net','医学期刊全文与文献','chkd 医学 期刊 文献 知识库'],
        ['万方医学网','📖','https://med.wanfangdata.com.cn','中文医学期刊与诊疗知识','万方医学 医学 期刊 诊疗 文献'],
        ['ClinicalTrials','🧪','https://clinicaltrials.gov','全球临床试验登记查询','clinicaltrials 临床试验 医学 研究'],
        ['青椒科研','🌱','https://www.qingjiaoky.com','医学科研资源导航','青椒科研 医学 科研 资源 导航'],
        ['东方财富','📈','https://www.eastmoney.com','财经门户与股票基金数据','东方财富 股票 基金 行情 财经'],
        ['同花顺','📊','https://www.10jqka.com.cn','股票行情与数据中心','同花顺 股票 行情 数据 财经'],
        ['雪球','❄️','https://xueqiu.com','投资社区与组合','雪球 投资 股票 社区 组合'],
        ['天天基金','💰','https://fund.eastmoney.com','基金净值与交易','天天基金 基金 净值 交易 理财'],
        ['集思录','🧠','https://www.jisilu.cn','低风险投资与可转债数据','集思录 可转债 低风险 投资 数据'],
        ['中国理财网','🏦','https://www.chinawealth.com.cn','官方理财产品查询','理财 银行 产品 查询 官方'],
        ['中证指数','📉','https://www.csindex.com.cn','指数行情与数据','中证指数 指数 行情 数据 沪深'],
        ['中国债券信息网','📃','https://www.chinabond.com.cn','债券收益率与数据','债券 收益率 数据 中国债券'],
        ['中国人民银行','🏛️','https://www.pbc.gov.cn','货币政策利率汇率','央行 人民银行 货币政策 利率 汇率'],
        ['中国证监会','⚖️','https://www.csrc.gov.cn','证券市场监管与公告','证监会 证券 监管 公告 政策'],
        ['12306 铁路购票','🚄','https://www.12306.cn','铁路购票官方平台','12306 火车票 高铁 购票 铁路'],
        ['高德地图','🗺️','https://www.amap.com','地图导航与出行','高德 地图 导航 出行 路线'],
        ['百度地图','🗺️','https://map.baidu.com','地图导航与地点查询','百度地图 导航 地点 查询 路线'],
        ['快递100','📦','https://www.kuaidi100.com','快递物流查询','快递100 快递 物流 查询 单号'],
        ['中国天气网','🌤️','https://www.weather.com.cn','官方天气预报','天气 预报 中国天气 气象 温度']
      ]
    }
  ];

  var added = 0, skipped = 0;
  GROUPS.forEach(function (g) {
    g.items.forEach(function (it, i) {
      var name = it[0], icon = it[1], url = it[2], desc = it[3], kw = it[4];
      var key = normalize(url);
      if (seen[key]) { skipped++; return; }
      seen[key] = true;
      TOOLS.push({
        id: 'ind_' + g.cat + '_' + i,
        name: name, icon: icon, cat: g.cat, color: g.color,
        desc: desc, keywords: kw,
        link: url
      });
      added++;
    });
  });

  if (typeof window !== 'undefined') {
    window.__industryStats = { added: added, skipped: skipped };
  }
})();
