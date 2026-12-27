/* ============ 帝业：天下 · 各卷宗面板渲染 ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U, UI = DT.UI, esc = U.esc;
  const P = () => DT.sim.P(), S = () => DT.S;
  const attrName = { wu: '武力', zhi: '智略', zheng: '治政', mei: '魅力', ti: '体魄', tong: '统率' };
  const skillName = { wen: '文才', wu: '武艺', tong: '统兵', zheng: '理政', shang: '商事', wai: '外交' };
  const persName = { amb: '野心', loy: '忠节', greed: '贪婪', courage: '胆略', cunning: '权谋' };
  const siteName = id => (S().sites[id] ? S().sites[id].name : '—');
  const facName = id => { const f = S().factions[id]; return f ? f.name : id; };
  const shortName = s => { s = String(s || ''); return s.length > 22 ? s.slice(0, 22) + '…' : s; };
  const typeName = { capital: '京师', zhou: '州城', jun: '郡城', xian: '县城', cun: '村庄', guan: '关隘', gang: '港口', du: '渡口', wai: '王庭', zhai: '匪寨' };
  const statusName = { peace: '和平', war: '交战', truce: '休战', alliance: '同盟', vassal: '藩属', tribute: '朝贡' };
  const relCls = v => v >= 65 ? 'jade' : v >= 40 ? 'gold' : v >= 20 ? 'red' : 'dark';

  function linkChar(c, cls) { if (!c) return '<span class="muted">—</span>'; return '<a class="lnk ' + (cls || '') + '" data-act="charDetail" data-cid="' + c.id + '">' + esc(c.name) + '</a>'; }
  function statusTag(st) { const m = { peace: '', war: 'red', truce: 'gold', alliance: 'jade', vassal: 'blue', tribute: 'gold' }; return '<span class="tag ' + (m[st] || '') + '">' + (statusName[st] || st) + '</span>'; }
  function roleName(c) {
    if (!c) return '';
    if (c.role === 'emperor') return '皇帝';
    if (c.role === 'empress') return '皇后';
    if (c.role === 'consort') return c.title || '妃嫔';
    if (c.role === 'prince') return c.title || '皇子';
    if (c.role === 'princess') return c.title || '公主';
    if (c.role === 'ruler') return c.title || '国君';
    if (c.role === 'general') return c.title || '将军';
    if (c.role === 'official') return c.post || '官员';
    if (c.role === 'follower') return '家臣';
    if (c.role === 'scholar') return '名士';
    if (c.role === 'child') return c.age >= 1 ? '子嗣' : '婴孩';
    if (c.role === 'gentry') return '世家女子';
    if (c.role === 'player') return c.post || c.title || '布衣';
    return '布衣';
  }
  function rankTag(c) { if (!c.title) return ''; const cls = c.title === '皇帝' ? 'red' : c.rank >= 7 ? 'gold' : c.rank >= 4 ? 'blue' : 'dark'; return '<span class="tag ' + cls + '">' + esc(c.title) + '</span>'; }
  function charLine(c, extra) {
    return '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><div><b>' + esc(c.name) + '</b> ' + (c.courtesy ? '<span class="muted tiny">字' + esc(c.courtesy) + '</span>' : '') + ' ' + (c.title ? rankTag(c) : '') + (c.post ? '<span class="tag">' + esc(c.post) + '</span>' : '') + '</div>' +
      '<div class="tiny muted">' + (c.gender === 'female' ? '女' : '男') + ' · ' + (c.age || 0) + '岁 · ' + esc(c.style || '') + (c.faction && S().factions[c.faction] ? ' · ' + esc(S().factions[c.faction].short) : '') + (extra ? ' · ' + extra : '') + '</div></div></div>';
  }
  function troopRow(k, n, withUp) {
    const d = D.TROOPS[k]; if (!d) return '';
    return '<div class="li"><div class="grow"><b>' + esc(d.name) + '</b> <span class="tiny muted">' + ['', '①', '②', '③'][d.tier] + ' 攻' + d.atk + ' 防' + d.def + ' 血' + d.hp + ' 速' + d.spd + (d.range > 100 ? ' 射程' + d.range : '') + '</span></div><b>' + n + '</b>' + (withUp ? '' : '') + '</div>';
  }

  // =========================================================
  // 人物面板
  // =========================================================
  function pChar(tab) {
    const p = P(), st = S(); tab = tab || 'base';
    const html = [UI.tabs('char', tab, [['base', '属性'], ['career', '仕途'], ['power', '皇权']])];
    if (tab === 'base') {
      const ap = DT.sim.appointmentsOf(p.id);
      html.push('<div class="card hi"><div class="row" style="align-items:flex-start">' + UI.avat(p, 'xl') +
        '<div class="grow"><h4 style="font-size:19px">' + esc(p.name) + ' <span class="muted small">字' + esc(p.courtesy || '—') + '</span></h4>' +
        '<div class="tiny muted" style="margin-bottom:4px">' + (p.gender === 'female' ? '女' : '男') + ' · ' + p.age + ' 岁 · ' + esc(p.originName || '布衣') + ' · 性情' + esc(p.style || '清流') + '</div>' +
        '<div>' + (p.title ? rankTag(p) : (p.post ? '' : '<span class="tag">布衣</span>')) + (ap.map(a => '<span class="tag gold">' + esc(D.OFFICES[a.office].name) + '</span>').join('')) + (p.role === 'emperor' ? '<span class="tag red">九五之尊</span>' : '') + (p.traits || []).map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div></div></div>' +
        '<div class="row" style="margin-top:8px"><a class="lnk" data-act="familyPanel">家族</a><span class="muted">·</span><a class="lnk" data-act="openPanel" data-panel="court">朝廷</a><span class="muted">·</span><a class="lnk" data-act="openPanel" data-panel="army">队伍</a></div></div>');

      html.push(UI.sec('六维属性', '消耗属性点可各加 3 点'));
      html.push('<div class="card"><div class="grid g2">' + Object.keys(attrName).map(k =>
        '<div class="row between" style="padding:2px 0"><span>' + attrName[k] + ' <b>' + p.attrs[k] + '</b></span>' +
        (p.attrPts > 0 ? '<button class="btn xs gold" data-act="spendAttr" data-key="' + k + '">+3</button>' : '') + '</div>').join('') + '</div>' +
        '<div class="tiny muted" style="margin-top:4px">可用属性点：<b class="c-red">' + (p.attrPts || 0) + '</b>　可用技能点：<b class="c-red">' + (p.skillPts || 0) + '</b></div></div>');

      html.push(UI.sec('六艺技能'));
      html.push('<div class="card"><div class="grid g2">' + Object.keys(skillName).map(k =>
        '<div class="row between" style="padding:2px 0"><span>' + skillName[k] + ' <b>' + p.skills[k] + '</b></span>' +
        (p.skillPts > 0 ? '<button class="btn xs gold" data-act="spendSkill" data-key="' + k + '">+5</button>' : '') + '</div>').join('') + '</div>' +
        '<div class="tiny muted" style="margin-top:4px">文才定科举，武艺增战力，统兵扩部曲，理政善治民，商事通贸易，外交利纵横。</div></div>');

      html.push(UI.sec('根基'));
      const xpPct = Math.round((p.xp || 0) / (p.xpNext || 100) * 100);
      html.push('<div class="card"><div class="grid g3">' +
        '<div><div class="tiny muted">等级</div><b>' + (p.level || 1) + ' 级</b></div>' +
        '<div><div class="tiny muted">声望</div><b class="c-gold">' + Math.round(p.renown || 0) + '</b></div>' +
        '<div><div class="tiny muted">威望</div><b>' + Math.round(p.prestige || 0) + '</b></div>' +
        '<div><div class="tiny muted">道义</div><b class="' + ((p.honor || 0) < -10 ? 'c-red' : '') + '">' + Math.round(p.honor || 0) + '</b></div>' +
        '<div><div class="tiny muted">功勋</div><b>' + Math.round(p.merit || 0) + '</b></div>' +
        '<div><div class="tiny muted">贪墨</div><b class="' + ((p.corruption || 0) > 40 ? 'c-red' : '') + '">' + Math.round(p.corruption || 0) + '</b></div>' +
        '</div><div class="tiny muted" style="margin:6px 0 2px">历练 ' + Math.floor(p.xp || 0) + ' / ' + (p.xpNext || 100) + '</div>' + U.bar(xpPct, 100, 'jade') +
        '<div class="tiny muted" style="margin:6px 0 2px">体魄 ' + Math.round(p.hp || 100) + ' / ' + (p.maxHp || 100) + '</div>' + U.bar(p.hp || 100, p.maxHp || 100, 'red') + '</div>');

      const it = p.items || {};
      html.push(UI.sec('随身之物'));
      html.push('<div class="card"><div class="grid g2"><div>兵器：<b>' + esc(it.weapon || '无') + '</b></div><div>衣甲：<b>' + esc(it.armor || '无') + '</b></div><div>坐骑：<b>' + esc(it.horse || '无') + '</b></div><div>家资：<b class="c-gold">' + U.money(p.money) + '</b></div></div></div>');

      // 性格
      html.push(UI.sec('心性'));
      html.push('<div class="card"><div class="grid g2">' + Object.keys(persName).map(k => '<div class="row between"><span class="muted">' + persName[k] + '</span><b>' + (p.pers[k] || 50) + '</b></div>').join('') + '</div></div>');

      // 履历
      const hist = (p.history || []).slice(-8).reverse();
      if (hist.length) html.push(UI.sec('履历') + '<div class="card">' + hist.map(h => '<div class="tiny" style="padding:2px 0">· ' + esc(h) + '</div>').join('') + '</div>');
    }
    if (tab === 'career') {
      const ap = DT.sim.appointmentsOf(p.id);
      html.push(UI.sec('现任官职', '共 ' + ap.length + ' 职'));
      if (!ap.length) html.push('<div class="card muted">尚无官职在身。可通过<b>科举</b>入仕、沙场立功受赏，或登基后自行任命。</div>');
      else html.push('<div class="card">' + ap.map(a => {
        const o = D.OFFICES[a.office];
        return '<div class="li"><div class="grow"><b>' + esc(o.name) + '</b> <span class="tiny muted">' + D.OFFICE_TYPE_NAME[o.type] + ' · ' + o.grade + ' 品 · 日俸 ' + o.salary + ' 两</span><div class="tiny muted">' + esc(o.desc) + (a.siteId ? ' · 驻 ' + esc(siteName(a.siteId)) : '') + '</div></div><button class="btn xs ghost" data-act="resignOffice" data-ap="' + a.id + '">辞官</button></div>';
      }).join('') + '</div>');

      html.push(UI.sec('爵位与俸禄'));
      html.push('<div class="card"><div class="grid g2"><div>爵位：<b>' + esc(p.title || '庶民') + '</b>（爵禄 ' + (D.RANK_STIPEND[p.title] || 0) + ' 两/日）</div><div>官职俸禄：<b>' + U.money(ap.reduce((s, a) => s + D.OFFICES[a.office].salary, 0)) + '/日</b></div></div><div class="tiny muted" style="margin-top:4px">每日俸禄自动入账。爵位可受册封，或登基后颁《册封诏》加封臣工。</div></div>');

      html.push(UI.sec('述职与考核'));
      html.push('<div class="card tiny">考课每 90 日一次：政绩（功勋、理政、治安）逾 84 分者晋升，低于 28 分者罢黜；贪墨过 66 者遭御史弹劾。任职越久、民心越安、贪墨越少，考课越优。</div>');

      if (p.role !== 'emperor') {
        html.push(UI.sec('称帝建极'));
        html.push(claimBlock());
      }
    }
    if (tab === 'power') {
      const p2 = P();
      if (p2.role === 'emperor') {
        html.push(UI.sec('九五之尊', '帝权十三项'));
        html.push('<div class="card warm"><div class="lead">你是' + esc(facName(p2.faction)) + '皇帝，手握天下权柄。皇权十三事：</div>' +
          '<div class="grid g2" style="margin-top:6px">' + ['册封官员', '赐爵封赏', '分封藩王', '任命地方', '任免将帅', '颁布圣旨', '制定赋税', '发动国战', '外交决策', '赦免罪臣', '处决钦犯', '罢黜官吏', '册立储君'].map(x => '<div>· ' + x + '</div>').join('') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn primary" data-act="openPanel" data-panel="court" data-tab="edict">前往下达圣旨</button><button class="btn gold" data-act="openPanel" data-panel="court" data-tab="office">任免百官</button></div></div>');
      } else {
        html.push(UI.sec('皇权 · 登基称帝'));
        html.push(claimBlock());
        html.push(UI.sec('帝王权柄一览'));
        html.push('<div class="card"><div class="grid g2">' + ['册封官员 · 任命官职', '赐爵 · 封赏功臣', '分封藩王 · 裂土封侯', '任命地方 · 州牧县令', '发布圣旨 · 十二类诏令', '全国赋税 · 加减税诏', '国家战争 · 讨伐诏', '外交政策 · 盟战和贡', '赦免 · 大赦天下', '处决 · 刑戮立威', '废官 · 罢黜百官', '立储 · 定国本', '退位 · 禅让大位'].map(x => '<div class="li" style="padding:4px 0">' + x + '</div>').join('') + '</div><div class="tiny muted" style="margin-top:6px">登基后，此等权柄皆归你掌握。</div></div>');
      }
    }
    return { title: '人物', sub: p.name + ' · ' + (p.title || p.post || '布衣') + (p.post && p.title ? ' · ' + p.post : ''), html: html.join('') };
  }

  function claimBlock() {
    const list = DT.sim.canClaim();
    if (!list.length) {
      const p = P();
      const own = Object.values(S().sites).filter(s => s.owner === p.faction).length;
      return '<div class="card"><div class="lead">帝王之业，非可骤得。可行之途有五：</div>' +
        '<div class="tiny" style="margin-top:6px">① <b>建国称帝</b>：据有 3 城（现 ' + own + '/3）、声望 100（现 ' + Math.round(p.renown) + '）。<br>' +
        '② <b>入主京师</b>：攻取洛阳，即可承继大统。<br>' +
        '③ <b>发动政变</b>：官至丞相/太尉/大将军/尚书令/太傅，且声望 80、朝野归心。<br>' +
        '④ <b>继承大统</b>：为太子或皇子，先帝崩后嗣位；亦可谋夺储位。<br>' +
        '⑤ <b>拥立禅让</b>：拥戴宗室，或受禅让（登基后可颁禅位诏）。</div></div>';
    }
    return '<div class="card warm">' + list.map(x => '<div class="li"><div class="grow"><b>' + esc(x.name) + '</b><div class="tiny muted">' + esc(x.desc) + '</div></div><button class="btn sm primary" data-act="claimOpen" data-method="' + x.id + '">' + (x.id === 'coup' ? '举事' : '登基') + '</button></div>').join('') + '</div>';
  }

  // =========================================================
  // 队伍面板
  // =========================================================
  function pArmy(tab) {
    const p = P(), st = S();
    const t = p.troops || {}, tot = DT.sim.totalTroops(t), cap = DT.sim.partyCap();
    let wage = 0; for (const k in t) wage += t[k] * (D.TROOPS[k] ? D.TROOPS[k].wage : 0);
    const need = tot * 0.32 + 1, days = Math.floor((p.food || 0) / need);
    const html = ['<div class="card hi"><div class="grid g3">' +
      '<div><div class="tiny muted">部曲</div><b>' + tot + ' / ' + cap + '</b></div>' +
      '<div><div class="tiny muted">日耗粮草</div><b>' + need.toFixed(1) + ' 石</b></div>' +
      '<div><div class="tiny muted">可撑</div><b class="' + (days < 3 ? 'c-red' : '') + '">' + days + ' 日</b></div>' +
      '<div><div class="tiny muted">日发军饷</div><b class="c-gold">' + U.money(wage) + '</b></div>' +
      '<div><div class="tiny muted">士气</div><b class="' + (p.morale < 30 ? 'c-red' : 'c-jade') + '">' + Math.round(p.morale || 0) + '</b></div>' +
      '<div><div class="tiny muted">行军速度</div><b>' + Math.round(DT.sim.playerSpeed()) + '</b></div>' +
      '</div><div class="tiny muted" style="margin:6px 0 2px">士气</div>' + U.bar(p.morale || 0, 100, p.morale < 30 ? 'red' : 'jade') +
      '<div class="tiny muted" style="margin-top:4px">士气低于 25 会逃兵；断粮、欠饷、战败皆损士气。可犒赏三军提振。</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm gold" data-act="rewardTroops">犒赏三军（60 两 · 士气 +12）</button><button class="btn sm" data-act="drillTroops">校场操练（30 两 · 全军训练）</button></div></div>'];

    html.push(UI.sec('兵种编成', '作战得训练点，可晋升精锐'));
    if (!tot) html.push('<div class="card muted">麾下无兵。可到<b>兵营</b>招募乡勇，或收编俘虏。</div>');
    else {
      const keys = Object.keys(t).filter(k => t[k] > 0);
      html.push('<div class="card">' + keys.map(k => {
        const d = D.TROOPS[k], xp = (p.troopXP && p.troopXP[k]) || 0;
        let ups = '';
        if (d.up && d.up.length) {
          const needPer = 8 * d.tier;
          const can = Math.min(t[k], Math.floor(xp / needPer));
          ups = '<div class="row" style="margin-top:4px">' + d.up.map(uk => {
            const td = D.TROOPS[uk];
            const cost = Math.round(td.cost * 0.5 * Math.max(1, can));
            return '<button class="btn xs" data-act="upgradeTroop" data-key="' + k + '" data-to="' + uk + '" ' + (can < 1 ? 'disabled' : '') + '>晋升' + td.name + (can > 0 ? ' ×' + can + '（' + U.money(cost) + '）' : '') + '</button>';
          }).join('') + '</div>' + (can < 1 ? '<div class="tiny muted" style="margin-top:2px">训练点 ' + Math.floor(xp) + '（晋升需每名 ' + needPer + ' 点，作战与操练可积累）</div>' : '<div class="tiny muted" style="margin-top:2px">训练点 ' + Math.floor(xp) + '</div>');
        }
        return '<div class="li"><div class="grow"><b>' + esc(d.name) + '</b> <span class="tag">' + d.tier + ' 阶</span><div class="tiny muted">' + esc(d.desc) + '</div>' + ups + '</div><div style="text-align:right"><b style="font-size:18px">' + t[k] + '</b><div class="tiny muted">' + U.money(d.wage) + '/日</div></div></div>';
      }).join('') + '</div>');
    }

    // 俘虏
    const pr = p.prisoners || [];
    html.push(UI.sec('俘虏', pr.length + ' 人'));
    if (!pr.length) html.push('<div class="card muted">暂无俘虏。战胜敌将、攻破城池可俘获其人。</div>');
    else html.push('<div class="card">' + pr.map(cid => {
      const c = st.chars[cid]; if (!c) return '';
      const fs = c.faction && st.factions[c.faction] ? st.factions[c.faction].short : '';
      return '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><b>' + esc(c.name) + '</b> ' + rankTag(c) + (c.post ? '<span class="tag">' + esc(c.post) + '</span>' : '') + '<div class="tiny muted">' + (c.gender === 'female' ? '女' : '男') + ' · ' + c.age + '岁 · ' + esc(fs) + ' · 赎金约 ' + U.money(DT.sim.ransomOf(c)) + '</div></div><button class="btn xs primary" data-act="prisonerOpen" data-cid="' + cid + '">处置</button></div>';
    }).join('') + '</div>');

    html.push('<div class="tiny muted" style="padding:6px 4px 0">招募：点击地图上的<b>城池</b>进入「兵营」，视地区可招乡勇、枪兵、刀盾、弓手、弩手、轻骑、铁骑等；兵营等级越高，可招越精锐。</div>');
    return { title: '队伍', sub: '部曲 ' + tot + ' 人 · 士气 ' + Math.round(p.morale || 0), html: html.join('') };
  }

  // =========================================================
  // 家族面板
  // =========================================================
  function pFamily(tab) {
    const p = P(), st = S(), pfamId = p.familyId || 'fam_player', fam = st.families[pfamId] || { prestige: 20, members: [] };
    const wives = (p.wives || []).map(id => st.chars[id]).filter(Boolean);
    const con = (p.concubines || []).map(id => st.chars[id]).filter(Boolean);
    const kids = (p.children || []).map(id => st.chars[id]).filter(Boolean);
    const html = [];
    html.push('<div class="card hi"><div class="row"><div class="grow"><h4>' + esc(fam.name || p.surname + '家') + '</h4><div class="tiny muted">家主：' + esc(p.name) + ' · 家族声望 <b class="c-gold">' + Math.round(fam.prestige || 20) + '</b> · 族望：' + esc(fam.seat || '—') + '</div></div><div class="right"><div class="tiny muted">正妻</div><b>' + wives.length + ' / 1</b></div><div class="right"><div class="tiny muted">侧室</div><b>' + con.length + ' / 4</b></div></div></div>');

    function spouseCard(c, isCon) {
      if (!c) return '';
      return '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><div><b>' + esc(c.name) + '</b> <span class="tag ' + (isCon ? 'gold' : 'red') + '">' + (isCon ? '侧室' : '正妻') + '</span> <span class="tiny muted">' + c.age + '岁 · 魅' + c.attrs.mei + ' 智' + c.attrs.zhi + ' 治' + c.attrs.zheng + '</span></div><div class="tiny muted">' + esc(roleName(c)) + ' · ' + (c.familyId && st.families[c.familyId] ? esc(st.families[c.familyId].name) : '良家') + ' · 育有 ' + ((c.children || []).filter(id => st.chars[id] && st.chars[id].alive).length) + ' 子女 · 情分 ' + Math.round(c.rel || 0) + '</div></div><button class="btn xs ghost" data-act="charDetail" data-cid="' + c.id + '">档案</button></div>';
    }
    html.push(UI.sec('正妻与妾室', '一夫一妻多妾 · 政治联姻可结交世家'));
    if (!wives.length && !con.length) html.push('<div class="card muted">尚未婚配。可在下方「提亲」中求娶正妻，或经外交、俘虏处置达成政治联姻。</div>');
    else html.push('<div class="card">' + wives.map(c => spouseCard(c, false)).join('') + con.map(c => spouseCard(c, true)).join('') + '</div>');

    html.push(UI.sec('子女', kids.length + ' 人'));
    if (!kids.length) html.push('<div class="card muted">暂无子嗣。婚后与妻妾同房，日常有几率诞育子女；子女将继承你的属性与衣钵。</div>');
    else html.push('<div class="card">' + kids.map(c => '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><div><b>' + esc(c.name) + '</b> <span class="tag">' + (c.gender === 'female' ? '女' : '男') + ' · ' + c.age + '岁</span> <span class="tiny muted">武' + c.attrs.wu + ' 智' + c.attrs.zhi + ' 政' + c.attrs.zheng + ' 魅' + c.attrs.mei + ' 统' + c.attrs.tong + '</span></div><div class="tiny muted">' + (c.age >= 16 ? '已成年，可承家业' : c.age >= 6 ? '渐长，天赋初显' : '尚在襁褓') + '</div></div><button class="btn xs ghost" data-act="charDetail" data-cid="' + c.id + '">档案</button></div>').join('') + '</div>');

    // 家臣
    const followers = (fam.members || []).map(id => st.chars[id]).filter(c => c && c.alive && c.role === 'follower');
    if (followers.length) {
      html.push(UI.sec('家臣', followers.length + ' 人'));
      html.push('<div class="card">' + followers.map(c => charLine(c, '家臣 · 忠 ' + Math.round(c.rel || 0))).join('') + '</div>');
      html.push('<div class="tiny muted" style="padding:2px 4px">家臣可随你征战理政；' + (p.role === 'emperor' ? '可于「朝堂 · 百官职官表」授以官职。' : '登基称帝后可于「朝堂」授以官职，降臣亦在此列。') + '</div>');
    }

    // 提亲候选
    html.push(UI.sec('提亲', '迎娶正妻 1 位，纳侧室至多 4 位'));
    const cands = Object.values(st.chars).filter(c => c.alive && c.gender === 'female' && c.age >= 18 && c.age <= 36 && !c.husbandId && c.familyId !== pfamId)
      .sort((a, b) => ((st.families[b.familyId] ? st.families[b.familyId].prestige : 30) - (st.families[a.familyId] ? st.families[a.familyId].prestige : 30)));
    if (!cands.length) html.push('<div class="card muted">眼下并无可议亲的适龄女子。</div>');
    else {
      html.push('<div class="card">' + cands.slice(0, 18).map(c => {
        const cm = DT.sim.canMarry(c.id, wives.length ? 'concubine' : 'wife');
        const pfam = c.familyId && st.families[c.familyId] ? st.families[c.familyId] : null;
        return '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><div><b>' + esc(c.name) + '</b> <span class="tiny muted">' + c.age + '岁 · ' + (pfam ? esc(pfam.name) + '（声望 ' + pfam.prestige + '）' : '良家') + ' · ' + (c.faction && st.factions[c.faction] ? esc(st.factions[c.faction].short) : '') + '</span></div><div class="tiny muted">貌 ' + c.attrs.mei + ' · 才 ' + c.attrs.zhi + ' · 德 ' + c.attrs.zheng + ' · 武 ' + c.attrs.wu + ' · 情分 ' + Math.round(c.rel || 0) + '</div></div>' +
          '<button class="btn xs ' + (cm.ok ? 'primary' : 'ghost') + '" data-act="marryOpen" data-cid="' + c.id + '" data-type="' + (wives.length ? 'concubine' : 'wife') + '" ' + (cm.ok ? '' : 'disabled title="' + esc(cm.msg) + '"') + '>' + (wives.length ? '纳为侧室' : '迎娶为正妻') + '</button></div>';
      }).join('') + '</div><div class="tiny muted" style="padding:4px 2px">婚配成功率取决于你的魅力、声望、爵位、聘礼及两族关系。世家门第越高，越难高攀；与世家联姻可借其政治声望与人脉。</div>');
    }
    return { title: '家族', sub: esc(fam.name || p.surname + '家') + ' · 妻 ' + wives.length + ' 妾 ' + con.length + ' 子 ' + kids.length, html: html.join('') };
  }

  // =========================================================
  // 朝廷面板
  // =========================================================
  function pCourt(tab) {
    const p = P(), st = S();
    const emp = p.role === 'emperor';
    const myFac = p.role === 'emperor' ? (st.factions[p.faction] || st.factions.dayan) : (p.faction === 'dayan' ? st.factions.dayan : null);
    tab = tab || 'state';
    const tabs = [['state', '朝野'], ['office', '官职'], ['exam', '科举'], ['edict', '圣旨'], ['memorial', '奏折'], ['vassal', '藩国']];
    const html = [UI.tabs('court', tab, tabs)];

    if (tab === 'state') {
      const df = st.factions.dayan;
      const ruler = df.rulerId ? st.chars[df.rulerId] : null;
      const isPlayerRuler = ruler && ruler.id === p.id;
      html.push(UI.sec('大晏朝廷', '承平' + DT.cnNum(DT.dateParts(st.dayAbs).year) + '年'));
      html.push('<div class="card hi"><div class="row" style="align-items:flex-start">' + (ruler ? UI.avat(ruler, 'lg') : '') +
        '<div class="grow"><h4>' + (ruler ? esc(ruler.name) + ' 皇帝' : '虚位以待') + '</h4>' +
        '<div class="tiny muted">' + (ruler ? '在位 · ' + ruler.age + ' 岁 · 治政 ' + ruler.attrs.zheng + ' · 智略 ' + ruler.attrs.zhi + ' · 魅力 ' + ruler.attrs.mei : '') + '</div>' +
        '<div class="grid g3" style="margin-top:8px">' +
        '<div><div class="tiny muted">国库</div><b class="c-gold">' + U.money(df.treasury) + '</b></div>' +
        '<div><div class="tiny muted">民心稳定</div><b class="' + (df.stability < 45 ? 'c-red' : '') + '">' + Math.round(df.stability) + '</b></div>' +
        '<div><div class="tiny muted">朝廷威望</div><b>' + Math.round(df.prestige) + '</b></div>' +
        '<div><div class="tiny muted">天下税率</div><b>×' + (df.taxRate || 1).toFixed(2) + '</b></div>' +
        '<div><div class="tiny muted">国本（太子）</div><b>' + (df.heirId && st.chars[df.heirId] ? esc(st.chars[df.heirId].name) : '未立') + '</b></div>' +
        '<div><div class="tiny muted">藩国</div><b>' + Object.values(st.factions).filter(f => f.type === 'vassal').length + ' 国</b></div>' +
        '</div><div class="tiny muted" style="margin:6px 0 2px">稳定</div>' + U.bar(df.stability, 100, df.stability < 45 ? 'red' : 'jade') + '</div></div>' +
        (isPlayerRuler ? '<div class="row" style="margin-top:8px"><button class="btn sm primary" data-act="openPanel" data-panel="court" data-tab="edict">颁布圣旨</button><button class="btn sm gold" data-act="openPanel" data-panel="court" data-tab="memorial">批阅奏折</button><button class="btn sm" data-act="openPanel" data-panel="court" data-tab="vassal">藩国</button></div>' : '') + '</div>');

      // 藩王视角：本藩概况
      if (p.role === 'prince' && st.factions[p.faction]) {
        const mf = st.factions[p.faction];
        html.push(UI.sec('本藩 · ' + mf.name, '你在位'));
        html.push('<div class="card hi"><div class="row" style="align-items:flex-start">' + UI.avat(p, 'lg') +
          '<div class="grow"><h4>' + esc(p.title || mf.name + '王') + ' ' + esc(p.name) + '</h4>' +
          '<div class="tiny muted">都 ' + esc(siteName(mf.capital)) + ' · 封地 ' + Object.values(st.sites).filter(s => s.owner === mf.id).length + ' 处 · 兵势 ' + Math.round(DT.sim.powerFaction(mf.id)) + '</div>' +
          '<div class="grid g3" style="margin-top:8px">' +
          '<div><div class="tiny muted">藩库</div><b class="c-gold">' + U.money(mf.treasury) + '</b></div>' +
          '<div><div class="tiny muted">对朝廷忠诚</div><b class="' + (mf.loyalty < 35 ? 'c-red' : '') + '">' + Math.round(mf.loyalty) + '</b></div>' +
          '<div><div class="tiny muted">藩镇野心</div><b>' + Math.round(mf.ambition) + '</b></div>' +
          '<div><div class="tiny muted">世子</div><b>' + (mf.heirId && st.chars[mf.heirId] ? esc(st.chars[mf.heirId].name) : '未立') + '</b></div>' +
          '<div><div class="tiny muted">相国</div><b>' + (mf.offices && mf.offices.prime && st.chars[mf.offices.prime] ? esc(st.chars[mf.offices.prime].name) : '—') + '</b></div>' +
          '<div><div class="tiny muted">虎贲将军</div><b>' + (mf.offices && mf.offices.marshal && st.chars[mf.offices.marshal] ? esc(st.chars[mf.offices.marshal].name) : '—') + '</b></div>' +
          '</div><div class="tiny muted" style="margin:6px 0 2px">忠诚</div>' + U.bar(mf.loyalty, 100, mf.loyalty < 35 ? 'red' : 'jade') +
          '<div class="row" style="margin-top:8px"><button class="btn sm primary" data-act="openPanel" data-panel="diplo">以藩国之名外交</button><button class="btn sm" data-act="openPanel" data-panel="court" data-tab="office">朝中百官</button><button class="btn sm gold" data-act="openPanel" data-panel="army">整军经武</button></div></div></div></div>');
      }

      // 朝臣局势
      const factions = Object.values(st.factions).filter(f => f.id !== 'zei' && f.id !== 'player' && !f.isPlayer);
      html.push(UI.sec('天下势力'));
      html.push('<div class="card">' + factions.map(f => {
        const d = DT.sim.dip(p.role === 'emperor' || p.role === 'prince' ? p.faction : 'dayan', f.id);
        const r = f.rulerId ? st.chars[f.rulerId] : null;
        return '<div class="li"><span class="fdot" style="background:' + f.color + '"></span><div class="grow"><div><b>' + esc(f.name) + '</b> ' + (f.type === 'central' ? '<span class="tag red">中原正统</span>' : f.type === 'vassal' ? '<span class="tag blue">藩属</span>' : f.type === 'foreign' ? '<span class="tag dark">外邦</span>' : '<span class="tag">' + (f.type === 'kingdom' ? '割据' : '势力') + '</span>') + ' <span class="tiny muted">' + (r ? esc(r.name) : '') + '</span></div>' +
          '<div class="tiny muted">都 ' + esc(siteName(f.capital)) + ' · 兵势 ' + Math.round(DT.sim.powerFaction(f.id)) + (f.type === 'vassal' ? ' · 忠诚 ' + Math.round(f.loyalty) + ' · 野心 ' + Math.round(f.ambition) : '') + '</div></div>' +
          (f.type === 'vassal' ? U.bar(f.loyalty, 100, f.loyalty < 35 ? 'red' : 'jade') : '') + '</div>';
      }).join('') + '</div>');

      if (p.role !== 'emperor') { html.push(UI.sec('登基之路')); html.push(claimBlock()); }
    }

    if (tab === 'office') {
      html.push(UI.sec('百官职官表', emp ? '可任免百官' : '官职任用需登基称帝后亲掌'));
      const groups = ['central', 'local', 'military', 'court', 'censor'];
      const all = st.appointments.filter(a => a.faction === (emp ? p.faction : 'dayan'));
      groups.forEach(g => {
        const offs = D.OFFICE_KEYS.map(k => D.OFFICES[k]).filter(o => o.type === g);
        html.push('<div class="sec"><div class="sec-h">' + D.OFFICE_TYPE_NAME[g] + ' <small>' + offs.length + ' 类职缺</small></div></div>');
        html.push('<div class="card">' + offs.map(o => {
          const aps = all.filter(a => a.office === o.key);
          if (o.site) {
            const cur = aps.map(a => '<div class="li" style="padding:5px 0"><div class="grow"><b>' + esc(o.name) + '</b> <span class="tiny muted">' + o.grade + '品 · 日俸 ' + o.salary + (a_site(a, st)) + '</span><div class="tiny">' + linkChar(st.chars[a.charId]) + (st.chars[a.charId] ? ' <span class="tiny muted">治' + st.chars[a.charId].attrs.zheng + ' 贪' + Math.round(st.chars[a.charId].corruption || 0) + '</span>' : '') + '</div></div>' + (emp ? '<button class="btn xs" data-act="appointOpen" data-office="' + o.key + '" data-site="' + (a.siteId || '') + '">改任</button>' : '') + '</div>').join('');
            return cur || '<div class="li"><div class="grow"><b>' + esc(o.name) + '</b></div></div>';
          }
          const ap = aps[0], c = ap ? st.chars[ap.charId] : null;
          return '<div class="li"><div class="grow"><b>' + esc(o.name) + '</b> <span class="tiny muted">' + o.grade + '品 · 日俸 ' + o.salary + '</span><div class="tiny muted">' + esc(o.desc) + '</div><div class="tiny">' + (c ? linkChar(c) + ' <span class="tiny muted">' + esc(c.style || '') + ' · 忠 ' + Math.round(c.rel || 0) + ' · 贪 ' + Math.round(c.corruption || 0) + '</span>' : '<span class="muted">空缺</span>') + '</div></div>' + (emp ? '<button class="btn xs ' + (c ? '' : 'gold') + '" data-act="appointOpen" data-office="' + o.key + '">' + (c ? '改任' : '授职') + '</button>' : '') + '</div>';
        }).join('') + '</div>');
      });
      if (emp) html.push('<div class="tiny muted" style="padding:6px 4px">任免即时生效（亦可颁《任命诏》诏告天下）。地方官须择城就任，关乎该地税收、治安与考课。</div>');
    }

    if (tab === 'exam') {
      const ex = st.exam, d = st.dayAbs % 360, y = Math.floor(st.dayAbs / 360);
      const nextX = d <= 90 ? 90 - d : 450 - d, nextH = d <= 120 ? 120 - d : 480 - d, nextD = d <= 150 ? 150 - d : 510 - d;
      const my = p.exam || {};
      html.push(UI.sec('科举大典', '乡试 → 会试 → 殿试'));
      html.push('<div class="card warm"><div class="grid g3"><div><div class="tiny muted">乡试（各州城）</div><b>' + nextX + ' 日后</b></div><div><div class="tiny muted">会试（京师洛阳）</div><b>' + nextH + ' 日后</b></div><div><div class="tiny muted">殿试（金銮殿）</div><b>' + nextD + ' 日后</b></div></div>' +
        '<div class="tiny" style="margin-top:8px">乡试在每年第 90 日，取中者为<b>举人</b>；会试第 120 日于洛阳，中者为<b>贡士</b>；第 150 日殿试传胪，钦点<b>状元、榜眼、探花</b>及进士。成绩取决于文才（55%）、智略（32%）、治政（13%），须 Tests 时身在州城或京师（会试、殿试须在洛阳）。</div></div>');
      html.push(UI.sec('我的功名'));
      html.push('<div class="card">' + (my.rank ? '<div class="lead">当前功名：<b class="c-red">' + esc(my.rank) + '</b> <span class="tiny muted">（' + my.year + ' 届）</span></div>' : '<div class="muted">尚无科举功名，仍为白身。</div>') +
        (my.xiang ? '<div class="tiny">乡试成绩：' + my.xiang + '</div>' : '') + (my.gong ? '<div class="tiny">会试成绩：' + my.gong + '</div>' : '') + (my.palace ? '<div class="tiny">殿试成绩：' + my.palace + '</div>' : '') +
        '<div class="row" style="margin-top:8px"><span class="tag">文才 ' + p.skills.wen + '</span><span class="tag">智略 ' + p.attrs.zhi + '</span><span class="tag">治政 ' + p.attrs.zheng + '</span>' + (my.bribe ? '<span class="tag red">已通关节 +' + my.bribe + '</span>' : '') + '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="bribeExam">贿赂主考（120 两 · 成绩加成，有败露之险）</button></div></div>');
      const res = ex.result;
      if (res && res.top && res.top.length) {
        html.push(UI.sec('本届殿试金榜', res.year + ' 届'));
        html.push('<div class="card"><table class="tbl"><thead><tr><th>名次</th><th>姓名</th><th>功名</th></tr></thead><tbody>' + res.top.slice(0, 10).map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + linkChar(st.chars[r.id]) + '</td><td>' + (i < 3 ? '<b class="c-red">' + r.rank + '</b>' : r.rank) + '</td></tr>').join('') + '</tbody></table><div class="tiny muted" style="margin-top:4px">新科前六名由朝廷授监察御史、县令等职。</div></div>');
      } else html.push(UI.sec('本届殿试金榜') + '<div class="card muted">尚未传胪。殿试之后金榜题名于此张挂。</div>');
      if (ex.stage) html.push('<div class="tiny muted" style="padding:4px">本届进程：' + esc(ex.stage) + (ex.juren ? ' · 举人 ' + ex.juren.length + ' 人' : '') + (ex.gongshi ? ' · 贡士 ' + ex.gongshi.length + ' 人' : '') + '</div>');
    }

    if (tab === 'edict') {
      if (!emp) {
        html.push(UI.sec('圣旨'));
        html.push('<div class="card warm"><div class="lead">「非君无诏。」圣旨乃帝王号令天下之权柄，唯登基称帝者可颁。</div><div class="tiny muted" style="margin-top:6px">圣旨十二类：任命、册封、赏赐、赦免、讨伐、征兵、加税、减税、分封、削藩、立储、退位。颁行之后数日生效，真实改变朝局与天下。</div></div>');
        html.push(claimBlock());
      } else {
        html.push(UI.sec('颁布圣旨', '十二类诏令 · 颁行数日后生效'));
        html.push('<div class="grid g2">' + D.EDICT_KEYS.map(k => { const e = D.EDICTS[k]; return '<div class="card" style="margin:4px 0"><div class="row"><span class="edict-ico">' + e.icon + '</span><div class="grow"><b>' + esc(e.name) + '</b> <span class="tiny muted">' + e.days + ' 日</span><div class="tiny muted">' + esc(e.desc) + '</div></div><button class="btn xs primary" data-act="edictOpen" data-type="' + k + '">拟旨</button></div></div>'; }).join('') + '</div>');
        html.push(UI.sec('圣旨实录', st.edicts.length + ' 道'));
        if (!st.edicts.length) html.push('<div class="card muted">尚无诏令。新君当励精图治。</div>');
        else html.push('<div class="card">' + st.edicts.slice().reverse().slice(0, 30).map(e => {
          const def = D.EDICTS[e.type];
          const cls = e.status === '已行' ? 'jade' : e.status === '驳回' || e.status === '抗命' ? 'red' : 'gold';
          return '<div class="li"><div class="grow"><div><b>' + esc(def.name) + '</b> <span class="tag ' + cls + '">' + esc(e.status) + '</span> <span class="tiny muted">' + DT.fmtShort(e.day) + '</span></div><div class="tiny muted">' + esc(e.result || (e.status === '执行中' ? '诏书驰传天下，尚待奉行……' : '留中')) + '</div></div></div>';
        }).join('') + '</div>');
      }
    }

    if (tab === 'memorial') {
      if (!emp) {
        html.push(UI.sec('奏折'));
        html.push('<div class="card warm"><div class="lead">奏折乃百官陈情、弹劾、请旨之文书。唯皇帝可批红裁决。</div><div class="tiny muted" style="margin-top:6px">登基后，朝廷每日将有灾情、藩王上书、御史弹劾等奏折呈递御前，由你朱批「准奏」或「驳回」，一言而决天下事。</div></div>' + claimBlock());
      } else {
        const ms = (st.memorials || []);
        const pend = ms.filter(m => m.status === '待批'), done = ms.filter(m => m.status !== '待批');
        html.push(UI.sec('待批奏折', pend.length + ' 件'));
        if (!pend.length) html.push('<div class="card muted">御案之上暂无待批奏折。诸事安靖。</div>');
        else html.push(pend.map(m => '<div class="card warm"><div class="row between"><b>' + esc(m.title) + '</b><span class="tag gold">' + DT.fmtShort(m.day) + '</span></div><div class="small" style="margin:4px 0">' + esc(m.text) + '</div><div class="row"><button class="btn sm jade" data-act="handleMemorial" data-id="' + m.id + '" data-ok="1">准奏</button><button class="btn sm ghost" data-act="handleMemorial" data-id="' + m.id + '" data-ok="0">驳回</button></div></div>').join(''));
        if (done.length) {
          html.push(UI.sec('已批奏折'));
          html.push('<div class="card">' + done.slice(-10).reverse().map(m => '<div class="li"><div class="grow"><b>' + esc(m.title) + '</b> <span class="tag ' + (m.status === '准奏' ? 'jade' : 'dark') + '">' + esc(m.status) + '</span><div class="tiny muted">' + DT.fmtShort(m.day) + '</div></div></div>').join('') + '</div>');
        }
      }
    }

    if (tab === 'vassal') {
      const vs = Object.values(st.factions).filter(f => f.type === 'vassal' || (f.vassalOf && f.type !== 'central'));
      html.push(UI.sec('藩国分封', vs.length + ' 国'));
      html.push('<div class="card tiny muted">藩王有封地、财政、军队、官员与继承人。其义务为进贡、军援、受册封、遵诏令。中央强盛则藩王效忠；若朝廷赏罚不明、削藩操切，藩王或抗命、拥兵自重，甚而举兵叛乱、自立争位。</div>');
      if (!vs.length) html.push('<div class="card muted">天下无藩国。</div>');
      else html.push(vs.map(f => {
        const r = f.rulerId ? st.chars[f.rulerId] : null;
        const btn = (emp || f.vassalOf === p.faction) ? '<div class="row" style="margin-top:6px"><button class="btn xs primary" data-act="edictQuick" data-type="cutFief" data-fid="' + f.id + '">削藩</button><button class="btn xs gold" data-act="favorVassal" data-fid="' + f.id + '">加恩（300 两 · 忠诚 +10）</button></div>' : '';
        return '<div class="card"><div class="row" style="align-items:flex-start"><span class="fdot" style="background:' + f.color + ';margin-top:6px"></span><div class="grow"><h4>' + esc(f.name) + ' <span class="tiny muted">' + (r ? esc(r.name) + ' · ' + r.age + '岁' : '') + '</span>' + (f.vassalOf && f.vassalOf !== 'dayan' ? ' <span class="tag">附庸于' + esc(facName(f.vassalOf)) + '</span>' : '') + '</h4>' +
          '<div class="small">都 ' + esc(siteName(f.capital)) + ' · 兵势 <b>' + Math.round(DT.sim.powerFaction(f.id)) + '</b> · 国库 <b>' + U.money(f.treasury) + '</b></div>' +
          '<div class="tiny muted">世子：' + (f.heirId && st.chars[f.heirId] ? esc(st.chars[f.heirId].name) : '未立') + ' · 相国：' + (f.offices && f.offices.prime && st.chars[f.offices.prime] ? esc(st.chars[f.offices.prime].name) : '—') + ' · 虎贲将军：' + (f.offices && f.offices.marshal && st.chars[f.offices.marshal] ? esc(st.chars[f.offices.marshal].name) : '—') + '</div>' +
          '<div class="row between" style="margin-top:6px"><span class="tiny">忠诚 <b>' + Math.round(f.loyalty) + '</b> · 野心 ' + Math.round(f.ambition) + '</span>' + (f.vassalOf ? '<span class="tiny muted">宗主：' + esc(facName(f.vassalOf)) + '</span>' : '<span class="tag red">已自立</span>') + '</div>' + U.bar(f.loyalty, 100, f.loyalty < 35 ? 'red' : f.loyalty < 55 ? '' : 'jade') + btn + '</div></div></div>';
      }).join(''));
      if (emp) html.push('<div class="tiny muted" style="padding:6px 4px">「分封诏」可裂土封宗室功臣为藩王；「削藩诏」收其封地兵权——藩王若忠诚不足或实力坐大，可能抗命乃至举兵造反。欲削藩，宜先厚植朝廷兵威、加恩以防其变。</div>');
    }
    return { title: '朝廷', sub: '大晏 · 承平' + DT.cnNum(DT.dateParts(st.dayAbs).year) + '年 · ' + (emp ? '你在位' : '在野观政'), html: html.join('') };
  }
  function a_site(a, st) { return a.siteId && st.sites[a.siteId] ? ' · ' + esc(st.sites[a.siteId].name) : ''; }

  // =========================================================
  // 外交面板
  // =========================================================
  function pDiplo(tab) {
    const p = P(), st = S();
    const me = p.faction;
    const list = Object.values(st.factions).filter(f => f.id !== 'zei' && f.id !== 'player' && !f.isPlayer && f.id !== me);
    const wars = list.filter(f => DT.sim.isWar(me, f.id));
    const html = [];
    html.push('<div class="card hi"><div class="row"><div class="grow"><h4>' + esc(facName(me)) + ' · 邦交</h4><div class="tiny muted">你以「' + esc(facName(me)) + '」之名行外交。遣使馈礼以结好，宣战以争雄；藩国可独立，强国可纳附庸。</div></div>' +
      '<div class="right"><div class="tiny muted">邦交国</div><b>' + list.length + '</b></div><div class="right"><div class="tiny muted">交战国</div><b class="' + (wars.length ? 'c-red' : '') + '">' + wars.length + '</b></div></div>' +
      (wars.length ? '<div class="tiny c-red" style="margin-top:4px">战事：' + wars.map(f => esc(f.name)).join('、') + '</div>' : '') + '</div>');

    html.push(UI.sec('列国关系', '点击可遣使、宣战、结盟、联姻、朝贡、割地……'));
    html.push('<div class="card">' + list.map(f => {
      const d = DT.sim.dip(me, f.id), r = f.rulerId ? st.chars[f.rulerId] : null;
      return '<div class="li"><span class="fdot" style="background:' + f.color + '"></span><div class="grow"><div><b>' + esc(f.name) + '</b> ' + statusTag(d.status) + (d.trade ? '<span class="tag jade">互市</span>' : '') + (d.marriage ? '<span class="tag gold">联姻×' + d.marriage + '</span>' : '') + (d.hostage && d.hostage.length ? '<span class="tag blue">质子</span>' : '') + '</div>' +
        '<div class="tiny muted">' + (r ? esc(r.name) + ' · ' : '') + (f.type === 'vassal' ? '藩国 · 忠 ' + Math.round(f.loyalty) : f.type === 'foreign' ? '外邦' : f.type === 'central' ? '中原正统' : '势力') + ' · 兵势 ' + Math.round(DT.sim.powerFaction(f.id)) + ' · 关系 ' + Math.round(d.rel) + '</div>' +
        '<div style="margin-top:3px">' + U.bar(Math.max(0, Math.min(100, d.rel)), 100, relCls(d.rel)) + '</div></div>' +
        '<button class="btn xs ' + (d.status === 'war' ? 'primary' : '') + '" data-act="diploOpen" data-fid="' + f.id + '">' + (d.status === 'war' ? '议和' : '遣使') + '</button></div>';
    }).join('') + '</div>');
    html.push('<div class="tiny muted" style="padding:6px 4px">藩王亦可外交：藩国之间、藩国与外邦各有邦交。作为藩王，你可在本面板以藩国之名义行事；若已自立建国（入主京师称帝），则以新朝名义与列国周旋。</div>');
    return { title: '外交', sub: '以 ' + esc(facName(me)) + ' 之名 · 纵横捭阖', html: html.join('') };
  }

  // =========================================================
  // 任务面板
  // =========================================================
  function pQuest(tab) {
    const p = P(), st = S(); tab = tab || 'offers';
    const html = [UI.tabs('quest', tab, [['offers', '官府委托'], ['active', '进行中'], ['scholars', '访贤'], ['log', '大事记']])];
    if (tab === 'offers') {
      const offers = st.quests.offers;
      html.push(UI.sec('官府委托', offers.length + ' 件'));
      if (!offers.length) html.push('<div class="card muted">官府暂无委托。每逢三五日，各地州郡会张榜招贤，稍后不妨再来看看。</div>');
      else html.push(offers.map(q => '<div class="card"><div class="row between"><b>' + esc(q.title) + '</b><span class="tag">' + esc(q.fromName) + '</span></div><div class="small" style="margin:4px 0">' + esc(q.desc) + '</div><div class="tiny muted">委托：' + esc(q.giver) + ' · 限期 ' + Math.max(0, q.deadline - st.dayAbs) + ' 日 · 酬金 ' + U.money(q.reward.money || 0) + ' · 声望 +' + (q.reward.renown || 0) + ' · 功勋 +' + (q.reward.merit || 0) + '</div><div class="row" style="margin-top:6px"><button class="btn sm primary" data-act="acceptQuest" data-qid="' + q.id + '">接取</button></div></div>').join(''));
    }
    if (tab === 'active') {
      const act = st.quests.active;
      html.push(UI.sec('进行中', act.length + ' 件'));
      if (!act.length) html.push('<div class="card muted">无所事事。前往官府接取委托，或去科举、比武、征战。</div>');
      else html.push(act.map(q => {
        const how = { deliver: '将书信送至 ' + q.toName, escort: '护送贵人前往 ' + q.toName, bandit: '剿灭流寇匪队（进度 ' + (q.progress || 0) + '/' + (q.need || 3) + '）', recruit: '部曲达 ' + q.count + ' 人（现 ' + DT.sim.totalTroops(p.troops) + '）', tax: '赴 ' + q.toName + ' 收齐 ' + q.need + ' 两（携银前往）', grain: '备齐 ' + q.need + ' 石粮草（现 ' + Math.floor(p.food || 0) + ' 石）', talent: '寻访在野名士并结交（进度 ' + (q.progress || 0) + '/' + 1 + '）', feast: '于校场比武夺魁（前往任意城兵营比武）' }[q.type] || '按委托行事';
        return '<div class="card"><div class="row between"><b>' + esc(q.title) + '</b><span class="tag ' + (q.deadline - st.dayAbs < 5 ? 'red' : '') + '">余 ' + Math.max(0, q.deadline - st.dayAbs) + ' 日</span></div><div class="small">' + esc(q.desc) + '</div><div class="tiny c-jade" style="margin-top:3px">▶ ' + esc(how) + '</div><div class="tiny muted">酬金 ' + U.money(q.reward.money || 0) + ' · 声望 +' + (q.reward.renown || 0) + '</div></div>';
      }).join(''));
      const done = st.quests.done.slice(0, 4);
      if (done.length) html.push(UI.sec('已结事项') + '<div class="card">' + done.map(q => '<div class="li"><div class="grow"><b>' + esc(q.title) + '</b> <span class="tag ' + (q.status === 'done' ? 'jade' : 'red') + '">' + (q.status === 'done' ? '完成' : '逾期') + '</span></div></div>').join('') + '</div>');
    }
    if (tab === 'scholars') {
      const sch = Object.values(st.chars).filter(c => c.alive && c.role === 'scholar');
      html.push(UI.sec('在野贤才', sch.length + ' 人 · 延请入幕'));
      if (!sch.length) html.push('<div class="card muted">野无遗贤。</div>');
      else html.push('<div class="card">' + sch.map(c => '<div class="li">' + UI.avat(c, 'sm') + '<div class="grow"><div><b>' + esc(c.name) + '</b> <span class="tag">' + esc(c.style || '名士') + '</span></div><div class="tiny muted">' + c.age + '岁 · 居 ' + esc(siteName(c.seat)) + ' · 文 ' + c.skills.wen + ' · 智 ' + c.attrs.zhi + ' · 政 ' + c.attrs.zheng + ' · 统 ' + c.attrs.tong + '</div></div><button class="btn xs gold" data-act="seekScholar" data-cid="' + c.id + '">延请（80 两）</button></div>').join('') + '</div><div class="tiny muted" style="padding:4px 2px">贤才择主而事：声望越高、礼遇越厚，越易延请。入幕之后成为家臣，可帮你打理事务，亦可供登基后授官。</div>');
    }
    if (tab === 'log') {
      html.push(UI.sec('大事记', '天下风云 · 近 80 条'));
      const kinds = { war: 'red', court: 'gold', diplo: 'blue', family: '', exam: 'jade', world: '', edict: 'red' };
      const list = st.chronicle.slice(-80).reverse();
      html.push('<div class="card">' + list.map(c => '<div class="li" style="padding:4px 2px"><span class="tiny muted" style="flex:none;width:56px">' + DT.fmtShort(c.day) + '</span><div class="grow small"><span class="tag ' + (kinds[c.kind] || '') + '">' + ({ war: '军', court: '朝', diplo: '交', family: '家', exam: '科', edict: '诏', world: '世' }[c.kind] || '事') + '</span>' + esc(c.text) + '</div></div>').join('') + '</div>');
    }
    return { title: '任务与记事', sub: '委托 ' + st.quests.offers.length + ' · 在办 ' + st.quests.active.length + ' · 声望 ' + Math.round(p.renown), html: html.join('') };
  }

  // =========================================================
  // 存档/系统面板
  // =========================================================
  function pSystem(tab) {
    const p = P(), st = S(); tab = tab || 'save';
    const html = [UI.tabs('system', tab, [['save', '存档'], ['cheat', '作弊'], ['guide', '指南']])];
    if (tab === 'save') {
      html.push(UI.sec('本地存档', '自动存档 + 三个手动存档位'));
      const slots = DT.Save.slots();
      html.push('<div class="card">' + slots.map(s => '<div class="li"><div class="grow"><b>' + esc(s.name) + '</b><div class="tiny muted">' + esc(s.meta || '（空）') + '</div></div>' + s.buttons + '</div>').join('') + '</div>');
      html.push(UI.sec('导出与导入', '换设备游玩，或备份你的天下'));
      html.push('<div class="card"><div class="row"><button class="btn sm" data-act="exportSave">导出存档（JSON）</button><button class="btn sm ghost" data-act="importPrompt">导入存档</button></div><div class="tiny muted" style="margin-top:6px">导出文件包含完整世界状态（人物、朝代、外交、家族等），可换设备继续游玩或另存备份；导入支持选择文件、拖拽与粘贴，确认后自动存为自动存档。</div></div>');
      const heirs = (p.children || []).map(id => st.chars[id]).filter(c => c && c.alive);
      html.push(UI.sec('家业传承', '传位与更替'));
      html.push('<div class="card"><div class="small">你现年 ' + p.age + ' 岁。可指定继承人承继家业、爵位、官职与部曲；若寿终之时无嗣，基业将随你而去。</div>' +
        (heirs.length ? '<div class="row" style="margin-top:6px">' + heirs.map(c => '<button class="btn xs" data-act="succeedModal" data-cid="' + c.id + '">传位于 ' + esc(c.name) + '（' + c.age + '岁）</button>').join('') + '</div>' : '<div class="tiny muted" style="margin-top:6px">你尚无子嗣。娶妻纳妾后会有子嗣诞生。</div>') + '</div>');
      html.push(UI.sec('重整河山'));
      html.push('<div class="card"><div class="row"><button class="btn sm ghost" data-act="backToStart">返回开局界面</button><button class="btn sm primary" data-act="newGameConfirm">重开新局</button></div></div>');
    }
    if (tab === 'cheat') {
      const on = !!(st.flags && st.flags.cheat);
      html.push(UI.sec('作弊模式', '自由修改数值 · 仅供娱乐'));
      html.push('<div class="card ' + (on ? 'warm' : '') + '"><div class="row between"><div class="grow"><b>作弊模式：' + (on ? '<span class="c-red">已开启</span>' : '未开启') + '</b>' +
        '<div class="tiny muted" style="margin-top:4px">开启后可自定义银两、粮草、声望、属性、技能、兵种数量等。修改直接写入当前世界，可随时关闭，不影响正常游玩与存档。</div></div>' +
        '<button class="btn sm ' + (on ? 'ghost' : 'primary') + '" data-act="cheatToggle" data-on="' + (on ? '0' : '1') + '">' + (on ? '关闭作弊' : '开启作弊') + '</button></div></div>');
      if (on) {
        const numF = (label, id, v) => '<div class="ch-f"><label>' + label + '</label><input id="' + id + '" class="m-input" type="number" inputmode="numeric" value="' + v + '"></div>';
        html.push(UI.sec('钱粮与身份数值', '修改后点底部「应用修改」'));
        html.push('<div class="card"><div class="ch-grid">' +
          numF('银两', 'ch-money', Math.round(p.money || 0)) + numF('粮草（石）', 'ch-food', Math.floor(p.food || 0)) + numF('声望', 'ch-renown', Math.round(p.renown || 0)) +
          numF('威望', 'ch-prestige', Math.round(p.prestige || 0)) + numF('等级', 'ch-level', p.level || 1) + numF('士气', 'ch-morale', Math.round(p.morale || 0)) +
          numF('生命', 'ch-hp', Math.round(p.hp || 100)) + numF('功勋', 'ch-merit', Math.round(p.merit || 0)) + numF('道义', 'ch-honor', Math.round(p.honor || 0)) +
          numF('统兵规模（部曲上限）', 'ch-cap', DT.sim.partyCap()) +
          '</div><div class="tiny muted" style="margin-top:6px">银两、粮草与各兵种数量均可填至数百万、数亿；统兵规模即部曲上限，设为 200000 即可统领二十万大军而不受超编惩罚。</div></div>');
        html.push(UI.sec('六维属性', '1 – 200'));
        html.push('<div class="card"><div class="ch-grid">' + Object.keys(attrName).map(k => numF(attrName[k], 'ch-attr-' + k, p.attrs[k])).join('') + '</div></div>');
        html.push(UI.sec('六艺技能', '1 – 200'));
        html.push('<div class="card"><div class="ch-grid">' + Object.keys(skillName).map(k => numF(skillName[k], 'ch-skill-' + k, p.skills[k])).join('') + '</div></div>');
        html.push(UI.sec('兵种数量', '0 – 9999999 · 超出部曲上限会拖慢行军、降低士气'));
        html.push('<div class="card"><div class="ch-grid">' + Object.keys(D.TROOPS).map(k => numF(D.TROOPS[k].name, 'ch-troop-' + k, (p.troops && p.troops[k]) || 0)).join('') + '</div>' +
          '<div class="tiny muted" style="margin-top:6px">现有部曲 <b>' + DT.sim.totalTroops(p.troops || {}) + '</b> 人 / 部曲上限 <b>' + DT.sim.partyCap() + '</b> 人</div></div>');
        html.push('<div class="card"><div class="row"><button class="btn sm primary" data-act="cheatApply">应用修改</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="money">银两 +1000</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="food">粮草 +100</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="renown">声望 +100</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="allmax">属性技能全满</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="army">各兵种 +100</button>' +
          '<button class="btn xs" data-act="cheatQuick" data-k="cap">统兵 +10 万</button></div></div>');
      } else {
        html.push('<div class="card muted tiny">作弊模式关闭中。开启后可在本页修改钱粮声望、属性技能与兵种数量；亦可点击上方「开启作弊」随时启用或停用。</div>');
      }
    }
    if (tab === 'guide') {
      html.push(UI.sec('操作指引'));
      html.push('<div class="card small">' +
        '<div class="li"><span class="tag gold">地图</span><div class="grow">拖动移动视角，滚轮/双指缩放；点击城池弹出菜单（前往 / 进入）；点击队伍可交涉或开战。</div></div>' +
        '<div class="li"><span class="tag gold">时间</span><div class="grow">顶栏可暂停（空格）与调速 1×/2×/3×；时间流逝推动世界每日演化。</div></div>' +
        '<div class="li"><span class="tag gold">战斗</span><div class="grow">实时战场：WASD/方向键或左侧摇杆移动，鼠标/触屏点击攻击，右键/格挡键防御，空格暂停；下方阵令：全军冲锋 / 随我冲杀 / 列阵坚守 / 弓弩齐射 / 鸣金撤退。</div></div>' +
        '<div class="li"><span class="tag gold">兵营</span><div class="grow">入城后在「兵营」招募本地兵种、比武夺魁、校场操练、疗伤。</div></div>' +
        '<div class="li"><span class="tag gold">集市</span><div class="grow">买卖粮草与各类货物，低买高卖赚取差价；商队往来亦影响各地物价。</div></div>' +
        '<div class="li"><span class="tag gold">仕途</span><div class="grow">乡试—会试—殿试取功名，朝廷授官；也可从军积功，或据城自立，终至称帝。</div></div>' +
        '<div class="li"><span class="tag gold">朝廷</span><div class="grow">登基后可任免百官、批阅奏折、颁布十二类圣旨、分封藩王、削藩等等。</div></div>' +
        '<div class="li"><span class="tag gold">家族</span><div class="grow">娶正妻、纳侧室、诞育子嗣、联姻世家；子嗣承家业。</div></div>' +
        '<div class="li"><span class="tag gold">外交</span><div class="grow">遣使、馈赠、结盟、联姻、朝贡、互市、宣战、议和、附庸、割地、赔款等。</div></div>' +
        '<div class="li"><span class="tag gold">俘虏</span><div class="grow">战胜可俘获敌将：释放、索赎金、收为己用、迫其成为附庸、扣押人质、政治联姻、索贡、索割城池、处决。不同处置影响声望、道义与列国关系。</div></div>' +
        '<div class="li"><span class="tag gold">开局</span><div class="grow">开局除四种布衣出身外，还可选择「角色开局」：直接以<b>大晏皇帝</b>、八国藩王、朝堂重臣、沙场名将或外邦君主的身份入世，其家族、官爵、部曲与恩怨一并继承。</div></div>' +
        '<div class="li"><span class="tag gold">作弊</span><div class="grow">「存档与设置 → 作弊」可开启作弊模式，自定义银两、粮草、声望、等级、士气、六维属性、六艺技能与各兵种数量（还可一键增补）。</div></div>' +
        '</div>');
      html.push(UI.sec('致谢'));
      html.push('<div class="card tiny muted">本作机制蓝本参考开源游戏 WebBand（AGPL-3.0）之骑砍式玩法结构，世界设定、系统、数值与美术均为原创重写。所有界面与地图地名皆为简体中文。</div>');
    }
    return { title: '存档与设置', sub: st.flags.dynasty + ' · ' + DT.fmtDate(st.dayAbs) + ' · ' + p.name, html: html.join('') };
  }

  // =========================================================
  // 据点面板（入城）
  // =========================================================
  function pSite(sid, tab) {
    const p = P(), st = S(), s = st.sites[sid];
    if (!s) return { title: '据点', sub: '', html: '<div class="card">此地已不可寻。</div>' };
    tab = tab || 'market';
    const owner = st.factions[s.owner];
    const lord = s.lordId ? st.chars[s.lordId] : null;
    const isMine = s.owner === p.faction || s.owner === 'player';
    const here = p.at === s.id && Math.hypot(p.x - s.x, p.y - s.y) < 34;
    const atWar = s.owner !== p.faction && DT.sim.isWar(p.faction, s.owner);
    const town = ['capital', 'zhou', 'jun', 'xian'].includes(s.type);
    const tabs = [['market', '集市']];
    if (town) tabs.push(['camp', '兵营'], ['gov', '官府']);
    else tabs.push(['gov', s.type === 'zhai' ? '山寨' : '村务']);
    tabs.push(['info', '风物']);
    const html = [];
    // 顶部信息
    html.push('<div class="card hi"><div class="row between" style="align-items:flex-start"><div><h4 style="font-size:20px">' + esc(s.name) + ' <span class="tiny muted">' + typeName[s.type] + '</span></h4>' +
      '<div class="tiny muted">' + esc((D.PROVINCES[s.prov] || {}).name || '') + ' · ' + esc(s.cmd) + ' · ' + esc(s.county) + '</div>' +
      '<div>' + (owner ? '<span class="tag" style="background:' + owner.color + ';color:#fff;border-color:rgba(0,0,0,.25)">' + esc(owner.name) + '</span>' : '') + (lord ? '<span class="tag">主官 ' + esc(lord.name) + '</span>' : '') + '</div></div>' +
      '<div class="right"><div class="tiny muted">人口</div><b>' + (s.pop >= 100 ? (s.pop / 100).toFixed(1) + ' 万' : s.pop + ' 千') + '</b></div></div>' +
      '<div class="grid g3" style="margin-top:8px"><div><div class="tiny muted">治安</div><b>' + Math.round(s.security) + '</b>' + U.bar(s.security, 100, s.security < 40 ? 'red' : 'jade') + '</div><div><div class="tiny muted">繁荣</div><b>' + Math.round(s.wealth) + '</b>' + U.bar(s.wealth, 100, '') + '</div><div><div class="tiny muted">守军</div><b>' + DT.sim.totalTroops(s.garrison) + ' 人</b><div class="tiny muted">战力 ' + Math.round(DT.sim.garrisonPower(s)) + '</div></div></div>' +
      (s.siege ? '<div class="tiny c-red" style="margin-top:4px">⚔ 此城正遭围困（' + esc((st.factions[s.siege.by] || {}).name || '') + '军）—— 围城 ' + Math.floor(s.siege.days || 0) + ' 日</div>' : '') +
      (!here ? '<div class="tiny c-red" style="margin-top:4px">你不在城中（相距 ' + Math.round(Math.hypot(p.x - s.x, p.y - s.y)) + ' 里），此处仅可查阅；入城方可交易、招募、理事。</div>' : '') +
      '</div>');
    html.push(UI.tabs('site', tab, tabs));

    // 敌方围城：守城 / 驰援解围
    if (s.siege && DT.sim.isMySite(s)) {
      const sg = s.siege, foe = (st.factions[sg.by] || {}).name || '敌军', q = st.parties.find(x => x.id === sg.partyId);
      const qn = q ? DT.sim.totalTroops(q.troops) : 0, dist = Math.round(Math.hypot(p.x - s.x, p.y - s.y));
      html.push('<div class="card" style="border-color:rgba(214,96,74,.7);background:rgba(120,34,26,.2)">' +
        '<div class="row between" style="align-items:center"><b class="c-red" style="font-family:var(--kai);font-size:16px">⚔ ' + esc(foe) + '围城 · 第 ' + Math.floor(sg.days || 0) + ' 日</b><span class="tiny muted">围城之兵 ' + qn + ' 人 · 守军 ' + DT.sim.totalTroops(s.garrison) + ' 人</span></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + (here ? '你正在城中：可开城迎战，依托城墙与护城河御敌；若你离城，守军将独自面对强敌。' : '此城正被围困，你身在城外（相距 ' + dist + ' 里）：抵近城下后可于城外野战驰援，击退围城之军即可解围。') + '</div>' +
        '<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">' +
        (here ? '<button class="btn sm primary" data-act="defendSite" data-sid="' + s.id + '">开城迎战（守城战）</button>' : (dist <= 80 ? '<button class="btn sm primary" data-act="rescueSite" data-sid="' + s.id + '">驰援解围（城外野战）</button>' : '<button class="btn sm primary" data-act="travelTo" data-sid="' + s.id + '">火速驰援（约 ' + Math.max(1, Math.round(dist / Math.max(1, DT.sim.playerSpeed()))) + ' 日）</button>')) +
        '</div></div>');
    }

    if (tab === 'market') {
      html.push('<div class="card"><div class="row between"><span>你持有：<b class="c-gold">' + U.money(p.money) + '</b></span><span>粮草：<b>' + Math.floor(p.food || 0) + ' 石</b></span><span class="tiny muted">' + (isMine ? '本地行商税归你' : '') + '</span></div></div>');
      html.push('<div class="card" style="padding:4px 8px"><div class="tbl-scroll"><table class="tbl"><thead><tr><th>货物</th><th class="right">库存</th><th class="right">买/卖</th><th class="right">持有</th><th class="right">买卖</th></tr></thead><tbody>' +
        D.GOOD_KEYS.map(gk => {
          const g = D.GOODS[gk], m = s.market[gk], bp = DT.sim.buyPrice(s, gk), sp = DT.sim.sellPrice(s, gk);
          const have = gk === 'grain' ? Math.floor(p.food || 0) : ((p.goods && p.goods[gk]) || 0);
          const dis = !here;
          return '<tr><td><b>' + esc(g.name) + '</b><span class="tiny muted">/' + g.unit + '</span>' + (s.spec === gk ? '<br><span class="tag jade">特产</span>' : '') + '</td>' +
            '<td class="right tiny">' + Math.round(m.stock) + '</td><td class="right tiny"><b>' + bp + '</b><span class="muted">/' + sp + '</span></td><td class="right"><b>' + have + '</b></td>' +
            '<td class="right nowrap"><button class="btn xs" data-act="mktBuy" data-g="' + gk + '" data-n="1" ' + (dis ? 'disabled' : '') + '>买1</button><button class="btn xs" data-act="mktBuy" data-g="' + gk + '" data-n="5" ' + (dis ? 'disabled' : '') + '>买5</button><button class="btn xs" data-act="mktSell" data-g="' + gk + '" data-n="1" ' + (dis ? 'disabled' : '') + '>卖1</button><button class="btn xs" data-act="mktSell" data-g="' + gk + '" data-n="5" ' + (dis ? 'disabled' : '') + '>卖5</button></td></tr>';
        }).join('') + '</tbody></table></div></div>');
      html.push('<div class="tiny muted" style="padding:4px 4px">价格随库存浮动：缺货则贵，货多则贱。产地特产（<b class="c-jade">特产</b>）价钱常低，可贩往他处牟利。购粮直接计入粮草。</div>');
    }

    if (tab === 'camp') {
      if (!town) { html.push('<div class="card muted">' + (s.type === 'zhai' ? '匪寨之中，唯刀与火。' : '村庄没有兵营。') + '</div>'); }
      else {
        // 招募
        const reg = D.PROVINCES[s.prov].region, w = D.TROOP_BY_REGION[reg] || D.TROOP_BY_REGION['中原'];
        const cap = DT.sim.partyCap(), tot = DT.sim.totalTroops(p.troops || {});
        const br = (s.buildings && s.buildings.barracks) || 0;
        const keys = Object.keys(w).filter(k => w[k] > 0 && D.TROOPS[k] && D.TROOPS[k].tier <= 1 + br);
        html.push(UI.sec('招募乡勇', '兵营 ' + br + ' 级 · 可招：' + keys.map(k => D.TROOPS[k].name).join('、')));
        if (!isMine) html.push('<div class="tiny muted" style="padding:0 2px 4px">此地非你所属；仍可于集市之侧募兵，惟价钱略昂（+10%）。</div>');
        html.push('<div class="card">' + keys.map(k => {
          const d = D.TROOPS[k], cost = Math.round(d.cost * (isMine ? 1 : 1.1) * (1 - br * 0.06));
          const dis = !here;
          return '<div class="li"><div class="grow"><b>' + esc(d.name) + '</b> <span class="tiny muted">攻' + d.atk + ' 防' + d.def + ' 血' + d.hp + ' · 日饷 ' + d.wage + '</span><div class="tiny muted">' + esc(d.desc) + '</div></div><div class="right"><div class="tiny c-gold">' + U.money(cost) + '/人</div><div class="row" style="margin-top:2px"><button class="btn xs primary" data-act="recruit" data-k="' + k + '" data-n="1" ' + (dis ? 'disabled' : '') + '>招1</button><button class="btn xs" data-act="recruit" data-k="' + k + '" data-n="5" ' + (dis ? 'disabled' : '') + '>招5</button></div></div></div>';
        }).join('') + '</div>');
        html.push('<div class="tiny muted" style="padding:2px 4px">现有部曲 ' + tot + ' / ' + cap + '。超出上限将拖慢行军、降低士气。兵营等级越高可招越精锐（2 级可招二阶兵，3 级可招三阶兵）。</div>');

        // 比武
        const canArena = ['xian', 'jun', 'zhou', 'capital'].includes(s.type);
        html.push(UI.sec('校场', '比武大会 · 操练 · 疗伤'));
        html.push('<div class="card"><div class="row"><button class="btn sm gold" data-act="arena" data-sid="' + s.id + '" ' + (here && canArena ? '' : 'disabled') + '>参加比武大会（胜者得赏银与声望）</button><button class="btn sm" data-act="drillTroops" ' + (here ? '' : 'disabled') + '>操练（30 两）</button><button class="btn sm jade" data-act="restHeal" ' + (here ? '' : 'disabled') + '>休整疗伤（20 两 · 恢复士卒）</button></div><div class="tiny muted" style="margin-top:4px">比武为一场车轮战，以你与亲随对阵城中好手。久疏战阵者慎入。</div></div>');
      }
    }

    if (tab === 'gov') {
      if (isMine && here) {
        // 治理
        html.push(UI.sec('城主治政', '你为此地之主'));
        const b = s.buildings || {};
        const bDefs = [['market', '市集', '提升交易与税收'], ['barracks', '兵营', '可招更高阶兵种'], ['school', '学宫', '提升治安、科举文风'], ['wall', '城防', '提升守城战力与城防']];
        html.push('<div class="card"><div class="grid g2">' + bDefs.map(([k, nm, ds]) => {
          const lv = b[k] || 0, cost = Math.round(220 * (lv + 1) * (k === 'wall' ? 1.4 : 1));
          return '<div class="li" style="padding:6px 2px"><div class="grow"><b>' + nm + '</b> <span class="tag">' + lv + ' 级</span><div class="tiny muted">' + ds + (lv < 3 ? ' · 升至 ' + (lv + 1) + ' 级需 ' + U.money(cost) : ' · 已满') + '</div></div>' + (lv < 3 ? '<button class="btn xs" data-act="upgradeBuilding" data-b="' + k + '">扩建</button>' : '') + '</div>';
        }).join('') + '</div>' +
          '<div class="row" style="margin-top:6px"><button class="btn sm ' + (s.taxBoost ? 'gold' : '') + '" data-act="toggleTaxBoost">' + (s.taxBoost ? '已加征赋税（繁荣渐损，治安下降）· 点击恢复' : '加征赋税（税收 +25%，繁荣与治安受损）') + '</button></div></div>');

        // 驻军
        const g = s.garrison || {};
        html.push(UI.sec('城防驻军', DT.sim.totalTroops(g) + ' 人'));
        const keys = Object.keys(p.troops || {}).filter(k => p.troops[k] > 0);
        const gkeys = Object.keys(g).filter(k => g[k] > 0);
        const allKs = Array.from(new Set(keys.concat(gkeys)));
        const gn = Math.max(1, Math.round(UI._garN || 5));
        html.push('<div class="card">' +
          '<div class="row" style="align-items:center;gap:6px;flex-wrap:wrap">' +
            '<span class="tiny muted">每次调兵</span><input id="gar-n" type="number" min="1" step="1" value="' + gn + '" class="m-input" style="width:92px;padding:4px 6px"><span class="tiny muted">人</span>' +
            [5, 10, 50, 100, 500].map(n => '<button class="btn xs' + (gn === n ? ' primary' : '') + '" data-act="garSetN" data-n="' + n + '">' + n + '</button>').join('') +
          '</div>' +
          '<div class="tiny muted" style="margin:4px 0 4px">在下方点「入城 / 出城」按此数量调动；「全入 / 全出」一次调完该兵种；数量填大即按现有全部调动。</div>' +
          (allKs.length ? allKs.map(k => '<div class="li" style="padding:5px 0;flex-wrap:wrap;gap:6px"><div class="grow" style="min-width:150px"><b>' + esc(D.TROOPS[k] ? D.TROOPS[k].name : k) + '</b> <span class="tiny muted">随军 ' + ((p.troops || {})[k] || 0) + ' · 驻军 ' + (g[k] || 0) + '</span></div>' +
            '<div class="row" style="gap:4px;flex-wrap:wrap">' +
              '<button class="btn xs" data-act="garTransfer" data-key="' + k + '" data-dir="in" ' + ((p.troops || {})[k] ? '' : 'disabled') + '>入城</button>' +
              '<button class="btn xs ghost" data-act="garTransfer" data-key="' + k + '" data-dir="out" ' + ((g[k] || 0) > 0 ? '' : 'disabled') + '>出城</button>' +
              '<button class="btn xs ghost" data-act="garTransfer" data-key="' + k + '" data-dir="in" data-n="all" ' + ((p.troops || {})[k] ? '' : 'disabled') + '>全入</button>' +
              '<button class="btn xs ghost" data-act="garTransfer" data-key="' + k + '" data-dir="out" data-n="all" ' + ((g[k] || 0) > 0 ? '' : 'disabled') + '>全出</button>' +
            '</div></div>').join('') : '<div class="tiny muted">麾下无兵可调。</div>') +
          '<div class="tiny muted" style="margin-top:6px">守军可保城池不失、御敌于野；敌军围城时，城中守军与你的部曲共同支撑城防。</div></div>');

        // 地方官
        const aps = DT.sim.officeAt(s.id);
        if (aps.length) html.push(UI.sec('属官') + '<div class="card">' + aps.map(a => '<div class="li"><div class="grow"><b>' + esc(a.name) + '</b> · ' + linkChar(a.char) + ' <span class="tiny muted">治' + a.char.attrs.zheng + ' 贪' + Math.round(a.char.corruption || 0) + '</span></div></div>').join('') + '</div>');
      } else if (s.type === 'zhai') {
        html.push(UI.sec('匪寨'));
        html.push('<div class="card"><div class="small">' + esc(s.desc) + '</div><div class="tiny muted" style="margin-top:4px">寨中聚有亡命之徒 ' + DT.sim.totalTroops(s.garrison) + ' 人。若你尚有余力，可兴兵剿匪，既得声望，又安地方。</div>' +
          (here && !isMine ? '<div class="row" style="margin-top:8px"><button class="btn sm primary" data-act="attackSite" data-sid="' + s.id + '">率兵攻寨</button><button class="btn sm ghost" data-act="leaveSite">离去</button></div>' : '') + '</div>');
      } else {
        // 他人城池官府：主官、委托、拜访、攻打/劫掠
        const giver = lord || (DT.sim.officeHolder('taishou', s.id) || DT.sim.officeHolder('xianling', s.id) || DT.sim.officeHolder('zhoumu', s.id));
        html.push(UI.sec('官府', owner ? owner.name : '') + '');
        html.push('<div class="card">' + (giver ? '<div class="row">' + UI.avat(giver, 'sm') + '<div class="grow"><b>' + esc(giver.name) + '</b> <span class="tag">' + esc(giver.post || roleName(giver)) + '</span><div class="tiny muted">' + esc(giver.style || '') + ' · 忠 ' + Math.round(giver.rel || 0) + ' · 情分 ' + Math.round(giver.rel || 0) + '</div></div><button class="btn xs" data-act="visitLord" data-cid="' + giver.id + '" ' + (here ? '' : 'disabled') + '>拜访（10 两 · 增进情分）</button></div>' : '<div class="muted">此地无主官。</div>') +
          '<div class="tiny muted" style="margin-top:6px">此城属 ' + esc(owner ? owner.name : '无主') + '。' + (atWar ? '<b class="c-red">你正与其交战！</b>' : '') + '</div></div>');
        // 本地委托
        const offs = (st.quests.offers || []).filter(q => q.from === s.id || (q.fromName === s.name));
        if (offs.length) {
          html.push(UI.sec('张榜委托'));
          html.push(offs.map(q => '<div class="card"><div class="row between"><b>' + esc(q.title) + '</b><span class="tag">' + esc(q.giver) + '</span></div><div class="small">' + esc(q.desc) + '</div><div class="tiny muted">酬金 ' + U.money(q.reward.money) + ' · 声望 +' + q.reward.renown + ' · 限期 ' + Math.max(0, q.deadline - st.dayAbs) + ' 日</div><button class="btn sm primary" style="margin-top:4px" data-act="acceptQuest" data-qid="' + q.id + '">接取</button></div>').join(''));
        }
        // 敌对行动
        if (here && !isMine && s.type !== 'zhai' && (atWar || !['capital'].includes(s.type))) {
          html.push(UI.sec('兵戎相见'));
          html.push('<div class="card"><div class="row">' +
            (town || s.type === 'guan' ? '<button class="btn sm primary" data-act="attackSite" data-sid="' + s.id + '">' + (atWar ? '攻城' : '攻城（将视为宣战）') + '</button>' : '') +
            (['cun'].includes(s.type) ? '<button class="btn sm primary" data-act="attackSite" data-sid="' + s.id + '">' + (atWar ? '攻占村庄' : '攻占村庄（将视为宣战）') + '</button>' : '') +
            (['cun'].includes(s.type) ? '<button class="btn sm gold" data-act="raidSite" data-sid="' + s.id + '">劫掠村庄（不义之举）</button>' : '') +
            (!atWar ? '<span class="tiny muted">攻城/攻占/劫掠会与 ' + esc(owner ? owner.name : '此地之主') + ' 交恶，视同宣战。</span>' : '') + '</div>' +
            '<div class="tiny muted" style="margin-top:4px">守军 ' + DT.sim.totalTroops(s.garrison) + ' 人 · 战力 ' + Math.round(DT.sim.garrisonPower(s)) + ' · 城防 ' + Math.round(s.def0 + (s.buildings.wall || 0) * 12) + '。</div></div>');
        }
        if (here) html.push('<div class="row" style="margin-top:8px"><button class="btn ghost" data-act="leaveSite">离开此地</button></div>');
      }
    }

    if (tab === 'info') {
      html.push('<div class="card"><div class="lead">' + esc(s.desc) + '</div></div>');
      html.push(UI.sec('风物志'));
      html.push('<div class="card"><div class="grid g2"><div>地形：<b>' + ({ plain: '平原', hill: '丘陵', mount: '山地', water: '水乡', coast: '滨海', steppe: '草原', desert: '大漠', plateau: '高原' }[s.terrain] || s.terrain) + '</b></div><div>特产：<b class="c-jade">' + esc((D.GOODS[s.spec] || { name: '—' }).name) + '</b></div><div>人口：<b>' + s.pop + ' 千</b></div><div>繁荣：<b>' + Math.round(s.wealth) + '</b></div><div>城防：<b>' + Math.round(s.def0 + (s.buildings.wall || 0) * 12) + '</b></div><div>治安：<b>' + Math.round(s.security) + '</b></div></div></div>');
      const gkeys = Object.keys(s.garrison || {}).filter(k => s.garrison[k] > 0);
      html.push(UI.sec('守备') + '<div class="card">' + (gkeys.length ? gkeys.map(k => troopRow(k, s.garrison[k])).join('') : '<div class="muted">无守军</div>') + '</div>');
      if (owner) {
        html.push(UI.sec('所属势力'));
        const d = p.faction === 'dayan' ? DT.sim.dip('dayan', owner.id) : DT.sim.dip(p.faction, owner.id);
        html.push('<div class="card"><div class="row"><span class="fdot" style="background:' + owner.color + '"></span><b>' + esc(owner.name) + '</b> ' + statusTag(d.status) + '<span class="tiny muted">关系 ' + Math.round(d.rel) + '</span></div><div class="tiny muted" style="margin-top:4px">' + esc(owner.desc || '') + '</div></div>');
      }
      html.push('<div class="row" style="margin-top:8px"><button class="btn ghost" data-act="travelTo" data-sid="' + s.id + '">前往此地</button>' + (here ? '<button class="btn ghost" data-act="leaveSite">离开此地</button>' : '') + '</div>');
    }

    return { title: s.name, sub: (D.PROVINCES[s.prov] ? D.PROVINCES[s.prov].name : '') + ' · ' + typeName[s.type] + ' · ' + (owner ? owner.name : '无主'), html: html.join('') };
  }

  // =========================================================
  // 入口
  // =========================================================
  DT.Panels = {
    render(name, arg, tab) {
      if (!DT.S) return { title: '卷宗', sub: '', html: '' };
      switch (name) {
        case 'char': return pChar(tab);
        case 'army': return pArmy(tab);
        case 'family': return pFamily(tab);
        case 'court': return pCourt(tab);
        case 'diplo': return pDiplo(tab);
        case 'quest': return pQuest(tab);
        case 'system': return pSystem(tab);
        case 'site': return pSite(arg, tab);
        default: return { title: '卷宗', sub: '', html: '<div class="card">此卷尚待编修。</div>' };
      }
    },
    // 供其它模块复用的片段
    claimBlock, linkChar, troopRow, charLine,
  };
})(typeof window !== 'undefined' ? window : globalThis);
