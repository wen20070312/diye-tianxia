/* ============ 帝业：天下 · 静态数据（地理/势力/兵种/商品/官职/圣旨） ============ */
(function (g) {
  const DT = (g.DT = g.DT || {});
  const D = (DT.DATA = {});

  // ================= 州（一级行政区）与地理大区 =================
  D.PROVINCES = {
    sili: { name: '司隶', region: '中原', cmd: '京畿' },
    yuzhou: { name: '豫州', region: '中原', cmd: '中州' },
    yanzhou: { name: '兖州', region: '中原', cmd: '河济' },
    qingzhou: { name: '青州', region: '海岱', cmd: '齐鲁' },
    xuzhou: { name: '徐州', region: '淮北', cmd: '淮泗' },
    jizhou: { name: '冀州', region: '河北', cmd: '燕赵' },
    youzhou: { name: '幽州', region: '幽燕', cmd: '朔北' },
    bingzhou: { name: '并州', region: '河东', cmd: '太原' },
    liangzhou: { name: '凉州', region: '西北', cmd: '河西' },
    yizhou: { name: '益州', region: '巴蜀', cmd: '梁益' },
    jingzhou: { name: '荆州', region: '荆楚', cmd: '荆襄' },
    yangzhou: { name: '扬州', region: '江南', cmd: '江左' },
    jiaozhou: { name: '交州', region: '岭南', cmd: '岭表' },
    sai: { name: '塞外', region: '草原', cmd: '漠北' },
    xiyu: { name: '西域', region: '西域', cmd: '葱岭' },
    dongyi: { name: '辽东塞外', region: '东夷', cmd: '海东' },
    nanman: { name: '南中', region: '南蛮', cmd: '洱海' },
    zhai: { name: '草莽', region: '山林', cmd: '' },
  };

  D.REGIONS = {
    '中原': { bonus: '粮布丰饶，人文鼎盛，商贸繁华', goods: ['grain', 'cloth', 'wine', 'book'] },
    '海岱': { bonus: '鱼盐之利，铁矿丰富，民风剽悍', goods: ['salt', 'iron', 'grain', 'silk'] },
    '淮北': { bonus: '兵家必争，粮铁并产，劲卒之乡', goods: ['grain', 'iron', 'cloth'] },
    '河北': { bonus: '沃野千里，甲兵充足，藩镇精兵', goods: ['grain', 'cloth', 'iron', 'horse'] },
    '幽燕': { bonus: '边塞铁骑，马匹皮毛，关隘雄峻', goods: ['horse', 'iron', 'grain'] },
    '河东': { bonus: '表里山河，盐铁之饶，并州健儿', goods: ['salt', 'iron', 'horse'] },
    '西北': { bonus: '河西走廊，良马铁矿，商旅要冲', goods: ['horse', 'iron', 'spice'] },
    '巴蜀': { bonus: '天府之国，蜀锦井盐，群山环抱', goods: ['silk', 'tea', 'salt', 'iron', 'herb'] },
    '荆楚': { bonus: '湖广熟天下足，木材漆茶，舟楫便利', goods: ['grain', 'tea', 'cloth', 'herb'] },
    '江南': { bonus: '鱼米之乡，丝茶瓷器甲于天下', goods: ['silk', 'tea', 'porcelain', 'salt', 'grain'] },
    '岭南': { bonus: '珍货所出，香料药材，海舶云集', goods: ['spice', 'herb', 'porcelain', 'salt'] },
    '草原': { bonus: '游牧铁骑，良马皮货，逐水草而居', goods: ['horse'] },
    '西域': { bonus: '丝路孔道，宝玉香料，绿洲城邦', goods: ['spice', 'horse', 'silk'] },
    '东夷': { bonus: '山海之东，弓骑剽疾，苦寒之地', goods: ['horse', 'herb'] },
    '南蛮': { bonus: '滇池洱海，药材马匹，瘴疠之乡', goods: ['herb', 'horse', 'tea'] },
    '山林': { bonus: '草莽啸聚，劫掠为生', goods: [] },
  };

  // ================= 势力 =================
  // type: central(中央王朝) | vassal(藩国) | foreign(外邦) | bandit(草莽) | player(自立)
  D.FACS = {
    dayan: { id: 'dayan', name: '大晏', short: '晏', color: '#a32d24', ink: '#7c1f19', type: 'central', capital: 'luoyang', provinces: ['sili', 'yuzhou', 'yanzhou', 'qingzhou', 'xuzhou'], culture: '华夏正朔', desc: '承平天子之朝，居天下之中，物阜民丰，然藩镇坐大，号令不出京畿。' },
    yan: { id: 'yan', name: '燕国', short: '燕', color: '#2d4a66', ink: '#233a52', type: 'vassal', capital: 'ji', provinces: ['youzhou'], culture: '幽燕', desc: '北疆强藩，铁骑精锐，常与北狄鏖战，边军只知燕王不知天子。' },
    jin: { id: 'jin', name: '晋国', short: '晋', color: '#5d6b3a', ink: '#475230', type: 'vassal', capital: 'jinyang', provinces: ['bingzhou'], culture: '河东', desc: '表里山河，盐铁丰饶，晋王雄踞太原，虎视中原。' },
    zhao: { id: 'zhao', name: '赵国', short: '赵', color: '#7a4a7f', ink: '#5c3860', type: 'vassal', capital: 'yecheng', provinces: ['jizhou'], culture: '河北', desc: '河北雄藩，户口殷实，甲兵足备，素为朝廷所忌。' },
    liang: { id: 'liang', name: '凉国', short: '凉', color: '#b3742c', ink: '#8a5820', type: 'vassal', capital: 'wuwei', provinces: ['liangzhou'], culture: '河西', desc: '河西走廊，西凉铁骑冠绝天下，扼丝路之咽喉。' },
    shu: { id: 'shu', name: '蜀国', short: '蜀', color: '#2f6a5c', ink: '#234f45', type: 'vassal', capital: 'chengdu', provinces: ['yizhou'], culture: '巴蜀', desc: '天府之国，蜀锦连弩，剑门雄关一夫当关。' },
    chu: { id: 'chu', name: '楚国', short: '楚', color: '#8f3f2e', ink: '#6b2e22', type: 'vassal', capital: 'xiangyang', provinces: ['jingzhou'], culture: '荆楚', desc: '荆襄重镇，带甲十万，控扼长江中游。' },
    wu: { id: 'wu', name: '吴国', short: '吴', color: '#37698c', ink: '#2a506c', type: 'vassal', capital: 'jianye', provinces: ['yangzhou'], culture: '江南', desc: '江南富庶，舟楫之利，财赋甲于天下。' },
    yue: { id: 'yue', name: '越国', short: '越', color: '#4b7f45', ink: '#395f35', type: 'vassal', capital: 'panyu', provinces: ['jiaozhou'], culture: '岭南', desc: '岭南僻远，海舶珍货所聚，藤甲蛮兵悍勇。' },
    beidi: { id: 'beidi', name: '北狄', short: '狄', color: '#6b5a48', ink: '#4e4134', type: 'foreign', capital: 'longcheng', provinces: ['sai'], culture: '漠北', desc: '漠北汗国，控弦十万，逐水草而居，岁岁南下劫掠。' },
    xiyu: { id: 'xiyu', name: '西域诸国', short: '西', color: '#a07d3c', ink: '#7a5d2b', type: 'foreign', capital: 'gaochang', provinces: ['xiyu'], culture: '西域', desc: '绿洲城邦，丝路商贾辐辏，善骑射，畏强而服。' },
    dongyi: { id: 'dongyi', name: '东夷', short: '夷', color: '#55707a', ink: '#405860', type: 'foreign', capital: 'wangjian', provinces: ['dongyi'], culture: '东夷', desc: '海东诸部，弓骑剽疾，时降时叛。' },
    nanman: { id: 'nanman', name: '南蛮', short: '蛮', color: '#7b6a3b', ink: '#5d502c', type: 'foreign', capital: 'yangxie', provinces: ['nanman'], culture: '南诏', desc: '南中诸部，据洱海之险，相时而动。' },
    zei: { id: 'zei', name: '草莽', short: '贼', color: '#4a4038', ink: '#332c26', type: 'bandit', capital: null, provinces: ['zhai'], culture: '江湖', desc: '啸聚山林的流寇草贼，不奉王化。' },
  };

  // ================= 据点 =================
  // [id, 名, 类型, 州, 郡, 县, x, y, 地形, 归属, 特产, 人口(千), 繁荣, 城防, 简介]
  const S = [
    // —— 司隶 ——
    ['luoyang', '洛阳', 'capital', 'sili', '河南郡', '洛阳县', 740, 470, 'plain', 'dayan', 'book', 480, 90, 96, '大晏京师，九州通衢，天子所居'],
    ['changan', '长安', 'zhou', 'sili', '京兆郡', '长安县', 575, 445, 'plain', 'dayan', 'wine', 360, 84, 88, '关中形胜之地，八水绕城，旧都也'],
    ['hedong', '河东', 'jun', 'sili', '河东郡', '安邑县', 668, 430, 'hill', 'dayan', 'salt', 150, 66, 54, '解池盐利甲天下，河东盐商富甲一方'],
    ['weinan', '渭南', 'xian', 'sili', '京兆郡', '渭南县', 618, 472, 'plain', 'dayan', 'grain', 62, 58, 26, '渭水南岸，京畿粮仓'],
    ['tongguan', '潼关', 'guan', 'sili', '京兆郡', '华阴县', 656, 452, 'mount', 'dayan', 'iron', 26, 52, 88, '关中东大门，一夫当关万夫莫开'],
    ['hangu', '函谷关', 'guan', 'sili', '河南郡', '新安县', 700, 460, 'mount', 'dayan', 'iron', 22, 50, 84, '秦时旧关，控扼两京通道'],
    ['lianshao', '莲勺村', 'cun', 'sili', '京兆郡', '莲勺县', 548, 480, 'plain', 'dayan', 'grain', 8, 44, 8, '关中村落，炊烟相望'],
    // —— 豫州 ——
    ['xuchang', '许昌', 'zhou', 'yuzhou', '颍川郡', '许县', 830, 505, 'plain', 'dayan', 'grain', 210, 76, 70, '颍川名郡，名士如云，中原粮仓'],
    ['chenliu', '陈留', 'jun', 'yuzhou', '陈留郡', '陈留县', 860, 468, 'plain', 'dayan', 'cloth', 140, 68, 56, '四通八达，织户云集'],
    ['runan', '汝南', 'jun', 'yuzhou', '汝南郡', '平舆县', 862, 552, 'plain', 'dayan', 'grain', 160, 62, 52, '淮西大郡，户口繁多'],
    ['qiaoxian', '谯县', 'xian', 'yuzhou', '谯郡', '谯县', 935, 505, 'plain', 'dayan', 'wine', 58, 56, 24, '皖北酒乡'],
    ['yingyin', '颍阴村', 'cun', 'yuzhou', '颍川郡', '颍阴县', 805, 530, 'plain', 'dayan', 'grain', 9, 46, 8, '颍水之滨，书香村落'],
    // —— 兖州 ——
    ['puyang', '濮阳', 'zhou', 'yanzhou', '东郡', '濮阳县', 905, 425, 'plain', 'dayan', 'cloth', 170, 68, 62, '河济之间，水陆要冲'],
    ['taishan', '泰山', 'jun', 'yanzhou', '泰山郡', '奉高县', 985, 420, 'mount', 'dayan', 'herb', 120, 62, 62, '五岳之尊，东岳庙香火鼎盛'],
    ['dingtao', '定陶', 'xian', 'yanzhou', '济阴郡', '定陶县', 930, 472, 'plain', 'dayan', 'grain', 52, 60, 22, '天下之中，陶朱遗风'],
    ['juye', '巨野村', 'cun', 'yanzhou', '山阳郡', '巨野县', 960, 448, 'plain', 'dayan', 'grain', 8, 44, 8, '泽畔小村'],
    // —— 青州 ——
    ['linzi', '临淄', 'zhou', 'qingzhou', '齐郡', '临淄县', 1080, 395, 'plain', 'dayan', 'silk', 220, 76, 66, '齐地故都，织绣之都'],
    ['beihai', '北海', 'jun', 'qingzhou', '北海郡', '剧县', 1135, 365, 'plain', 'dayan', 'salt', 110, 60, 48, '鱼盐之富，港汊交错'],
    ['donglai', '东莱', 'jun', 'qingzhou', '东莱郡', '黄县', 1230, 385, 'coast', 'dayan', 'salt', 90, 58, 46, '海岱东陲，盐场千里'],
    ['dengzhou', '登州港', 'gang', 'qingzhou', '东莱郡', '蓬莱县', 1262, 362, 'coast', 'dayan', 'salt', 70, 66, 44, '北冥海港，商舶与渔舟并泊'],
    ['linqu', '临朐村', 'cun', 'qingzhou', '齐郡', '临朐县', 1110, 430, 'hill', 'dayan', 'silk', 8, 44, 8, '沂山脚下的小村'],
    // —— 徐州 ——
    ['pengcheng', '彭城', 'zhou', 'xuzhou', '彭城郡', '彭城县', 1000, 488, 'plain', 'dayan', 'iron', 190, 72, 68, '楚汉旧地，铁冶颇盛'],
    ['peixian', '沛县', 'xian', 'xuzhou', '沛郡', '沛县', 978, 520, 'plain', 'dayan', 'wine', 46, 52, 20, '汉室故里，酒旗招展'],
    ['xiapi', '下邳', 'jun', 'xuzhou', '下邳郡', '下邳县', 1050, 542, 'water', 'dayan', 'grain', 130, 64, 56, '泗水之畔，水乡泽国'],
    ['langya', '琅琊', 'jun', 'xuzhou', '琅琊郡', '开阳县', 1112, 470, 'hill', 'dayan', 'book', 100, 62, 52, '琅琊王氏旧望，文风鼎盛'],
    // —— 冀州（赵） ——
    ['yecheng', '邺城', 'zhou', 'jizhou', '魏郡', '邺县', 830, 385, 'plain', 'zhao', 'grain', 240, 76, 76, '河北第一都会，铜雀台旧址'],
    ['zhongshan', '中山', 'jun', 'jizhou', '中山国', '卢奴县', 805, 315, 'hill', 'zhao', 'horse', 110, 58, 48, '中山良马，甲骑之乡'],
    ['nanpi', '南皮', 'jun', 'jizhou', '渤海郡', '南皮县', 930, 340, 'plain', 'zhao', 'salt', 120, 62, 50, '渤海湾西岸，盐铁并产'],
    ['xindu', '信都', 'xian', 'jizhou', '安平国', '信都县', 870, 350, 'plain', 'zhao', 'cloth', 56, 54, 22, '织机声声，布帛盈市'],
    ['pingxiang', '平乡村', 'cun', 'jizhou', '常山郡', '平乡县', 760, 355, 'plain', 'zhao', 'grain', 8, 42, 8, '太行东麓小村'],
    // —— 幽州（燕） ——
    ['ji', '蓟城', 'zhou', 'youzhou', '广阳郡', '蓟县', 980, 225, 'plain', 'yan', 'horse', 200, 68, 78, '燕国都城，北疆第一雄镇'],
    ['yuyang', '渔阳', 'jun', 'youzhou', '渔阳郡', '渔阳县', 1035, 190, 'hill', 'yan', 'horse', 80, 54, 52, '渔阳突骑，名动天下'],
    ['xiangping', '襄平', 'jun', 'youzhou', '辽东郡', '襄平县', 1250, 205, 'plain', 'yan', 'herb', 70, 50, 50, '辽东重镇，东临东夷'],
    ['yuguan', '榆关', 'guan', 'youzhou', '辽西郡', '临渝县', 1115, 250, 'mount', 'yan', 'iron', 18, 48, 82, '山海之间，中原东北门户'],
    ['jieshi', '碣石港', 'gang', 'youzhou', '辽西郡', '碣石', 1052, 308, 'coast', 'yan', 'salt', 40, 52, 30, '东临碣石，以观沧海'],
    // —— 并州（晋） ——
    ['jinyang', '晋阳', 'zhou', 'bingzhou', '太原郡', '晋阳县', 735, 330, 'valley', 'jin', 'iron', 180, 68, 74, '晋国都城，表里山河'],
    ['shangdang', '上党', 'jun', 'bingzhou', '上党郡', '长子县', 765, 415, 'mount', 'jin', 'iron', 90, 56, 62, '上党险要，铁矿丰足'],
    ['yunzhong', '云中', 'jun', 'bingzhou', '云中郡', '云中县', 652, 262, 'steppe', 'jin', 'horse', 70, 50, 48, '云中故郡，胡汉杂处'],
    ['yanmenguan', '雁门关', 'guan', 'bingzhou', '雁门郡', '阴馆县', 716, 272, 'mount', 'jin', 'iron', 16, 46, 86, '天下九塞，雁门为首'],
    ['pingcheng', '平城村', 'cun', 'bingzhou', '雁门郡', '平城县', 690, 250, 'steppe', 'jin', 'horse', 7, 40, 8, '塞下村落，胡马嘶风'],
    // —— 凉州（凉） ——
    ['wuwei', '武威', 'zhou', 'liangzhou', '武威郡', '姑臧县', 400, 330, 'desert', 'liang', 'horse', 160, 64, 72, '凉国都城，西凉铁骑所出'],
    ['jincheng', '金城', 'jun', 'liangzhou', '金城郡', '允吾县', 520, 385, 'valley', 'liang', 'horse', 90, 54, 52, '黄河上游要津，控扼河湟'],
    ['zhangye', '张掖', 'jun', 'liangzhou', '张掖郡', '张掖县', 255, 292, 'desert', 'liang', 'horse', 80, 54, 46, '张国臂掖，以通西域'],
    ['jiuquan', '酒泉', 'jun', 'liangzhou', '酒泉郡', '禄福县', 302, 302, 'desert', 'liang', 'wine', 70, 52, 44, '葡萄美酒夜光杯'],
    ['dunhuang', '敦煌', 'jun', 'liangzhou', '敦煌郡', '敦煌县', 185, 270, 'desert', 'liang', 'spice', 60, 56, 48, '华戎所交一大都会'],
    ['yumenguan', '玉门关', 'guan', 'liangzhou', '敦煌郡', '龙勒县', 138, 295, 'desert', 'liang', 'spice', 12, 44, 74, '春风不度玉门关'],
    ['guzang', '姑臧村', 'cun', 'liangzhou', '武威郡', '显美县', 425, 352, 'desert', 'liang', 'horse', 7, 40, 8, '祁连山下的牧村'],
    // —— 益州（蜀） ——
    ['chengdu', '成都', 'zhou', 'yizhou', '蜀郡', '成都县', 520, 635, 'plain', 'shu', 'silk', 280, 82, 72, '蜀国都城，锦官城，天府膏腴'],
    ['ba', '巴郡', 'jun', 'yizhou', '巴郡', '江州县', 612, 652, 'hill', 'shu', 'salt', 120, 60, 54, '两江交汇，井盐之利'],
    ['hanzhong', '汉中', 'jun', 'yizhou', '汉中郡', '南郑县', 590, 540, 'valley', 'shu', 'grain', 110, 62, 66, '汉中沃野，蜀之咽喉'],
    ['jianmen', '剑门关', 'guan', 'yizhou', '广汉郡', '剑阁', 560, 592, 'mount', 'shu', 'iron', 14, 48, 92, '剑门天下险，一夫当关'],
    ['zitong', '梓潼', 'xian', 'yizhou', '广汉郡', '梓潼县', 552, 612, 'hill', 'shu', 'herb', 48, 52, 24, '蜀道重镇，药材集散'],
    ['wujiang', '乌江渡', 'du', 'yizhou', '巴郡', '涪陵县', 632, 698, 'water', 'shu', 'tea', 24, 48, 26, '乌江天险，舟渡往来'],
    ['shujin', '蜀锦村', 'cun', 'yizhou', '蜀郡', '广都县', 498, 658, 'plain', 'shu', 'silk', 10, 50, 8, '家家机杼，蜀锦之源'],
    ['yunnan', '云南', 'jun', 'yizhou', '益州郡', '滇池县', 540, 782, 'plateau', 'shu', 'herb', 70, 48, 46, '滇池之畔，蛮汉杂居'],
    // —— 荆州（楚） ——
    ['xiangyang', '襄阳', 'zhou', 'jingzhou', '南郡', '襄阳县', 818, 560, 'plain', 'chu', 'grain', 200, 72, 78, '楚国都城，南船北马，七省通衢'],
    ['wan', '宛城', 'jun', 'jingzhou', '南阳郡', '宛县', 800, 512, 'plain', 'chu', 'iron', 140, 64, 56, '南阳冶铁，商贾辐辏'],
    ['jiangling', '江陵', 'jun', 'jingzhou', '南郡', '江陵县', 838, 612, 'water', 'chu', 'grain', 130, 64, 60, '荆州重镇，长江中游'],
    ['jiangxia', '江夏', 'jun', 'jingzhou', '江夏郡', '西陵县', 930, 620, 'water', 'chu', 'tea', 110, 60, 54, '夏口要冲，汉水入江'],
    ['changsha', '长沙', 'jun', 'jingzhou', '长沙郡', '临湘县', 898, 700, 'hill', 'chu', 'tea', 120, 58, 50, '湘楚都会，茶木之利'],
    ['jiangjin', '江津渡', 'du', 'jingzhou', '南郡', '枝江县', 858, 622, 'water', 'chu', 'grain', 20, 48, 22, '大江渡口，千帆竞渡'],
    ['huarong', '华容', 'xian', 'jingzhou', '南郡', '华容县', 862, 655, 'water', 'chu', 'grain', 50, 52, 22, '云梦泽畔，鱼米之乡'],
    ['xiangshui', '湘水村', 'cun', 'jingzhou', '长沙郡', '湘南县', 885, 728, 'water', 'chu', 'tea', 8, 42, 8, '湘江边的茶村'],
    // —— 扬州（吴） ——
    ['jianye', '建业', 'zhou', 'yangzhou', '丹阳郡', '建业县', 1075, 620, 'water', 'wu', 'silk', 260, 84, 78, '吴国都城，江南锦绣，虎踞龙盘'],
    ['wujun', '吴郡', 'jun', 'yangzhou', '吴郡', '吴县', 1178, 652, 'water', 'wu', 'silk', 180, 76, 56, '姑苏繁华，织锦天下'],
    ['kuaiji', '会稽', 'jun', 'yangzhou', '会稽郡', '山阴县', 1200, 722, 'water', 'wu', 'porcelain', 150, 68, 54, '越瓷青翠，山水清嘉'],
    ['lujiang', '庐江', 'jun', 'yangzhou', '庐江郡', '舒县', 975, 612, 'hill', 'wu', 'tea', 100, 56, 46, '皖山皖水，茶麻之乡'],
    ['mingzhou', '明州港', 'gang', 'yangzhou', '会稽郡', '鄮县', 1238, 692, 'coast', 'wu', 'porcelain', 60, 70, 42, '明州海舶，瓷器出海'],
    ['quanzhou', '泉州港', 'gang', 'yangzhou', '建安郡', '晋江县', 1192, 812, 'coast', 'wu', 'spice', 55, 66, 40, '刺桐港，海商云集'],
    ['guazhou', '瓜洲渡', 'du', 'yangzhou', '广陵郡', '江都县', 1052, 582, 'water', 'wu', 'grain', 22, 52, 20, '大江渡口，南通北达'],
    ['caishi', '采石渡', 'du', 'yangzhou', '丹阳郡', '牛渚', 1024, 604, 'water', 'wu', 'grain', 20, 54, 24, '采石矶头，兵家必争'],
    ['yuhang', '余杭', 'xian', 'yangzhou', '吴郡', '余杭县', 1142, 682, 'hill', 'wu', 'tea', 56, 58, 22, '径山茶香，桑麻遍野'],
    ['tiaoxi', '苕溪村', 'cun', 'yangzhou', '吴郡', '乌程县', 1158, 640, 'water', 'wu', 'silk', 9, 48, 8, '苕溪两岸，蚕桑人家'],
    // —— 交州（越） ——
    ['panyu', '番禺', 'zhou', 'jiaozhou', '南海郡', '番禺县', 982, 845, 'hill', 'yue', 'spice', 140, 64, 62, '越国都城，岭南都会'],
    ['cangwu', '苍梧', 'jun', 'jiaozhou', '苍梧郡', '广信县', 880, 822, 'hill', 'yue', 'herb', 80, 52, 46, '西江要冲，两广门户'],
    ['jiaozhi', '交趾', 'jun', 'jiaozhou', '交趾郡', '龙编县', 755, 902, 'water', 'yue', 'spice', 70, 54, 46, '红河下游，稻香果熟'],
    ['hepu', '合浦', 'jun', 'jiaozhou', '合浦郡', '合浦县', 845, 912, 'coast', 'yue', 'spice', 60, 52, 40, '合浦珠还，珍珠之乡'],
    ['guangzhou', '广州港', 'gang', 'jiaozhou', '南海郡', '番禺南', 1012, 872, 'coast', 'yue', 'spice', 50, 64, 36, '南海舶来，珍货山积'],
    ['boluo', '博罗', 'xian', 'jiaozhou', '南海郡', '博罗县', 1008, 818, 'hill', 'yue', 'herb', 40, 48, 18, '罗浮山下，药草丰茂'],
    ['lizhi', '荔枝村', 'cun', 'jiaozhou', '南海郡', '增城县', 1048, 850, 'hill', 'yue', 'spice', 8, 46, 8, '日啖荔枝三百颗'],
    ['meiling', '梅岭关', 'guan', 'jiaozhou', '桂阳郡', '浈阳县', 1002, 772, 'mount', 'yue', 'herb', 12, 44, 76, '五岭之巅，岭南屏障'],
    // —— 塞外（北狄） ——
    ['longcheng', '龙城', 'wai', 'sai', '单于庭', '单于庭', 680, 88, 'steppe', 'beidi', 'horse', 90, 54, 60, '北狄王庭，穹庐遍野'],
    ['yanran', '燕然', 'wai', 'sai', '燕然部', '燕然部', 560, 128, 'steppe', 'beidi', 'horse', 50, 44, 36, '燕然山麓，牧马嘶风'],
    ['juyan', '居延', 'wai', 'sai', '居延部', '居延部', 372, 182, 'desert', 'beidi', 'horse', 40, 42, 34, '弱水之滨，控弦之士'],
    // —— 西域 ——
    ['gaochang', '高昌', 'wai', 'xiyu', '高昌', '高昌', 95, 215, 'desert', 'xiyu', 'spice', 60, 62, 44, '西域门户，商胡络绎'],
    ['shule', '疏勒', 'wai', 'xiyu', '疏勒', '疏勒', 45, 300, 'desert', 'xiyu', 'horse', 45, 56, 40, '葱岭东麓，丝路重镇'],
    // —— 东夷 ——
    ['wangjian', '王俭城', 'wai', 'dongyi', '王俭', '王俭', 1400, 222, 'hill', 'dongyi', 'horse', 70, 54, 50, '东夷王都，山水险峻'],
    ['daifang', '带方', 'wai', 'dongyi', '带方', '带方', 1320, 265, 'hill', 'dongyi', 'herb', 50, 50, 42, '海东边郡，弓骑之乡'],
    // —— 南蛮 ——
    ['yangxie', '阳苴咩城', 'wai', 'nanman', '洱海', '洱海', 452, 862, 'plateau', 'nanman', 'herb', 70, 52, 52, '南诏王都，背山面海'],
    // —— 草莽匪寨 ——
    ['heifeng', '黑风寨', 'zhai', 'zhai', '黑风', '黑风', 885, 438, 'hill', 'zei', 'iron', 6, 34, 44, '豫兖之间的匪寨，劫掠往来行商'],
    ['qingfeng', '清风寨', 'zhai', 'zhai', '清风', '清风', 1122, 592, 'hill', 'zei', 'salt', 6, 34, 44, '江南山中的水匪巢穴'],
    ['langyazhai', '狼牙寨', 'zhai', 'zhai', '狼牙', '狼牙', 520, 190, 'hill', 'zei', 'horse', 6, 34, 46, '塞外马贼的老巢'],
  ];

  D.SITES = {};
  S.forEach(r => {
    D.SITES[r[0]] = {
      id: r[0], name: r[1], type: r[2], prov: r[3], cmd: r[4], county: r[5], x: r[6], y: r[7], terrain: r[8],
      owner: r[9], spec: r[10], pop: r[11], wealth0: r[12], def0: r[13], desc: r[14],
    };
  });
  D.SITE_ORDER = S.map(r => r[0]);
  D.TYPE_NAME = { capital: '京师', zhou: '州城', jun: '郡城', xian: '县城', cun: '村庄', guan: '关隘', gang: '港口', du: '渡口', wai: '王庭', zhai: '匪寨' };
  D.TYPE_LAND = { capital: '京师', zhou: '州城', jun: '郡城', xian: '县城', cun: '村庄', guan: '关隘', gang: '港口', du: '渡口', wai: '王庭' };

  // 道路（据点连接，用于绘制官道与行军引导）
  const R1 = [
    ['luoyang','hangu'],['hangu','tongguan'],['tongguan','weinan'],['weinan','changan'],['changan','lianshao'],['changan','hedong'],['hedong','jinyang'],['hedong','tongguan'],
    ['luoyang','xuchang'],['luoyang','chenliu'],['luoyang','puyang'],['luoyang','wan'],['luoyang','hedong'],
    ['xuchang','yingyin'],['xuchang','runan'],['xuchang','qiaoxian'],['xuchang','wan'],['chenliu','puyang'],['chenliu','dingtao'],['chenliu','qiaoxian'],
    ['runan','xuchang'],['runan','yingyin'],['runan','lujiang'],
    ['puyang','taishan'],['puyang','dingtao'],['puyang','nanpi'],['dingtao','juye'],['dingtao','peixian'],['taishan','linzi'],['taishan','langya'],['taishan','pengcheng'],
    ['linzi','beihai'],['linzi','linqu'],['beihai','donglai'],['donglai','dengzhou'],['beihai','langya'],
    ['pengcheng','peixian'],['pengcheng','xiapi'],['pengcheng','langya'],['xiapi','guazhou'],['xiapi','langya'],
    ['langya','linqu'],['peixian','juye'],
    ['yecheng','zhongshan'],['yecheng','xindu'],['yecheng','puyang'],['yecheng','nanpi'],['zhongshan','pingxiang'],['zhongshan','ji'],['zhongshan','yanmenguan'],['nanpi','jieshi'],['xindu','puyang'],
    ['ji','yuyang'],['ji','yuguan'],['ji','jieshi'],['yuguan','xiangping'],['yuyang','zhongshan'],['yuguan','pingcheng'],
    ['jinyang','shangdang'],['jinyang','yunzhong'],['jinyang','yanmenguan'],['shangdang','yecheng'],['shangdang','luoyang'],['shangdang','wan'],['yunzhong','yanmenguan'],['yanmenguan','pingcheng'],['yanmenguan','yunzhong'],['yunzhong','jincheng'],
    ['wuwei','guzang'],['wuwei','jincheng'],['wuwei','zhangye'],['zhangye','jiuquan'],['jiuquan','dunhuang'],['dunhuang','yumenguan'],['jincheng','yunzhong'],['jincheng','hanzhong'],['jincheng','changan'],
    ['chengdu','shujin'],['chengdu','ba'],['chengdu','zitong'],['zitong','jianmen'],['jianmen','hanzhong'],['hanzhong','wan'],['hanzhong','jincheng'],['ba','wujiang'],['ba','chengdu'],['chengdu','yunnan'],['wujiang','jiangling'],['yunnan','yangxie'],
    ['xiangyang','wan'],['xiangyang','jiangling'],['xiangyang','jiangxia'],['jiangling','jiangjin'],['jiangling','huarong'],['jiangling','jiangxia'],['jiangxia','changsha'],['changsha','xiangshui'],['changsha','meiling'],['huarong','jiangjin'],['xiangyang','lujiang'],['jiangxia','lujiang'],['jiangxia','caishi'],['jiangxia','changsha'],
    ['jianye','guazhou'],['jianye','caishi'],['jianye','wujun'],['jianye','lujiang'],['wujun','tiaoxi'],['wujun','yuhang'],['wujun','kuaiji'],['kuaiji','mingzhou'],['kuaiji','yuhang'],['kuaiji','quanzhou'],['yuhang','tiaoxi'],['quanzhou','meiling'],['meiling','boluo'],['meiling','changsha'],['guazhou','xiapi'],
    ['panyu','boluo'],['panyu','guangzhou'],['panyu','cangwu'],['panyu','lizhi'],['cangwu','jiaozhi'],['cangwu','hepu'],['jiaozhi','hepu'],['hepu','guangzhou'],['boluo','lizhi'],
    ['longcheng','yanran'],['longcheng','juyan'],['longcheng','ji'],['yanran','juyan'],['juyan','wuwei'],
    ['gaochang','dunhuang'],['gaochang','shule'],['shule','yumen'],['yumen','yumenguan'],
    ['wangjian','daifang'],['daifang','xiangping'],
    ['yangxie','yunnan'],['heifeng','puyang'],['heifeng','xuchang'],['qingfeng','wujun'],['qingfeng','lujiang'],['langyazhai','yanran'],['langyazhai','yunzhong'],
  ];
  D.ROADS = R1;

  // 河流（绘制用折线，宽 14–26）
  D.RIVERS = [
    { name: '黄河', w: 16, pts: [[520,385],[545,340],[575,300],[615,268],[665,258],[705,268],[728,300],[735,338],[738,380],[745,420],[790,445],[850,438],[905,425],[950,400],[1000,360],[1035,330]] },
    { name: '长江', w: 20, pts: [[520,660],[575,672],[615,668],[680,655],[745,640],[800,628],[838,622],[885,628],[930,630],[975,628],[1020,622],[1075,630],[1130,640],[1170,632],[1215,620]] },
    { name: '渭水', w: 8, pts: [[500,455],[540,462],[575,455],[615,458],[656,452]] },
    { name: '汉水', w: 8, pts: [[590,545],[650,552],[720,560],[780,560],[818,566],[870,590],[905,612],[930,622]] },
    { name: '淮水', w: 9, pts: [[862,552],[910,548],[960,545],[1000,540],[1030,528]] },
    { name: '湘江', w: 7, pts: [[898,725],[895,700],[910,668],[880,650],[862,648]] },
    { name: '珠江', w: 11, pts: [[840,900],[872,862],[880,840],[905,832],[950,836],[982,845],[1012,868]] },
    { name: '辽水', w: 9, pts: [[1235,185],[1190,215],[1150,240],[1118,255]] },
    { name: '黑水', w: 7, pts: [[420,180],[370,182],[320,170],[280,200]] },
    { name: '松花', w: 8, pts: [[1330,150],[1280,180],[1250,205],[1260,240]] },
  ];
  D.LAKE = [
    [820, 648, 46, 26], [910, 615, 30, 18], [1010, 635, 34, 18], [975, 552, 22, 12], [700, 332, 20, 24], [1160, 405, 24, 12], [545, 300, 18, 14], [1225, 520, 14, 18],
  ];

  // ================= 商品 =================
  D.GOODS = {
    grain: { name: '粮', base: 3, unit: '石', desc: '军民之本，处处可种' },
    salt: { name: '盐', base: 6, unit: '石', desc: '百味之首，沿海与解池所出' },
    iron: { name: '铁', base: 18, unit: '斤', desc: '兵甲之基，产地铁冶' },
    horse: { name: '马', base: 46, unit: '匹', desc: '骑兵之本，北地牧场所出' },
    silk: { name: '丝', base: 30, unit: '匹', desc: '江南蜀地织锦，达官所尚' },
    tea: { name: '茶', base: 22, unit: '担', desc: '巴蜀江南名茶，边地争市' },
    porcelain: { name: '瓷', base: 28, unit: '件', desc: '越窑青瓷，海舶所载' },
    herb: { name: '药', base: 16, unit: '担', desc: '山野药材，乱世紧俏' },
    spice: { name: '香料', base: 36, unit: '匣', desc: '岭南西域珍香，价比金玉' },
    wine: { name: '酒', base: 14, unit: '坛', desc: '中原佳酿，宴饮必备' },
    cloth: { name: '布', base: 12, unit: '匹', desc: '寻常布帛，民生所必需' },
    book: { name: '书', base: 26, unit: '卷', desc: '经史典籍，士人所重' },
  };
  D.GOOD_KEYS = Object.keys(D.GOODS);

  // ================= 兵种 =================
  // type: inf(刀盾步) spear(长枪) archer(弓) crossbow(弩) cav(轻骑) heavycav(铁骑) guard(亲卫)
  D.TROOPS = {
    militia: { key: 'militia', name: '乡勇', type: 'inf', tier: 1, hp: 42, atk: 7, def: 1, spd: 62, range: 22, cd: 1.0, dmg: 'blunt', cost: 10, wage: 0.4, up: ['spear', 'sword', 'archer'], desc: '临时征召的农家子弟，持棍棒锄头，聊壮声势。' },
    spear: { key: 'spear', name: '枪兵', type: 'spear', tier: 2, hp: 58, atk: 10, def: 4, spd: 60, range: 40, cd: 1.25, dmg: 'pierce', cost: 32, wage: 0.9, up: ['guard'], antiCav: 1.7, desc: '长枪如林，克制骑兵，列阵则坚。' },
    sword: { key: 'sword', name: '刀盾兵', type: 'inf', tier: 2, hp: 72, atk: 11, def: 8, spd: 58, range: 22, cd: 1.0, dmg: 'cut', cost: 36, wage: 0.9, up: ['guard'], desc: '环刀圆盾，攻守兼备，战阵中坚。' },
    archer: { key: 'archer', name: '弓手', type: 'archer', tier: 2, hp: 44, atk: 9, def: 1, spd: 56, range: 290, cd: 1.5, dmg: 'pierce', cost: 34, wage: 0.85, up: ['crossbow'], desc: '长弓劲矢，远射制敌，近战则弱。' },
    crossbow: { key: 'crossbow', name: '弩手', type: 'crossbow', tier: 3, hp: 52, atk: 17, def: 2, spd: 50, range: 330, cd: 2.3, dmg: 'pierce', cost: 74, wage: 1.3, up: null, pierce: 1.0, desc: '强弩穿甲，射程冠绝，装填缓慢。' },
    cavalry: { key: 'cavalry', name: '轻骑', type: 'cav', tier: 2, hp: 78, atk: 14, def: 5, spd: 96, range: 26, cd: 1.15, dmg: 'cut', cost: 74, wage: 1.6, up: ['heavycav'], charge: 1.5, desc: '轻装骑兵，来去如风，冲锋犀利。' },
    heavycav: { key: 'heavycav', name: '铁骑', type: 'heavycav', tier: 3, hp: 110, atk: 20, def: 11, spd: 90, range: 28, cd: 1.3, dmg: 'cut', cost: 160, wage: 2.6, up: null, charge: 1.9, desc: '人马俱甲的具装铁骑，破阵摧锋，所向披靡。' },
    guard: { key: 'guard', name: '亲卫', type: 'guard', tier: 3, hp: 135, atk: 21, def: 13, spd: 78, range: 24, cd: 1.2, dmg: 'cut', cost: 150, wage: 2.4, up: null, desc: '百里挑一的亲军宿卫，忠勇无双。' },
  };
  D.TROOP_KEYS = ['militia', 'spear', 'sword', 'archer', 'crossbow', 'cavalry', 'heavycav', 'guard'];
  // 各地区招募倾向（权重）
  D.TROOP_BY_REGION = {
    '中原': { militia: 6, spear: 3, sword: 3, archer: 2, crossbow: 1, cavalry: 1 },
    '海岱': { militia: 5, spear: 2, sword: 2, archer: 2, crossbow: 2, cavalry: 1 },
    '淮北': { militia: 5, spear: 3, sword: 3, archer: 1, crossbow: 1, cavalry: 1 },
    '河北': { militia: 4, spear: 3, sword: 2, archer: 1, cavalry: 3, heavycav: 0.5 },
    '幽燕': { militia: 3, spear: 2, sword: 2, archer: 2, cavalry: 3, heavycav: 1 },
    '河东': { militia: 4, spear: 3, sword: 2, archer: 1, cavalry: 2, heavycav: 0.6 },
    '西北': { militia: 3, spear: 2, sword: 2, archer: 1, cavalry: 4, heavycav: 1.2 },
    '巴蜀': { militia: 4, spear: 2, sword: 2, archer: 2, crossbow: 3 },
    '荆楚': { militia: 5, spear: 2, sword: 2, archer: 3, crossbow: 1 },
    '江南': { militia: 4, spear: 2, sword: 2, archer: 3, crossbow: 2 },
    '岭南': { militia: 5, spear: 2, sword: 2, archer: 2, crossbow: 1 },
    '草原': { militia: 2, spear: 1, archer: 2, cavalry: 6, heavycav: 1 },
    '西域': { militia: 2, spear: 2, sword: 1, archer: 2, cavalry: 5 },
    '东夷': { militia: 2, spear: 2, archer: 3, cavalry: 4 },
    '南蛮': { militia: 3, spear: 2, archer: 2, cavalry: 2 },
    '山林': { militia: 5, spear: 1, sword: 1, archer: 3 },
  };

  // ================= 官职 =================
  // type: central(中央) local(地方) military(军事) court(宫廷) censor(监察)
  // grade: 品级（1 最高，9 最低）；salary: 日俸；site: 是否绑定据点
  D.OFFICES = {
    // 中央
    chancellor: { key: 'chancellor', name: '丞相', type: 'central', grade: 1, salary: 320, max: 1, effect: 'tax:0.06,' , desc: '总百官，佐天子理万机，全国税赋 +6%' },
    taiwei: { key: 'taiwei', name: '太尉', type: 'central', grade: 1, salary: 280, max: 1, effect: 'army:0.10', desc: '掌天下兵马，征召与训练 +10%' },
    yushi_dafu: { key: 'yushi_dafu', name: '御史大夫', type: 'central', grade: 1, salary: 240, max: 1, effect: 'corrupt:-0.15', desc: '掌监察百官，百官贪墨 -15%' },
    shangshuling: { key: 'shangshuling', name: '尚书令', type: 'central', grade: 2, salary: 210, max: 1, effect: 'tax:0.04,admin:0.08', desc: '典领尚书台，政务效率 +8%' },
    libu: { key: 'libu', name: '吏部尚书', type: 'central', grade: 3, salary: 130, max: 1, effect: 'exam:0.10', desc: '掌铨选考课，科举取士更公' },
    hubu: { key: 'hubu', name: '户部尚书', type: 'central', grade: 3, salary: 130, max: 1, effect: 'tax:0.05', desc: '掌天下户口钱粮，税入 +5%' },
    lishang: { key: 'lishang', name: '礼部尚书', type: 'central', grade: 3, salary: 120, max: 1, effect: 'diplo:0.10,exam:0.05', desc: '掌礼制朝贡，外交与科举 +5~10%' },
    bingbu: { key: 'bingbu', name: '兵部尚书', type: 'central', grade: 3, salary: 130, max: 1, effect: 'army:0.06', desc: '掌兵籍军械，征召 +6%' },
    xingbu: { key: 'xingbu', name: '刑部尚书', type: 'central', grade: 3, salary: 120, max: 1, effect: 'order:0.08', desc: '掌刑狱治安，各地治安 +8%' },
    gongbu: { key: 'gongbu', name: '工部尚书', type: 'central', grade: 3, salary: 115, max: 1, effect: 'build:0.10', desc: '掌营造工役，城防营造 +10%' },
    // 地方
    zhoumu: { key: 'zhoumu', name: '州牧', type: 'local', grade: 3, salary: 160, max: 6, site: true, effect: 'tax:0.05,order:0.06', desc: '总揽一州军政，须驻州城' },
    cishi: { key: 'cishi', name: '刺史', type: 'local', grade: 4, salary: 120, max: 8, site: true, effect: 'tax:0.03,order:0.05,corrupt:-0.05', desc: '巡查州郡，弹劾不法，须驻州城' },
    taishou: { key: 'taishou', name: '太守', type: 'local', grade: 5, salary: 88, max: 24, site: true, effect: 'tax:0.04,order:0.05', desc: '治一郡民政，须驻郡城' },
    juncheng: { key: 'juncheng', name: '郡丞', type: 'local', grade: 6, salary: 52, max: 24, site: true, effect: 'admin:0.04', desc: '佐太守理郡务，须驻郡城' },
    xianling: { key: 'xianling', name: '县令', type: 'local', grade: 6, salary: 48, max: 60, site: true, effect: 'tax:0.03,order:0.04', desc: '治一县之民，须驻县城' },
    xiancheng: { key: 'xiancheng', name: '县丞', type: 'local', grade: 8, salary: 26, max: 60, site: true, effect: 'admin:0.02', desc: '佐县令理事，须驻县城' },
    // 军事
    dajiangjun: { key: 'dajiangjun', name: '大将军', type: 'military', grade: 1, salary: 340, max: 1, effect: 'army:0.15,charge:0.1', desc: '统领天下兵马，征召 +15%' },
    piaoqi: { key: 'piaoqi', name: '骠骑将军', type: 'military', grade: 1, salary: 280, max: 1, effect: 'army:0.10,cav:0.10', desc: '位同三公，骑兵战力 +10%' },
    cheqi: { key: 'cheqi', name: '车骑将军', type: 'military', grade: 2, salary: 250, max: 1, effect: 'army:0.08', desc: '掌征伐，征召 +8%' },
    wei_jiangjun: { key: 'wei_jiangjun', name: '卫将军', type: 'military', grade: 2, salary: 210, max: 1, effect: 'army:0.06,order:0.04', desc: '掌京师宿卫' },
    zhenjun: { key: 'zhenjun', name: '镇军将军', type: 'military', grade: 3, salary: 150, max: 4, effect: 'army:0.05', desc: '镇守一方，统兵作战' },
    xiaowei: { key: 'xiaowei', name: '校尉', type: 'military', grade: 5, salary: 72, max: 12, effect: 'army:0.02', desc: '领营兵，基层将领' },
    // 宫廷
    taishi: { key: 'taishi', name: '太师', type: 'court', grade: 1, salary: 300, max: 1, effect: 'prestige:0.10', desc: '帝师，辅导君德，朝廷威望 +10%' },
    taifu: { key: 'taifu', name: '太傅', type: 'court', grade: 1, salary: 280, max: 1, effect: 'prestige:0.08', desc: '辅弼天子，参预大政' },
    shaofu: { key: 'shaofu', name: '少傅', type: 'court', grade: 2, salary: 170, max: 1, effect: 'prestige:0.04', desc: '佐太傅教导皇子' },
    guanglu: { key: 'guanglu', name: '光禄勋', type: 'court', grade: 3, salary: 130, max: 1, effect: 'coup:0.08', desc: '掌宫廷宿卫，帝室安危系焉' },
    zongzheng: { key: 'zongzheng', name: '宗正', type: 'court', grade: 3, salary: 130, max: 1, effect: 'clan:0.08', desc: '掌皇族谱牒，宗室和睦 +8%' },
    taichang: { key: 'taichang', name: '太常', type: 'court', grade: 3, salary: 120, max: 1, effect: 'prestige:0.05', desc: '掌宗庙礼乐祭祀' },
    neishi: { key: 'neishi', name: '内侍监', type: 'court', grade: 4, salary: 100, max: 1, effect: 'coup:0.06,corrupt:0.10', desc: '宦官之首，近侍天子，易生专权' },
    // 监察
    yushi_zhongcheng: { key: 'yushi_zhongcheng', name: '御史中丞', type: 'censor', grade: 4, salary: 130, max: 1, effect: 'corrupt:-0.10', desc: '副御史大夫，纠劾百官' },
    shiyushi: { key: 'shiyushi', name: '侍御史', type: 'censor', grade: 6, salary: 48, max: 6, effect: 'corrupt:-0.04', desc: '侍从纠察，风闻奏事' },
    jiancha: { key: 'jiancha', name: '监察御史', type: 'censor', grade: 7, salary: 34, max: 12, effect: 'corrupt:-0.03', desc: '巡按地方，代天巡狩' },
  };
  D.OFFICE_KEYS = Object.keys(D.OFFICES);
  D.OFFICE_TYPE_NAME = { central: '中央', local: '地方', military: '军事', court: '宫廷', censor: '监察' };

  // 爵位（rank 越高越尊）
  D.RANKS = { 王: 9, 公: 8, 侯: 7, 伯: 6, 子: 5, 男: 4, 庶民: 0 };
  D.RANK_STIPEND = { 王: 400, 公: 260, 侯: 180, 伯: 110, 子: 70, 男: 40, 庶民: 0 };

  // ================= 圣旨 =================
  D.EDICTS = {
    appoint: { key: 'appoint', name: '任命诏', desc: '任命官员就任某职（需选择官职与人选）', days: 3, icon: '任' },
    enfeoff: { key: 'enfeoff', name: '册封诏', desc: '册封爵位：王、公、侯、伯、子、男', days: 5, icon: '封' },
    reward: { key: 'reward', name: '赏赐诏', desc: '赏赐臣工金银布帛，以固恩宠', days: 2, icon: '赏' },
    pardon: { key: 'pardon', name: '赦免诏', desc: '大赦天下或赦免特定罪臣，收揽民心', days: 2, icon: '赦' },
    campaign: { key: 'campaign', name: '讨伐诏', desc: '传檄天下，讨伐不臣，命诸军进剿', days: 4, icon: '讨' },
    conscript: { key: 'conscript', name: '征兵诏', desc: '诏令州郡征发乡勇，充实军伍', days: 6, icon: '征' },
    taxup: { key: 'taxup', name: '加税诏', desc: '加征赋税二成，国库充盈而民力耗损', days: 4, icon: '加' },
    taxcut: { key: 'taxcut', name: '减税诏', desc: '减免赋税二成，与民休息', days: 4, icon: '减' },
    enfeoffPrince: { key: 'enfeoffPrince', name: '分封诏', desc: '裂土分封，以藩屏王室（宗室、功臣、将领）', days: 6, icon: '藩' },
    cutFief: { key: 'cutFief', name: '削藩诏', desc: '收藩国封地、兵权归朝廷，藩王或奉诏或抗命', days: 5, icon: '削' },
    crown: { key: 'crown', name: '立储诏', desc: '册立皇太子，定国本，安天下之心', days: 3, icon: '储' },
    abdicate: { key: 'abdicate', name: '退位诏', desc: '禅位让国，昭告天地宗庙', days: 3, icon: '禅' },
  };
  D.EDICT_KEYS = Object.keys(D.EDICTS);

  // ================= 出身（开局） =================
  D.ORIGINS = {
    scholar: {
      id: 'scholar', name: '寒门书生', tag: '文', desc: '十年寒窗，腹有诗书。盘缠无多，却怀经世济民之志。',
      attrs: { wu: 38, zhi: 78, zheng: 66, mei: 60, ti: 52, tong: 40 }, skills: { wen: 72, wu: 22, tong: 24, zheng: 56, shang: 30, wai: 42 },
      money: 180, troops: { militia: 2 }, site: 'luoyang', renown: 6, age: 20, items: { weapon: '铁剑', armor: '青衫', horse: null },
    },
    soldier: {
      id: 'soldier', name: '边军什长', tag: '武', desc: '戍边数载，刀山箭雨里滚过。帐下十余名弟兄愿随你闯荡。',
      attrs: { wu: 76, zhi: 52, zheng: 40, mei: 54, ti: 74, tong: 62 }, skills: { wen: 28, wu: 70, tong: 56, zheng: 26, shang: 22, wai: 34 },
      money: 120, troops: { militia: 6, spear: 2, archer: 2 }, site: 'ji', renown: 14, age: 24, items: { weapon: '环首刀', armor: '皮甲', horse: null },
    },
    noble: {
      id: 'noble', name: '没落世家', tag: '门', desc: '祖上曾列朝班，如今门庭冷落。族中尚有人脉，亦有世家子弟的傲骨。',
      attrs: { wu: 54, zhi: 66, zheng: 62, mei: 74, ti: 56, tong: 52 }, skills: { wen: 54, wu: 40, tong: 42, zheng: 48, shang: 38, wai: 60 },
      money: 420, troops: { militia: 4, sword: 2 }, site: 'changan', renown: 22, age: 22, items: { weapon: '家传长剑', armor: '旧锦袍', horse: '驽马' },
    },
    merchant: {
      id: 'merchant', name: '行商子弟', tag: '商', desc: '随父走南闯北，识得货物行情。囊中颇丰，人脉亦广。',
      attrs: { wu: 46, zhi: 64, zheng: 54, mei: 66, ti: 58, tong: 44 }, skills: { wen: 40, wu: 34, tong: 30, zheng: 40, shang: 72, wai: 56 },
      money: 760, troops: { militia: 4 }, site: 'wujun', renown: 12, age: 23, items: { weapon: '短刀', armor: '布袍', horse: '走骡' },
    },
  };

  // ================= 角色开局（帝王将相） =================
  // kind: emperor 皇帝 / prince 藩王 / office 朝堂重臣 / general 沙场名将 / ruler 外邦君主
  // key : 查找目标人物的标识（office/general 用官职 key；prince/ruler 用势力 key）
  // money/food/cap/troops 为开局初始资源；mergeParty=true 时把原人物亲卫并入部曲
  D.ROLE_STARTS = [
    { id: 'emperor', group: '帝王', kind: 'emperor', key: 'emperor', tag: '帝', name: '大晏天子', who: '晏弘',
      desc: '开局即为大晏皇帝，御极承平。圣旨奏折、任免百官、分封削藩、外交征伐皆决于你；然藩镇坐大、北狄叩边，四海暗流涌动。',
      site: 'luoyang', money: 4000, food: 3600, cap: 260, treasury: 3000, troops: { guard: 40, heavycav: 20, cavalry: 40, sword: 40, archer: 30 } },
    { id: 'prince_yan', group: '藩王', kind: 'prince', key: 'yan', tag: '藩', name: '燕王', who: '慕容烈',
      desc: '北疆强藩，铁骑精锐，边军只知燕王不知天子。你拥一国之兵、一藩之土，可拱卫王室，亦可问鼎中原。',
      site: 'ji', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_jin', group: '藩王', kind: 'prince', key: 'jin', tag: '藩', name: '晋王', who: '石崇安',
      desc: '表里山河，盐铁丰饶。晋王雄踞太原，虎视中原，府库充盈而野心勃勃。',
      site: 'jinyang', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_zhao', group: '藩王', kind: 'prince', key: 'zhao', tag: '藩', name: '赵王', who: '高承业',
      desc: '河北雄藩，户口殷实，甲兵足备，素为朝廷所忌。赵王年少气盛，锋芒毕露。',
      site: 'yecheng', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_liang', group: '藩王', kind: 'prince', key: 'liang', tag: '藩', name: '凉王', who: '马怀远',
      desc: '河西走廊，西凉铁骑冠绝天下，扼丝路之咽喉。凉王豪爽善战，威震西域。',
      site: 'wuwei', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_shu', group: '藩王', kind: 'prince', key: 'shu', tag: '藩', name: '蜀王', who: '孟昭',
      desc: '天府之国，蜀锦连弩，剑门雄关一夫当关。蜀王谨慎多谋，保境安民。',
      site: 'chengdu', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_chu', group: '藩王', kind: 'prince', key: 'chu', tag: '藩', name: '楚王', who: '桓景',
      desc: '荆襄重镇，带甲十万，控扼长江中游。楚王圆滑而有野心，善观天下风向。',
      site: 'xiangyang', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_wu', group: '藩王', kind: 'prince', key: 'wu', tag: '藩', name: '吴王', who: '钱守义',
      desc: '江南富庶，舟楫之利，财赋甲于天下。吴王富甲诸藩，府库钱粮堆积如山。',
      site: 'jianye', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },
    { id: 'prince_yue', group: '藩王', kind: 'prince', key: 'yue', tag: '藩', name: '越王', who: '赵行舟',
      desc: '岭南僻远，海舶珍货所聚，藤甲蛮兵悍勇。越王据南海之利，坐观中原风云。',
      site: 'panyu', money: 2200, food: 3000, cap: 300, treasury: 1600, mergeParty: true, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 } },

    { id: 'office_chancellor', group: '朝堂重臣', kind: 'office', key: 'chancellor', tag: '相', name: '丞相', who: '王衍',
      desc: '总百官，佐天子理万机，一人之下万人之上。朝堂党争、外戚宦官环伺，权柄与杀机并存。',
      site: 'luoyang', money: 1800, food: 800, cap: 160, troops: { guard: 8, sword: 12, spear: 8, archer: 12, militia: 10 } },
    { id: 'office_taiwei', group: '朝堂重臣', kind: 'office', key: 'taiwei', tag: '尉', name: '太尉', who: '李崇岳',
      desc: '掌天下兵马，位列三公。出身军功世家，威望素著，武人归心。',
      site: 'luoyang', money: 1800, food: 800, cap: 160, troops: { guard: 8, sword: 12, spear: 8, archer: 12, militia: 10 } },
    { id: 'office_yushi', group: '朝堂重臣', kind: 'office', key: 'yushi_dafu', tag: '宪', name: '御史大夫', who: '张廷珪',
      desc: '掌监察百官，风闻奏事，刚直清廉。朝野敬畏，亦为权贵所忌。',
      site: 'luoyang', money: 1800, food: 800, cap: 160, troops: { guard: 8, sword: 12, spear: 8, archer: 12, militia: 10 } },
    { id: 'office_shangshu', group: '朝堂重臣', kind: 'office', key: 'shangshuling', tag: '令', name: '尚书令', who: '郑清源',
      desc: '典领尚书台，政务枢机尽出于此。世家出身，圆滑干练，门生故吏遍布朝野。',
      site: 'luoyang', money: 1800, food: 800, cap: 160, troops: { guard: 8, sword: 12, spear: 8, archer: 12, militia: 10 } },

    { id: 'gen_dajiangjun', group: '沙场名将', kind: 'general', key: 'dajiangjun', tag: '将', name: '大将军', who: '卫骁',
      desc: '统领天下兵马，帐下皆是百战之卒，忠勇无双。出征则号令诸军，回朝则位列公卿。',
      site: 'luoyang', money: 2000, food: 2000, cap: 260, troops: { guard: 15, heavycav: 15, cavalry: 30, sword: 20, archer: 20 } },
    { id: 'gen_piaoqi', group: '沙场名将', kind: 'general', key: 'piaoqi', tag: '骑', name: '骠骑将军', who: '霍彦',
      desc: '位同三公，骑兵冠绝天下。曾率羽林骑深入漠北，令北狄闻风丧胆。',
      site: 'changan', money: 2000, food: 2000, cap: 260, troops: { guard: 15, heavycav: 15, cavalry: 30, sword: 20, archer: 20 } },
    { id: 'gen_cheqi', group: '沙场名将', kind: 'general', key: 'cheqi', tag: '军', name: '车骑将军', who: '石韬',
      desc: '掌征伐，镇东方，军中宿将。出身世家而久历戎行，深谙用兵之道。',
      site: 'xuchang', money: 2000, food: 2000, cap: 260, troops: { guard: 15, heavycav: 15, cavalry: 30, sword: 20, archer: 20 } },
    { id: 'gen_zhenjun', group: '沙场名将', kind: 'general', key: 'zhenjun', tag: '镇', name: '镇军将军', who: '冯毅',
      desc: '镇守潼关，一夫当关万夫莫开。治军严整，刚直勇猛，为京畿屏障。',
      site: 'tongguan', money: 2000, food: 2000, cap: 260, troops: { guard: 15, heavycav: 15, cavalry: 30, sword: 20, archer: 20 } },

    { id: 'ruler_beidi', group: '外邦君主', kind: 'ruler', key: 'beidi', tag: '狄', name: '北狄单于', who: '挛鞮莫贺',
      desc: '漠北单于，控弦十万，逐水草而居。与中原时战时和，亦可挥师南下，逐鹿天下。',
      site: 'longcheng', money: 1600, food: 1500, cap: 260, treasury: 1200, troops: { militia: 20, archer: 30, cavalry: 40, heavycav: 20 } },
    { id: 'ruler_nanman', group: '外邦君主', kind: 'ruler', key: 'nanman', tag: '蛮', name: '南诏王', who: '蒙归义',
      desc: '南中诸部之王，据洱海之险，相时而动；于中原、吐蕃之间纵横捭阖。',
      site: 'yangxie', money: 1600, food: 1500, cap: 260, treasury: 1200, troops: { militia: 20, archer: 30, cavalry: 40, heavycav: 20 } },
  ];
  D.ROLE_GROUPS = ['帝王', '藩王', '朝堂重臣', '沙场名将', '外邦君主'];

  // ================= 性格/倾向 =================
  D.FACTION_STYLES = ['清流', '世家', '外戚', '军功', '宦官', '宗室', '藩镇'];
  D.TRAITS = ['刚直', '贪婪', '勇猛', '谨慎', '野心', '忠诚', '权谋', '清廉', '豪爽', '文雅', '仁厚', '刻薄', '擅权', '圆滑', '多疑', '果决'];
})(typeof window !== 'undefined' ? window : globalThis);
