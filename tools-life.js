/* ============================================================
   工具盒子 · 生活查询工具
   （老黄历 / 放假安排 / 车牌查询 / 高校查询）
   ============================================================ */

/* ==================== 老黄历 ==================== */
TOOLS.push({
  id: 'almanac', name: '老黄历', icon: '📅', cat: 'life', color: 'rose',
  desc: '查农历、干支生肖、今日宜忌与节气', keywords: '老黄历 农历 黄历 宜忌 生肖 干支 节气 吉日',
  build(body) {
    body.innerHTML = `
      <div class="field-row">
        <div class="field"><label>选择日期</label><input id="al_date" type="date"></div>
        <div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-outline" id="al_today" style="width:100%">回到今天</button></div>
      </div>
      <div id="al_result" class="almanac-result"></div>
      <p class="hint">宜忌为传统民俗参考，仅供娱乐。</p>`;
  },
  wire(body) {
    const input = body.querySelector('#al_date');
    const result = body.querySelector('#al_result');
    const d = new Date();
    const iso = y => `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    input.value = iso(d);
    const render = () => {
      if (!input.value) return;
      if (!window.Lunar || !window.Solar) { result.innerHTML = '<div class="hint">黄历组件加载中，请稍后重试</div>'; return; }
      try {
        const [y, m, dd] = input.value.split('-').map(Number);
        const solar = Solar.fromYmd(y, m, dd);
        const lunar = solar.getLunar();
        const week = ['日', '一', '二', '三', '四', '五', '六'][solar.getWeek()];
        const yi = (lunar.getDayYi() || []).slice(0, 12);
        const ji = (lunar.getDayJi() || []).slice(0, 12);
        const jieqi = lunar.getJieQi() || '';
        const festivals = (solar.getFestivals() || []).concat(lunar.getFestivals() || []);
        result.innerHTML = `
          <div class="al-head">
            <div class="al-big">${lunar.getDayInChinese()}</div>
            <div class="al-sub">农历 ${lunar.getMonthInChinese()}月 · ${lunar.getYearInChinese()}年</div>
          </div>
          <div class="al-grid">
            <div class="al-cell"><span>公历</span><b>${y}年${m}月${dd}日 周${week}</b></div>
            <div class="al-cell"><span>干支</span><b>${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日</b></div>
            <div class="al-cell"><span>生肖</span><b>${lunar.getYearShengXiao()}</b></div>
            <div class="al-cell"><span>节气</span><b>${jieqi || '—'}</b></div>
          </div>
          ${festivals.length ? `<div class="al-fest">🎉 今日节日：${escapeHtml(festivals.join('、'))}</div>` : ''}
          <div class="al-yiji">
            <div class="al-yi"><div class="al-yiji-title">宜</div><div>${yi.length ? yi.map(x => `<span>${escapeHtml(x)}</span>`).join('') : '<span>无特别事项</span>'}</div></div>
            <div class="al-ji"><div class="al-yiji-title">忌</div><div>${ji.length ? ji.map(x => `<span>${escapeHtml(x)}</span>`).join('') : '<span>无特别事项</span>'}</div></div>
          </div>`;
      } catch (e) { result.innerHTML = '<div class="hint">查询失败：' + escapeHtml(e.message) + '</div>'; }
    };
    input.addEventListener('change', render);
    body.querySelector('#al_today').addEventListener('click', () => { input.value = iso(new Date()); render(); });
    render();
  }
});

/* ==================== 放假安排 ==================== */
const HOLIDAYS_2026 = [
  { name: '元旦', start: '2026-01-01', end: '2026-01-03', days: 3, work: ['2026-01-04'] },
  { name: '春节', start: '2026-02-15', end: '2026-02-23', days: 9, work: ['2026-02-14', '2026-02-28'] },
  { name: '清明节', start: '2026-04-04', end: '2026-04-06', days: 3, work: [] },
  { name: '劳动节', start: '2026-05-01', end: '2026-05-05', days: 5, work: ['2026-05-09'] },
  { name: '端午节', start: '2026-06-19', end: '2026-06-21', days: 3, work: [] },
  { name: '中秋节', start: '2026-09-25', end: '2026-09-27', days: 3, work: [] },
  { name: '国庆节', start: '2026-10-01', end: '2026-10-07', days: 7, work: ['2026-09-20', '2026-10-10'] }
];
TOOLS.push({
  id: 'holiday', name: '放假安排', icon: '🏖️', cat: 'life', color: 'amber',
  desc: '2026 年法定节假日与调休安排', keywords: '放假 节假日 假期 调休 2026 放假安排 倒计时',
  build(body) {
    body.innerHTML = `
      <div id="ho_countdown" class="al-fest" style="margin-bottom:16px"></div>
      <div id="ho_list" class="holiday-list"></div>
      <p class="hint">数据来源：国务院办公厅 2026 年放假安排通知。</p>`;
  },
  wire(body) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const t = today.getTime();
    const list = body.querySelector('#ho_list');
    const cd = body.querySelector('#ho_countdown');
    const upcoming = HOLIDAYS_2026.filter(h => new Date(h.start).getTime() >= t).sort((a, b) => a.start.localeCompare(b.start))[0];
    if (upcoming) {
      const days = Math.ceil((new Date(upcoming.start) - today) / 86400000);
      cd.textContent = `距离「${upcoming.name}」假期还有 ${days} 天（${upcoming.start} 起放假 ${upcoming.days} 天）`;
    } else {
      cd.textContent = '2026 年的法定假期已全部结束，2027 年安排待国务院公布。';
    }
    list.innerHTML = HOLIDAYS_2026.map(h => {
      const isPast = new Date(h.end).getTime() < t;
      const isNow = new Date(h.start).getTime() <= t && new Date(h.end).getTime() >= t;
      return `<div class="holiday-item ${isPast ? 'past' : ''} ${isNow ? 'now' : ''}">
        <div class="holiday-name">${escapeHtml(h.name)} <b>${h.days}天</b></div>
        <div class="holiday-date">${h.start} 至 ${h.end}</div>
        ${h.work.length ? `<div class="holiday-work">调休上班：${h.work.join('、')}</div>` : '<div class="holiday-work">无需调休</div>'}
        <div class="holiday-tag">${isNow ? '放假中' : (isPast ? '已结束' : '未到')}</div>
      </div>`;
    }).join('');
  }
});

/* ==================== 车牌查询 ==================== */
const PLATE_CITIES = {
  '京': { 'A': '北京', 'B': '北京', 'C': '北京', 'G': '北京郊区', 'H': '北京郊区', 'J': '北京郊区', 'K': '北京郊区', 'L': '北京郊区', 'M': '北京郊区', 'N': '北京郊区', 'P': '北京郊区', 'Q': '北京郊区', 'Y': '北京郊区' },
  '津': { 'A': '天津', 'B': '天津', 'C': '天津', 'D': '天津', 'E': '天津', 'F': '天津' },
  '沪': { 'A': '上海', 'B': '上海', 'C': '上海', 'D': '上海', 'E': '上海', 'F': '上海', 'G': '上海', 'H': '上海', 'J': '上海', 'K': '上海' },
  '渝': { 'A': '重庆', 'B': '重庆', 'C': '重庆', 'D': '重庆', 'F': '重庆', 'G': '重庆', 'H': '重庆', 'J': '重庆', 'K': '重庆', 'M': '重庆', 'N': '重庆', 'P': '重庆', 'Q': '重庆' },
  '粤': { 'A': '广州', 'B': '深圳', 'C': '珠海', 'D': '汕头', 'E': '佛山', 'F': '韶关', 'G': '湛江', 'H': '肇庆', 'J': '江门', 'K': '茂名', 'L': '惠州', 'M': '梅州', 'N': '汕尾', 'P': '河源', 'Q': '阳江', 'R': '清远', 'S': '东莞', 'T': '中山', 'U': '潮州', 'V': '揭阳', 'W': '云浮', 'Z': '港澳入境' },
  '苏': { 'A': '南京', 'B': '无锡', 'C': '徐州', 'D': '常州', 'E': '苏州', 'F': '南通', 'G': '连云港', 'H': '淮安', 'J': '盐城', 'K': '扬州', 'L': '镇江', 'M': '泰州', 'N': '宿迁' },
  '浙': { 'A': '杭州', 'B': '宁波', 'C': '温州', 'D': '绍兴', 'E': '湖州', 'F': '嘉兴', 'G': '金华', 'H': '衢州', 'J': '台州', 'K': '丽水', 'L': '舟山' },
  '鲁': { 'A': '济南', 'B': '青岛', 'C': '淄博', 'D': '枣庄', 'E': '东营', 'F': '烟台', 'G': '潍坊', 'H': '济宁', 'J': '泰安', 'K': '威海', 'L': '日照', 'M': '滨州', 'N': '德州', 'P': '聊城', 'Q': '临沂', 'R': '菏泽', 'U': '青岛增补', 'Y': '烟台增补' },
  '豫': { 'A': '郑州', 'B': '开封', 'C': '洛阳', 'D': '平顶山', 'E': '安阳', 'F': '鹤壁', 'G': '新乡', 'H': '焦作', 'J': '濮阳', 'K': '许昌', 'L': '漯河', 'M': '三门峡', 'N': '商丘', 'P': '周口', 'Q': '驻马店', 'R': '南阳', 'S': '信阳', 'U': '济源' },
  '冀': { 'A': '石家庄', 'B': '唐山', 'C': '秦皇岛', 'D': '邯郸', 'E': '邢台', 'F': '保定', 'G': '张家口', 'H': '承德', 'J': '沧州', 'R': '廊坊', 'T': '衡水' },
  '晋': { 'A': '太原', 'B': '大同', 'C': '阳泉', 'D': '长治', 'E': '晋城', 'F': '朔州', 'H': '忻州', 'J': '吕梁', 'K': '晋中', 'L': '临汾', 'M': '运城' },
  '辽': { 'A': '沈阳', 'B': '大连', 'C': '鞍山', 'D': '抚顺', 'E': '本溪', 'F': '丹东', 'G': '锦州', 'H': '营口', 'J': '阜新', 'K': '辽阳', 'L': '盘锦', 'M': '铁岭', 'N': '朝阳', 'P': '葫芦岛' },
  '吉': { 'A': '长春', 'B': '吉林', 'C': '四平', 'D': '辽源', 'E': '通化', 'F': '白山', 'G': '白城', 'H': '延边' },
  '黑': { 'A': '哈尔滨', 'B': '齐齐哈尔', 'C': '牡丹江', 'D': '佳木斯', 'E': '大庆', 'F': '伊春', 'G': '鸡西', 'H': '鹤岗', 'J': '双鸭山', 'K': '七台河', 'L': '松花江', 'M': '绥化', 'N': '黑河', 'P': '大兴安岭' },
  '鄂': { 'A': '武汉', 'B': '黄石', 'C': '十堰', 'D': '荆州', 'E': '宜昌', 'F': '襄阳', 'G': '鄂州', 'H': '荆门', 'J': '黄冈', 'K': '孝感', 'L': '咸宁', 'M': '仙桃', 'N': '潜江', 'P': '天门', 'Q': '恩施', 'R': '随州' },
  '湘': { 'A': '长沙', 'B': '株洲', 'C': '湘潭', 'D': '衡阳', 'E': '邵阳', 'F': '岳阳', 'G': '张家界', 'H': '益阳', 'J': '常德', 'K': '娄底', 'L': '郴州', 'M': '永州', 'N': '怀化', 'U': '湘西' },
  '皖': { 'A': '合肥', 'B': '芜湖', 'C': '蚌埠', 'D': '淮南', 'E': '马鞍山', 'F': '淮北', 'G': '铜陵', 'H': '安庆', 'J': '黄山', 'K': '阜阳', 'L': '宿州', 'M': '滁州', 'N': '六安', 'P': '宣城', 'Q': '池州', 'R': '亳州' },
  '赣': { 'A': '南昌', 'B': '赣州', 'C': '宜春', 'D': '吉安', 'E': '上饶', 'F': '抚州', 'G': '九江', 'H': '景德镇', 'J': '萍乡', 'K': '新余', 'L': '鹰潭' },
  '闽': { 'A': '福州', 'B': '莆田', 'C': '泉州', 'D': '厦门', 'E': '漳州', 'F': '龙岩', 'G': '三明', 'H': '南平', 'J': '宁德', 'K': '平潭' },
  '川': { 'A': '成都', 'B': '绵阳', 'C': '自贡', 'D': '攀枝花', 'E': '泸州', 'F': '德阳', 'H': '广元', 'J': '遂宁', 'K': '内江', 'L': '乐山', 'M': '资阳', 'Q': '宜宾', 'R': '南充', 'S': '达州', 'T': '雅安', 'U': '阿坝', 'V': '甘孜', 'W': '凉山', 'X': '广安', 'Y': '巴中', 'Z': '眉山' },
  '贵': { 'A': '贵阳', 'B': '六盘水', 'C': '遵义', 'D': '铜仁', 'E': '黔西南', 'F': '毕节', 'G': '安顺', 'H': '黔东南', 'J': '黔南' },
  '云': { 'A': '昆明', 'B': '东川', 'C': '昭通', 'D': '曲靖', 'E': '楚雄', 'F': '玉溪', 'G': '红河', 'H': '文山', 'J': '普洱', 'K': '西双版纳', 'L': '大理', 'M': '保山', 'N': '德宏', 'P': '丽江', 'Q': '怒江', 'R': '迪庆', 'S': '临沧' },
  '桂': { 'A': '南宁', 'B': '柳州', 'C': '桂林', 'D': '梧州', 'E': '北海', 'F': '崇左', 'G': '来宾', 'H': '贺州', 'J': '玉林', 'K': '钦州', 'L': '百色', 'M': '河池', 'P': '防城港' },
  '琼': { 'A': '海口', 'B': '三亚', 'C': '琼海', 'D': '五指山', 'E': '儋州', 'F': '三沙' },
  '甘': { 'A': '兰州', 'B': '嘉峪关', 'C': '金昌', 'D': '白银', 'E': '天水', 'F': '酒泉', 'G': '张掖', 'H': '武威', 'J': '定西', 'K': '陇南', 'L': '平凉', 'M': '庆阳', 'N': '临夏', 'P': '甘南' },
  '青': { 'A': '西宁', 'B': '海东', 'C': '海北', 'D': '黄南', 'E': '海南', 'F': '果洛', 'G': '玉树', 'H': '海西' },
  '宁': { 'A': '银川', 'B': '石嘴山', 'C': '吴忠', 'D': '固原', 'E': '中卫' },
  '新': { 'A': '乌鲁木齐', 'B': '昌吉', 'C': '石河子', 'D': '奎屯', 'E': '博尔塔拉', 'F': '伊犁', 'G': '塔城', 'H': '阿勒泰', 'J': '克拉玛依', 'K': '吐鲁番', 'L': '哈密', 'M': '巴音郭楞', 'N': '阿克苏', 'P': '克孜勒苏', 'Q': '喀什', 'R': '和田' },
  '藏': { 'A': '拉萨', 'B': '昌都', 'C': '山南', 'D': '日喀则', 'E': '那曲', 'F': '阿里', 'G': '林芝' },
  '蒙': { 'A': '呼和浩特', 'B': '包头', 'C': '乌海', 'D': '赤峰', 'E': '呼伦贝尔', 'F': '兴安盟', 'G': '通辽', 'H': '锡林郭勒', 'J': '乌兰察布', 'K': '鄂尔多斯', 'L': '巴彦淖尔' }
};
const PLATE_PROVINCE = {
  '京': '北京', '津': '天津', '沪': '上海', '渝': '重庆', '粤': '广东', '苏': '江苏', '浙': '浙江', '鲁': '山东',
  '豫': '河南', '冀': '河北', '晋': '山西', '辽': '辽宁', '吉': '吉林', '黑': '黑龙江', '鄂': '湖北', '湘': '湖南',
  '皖': '安徽', '赣': '江西', '闽': '福建', '川': '四川', '贵': '贵州', '云': '云南', '桂': '广西', '琼': '海南',
  '甘': '甘肃', '青': '青海', '宁': '宁夏', '新': '新疆', '藏': '西藏', '蒙': '内蒙古'
};
TOOLS.push({
  id: 'plate', name: '车牌归属地查询', icon: '🚗', cat: 'life', color: 'blue',
  desc: '输入车牌号查询省份与发牌城市', keywords: '车牌 查询 归属地 省份 城市 号牌',
  build(body) {
    body.innerHTML = `
      <div class="field"><label>输入车牌号（如 粤B12345）</label>
        <input id="pl_input" type="text" placeholder="粤B12345" maxlength="10" style="text-transform:uppercase"></div>
      <div id="pl_result" class="almanac-result"></div>
      <p class="hint">根据车牌首字省份简称与第二位发牌机关代码查询。</p>`;
  },
  wire(body) {
    const input = body.querySelector('#pl_input');
    const result = body.querySelector('#pl_result');
    const query = () => {
      const v = input.value.trim().toUpperCase();
      if (!v) { result.innerHTML = ''; return; }
      const prov = v.charAt(0);
      const letter = v.charAt(1);
      if (!PLATE_PROVINCE[prov]) { result.innerHTML = '<div class="hint">❌ 未识别省份简称，请检查输入</div>'; return; }
      const city = (PLATE_CITIES[prov] || {})[letter];
      result.innerHTML = `<div class="plate-card">
        <div class="plate-no">${escapeHtml(v)}</div>
        <div class="plate-info">
          <div><span>省份</span><b>${escapeHtml(PLATE_PROVINCE[prov])}</b></div>
          <div><span>发牌城市</span><b>${city ? escapeHtml(city) : '代码 ' + escapeHtml(letter) + '（该代号暂无记录）'}</b></div>
        </div></div>`;
    };
    input.addEventListener('input', query);
  }
});

/* ==================== 高校查询 ==================== */
const UNIVERSITIES = [
  ['清华大学','北京','北京','985/211/双一流','综合'],['北京大学','北京','北京','985/211/双一流','综合'],
  ['中国人民大学','北京','北京','985/211/双一流','综合'],['北京师范大学','北京','北京','985/211/双一流','师范'],
  ['北京航空航天大学','北京','北京','985/211/双一流','理工'],['北京理工大学','北京','北京','985/211/双一流','理工'],
  ['中国农业大学','北京','北京','985/211/双一流','农林'],['中央民族大学','北京','北京','985/211/双一流','民族'],
  ['南开大学','天津','天津','985/211/双一流','综合'],['天津大学','天津','天津','985/211/双一流','理工'],
  ['复旦大学','上海','上海','985/211/双一流','综合'],['上海交通大学','上海','上海','985/211/双一流','综合'],
  ['同济大学','上海','上海','985/211/双一流','理工'],['华东师范大学','上海','上海','985/211/双一流','师范'],
  ['浙江大学','浙江','杭州','985/211/双一流','综合'],['南京大学','江苏','南京','985/211/双一流','综合'],
  ['东南大学','江苏','南京','985/211/双一流','理工'],['苏州大学','江苏','苏州','211/双一流','综合'],
  ['河海大学','江苏','南京','211/双一流','理工'],['南京航空航天大学','江苏','南京','211/双一流','理工'],
  ['南京理工大学','江苏','南京','211/双一流','理工'],['江南大学','江苏','无锡','211/双一流','综合'],
  ['中国科学技术大学','安徽','合肥','985/211/双一流','理工'],['合肥工业大学','安徽','合肥','211/双一流','理工'],
  ['山东大学','山东','济南','985/211/双一流','综合'],['中国海洋大学','山东','青岛','985/211/双一流','综合'],
  ['哈尔滨工业大学','黑龙江','哈尔滨','985/211/双一流','理工'],['哈尔滨工程大学','黑龙江','哈尔滨','211/双一流','理工'],
  ['吉林大学','吉林','长春','985/211/双一流','综合'],['东北师范大学','吉林','长春','211/双一流','师范'],
  ['大连理工大学','辽宁','大连','985/211/双一流','理工'],['东北大学','辽宁','沈阳','985/211/双一流','理工'],
  ['辽宁大学','辽宁','沈阳','211/双一流','综合'],['中山大学','广东','广州','985/211/双一流','综合'],
  ['华南理工大学','广东','广州','985/211/双一流','理工'],['暨南大学','广东','广州','211/双一流','综合'],
  ['华南师范大学','广东','广州','211/双一流','师范'],['厦门大学','福建','厦门','985/211/双一流','综合'],
  ['福州大学','福建','福州','211/双一流','理工'],['武汉大学','湖北','武汉','985/211/双一流','综合'],
  ['华中科技大学','湖北','武汉','985/211/双一流','理工'],['华中师范大学','湖北','武汉','211/双一流','师范'],
  ['武汉理工大学','湖北','武汉','211/双一流','理工'],['华中农业大学','湖北','武汉','211/双一流','农林'],
  ['中国地质大学（武汉）','湖北','武汉','211/双一流','理工'],['中南财经政法大学','湖北','武汉','211/双一流','财经'],
  ['湖南大学','湖南','长沙','985/211/双一流','综合'],['中南大学','湖南','长沙','985/211/双一流','理工'],
  ['湖南师范大学','湖南','长沙','211/双一流','师范'],['四川大学','四川','成都','985/211/双一流','综合'],
  ['电子科技大学','四川','成都','985/211/双一流','理工'],['西南财经大学','四川','成都','211/双一流','财经'],
  ['西南交通大学','四川','成都','211/双一流','理工'],['重庆大学','重庆','重庆','985/211/双一流','综合'],
  ['西南大学','重庆','重庆','211/双一流','综合'],['西安交通大学','陕西','西安','985/211/双一流','综合'],
  ['西北工业大学','陕西','西安','985/211/双一流','理工'],['西安电子科技大学','陕西','西安','211/双一流','理工'],
  ['陕西师范大学','陕西','西安','211/双一流','师范'],['西北大学','陕西','西安','211/双一流','综合'],
  ['兰州大学','甘肃','兰州','985/211/双一流','综合'],['云南大学','云南','昆明','211/双一流','综合'],
  ['广西大学','广西','南宁','211/双一流','综合'],['海南大学','海南','海口','211/双一流','综合'],
  ['贵州大学','贵州','贵阳','211/双一流','综合'],['新疆大学','新疆','乌鲁木齐','211/双一流','综合'],
  ['内蒙古大学','内蒙古','呼和浩特','211/双一流','综合'],['宁夏大学','宁夏','银川','211/双一流','综合'],
  ['青海大学','青海','西宁','211/双一流','综合'],['西藏大学','西藏','拉萨','211/双一流','综合'],
  ['石河子大学','新疆','石河子','211/双一流','综合'],['南昌大学','江西','南昌','211/双一流','综合'],
  ['郑州大学','河南','郑州','211/双一流','综合'],['河北工业大学','天津','天津','211/双一流','理工'],
  ['太原理工大学','山西','太原','211/双一流','理工'],['合肥工业大学（宣城）','安徽','宣城','211/双一流','理工'],
  ['中央财经大学','北京','北京','211/双一流','财经'],['对外经济贸易大学','北京','北京','211/双一流','财经'],
  ['北京邮电大学','北京','北京','211/双一流','理工'],['北京交通大学','北京','北京','211/双一流','理工'],
  ['北京科技大学','北京','北京','211/双一流','理工'],['北京化工大学','北京','北京','211/双一流','理工'],
  ['中国政法大学','北京','北京','211/双一流','政法'],['北京中医药大学','北京','北京','211/双一流','医药'],
  ['北京体育大学','北京','北京','211/双一流','体育'],['中央音乐学院','北京','北京','211/双一流','艺术'],
  ['上海财经大学','上海','上海','211/双一流','财经'],['上海大学','上海','上海','211/双一流','综合'],
  ['华东理工大学','上海','上海','211/双一流','理工'],['东华大学','上海','上海','211/双一流','理工'],
  ['上海外国语大学','上海','上海','211/双一流','语言'],['南方科技大学','广东','深圳','双一流','理工'],
  ['深圳大学','广东','深圳','—','综合'],['西湖大学','浙江','杭州','—','理工']
];
(function () {
  // 全国高校数据来自 universities-data.js (UNI_DATA)，教育部名单截至 2026-06-17
  const DATA = (typeof UNI_DATA !== 'undefined') ? UNI_DATA : UNIVERSITIES.map(u => [u[0], u[1], u[2], '本科', '普通', '', (/985/.test(u[3]) ? 1 : 0) | (/211/.test(u[3]) ? 2 : 0)]);
  const tagLabel = f => {
    const t = [];
    if (f & 1) t.push('985');
    if (f & 2) t.push('211');
    if (f & 4) t.push('双一流');
    return t.join(' / ');
  };
  const levelLabel = l => l || '—';
  TOOLS.push({
    id: 'university', name: '高校查询', icon: '🏫', cat: 'life', color: 'teal',
    desc: '全国 3240 所高校，按名称、省份、层次、标签筛选', keywords: '高校 大学 查询 985 211 双一流 专科 本科 学校 院校',
    build(body) {
      const provs = Array.from(new Set(DATA.map(u => u[1]))).sort((a, b) => a.localeCompare(b, 'zh'));
      body.innerHTML = `
        <div class="uni-stats" id="un_stats"></div>
        <div class="field-row">
          <div class="field"><label>搜索名称 / 城市</label><input id="un_q" type="text" placeholder="如：清华、浙江、师范"></div>
          <div class="field"><label>省份</label><select id="un_prov"><option value="">全部省份</option>${provs.map(p => `<option>${escapeHtml(p)}</option>`).join('')}</select></div>
        </div>
        <div class="field-row">
          <div class="field"><label>办学层次</label><select id="un_level">
            <option value="">全部层次</option><option value="本科">本科</option><option value="专科">专科</option><option value="成人">成人高校</option><option value="军队">军队院校</option>
          </select></div>
          <div class="field"><label>学校标签</label><select id="un_tag">
            <option value="">全部学校</option><option value="985">985</option><option value="211">211</option><option value="4">双一流</option>
          </select></div>
        </div>
        <div id="un_count" class="hint" style="margin-bottom:12px"></div>
        <div id="un_list" class="uni-list"></div>
        <div id="un_more" class="uni-more" style="display:none">加载更多</div>
        <div class="uni-source">数据来源：教育部《全国高等学校名单》（截至 2026-06-17），共 ${DATA.length} 所（含普通、成人、军队院校）</div>`;
    },
    wire(body) {
      const $ = s => body.querySelector(s);
      const q = $('#un_q'), provSel = $('#un_prov'), levelSel = $('#un_level'), tagSel = $('#un_tag');
      const list = $('#un_list'), count = $('#un_count'), more = $('#un_more');
      const stats = $('#un_stats');
      const PAGE = 60;
      let filtered = [], shown = PAGE;

      // 顶部统计
      const total985 = DATA.filter(u => u[6] & 1).length;
      const total211 = DATA.filter(u => u[6] & 2).length;
      const totalBen = DATA.filter(u => u[3] === '本科').length;
      const totalZhuan = DATA.filter(u => u[3] === '专科').length;
      stats.innerHTML = `<div class="uni-stat"><b>${DATA.length}</b><span>全部院校</span></div>
        <div class="uni-stat"><b>${totalBen}</b><span>本科</span></div>
        <div class="uni-stat"><b>${totalZhuan}</b><span>专科</span></div>
        <div class="uni-stat"><b>${total985}</b><span>985</span></div>
        <div class="uni-stat"><b>${total211}</b><span>211</span></div>`;

      const rowHtml = u => {
        const tag = tagLabel(u[6]);
        const badge = tag ? `<span class="uni-level">${escapeHtml(tag)}</span>` : '';
        const typeBadge = (u[4] === '成人' || u[4] === '军队') ? `<span class="uni-type-badge">${escapeHtml(u[4])}</span>` : '';
        return `<div class="uni-item">
          <div class="uni-name">${escapeHtml(u[0])}${typeBadge}</div>
          <div class="uni-meta"><span>📍 ${escapeHtml(u[1])}${u[2] ? ' · ' + escapeHtml(u[2]) : ''}</span>
          ${badge}<span>${escapeHtml(levelLabel(u[3]))}</span><span>${escapeHtml(u[5])}</span></div>
        </div>`;
      };
      const paint = () => {
        const slice = filtered.slice(0, shown);
        list.innerHTML = slice.length ? slice.map(rowHtml).join('') : '<div class="hint">没有找到匹配的院校，换个关键词试试</div>';
        count.textContent = `共找到 ${filtered.length} 所院校${filtered.length > shown ? `，已显示 ${shown} 所` : ''}`;
        more.style.display = filtered.length > shown ? '' : 'none';
      };
      const recompute = () => {
        const kw = q.value.trim().toLowerCase();
        const pv = provSel.value, lv = levelSel.value, tg = tagSel.value;
        filtered = DATA.filter(u =>
          (!pv || u[1] === pv) &&
          (!lv || u[3] === lv || (lv === '成人' && u[4] === '成人') || (lv === '军队' && u[4] === '军队')) &&
          (!tg || (tg === '985' ? (u[6] & 1) : tg === '211' ? (u[6] & 2) : (u[6] & 4))) &&
          (!kw || u.join(' ').toLowerCase().includes(kw))
        );
        shown = PAGE;
        paint();
      };
      let timer;
      q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(recompute, 150); });
      [provSel, levelSel, tagSel].forEach(el => el.addEventListener('change', recompute));
      more.addEventListener('click', () => { shown += PAGE; paint(); });
      recompute();
    }
  });
})();
