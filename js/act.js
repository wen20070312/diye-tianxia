/* ============ 帝业：天下 · 玩家行动（地图交互/面板操作/战斗发起/存档） ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U, UI = DT.UI, sim = DT.sim;
  const P = () => sim.P(), S = () => DT.S, esc = U.esc;
  const A = (DT.Act = {});
  const toast = (t, k) => UI.toast(t, k);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const clamp = U.clamp;
  const refresh = () => UI.refresh();

  // ---------------- 通用小组件 ----------------
  function charOptions(list, sel) {
    return list.map(c => '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '（' + esc(c.post || roleText(c)) + '）</option>').join('');
  }
  function roleText(c) {
    if (!c) return '';
    return ({ emperor: '皇帝', empress: '皇后', consort: '妃嫔', prince: '皇子', princess: '公主', ruler: '国君', general: '将军', official: '官员', follower: '家臣', scholar: '名士', gentry: '世家', child: '子嗣', player: '布衣', late: '故人' }[c.role] || '布衣');
  }
  function siteOptions(list, sel) {
    return list.map(s => '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '（' + esc(s.county || s.name) + ' · 人口' + s.pop + '千）</option>').join('');
  }
  function factionOptions(list, sel, label) {
    return list.map(f => '<option value="' + f.id + '"' + (f.id === sel ? ' selected' : '') + '>' + esc((label ? f.name : f.name)) + '</option>').join('');
  }
  function sel(label, id, inner, hint) {
    return '<div class="frow"><label>' + label + '</label><select id="' + id + '" class="m-select">' + inner + '</select>' + (hint ? '<div class="tiny muted">' + hint + '</div>' : '') + '</div>';
  }
  function num(label, id, val, hint) {
    return '<div class="frow"><label>' + label + '</label><input id="' + id + '" type="number" class="m-input" value="' + val + '">' + (hint ? '<div class="tiny muted">' + hint + '</div>' : '') + '</div>';
  }
  function val(id, def) { const e = document.getElementById(id); return e ? e.value : def; }
  function numVal(id, def) { const e = document.getElementById(id); const n = e ? parseFloat(e.value) : NaN; return isNaN(n) ? def : n; }
  function myFac() { const p = P(); return S().factions[p.faction] || S().factions.dayan; }
  function facOf(id) { return S().factions[id]; }

  // =========================================================
  // 开局
  // =========================================================
  A.pickOrigin = function (ds) {
    UI.startMode = 'origin';
    UI.selOrigin = ds.id;
    const nEl = document.getElementById('st-name'), sEl = document.getElementById('st-surname');
    const nv = nEl ? nEl.value : '', sv = sEl ? sEl.value : '';
    UI.renderStart();
    const n2 = document.getElementById('st-name'), s2 = document.getElementById('st-surname');
    if (n2) n2.value = nv; if (s2) s2.value = sv;
  };
  A.pickMode = function (ds) {
    const nv = val('st-name', ''), sv = val('st-surname', '');
    UI.startMode = ds.mode === 'role' ? 'role' : 'origin';
    if (UI.startMode === 'role' && !UI.selRole) UI.selRole = (D.ROLE_STARTS && D.ROLE_STARTS[0] && D.ROLE_STARTS[0].id) || 'emperor';
    UI.renderStart();
    const n2 = document.getElementById('st-name'), s2 = document.getElementById('st-surname');
    if (n2) n2.value = nv; if (s2) s2.value = sv;
  };
  A.pickRole = function (ds) {
    const nv = val('st-name', ''), sv = val('st-surname', '');
    UI.startMode = 'role'; UI.selRole = ds.id;
    UI.renderStart();
    const n2 = document.getElementById('st-name'), s2 = document.getElementById('st-surname');
    if (n2) n2.value = nv; if (s2) s2.value = sv;
  };
  A.startGame = function () {
    const nm = ((document.getElementById('st-name') || {}).value || '').trim();
    const sur = ((document.getElementById('st-surname') || {}).value || '').trim();
    let full;
    if (nm && sur && !nm.startsWith(sur)) full = sur + nm; else full = nm || (sur ? sur + '郎' : '');
    full = full.replace(/\s+/g, '').slice(0, 6) || '';
    if (UI.startMode === 'role') {
      const id = UI.selRole || (D.ROLE_STARTS[0] && D.ROLE_STARTS[0].id) || 'emperor';
      DT.main.startGame('scholar', full, id);
    } else {
      DT.main.startGame(UI.selOrigin, full || '无名氏');
    }
  };
  A.openLoadFromStart = function () {
    const slots = DT.Save.slots().filter(s => s.exists);
    if (!slots.length) return toast('暂无存档', 'info');
    UI.modal({
      title: '读取存档', body: '<div class="card">' + slots.map(s => '<div class="li"><div class="grow"><b>' + esc(s.name) + '</b><div class="tiny muted">' + esc(s.meta) + '</div></div><button class="btn sm primary" data-act="loadSlot" data-slot="' + s.id + '" data-from-start="1">读取</button></div>').join('') + '</div>',
      acts: [{ label: '关闭', cls: 'ghost' }],
    });
  };

  // =========================================================
  // 面板通用
  // =========================================================
  A.tab = function (ds) { UI.tab = ds.tab; UI.renderPanel(false); };
  A.openPanel = function (ds) { UI.openPanel(ds.panel, null, ds.tab || null); };
  A.familyPanel = function () { UI.openPanel('family'); };

  // 人物档案
  A.charDetail = function (ds) {
    const st = S(), c = st.chars[ds.cid]; if (!c) return;
    const fam = c.familyId ? st.families[c.familyId] : null;
    const fac = c.faction ? st.factions[c.faction] : null;
    const an = { wu: '武力', zhi: '智略', zheng: '治政', mei: '魅力', ti: '体魄', tong: '统率' };
    const sn = { wen: '文才', wu: '武艺', tong: '统兵', zheng: '理政', shang: '商事', wai: '外交' };
    const pn = { amb: '野心', loy: '忠节', greed: '贪婪', courage: '胆略', cunning: '权谋' };
    let bod = '<div class="row" style="align-items:flex-start">' + UI.avat(c, 'lg') + '<div class="grow"><div style="font-family:var(--kai);font-size:20px;font-weight:700">' + esc(c.name) + ' <span class="muted small">字' + esc(c.courtesy || '—') + '</span></div>' +
      '<div class="tiny muted">' + (c.gender === 'female' ? '女' : '男') + ' · ' + c.age + ' 岁' + (c.alive ? '' : ' · <b class="c-red">已故</b>') + ' · ' + esc(c.style || '') + '</div>' +
      '<div style="margin-top:4px">' + (c.title ? '<span class="tag gold">' + esc(c.title) + '</span>' : '') + (c.post ? '<span class="tag">' + esc(c.post) + '</span>' : '') + (fac ? '<span class="tag" style="background:' + fac.color + ';color:#fff">' + esc(fac.name) + '</span>' : '') + (c.rank ? '<span class="tag dark">爵 ' + c.rank + ' 等</span>' : '') + '</div>' +
      '<div class="tiny muted" style="margin-top:4px">' + esc(roleText(c)) + (fam ? ' · 族出 ' + esc(fam.name) : '') + (c.fatherId && st.chars[c.fatherId] ? ' · 父 ' + esc(st.chars[c.fatherId].name) : '') + '</div>' +
      ((c.traits || []).length ? '<div style="margin-top:4px">' + c.traits.map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' : '') + '</div></div>' +
      '<hr class="sep">' +
      '<div class="grid g3"><div>' + Object.keys(an).map(k => '<div class="row between"><span class="muted small">' + an[k] + '</span><b>' + c.attrs[k] + '</b></div>').join('') + '</div>' +
      '<div>' + Object.keys(sn).map(k => '<div class="row between"><span class="muted small">' + sn[k] + '</span><b>' + c.skills[k] + '</b></div>').join('') + '</div>' +
      '<div>' + Object.keys(pn).map(k => '<div class="row between"><span class="muted small">' + pn[k] + '</span><b>' + (c.pers ? c.pers[k] : '—') + '</b></div>').join('') + '</div></div>' +
      '<hr class="sep"><div class="grid g2 small"><div>声望：<b>' + Math.round(c.renown || 0) + '</b></div><div>威望：<b>' + Math.round(c.prestige || 0) + '</b></div><div>功勋：<b>' + Math.round(c.merit || 0) + '</b></div><div>贪墨：<b>' + Math.round(c.corruption || 0) + '</b></div><div>家资：<b>' + U.money(c.wealth || 0) + '</b></div><div>与我情分：<b>' + Math.round(c.rel || 0) + '</b></div></div>';
    if (c.exam && c.exam.rank) bod += '<div class="tiny" style="margin-top:6px">功名：<b class="c-red">' + esc(c.exam.rank) + '</b>（' + c.exam.year + ' 届）</div>';
    if (c.alive && (c.role === 'scholar')) bod += '<div class="tiny muted" style="margin-top:6px">在野贤才，可于「任务 → 访贤」中延请入幕。</div>';
    const acts = [{ label: '关闭', cls: 'ghost' }];
    // 适龄未婚女子可提亲
    if (c.alive && c.gender === 'female' && c.age >= 18 && !c.husbandId && c.familyId !== (P().familyId || 'fam_player')) {
      const type = (P().wives || []).length ? 'concubine' : 'wife';
      const cm = sim.canMarry(c.id, type);
      if (cm.ok) acts.unshift({ label: type === 'wife' ? '迎娶为正妻' : '纳为侧室', cls: 'primary', fn: () => { setTimeout(() => A.marryOpen({ cid: c.id, type }), 30); } });
    }
    UI.modal({ title: '人物档案', body: bod, acts });
  };

  // =========================================================
  // 人物面板动作
  // =========================================================
  A.spendAttr = function (ds) { const r = sim.spendAttr(ds.key); toast(r.msg, r.ok ? 'good' : 'bad'); refresh(); };
  A.spendSkill = function (ds) { const r = sim.spendSkill(ds.key); toast(r.msg, r.ok ? 'good' : 'bad'); refresh(); };
  A.resignOffice = function (ds) {
    const st = S(), p = P(), ap = st.appointments.find(a => a.id === ds.ap); if (!ap) return;
    const c = st.chars[ap.charId], o = D.OFFICES[ap.office];
    UI.confirm('辞官', '确定辞去「' + (o ? o.name : ap.office) + '」之职？辞官后即无此俸禄与权柄。', () => {
      st.appointments = st.appointments.filter(a => a.id !== ap.id);
      if (c && c.post === (o ? o.name : '')) c.post = '';
      if (ap.siteId && st.sites[ap.siteId] && st.sites[ap.siteId].lordId === ap.charId) st.sites[ap.siteId].lordId = null;
      toast('已辞去 ' + (o ? o.name : '官职'), 'info'); refresh();
    }, '辞官');
  };
  A.claimOpen = function (ds) {
    const method = ds.method, p = P();
    if (method === 'found') {
      UI.prompt('祭天称帝', '<div class="small">筑坛告天，建国号，改元建极。国号将昭告天下，藩国与外邦皆闻。</div>', '大' + (p.surname || '新'), (v) => {
        const r = sim.claimEmperor('found', v || ('大' + (p.surname || '新')));
        toast(r.msg, r.ok ? 'gold' : 'bad'); refresh();
      }, '祭天称帝');
    } else if (method === 'coup') {
      UI.confirm('发动政变', '联络宿卫与朝臣，逼宫夺位。事成则君临天下；事泄则朝廷下诏讨逆，你将成为朝廷钦犯。成败系于声望、朝中人望与兵权。<br><b>确定举事？</b>', () => {
        const r = sim.claimEmperor('coup'); toast(r.msg, r.ok ? 'gold' : 'bad'); refresh();
      }, '举事', 'primary');
    } else {
      UI.confirm('入主京师', '你已据洛阳，可于宫阙登基称帝，承继大统，改元建极。', () => {
        const r = sim.claimEmperor('conquer'); toast(r.msg, r.ok ? 'gold' : 'bad'); refresh();
      }, '登基', 'primary');
    }
  };

  // =========================================================
  // 队伍面板动作
  // =========================================================
  A.rewardTroops = function () {
    const p = P(); if (p.money < 60) return toast('银两不足（需 60 两）', 'bad');
    p.money -= 60; p.morale = clamp((p.morale || 0) + 12, 0, 100);
    toast('犒赏三军，士气大振（+12）', 'good'); refresh();
  };
  A.drillTroops = function () {
    const p = P(); if (p.money < 30) return toast('银两不足（需 30 两）', 'bad');
    const t = p.troops || {}; if (!DT.sim.totalTroops(t)) return toast('麾下无兵可操练', 'bad');
    p.money -= 30; p.troopXP = p.troopXP || {};
    for (const k in t) if (t[k] > 0) p.troopXP[k] = (p.troopXP[k] || 0) + 8 + Math.round(t[k] * 0.8);
    toast('校场操练，全军训练点增长', 'good'); refresh();
  };
  A.restHeal = function () {
    const p = P(); if (p.money < 20) return toast('银两不足（需 20 两）', 'bad');
    p.money -= 20; p.hp = Math.min(p.maxHp || 100, (p.hp || 100) + 40);
    sim.healTroops(p.troops || {}, 0.6);
    toast('休整疗伤，士卒伤病渐愈', 'good'); refresh();
  };
  A.upgradeTroop = function (ds) {
    const p = P(), st = S(), k = ds.key, to = ds.to, t = p.troops || {};
    const d = D.TROOPS[k], td = D.TROOPS[to]; if (!d || !td || !t[k]) return;
    if (!d.up || !d.up.includes(to)) return toast('不可如此晋升', 'bad');
    p.troopXP = p.troopXP || {};
    const needPer = 8 * d.tier;
    const xp = p.troopXP[k] || 0;
    const avail = Math.min(t[k], Math.floor(xp / needPer));
    if (avail < 1) return toast(td.name + ' 需更多训练点（每名 ' + needPer + ' 点，现 ' + Math.floor(xp) + '）', 'bad');
    const cost = Math.round(td.cost * 0.5 * avail);
    if (p.money < cost) return toast('银两不足（需 ' + cost + ' 两）', 'bad');
    p.money -= cost; p.troopXP[k] = xp - needPer * avail;
    t[k] -= avail; if (t[k] <= 0) delete t[k];
    t[to] = (t[to] || 0) + avail;
    toast(avail + ' 名' + d.name + ' 晋升为' + td.name + '（花费 ' + cost + ' 两）', 'good'); refresh();
  };

  // 俘虏处置
  A.prisonerOpen = function (ds) {
    const st = S(), c = st.chars[ds.cid]; if (!c) return;
    const opts = sim.prisonerOptions(ds.cid);
    const fs = c.faction && st.factions[c.faction] ? st.factions[c.faction].name : '无主';
    const body = '<div class="row" style="align-items:flex-start">' + UI.avat(c, 'lg') + '<div class="grow"><div style="font-family:var(--kai);font-size:20px;font-weight:700">' + esc(c.name) + ' <span class="muted small">' + c.age + '岁</span></div>' +
      '<div>' + (c.title ? '<span class="tag gold">' + esc(c.title) + '</span>' : '') + (c.post ? '<span class="tag">' + esc(c.post) + '</span>' : '') + '<span class="tag">' + esc(fs) + '</span></div>' +
      '<div class="tiny muted" style="margin-top:4px">武' + c.attrs.wu + ' 智' + c.attrs.zhi + ' 政' + c.attrs.zheng + ' 魅' + c.attrs.mei + ' 统' + c.attrs.tong + ' · 忠节 ' + (c.pers ? c.pers.loy : '—') + ' · 赎金约 ' + U.money(sim.ransomOf(c)) + '</div></div></div>' +
      '<hr class="sep"><div class="tiny muted" style="margin-bottom:4px">如何处置此俘，关乎声望、道义、列国观感与其家族恩怨：</div>' +
      '<div class="grid g2">' + opts.map(o => '<button class="btn ' + (o.id === 'execute' ? 'ghost' : o.id === 'release' ? 'jade' : '') + '" style="flex-direction:column;align-items:flex-start;text-align:left;min-height:56px;white-space:normal" data-act="prisonerDo" data-cid="' + ds.cid + '" data-opt="' + o.id + '" title="' + esc(o.desc) + '"><b>' + esc(o.name) + '</b><span class="tiny muted" style="font-weight:400;white-space:normal">' + esc(o.desc) + '</span></button>').join('') + '</div>';
    UI.modal({ title: '处置俘虏', body, acts: [{ label: '暂不处置', cls: 'ghost' }], wide: true });
  };
  A.prisonerDo = function (ds) {
    const st = S(), cid = ds.cid, opt = ds.opt, c = st.chars[cid]; if (!c) return;
    if (opt === 'execute') {
      UI.confirm('处决 ' + c.name, '明正典刑，以儆效尤。此举将大损道义（−18），其家族视你为死仇，列国亦将侧目。', () => {
        const r = sim.disposePrisoner(cid, 'execute'); toast(r.msg, r.ok ? 'gold' : 'bad'); UI._mc = true; refresh();
      }, '处决', 'primary');
      return;
    }
    if (opt === 'cede' && !ds.site) {
      const sites = Object.values(st.sites).filter(s => s.owner === c.faction);
      if (!sites.length) return toast('其国已无城池可割', 'bad');
      if (sites.length <= 1) return toast('其国仅余一城，断不肯割', 'bad');
      UI.modal({
        title: '索割城池', body: '<div class="small">向 ' + esc(c.name) + ' 之势力索要一城以赎其身。若其拒之，可先继续施压（攻占城池、积攒战功）再议。</div><div class="grid g2" style="margin-top:8px">' + sites.map(s => '<button class="btn sm" data-act="prisonerDo" data-cid="' + cid + '" data-opt="cede" data-site="' + s.id + '">' + esc(s.name) + ' <span class="tiny muted">' + s.pop + '千</span></button>').join('') + '</div>',
        acts: [{ label: '返回', cls: 'ghost', fn: () => { setTimeout(() => A.prisonerOpen({ cid }), 30); } }],
      });
      return;
    }
    UI.closeModal();
    const r = sim.disposePrisoner(cid, opt, { siteId: ds.site });
    toast(r.msg, r.ok ? 'good' : 'bad');
    refresh();
    if (r.ok && P().prisoners && P().prisoners.length && UI.panel === 'army') refresh();
  };

  // =========================================================
  // 家族面板动作
  // =========================================================
  A.marryOpen = function (ds) {
    const st = S(), c = st.chars[ds.cid], p = P(); if (!c) return;
    const type = ds.type || ((p.wives || []).length ? 'concubine' : 'wife');
    const cm = sim.canMarry(c.id, type);
    if (!cm.ok) return toast(cm.msg, 'bad');
    const fam = c.familyId ? st.families[c.familyId] : null;
    const body = '<div class="row" style="align-items:flex-start">' + UI.avat(c, 'lg') + '<div class="grow"><div style="font-family:var(--kai);font-size:20px;font-weight:700">' + esc(c.name) + ' <span class="muted small">' + c.age + '岁</span></div>' +
      '<div class="tiny muted">' + (fam ? esc(fam.name) + '（家望 ' + fam.prestige + '）' : '良家') + ' · ' + (c.faction && st.factions[c.faction] ? esc(st.factions[c.faction].name) : '') + '</div>' +
      '<div class="tiny muted" style="margin-top:4px">容貌 ' + c.attrs.mei + ' · 才智 ' + c.attrs.zhi + ' · 治家 ' + c.attrs.zheng + ' · 情分 ' + Math.round(c.rel || 0) + '</div></div></div>' +
      '<hr class="sep"><div class="small">' + (type === 'wife' ? '聘为<b>正妻</b>（仅一位，主持中馈，所出子女为嫡出）。' : '纳为<b>侧室</b>（至多四位；正妻在堂方可纳妾）。') + '</div>' +
      num('聘礼', 'm-dowry', type === 'wife' ? 120 : 60, '聘礼越厚，越易获允；将从你的银两中扣除。') +
      '<div class="tiny muted">门第越高、关系越疏、两国交恶，则求亲越难。你与世家联姻后可借其声望人脉，并在朝中多一外援。</div>';
    UI.modal({
      title: type === 'wife' ? '迎娶正妻' : '纳侧室', body,
      acts: [{ label: '再议', cls: 'ghost' }, {
        label: '下聘', cls: 'primary', fn: () => {
          const dowry = Math.max(0, Math.round(numVal('m-dowry', 80)));
          const r = sim.marry(c.id, type, dowry);
          toast(r.msg, r.ok ? 'good' : 'bad'); refresh();
        },
      }],
    });
  };
  A.seekScholar = function (ds) {
    const st = S(), p = P(), c = st.chars[ds.cid]; if (!c || !c.alive) return;
    if (p.money < 80) return toast('银两不足（需 80 两）', 'bad');
    p.money -= 80;
    const ch = clamp(0.24 + p.renown / 240 + (p.skills.wai || 0) / 260 + (p.attrs.mei - 50) / 300 + (p.rank || 0) * 0.02, 0.05, 0.9);
    if (Math.random() < ch) {
      const pfid = p.familyId || 'fam_player';
      c.role = 'follower'; c.post = '家臣'; c.faction = p.faction; c.familyId = pfid; c.hidden = false; c.rel = 62;
      c.formerFaction = c.formerFaction || null;
      if (st.families[pfid]) st.families[pfid].members.push(c.id);
      p.renown += 4;
      DT.chronicle('【纳贤】' + p.name + ' 礼聘名士 ' + c.name + ' 入幕', 'world');
      toast(c.name + ' 感君诚意，愿入幕为家臣', 'good');
    } else {
      c.hidden = false;
      toast(c.name + ' 自矜才高，婉言谢绝（礼币已耗）', 'bad');
    }
    refresh();
  };

  // =========================================================
  // 朝廷面板动作
  // =========================================================
  A.acceptQuest = function (ds) { const r = sim.acceptQuest(ds.qid); toast(r.msg, r.ok ? 'good' : 'bad'); refresh(); };
  A.bribeExam = function () {
    const r = sim.bribeExam(120); toast(r.msg, r.ok ? 'gold' : 'bad'); refresh();
  };

  function candidateList(facId, forEnfeoff) {
    const st = S(), p = P();
    return Object.values(st.chars).filter(c => c.alive && c.id !== p.id || (c.id === p.id))
      .filter(c => c.alive && c.role !== 'late')
      .filter(c => {
        if (c.faction === facId) return true;
        if (c.faction === 'player') return true;
        if (c.familyId === 'fam_player') return true;
        if (c.familyId && c.familyId === p.familyId) return true;
        if (c.familyId === 'fam_yan' && facId === 'dayan') return true;
        if (c.role === 'scholar') return true;
        if (c.faction === 'dayan' && (facId === 'dayan')) return true;
        return false;
      })
      .filter(c => !forEnfeoff || ['official', 'general', 'player', 'follower', 'scholar', 'prince', 'ruler', 'gentry', 'commoner'].includes(c.role) || c.post)
      .sort((a, b) => ((b.attrs.zheng + b.skills.zheng + (b.merit || 0)) - (a.attrs.zheng + a.skills.zheng + (a.merit || 0))));
  }
  function ownedSites(facId, types) {
    return Object.values(S().sites).filter(s => s.owner === facId && (!types || types.includes(s.type)));
  }

  A.appointOpen = function (ds) {
    const st = S(), p = P();
    if (p.role !== 'emperor') return toast('非君不可任免百官', 'bad');
    const facId = p.faction, o = D.OFFICES[ds.office]; if (!o) return;
    const cands = candidateList(facId);
    const typeSites = { zhoumu: ['zhou'], cishi: ['zhou'], taishou: ['jun', 'capital'], juncheng: ['jun'], xianling: ['xian'], xiancheng: ['xian'] };
    const sites = o.site ? ownedSites(facId, typeSites[o.key] || ['zhou', 'jun', 'xian', 'capital']) : [];
    let body = '<div class="small"><b>' + esc(o.name) + '</b> <span class="tag">' + D.OFFICE_TYPE_NAME[o.type] + ' · ' + o.grade + ' 品 · 日俸 ' + o.salary + ' 两</span></div><div class="tiny muted" style="margin:4px 0 8px">' + esc(o.desc) + '</div>';
    body += sel('人选', 'ed-char', charOptions(cands), '候选：本朝官员、宗室、家臣与在野贤才。任命令下，原职自动卸任。');
    if (o.site) body += sel('驻地', 'ed-site', sites.length ? siteOptions(sites, ds.site) : '<option value="">（本朝无合适驻地）</option>', '地方官须驻相应等级之城：州牧、刺史驻州城；太守驻郡城；县令驻县城。');
    else body += '<input type="hidden" id="ed-site" value="">';
    UI.modal({
      title: '任免 · ' + o.name, body,
      acts: [{ label: '取消', cls: 'ghost' }, {
        label: '授职', cls: 'primary', fn: () => {
          const cid = val('ed-char'), sid = val('ed-site') || null;
          if (o.site && !sid) { toast('请选择驻地', 'bad'); return false; }
          const ok = sim.assign(o.key, cid, sid, facId);
          if (ok) { const c = st.chars[cid]; toast('已授 ' + c.name + ' 为 ' + o.name + (sid ? '（' + st.sites[sid].name + '）' : ''), 'good'); DT.chronicle('【除授】' + p.name + ' 授 ' + c.name + ' 为 ' + o.name, 'court'); refresh(); }
          else toast('授职失败', 'bad');
        },
      }],
    });
  };

  A.edictOpen = function (ds) {
    const st = S(), p = P(), type = ds.type, def = D.EDICTS[type]; if (!def) return;
    if (p.role !== 'emperor') return toast('非君无诏，需登基方可颁布圣旨', 'bad');
    const facId = p.faction;
    let body = '<div class="small"><b>' + esc(def.name) + '</b> <span class="tag">' + def.days + ' 日生效</span></div><div class="tiny muted" style="margin:4px 0 8px">' + esc(def.desc) + '</div>';
    let fields = '';
    if (type === 'appoint') {
      const cands = candidateList(facId);
      const offs = D.OFFICE_KEYS.map(k => D.OFFICES[k]);
      const sites = ownedSites(facId, ['zhou', 'jun', 'xian', 'capital']);
      body += sel('官职', 'ed-office', offs.map(o => '<option value="' + o.key + '">' + esc(o.name) + '（' + D.OFFICE_TYPE_NAME[o.type] + '·' + o.grade + '品）</option>').join(''));
      body += sel('人选', 'ed-char', charOptions(cands));
      body += sel('驻地', 'ed-site', '<option value="">（京职/不驻地方）</option>' + siteOptions(sites), '若授地方官，请选择驻地；否则可留空。');
    } else if (type === 'enfeoff') {
      body += sel('受封者', 'ed-char', charOptions(candidateList(facId)));
      body += sel('爵位', 'ed-rank', ['公', '侯', '伯', '子', '男', '王'].map(r => '<option value="' + r + '">' + r + '</option>').join(''), '册封爵位，受封者威望、情分大增。王爵位极人臣，慎封。');
    } else if (type === 'reward') {
      body += sel('受赏者', 'ed-char', charOptions(candidateList(facId)));
      body += num('赏银（两）', 'ed-money', 200, '自国库拨付；受赏者情分 +12、功勋 +5。');
    } else if (type === 'campaign') {
      const list = Object.values(st.factions).filter(f => f.id !== facId && f.id !== 'zei' && f.id !== 'player');
      body += sel('讨伐对象', 'ed-fid', factionOptions(list), '传檄天下，正式宣战并号令诸藩出兵。忠顺的藩国会奉诏响应。');
    } else if (type === 'conscript') {
      body += num('征兵总数', 'ed-amount', 120, '分摊至各州郡据点（每处增加相应乡勇守军）。民心稳定 −3。');
    } else if (type === 'taxup' || type === 'taxcut') {
      body += '<div class="quote">' + (type === 'taxup' ? '天下赋税加征二成（税率 ×1.2），国库充盈，然民心 −6。' : '天下赋税减免二成（税率 ×0.8），与民休息，民心 +5。') + '</div>';
    } else if (type === 'enfeoffPrince') {
      const cands = candidateList(facId, true).filter(c => c.role !== 'prince' && c.role !== 'emperor');
      const sites = ownedSites(facId);
      body += sel('受封藩王', 'ed-char', charOptions(cands), '宗室、功臣、将领皆可封王。封地自本朝疆域割出，受封者建藩国，世代镇守。');
      body += sel('封地', 'ed-site', sites.length ? siteOptions(sites) : '<option value="">（无地可封）</option>', '建议留一座州城镇守；封地即其藩国都城。');
      body += '<div class="frow"><label>国号</label><input id="ed-state" class="m-input" maxlength="4" placeholder="如：齐、赵、燕（可留空）"></div>';
    } else if (type === 'cutFief') {
      const vs = Object.values(st.factions).filter(f => f.type === 'vassal' && f.vassalOf === facId);
      body += sel('削藩对象', 'ed-fid', vs.length ? factionOptions(vs) : '<option value="">（无藩国可削）</option>', '收其封地兵权归朝廷。藩王若忠诚不足或自恃兵强，可能称病抗命，甚而举兵反叛！攻前宜先厚植兵威、加恩笼络。');
    } else if (type === 'crown') {
      const ruler = st.chars[st.factions[facId] ? st.factions[facId].rulerId : ''] || p;
      const kids = (ruler.children || []).map(id => st.chars[id]).filter(c => c && c.alive);
      const cands = kids.length ? kids : candidateList(facId).filter(c => c.role !== 'emperor');
      body += sel('皇太子人选', 'ed-char', charOptions(cands), '立储定国本。其他年长且野心勃勃的皇子可能心生不满、暗中结党。');
    } else if (type === 'abdicate') {
      const ruler = st.chars[st.factions[facId] ? st.factions[facId].rulerId : ''] || p;
      const kids = (ruler.children || []).map(id => st.chars[id]).filter(c => c && c.alive && c.id !== p.id);
      const cands = kids.length ? kids : candidateList(facId).filter(c => c.role !== 'emperor' && c.id !== p.id);
      body += sel('嗣君', 'ed-char', cands.length ? charOptions(cands) : '<option value="">（无可禅之人）</option>', '禅位让国，退为太上皇。禅位后你将失去帝位，由新君执掌朝政。');
    }
    UI.modal({
      title: '拟旨 · ' + def.name, body,
      acts: [{ label: '搁笔', cls: 'ghost' }, {
        label: '用玺颁行', cls: 'primary', fn: () => {
          const params = {};
          if (type === 'appoint') { params.office = val('ed-office'); params.charId = val('ed-char'); params.siteId = val('ed-site') || null; }
          else if (type === 'enfeoff') { params.charId = val('ed-char'); params.rank = val('ed-rank'); }
          else if (type === 'reward') { params.charId = val('ed-char'); params.money = Math.max(1, Math.round(numVal('ed-money', 100))); }
          else if (type === 'campaign') { params.faction = val('ed-fid'); if (!params.faction) { toast('请选择讨伐对象', 'bad'); return false; } }
          else if (type === 'conscript') { params.amount = Math.max(10, Math.round(numVal('ed-amount', 120))); }
          else if (type === 'enfeoffPrince') { params.charId = val('ed-char'); params.siteId = val('ed-site'); params.stateName = (val('ed-state') || '').trim(); if (!params.siteId) { toast('无地可封', 'bad'); return false; } }
          else if (type === 'cutFief') { params.faction = val('ed-fid'); if (!params.faction) { toast('无藩国可削', 'bad'); return false; } }
          else if (type === 'crown' || type === 'abdicate') { params.charId = val('ed-char'); if (!params.charId) { toast('请选择人选', 'bad'); return false; } }
          const r = sim.issueEdict(type, params);
          toast(r.msg, r.ok ? 'gold' : 'bad');
          refresh();
          if (!r.ok) return false;
        },
      }],
    });
  };
  A.edictQuick = function (ds) {
    const st = S(), f = st.factions[ds.fid]; if (!f) return;
    UI.confirm('削藩', '颁《削藩诏》收 ' + f.name + ' 封地与兵权。其若不奉诏（忠诚 ' + Math.round(f.loyalty) + '），恐生变乱。<br><b>是否颁诏？</b>', () => {
      const r = sim.issueEdict(ds.type || 'cutFief', { faction: ds.fid });
      toast(r.ok ? '《削藩诏》已颁行，静候结果' : r.msg, r.ok ? 'gold' : 'bad'); refresh();
    }, '颁诏', 'primary');
  };
  A.favorVassal = function (ds) {
    const st = S(), p = P(), f = st.factions[ds.fid]; if (!f) return;
    const fac = st.factions[p.faction] || st.factions.dayan; if (!fac) return;
    if ((fac.treasury || 0) < 300) return toast('国库不足（需 300 两）', 'bad');
    fac.treasury -= 300; f.treasury += 300; f.loyalty = clamp(f.loyalty + 10, 0, 100);
    toast('已赐 ' + f.name + ' 银 300 两，忠诚 +10', 'good');
    DT.chronicle('【加恩】朝廷赐 ' + f.name + ' 银三百两', 'court'); refresh();
  };
  A.handleMemorial = function (ds) {
    const ok = ds.ok === '1' || ds.ok === 1;
    const r = sim.handleMemorial(ds.id, ok);
    toast(r.msg || (ok ? '已准奏' : '已驳回'), r.ok ? (ok ? 'good' : 'info') : 'bad');
    refresh();
  };

  // =========================================================
  // 外交面板动作
  // =========================================================
  A.diploOpen = function (ds) {
    const st = S(), p = P(), me = p.faction, fid = ds.fid, f = st.factions[fid]; if (!f) return;
    const d = sim.dip(me, fid);
    const r = f.rulerId ? st.chars[f.rulerId] : null;
    const pwr = DT.sim.powerFaction(fid), myP = DT.sim.powerFaction(me);
    const acts = [
      ['envoy', '遣使修好', '40 两'], ['gift', '馈赠礼币', ''], ['trade', '开边互市', ''], ['marriage', '两国联姻', ''],
      ['hostage', '索取质子', ''], ['invest', '册封', ''], ['tribute', '输币朝贡', ''], ['alliance', '缔结盟约', ''],
      ['milalliance', '军事同盟', ''], ['peace', '议和', ''], ['truce', '停战', ''], ['coalition', '共同讨伐', ''],
      ['vassalize', '纳为附庸', ''], ['protectorate', '保护国', ''], ['war', '宣战', ''], ['cede', '索取割地', ''],
      ['indemnity', '索取赔款', ''],
    ];
    const btns = acts.map(([key, label, fee]) => {
      const chk = sim.diploCan(me, fid, key);
      return '<button class="btn sm ' + (!chk.ok ? 'ghost' : (key === 'war' ? 'primary' : key === 'alliance' || key === 'peace' ? 'jade' : '')) + '" data-act="dipAct" data-fid="' + fid + '" data-dip="' + key + '" ' + (chk.ok ? '' : 'disabled') + ' title="' + esc(chk.msg) + '">' + label + (fee ? ' <span class="tiny">' + fee + '</span>' : '') + '</button>';
    }).join('');
    const body = '<div class="row" style="align-items:flex-start"><span class="fdot" style="background:' + f.color + ';margin-top:4px"></span><div class="grow"><div style="font-family:var(--kai);font-size:20px;font-weight:700">' + esc(f.name) + ' ' + (d.status === 'war' ? '<span class="tag red">交战</span>' : d.status === 'alliance' ? '<span class="tag jade">同盟</span>' : d.status === 'vassal' ? '<span class="tag blue">藩属</span>' : d.status === 'truce' ? '<span class="tag gold">休战</span>' : d.status === 'tribute' ? '<span class="tag gold">朝贡</span>' : '') + '</div>' +
      '<div class="tiny muted">' + (r ? esc(r.name) + ' · ' + r.age + '岁 · ' : '') + '都城 ' + esc(S().sites[f.capital] ? S().sites[f.capital].name : '—') + ' · ' + esc(({ central: '中原正统', vassal: '藩属', foreign: '外邦', kingdom: '割据' }[f.type] || '势力')) + '</div>' +
      '<div class="tiny muted" style="margin-top:2px">兵势 ' + Math.round(pwr) + ' vs 我方 ' + Math.round(myP) + ' · 关系 ' + Math.round(d.rel) + (d.trade ? ' · 已互市' : '') + (d.marriage ? ' · 联姻×' + d.marriage : '') + '</div><div style="margin-top:4px">' + U.bar(clamp(d.rel, 0, 100), 100, d.rel >= 65 ? 'jade' : d.rel >= 40 ? '' : 'red') + '</div></div></div>' +
      '<hr class="sep"><div class="tiny muted" style="margin-bottom:6px">' + esc(f.desc || '') + '</div><div class="grid g2" style="gap:6px">' + btns + '</div>' +
      '<div class="tiny muted" style="margin-top:8px">提示：关系≥62 可结盟，≥40 可互市；实力达对方 1.6 倍可迫其称臣。和谈成功率随交战时日与我方优势上升；索取割地、赔款亦然。</div>';
    UI.modal({ title: '邦交 · ' + f.name, body, acts: [{ label: '关闭', cls: 'ghost' }], wide: true });
  };
  A.dipAct = function (ds) {
    const p = P(), me = p.faction, fid = ds.fid, act = ds.dip;
    const run = (opt) => {
      UI.closeModal();
      const r = sim.diploAct(me, fid, act, opt || {});
      toast(r.msg, r.ok ? 'good' : 'bad');
      refresh();
    };
    if (act === 'gift') {
      UI.prompt('馈赠礼币', '<div class="small">馈赠 ' + esc(S().factions[fid].name) + ' 金银布帛，以结欢心。每 40 两约增 1 点关系（视你魅力略有浮动）。</div>', '200', v => run({ money: Math.max(20, Math.round(parseFloat(v) || 200)) }), '馈赠');
    } else if (act === 'tribute') {
      UI.prompt('输币朝贡', '<div class="small">向 ' + esc(S().factions[fid].name) + ' 输币朝贡，称臣纳贡，关系 +12。岁币数额自定。</div>', '300', v => run({ money: Math.max(50, Math.round(parseFloat(v) || 300)) }), '朝贡');
    } else if (act === 'indemnity') {
      UI.prompt('索取赔款', '<div class="small">向 ' + esc(S().factions[fid].name) + ' 索取战争赔款。成功率取决于双方兵势与战功。</div>', '500', v => run({ money: Math.max(100, Math.round(parseFloat(v) || 500)) }), '索赔');
    } else if (act === 'coalition') {
      const list = Object.values(S().factions).filter(f => f.id !== me && f.id !== fid && f.id !== 'zei');
      UI.modal({
        title: '共同讨伐 · 选择目标', body: '<div class="grid g2">' + list.map(f => '<button class="btn sm" data-act="dipStage" data-fid="' + fid + '" data-dip="coalition" data-target="' + f.id + '">' + esc(f.name) + '</button>').join('') + '</div>',
        acts: [{ label: '取消', cls: 'ghost' }],
      });
    } else if (act === 'cede') {
      const sites = Object.values(S().sites).filter(s => s.owner === fid);
      if (!sites.length) return toast('对方已无城池', 'bad');
      UI.modal({
        title: '索取割地 · 选择城池', body: '<div class="grid g2">' + sites.map(s => '<button class="btn sm" data-act="dipStage" data-fid="' + fid + '" data-dip="cede" data-site="' + s.id + '">' + esc(s.name) + ' <span class="tiny muted">' + s.pop + '千</span></button>').join('') + '</div>',
        acts: [{ label: '取消', cls: 'ghost' }],
      });
    } else if (act === 'war') {
      UI.confirm('宣战', '确定对 <b>' + esc(S().factions[fid].name) + '</b> 宣战？其盟国可能响应参战；兵连祸结，民生凋敝。', () => run({}), '宣战', 'primary');
    } else if (act === 'peace' || act === 'truce') {
      UI.confirm(act === 'peace' ? '议和' : '停战', '遣使与 <b>' + esc(S().factions[fid].name) + '</b> ' + (act === 'peace' ? '议和罢兵' : '停战休兵') + '。对方是否应允，取决于交战日久、我方兵势与战功。', () => run({}), '遣使', 'jade');
    } else run({});
  };
  A.dipStage = function (ds) {
    const opt = {};
    if (ds.target) opt.target = ds.target;
    if (ds.site) opt.siteId = ds.site;
    UI.closeModal();
    const r = sim.diploAct(P().faction, ds.fid, ds.dip, opt);
    toast(r.msg, r.ok ? 'good' : 'bad'); refresh();
  };

  // =========================================================
  // 地图交互
  // =========================================================
  A.onTap = function (t) {
    const st = S(), p = P(); if (!p || p.captive) return;
    if (t.party) { const q = st.parties.find(x => x.id === t.party); if (q && !q.dead) { partyModal(q); return; } }
    if (t.site && st.sites[t.site]) { siteModal(st.sites[t.site]); return; }
    // 野外点地行军
    p.tx = Math.max(20, Math.min(1580, t.x)); p.ty = Math.max(20, Math.min(980, t.y)); p.at = null;
    UI.updateTop(true);
  };
  A.travelTo = function (ds) {
    const st = S(), p = P(), s = st.sites[ds.sid]; if (!s) return;
    p.tx = s.x; p.ty = s.y; p.at = null; UI.closeModal(); UI.closePanel();
    toast('启程前往 ' + s.name, 'info'); UI.updateTop(true);
  };

  function siteModal(s) {
    const p = P(), st = S();
    const dist = Math.round(Math.hypot(p.x - s.x, p.y - s.y));
    const here = p.at === s.id && dist < 34;
    const owner = st.factions[s.owner];
    const mine = sim.isMySite(s);
    const sg = s.siege;
    let sq = '';
    if (sg) {
      const q = st.parties.find(x => x.id === sg.partyId);
      const foe = (st.factions[sg.by] || {}).name || '敌军';
      sq = '<div class="quote c-red" style="margin-top:8px">⚔ <b>' + esc(foe) + '</b> 正围困此城（第 ' + Math.floor(sg.days || 0) + ' 日' + (q ? ' · 围城之兵 ' + sim.totalTroops(q.troops) + ' 人' : '') + '）' +
        (mine ? (here ? '——可开城迎战，依托城墙御敌。' : '——速往城下，可于城外驰援解围！') : '') + '</div>';
    }
    const body = '<div class="card"><div class="lead">' + esc(s.desc) + '</div><div class="tiny muted" style="margin-top:4px">' + esc((D.PROVINCES[s.prov] || {}).name || '') + ' · ' + esc(({ capital: '京师', zhou: '州城', jun: '郡城', xian: '县城', cun: '村庄', guan: '关隘', gang: '港口', du: '渡口', wai: '王庭', zhai: '匪寨' }[s.type] || '')) + ' · ' + (owner ? esc(owner.name) : '无主') + '</div>' +
      '<div class="grid g3" style="margin-top:6px"><div class="tiny">人口 <b>' + s.pop + '千</b></div><div class="tiny">守军 <b>' + sim.totalTroops(s.garrison) + '</b></div><div class="tiny">与我相距 <b>' + dist + ' 里</b></div></div>' + (here ? '<div class="tag jade" style="margin-top:4px">你正在此地</div>' : '') + sq + '</div>';
    const acts = [{ label: '关闭', cls: 'ghost' }];
    if (mine && sg) {
      if (here) acts.unshift({ label: '开城迎战（守城战）', cls: 'primary', fn: () => A.defendSite({ sid: s.id }) });
      else if (dist <= 80) acts.unshift({ label: '驰援解围（城外野战）', cls: 'primary', fn: () => A.rescueSite({ sid: s.id }) });
    }
    if (!here) acts.push({ label: (mine && sg ? '火速驰援（约 ' : '前往（约 ') + Math.max(1, Math.round(dist / Math.max(1, sim.playerSpeed()))) + ' 日）', cls: 'ghost', fn: () => A.travelTo({ sid: s.id }) });
    if (here && !mine && s.type === 'cun') acts.push({ label: '攻占村庄', cls: 'primary', fn: () => { A.attackSite({ sid: s.id }); return false; } });
    acts.push({ label: here ? (s.type === 'cun' ? '进入村庄' : '入城 / 进寨') : '远程查看', cls: 'primary', fn: () => { UI.openPanel('site', s.id, 'market'); } });
    UI.modal({ title: s.name + (owner ? ' · ' + owner.short : ''), body, acts });
  }
  A.siteEnter = function (sid) { UI.closeModal(); UI.openPanel('site', sid, 'market'); };

  // 队伍遭遇
  function partyLeader(q) {
    if (q.leaderId && S().chars[q.leaderId]) return S().chars[q.leaderId];
    return null;
  }
  function eliteKey(troops) {
    let best = 'militia', bt = 0;
    for (const k in troops) if (troops[k] > 0 && D.TROOPS[k] && D.TROOPS[k].tier > bt) { bt = D.TROOPS[k].tier; best = k; }
    return best;
  }
  function partyModal(q) {
    const st = S(), p = P(); if (q.dead) return;
    const ldr = partyLeader(q), fac = st.factions[q.faction];
    const tot = sim.totalTroops(q.troops), pw = Math.round(sim.power(q.troops));
    const myPw = Math.round(sim.power(p.troops || {}));
    let kindTxt = q.kind === 'bandit' ? '草寇' : q.kind === 'caravan' ? '商队' : '军队';
    const atWar = q.faction !== 'zei' && sim.isWar(p.faction, q.faction);
    const body = '<div class="card"><div class="lead"><b>' + esc(q.name) + '</b> <span class="tag ' + (q.kind === 'bandit' ? 'red' : q.kind === 'caravan' ? 'gold' : atWar ? 'red' : 'blue') + '">' + kindTxt + (atWar ? ' · 交战' : '') + '</span></div>' +
      '<div class="tiny muted">' + (fac ? esc(fac.name) + ' · ' : '') + (ldr ? '为首者 ' + esc(ldr.name) + (ldr.post ? '（' + esc(ldr.post) + '）' : '') : '无名之辈') + '</div>' +
      '<div class="small" style="margin-top:6px">兵力 <b>' + tot + '</b> 人 · 战力 <b>' + pw + '</b>　｜　我军战力 <b>' + myPw + '</b></div><div class="tiny muted">' + esc(sim.troopText(q.troops)) + '</div></div>';
    const acts = [{ label: '离开', cls: 'ghost' }];
    if (q.kind === 'bandit') {
      acts.unshift({ label: '剿灭匪徒', cls: 'primary', fn: () => launchPartyBattle(q, 'bandit') });
    } else if (q.kind === 'caravan') {
      const own = q.faction === p.faction;
      if (!own) {
        acts.unshift({ label: '索取过路钱（损道义）', cls: 'gold', fn: () => shakeCaravan(q) });
        acts.unshift({ label: '劫掠商队（结仇）', cls: 'primary', fn: () => { UI.confirm('劫掠商队', '袭击 ' + esc(q.name) + ' 将大损道义，并与 ' + esc(fac ? fac.name : '其主') + ' 结仇。', () => launchPartyBattle(q, 'field'), '动手', 'primary'); } });
      }
    } else {
      const ldrQ = ldr && ldr.faction !== p.faction;
      acts.unshift({ label: '拜会（赠礼 20 两）', cls: '', fn: () => {
        if (p.money < 20) return toast('银两不足', 'bad');
        p.money -= 20;
        if (ldr) { ldr.rel = clamp((ldr.rel || 0) + ri(3, 7), -100, 100); toast('与 ' + ldr.name + ' 相谈甚欢，情分 +', 'good'); }
        refresh();
      } });
      acts.unshift({ label: '挑战 / 攻击', cls: 'primary', fn: () => {
        if (q.faction === p.faction) return toast('不可攻击本朝军队', 'bad');
        if (!atWar && q.faction !== 'zei') {
          UI.confirm('兴兵相向', '攻击 ' + esc(q.name) + ' 即视同对 <b>' + esc(fac ? fac.name : '') + '</b> 宣战。', () => { sim.declareWar(p.faction, q.faction); launchPartyBattle(q, 'field'); }, '开战', 'primary');
        } else launchPartyBattle(q, 'field');
      } });
    }
    UI.modal({ title: '遭遇 · ' + q.name, body, acts, wide: false });
  }
  function shakeCaravan(q) {
    const st = S(), p = P(), fac = st.factions[q.faction];
    UI.closeModal();
    const ratio = sim.power(p.troops || {}) / Math.max(1, sim.power(q.troops));
    const hush = clamp(0.25 + (ratio - 1) * 0.3 + (p.renown || 0) / 400, 0.05, 0.9);
    if (Math.random() < hush) {
      const m = ri(30, 90) + Math.round(DT.sim.power(q.troops) * 0.4);
      p.money += m; p.honor = (p.honor || 0) - 4;
      if (q.faction !== p.faction) { const d = sim.dip(p.faction, q.faction); d.rel = clamp(d.rel - 8, -100, 100); }
      toast(q.name + ' 畏惧兵威，奉上过路钱 ' + m + ' 两（道义 −4）', 'gold');
    } else {
      toast(q.name + ' 断然拒绝，扬长而去', 'bad');
      if (q.faction !== p.faction) { const d = sim.dip(p.faction, q.faction); d.rel = clamp(d.rel - 3, -100, 100); }
    }
    refresh();
  }

  // =========================================================
  // 战斗发起
  // =========================================================
  function doBattle(o) {
    const p = P();
    UI.closeModal(); UI.closePanel();
    DT.main.enterBattle();
    DT.Battle.start({
      kind: o.kind, title: o.title, allies: Object.assign({}, p.troops || {}), enemies: Object.assign({}, o.enemies || {}),
      enemyLeader: o.enemyLeader || null, allyLeader: o.allyLeader || null, player: true,
      cap: o.cap || 2000, wallHp: o.wallHp || 0, order: 'charge', msg: o.msg || '',
      onEnd: function (res) {
        const ctx = Object.assign({}, o.ctx || {}); ctx.enemyTroops = o.enemies || {};
        let out = { msg: '' };
        try { out = sim.onBattleEnd(ctx, res) || out; } catch (err) { console.error(err); }
        DT.main.exitBattle();
        UI.updateTop(true);
        if (UI.panel) UI.renderPanel(true);
        if (P().captive) { UI._captiveShown = true; A.captivePrompt(); return; }
        // 战报
        const win = res.win;
        const survivors = sim.totalTroops(res.troops || {});
        const foes = sim.totalTroops(res.enemies || {});
        let extra = '';
        if (ctx.kind === 'siege') { const s = S().sites[ctx.siteId]; if (s) extra = win ? '<div class="quote">大功告成！<b>' + esc(s.name) + '</b> 已入你手。</div>' : '<div class="quote c-red">攻城受挫， ' + esc(s.name) + ' 仍在敌手。</div>'; }
        if (ctx.kind === 'raid') { const s = S().sites[ctx.siteId]; if (s) extra = '<div class="tiny muted">劫掠了 ' + esc(s.name) + '，商旅闻风绕道，道义与声名受损。</div>'; }
        if (ctx.kind === 'arena' && win) extra = '<div class="quote">校场夺魁，满座喝彩！</div>';
        const reportBody = '<div class="lead ' + (win ? 'c-jade' : 'c-red') + '" style="font-family:var(--kai);font-size:20px">' + (win ? '我军得胜！' : '我军失利……') + '</div>' +
          '<div class="small" style="margin-top:6px">' + (out.msg ? esc(out.msg) : '') + '</div>' + extra +
          '<div class="grid g2 small" style="margin-top:8px"><div>我军尚存：<b>' + survivors + '</b> 人</div><div>敌军残存：<b>' + foes + '</b> 人</div><div>等级：<b>' + P().level + '</b> 级</div><div>经验：<b>' + Math.floor(P().xp) + '</b></div></div>';
        if (win && S().flags.fallenOffer) A.fallOfferModal(reportBody);
        else UI.modal({ title: win ? '大捷' : '败绩', body: reportBody, acts: [{ label: '收兵回营', cls: 'primary' }] });
      },
    });
  }

  function launchPartyBattle(q, kind, extra) {
    extra = extra || {};
    const p = P(), st = S();
    const ldr = partyLeader(q);
    let ekey = eliteKey(q.troops);
    const enemyLeader = ldr ? { key: ekey, name: ldr.name } : (q.kind === 'bandit' ? { key: ekey, name: q.name + '头目' } : null);
    const ctx = Object.assign({ kind, partyId: q.id, enemyFaction: q.faction, leaderId: q.leaderId || null, renown: kind === 'bandit' ? 5 : 8, merit: kind === 'bandit' ? 4 : 5, captives: [] }, extra);
    if (kind !== 'bandit' && ldr && !ctx.captives.length) ctx.captives.push(ldr.id);
    doBattle({
      kind, title: extra.title || (kind === 'bandit' ? '剿匪' : '野战'), enemies: q.troops, enemyLeader, ctx,
      msg: extra.msg || (q.name + ' 就在眼前，列阵迎敌！'),
    });
  }

  // =========================================================
  // 围城：守城战 / 驰援解围
  // =========================================================
  // 守城：敌军围城时，玩家身在城中，依托城墙开城迎战
  A.defendSite = function (ds) {
    const st = S(), p = P(), s = st.sites[ds.sid || UI.panelArg];
    if (!s || !s.siege) return toast('此城并无围困', 'info');
    if (!sim.isMySite(s)) return toast('并非我方城池', 'bad');
    if (!(p.at === s.id && Math.hypot(p.x - s.x, p.y - s.y) < 40)) return toast('须身在城中方可守城', 'bad');
    const sg = s.siege, q = st.parties.find(x => x.id === sg.partyId);
    if (!q || q.dead || !sim.totalTroops(q.troops)) { s.siege = null; toast('围城之敌已退', 'good'); refresh(); return; }
    const ldr = partyLeader(q);
    const ekey = eliteKey(q.troops);
    const foe = (st.factions[sg.by] || {}).name || '敌军';
    UI.closeModal(); UI.closePanel();
    DT.main.enterBattle();
    DT.Battle.start({
      kind: 'defend', title: '守城 · ' + s.name, allies: Object.assign({}, p.troops || {}), enemies: Object.assign({}, q.troops),
      enemyLeader: { key: ekey, name: ldr ? ldr.name : foe + '主将' }, allyLeader: null, player: true,
      cap: 2000, wallHp: Math.round((s.def0 || 40) * 0.7 + ((s.buildings && s.buildings.wall) || 0) * 40), order: 'charge',
      msg: '守城！依托城墙与护城河，击退围城之军',
      onEnd: function (res) {
        const ctx = { kind: 'defend', siteId: s.id, partyId: q.id, enemyFaction: sg.by, leaderId: ldr ? ldr.id : (q.leaderId || null), enemyTroops: Object.assign({}, q.troops), renown: 10, merit: 8, captives: (ldr && ldr.faction !== p.faction) ? [ldr.id] : [] };
        let out = { msg: '' };
        try { out = sim.onBattleEnd(ctx, res) || out; } catch (err) { console.error(err); }
        DT.main.exitBattle(); UI.updateTop(true); if (UI.panel) UI.renderPanel(true);
        if (P().captive) { UI._captiveShown = true; A.captivePrompt(); return; }
        const win = res.win, survivors = sim.totalTroops(res.troops || {}), foes = sim.totalTroops(res.enemies || {});
        UI.modal({
          title: win ? '守城大捷' : '城破',
          body: '<div class="lead ' + (win ? 'c-jade' : 'c-red') + '" style="font-family:var(--kai);font-size:20px">' + (win ? '众志成城，却敌于城下！' : '城池失守……') + '</div>' +
            '<div class="small" style="margin-top:6px">' + (out.msg ? esc(out.msg) : '') + '</div>' +
            (win ? '<div class="quote">' + esc(s.name) + ' 之围已解，围城之军退去，休整数日方能再犯。</div>' : '') +
            '<div class="grid g2 small" style="margin-top:8px"><div>我军尚存：<b>' + survivors + '</b> 人</div><div>敌军残存：<b>' + foes + '</b> 人</div></div>',
          acts: [{ label: '收兵', cls: 'primary' }],
        });
      },
    });
  };

  // 驰援解围：玩家在城外（抵近城下），以野战击退围城之军
  A.rescueSite = function (ds) {
    const st = S(), p = P(), s = st.sites[ds.sid || UI.panelArg];
    if (!s || !s.siege) return toast('此城并无围困', 'info');
    if (!sim.isMySite(s)) return toast('并非我方城池', 'bad');
    const dist = Math.hypot(p.x - s.x, p.y - s.y);
    if (dist > 80) return toast('须先抵近城下（尚有 ' + Math.round(dist) + ' 里）', 'bad');
    const sg = s.siege, q = st.parties.find(x => x.id === sg.partyId);
    if (!q || q.dead || !sim.totalTroops(q.troops)) { s.siege = null; toast('围城之敌已退', 'good'); refresh(); return; }
    UI.closeModal(); UI.closePanel();
    launchPartyBattle(q, 'field', { rescueSiteId: s.id, title: '解围 · ' + s.name, renown: 12, merit: 10, msg: '驰援 ' + s.name + '，于城外击退围城之军！' });
  };

  // =========================================================
  // 降国处置：玩家尽取其地后，择「受降」或「灭国」
  // =========================================================
  // 弹出「降国待决」弹窗（可附战报内容）；返回 false 以免调用方按钮关闭新弹窗
  A.fallOfferModal = function (extraBody) {
    const st = S(), p = P(), offer = st.flags.fallenOffer;
    if (!offer) return false;
    const f = st.factions[offer.faction];
    if (!f || f.dead || f.type === 'destroyed') { st.flags.fallenOffer = null; return false; }
    const cands = Object.values(st.chars).filter(c => c.alive && c.faction === offer.faction && ['ruler', 'official', 'general', 'prince'].includes(c.role) && c.gender === 'male' && !p.prisoners.includes(c.id));
    const ruler = cands.find(c => c.role === 'ruler') || (st.chars[f.rulerId] && st.chars[f.rulerId].alive ? st.chars[f.rulerId] : null);
    const body = (extraBody || '') +
      '<div class="quote c-red" style="margin-top:8px"><b>' + esc(f.name) + '</b> 疆土已尽数入你之手，' + (ruler ? '国君 <b>' + esc(ruler.name) + '</b> ' : '') + '社稷倾覆在即。其君臣困守孤城，遣使请降——是受其归附、录为臣属，还是绝其宗庙、彻底灭国？</div>' +
      '<div class="tiny muted" style="margin-top:6px">可归降者约 ' + cands.length + ' 人（国君、宗室、文臣、武将）。<b>受降</b>：其君臣入你幕府，可授官任职、为你所用；<b>灭国</b>：宗庙绝祀，其势力自此消亡。</div>';
    UI.modal({
      title: '降国待决 · ' + f.name, body, dismiss: false,
      acts: [
        { label: '受降 · 其君臣为我所用', cls: 'primary', fn: () => A.fallChoice({ f: offer.faction, act: 'surrender' }) },
        { label: '灭国 · 绝其社稷', cls: 'gold', fn: () => A.fallChoice({ f: offer.faction, act: 'destroy' }) },
      ],
    });
    return false;
  };

  A.fallChoice = function (ds) {
    const st = S(), p = P();
    const fname = (st.factions[ds.f] || {}).name || '';
    const r = sim.resolveFallen(ds.f, ds.act);
    UI.updateTop(true); if (UI.panel) UI.renderPanel(true);
    if (!r.ok) { toast(r.msg, 'info'); return false; }
    let body = '<div class="lead ' + (ds.act === 'surrender' ? 'c-jade' : 'c-red') + '" style="font-family:var(--kai);font-size:19px">' + (ds.act === 'surrender' ? '受降 · 举国归附' : '灭国 · 社稷倾覆') + '</div>' +
      '<div class="small" style="margin-top:6px">' + esc(r.msg) + '</div>';
    if (ds.act === 'surrender') {
      if (r.gold > 0) body += '<div class="tiny muted" style="margin-top:4px">并得其府库 ' + r.gold + ' 两。</div>';
      if (r.joined.length) {
        const roleTxt = { ruler: '国君', official: '官员', general: '将领', prince: '宗室' };
        body += '<div class="tiny muted" style="margin-top:8px">归降入幕（' + r.joined.length + ' 人）</div><div class="card" style="margin-top:4px">' +
          r.joined.slice(0, 12).map(j => '<div class="li" style="padding:4px 2px"><b>' + esc(j.name) + '</b> <span class="tiny muted">原' + esc(j.isRuler ? (j.formerTitle || '国君') : (j.formerTitle || roleTxt[j.formerRole] || '臣属')) + ' · ' + (j.post && j.post !== '降臣' ? '授 ' + esc(j.post) : '现为家臣（降臣）') + '</span></div>').join('') +
          (r.joined.length > 12 ? '<div class="tiny muted">……等共 ' + r.joined.length + ' 人</div>' : '') + '</div>';
      }
      if (r.granted.length) body += '<div class="tiny muted" style="margin-top:6px">已授官职：' + r.granted.map(g => esc(g.name) + ' · ' + esc(g.site) + ' ' + esc(g.office)).join('；') + '</div>';
      body += '<div class="quote" style="margin-top:8px">' + (p.role === 'emperor' ? '降臣已入你幕府，可随时于「朝堂 · 百官职官表」改任他职。' : '降臣已入你幕府为家臣（见「家族」页），待你登基称帝后，即可于朝堂授以官职。') + '</div>';
    } else {
      body += '<div class="quote c-red" style="margin-top:8px">' + esc(fname) + ' 宗庙绝祀，社稷自此不存，其地尽归你手。</div>';
    }
    UI.modal({ title: (ds.act === 'surrender' ? '受降 · ' : '灭国 · ') + fname, body, dismiss: false, acts: [{ label: '知道了', cls: 'primary' }] });
    return false;
  };

  function attackSite(s, kind) {
    const st = S(), p = P();
    const here = p.at === s.id && Math.hypot(p.x - s.x, p.y - s.y) < 34;
    if (!here) return toast('须先抵达该地', 'bad');
    if (s.owner === p.faction) return toast('此地已属我方', 'bad');
    const defTroops = Object.assign({}, s.garrison || {});
    if (!sim.totalTroops(defTroops)) defTroops.militia = 6;
    const myPw = Math.round(sim.power(p.troops || {})) + 40;
    const disPw = Math.round(sim.power(defTroops)) + (kind === 'siege' ? 20 : 0);
    const lord = s.lordId ? st.chars[s.lordId] : null;
    const owner = st.factions[s.owner];
    const atWar = s.owner === 'zei' || p.faction === s.owner ? true : sim.isWar(p.faction, s.owner);
    const isCun = s.type === 'cun';
    const title = kind === 'raid' ? '劫掠 ' + s.name : (isCun ? '攻占 ' + s.name : '攻打 ' + s.name);
    const body = '<div class="card"><div class="lead">' + (kind === 'raid' ? '纵兵劫掠村庄，虽可掠得财物，却大损道义，并使 ' + esc(owner ? owner.name : '此地之主') + ' 结仇。' : (isCun ? '兴兵攻取村落，击溃乡勇即可据而有之。村中可战乡勇约 ' + sim.totalTroops(defTroops) + ' 人。' : '兴兵攻城，破门而入者得城。城中尚有守军 ' + sim.totalTroops(defTroops) + ' 人。')) + '</div>' +
      '<div class="grid g2 small" style="margin-top:8px"><div>我军战力：<b>' + myPw + '</b></div><div>敌军战力：<b>' + disPw + '</b></div><div>我军部曲：<b>' + sim.totalTroops(p.troops || {}) + '</b></div><div>守军：<b>' + sim.totalTroops(defTroops) + '</b></div></div>' +
      '<div class="tiny muted" style="margin-top:6px">' + esc(sim.troopText(defTroops)) + '</div>' +
      (!atWar ? '<div class="quote c-red" style="margin-top:8px">你与该势力尚未交战，此举将被视为宣战！</div>' : '') + '</div>';
    UI.modal({
      title, body,
      acts: [{ label: '再议', cls: 'ghost' }, {
        label: atWar ? '开战' : '宣战并开战', cls: 'primary', fn: () => {
          if (!atWar && s.owner !== 'zei' && s.owner !== p.faction) sim.declareWar(p.faction, s.owner);
          if (kind === 'raid') {
            const mil = { militia: Math.max(4, Math.round(s.pop * 0.3)), archer: s.pop > 60 ? 2 : 0 };
            doBattle({ kind: 'raid', title: '劫掠 · ' + s.name, enemies: mil, enemyLeader: null, ctx: { kind: 'raid', siteId: s.id, enemyFaction: s.owner, captives: [] }, msg: '劫掠村舍！击溃乡勇，掠取财货' });
          } else if (isCun) {
            // 村庄无城墙：村口列阵野战，胜则据而有之（结算仍按攻占 kind='siege'）
            const ekey = eliteKey(defTroops);
            doBattle({
              kind: 'field', title: '攻占 · ' + s.name, enemies: defTroops,
              enemyLeader: { key: ekey, name: lord ? lord.name : (s.name + '里正') },
              ctx: { kind: 'siege', siteId: s.id, enemyFaction: s.owner, renown: 10, merit: 8, captives: lord ? [lord.id] : [] },
              msg: '兵临村口——击溃乡勇，据而有之！',
            });
          } else {
            const ekey = eliteKey(defTroops);
            doBattle({
              kind: 'siege', title: '攻城 · ' + s.name, enemies: defTroops,
              enemyLeader: { key: ekey, name: lord ? lord.name : (s.name + '守将') },
              wallHp: Math.round((s.def0 || 40) * 0.7 + ((s.buildings && s.buildings.wall) || 0) * 40),
              ctx: { kind: 'siege', siteId: s.id, enemyFaction: s.owner, renown: 10, merit: 8, captives: lord ? [lord.id] : [] },
              msg: s.name + ' 就在眼前——破门而入，拿下此城！',
            });
          }
        },
      }],
    });
  }

  // =========================================================
  // 据点面板动作
  // =========================================================
  function curSite() { return UI.panel === 'site' ? S().sites[UI.panelArg] : null; }
  function inSite(s) { const p = P(); return s && p.at === s.id && Math.hypot(p.x - s.x, p.y - s.y) < 34; }

  A.mktBuy = function (ds) {
    const s = curSite(); if (!s) return; const p = P();
    if (!inSite(s)) return toast('须身在城中方可交易', 'bad');
    const g = ds.g, n = +ds.n || 1, m = s.market[g]; if (!m) return;
    if (m.stock < n) return toast('库存不足（余 ' + Math.floor(m.stock) + '）', 'bad');
    const cost = Math.round(sim.buyPrice(s, g) * n);
    if ((p.money || 0) < cost) return toast('银两不足（需 ' + cost + ' 两）', 'bad');
    p.money -= cost; m.stock = Math.max(0, m.stock - n);
    if (g === 'grain') p.food = (p.food || 0) + n; else { p.goods = p.goods || {}; p.goods[g] = (p.goods[g] || 0) + n; }
    UI.refresh();
  };
  A.mktSell = function (ds) {
    const s = curSite(); if (!s) return; const p = P();
    if (!inSite(s)) return toast('须身在城中方可交易', 'bad');
    const g = ds.g, n = +ds.n || 1, m = s.market[g]; if (!m) return;
    const have = g === 'grain' ? Math.floor(p.food || 0) : ((p.goods && p.goods[g]) || 0);
    if (have < n) return toast('持有不足（仅 ' + have + '）', 'bad');
    const gain = Math.round(sim.sellPrice(s, g) * n);
    p.money += gain; m.stock = Math.min(m.target * 3.2, m.stock + n);
    if (g === 'grain') p.food = Math.max(0, (p.food || 0) - n); else p.goods[g] = Math.max(0, (p.goods[g] || 0) - n);
    UI.refresh();
  };
  A.recruit = function (ds) {
    const s = curSite(); if (!s) return; const p = P();
    if (!inSite(s)) return toast('须身在城中方可募兵', 'bad');
    const k = ds.k, n = +ds.n || 1, d = D.TROOPS[k]; if (!d) return;
    const reg = D.PROVINCES[s.prov].region, w = D.TROOP_BY_REGION[reg] || {};
    if (!w[k]) return toast('此地不产此兵', 'bad');
    const br = (s.buildings && s.buildings.barracks) || 0;
    if (d.tier > 1 + br) return toast('需兵营等级 ' + (d.tier - 1) + ' 级方可招募' + d.name + '（现 ' + br + ' 级）', 'bad');
    const isMine = s.owner === p.faction || s.owner === 'player';
    const cost = Math.round(d.cost * (isMine ? 1 : 1.1) * (1 - br * 0.06)) * n;
    const tot = sim.totalTroops(p.troops || {}), cap = sim.partyCap();
    if (tot + n > cap) return toast('部曲已满（上限 ' + cap + ' 人，可提升统率或爵位）', 'bad');
    if ((p.money || 0) < cost) return toast('银两不足（需 ' + cost + ' 两）', 'bad');
    p.money -= cost; p.troops = p.troops || {}; p.troops[k] = (p.troops[k] || 0) + n;
    toast('招募' + d.name + ' ×' + n + '（花费 ' + cost + ' 两）', 'good'); UI.refresh();
  };
  A.arena = function (ds) {
    const st = S(), p = P(), s = st.sites[ds.sid || UI.panelArg]; if (!s) return;
    if (!inSite(s)) return toast('须身在城中方可参赛', 'good');
    let en = {};
    if (s.type === 'capital') en = { sword: 2, spear: 1, archer: 2, guard: 1 };
    else if (s.type === 'zhou') en = { sword: 2, spear: 1, archer: 2, cavalry: 1 };
    else if (s.type === 'jun') en = { sword: 2, militia: 1, archer: 2 };
    else en = { militia: 3, archer: 2 };
    doBattle({ kind: 'arena', title: '比武大会 · ' + s.name, enemies: en, enemyLeader: { key: 'sword', name: s.name + '教头' }, ctx: { kind: 'arena' }, msg: '比武大会开始！' });
  };
  A.upgradeBuilding = function (ds) {
    const s = curSite(); if (!s) return; const p = P();
    if (!inSite(s)) return toast('须身在城中', 'bad');
    const b = ds.b, lv = (s.buildings && s.buildings[b]) || 0;
    if (lv >= 3) return toast('已达最高等级', 'bad');
    const cost = Math.round(220 * (lv + 1) * (b === 'wall' ? 1.4 : 1));
    if ((p.money || 0) < cost) return toast('银两不足（需 ' + cost + ' 两）', 'bad');
    p.money -= cost; s.buildings = s.buildings || {}; s.buildings[b] = lv + 1;
    if (b === 'market') s.wealth = Math.min(100, s.wealth + 4);
    if (b === 'school') s.security = Math.min(95, s.security + 5);
    if (b === 'wall') s.def0 = (s.def0 || 0) + 8;
    toast('已扩建' + ({ market: '市集', barracks: '兵营', school: '学宫', wall: '城防' }[b]) + '至 ' + (lv + 1) + ' 级', 'good'); UI.refresh();
  };
  A.toggleTaxBoost = function () {
    const s = curSite(); if (!s) return;
    if (!inSite(s)) return toast('须身在城中', 'bad');
    s.taxBoost = s.taxBoost ? 0 : 1.25;
    if (s.taxBoost) { s.security = Math.max(8, s.security - 5); s.wealth = Math.max(8, s.wealth - 3); }
    toast(s.taxBoost ? '已加征赋税：税收 +25%，民心与繁荣渐损' : '已恢复常赋', s.taxBoost ? 'bad' : 'info'); UI.refresh();
  };
  A.garSetN = function (ds) {
    UI._garN = Math.max(1, Math.round(+ds.n || 5));
    if (UI.panel) UI.renderPanel(true);
  };
  A.garTransfer = function (ds) {
    const s = curSite(); if (!s) return; const p = P();
    if (!inSite(s)) return toast('须身在城中', 'bad');
    const k = ds.key, dir = ds.dir; p.troops = p.troops || {}; s.garrison = s.garrison || {};
    const inp = document.getElementById('gar-n');
    let want;
    if (ds.n === 'all') want = Infinity;
    else if (ds.n != null) want = Math.max(1, Math.round(+ds.n || 5));
    else { const v = inp ? parseInt(inp.value, 10) : NaN; want = (isFinite(v) && v >= 1) ? v : (UI._garN || 5); }
    if (isFinite(want)) UI._garN = Math.max(1, Math.round(want));
    const nm = D.TROOPS[k] ? D.TROOPS[k].name : k;
    if (dir === 'in') {
      const avail = p.troops[k] || 0; if (avail < 1) return toast('随军无此兵', 'bad');
      const n = Math.min(want, avail);
      p.troops[k] -= n; if (p.troops[k] <= 0) delete p.troops[k];
      s.garrison[k] = (s.garrison[k] || 0) + n;
      toast('调入 ' + nm + ' ' + n + ' 人入城驻守', 'good');
    } else {
      const avail = s.garrison[k] || 0; if (avail < 1) return toast('城中无此守军', 'bad');
      const n = Math.min(want, avail);
      s.garrison[k] -= n; if (s.garrison[k] <= 0) delete s.garrison[k];
      p.troops[k] = (p.troops[k] || 0) + n;
      toast('调出 ' + nm + ' ' + n + ' 人随军', 'good');
    }
    UI.refresh();
  };
  A.attackSite = function (ds) { const s = S().sites[ds.sid || UI.panelArg]; if (s) attackSite(s, 'siege'); };
  A.raidSite = function (ds) { const s = S().sites[ds.sid || UI.panelArg]; if (s) attackSite(s, 'raid'); };
  A.leaveSite = function () {
    const p = P(); p.at = null; UI.closePanel();
    toast('离开城池，回到旷野', 'info'); UI.updateTop(true);
  };
  A.visitLord = function (ds) {
    const st = S(), p = P(), c = st.chars[ds.cid]; if (!c) return;
    if ((p.money || 0) < 10) return toast('银两不足（需 10 两）', 'bad');
    p.money -= 10; const g = ri(1, 4);
    c.rel = clamp((c.rel || 0) + g, -100, 100);
    toast('拜会 ' + c.name + '，相谈甚欢（情分 +' + g + '）', 'good'); refresh();
  };

  // =========================================================
  // 被俘处理
  // =========================================================
  A.captivePrompt = function () {
    const p = P(); if (!p.captive) { UI._captiveShown = false; return; }
    const cp = p.captive, byF = S().factions[cp.by];
    const rans = cp.ransom || (100 + Math.round((p.renown || 0) * 2));
    const body = '<div class="lead c-red" style="font-family:var(--kai);font-size:20px">兵败被俘，身陷囹圄</div>' +
      '<p class="small">你为 <b>' + esc(byF ? byF.name : '贼军') + '</b> 所擒，已羁押 <b>' + (cp.days || 0) + '</b> 日。军中无主，旧部星散，声望与士气皆受重创。</p>' +
      '<div class="quote">' + (cp.days >= 7 ? '看押渐松，对方或将在数日后将你释放。' : '或缴赎金脱身，或趁夜越狱（武艺越高越易成功，失败则看守加严）。若不再理会，约十日后对方亦会放你归去，只是颜面尽失。') + '</div>' +
      '<div class="small" style="margin-top:6px">你的银两：<b>' + U.money(p.money) + '</b> · 赎金：<b class="c-red">' + U.money(rans) + '</b></div>';
    UI.modal({
      title: '被俘', body,
      acts: [
        { label: '静候时机', cls: 'ghost', fn: () => { UI._captiveShown = true; } },
        { label: '设法脱身', cls: '', fn: () => {
          const r = sim.escapeCaptive();
          toast(r.msg, r.ok ? 'good' : 'bad');
          if (r.ok) { UI._captiveShown = false; refresh(); return true; }
          return false;
        } },
        { label: '缴纳赎金（' + rans + ' 两）', cls: 'primary', fn: () => {
          const r = sim.payRansom();
          toast(r.msg, r.ok ? 'good' : 'bad');
          if (r.ok) { UI._captiveShown = false; refresh(); return true; }
          return false;
        } },
      ],
    });
  };

  // =========================================================
  // 存档 / 系统
  // =========================================================
  A.saveSlot = function (ds) {
    const r = DT.Save.save(ds.slot);
    toast(r.ok ? '已存入「' + (ds.slot === 'auto' ? '自动存档' : '存档 ' + ds.slot) + '」' : r.msg, r.ok ? 'good' : 'bad');
    if (UI.panel === 'system') UI.renderPanel(true);
  };
  A.loadSlot = function (ds) {
    const fromStart = ds.fromStart === '1';
    UI.closeModal();
    const r = DT.Save.load(ds.slot);
    if (!r.ok) { toast(r.msg || '读档失败', 'bad'); return; }
    toast('已读取存档', 'good');
  };
  A.delSlot = function (ds) {
    UI.confirm('删除存档', '确定删除「存档 ' + ds.slot + '」？此操作不可恢复。', () => {
      DT.Save.del(ds.slot); toast('已删除', 'info');
      if (UI.panel === 'system') UI.renderPanel(true);
    }, '删除');
  };
  A.exportSave = function () { DT.Save.exportFile(); };
  A.importPrompt = function () {
    const MAX = 50 * 1024 * 1024;
    const put = (file) => {
      if (!file) return;
      if (file.size > MAX) { toast('文件过大（超过 50 MB）', 'bad'); return; }
      const rd = new FileReader();
      rd.onload = () => {
        const t = document.getElementById('m-import'); if (t) t.value = String(rd.result || '');
        const tip = document.getElementById('m-import-tip');
        if (tip) tip.innerHTML = '已读取文件：<b>' + esc(file.name) + '</b>（' + Math.max(1, Math.round(file.size / 1024)) + ' KB），点「导入」继续。';
      };
      rd.onerror = () => toast('读取文件失败', 'bad');
      rd.readAsText(file);
    };
    UI.modal({
      title: '导入存档',
      body: '<div class="small">选择先前导出的存档 JSON 文件，或把文件拖到下方框内，也可以直接粘贴内容。</div>' +
        '<div id="m-drop" style="margin-top:8px;padding:14px;border:1px dashed rgba(200,165,100,.5);border-radius:8px;text-align:center" class="small">' +
        '<div>将 .json 存档文件拖到此处</div><div style="margin-top:6px"><input type="file" id="m-import-file" accept=".json,application/json" class="small"></div>' +
        '<div id="m-import-tip" class="tiny muted" style="margin-top:6px">尚未选择文件</div></div>' +
        '<textarea id="m-import" class="m-input" style="height:120px;font-size:12px;letter-spacing:0;margin-top:8px" placeholder="或在此粘贴存档 JSON…"></textarea>',
      acts: [{ label: '取消', cls: 'ghost' }, {
        label: '导入', cls: 'primary', fn: () => {
          const txt = (document.getElementById('m-import') || {}).value || '';
          if (!txt.trim()) { toast('请选择存档文件或粘贴存档内容', 'bad'); return false; }
          const r = DT.Save.parse(txt);
          if (!r.ok) { toast(r.msg || '存档损坏', 'bad'); return false; }
          const running = DT.main.started && DT.S;
          UI.confirm('确认导入', '<div class="small">即将导入以下存档：</div><div class="card" style="margin-top:6px">' + esc(r.meta) + '</div>' +
            '<div class="tiny muted" style="margin-top:6px">' + (running ? '当前进度将被覆盖（可先取消并导出备份）。' : '导入后直接进入游戏。') + '导入的进度会自动存为「自动存档」。</div>', () => {
            const res = DT.Save.importText(txt);
            if (!res.ok) { toast(res.msg || '导入失败', 'bad'); return; }
            DT.Save.save('auto', true);
            toast('导入成功', 'good');
          }, '确认导入', 'primary');
          return false;
        },
      }],
    });
    setTimeout(() => {
      const f = document.getElementById('m-import-file');
      const drop = document.getElementById('m-drop');
      if (f) f.onchange = () => put(f.files && f.files[0]);
      if (drop) {
        drop.ondragover = (e) => { e.preventDefault(); drop.style.background = 'rgba(200,165,100,.12)'; };
        drop.ondragleave = () => { drop.style.background = ''; };
        drop.ondrop = (e) => { e.preventDefault(); drop.style.background = ''; put(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); };
      }
    }, 50);
  };
  A.succeedModal = function (ds) {
    const c = S().chars[ds.cid]; if (!c) return;
    UI.confirm('传位于 ' + c.name, '将家业、爵位、官职与部曲尽数交付 ' + esc(c.name) + '（' + c.age + ' 岁），你自此退隐林泉。是否传位？', () => {
      const r = sim.inheritPlayer(ds.cid);
      toast(r.msg, r.ok ? 'good' : 'bad');
      UI.closePanel(); UI.updateTop(true);
      if (r.ok) {
        UI.modal({ title: '承家', body: '<div class="lead">' + esc(c.name) + ' 继承家业，续写族谱。薪火相传，基业不绝。</div><div class="tiny muted" style="margin-top:6px">你现以 ' + esc(c.name) + ' 之身行走天下；属性、前途与选择，皆在新一代手中。</div>', acts: [{ label: '继往开来', cls: 'primary' }] });
      }
    }, '传位', 'primary');
  };
  A.backToStart = function () {
    UI.confirm('返回开局界面', '当前进度若未存档将会丢失（系统会在返回前自动存档）。', () => { DT.Save.save('auto'); UI.closePanel(); DT.main.toStart(); }, '返回');
  };
  A.newGameConfirm = function () {
    UI.confirm('重开新局', '将舍弃当前世界，另起新局。此操作不可恢复。', () => { DT.Save.save('auto'); UI.closePanel(); DT.main.toStart(); }, '重开', 'primary');
  };

  // =========================================================
  // 作弊模式（设置 → 作弊）
  // =========================================================
  A.cheatToggle = function (ds) {
    const st = S(); if (!st) return;
    st.flags.cheat = ds.on === '1';
    toast(st.flags.cheat ? '作弊模式已开启，可自定义各项数值' : '作弊模式已关闭', st.flags.cheat ? 'gold' : 'info');
    if (UI.panel === 'system') UI.renderPanel(true);
    UI.updateTop(true);
  };
  A.cheatApply = function () {
    const st = S(), p = P(); if (!st || !st.flags.cheat) return toast('请先开启作弊模式', 'bad');
    const get = (id, def) => { const e = document.getElementById(id); const v = e ? parseFloat(e.value) : NaN; return isNaN(v) ? def : v; };
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    p.money = Math.round(cl(get('ch-money', p.money || 0), -999999999, 999999999999999));
    p.food = Math.round(cl(get('ch-food', p.food || 0), 0, 999999999999999));
    p.renown = Math.round(cl(get('ch-renown', p.renown || 0), 0, 999999));
    p.prestige = Math.round(cl(get('ch-prestige', p.prestige || 0), 0, 9999));
    p.level = Math.round(cl(get('ch-level', p.level || 1), 1, 99));
    p.morale = Math.round(cl(get('ch-morale', p.morale || 0), 0, 100));
    const hp = Math.round(cl(get('ch-hp', p.hp || 100), 1, 99999));
    p.maxHp = Math.max(p.maxHp || 100, hp); p.hp = hp;
    p.merit = Math.round(cl(get('ch-merit', p.merit || 0), 0, 999999));
    p.honor = Math.round(cl(get('ch-honor', p.honor || 0), -9999, 9999));
    p.attrs = p.attrs || {}; p.skills = p.skills || {};
    for (const k in p.attrs) p.attrs[k] = Math.round(cl(get('ch-attr-' + k, p.attrs[k]), 1, 200));
    for (const k in p.skills) p.skills[k] = Math.round(cl(get('ch-skill-' + k, p.skills[k]), 1, 200));
    p.troops = p.troops || {};
    for (const k in D.TROOPS) {
      const n = Math.round(cl(get('ch-troop-' + k, p.troops[k] || 0), 0, 9999999));
      if (n > 0) p.troops[k] = n; else delete p.troops[k];
    }
    // 统兵规模：直接设定部曲上限（基础值之外的差额记入 extraCap）
    const capV = Math.round(cl(get('ch-cap', sim.partyCap()), 0, 99999999));
    p.extraCap = Math.max(0, capV - sim.partyCapBase());
    p.inv = Object.assign({}, p.troops);
    p.partyCap = sim.partyCap();
    toast('作弊修改已生效 · 部曲上限 ' + p.partyCap + ' 人', 'gold');
    refresh();
  };
  A.cheatQuick = function (ds) {
    const st = S(), p = P(); if (!st || !st.flags.cheat) return toast('请先开启作弊模式', 'bad');
    if (ds.k === 'money') p.money = (p.money || 0) + 1000;
    else if (ds.k === 'food') p.food = (p.food || 0) + 100;
    else if (ds.k === 'renown') p.renown = (p.renown || 0) + 100;
    else if (ds.k === 'allmax') { for (const k in p.attrs) p.attrs[k] = 99; for (const k in p.skills) p.skills[k] = 99; }
    else if (ds.k === 'army') { p.troops = p.troops || {}; for (const k in D.TROOPS) p.troops[k] = (p.troops[k] || 0) + 100; p.inv = Object.assign({}, p.troops); p.partyCap = sim.partyCap(); }
    else if (ds.k === 'cap') { p.extraCap = (p.extraCap || 0) + 100000; p.partyCap = sim.partyCap(); }
    toast('已生效', 'gold');
    refresh();
  };
})(typeof window !== 'undefined' ? window : globalThis);
