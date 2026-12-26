/* ============ 帝业：天下 · 世界生成 ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U, clamp = U.clamp;

  const WHITE = ['grain', 'cloth', 'wine'];
  function targetStock(site, good) {
    const base = Math.max(6, site.pop * 0.24);
    let t = base * (['capital', 'zhou', 'jun'].includes(site.type) ? 1 : site.type === 'cun' ? 0.35 : 0.55);
    if (site.spec === good) t *= 1.9;
    if (WHITE.includes(good)) t *= 1.35;
    if (good === 'horse') t *= 0.5;
    if (good === 'book' || good === 'porcelain' || good === 'spice') t *= 0.6;
    return Math.max(4, Math.round(t));
  }
  DT.targetStock = targetStock;

  const GARRISON = {
    capital: { militia: 180, spear: 70, sword: 70, archer: 70, crossbow: 40, heavycav: 24 },
    zhou: { militia: 110, spear: 42, sword: 38, archer: 36, crossbow: 14, cavalry: 14 },
    jun: { militia: 70, spear: 28, sword: 24, archer: 22, crossbow: 8, cavalry: 8 },
    xian: { militia: 30, spear: 10, sword: 8, archer: 8 },
    guan: { militia: 70, spear: 38, sword: 20, archer: 46, crossbow: 18 },
    gang: { militia: 26, sword: 12, archer: 18 },
    du: { militia: 20, archer: 12 },
    cun: { militia: 8 },
    wai: { militia: 60, cavalry: 38, archer: 26, spear: 20 },
    zhai: { militia: 46, archer: 22 },
  };

  // ---------- 人物生成 ----------
  function rollAttrs(rng, lvl, bias) {
    const w = bias || {};
    const k = (key) => Math.round(clamp((w[key] != null ? w[key] : 1) * (26 + lvl * 58) + (rng() * 2 - 1) * 11, 10, 98));
    return { wu: k('wu'), zhi: k('zhi'), zheng: k('zheng'), mei: k('mei'), ti: k('ti'), tong: k('tong') };
  }
  function rollSkills(rng, lvl, bias) {
    const w = bias || {};
    const k = (key) => Math.round(clamp((w[key] != null ? w[key] : 0.7) * (12 + lvl * 74) + (rng() * 2 - 1) * 10, 4, 98));
    return { wen: k('wen'), wu: k('wu'), tong: k('tong'), zheng: k('zheng'), shang: k('shang'), wai: k('wai') };
  }
  function pickTraits(rng, p) {
    const t = [];
    if (p.greed > 62) t.push('贪婪'); if (p.greed < 28) t.push('清廉');
    if (p.courage > 72) t.push('勇猛'); if (p.courage < 32) t.push('谨慎');
    if (p.amb > 70) t.push('野心'); if (p.loy > 78) t.push('忠诚');
    if (p.cunning > 70) t.push('权谋'); if (p.cunning < 30) t.push('刚直');
    if (!t.length) t.push(rng.pick(['文雅', '豪爽', '圆滑', '果决', '多疑', '仁厚']));
    return t.slice(0, 3);
  }

  function addPerson(S, rng, o) {
    o = o || {};
    if (!rng || typeof rng !== 'function' || !rng.int) rng = DT.rng(((Math.random() * 0x7fffffff) | 0) || 1);
    const id = o.id || ('c' + (S.seq++));
    const gender = o.gender || 'male';
    const full = o.name || DT.genName(rng, gender);
    const surname = o.surname || full.slice(0, 1);
    const given = o.given || full.slice(surname.length);
    const age = o.age != null ? o.age : rng.int(20, 48);
    const lvl = o.lvl != null ? o.lvl : 0.5;
    const style = o.style || rng.pick(D.FACTION_STYLES);
    const pers = Object.assign({ amb: rng.int(18, 62), loy: rng.int(38, 86), greed: rng.int(10, 55), courage: rng.int(30, 84), cunning: rng.int(20, 68) }, o.pers || {});
    const attrs = o.attrs || rollAttrs(rng, lvl, o.bias);
    const skills = o.skills || rollSkills(rng, lvl, o.bias);
    const c = {
      id, name: surname + given, surname, given, courtesy: o.courtesy || DT.genCourtesy(rng),
      gender, age, birth: S.dayAbs - age * 360, alive: true, deathDay: null,
      familyId: o.familyId || null, fatherId: null, motherId: null,
      wives: [], concubines: [], husbandId: null, isConcubine: false, children: [],
      attrs, skills, pers, traits: o.traits || pickTraits(rng, pers), style,
      role: o.role || 'commoner', faction: o.faction || null, title: o.title || '', rank: o.rank || 0, post: '',
      wealth: o.wealth != null ? o.wealth : rng.int(40, 360),
      corruption: o.corruption != null ? o.corruption : clamp(Math.round(pers.greed * 0.32 + rng.int(-6, 12)), 0, 80),
      merit: 0, prestige: o.prestige != null ? o.prestige : Math.round(lvl * 55 + (o.rank || 0) * 5),
      renown: o.renown != null ? o.renown : Math.round(lvl * 45),
      rel: o.rel != null ? o.rel : 0, seat: o.seat || null,
      exam: { rank: '', year: 0, score: 0 }, history: [], portraitSeed: rng.int(1, 99999),
      alive: true,
    };
    if (o.familyId && S.families[o.familyId]) S.families[o.familyId].members.push(id);
    S.chars[id] = c;
    return c;
  }

  function addFamily(S, id, name, surname, seat, faction, prestige) {
    S.families[id] = { id, name, surname, seat, faction, prestige: prestige || 60, headId: null, members: [], allies: [] };
    return S.families[id];
  }

  function appoint(S, office, charId, siteId, faction) {
    const c = S.chars[charId];
    if (!c) return null;
    const off = D.OFFICES[office];
    const ap = { id: 'ap' + (S.aseq++), office, charId, siteId: siteId || null, faction: faction || c.faction || 'dayan', since: S.dayAbs, merit: 0, review: 0, warn: 0 };
    S.appointments.push(ap);
    c.post = off ? off.name : office;
    if (siteId) c.seat = siteId;
    if (off && (c.role === 'commoner' || c.role === 'scholar')) c.role = 'official';
    return ap;
  }

  // 移除某人在某官位上的所有任职
  function dismiss(S, charId, officeOnly) {
    S.appointments = S.appointments.filter(a => !(a.charId === charId && (!officeOnly || a.office === officeOnly)));
    const c = S.chars[charId];
    if (c) c.post = '';
  }
  DT.dismiss = dismiss;

  function spawnOfficial(S, rng, office, siteId, faction, o) {
    o = o || {};
    const c = addPerson(S, rng, Object.assign({ role: 'official', faction, lvl: 0.56 + rng() * 0.24, age: rng.int(32, 58), seat: siteId, style: rng.pick(['世家', '清流', '世家', '外戚', '军功', '清流']) }, o));
    appoint(S, office, c.id, siteId, faction);
    return c;
  }

  // ---------- 主入口 ----------
  function create(seed, originId, playerName, roleStart) {
    seed = seed || (Date.now() % 1000000);
    const rng = DT.rng(seed);
    const origin = D.ORIGINS[originId] || D.ORIGINS.scholar;
    const rawName = String(playerName || '').trim().slice(0, 8);
    const dayAbs = DT.YEAR0;
    const S = (DT.S = {
      v: 1, seed, dayAbs, hour: 8, dayF: dayAbs, paused: false, speed: 1, startDay: dayAbs,
      pid: 'player', seq: 1, aseq: 1, edictSeq: 1, questSeq: 1, seqParty: 1,
      chars: {}, families: {}, factions: {}, sites: {}, appointments: [], parties: [], edicts: [],
      diplo: {}, sieges: {}, wars: {}, campaigns: {}, quests: { offers: [], active: [], done: [] },
      exam: { year: 0, stage: null, candidates: [], result: null, signup: false },
      chronicle: [], inbox: [], flags: {}, cd: {}, caravans: [],
      stats: { battles: 0, wins: 0, kills: 0 }, ui: {},
    });

    // 据点
    D.SITE_ORDER.forEach(id => {
      const s0 = D.SITES[id];
      const site = Object.assign({}, s0, {
        wealth: s0.wealth0, pop: s0.pop, security: clamp(56 + rng.int(-6, 8) - (s0.type === 'zhai' ? 20 : 0), 20, 90),
        lordId: null, buildings: { market: 1, barracks: s0.type === 'cun' ? 0 : 1, school: ['capital', 'zhou'].includes(s0.type) ? 1 : 0, wall: ['capital', 'zhou', 'jun', 'guan'].includes(s0.type) ? 1 : 0 },
        garrison: Object.assign({}, GARRISON[s0.type] || { militia: 10 }),
        market: {}, siege: null, taxBoost: 0, founded: dayAbs,
      });
      D.GOOD_KEYS.forEach(g2 => {
        const t = targetStock(site, g2);
        site.market[g2] = { stock: Math.round(t * (0.72 + rng() * 0.5)), target: t };
      });
      S.sites[id] = site;
    });

    // 势力
    Object.keys(D.FACS).forEach(k => {
      const f0 = D.FACS[k];
      S.factions[k] = Object.assign({}, f0, {
        rulerId: null, heirId: null, regentId: null,
        treasury: k === 'dayan' ? 48000 : f0.type === 'vassal' ? rng.int(5000, 13000) : f0.type === 'foreign' ? rng.int(1500, 4200) : 0,
        taxRate: 1, stability: k === 'dayan' ? 64 : 70, prestige: k === 'dayan' ? 76 : rng.int(42, 62),
        loyalty: f0.type === 'vassal' ? rng.int(46, 72) : 0, tribute: 0,
        ambition: f0.type === 'vassal' ? rng.int(40, 78) : rng.int(20, 55),
        offices: {}, founded: dayAbs, vassalOf: f0.type === 'vassal' ? 'dayan' : null,
      });
    });

    // 外交初始
    const fas = Object.keys(S.factions).filter(k => k !== 'zei');
    for (let i = 0; i < fas.length; i++) for (let j = i + 1; j < fas.length; j++) {
      const a = fas[i], b = fas[j], ta = S.factions[a].type, tb = S.factions[b].type;
      let rel = 50, status = 'peace';
      if (ta === 'vassal' && a === b) status = 'peace';
      const isV = (x) => S.factions[x].type === 'vassal';
      if (a === 'dayan' && isV(b)) { status = 'vassal'; rel = S.factions[b].loyalty + rng.int(-6, 8); }
      else if (b === 'dayan' && isV(a)) { status = 'vassal'; rel = S.factions[a].loyalty + rng.int(-6, 8); }
      else if ((a === 'dayan' && b === 'beidi') || (b === 'dayan' && a === 'beidi')) { status = 'truce'; rel = 18; }
      else if ((a === 'dayan' && (b === 'dongyi' || b === 'nanman' || b === 'xiyu')) || (b === 'dayan' && (a === 'dongyi' || a === 'nanman' || a === 'xiyu'))) { status = 'tribute'; rel = 42; }
      else if (isV(a) && isV(b)) rel = rng.int(44, 62);
      else if ((isV(a) && tb === 'foreign') || (isV(b) && ta === 'foreign')) rel = rng.int(28, 52);
      else rel = rng.int(38, 58);
      S.diplo[a + '|' + b] = { status, since: dayAbs, rel, hostage: [], marriage: 0, trade: rel > 55, warScore: 0, lastWar: 0 };
    }

    // ===== 家族 =====
    addFamily(S, 'fam_yan', '大晏皇室·晏氏', '晏', 'luoyang', 'dayan', 100);
    // 外戚与大族
    const CLANS = [
      ['cui', '清河崔氏', '崔', 'qingzhou', 'dayan', 90, '外戚'],
      ['li', '陇西李氏', '李', 'liangzhou', 'dayan', 86, '军功'],
      ['wang', '颍川王氏', '王', 'yuzhou', 'dayan', 90, '世家'],
      ['zheng', '荥阳郑氏', '郑', 'sili', 'dayan', 82, '世家'],
      ['pei', '河东裴氏', '裴', 'sili', 'dayan', 78, '世家'],
      ['du', '京兆杜氏', '杜', 'sili', 'dayan', 74, '清流'],
      ['kong', '曲阜孔氏', '孔', 'yanzhou', 'dayan', 88, '清流'],
      ['xiao', '兰陵萧氏', '萧', 'xuzhou', 'dayan', 76, '世家'],
      ['lu', '范阳卢氏', '卢', 'youzhou', 'yan', 80, '世家'],
      ['lu2', '吴郡陆氏', '陆', 'yangzhou', 'wu', 84, '世家'],
      ['gu', '吴郡顾氏', '顾', 'yangzhou', 'wu', 80, '世家'],
      ['xue', '河东薛氏', '薛', 'qingzhou', 'dayan', 72, '世家'],
    ];
    CLANS.forEach(c => addFamily(S, 'fam_' + c[0], c[1], c[2], c[3], c[4], c[5]));
    const clanHead = {};
    const clanKids = [];
    CLANS.forEach(([key, name, sur, seat, fac, pres, style]) => {
      const famId = 'fam_' + key;
      const head = addPerson(S, rng, { name: sur + rng.pick(['承宗', '元卿', '景明', '世衡', '彦博', '守正', '致中', '伯庸', '仲文', '德昭']), familyId: famId, gender: 'male', age: rng.int(46, 60), lvl: 0.78 + rng() * 0.12, style: style === '外戚' ? '世家' : style, faction: fac, role: 'official', seat, lane: 1 });
      head.traits = style === '清流' ? ['刚直', '清廉', '文雅'] : style === '军功' ? ['勇猛', '果决'] : ['世家', '圆滑'];
      S.families[famId].headId = head.id; S.families[famId].surname = sur;
      clanHead[key] = head;
      // 适龄子女（均在 18 岁以上，用于联姻）
      const son = addPerson(S, rng, { name: sur + rng.pick(['景臣', '元朗', '子通', '仲容', '怀玉', '明允', '叔度', '彦章']), familyId: famId, gender: 'male', age: rng.int(19, 27), lvl: 0.46 + rng() * 0.18, style: '世家', faction: fac, role: 'scholar', seat, rel: rng.int(4, 16) });
      son.fatherId = head.id;
      const dau = addPerson(S, rng, { name: sur + rng.pick(['令仪', '清漪', '昭华', '静姝', '婉容', '知微', '书瑶', '采薇', '素雪', '晚晴', '疏影', '云舒', '青鸾', '明玥']), familyId: famId, gender: 'female', age: rng.int(18, 24), lvl: 0.5 + rng() * 0.16, style: '世家', faction: fac, role: 'gentry', seat, rel: rng.int(2, 14) });
      dau.fatherId = head.id;
      dau.traits = ['文雅', rng.chance(0.5) ? '仁厚' : '谨慎'];
      clanKids.push({ son, dau, famId, key });
    });

    // ===== 大晏皇室 =====
    const emperor = addPerson(S, rng, { id: 'c_emperor', name: '晏弘', courtesy: '承天', familyId: 'fam_yan', gender: 'male', age: 46, lvl: 0.82, style: '宗室', faction: 'dayan', role: 'emperor', title: '皇帝', rank: 9, seat: 'luoyang', pers: { amb: 55, loy: 100, greed: 38, courage: 48, cunning: 58 }, attrs: { wu: 56, zhi: 80, zheng: 78, mei: 68, ti: 58, tong: 66 }, traits: ['多疑', '果决'] });
    S.factions.dayan.rulerId = emperor.id;
    S.families.fam_yan.headId = emperor.id;
    // 皇后（崔氏外戚）
    const empress = addPerson(S, rng, { name: '崔令仪', familyId: 'fam_cui', gender: 'female', age: 42, lvl: 0.72, style: '世家', faction: 'dayan', role: 'empress', title: '皇后', seat: 'luoyang', pers: { amb: 66, loy: 60, greed: 42, courage: 44, cunning: 74 }, traits: ['权谋', '果决'] });
    empress.husbandId = emperor.id; emperor.wives.push(empress.id);
    S.families.fam_cui.headId = clanHead.cui.id;
    // 妃嫔
    const conc1 = addPerson(S, rng, { name: '沈凝华', familyId: null, gender: 'female', age: 35, lvl: 0.66, faction: 'dayan', role: 'consort', title: '德妃', seat: 'luoyang', pers: { amb: 55, loy: 70, greed: 30, courage: 40, cunning: 50 } });
    const conc2 = addPerson(S, rng, { name: '赵绿萼', familyId: null, gender: 'female', age: 27, lvl: 0.6, faction: 'dayan', role: 'consort', title: '婕妤', seat: 'luoyang', pers: { amb: 46, loy: 65, greed: 34, courage: 38, cunning: 46 } });
    conc1.husbandId = emperor.id; conc1.isConcubine = true; conc2.husbandId = emperor.id; conc2.isConcubine = true;
    emperor.concubines.push(conc1.id, conc2.id);
    // 皇子公主（均成年或少年）
    const princes = [];
    const mkChild = (name, gender, age, mo, role, title) => {
      const c = addPerson(S, rng, { name, familyId: 'fam_yan', gender, age, lvl: 0.62 + rng() * 0.2, style: '宗室', faction: 'dayan', role, title, seat: 'luoyang', pers: { amb: rng.int(40, 82), loy: 60, greed: rng.int(20, 55), courage: rng.int(35, 72), cunning: rng.int(30, 72) } });
      c.fatherId = emperor.id; c.motherId = mo.id; mo.children.push(c.id); emperor.children.push(c.id);
      return c;
    };
    const crown = mkChild('晏瑄', 'male', 21, empress, 'prince', '太子');
    S.factions.dayan.heirId = crown.id;
    const p2 = mkChild('晏珩', 'male', 19, conc1, 'prince', '二皇子');
    const p3 = mkChild('晏璁', 'male', 15, conc2, 'prince', '三皇子');
    const p4 = mkChild('晏琮', 'male', 12, conc1, 'prince', '四皇子');
    const princess = mkChild('晏清漪', 'female', 18, empress, 'princess', '清漪公主');
    princes.push(crown, p2, p3);

    // ===== 中央官员 =====
    const CEN = [
      ['chancellor', '王衍', 'wang', 56, .92, { amb: 78, greed: 72, loy: 52, cunning: 82 }, '世家', ['权谋', '野心', '贪婪']],
      ['taiwei', '李崇岳', 'li', 52, .86, { amb: 52, greed: 40, loy: 66, courage: 78 }, '军功', ['勇猛', '果决']],
      ['yushi_dafu', '张廷珪', null, 58, .82, { amb: 30, greed: 14, loy: 84, courage: 64 }, '清流', ['刚直', '清廉']],
      ['shangshuling', '郑清源', 'zheng', 50, .84, { amb: 50, greed: 44, loy: 60 }, '世家', ['圆滑', '果决']],
      ['libu', '卢承志', 'lu', 48, .80, { amb: 48, greed: 46, loy: 62 }, '世家', ['圆滑', '谨慎']],
      ['hubu', '崔元礼', 'cui', 51, .82, { amb: 62, greed: 66, loy: 56 }, '外戚', ['权谋', '贪婪']],
      ['lishang', '孔景行', 'kong', 53, .80, { amb: 34, greed: 16, loy: 82 }, '清流', ['文雅', '刚直']],
      ['bingbu', '韩烈', null, 47, .80, { amb: 44, greed: 32, loy: 72, courage: 80 }, '军功', ['勇猛', '忠诚']],
      ['xingbu', '杜衡', 'du', 46, .78, { amb: 36, greed: 20, loy: 76 }, '清流', ['刚直', '谨慎']],
      ['gongbu', '苏墨', null, 44, .76, { amb: 40, greed: 26, loy: 70 }, '清流', ['果决', '仁厚']],
      ['dajiangjun', '卫骁', null, 54, .88, { amb: 26, greed: 14, loy: 88, courage: 88 }, '军功', ['忠诚', '勇猛']],
      ['piaoqi', '霍彦', 'li', 45, .82, { amb: 46, greed: 30, loy: 72, courage: 82 }, '军功', ['勇猛', '果决']],
      ['cheqi', '石韬', null, 49, .78, { amb: 54, greed: 42, loy: 58, courage: 70 }, '世家', ['圆滑']],
      ['wei_jiangjun', '阴世昌', 'cui', 42, .74, { amb: 58, greed: 50, loy: 50, courage: 56 }, '外戚', ['权谋', '圆滑']],
      ['zhenjun', '冯毅', null, 50, .78, { amb: 36, greed: 26, loy: 78, courage: 76 }, '军功', ['刚直', '勇猛']],
      ['taifu', '孔渊', 'kong', 62, .84, { amb: 24, greed: 12, loy: 86 }, '清流', ['文雅', '仁厚']],
      ['shaofu', '司马贞', null, 49, .76, { amb: 34, greed: 24, loy: 74 }, '清流', ['文雅', '谨慎']],
      ['guanglu', '曹安', null, 46, .70, { amb: 40, greed: 44, loy: 68 }, '外戚', ['谨慎']],
      ['zongzheng', '晏承宗', 'yan', 58, .72, { amb: 38, greed: 36, loy: 70 }, '宗室', ['谨慎', '仁厚']],
      ['taichang', '叔孙通古', null, 55, .72, { amb: 30, greed: 24, loy: 76 }, '清流', ['文雅']],
      ['neishi', '高让', null, 44, .68, { amb: 72, greed: 80, loy: 46, cunning: 90 }, '宦官', ['权谋', '贪婪', '野心']],
      ['yushi_zhongcheng', '刘毅', null, 43, .78, { amb: 32, greed: 14, loy: 80, courage: 66 }, '清流', ['刚直', '清廉']],
    ];
    CEN.forEach(([off, name, famKey, age, lvl, pers, style, traits]) => {
      const famId = famKey ? 'fam_' + famKey : null;
      let c = null;
      if (famKey) c = S.families[famId].members.map(id => S.chars[id]).find(x => x.familyId === famId && x.age === age) || null;
      if (!c) c = addPerson(S, rng, { name, familyId: famId, gender: 'male', age, lvl, style, faction: 'dayan', role: 'official', pers, traits, seat: 'luoyang' });
      else { c.lvl = lvl; c.pers = pers; c.style = style; c.traits = traits; c.role = 'official'; c.name = name; c.surname = name[0]; c.given = name.slice(1); }
      appoint(S, off, c.id, off === 'zhenjun' ? 'tongguan' : null, 'dayan');
    });
    // 低级御史
    for (let i = 0; i < 3; i++) spawnOfficial(S, rng, 'shiyushi', null, 'dayan', { style: '清流', lvl: 0.62 + rng() * 0.12 });
    for (let i = 0; i < 4; i++) spawnOfficial(S, rng, 'jiancha', null, 'dayan', { style: '清流', lvl: 0.6 + rng() * 0.12 });

    // ===== 地方官（大晏直辖） =====
    Object.values(S.sites).forEach(site => {
      if (site.owner !== 'dayan') return;
      if (site.type === 'zhou') spawnOfficial(S, rng, 'zhoumu', site.id, 'dayan');
      else if (site.type === 'jun') spawnOfficial(S, rng, 'taishou', site.id, 'dayan');
      else if (site.type === 'xian') spawnOfficial(S, rng, 'xianling', site.id, 'dayan');
      else if (site.type === 'capital') {
        const c = spawnOfficial(S, rng, 'taishou', site.id, 'dayan');
        c.name = '京兆尹'; // 京师长官
      }
      const town = ['capital', 'zhou', 'jun', 'xian', 'gang', 'du'].includes(site.type);
      if (town) site.lordId = (S.appointments.find(a => a.siteId === site.id) || {}).charId || null;
    });

    // ===== 藩王与藩国 =====
    const PRINCES = [
      ['yan', '慕容烈', 48, .86, { amb: 78, loy: 40, greed: 44, courage: 84, cunning: 62 }, ['野心', '勇猛', '果决'], 'ji'],
      ['jin', '石崇安', 55, .80, { amb: 66, loy: 50, greed: 68, courage: 58, cunning: 66 }, ['贪婪', '权谋'], 'jinyang'],
      ['zhao', '高承业', 44, .84, { amb: 82, loy: 36, greed: 50, courage: 78, cunning: 68 }, ['野心', '权谋', '果决'], 'yecheng'],
      ['liang', '马怀远', 52, .84, { amb: 62, loy: 54, greed: 36, courage: 86, cunning: 50 }, ['勇猛', '豪爽'], 'wuwei'],
      ['shu', '孟昭', 50, .80, { amb: 58, loy: 58, greed: 46, courage: 62, cunning: 60 }, ['谨慎', '权谋'], 'chengdu'],
      ['chu', '桓景', 46, .82, { amb: 70, loy: 46, greed: 54, courage: 70, cunning: 64 }, ['野心', '圆滑'], 'xiangyang'],
      ['wu', '钱守义', 42, .78, { amb: 56, loy: 60, greed: 58, courage: 48, cunning: 70 }, ['圆滑', '权谋'], 'jianye'],
      ['yue', '赵行舟', 49, .78, { amb: 60, loy: 52, greed: 52, courage: 68, cunning: 56 }, ['谨慎', '豪爽'], 'panyu'],
    ];
    const princeMap = {};
    PRINCES.forEach(([key, name, age, lvl, pers, traits, seat]) => {
      const f = S.factions[key];
      const famId = key === 'yan' ? 'fam_yn' : 'fam_' + key; // 避免与皇室 fam_yan 冲突
      addFamily(S, famId, name[0] + '氏·' + f.name + '王族', name[0], seat, key, 82);
      const king = addPerson(S, rng, { name, familyId: famId, gender: 'male', age, lvl, style: '藩镇', faction: key, role: 'prince', title: f.name.replace('国', '') + '王', rank: 8, seat, pers, traits, wealth: rng.int(3000, 8000), prestige: 70, renown: 60 });
      S.families[famId].headId = king.id;
      f.rulerId = king.id; f.ambition = pers.amb; f.loyalty = pers.loy;
      // 王后、世子、郡主、王弟（将领）
      const wife = addPerson(S, rng, { name: DT.genName(rng, 'female'), gender: 'female', age: age - 4 + rng.int(-3, 3), lvl: 0.55, faction: key, role: 'consort', title: '王妃', seat, pers: { amb: 44, loy: 66, greed: 36, courage: 40, cunning: 56 } });
      wife.husbandId = king.id; king.wives.push(wife.id);
      const heir = addPerson(S, rng, { name: name[0] + rng.pick(['承嗣', '元让', '仲谋', '伯约', '景略', '子明']), familyId: famId, gender: 'male', age: rng.int(19, 27), lvl: 0.54 + rng() * 0.16, style: '宗室', faction: key, role: 'prince', title: '世子', seat, pers: { amb: rng.int(45, 82), loy: 60, greed: rng.int(25, 55), courage: rng.int(40, 78), cunning: rng.int(32, 70) } });
      heir.fatherId = king.id; heir.motherId = wife.id; wife.children.push(heir.id); king.children.push(heir.id); f.heirId = heir.id;
      const bro = addPerson(S, rng, { name: name[0] + rng.pick(['承烈', '元武', '仲威', '伯勇', '景山', '子龙']), familyId: famId, gender: 'male', age: rng.int(34, 46), lvl: 0.72 + rng() * 0.12, style: '军功', faction: key, role: 'general', title: '虎贲将军', seat, pers: { amb: rng.int(36, 66), loy: rng.int(58, 84), greed: rng.int(20, 46), courage: 80, cunning: rng.int(30, 60) }, traits: ['勇猛', '忠诚'] });
      f.offices = { prime: null, marshal: bro.id }; bro.post = '虎贲将军';
      const dau = addPerson(S, rng, { name: name[0] + rng.pick(['清漪', '明玥', '昭华', '书瑶', '若兰', '青鸾', '婉容', '素雪']), familyId: famId, gender: 'female', age: rng.int(18, 23), lvl: 0.5 + rng() * 0.14, style: '宗室', faction: key, role: 'princess', title: '郡主', seat, rel: 6 });
      dau.fatherId = king.id; dau.motherId = wife.id; king.children.push(dau.id); wife.children.push(dau.id);
      // 相国
      const prime = addPerson(S, rng, { name: DT.genName(rng, 'male'), gender: 'male', age: rng.int(42, 58), lvl: 0.72 + rng() * 0.12, style: '世家', faction: key, role: 'official', seat, pers: { amb: rng.int(30, 60), loy: rng.int(55, 85), greed: rng.int(25, 60), cunning: rng.int(40, 70) } });
      f.offices.prime = prime.id; prime.post = '相国';
      princeMap[key] = { king, wife, heir, bro, dau, prime, famId };
    });

    // ===== 外邦王庭 =====
    const FOREI = [
      ['beidi', '挛鞮莫贺', 50, '单于', '龙城', .82, ['勇猛', '野心']],
      ['xiyu', '麴嘉', 48, '高昌王', '高昌', .74, ['圆滑', '谨慎']],
      ['dongyi', '高安', 45, '东夷王', '王俭城', .74, ['勇猛', '多疑']],
      ['nanman', '蒙归义', 47, '南诏王', '阳苴咩城', .76, ['谨慎', '权谋']],
    ];
    FOREI.forEach(([key, name, age, title, seat, lvl, traits]) => {
      const f = S.factions[key];
      addFamily(S, 'fam_' + key, name[0] + '氏·' + f.name + '王族', name[0], seat, key, 76);
      const ruler = addPerson(S, rng, { name, familyId: 'fam_' + key, gender: 'male', age, lvl, style: '藩镇', faction: key, role: 'ruler', title, rank: 8, seat, pers: { amb: 60, loy: 80, greed: 40, courage: 82, cunning: 56 }, traits, wealth: 2200 });
      S.families['fam_' + key].headId = ruler.id; f.rulerId = ruler.id;
      const gen = addPerson(S, rng, { name: name[0] + rng.pick(['阿史那', '突利', '贺鲁', '骨拔', '木华', '乌桓']), gender: 'male', age: 38, lvl: 0.74, style: '军功', faction: key, role: 'general', title: '万骑长', seat, pers: { amb: 44, loy: 72, greed: 36, courage: 86 }, traits: ['勇猛'] });
      gen.post = '万骑长';
      // 适龄女儿（和亲对象）
      const dau = addPerson(S, rng, { name: name[0] + rng.pick(['月', '云', '霜', '雪', '雁']) + '华', gender: 'female', age: rng.int(18, 22), lvl: 0.46, style: '藩镇', faction: key, role: 'princess', title: '公主', seat });
      dau.fatherId = ruler.id; ruler.children.push(dau.id);
    });

    // ===== 在野贤才 =====
    ['诸葛溪', '庞士元', '徐元直', '黄承彦', '司马徽', '崔州平'].forEach((nm, i) => {
      const c = addPerson(S, rng, { name: nm, gender: 'male', age: 28 + i * 4, lvl: 0.8 + rng() * 0.1, style: rng.pick(['清流', '世家']), role: 'scholar', faction: null, rel: 0, traits: ['文雅', '谨慎'], seat: rng.pick(['longzhong', 'yingyin', 'linqu', 'tiaoxi']), prestige: 46, renown: 30 });
      if (!S.sites[c.seat]) c.seat = 'luoyang';
      c.hidden = true;
    });

    // ===== 初始军队（领主/藩军/贼/商队） =====
    function mkParty(o) { const p = Object.assign({ id: 'p' + (S.seqParty++), status: 'idle', kind: 'lord', leaderId: null, goal: null, respawn: 0, wins: 0 }, o); S.parties.push(p); return p; }
    function troops(scale, mix) { const t = {}; for (const k in mix) { const n = Math.round(scale * mix[k]); if (n > 0) t[k] = n; } return t; }
    // 大晏禁军
    const wei = S.appointments.find(a => a.office === 'dajiangjun').charId;
    mkParty({ faction: 'dayan', leaderId: wei, name: '大晏北军', home: 'luoyang', x: 742, y: 468, troops: { militia: 260, spear: 130, sword: 130, archer: 110, crossbow: 60, cavalry: 80, heavycav: 30, guard: 40 }, kind: 'royal' });
    mkParty({ faction: 'dayan', leaderId: S.appointments.find(a => a.office === 'piaoqi').charId, name: '大晏羽林骑', home: 'changan', x: 578, y: 448, troops: { cavalry: 180, heavycav: 80, archer: 60, militia: 60 }, kind: 'royal' });
    mkParty({ faction: 'dayan', leaderId: S.appointments.find(a => a.office === 'zhenjun').charId, name: '潼关守军', home: 'tongguan', x: 654, y: 452, troops: { militia: 120, spear: 60, archer: 60, crossbow: 30, sword: 40 }, kind: 'lord' });
    mkParty({ faction: 'dayan', leaderId: S.appointments.find(a => a.office === 'cheqi').charId, name: '大晏东军', home: 'xuchang', x: 832, y: 508, troops: { militia: 140, spear: 70, sword: 60, archer: 60, crossbow: 20, cavalry: 40 }, kind: 'lord' });
    // 藩军
    Object.keys(princeMap).forEach(key => {
      const pm = princeMap[key], f = S.factions[key], cap = S.sites[f.capital];
      const rich = key === 'wu' ? 1.25 : key === 'zhao' || key === 'yan' || key === 'chu' ? 1.1 : 1;
      mkParty({ faction: key, leaderId: pm.bro.id, name: f.name + '亲军', home: f.capital, x: cap.x + 6, y: cap.y + 6, troops: troops(rich * (f.id === 'wu' ? 0.9 : 1), { militia: 240, spear: 150, sword: 110, archer: 140, crossbow: 40, cavalry: 100, heavycav: 36, guard: 20 }), kind: 'royal' });
      mkParty({ faction: key, leaderId: pm.king.id, name: f.short + '王亲卫', home: f.capital, x: cap.x - 6, y: cap.y - 4, troops: { militia: 60, sword: 60, archer: 50, cavalry: 60, heavycav: 20, guard: 20 }, kind: 'royal' });
    });
    // 外邦军
    Object.keys(S.factions).filter(k => S.factions[k].type === 'foreign').forEach(key => {
      const f = S.factions[key], cap = S.sites[f.capital];
      mkParty({ faction: key, leaderId: f.rulerId, name: f.name + '王庭军', home: f.capital, x: cap.x, y: cap.y, troops: key === 'beidi' ? { militia: 120, spear: 80, archer: 200, cavalry: 360, heavycav: 80 } : { militia: 150, spear: 100, sword: 80, archer: 160, cavalry: 140 }, kind: 'royal' });
    });
    // 贼寨
    S.parties.push(
      { id: 'p' + (S.seqParty++), kind: 'bandit', faction: 'zei', name: '黑风寨流寇', leaderId: null, home: 'heifeng', x: 885, y: 438, troops: { militia: 70, archer: 24, sword: 8 }, status: 'idle', goal: null },
      { id: 'p' + (S.seqParty++), kind: 'bandit', faction: 'zei', name: '清风寨水匪', leaderId: null, home: 'qingfeng', x: 1122, y: 592, troops: { militia: 54, archer: 30, spear: 10 }, status: 'idle', goal: null },
      { id: 'p' + (S.seqParty++), kind: 'bandit', faction: 'zei', name: '狼牙寨马贼', leaderId: null, home: 'langyazhai', x: 520, y: 190, troops: { militia: 40, cavalry: 36, archer: 20 }, status: 'idle', goal: null },
      { id: 'p' + (S.seqParty++), kind: 'bandit', faction: 'zei', name: '流窜草寇', leaderId: null, home: 'heifeng', x: 900, y: 520, troops: { militia: 40, archer: 12 }, status: 'idle', goal: null },
    );
    // 商队
    [['dayan', 'luoyang'], ['wu', 'jianye'], ['shu', 'chengdu'], ['liang', 'wuwei']].forEach(([fac, home]) => {
      const h = S.sites[home];
      mkParty({ kind: 'caravan', faction: fac, leaderId: null, name: S.factions[fac].short + '商队', home, x: h.x + 4, y: h.y + 4, troops: { militia: 14, spear: 8, archer: 6 }, status: 'idle', goal: null });
    });

    // ===== 玩家 =====
    const pname = rawName || '无名氏';
    const psur = pname[0], pgiven = pname.slice(1) || '郎';
    addFamily(S, 'fam_player', pname + '家', psur, S.sites[origin.site].prov, null, 20);
    const P = addPerson(S, rng, {
      id: 'player', name: pname, surname: psur, given: pgiven, courtesy: DT.genCourtesy(rng), gender: 'male', age: origin.age || 20,
      familyId: 'fam_player', role: 'player', faction: 'player', attrs: Object.assign({}, origin.attrs), skills: Object.assign({}, origin.skills),
      lvl: 0.35, style: '清流', traits: ['果决'], rel: 0, seat: origin.site, wealth: origin.money, prestige: 8, renown: origin.renown || 0,
      pers: { amb: 60, loy: 60, greed: 30, courage: 64, cunning: 50 }, corruption: 0,
    });
    S.families.fam_player.headId = 'player'; S.families.fam_player.seat = S.sites[origin.site].prov;
    P.attrs = origin.attrs; P.skills = origin.skills;
    P.title = ''; P.rank = 0; P.role = 'player';
    // 玩家势力（自立前为空壳）
    S.factions.player = { id: 'player', name: psur + '氏', short: psur, color: '#d97706', ink: '#b45309', type: 'player', capital: null, provinces: [], culture: '新朝', desc: '你的基业。', rulerId: 'player', heirId: null, treasury: 0, taxRate: 1, stability: 70, prestige: 10, loyalty: 0, tribute: 0, ambition: 0, offices: {}, founded: 0, vassalOf: null, isPlayer: true };
    S.diplo['dayan|player'] = { status: 'peace', since: dayAbs, rel: 40, hostage: [], marriage: 0, trade: false, warScore: 0, lastWar: 0 };
    Object.keys(S.factions).forEach(k => { if (k !== 'player' && k !== 'dayan' && k !== 'zei') S.diplo[[k, 'player'].sort().join('|')] = { status: 'peace', since: dayAbs, rel: 38, hostage: [], marriage: 0, trade: false, warScore: 0, lastWar: 0 }; });

    // 玩家数据
    P.inv = (origin.troops ? Object.assign({}, origin.troops) : {});
    P.troops = Object.assign({}, origin.troops || {});
    P.prisoners = []; P.items = origin.items || { weapon: '铁剑', armor: '布衣', horse: null };
    P.x = S.sites[origin.site].x; P.y = S.sites[origin.site].y; P.at = origin.site;
    P.tx = null; P.ty = null; P.path = null; P.moving = false;
    P.money = origin.money; P.hp = 100; P.level = 1; P.xp = 0; P.xpNext = 120;
    P.attrPts = 0; P.skillPts = 0; P.morale = 72; P.partyCap = 24;
    P.troopXP = {}; P.siege = null; P.captive = null; P.deadline = null;
    P.food = 24; P.goods = {}; P.maxHp = 100; P.honor = 0; P.visited = {}; P.deeds = [];
    P.origin = originId; P.originName = origin.name;
    S.parties.forEach(p => { if (p.faction === 'dayan' && p.kind !== 'caravan') p.leaderId = p.leaderId || wei; });

    // 初始科举安排
    const yy = Math.floor(dayAbs / 360);
    S.exam = { year: yy, stage: null, candidates: [], result: null, signup: false, next: yy * 360 + 90, history: [] };
    if (S.exam.next <= dayAbs) S.exam.next += 360;
    S.flags = { taxLevel: 1, dynasty: '大晏', era: '承平', playerReign: false, playerEmperorPath: '', rumors: [] };

    // ===== 角色开局：皇帝 / 藩王 / 重臣 / 名将 / 外邦君主 =====
    if (roleStart) {
      const rs = typeof roleStart === 'string' ? (D.ROLE_STARTS || []).find(r => r.id === roleStart) : roleStart;
      if (rs) applyRoleStart(S, P, rs, rawName);
    }

    // 初始化势力官员索引
    return S;
  }

  // ---------- 角色开局 ----------
  function roleTarget(S, rs) {
    if (!rs) return null;
    if (rs.kind === 'emperor') return S.chars[S.factions.dayan.rulerId] || null;
    if (rs.kind === 'prince' || rs.kind === 'ruler') {
      const f = S.factions[rs.key];
      return f && f.rulerId ? S.chars[f.rulerId] : null;
    }
    if (rs.kind === 'office' || rs.kind === 'general') {
      const ap = S.appointments.find(a => a.office === rs.key && (a.faction === 'dayan' || !a.faction));
      return ap ? S.chars[ap.charId] : null;
    }
    return null;
  }

  function pickPartyLeader(S, T, exclude) {
    const cands = Object.values(S.chars).filter(c => c.alive && c.faction === T.faction && !exclude.includes(c.id) && ['official', 'general', 'prince', 'ruler'].includes(c.role));
    if (!cands.length) return null;
    const score = c => {
      const ap = S.appointments.find(a => a.charId === c.id);
      const o = ap ? D.OFFICES[ap.office] : null;
      return (o && o.type === 'military' ? 100 : 0) + (c.role === 'general' ? 60 : 0) + (c.attrs.tong || 0) + (c.role === 'prince' ? -80 : 0);
    };
    cands.sort((a, b) => score(b) - score(a));
    return cands[0];
  }

  // 将目标人物“换成”玩家（id 固定为 player，所有引用一并迁移；原人物退场）
  function takeover(S, P, T) {
    const oldId = T.id;
    if (!T || oldId === 'player') return null;
    const ledParties = S.parties.filter(q => q.leaderId === oldId && !q.dead);
    // 官职 / 封地 / 势力
    for (const a of S.appointments) if (a.charId === oldId) a.charId = 'player';
    for (const s of Object.values(S.sites)) if (s.lordId === oldId) s.lordId = 'player';
    for (const f of Object.values(S.factions)) {
      if (f.rulerId === oldId) f.rulerId = 'player';
      if (f.heirId === oldId) f.heirId = 'player';
      if (f.regentId === oldId) f.regentId = 'player';
      if (f.offices) for (const k in f.offices) if (f.offices[k] === oldId) f.offices[k] = 'player';
    }
    // 人物亲缘
    for (const c of Object.values(S.chars)) {
      if (c.id === oldId) continue;
      if (c.fatherId === oldId) c.fatherId = 'player';
      if (c.motherId === oldId) c.motherId = 'player';
      if (c.husbandId === oldId) c.husbandId = 'player';
      if (c.wives && c.wives.length) c.wives = c.wives.map(x => x === oldId ? 'player' : x);
      if (c.concubines && c.concubines.length) c.concubines = c.concubines.map(x => x === oldId ? 'player' : x);
      if (c.children && c.children.length) c.children = c.children.map(x => x === oldId ? 'player' : x);
      if (c.hostage && c.hostage.by === oldId) c.hostage.by = 'player';
    }
    // 家族
    const fam = T.familyId ? S.families[T.familyId] : null;
    if (fam) {
      fam.members = fam.members.filter(x => x !== oldId);
      if (!fam.members.includes('player')) fam.members.push('player');
      if (fam.headId === oldId) fam.headId = 'player';
      const pf = S.families.fam_player;
      if (pf && pf !== fam) { pf.members = pf.members.filter(x => x !== 'player'); if (pf.headId === 'player') pf.headId = null; }
    }
    // 原人物退场
    T.alive = false; T.deathDay = S.dayAbs; T.role = 'late'; T.husbandId = null; T.post = '';
    return ledParties;
  }

  function applyRoleStart(S, P, rs, rawName) {
    const T = roleTarget(S, rs);
    if (!T || T.id === 'player') return false;
    const Tsnap = {
      role: T.role, faction: T.faction, title: T.title || '', rank: T.rank || 0, post: T.post || '',
      courtesy: T.courtesy, age: T.age, birth: T.birth, attrs: T.attrs, skills: T.skills, pers: T.pers, traits: T.traits,
      style: T.style, wealth: T.wealth, merit: T.merit || 0, prestige: T.prestige || 0, renown: T.renown || 0, rel: T.rel || 0,
      seat: T.seat, exam: T.exam, familyId: T.familyId, fatherId: T.fatherId, motherId: T.motherId,
      corruption: T.corruption || 0, history: T.history || [], portraitSeed: T.portraitSeed,
      wives: T.wives || [], concubines: T.concubines || [], children: T.children || [],
    };
    const cp = v => v == null ? v : JSON.parse(JSON.stringify(v));
    const ledParties = takeover(S, P, T) || [];

    // 继承身份与属性
    P.role = Tsnap.role; P.faction = Tsnap.faction; P.title = Tsnap.title; P.rank = Tsnap.rank; P.post = Tsnap.post;
    P.courtesy = Tsnap.courtesy; P.age = Tsnap.age; P.birth = Tsnap.birth;
    P.attrs = cp(Tsnap.attrs); P.skills = cp(Tsnap.skills); P.pers = cp(Tsnap.pers); P.traits = cp(Tsnap.traits || []);
    P.style = Tsnap.style; P.wealth = Tsnap.wealth; P.merit = Tsnap.merit; P.prestige = Tsnap.prestige; P.renown = Tsnap.renown; P.rel = Tsnap.rel;
    P.seat = Tsnap.seat; P.exam = cp(Tsnap.exam || { rank: '', year: 0, score: 0 });
    P.familyId = Tsnap.familyId || 'fam_player'; P.fatherId = Tsnap.fatherId || null; P.motherId = Tsnap.motherId || null;
    P.corruption = Tsnap.corruption; P.history = cp(Tsnap.history); P.portraitSeed = Tsnap.portraitSeed || P.portraitSeed;
    P.wives = cp(Tsnap.wives); P.concubines = cp(Tsnap.concubines); P.children = cp(Tsnap.children);
    P.husbandId = null; P.isConcubine = false;
    if (rs.kind === 'general' || rs.kind === 'office') P.role = rs.kind === 'general' ? 'general' : 'official';

    // 姓名：未填姓名则沿用本名；填了则改名（皇室家族亦随之改姓）
    if (!rawName) {
      P.name = T.name; P.surname = T.surname; P.given = T.given;
    } else {
      P.name = rawName; P.surname = rawName.slice(0, 1); P.given = rawName.slice(1) || '郎';
    }
    const fam = S.families[P.familyId];
    if (fam && rawName && fam.id === 'fam_yan' && rs.kind === 'emperor') {
      fam.surname = P.surname; fam.name = P.surname + '氏·大晏皇室';
    }

    // 势力相关：皇帝登基标记 / 藩王称号
    if (rs.kind === 'emperor') {
      P.title = '皇帝'; P.rank = 9; P.post = ''; P.role = 'emperor';
      S.flags.playerReign = true; S.flags.dynasty = '大晏'; S.flags.playerEmperorPath = 'throne';
      S.memorials = S.memorials || []; S.inbox = S.inbox || [];
      DT.chronicle('【登基】' + P.name + ' 御极承平，君临天下', 'court');
    } else if (rs.kind === 'prince') {
      const f = S.factions[P.faction];
      P.title = f.name.replace('国', '') + '王'; P.rank = 8; P.role = 'prince';
      S.flags.dynasty = '大晏';
      DT.chronicle('【藩镇】' + P.name + ' 就藩 ' + (f.name), 'court');
    } else if (rs.kind === 'ruler') {
      P.title = Tsnap.title || '国君'; P.rank = 8; P.role = 'ruler';
    }

    // 部曲：藩王收编原亲卫；其余将领/官员所领大军队另委他人，玩家自带亲兵
    P.troops = {};
    if (rs.kind === 'prince' && ledParties.length) {
      ledParties.forEach(q => {
        for (const k in q.troops) if (q.troops[k] > 0) P.troops[k] = (P.troops[k] || 0) + q.troops[k];
        S.parties = S.parties.filter(x => x !== q);
      });
    } else {
      P.troops = Object.assign({}, rs.troops || {});
    }
    // 其它由原人物统领的队伍：改由同势力其他将领统率
    ledParties.forEach(q => {
      if (S.parties.includes(q)) {
        const rep = pickPartyLeader(S, T, ['player', T.id]);
        q.leaderId = rep ? rep.id : null;
      }
    });
    P.inv = Object.assign({}, P.troops);
    P.prisoners = [];
    P.items = ({
      emperor: { weapon: '天子剑', armor: '玄衣纁裳', horse: '御苑白驹' },
      prince: { weapon: '环首刀', armor: '鱼鳞甲', horse: '良驹' },
      office: { weapon: '铁剑', armor: '朝服', horse: '车马' },
      general: { weapon: '长槊', armor: '明光铠', horse: '战马' },
      ruler: { weapon: '弯刀', armor: '皮甲', horse: '骏马' },
    })[rs.kind] || { weapon: '铁剑', armor: '布衣', horse: null };

    // 驻地与初始资源
    const home = (rs.site && S.sites[rs.site]) ? rs.site : ((T.seat && S.sites[T.seat] && (S.sites[T.seat].owner === P.faction || rs.kind === 'prince' || rs.kind === 'ruler')) ? T.seat : ((S.factions[P.faction] || {}).capital || 'luoyang'));
    const hs = S.sites[home] || S.sites.luoyang;
    P.x = hs.x; P.y = hs.y; P.at = hs.id; P.tx = null; P.ty = null; P.moving = false; P.path = null;
    P.money = rs.money || 1000; P.food = rs.food || 300; P.goods = {};
    // 君主角色开局的国库/藩库底子（避免新君一登基就无钱可用）
    const rf = S.factions[P.faction];
    if (rf && rs.treasury != null) rf.treasury = Math.max(rf.treasury || 0, rs.treasury);
    P.hp = 100; P.maxHp = 100; P.level = 1; P.xp = 0; P.xpNext = 120; P.attrPts = 0; P.skillPts = 0;
    P.morale = 78; P.troopXP = {}; P.extraCap = rs.cap || 0; P.partyCap = 0;
    P.captive = null; P.siege = null; P.deadline = null; P.honor = 0; P.visited = {}; P.deeds = [];
    P.origin = 'role:' + rs.id; P.originName = rs.name;
    S.flags.roleStart = rs.id;
    return true;
  }

  DT.world = { create, addPerson, addFamily, appoint, spawnOfficial, targetStock, roleTarget, applyRoleStart };
})(typeof window !== 'undefined' ? window : globalThis);
