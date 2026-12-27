/* ============ 帝业：天下 · 世界模拟与各系统逻辑 ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U, clamp = U.clamp;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const chance = p => Math.random() < p;

  const W_POW = { militia: 1, spear: 2.2, sword: 2.8, archer: 2.6, crossbow: 4.4, cavalry: 4.2, heavycav: 8.2, guard: 8.6 };

  const P = () => { const s = DT.S; return s.chars[s.pid]; };
  const F = id => DT.S.factions[id] || null;
  const site = id => DT.S.sites[id] || null;
  const k2 = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const totalTroops = t => { let n = 0; if (t) for (const k in t) n += t[k] || 0; return n; };
  const power = t => { let p = 0; if (t) for (const k in t) p += (t[k] || 0) * (W_POW[k] || 1); return p; };
  const troopText = t => { const a = []; for (const k in t) if (t[k] > 0) a.push((D.TROOPS[k] ? D.TROOPS[k].name : k) + '×' + t[k]); return a.length ? a.join(' ') : '无'; };
  const charName = c => c ? c.name : '某人';

  function dip(a, b) {
    const S = DT.S; if (a === b) return { status: 'peace', rel: 100, hostage: [], marriage: 0, trade: true, warScore: 0, since: S.dayAbs };
    const k = k2(a, b);
    if (!S.diplo[k]) S.diplo[k] = { status: 'peace', since: S.dayAbs, rel: 45, hostage: [], marriage: 0, trade: false, warScore: 0, lastWar: 0 };
    return S.diplo[k];
  }
  const isWar = (a, b) => a !== b && dip(a, b).status === 'war';
  const isMySite = s => { const p = P(); return !!s && (s.owner === p.faction || s.lordId === 'player'); };

  function effOf(facId) {
    const S = DT.S, out = {};
    for (const a of S.appointments) {
      if (a.faction !== facId) continue;
      const c = S.chars[a.charId]; if (!c || !c.alive) continue;
      const o = D.OFFICES[a.office]; if (!o || !o.effect) continue;
      const w = 1 - Math.min(0.85, (c.corruption || 0) / 140);
      o.effect.split(',').forEach(p => { const q = p.split(':'); if (q[0] && q[1]) out[q[0]] = (out[q[0]] || 0) + (+q[1]) * w; });
    }
    // 问政于君：皇帝治政影响全国
    const f = S.factions[facId];
    if (f && f.type === 'central' && f.rulerId && S.chars[f.rulerId] && S.chars[f.rulerId].alive) {
      const r = S.chars[f.rulerId];
      out.tax = (out.tax || 0) + (r.attrs.zheng - 60) / 500;
      out.prestige = (out.prestige || 0) + (r.attrs.zheng - 55) / 600;
    }
    return out;
  }

  function appointmentsOf(charId) { return DT.S.appointments.filter(a => a.charId === charId); }
  function officeHolder(office, siteId, faction) {
    const S = DT.S;
    const a = S.appointments.find(x => x.office === office && (x.siteId || null) === (siteId || null) && (!faction || x.faction === faction) && (S.chars[x.charId] || {}).alive !== false);
    return a ? S.chars[a.charId] : null;
  }
  function officeAt(siteId, list) {
    const S = DT.S, out = [];
    for (const a of S.appointments) if (a.siteId === siteId && (!list || list.includes(a.office))) { const c = S.chars[a.charId]; if (c && c.alive) out.push({ office: a.office, name: D.OFFICES[a.office].name, char: c, ap: a }); }
    return out;
  }
  // 任命（移除同职旧任与本人旧职）
  function assign(office, charId, siteId, faction) {
    const S = DT.S, o = D.OFFICES[office], c = S.chars[charId]; if (!o || !c) return false;
    faction = faction || c.faction || 'dayan';
    S.appointments = S.appointments.filter(a => {
      if (a.charId === charId) { const cc = S.chars[a.charId]; if (cc) cc.post = ''; if (a.siteId && S.sites[a.siteId] && S.sites[a.siteId].lordId === charId) S.sites[a.siteId].lordId = null; return false; }
      if (a.office === office && (a.siteId || null) === (siteId || null) && a.faction === faction) return false;
      return true;
    });
    const ap = { id: 'ap' + (S.aseq++), office, charId, siteId: siteId || null, faction, since: S.dayAbs, merit: a2(c), review: 0, warn: 0 };
    S.appointments.push(ap);
    c.post = o.name; if (siteId) c.seat = siteId;
    if (['commoner', 'scholar', 'gentry'].includes(c.role)) c.role = 'official';
    if (siteId && S.sites[siteId] && S.sites[siteId].owner === faction) S.sites[siteId].lordId = charId;
    return true;
  }
  function a2(c) { return c.merit || 0; }
  function dismiss(charId) {
    const S = DT.S, c = S.chars[charId];
    S.appointments = S.appointments.filter(a => { if (a.charId === charId) { if (a.siteId && S.sites[a.siteId] && S.sites[a.siteId].lordId === charId) S.sites[a.siteId].lordId = null; return false; } return true; });
    if (c) c.post = '';
  }

  function garrisonPower(s) { return power(s.garrison); }
  function powerFaction(id) {
    const S = DT.S; let p = 0;
    for (const q of S.parties) if (!q.dead && q.faction === id) p += power(q.troops);
    for (const s of Object.values(S.sites)) if (s.owner === id) p += garrisonPower(s) * 0.55;
    if (id === P().faction && id !== 'dayan') p += power(P().troops);
    return p;
  }
  function playerFaction() { return P().faction; }
  function playerIsEmperor() { const p = P(); return p.role === 'emperor'; }
  function nearSite(x, y, r) {
    const S = DT.S; let best = null, bd = r || 26;
    for (const id in S.sites) { const s = S.sites[id]; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } }
    return best ? best.id : null;
  }

  // ================= 市场 =================
  function price(s, good) {
    const m = s.market[good]; if (!m) return D.GOODS[good].base;
    const ratio = m.stock / Math.max(1, m.target * 1.45);
    const f = clamp(1.38 - 0.82 * ratio, 0.55, 2.0);
    return Math.max(1, Math.round(D.GOODS[good].base * f * 10) / 10);
  }
  function buyPrice(s, good) { return Math.max(1, Math.round(price(s, good) * 1.12)); }
  function sellPrice(s, good) { return Math.max(1, Math.round(price(s, good) * 0.88)); }

  // ================= 时间推进 =================
  function tick(dtSec) {
    const S = DT.S; if (!S || S.paused || S.phase === 'battle' || S.phase === 'over') return;
    const step = dtSec * 0.05 * (S.speed || 1);
    S.dayF += step;
    movePlayer(step);
    moveParties(step);
    let guard = 0;
    while (Math.floor(S.dayF) > S.dayAbs && guard++ < 60) { S.dayAbs++; daily(); }
  }
  function advanceDays(n) {
    const S = DT.S; for (let i = 0; i < n; i++) { S.dayAbs++; S.dayF = S.dayAbs; daily(); }
  }
  function playerSpeed() {
    const p = P(), t = p.troops || {};
    const cav = (t.cavalry || 0) + (t.heavycav || 0), tot = Math.max(1, totalTroops(t));
    let sp = 88 + (p.items && p.items.horse ? 36 : 0) + (cav / tot) * 20;
    if (p.role === 'emperor' || p.role === 'prince') sp += 8;
    const cap = partyCap();
    if (tot > cap) sp *= Math.max(0.6, 1 - (tot - cap) / cap * 0.3);
    return sp;
  }
  function partyCapBase() {
    const p = P();
    return Math.round(20 + (p.attrs.tong || 50) * 0.42 + (p.skills.tong || 0) * 0.12 + (p.rank || 0) * 3 + (p.role === 'emperor' ? 30 : 0));
  }
  function partyCap() { return partyCapBase() + (P().extraCap || 0); }
  function movePlayer(dtDays) {
    const p = P(); if (p.tx == null || p.ty == null) { p.moving = false; return; }
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), dist = playerSpeed() * dtDays;
    if (d <= dist || d < 1.5) {
      p.x = p.tx; p.y = p.ty; p.tx = p.ty = null; p.moving = false; p.at = nearSite(p.x, p.y, 26);
      if (p.at) { const s = site(p.at); DT.tip('抵达 ' + s.name, 'info'); }
    } else { p.x += dx / d * dist; p.y += dy / d * dist; p.moving = true; p.at = nearSite(p.x, p.y, 14); }
  }
  function partySpeed(p) {
    const t = p.troops || {}, tot = Math.max(1, totalTroops(t));
    const cav = (t.cavalry || 0) + (t.heavycav || 0);
    let sp = 46 + (cav / tot) * 24;
    if (p.kind === 'bandit') sp += 10; else if (p.kind === 'caravan') sp = 50; else sp += 6;
    return sp;
  }
  function moveParties(dtDays) {
    const S = DT.S;
    for (const p of S.parties) {
      if (p.dead || p.tx == null || p.ty == null) continue;
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), dist = partySpeed(p) * dtDays;
      if (d <= dist || d < 2) { p.x = p.tx; p.y = p.ty; p.tx = p.ty = null; arriveParty(p); }
      else { p.x += dx / d * dist; p.y += dy / d * dist; }
    }
  }

  // ================= 日常结算 =================
  function daily() {
    const S = DT.S, day = S.dayAbs;
    for (const id in S.chars) { const c = S.chars[id]; if (c.alive) c.age = Math.max(0, Math.floor((day - c.birth) / 360)); }
    economyDaily(); playerDaily(); aiDaily(); courtDaily(); examDaily(); edictDaily(); vassalDaily(); familyDaily(); questDaily(); diploDaily(); partyDaily(); captiveDaily(); emperorDaily(); reviewDaily();
  }

  // ---------- 经济 ----------
  function economyDaily() {
    const S = DT.S;
    for (const id in S.sites) {
      const s = S.sites[id];
      if (s.owner === 'zei') { s.security = clamp(s.security, 10, 50); continue; }
      for (const gk of D.GOOD_KEYS) {
        const m = s.market[gk];
        const prod = (s.spec === gk ? m.target * 0.09 : 0) + m.target * 0.022;
        const consume = m.target * 0.032;
        m.stock = clamp(m.stock + prod - consume + (m.target - m.stock) * 0.03, 0, m.target * 3.5);
        m.stock = Math.round(m.stock * 10) / 10;
      }
      const officers = s.type === 'capital' || s.type === 'zhou' || s.type === 'jun' ? [officeHolder('zhoumu', s.id), officeHolder('taishou', s.id), officeHolder('xianling', s.id)] : [officeHolder('xianling', s.id)];
      let admin = 0, corr = 0, n = 0;
      officers.forEach(c => { if (c && c.alive) { admin += (c.attrs.zheng + c.skills.zheng) / 2; corr += c.corruption || 0; n++; } });
      const adminQ = n ? admin / n : 38;
      const corrQ = n ? corr / n : 10;
      const eff = effOf(s.owner);
      const secTarget = clamp(55 + (adminQ - 50) * 0.35 - corrQ * 0.22 - (s.siege ? 18 : 0) + (eff.order || 0) * 100, 12, 95);
      s.security += (secTarget - s.security) * 0.06;
      const wTarget = clamp(s.wealth0 * (0.72 + s.security / 260) * (0.9 + (eff.build || 0)), 8, 100);
      s.wealth += (wTarget - s.wealth) * 0.012 - (s.siege ? 0.35 : 0);
      if (s.type !== 'cun' && s.type !== 'zhai' && !s.siege) {
        let tax = (s.pop * 0.06 + s.wealth * 0.13) * (0.72 + s.security / 230);
        tax *= (S.factions[s.owner] ? S.factions[s.owner].taxRate : 1) * (1 + (eff.tax || 0));
        tax *= (1 - corrQ / 220);
        if (s.taxBoost) tax *= s.taxBoost;
        const p = P();
        if (s.owner === 'player') p.money += tax;
        else if (s.lordId === 'player') { p.money += tax * 0.22; if (F(s.owner)) F(s.owner).treasury += tax * 0.55; }
        else if (F(s.owner)) F(s.owner).treasury += tax * 0.78;
        if (S.factions[s.owner]) S.factions[s.owner]._tax = (S.factions[s.owner]._tax || 0) + tax;
      }
    }
  }

  // ---------- 玩家日常 ----------
  function playerDaily() {
    const S = DT.S, p = P(); if (!p || !p.alive) return;
    p.age = Math.max(0, Math.floor((S.dayAbs - p.birth) / 360));
    const t = p.troops || {};
    const tot = totalTroops(t);
    let wage = 0; for (const k in t) wage += (t[k] || 0) * (D.TROOPS[k] ? D.TROOPS[k].wage : 0.5);
    p.money -= wage;
    if (p.money < -200) { p.money = -200; p.morale = Math.max(0, p.morale - 8); DT.tip('军饷拖欠，士卒怨声载道', 'bad'); }
    const need = tot * 0.32 + 1;
    p.food = Math.max(0, (p.food || 0) - need);
    if (p.food <= 0.01) { p.morale = Math.max(0, p.morale - 9); if (tot > 2 && chance(0.25)) { desert(t, Math.max(1, Math.round(tot * 0.06))); DT.tip('军中断粮，有士卒逃散！', 'bad'); } }
    // 俸禄与爵位
    let salary = 0;
    for (const a of S.appointments) if (a.charId === p.id) { const o = D.OFFICES[a.office]; if (o) salary += o.salary; }
    salary += D.RANK_STIPEND[p.title] || 0;
    if (salary) p.money += salary;
    if (p.role === 'emperor') p.money += 420;
    else if (p.role === 'prince' && F(p.faction) && F(p.faction).rulerId === p.id) p.money += 280;
    else if (p.role === 'ruler' && F(p.faction) && F(p.faction).rulerId === p.id) p.money += 240;
    // 亲政之君：国库日常岁入（赋税、贡赋与公产），使朝廷财政足以运转
    if (p.role === 'emperor' || p.role === 'prince' || p.role === 'ruler') {
      const rf = F(p.faction);
      if (rf && rf.rulerId === p.id) rf.treasury = Math.min(999999, (rf.treasury || 0) + (p.role === 'emperor' ? 3200 : 1000));
    }
    // 士气与伤势
    const targetM = clamp(56 + (p.food > need * 5 ? 8 : 0) + (p.morale > 0 ? 0 : 0) - (tot > partyCap() ? 10 : 0) + Math.min(10, p.renown / 30), 10, 96);
    p.morale += (targetM - p.morale) * (p.morale > targetM ? 0.25 : 0.08);
    p.morale = clamp(p.morale, 0, 100);
    if (p.morale < 25 && tot > 1 && chance(0.4)) { const lost = Math.max(1, Math.round(tot * (25 - p.morale) / 90)); desert(t, lost); DT.tip('士气低落，' + lost + ' 名士卒逃散', 'bad'); }
    p.hp = Math.min(100, (p.hp || 100) + 8);
    p.partyCap = partyCap();
    if (p.food == null) p.food = 20;
    // 任务地点记录
  }
  function desert(t, n) { const keys = Object.keys(t).filter(k => t[k] > 0); while (n > 0 && keys.length) { const k = keys[Math.floor(Math.random() * keys.length)]; if (t[k] > 0) { t[k]--; n--; } else keys.splice(keys.indexOf(k), 1); if (t[k] === 0) keys.splice(keys.indexOf(k), 1); } for (const k in t) if (t[k] <= 0) delete t[k]; }

  function healTroops(t, frac) { for (const k in t) { if (t[k] > 0) { const back = Math.round(t[k] * frac * 0.25); t[k] += back; } } }

  // ---------- AI 势力日常 ----------
  function aiDaily() {
    const S = DT.S;
    for (const id in S.factions) {
      const f = S.factions[id]; if (id === 'zei' || f.type === 'player') continue;
      // 薪饷与稳定
      let upkeep = 0;
      for (const p of S.parties) if (!p.dead && p.faction === id) { for (const k in p.troops) upkeep += (p.troops[k] || 0) * (D.TROOPS[k] ? D.TROOPS[k].wage : 0.5); }
      for (const a of S.appointments) if (a.faction === id) { const o = D.OFFICES[a.office]; if (o) upkeep += o.salary * 0.2; }
      for (const a of S.appointments) if (a.faction === id) { const c = S.chars[a.charId]; if (c && c.alive) f.treasury -= (c.corruption || 0) * 0.25; }
      f.treasury -= upkeep;
      if (f.treasury < 0) { f.treasury = Math.max(-8000, f.treasury); f.stability -= 0.4; }
      let wars = 0; for (const o of Object.keys(S.factions)) if (o !== id && isWar(id, o)) wars++;
      const ruler = S.chars[f.rulerId];
      const rq = ruler && ruler.alive ? ruler.attrs.zheng : 50;
      const eff = effOf(id);
      const tgt = clamp(56 + (rq - 50) * 0.35 + (f.prestige - 50) * 0.18 + (f.treasury > 500 ? 6 : -10) - wars * 7 - (f.taxRate - 1) * 28 + (eff.order || 0) * 80, 8, 96);
      f.stability += (tgt - f.stability) * 0.05;
      f.prestige = clamp(f.prestige + (f.stability > 60 ? 0.03 : -0.04) - wars * 0.02, 10, 100);
      f._tax = 0;
      // 藩国朝贡 / 玩家为臣的俸禄由 playerDaily
    }
  }

  // ---------- 朝政：官员贪腐、考课 ----------
  function courtDaily() {
    const S = DT.S;
    for (const a of S.appointments) {
      const c = S.chars[a.charId]; if (!c || !c.alive) continue;
      const f = S.factions[a.faction];
      const eff = effOf(a.faction);
      let d = ((c.pers.greed || 40) - 42) * 0.004 + ((f && f.stability < 45) ? 0.04 : 0) - (eff.corrupt ? 0.05 : 0);
      if (c.role === 'emperor') d = 0;
      c.corruption = clamp((c.corruption || 0) + d, 0, 100);
      if (a.faction === 'dayan') c.merit = (c.merit || 0) + (c.attrs.zheng > 60 ? 0.12 : 0.05);
    }
  }
  function reviewDaily() {
    const S = DT.S;
    if (S.dayAbs % 90 !== 45) return;
    const list = S.appointments.slice();
    for (const a of list) {
      if (!S.appointments.includes(a)) continue;
      const c = S.chars[a.charId]; if (!c || !c.alive) continue;
      const o = D.OFFICES[a.office]; if (!o) continue;
      const score = clamp(50 + (c.attrs.zhi + (c.skills.zheng || 0)) * 0.22 + (c.merit || 0) * 0.1 - (c.corruption || 0) * 0.5 + rnd(-10, 10), 0, 100);
      a.review = Math.round(score);
      if (score < 28) {
        S.appointments = S.appointments.filter(x => x !== a);
        c.post = ''; if (a.siteId && S.sites[a.siteId] && S.sites[a.siteId].lordId === c.id) S.sites[a.siteId].lordId = null;
        c.rel -= 4;
        DT.chronicle('【考课】' + c.name + ' 考课下下，罢' + o.name + '之职', 'court');
        if (a.faction === 'dayan') S.inbox.push({ day: S.dayAbs, text: '考课：' + c.name + ' 被罢' + o.name, kind: 'court' });
      } else if (score > 84) { c.prestige += 4; c.merit += 6; c.rel += 2; }
      c.merit = Math.max(0, (c.merit || 0) - 1.5);
    }
    // 弹劾贪墨
    const bad = S.appointments.map(a => ({ a, c: S.chars[a.charId] })).filter(x => x.c && x.c.alive && (x.c.corruption || 0) > 66 && x.a.faction === 'dayan');
    if (bad.length && chance(0.7)) {
      const t = bad[Math.floor(Math.random() * bad.length)];
      if (S.chars[S.factions.dayan.rulerId] === P() && P().role === 'emperor') addMemorial('impeach', '弹劾 ' + t.c.name, '御史台奏：' + t.c.name + '贪墨 ' + Math.round(t.c.corruption) + ' 分，请交部议处。', { charId: t.c.id }, t.c);
      else if (chance(0.5)) { dismiss(t.c.id); t.c.rel -= 8; DT.chronicle('【弹劾】' + t.c.name + '贪墨被劾，罢职归里', 'court'); }
    }
  }

  // ---------- 玩家被俘 ----------
  function captiveDaily() {
    const S = DT.S, p = P();
    if (!p.captive) return;
    const cp = p.captive; cp.days = (cp.days || 0) + 1;
    if (cp.days >= 10) { releaseCaptive(); }
  }
  function releaseCaptive() {
    const S = DT.S, p = P(); if (!p.captive) return;
    const by = p.captive.by; const home = nearestOwnSite();
    p.captive = null; p.money = Math.max(0, p.money - (p.captive ? 0 : 0));
    if (home) { p.x = home.x; p.y = home.y; p.at = home.id; }
    p.tx = p.ty = null; p.hp = 60; p.morale = Math.max(10, p.morale - 10);
    DT.tip('你已获释', 'info');
    DT.chronicle('【江湖】' + p.name + '自' + ((F(by) || {}).name || '贼营') + '脱身而归', 'world');
  }
  function nearestOwnSite() {
    const S = DT.S, p = P(); let best = null, bd = 1e9;
    for (const s of Object.values(S.sites)) { if (s.owner === p.faction || s.owner === 'dayan' || s.owner === 'player') { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = s; } } }
    return best || S.sites.luoyang;
  }
  function payRansom() {
    const p = P(); if (!p.captive) return { ok: false, msg: '未被俘' };
    const cost = p.captive.ransom || (100 + Math.round(p.renown * 2));
    if (p.money < cost) return { ok: false, msg: '银两不足（需 ' + cost + ' 两）' };
    p.money -= cost; releaseCaptive(); return { ok: true, msg: '已付赎金 ' + cost + ' 两获释' };
  }
  function escapeCaptive() {
    const p = P(); if (!p.captive) return { ok: false };
    const ch = 0.3 + (p.attrs.wu - 50) / 250 + (p.skills.wu || 0) / 400;
    if (chance(ch)) { releaseCaptive(); p.money = Math.round(p.money * 0.7); return { ok: true, msg: '趁夜逃脱，散落些银两' }; }
    p.captive.days += 2; return { ok: false, msg: '越狱失败，看守加严' };
  }

  // ================= 外交 =================
  function declareWar(a, b) {
    const S = DT.S; if (a === b) return;
    const d = dip(a, b); if (d.status === 'war') return;
    if (d.status === 'vassal') return;
    d.status = 'war'; d.since = S.dayAbs; d.warScore = 0; d.lastWar = S.dayAbs; d.rel = Math.min(d.rel, 12); d.dur = 0;
    const fa = F(a), fb = F(b);
    DT.chronicle('【战事】' + fa.name + ' 对 ' + fb.name + ' 宣战', 'war');
    if (a === 'player' || b === 'player' || a === P().faction || b === P().faction) DT.tip((a === P().faction ? fb.name : fa.name) + ' 向我方宣战！', 'bad');
    // 同盟响应
    for (const x of [a, b]) {
      const enemy = x === a ? b : a;
      for (const y of Object.keys(S.factions)) {
        if (y === x || y === enemy || y === 'zei') continue;
        const dx = dip(x, y);
        if (dx.status === 'alliance' && !isWar(y, enemy) && chance(0.6)) declareWar(y, enemy);
      }
    }
  }
  function makePeace(a, b, rel) {
    const S = DT.S, d = dip(a, b);
    d.status = 'peace'; d.since = S.dayAbs; d.rel = rel != null ? rel : 32; d.warScore = 0;
    DT.chronicle('【和议】' + F(a).name + ' 与 ' + F(b).name + ' 罢兵言和', 'diplo');
    if (a === P().faction || b === P().faction) DT.tip('与' + (a === P().faction ? F(b).name : F(a).name) + ' 达成和议', 'good');
  }
  function warTargets(fac) { return Object.keys(DT.S.factions).filter(x => x !== fac && isWar(fac, x)); }

  function diploDaily() {
    const S = DT.S;
    const ids = Object.keys(S.factions).filter(k => k !== 'zei' && k !== 'player' || (k === 'player' && P().faction === 'player' && Object.values(S.sites).some(s => s.owner === 'player')));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j], d = dip(a, b);
      if (d.status === 'vassal' || d.status === 'tribute' || d.status === 'alliance') continue;
      if (d.status === 'truce' && S.dayAbs - d.since > 45) d.status = 'peace';
      const fa = F(a), fb = F(b); if (!fa || !fb) continue;
      if (d.status === 'war') {
        d.dur = (d.dur || 0) + 1;
        if (d.dur > 38 && chance(0.016 + d.dur * 0.0005)) {
          // 双方厌战求和
          if (a !== P().faction && b !== P().faction) makePeace(a, b);
          else if (chance(0.4)) makePeace(a, b);
        }
      } else {
        // AI 宣战（非玩家势力之间，或对已建国的玩家；藩王/外邦君主亲政后，其本国有决断之权）
        const hp2 = P();
        const holds = x => x === hp2.faction && ['emperor', 'prince', 'ruler', 'player'].includes(hp2.role);
        const aP = holds(a), bP = holds(b);
        if ((aP || bP) && hp2.role !== 'emperor') continue;
        const pa = powerFaction(a), pb = powerFaction(b);
        const ratio = pa / Math.max(1, pb), ratioB = pb / Math.max(1, pa);
        const ma = fa.type === 'vassal', mb = fb.type === 'vassal';
        if (ma || mb) continue; // 藩国不互相开战（藩国叛乱、朝贡、同盟亦不互攻）
        const isCen = (x) => x === 'dayan';
        if (d.rel < 34 && S.dayAbs - d.lastWar > 150 && d.status === 'peace') {
          // 强凌弱、积怨已久的势力开战：大晏对叛离的割据之国用兵更积极
          const ra = isCen(a) ? ratio : ratioB, targetCen = isCen(a) || isCen(b);
          if ((!isCen(a) && ratio > 1.38 && chance(targetCen ? 0.02 : 0.011)) || (!isCen(b) && ratioB > 1.38 && chance(targetCen ? 0.02 : 0.011)) || (d.rel < 10 && chance(0.004))) declareWar(a, b);
        } else if (d.rel > 72 && S.dayAbs - d.since > 90 && chance(0.004) && d.status === 'peace') {
          d.status = 'alliance'; d.since = S.dayAbs; d.rel = Math.min(100, d.rel + 8);
          DT.chronicle('【盟约】' + fa.name + ' 与 ' + fb.name + ' 结为盟好', 'diplo');
        } else if (d.rel > 58 && !d.trade && chance(0.01)) { d.trade = true; }
      }
    }
  }

  // 外交动作（供玩家/AI）
  function diploCan(from, to, act) {
    const S = DT.S, a = F(from), b = F(to); if (!a || !b || from === to) return { ok: false, msg: '无效对象' };
    const d = dip(from, to);
    if (to === 'zei' || from === 'zei') return { ok: false, msg: '草莽贼寇，无邦交可言' };
    const st = d.status;
    if (act === 'envoy') return { ok: true, msg: '遣使修好' };
    if (act === 'gift') return { ok: true, msg: '馈赠礼币' };
    if (act === 'war') return st === 'war' ? { ok: false, msg: '已在交战' } : st === 'vassal' ? { ok: false, msg: '藩国不可轻言战事' } : { ok: true, msg: '宣战' };
    if (act === 'peace') return st === 'war' ? { ok: true, msg: '和谈' } : { ok: false, msg: '并未交战' };
    if (act === 'truce') return st === 'war' ? { ok: true, msg: '停战' } : { ok: false, msg: '并未交战' };
    if (act === 'alliance') return (st === 'peace' && d.rel >= 62) ? { ok: true, msg: '结盟' } : { ok: false, msg: st === 'war' ? '敌国不可结盟' : '关系不足（需 62）' };
    if (act === 'milalliance') return ((st === 'peace' || st === 'alliance') && d.rel >= 48) ? { ok: true, msg: '军事同盟' } : { ok: false, msg: '关系不足（需 48）' };
    if (act === 'tribute') return (st === 'peace' || st === 'truce' || st === 'tribute') ? { ok: true, msg: '朝贡' } : { ok: false, msg: '战时不可朝贡' };
    if (act === 'trade') return (st !== 'war' && d.rel >= 40) ? { ok: true, msg: '互市' } : { ok: false, msg: '关系不足（需 40）' };
    if (act === 'marriage') return st !== 'war' ? { ok: true, msg: '联姻' } : { ok: false, msg: '敌国不可联姻' };
    if (act === 'hostage') return { ok: true, msg: '质子' };
    if (act === 'vassalize') return (st !== 'war' && st !== 'vassal' && powerFaction(from) > powerFaction(to) * 1.6) ? { ok: true, msg: '纳为附庸' } : { ok: false, msg: '实力不足以迫其称臣' };
    if (act === 'independence') return st === 'vassal' ? { ok: true, msg: '宣布独立' } : { ok: false, msg: '并非藩属' };
    if (act === 'protectorate') return (st !== 'war' && st !== 'vassal' && d.rel >= 50) ? { ok: true, msg: '保护国' } : { ok: false, msg: '关系不足（需 50）' };
    if (act === 'coalition') return (st !== 'war') ? { ok: true, msg: '共同讨伐' } : { ok: false, msg: '不可与敌国共谋' };
    if (act === 'invest') return (st === 'vassal' || st === 'truce' || st === 'peace') ? { ok: true, msg: '册封' } : { ok: false, msg: '战时不可册封' };
    if (act === 'cede') return { ok: true, msg: '割让城池' };
    if (act === 'indemnity') return { ok: true, msg: '赔款' };
    return { ok: false, msg: '未知动作' };
  }

  function diploAct(from, to, act, opt) {
    const S = DT.S, a = F(from), b = F(to), d = dip(from, to), p = P(); opt = opt || {};
    const chk = diploCan(from, to, act); if (!chk.ok) return chk;
    const isPlayerAct = from === p.faction;
    const eff = act === 'envoy' ? (D.OFFICES.lishang ? 0 : 0) : 0;
    if (act === 'envoy') {
      const cost = 40; if (isPlayerAct && p.money < cost) return { ok: false, msg: '银两不足' };
      if (isPlayerAct) p.money -= cost;
      const gain = ri(4, 9) + Math.round((p.skills.wai || 0) / 40);
      d.rel = clamp(d.rel + gain, -100, 100);
      DT.chronicle('【邦交】' + a.name + '遣使' + b.name + '，关系+，' + (isPlayerAct ? '（你）' : ''), 'diplo');
      return { ok: true, msg: b.name + ' 与我方关系 +' + gain + '（现 ' + Math.round(d.rel) + '）' };
    }
    if (act === 'gift') {
      const money = opt.money || 200; if (isPlayerAct && p.money < money) return { ok: false, msg: '银两不足' };
      if (isPlayerAct) p.money -= money;
      const gain = clamp(Math.round(money / 40 + (p.attrs.mei - 50) / 30), 2, 30);
      d.rel = clamp(d.rel + gain, -100, 100);
      return { ok: true, msg: '馈赠 ' + money + ' 两，关系 +' + gain + '（现 ' + Math.round(d.rel) + '）' };
    }
    if (act === 'war') { declareWar(from, to); return { ok: true, msg: '已对 ' + b.name + ' 宣战' }; }
    if (act === 'peace' || act === 'truce') {
      // 对方接受概率
      const d2 = d.dur || 0;
      const acc = clamp(0.25 + d2 * 0.025 + (opt.gold ? 0.3 : 0) + (powerFaction(from) / Math.max(1, powerFaction(to)) - 1) * 0.2, 0.1, 0.92);
      if (isPlayerAct && !chance(acc)) return { ok: false, msg: b.name + ' 拒绝罢兵（可再遣使或继续施压）' };
      if (opt.gold && isPlayerAct) { if (p.money < opt.gold) return { ok: false, msg: '银两不足' }; p.money -= opt.gold; b.treasury += opt.gold; }
      if (act === 'truce') { d.status = 'truce'; d.since = S.dayAbs; d.rel = Math.max(d.rel, 25); DT.chronicle('【停战】' + a.name + ' 与 ' + b.name + ' 暂息兵戈', 'diplo'); }
      else makePeace(from, to);
      return { ok: true, msg: '已与 ' + b.name + (act === 'truce' ? ' 停战' : ' 议和') };
    }
    if (act === 'alliance') {
      if (isPlayerAct && !chance(0.35 + d.rel / 200 + (p.skills.wai || 0) / 300)) return { ok: false, msg: b.name + ' 婉拒结盟（关系可再提升）' };
      d.status = 'alliance'; d.since = S.dayAbs; d.rel = clamp(d.rel + 8, 0, 100);
      DT.chronicle('【盟约】' + a.name + ' 与 ' + b.name + ' 缔结盟约', 'diplo');
      return { ok: true, msg: '与 ' + b.name + ' 结为盟好' };
    }
    if (act === 'milalliance') {
      if (isPlayerAct && !chance(0.3 + d.rel / 200)) return { ok: false, msg: b.name + ' 不愿轻启战端' };
      d.status = 'alliance'; d.mil = true; d.since = S.dayAbs; d.rel = clamp(d.rel + 6, 0, 100);
      DT.chronicle('【盟约】' + a.name + ' 与 ' + b.name + ' 结军事同盟', 'diplo');
      return { ok: true, msg: '与 ' + b.name + ' 结为军事同盟' };
    }
    if (act === 'trade') {
      d.trade = true; d.rel = clamp(d.rel + 5, 0, 100);
      DT.chronicle('【互市】' + a.name + ' 与 ' + b.name + ' 开边互市', 'diplo');
      return { ok: true, msg: '与 ' + b.name + ' 互通关市，商税增收' };
    }
    if (act === 'tribute') {
      const amt = opt.money || 300;
      if (isPlayerAct && p.money < amt) return { ok: false, msg: '银两不足' };
      if (isPlayerAct) { p.money -= amt; b.treasury += amt; } else { a.treasury = Math.max(0, a.treasury - amt); b.treasury += amt; }
      d.status = 'tribute'; d.rel = clamp(d.rel + 12, 0, 100); d.tribute = amt;
      DT.chronicle('【朝贡】' + a.name + ' 向 ' + b.name + ' 输币朝贡', 'diplo');
      return { ok: true, msg: '已向 ' + b.name + ' 朝贡，岁币 ' + amt + ' 两，关系 +12' };
    }
    if (act === 'marriage') {
      const cand = findMarriageCandidate(from, to, opt);
      if (!cand) return { ok: false, msg: '两方暂无适龄可婚配者' };
      const acc = clamp(0.3 + d.rel / 160 + (a.prestige + b.prestige) / 500, 0.15, 0.95);
      if (!chance(acc)) return { ok: false, msg: b.name + ' 自矜门第，婉拒联姻' };
      wedNPC(cand.male, cand.female);
      d.marriage = (d.marriage || 0) + 1; d.rel = clamp(d.rel + 16, 0, 100);
      DT.chronicle('【联姻】' + a.name + ' 与 ' + b.name + ' 结为姻亲', 'diplo');
      return { ok: true, msg: cand.male.name + ' 与 ' + cand.female.name + ' 结为秦晋之好，关系 +16' };
    }
    if (act === 'hostage') {
      const c = findHostage(from);
      if (!c) return { ok: false, msg: '对方无可遣之质子' };
      if (opt.give) { // 我方送质子给对方
        const mine = findHostage(to); // from 的亲人
        const mineC = Object.values(S.chars).find(x => x.alive && x.faction === from && x.familyId === (F(from).rulerId && S.chars[F(from).rulerId] ? S.chars[F(from).rulerId].familyId : '') && x.id !== F(from).rulerId && x.age >= 8 && x.age < 45);
        if (!mineC) return { ok: false, msg: '我方无合适质子' };
        addHostage(to, from, mineC.id); d.rel = clamp(d.rel + 10, 0, 100); d.hostage.push(mineC.id);
        return { ok: true, msg: '遣 ' + mineC.name + ' 入' + b.name + '为质，关系 +10' };
      }
      d.hostage.push(c.id); addHostage(from, to, c.id); d.rel = clamp(d.rel + 6, 0, 100);
      DT.chronicle('【质子】' + b.name + ' 遣 ' + c.name + ' 入' + a.name + '为质', 'diplo');
      return { ok: true, msg: b.name + ' 遣 ' + c.name + ' 为质' };
    }
    if (act === 'vassalize') {
      b.vassalOf = from; b.type = 'vassal'; b.loyalty = 55; d.status = 'vassal'; d.rel = 55; d.since = S.dayAbs;
      DT.chronicle('【藩属】' + b.name + ' 奉 ' + a.name + ' 为宗主', 'diplo');
      return { ok: true, msg: b.name + ' 已称臣纳贡，成为附庸' };
    }
    if (act === 'independence') {
      b.vassalOf = null; b.type = 'kingdom'; d.status = 'peace'; d.rel = 15;
      DT.chronicle('【独立】' + b.name + ' 宣告独立，不复朝贡', 'war');
      return { ok: true, msg: b.name + ' 已独立' };
    }
    if (act === 'protectorate') {
      d.status = 'protectorate'; d.rel = clamp(d.rel + 10, 0, 100); b.protectOf = from; d.since = S.dayAbs;
      DT.chronicle('【保护】' + a.name + ' 与 ' + b.name + ' 约为保护之邦', 'diplo');
      return { ok: true, msg: b.name + ' 成为保护国' };
    }
    if (act === 'coalition') {
      const target = opt.target; if (!target || !F(target)) return { ok: false, msg: '请选择讨伐对象' };
      if (!chance(0.45 + d.rel / 200) && isPlayerAct) return { ok: false, msg: b.name + ' 不愿妄动刀兵' };
      if (!isWar(from, target)) declareWar(from, target);
      if (!isWar(to, target)) declareWar(to, target);
      d.rel = clamp(d.rel + 8, 0, 100);
      return { ok: true, msg: '与 ' + b.name + ' 共讨 ' + F(target).name };
    }
    if (act === 'invest') {
      d.rel = clamp(d.rel + 12, 0, 100); b.loyalty = clamp((b.loyalty || 50) + 10, 0, 100);
      if (b.type !== 'vassal') { b.vassalOf = from; b.type = 'vassal'; d.status = 'vassal'; }
      return { ok: true, msg: '已册封 ' + b.name + '，忠诚 +10' };
    }
    if (act === 'cede') {
      const sid = opt.siteId; const st = S.sites[sid]; if (!st || st.owner !== to) return { ok: false, msg: '目标城池不属于对方' };
      if (!opt.force && isPlayerAct && !chance(clamp(0.15 + (powerFaction(from) / Math.max(1, powerFaction(to)) - 1) * 0.4 + (d.warScore || 0) * 0.02, 0.05, 0.9))) return { ok: false, msg: b.name + ' 断然拒绝割地' };
      st.owner = from; st.lordId = null; st.siege = null; st.garrison = { militia: 30, spear: 10, archer: 10 };
      if (isPlayerAct || from === P().faction) DT.tip('已受让 ' + st.name, 'good');
      d.rel = Math.max(0, d.rel - 10);
      DT.chronicle('【割地】' + b.name + ' 将 ' + st.name + ' 割让与 ' + a.name, 'diplo');
      return { ok: true, msg: b.name + ' 割让 ' + st.name };
    }
    if (act === 'indemnity') {
      const amt = opt.money || 500;
      const acc = opt.force || chance(clamp(0.2 + (powerFaction(from) / Math.max(1, powerFaction(to)) - 1) * 0.5 + (d.warScore || 0) * 0.02, 0.05, 0.95));
      if (!acc) return { ok: false, msg: b.name + ' 拒付赔款' };
      b.treasury = Math.max(-2000, b.treasury - amt); a.treasury += amt;
      if (from === P().faction) p.money += amt * 0.6;
      d.rel = Math.max(0, d.rel - 6);
      DT.chronicle('【赔款】' + b.name + ' 向 ' + a.name + ' 输银 ' + amt + ' 两', 'diplo');
      return { ok: true, msg: b.name + ' 赔款 ' + amt + ' 两' };
    }
    return { ok: false, msg: '无法执行' };
  }
  function findMarriageCandidate(from, to, opt) {
    const S = DT.S, p = P();
    const free = (fac, gender) => Object.values(S.chars).filter(c => c.alive && c.faction === fac && c.gender === gender && c.age >= 18 && c.age <= 38 && (!c.husbandId) && (!c.wives || c.wives.length === 0) && c.role !== 'emperor' && c.role !== 'player');
    if (from === p.faction && opt && opt.playerMarry) {
      const f = free(to, 'female').find(c => !opt.id || c.id === opt.id) || free(to, 'female')[0];
      if (f) return { male: p, female: f, player: true };
    }
    const m = free(from, 'male').sort((a, b) => b.prestige - a.prestige)[0];
    const f = free(to, 'female').sort((a, b) => b.prestige - a.prestige)[0];
    if (m && f) return { male: m, female: f };
    // 反向
    const m2 = free(to, 'male').sort((a, b) => b.prestige - a.prestige)[0];
    const f2 = free(from, 'female').sort((a, b) => b.prestige - a.prestige)[0];
    if (m2 && f2) return { male: m2, female: f2 };
    return null;
  }
  function findHostage(from) {
    const S = DT.S, f = F(from); if (!f || !f.rulerId) return null;
    const ruler = S.chars[f.rulerId]; if (!ruler) return null;
    return Object.values(S.chars).find(c => c.alive && c.faction === from && c.id !== ruler.id && c.id !== f.heirId && c.age >= 10 && c.age <= 45 && (c.familyId === ruler.familyId || chance(0.2)) && !c.husbandId && (c.isConcubine !== true));
  }
  function addHostage(at, of, charId) { const S = DT.S; S.flags.hostages = S.flags.hostages || []; S.flags.hostages.push({ at, of, charId, day: S.dayAbs }); }

  // ================= 婚姻 / 家族 =================
  function wedNPC(male, female) {
    if (!male || !female || male.id === female.id) return false;
    if (female.husbandId || (male.wives || []).includes(female.id)) return false;
    male.wives = male.wives || []; male.wives.push(female.id); female.husbandId = male.id; female.isConcubine = false;
    return true;
  }
  // 玩家提亲：targetId 为女方；type 'wife' | 'concubine'
  function canMarry(targetId, type) {
    const S = DT.S, p = P(), t = S.chars[targetId];
    if (!t || !t.alive) return { ok: false, msg: '查无此人' };
    if (t.gender !== 'female') return { ok: false, msg: '须向女子提亲' };
    if (t.age < 18) return { ok: false, msg: '年齿未足，不可婚配' };
    if (t.husbandId) return { ok: false, msg: t.name + ' 已有所归' };
    if (t.id === p.id || t.faction === p.faction && t.familyId === p.familyId) return { ok: false, msg: '同族不可婚配' };
    if (type === 'wife' && (p.wives || []).length >= 1) return { ok: false, msg: '已有正妻，可纳为侧室' };
    if ((p.wives || []).length === 0 && type === 'concubine') return { ok: false, msg: '尚无正妻，不可先纳侧室' };
    if ((p.concubines || []).length >= 4) return { ok: false, msg: '侧室已满（至多四人）' };
    return { ok: true };
  }
  function marry(targetId, type, dowry) {
    const S = DT.S, p = P(), t = S.chars[targetId];
    const chk = canMarry(targetId, type); if (!chk.ok) return chk;
    dowry = Math.max(0, dowry || 60);
    if (p.money < dowry) return { ok: false, msg: '聘礼不足（需 ' + dowry + ' 两）' };
    // 同意判定
    const fam = t.familyId ? S.families[t.familyId] : null;
    const famPres = fam ? fam.prestige : 30;
    let acc = 0.28 + (p.attrs.mei - 45) / 160 + p.renown / 320 + (p.rank || 0) * 0.04 + dowry / 900 + (t.rel || 0) / 260 + (p.prestige || 0) / 500 - famPres / 380;
    if (t.faction === p.faction) acc += 0.15;
    if (isWar(p.faction, t.faction)) acc -= 0.6;
    if (type === 'concubine') acc += 0.12;
    acc = clamp(acc, 0.04, 0.95);
    if (!chance(acc)) { t.rel = Math.max(-30, (t.rel || 0) - 3); return { ok: false, msg: t.name + ' 及家族婉拒了这桩婚事' }; }
    p.money -= dowry;
    p.wives = p.wives || []; p.concubines = p.concubines || [];
    if (type === 'wife') { p.wives.push(t.id); t.husbandId = p.id; t.isConcubine = false; t.title = '正妻'; }
    else { p.concubines.push(t.id); t.husbandId = p.id; t.isConcubine = true; t.title = '侧室'; }
    t.rel = Math.max(0, (t.rel || 0)) + 10;
    // 政治联动
    if (fam) {
      const pfam = p.familyId || 'fam_player';
      fam.allies = fam.allies || []; if (!fam.allies.includes(pfam)) fam.allies.push(pfam);
      if (fam.headId && S.chars[fam.headId]) S.chars[fam.headId].rel = clamp((S.chars[fam.headId].rel || 0) + 14, -100, 100);
      fam.prestige += 3;
    }
    if (t.faction && t.faction !== p.faction) {
      const d = dip(p.faction, t.faction); d.rel = clamp(d.rel + 12, 0, 100); d.marriage = (d.marriage || 0) + 1;
    }
    DT.chronicle('【婚姻】' + p.name + (type === 'wife' ? ' 迎娶 ' : ' 纳 ') + t.name + (type === 'wife' ? ' 为正妻' : ' 为侧室'), 'family');
    DT.tip((type === 'wife' ? '迎娶正妻 ' : '纳侧室 ') + t.name + '，家族声望与政治关系皆有所增', 'good');
    return { ok: true, msg: '婚事已成：' + t.name + (type === 'wife' ? ' 为正妻' : ' 为侧室') };
  }
  function giveBirth(mother) {
    const S = DT.S, p = P();
    const gender = chance(0.5) ? 'male' : 'female';
    const nm = DT.genName(Math.random, gender);
    // 用姓氏家族 surname
    const surname = p.surname || nm[0];
    const given = nm.slice(1);
    const c = DT.world.addPerson(S, Math.random, {
      name: surname + given, familyId: p.familyId || 'fam_player', gender, age: 0, lvl: 0.2, style: '世家', faction: p.faction, role: 'child',
      attrs: {
        wu: clamp(Math.round((p.attrs.wu + (mother.attrs.wu || 50)) / 2 + rnd(-12, 12)), 15, 95),
        zhi: clamp(Math.round((p.attrs.zhi + (mother.attrs.zhi || 50)) / 2 + rnd(-12, 12)), 15, 95),
        zheng: clamp(Math.round((p.attrs.zheng + (mother.attrs.zheng || 50)) / 2 + rnd(-12, 12)), 15, 95),
        mei: clamp(Math.round((p.attrs.mei + (mother.attrs.mei || 55)) / 2 + rnd(-12, 12)), 15, 95),
        ti: clamp(Math.round((p.attrs.ti + (mother.attrs.ti || 50)) / 2 + rnd(-12, 12)), 15, 95),
        tong: clamp(Math.round((p.attrs.tong + (mother.attrs.tong || 50)) / 2 + rnd(-12, 12)), 15, 95),
      },
    });
    c.birth = S.dayAbs; c.age = 0; c.fatherId = p.id; c.motherId = mother.id; c.rel = 30;
    p.children.push(c.id); mother.children = mother.children || []; mother.children.push(c.id);
    DT.chronicle('【家族】' + mother.name + ' 为 ' + p.name + ' 诞下一' + (gender === 'male' ? '子' : '女') + '，名 ' + c.name, 'family');
    DT.tip(mother.name + ' 诞下一' + (gender === 'male' ? '子' : '女') + '：' + c.name, 'good');
    return c;
  }
  function familyDaily() {
    const S = DT.S, p = P(); if (!p.alive) return;
    const pfid = p.familyId || 'fam_player';
    // 玩家子嗣
    if (p.age >= 18) {
      for (const wid of [...(p.wives || []), ...(p.concubines || [])]) {
        const w = S.chars[wid]; if (!w || !w.alive) continue;
        if (w.age >= 18 && w.age <= 44 && (p.children || []).length < 9 && chance(0.0075)) giveBirth(w);
      }
    }
    // NPC 婚配（不动藩王/外邦/皇室待嫁者，仅大晏世家与官员子女）
    if (S.dayAbs % 5 === 2) {
      const freeF = Object.values(S.chars).filter(c => c.alive && c.gender === 'female' && c.age >= 18 && c.age <= 30 && !c.husbandId && c.faction === 'dayan' && c.role !== 'princess' && c.role !== 'empress' && c.familyId && c.familyId !== 'fam_yan' && c.familyId !== pfid);
      const freeM = Object.values(S.chars).filter(c => c.alive && c.gender === 'male' && c.age >= 20 && c.age <= 38 && (c.wives || []).length === 0 && c.faction === 'dayan' && c.familyId && c.familyId !== pfid && c.id !== p.id);
      if (freeF.length && freeM.length && chance(0.5)) {
        const f = freeF[Math.floor(Math.random() * freeF.length)], m = freeM[Math.floor(Math.random() * freeM.length)];
        if (f.familyId !== m.familyId) {
          wedNPC(m, f);
          DT.chronicle('【联姻】' + (S.families[m.familyId] ? S.families[m.familyId].name : m.name) + ' 与 ' + (S.families[f.familyId] ? S.families[f.familyId].name : f.name) + ' 结亲', 'family');
        }
      }
    }
    // AI 统治者寿终与继承
    for (const id in S.chars) {
      const c = S.chars[id]; if (!c.alive || !['emperor', 'prince', 'ruler'].includes(c.role)) continue;
      if (c.id === p.id) continue; // 玩家自身寿元由主循环裁决
      if (c.age > 54 && chance(0.00035 + (c.age - 54) * 0.00004)) succession(c);
    }
    // 玩家家族成员年龄已更新
  }
  function succession(dead) {
    const S = DT.S, f = Object.values(S.factions).find(x => x.rulerId === dead.id);
    dead.alive = false; dead.deathDay = S.dayAbs;
    if (!f) return;
    let heir = f.heirId ? S.chars[f.heirId] : null;
    if (!heir || !heir.alive || heir.age < 10) {
      const sons = (dead.children || []).map(id => S.chars[id]).filter(c => c && c.alive && c.gender === 'male').sort((a, b) => b.age - a.age);
      heir = sons[0] || null;
    }
    if (!heir) {
      // 族中择贤
      const mem = (S.families[dead.familyId] ? S.families[dead.familyId].members : []).map(id => S.chars[id]).filter(c => c && c.alive && c.gender === 'male' && c.age >= 18).sort((a, b) => b.prestige - a.prestige);
      heir = mem[0] || null;
    }
    const oldName = dead.name, oldTitle = dead.title || ((f.name) + '君');
    if (!heir) { DT.chronicle('【国丧】' + f.name + oldName + '薨，无嗣，国内大乱', 'court'); f.stability -= 25; return; }
    heir.role = dead.role === 'emperor' ? 'emperor' : dead.role === 'prince' ? 'prince' : 'ruler';
    heir.title = dead.role === 'emperor' ? '皇帝' : (dead.title || f.name + '君'); heir.rank = dead.rank; heir.faction = f.id; heir.seat = dead.seat;
    f.rulerId = heir.id; f.heirId = null; f.stability -= 6;
    if (heir.role === 'emperor') {
      S.flags.era = S.flags.era;
      DT.chronicle('【国丧】大晏皇帝' + oldName + '崩，' + heir.name + ' 继位，改元', 'court');
      for (const x of Object.values(S.factions)) if (x.type === 'vassal') x.loyalty = clamp(x.loyalty - 6, 0, 100);
      // 夺嫡风险：其他成年皇子
      const bros = (dead.children || []).map(id => S.chars[id]).filter(c => c && c.alive && c.gender === 'male' && c.id !== heir.id && c.age >= 16 && (c.pers.amb || 50) > 68);
      if (bros.length && chance(0.5)) { S.flags.successionCrisis = { day: S.dayAbs, chars: bros.map(c => c.id), heir: heir.id }; DT.tip('诸皇子各怀异志，恐生夺嫡之变', 'bad'); DT.chronicle('【夺嫡】皇子' + bros.map(c => c.name).join('、') + '不服新君，朝议汹汹', 'court'); }
    } else {
      DT.chronicle('【承袭】' + f.name + oldName + '薨，' + heir.name + '嗣位', 'court');
    }
    // 玩家若为高官 → 可拥立（由 UI 提供，这里只记录）
    S.flags.throneVacancy = { faction: f.id, day: S.dayAbs };
  }
  function inheritPlayer(heirId) {
    const S = DT.S, old = P(), h = S.chars[heirId];
    if (!h || !h.alive) return { ok: false, msg: '无合适继承人' };
    h.role = old.role === 'player' ? 'player' : old.role; h.title = old.title; h.rank = old.rank; h.faction = old.faction; h.post = old.post; h.seat = old.seat;
    h.money = (h.money || 0) + old.money; h.renown = Math.round(old.renown * 0.85 + (h.renown || 0) * 0.15);
    h.troops = old.troops; h.food = old.food; h.prisoners = old.prisoners; h.items = old.items; h.toward = null;
    h.x = old.x; h.y = old.y; h.at = old.at; h.tx = null; h.ty = null; h.morale = 65; h.hp = 100;
    h.partyCap = 24; h.wives = h.wives || []; h.concubines = h.concubines || []; h.children = h.children || []; h.inv = h.inv || {};
    h.captive = null; h.corruption = 0; h.age = Math.max(16, h.age);
    old.alive = false; old.role = 'late'; old.tx = old.ty = null;
    S.pid = h.id;
    S.appointments.forEach(a => { if (a.charId === old.id) a.charId = h.id; });
    for (const f of Object.values(S.factions)) { if (f.rulerId === old.id) f.rulerId = h.id; if (f.heirId === old.id) f.heirId = null; }
    const oldFam = old.familyId ? S.families[old.familyId] : null;
    const newFam = h.familyId ? S.families[h.familyId] : null;
    if (oldFam && oldFam.headId === old.id) oldFam.headId = h.id;
    if (newFam) newFam.headId = h.id;
    S.flags.heir = h.id;
    DT.chronicle('【承家】' + old.name + ' 薨，' + h.name + ' 继承家业', 'family');
    return { ok: true, msg: h.name + ' 继承家业' };
  }

  // ================= 科举 =================
  function examDaily() {
    const S = DT.S, d = S.dayAbs % 360, y = Math.floor(S.dayAbs / 360);
    const p = P();
    if (d === 90) { // 乡试（各州城）
      // 生员补充：士林不可断绝，每届若有缺额则新晋士子
      const scholars = Object.values(S.chars).filter(c => c.alive && c.faction === 'dayan' && (c.role === 'scholar' || c.role === 'gentry')).length;
      if (scholars < 16) {
        const need = 16 - scholars;
        for (let i = 0; i < need; i++) {
          const ns = DT.world.addPerson(S, Math.random, { gender: 'male', age: 18 + Math.floor(Math.random() * 16), lvl: 0.36 + Math.random() * 0.28, faction: 'dayan', role: Math.random() < 0.6 ? 'scholar' : 'gentry', style: '清流' });
          ns.skills.wen = Math.max(ns.skills.wen || 0, 26 + Math.floor(Math.random() * 20));
        }
        DT.chronicle('【科举】' + need + ' 名州郡士子新晋生员，候考乡试', 'exam');
      }
      const pool = Object.values(S.chars).filter(c => c.alive && c.gender === 'male' && c.age >= 16 && c.age <= 55 && c.faction === 'dayan' && !['emperor', 'official', 'general', 'prince'].includes(c.role) && (c.skills.wen || 0) >= 28 && c.role !== 'player');
      const results = pool.map(c => ({ id: c.id, score: (c.skills.wen || 0) * 0.55 + (c.attrs.zhi || 50) * 0.35 + rnd(-8, 8) })).sort((a, b) => b.score - a.score);
      const pass = results.slice(0, Math.max(4, Math.round(results.length * 0.4)));
      pass.forEach(r => { const c = S.chars[r.id]; c.exam = { rank: '举人', year: y, score: r.score }; });
      S.exam.year = y; S.exam.stage = '乡试'; S.exam.juren = pass.map(r => r.id);
      DT.chronicle('【科举】承平' + DT.cnNum(y + 1) + '年乡试放榜，取举人 ' + pass.length + ' 名', 'exam');
      // 玩家
      if (p.exam.rank === '' && p.exam.year !== y) {
        if (p.at && ['zhou', 'capital'].includes(site(p.at).type) && p.skills.wen >= 30) {
          const sc = p.skills.wen * 0.55 + p.attrs.zhi * 0.32 + p.attrs.zheng * 0.13 + rnd(-7, 7) + (p.exam.bribe || 0);
          p.exam.score = Math.round(sc * 10) / 10; p.exam.xiang = Math.round(sc * 10) / 10;
          if (sc >= 56 + rnd(-4, 4)) { p.exam.rank = '举人'; p.exam.year = y; p.renown += 8; p.prestige += 5; DT.tip('乡试得中举人！可赴京师会试', 'good'); DT.chronicle('【科举】' + p.name + ' 乡试中举', 'exam'); }
          else { DT.tip('乡试落第，来年再战（成绩 ' + Math.round(sc) + '）', 'info'); }
          onExamPass();
        } else if (p.skills.wen >= 30) DT.tip('乡试已开，需在州城或京师方可入场', 'info');
      }
    }
    if (d === 120 && S.exam.stage === '乡试') { // 会试（京师）
      const pool = Object.values(S.chars).filter(c => c.alive && c.exam.rank === '举人' && c.exam.year === y);
      const results = pool.map(c => ({ id: c.id, score: (c.skills.wen || 0) * 0.5 + (c.attrs.zhi || 50) * 0.35 + (c.attrs.zheng || 50) * 0.15 + rnd(-7, 7) })).sort((a, b) => b.score - a.score);
      // 舞弊事件
      if (chance(0.35)) {
        const briber = results[0] && S.chars[results[0].id];
        S.flags.examScandal = { day: S.dayAbs, with: briber ? briber.id : null };
        DT.chronicle('【科场】会试风闻泄题，士林哗然', 'exam');
        if (p.exam.rank === '举人' && p.exam.year === y) DT.tip('会试风闻泄题，主考受劾', 'info');
      }
      const passed = results.slice(0, Math.max(3, Math.round(results.length * 0.45)));
      passed.forEach(r => { const c = S.chars[r.id]; c.exam.rank = '贡士'; c.exam.gong = Math.round(r.score); });
      S.exam.gongshi = passed.map(r => r.id); S.exam.stage = '会试';
      DT.chronicle('【科举】会试放榜，取贡士 ' + passed.length + ' 名', 'exam');
      if (p.exam.rank === '举人' && p.exam.year === y) {
        if (p.at === 'luoyang') {
          const sc = p.skills.wen * 0.5 + p.attrs.zhi * 0.35 + p.attrs.zheng * 0.15 + rnd(-7, 7) + (p.exam.bribe || 0) * 0.8;
          p.exam.gong = Math.round(sc);
          if (sc >= 66 + rnd(-4, 4)) { p.exam.rank = '贡士'; p.exam.year = y; p.renown += 12; DT.tip('会试得中贡士！可入殿试', 'good'); DT.chronicle('【科举】' + p.name + ' 会试得中贡士', 'exam'); }
          else { p.exam.rank = '举人'; DT.tip('会试落第（成绩 ' + Math.round(sc) + '），仍为举人', 'info'); }
          onExamPass();
        } else DT.tip('会试在京师洛阳举行，未能赶赴', 'info');
      }
    }
    if (d === 150 && S.exam.stage === '会试') { // 殿试
      const pool = Object.values(S.chars).filter(c => c.alive && c.exam.rank === '贡士' && c.exam.year === y);
      const results = pool.map(c => ({ id: c.id, score: (c.skills.wen || 0) * 0.45 + (c.attrs.zhi || 50) * 0.35 + (c.attrs.mei || 50) * 0.1 + (c.attrs.zheng || 50) * 0.1 + rnd(-6, 6) })).sort((a, b) => b.score - a.score);
      const names = ['状元', '榜眼', '探花'];
      const topName = i => { const r = results[i]; const c = r && S.chars[r.id]; return c ? c.name : '—'; };
      results.forEach((r, i) => { const c = S.chars[r.id]; c.exam.rank = i < 3 ? names[i] : '进士'; c.exam.palace = Math.round(r.score); c.exam.year = y; c.prestige = (c.prestige || 0) + (i < 3 ? 22 : 8); c.renown += i < 3 ? 24 : 8; });
      S.exam.result = { year: y, top: results.slice(0, 10).map((r, i) => ({ id: r.id, name: S.chars[r.id].name, rank: i < 3 ? names[i] : '进士', score: Math.round(r.score) })), day: S.dayAbs };
      S.exam.stage = '殿试';
      DT.chronicle('【科举】殿试传胪：状元 ' + topName(0) + '、榜眼 ' + topName(1) + '、探花 ' + topName(2), 'exam');
      if (results[0]) DT.tip('殿试放榜：状元 ' + topName(0), 'gold');
      // 新科进士入候选，三甲由朝廷授官
      S.flags.examPool = (S.flags.examPool || []).concat(results.map(r => r.id));
      results.slice(0, 3).forEach((r, i) => {
        const c = S.chars[r.id];
        assign(i === 0 ? 'jiancha' : 'xianling', c.id, i === 0 ? null : pickVacantXian() || null, 'dayan');
        c.role = 'official';
      });
      // 玩家殿试
      if (p.exam.rank === '贡士' && p.exam.year === y) {
        if (p.at === 'luoyang') {
          const sc = p.skills.wen * 0.45 + p.attrs.zhi * 0.35 + p.attrs.mei * 0.1 + p.attrs.zheng * 0.1 + rnd(-6, 6) + (p.exam.bribe || 0) * 0.6;
          p.exam.palace = Math.round(sc);
          const rank = sc >= 88 ? '状元' : sc >= 82 ? '榜眼' : sc >= 77 ? '探花' : sc >= 62 ? '进士' : '';
          if (rank) {
            p.exam.rank = rank; p.renown += rank === '状元' ? 40 : rank === '进士' ? 15 : 30; p.prestige += 25; p.merit += 20;
            DT.tip('殿试高中' + rank + '！', 'gold');
            DT.chronicle('【科举】' + p.name + ' 殿试' + rank + '及第', 'exam');
            // 皇帝钦点（若玩家与皇帝关系好，状元概率增加）
            onExamPass();
          } else { p.exam.rank = '贡士'; DT.tip('殿试未入三甲，赐同进士出身', 'info'); p.renown += 6; }
        } else DT.tip('殿试在京师举行，未能赶赴', 'info');
      }
      S.exam.next = (y + 1) * 360 + 90;
    }
  }
  function pickVacantXian() {
    const S = DT.S;
    const taken = S.appointments.filter(a => a.office === 'xianling').map(a => a.siteId);
    const free = Object.values(S.sites).find(s => s.owner === 'dayan' && s.type === 'xian' && !taken.includes(s.id));
    return free ? free.id : null;
  }
  function onExamPass() {
    const S = DT.S, p = P();
    // 完成应举任务
    for (const q of S.quests.active) if (q.type === 'exam' && q.status === 'active' && p.exam.year >= q.acceptYear) q.progress = 1;
    // 名声提升带来的仕途机会
    if (p.renown > 40 && !p.post) S.flags.examHint = S.dayAbs;
  }
  function bribeExam(money) {
    const S = DT.S, p = P();
    money = money || 120;
    if (p.money < money) return { ok: false, msg: '银两不足' };
    if (p.exam.paidYear === Math.floor(S.dayAbs / 360)) return { ok: false, msg: '本届已打点过' };
    p.money -= money; p.exam.bribe = Math.round(6 + money / 30); p.exam.paidYear = Math.floor(S.dayAbs / 360);
    let msg = '已暗通关节，本届考试可获便利（成绩 +' + p.exam.bribe + '）';
    if (chance(0.28)) { p.corruption = clamp((p.corruption || 0) + 18, 0, 100); p.renown = Math.max(0, p.renown - 18); msg = '科场舞弊被告发！功名蒙尘，声望大损'; S.flags.examCheated = S.dayAbs; DT.chronicle('【科场】' + p.name + ' 涉舞弊案，士林非之', 'exam'); }
    return { ok: true, msg };
  }

  // ================= 圣旨 =================
  function issueEdict(type, params) {
    const S = DT.S, p = P(), def = D.EDICTS[type];
    if (!def) return { ok: false, msg: '未知诏令' };
    if (p.role !== 'emperor') return { ok: false, msg: '非君无诏，需登基方可颁发圣旨' };
    const fac = F(p.faction === 'dayan' ? 'dayan' : 'player');
    const cost = ({ reward: (params && params.money) || 0, conscript: 200, campaign: 300, enfeoffPrince: 300, taxcut: 0, pardon: 100 })[type] || 100;
    if (fac && type !== 'reward' && fac.treasury < cost && type !== 'taxcut' && type !== 'pardon') return { ok: false, msg: '国库不足（需 ' + cost + ' 两）' };
    if (type !== 'reward' && type !== 'taxcut' && type !== 'pardon' && type !== 'abdicate' && type !== 'crown' && type !== 'enfeoff') { if (fac) fac.treasury -= cost; }
    const e = { id: 'e' + (S.edictSeq++), type, params: params || {}, issuer: p.id, day: S.dayAbs, days: def.days, status: '执行中', log: [] };
    S.edicts.push(e);
    DT.chronicle('【圣旨】帝颁《' + def.name + '》', 'edict');
    return { ok: true, msg: '《' + def.name + '》已颁行天下，' + def.days + ' 日后见效', edict: e };
  }
  function edictDaily() {
    const S = DT.S;
    for (const e of S.edicts) {
      if (e.status !== '执行中') continue;
      e.days--; if (e.days > 0) continue;
      applyEdict(e);
    }
  }
  function applyEdict(e) {
    const S = DT.S, p = P();
    const issuer = S.chars[e.issuer] || p;
    const facId = issuer.role === 'emperor' && issuer.faction === 'dayan' ? 'dayan' : (issuer.faction || 'dayan');
    const fac = F(facId) || F('dayan');
    const pr = e.params || {}; const def = D.EDICTS[e.type];
    let result = '诏行天下';
    if (e.type === 'appoint') {
      const c = S.chars[pr.charId]; if (!c) { e.status = '驳回'; e.log.push('所选非人'); return; }
      const ok = assign(pr.office, pr.charId, pr.siteId || null, facId);
      e.status = ok ? '已行' : '驳回'; result = '授 ' + c.name + ' 为 ' + (D.OFFICES[pr.office] ? D.OFFICES[pr.office].name : pr.office); c.rel = clamp((c.rel || 0) + 6, -100, 100);
      if (p.role === 'emperor') DT.tip('诏命：' + result, 'gold');
    } else if (e.type === 'enfeoff') {
      const c = S.chars[pr.charId]; const rk = pr.rank || '男';
      if (!c || !D.RANKS[rk]) { e.status = '驳回'; return; }
      if (c.rank < D.RANKS[rk]) { c.rank = D.RANKS[rk]; c.title = rk; }
      c.rel = clamp((c.rel || 0) + 10, -100, 100); c.prestige += 10;
      result = '册封 ' + c.name + ' 为 ' + rk; e.status = '已行';
    } else if (e.type === 'reward') {
      const c = S.chars[pr.charId]; const money = Math.min(pr.money || 100, Math.max(0, fac.treasury));
      fac.treasury -= money; if (c) { c.wealth += money; c.rel = clamp((c.rel || 0) + 12, -100, 100); c.merit += 5; result = '赏 ' + c.name + ' ' + money + ' 两'; } e.status = '已行';
    } else if (e.type === 'pardon') {
      S.flags.pardonDay = S.dayAbs; fac.stability = clamp(fac.stability + 5, 0, 100);
      if (p.role === 'emperor') { p.corruption = Math.max(0, (p.corruption || 0) - 5); }
      result = '大赦天下，万民感戴'; e.status = '已行';
    } else if (e.type === 'campaign') {
      const target = pr.faction; if (!target || !F(target)) { e.status = '驳回'; return; }
      if (!isWar(facId, target)) declareWar(facId, target);
      S.campaigns[facId] = { target, day: S.dayAbs };
      // 藩王响应程度
      let loyal = 0;
      for (const x of Object.values(S.factions)) if (x.type === 'vassal' && x.vassalOf === facId) { if (x.loyalty > 50) { loyal++; } else x.loyalty -= 3; }
      result = '传檄讨伐 ' + F(target).name + '，' + loyal + ' 藩奉诏出兵'; e.status = '已行';
    } else if (e.type === 'conscript') {
      const amt = Math.max(20, pr.amount || 120);
      const sites = Object.values(S.sites).filter(s => s.owner === facId && s.type !== 'zhai');
      const per = Math.max(1, Math.round(amt / Math.max(1, sites.length)));
      sites.forEach(s => { s.garrison.militia = (s.garrison.militia || 0) + per; });
      fac.stability = clamp(fac.stability - 3, 0, 100);
      result = '各州郡征兵共 ' + per * sites.length + ' 人'; e.status = '已行';
    } else if (e.type === 'taxup' || e.type === 'taxcut') {
      fac.taxRate = e.type === 'taxup' ? clamp(fac.taxRate * 1.2, 0.5, 2.0) : clamp(fac.taxRate * 0.8, 0.4, 2.0);
      fac.stability = clamp(fac.stability + (e.type === 'taxup' ? -6 : 5), 0, 100);
      result = e.type === 'taxup' ? '天下赋税加征二成' : '天下赋税减免二成'; e.status = '已行';
    } else if (e.type === 'enfeoffPrince') {
      const c = S.chars[pr.charId], sid = pr.siteId, st = S.sites[sid];
      if (!c || !st || st.owner !== facId) { e.status = '驳回'; e.log.push('封地不属本朝'); return; }
      let nf = Object.values(S.factions).find(x => x.rulerId === c.id && x.type === 'vassal');
      if (!nf) {
        const nid = 'v_' + c.id;
        nf = S.factions[nid] = { id: nid, name: (pr.stateName || (c.surname + '国')), short: (pr.stateName || c.surname)[0] || c.surname[0], color: '#8a6d3b', ink: '#6b532b', type: 'vassal', capital: sid, provinces: [st.prov], culture: '藩镇', desc: '新封藩国。', rulerId: c.id, heirId: null, treasury: 2000, taxRate: 1, stability: 70, prestige: 55, loyalty: 72, tribute: 0, ambition: 50, offices: {}, founded: S.dayAbs, vassalOf: facId };
        Object.keys(S.factions).forEach(k => { if (k !== nid) S.diplo[k2(k, nid)] = { status: k === facId ? 'vassal' : 'peace', since: S.dayAbs, rel: k === facId ? 70 : 48, hostage: [], marriage: 0, trade: false, warScore: 0, lastWar: 0 }; });
        c.role = 'prince'; c.title = nf.name.replace('国', '') + '王'; c.rank = 8; c.faction = nid; c.seat = sid;
      }
      st.owner = nf.id; st.lordId = c.id;
      result = '分封 ' + c.name + ' 于 ' + st.name + '，建 ' + nf.name; e.status = '已行';
      DT.chronicle('【分封】' + result, 'court');
    } else if (e.type === 'cutFief') {
      const f = F(pr.faction); if (!f || f.type !== 'vassal') { e.status = '驳回'; return; }
      const cen = facId === 'dayan' ? 'dayan' : facId;
      const ratio = powerFaction(cen) / Math.max(1, powerFaction(f.id));
      const obey = f.loyalty >= 62 && ratio > 0.75 || f.loyalty >= 48 && ratio > 1.4;
      if (obey) {
        const targets = Object.values(S.sites).filter(s => s.owner === f.id && s.id !== f.capital);
        if (targets.length) { const t = targets[0]; t.owner = cen; t.lordId = null; t.garrison.militia = (t.garrison.militia || 0) + 20; f.treasury = Math.round(f.treasury * 0.5); F(cen).treasury += Math.round(f.treasury * 0.5); f.loyalty = clamp(f.loyalty - 12, 0, 100); result = f.name + '奉诏，献还 ' + t.name; e.status = '已行'; }
        else { result = f.name + '已无地可削'; e.status = '已行'; }
      } else {
        f.loyalty = clamp(f.loyalty - 24, 0, 100); e.status = '抗命'; result = f.name + '称病不奉诏，举国哗然';
        if (f.loyalty < 22 && f.ambition > 52 && chance(0.6)) { rebel(f.id); result += '，竟举兵反叛！'; }
      }
      DT.chronicle('【削藩】' + result, 'court');
    } else if (e.type === 'crown') {
      const c = S.chars[pr.charId]; if (!c || c.faction !== facId) { e.status = '驳回'; return; }
      fac.heirId = c.id; c.title = '太子'; c.rel = clamp((c.rel || 0) + 10, -100, 100);
      result = '立 ' + c.name + ' 为皇太子';
      // 其他皇子
      const ruler = S.chars[fac.rulerId];
      if (ruler) for (const cid of (ruler.children || [])) { const cc = S.chars[cid]; if (cc && cc.alive && cc.id !== c.id && cc.age >= 14 && (cc.pers.amb || 50) > 65) { cc.rel = clamp((cc.rel || 0) - 14, -100, 100); if (chance(0.35)) DT.tip(cc.name + ' 心有不甘，暗中结党', 'bad'); } }
      DT.chronicle('【立储】' + result, 'court'); e.status = '已行';
    } else if (e.type === 'abdicate') {
      const c = S.chars[pr.charId]; if (!c || c.id === p.id) { e.status = '驳回'; return; }
      const oldE = S.chars[fac.rulerId] || p;
      oldE.role = 'taishang'; oldE.title = '太上皇';
      c.role = 'emperor'; c.title = '皇帝'; c.rank = 9; c.faction = facId; c.seat = fac.rulerId ? S.chars[fac.rulerId].seat : 'luoyang';
      fac.rulerId = c.id; fac.heirId = null;
      if (c.id === p.id) { p.wives = p.wives || []; }
      result = c.name + ' 受禅即位';
      DT.chronicle('【禅让】' + oldE.name + ' 下诏禅位，' + c.name + ' 登基', 'court');
      e.status = '已行';
      if (oldE.id === p.id) { S.flags.playerAbdicated = c.id; DT.tip('你已禅位，' + c.name + ' 登基为帝', 'gold'); }
      else if (c.id === p.id) { DT.tip('你受禅登基，君临天下！', 'gold'); }
    }
    e.result = result; e.doneDay = S.dayAbs; if (e.status === '执行中') e.status = '已行';
  }
  function rebel(fid) {
    const S = DT.S, f = F(fid); if (!f || !f.vassalOf) return;
    const ov = f.vassalOf; f.vassalOf = null; f.type = 'kingdom';
    const d = dip(fid, ov); d.status = 'war'; d.since = S.dayAbs; d.dur = 0; d.rel = 0; d.lastWar = S.dayAbs;
    f.loyalty = 0;
    const ruler = S.chars[f.rulerId];
    const call = ruler && ruler.pers.amb > 72 ? '清君侧，直指京师' : '举兵自立';
    DT.chronicle('【叛乱】' + f.name + ' ' + (ruler ? ruler.name : '') + ' 传檄' + call + '，天下震动', 'war');
    DT.tip(f.name + ' 举兵反叛！', 'bad');
    S.inbox.push({ day: S.dayAbs, text: '急报：' + f.name + ' 叛，已与朝廷开战', kind: 'war' });
    // 其他藩王响应
    for (const x of Object.values(S.factions)) if (x.type === 'vassal' && x.id !== fid) { if (x.loyalty < 42 && x.ambition > 60 && chance(0.22)) { x.loyalty = clamp(x.loyalty - 14, 0, 100); DT.chronicle('【观望】' + x.name + ' 暗通叛军，称病不朝', 'war'); } }
  }

  // ================= 藩王/藩国 =================
  function vassalDaily() {
    const S = DT.S;
    for (const f of Object.values(S.factions)) {
      if (f.type !== 'vassal' || !f.vassalOf) continue;
      const ov = F(f.vassalOf); if (!ov) continue;
      const ruler = S.chars[ov.rulerId]; if (!ruler || !ruler.alive) continue;
      // 藩王忠诚：野心大者离心，朝廷威望、天子治政可维系；失民心则更易生变
      let drift = -(f.ambition - 50) * 0.004 + (ruler.attrs.zheng - 70) * 0.0025 + (ov.prestige - 70) * 0.002 - (ov.stability < 45 ? 0.05 : 0) + (f.loyalty > 78 ? 0.02 : 0);
      if (f.loyalty < 35) drift -= 0.012; // 离心既成，愈难挽回
      f.loyalty = clamp(f.loyalty + drift + rnd(-0.15, 0.15), 0, 100);
      if (S.dayAbs % 30 === 0) {
        if (f.loyalty >= 45 && f.treasury > 200) { const g2 = Math.round(f.treasury * 0.1); f.treasury -= g2; ov.treasury += g2; }
        else if (f.loyalty < 40) { f.loyalty = clamp(f.loyalty - 2, 0, 100); DT.chronicle('【藩镇】' + f.name + '托词岁歉，拒缴贡赋', 'court'); }
      }
      if (!(f.rulerId === P().id) && ((f.loyalty < 24 && f.ambition > 58 && chance(0.012)) || (f.loyalty < 12 && chance(0.02)))) rebel(f.id);
    }
  }
  function cutPrivilege(fid) { // 玩家是皇帝时"削藩/加恩"快捷
    const f = F(fid); if (!f) return { ok: false };
    const p = P(); if (p.role !== 'emperor') return { ok: false, msg: '非君不可' };
    return issueEdict('cutFief', { faction: fid });
  }

  // ================= 称帝与皇权 =================
  function canClaim() {
    const S = DT.S, p = P(), out = [];
    if (p.role === 'emperor') return out;
    const own = Object.values(S.sites).filter(s => s.owner === 'player' || (p.faction === 'player' && s.owner === 'player')).length;
    const ownAny = Object.values(S.sites).filter(s => s.owner === p.faction && p.faction !== 'dayan').length;
    if (p.role === 'player' && own >= 3 && p.renown >= 100) out.push({ id: 'found', name: '祭天称帝', desc: '据有 ' + own + ' 城、声望 ' + Math.round(p.renown) + '，可于军中设坛祭天，建国称帝' });
    if (p.role === 'prince' && ownAny >= 4 && p.renown >= 90) out.push({ id: 'found', name: '藩王称帝', desc: '拥兵 ' + ownAny + ' 城，可改元称帝，与朝廷分庭抗礼' });
    if (S.sites.luoyang.owner === p.faction && p.faction !== 'dayan') out.push({ id: 'conquer', name: '入主京师', desc: '已据洛阳，可登基称帝，承继大统' });
    if (S.sites.luoyang.owner === 'player') out.push({ id: 'conquer', name: '入主京师', desc: '已据洛阳，可登基称帝，承继大统' });
    const coupOffices = ['chancellor', 'dajiangjun', 'taiwei', 'shangshuling', 'taifu'];
    const coupApp = S.appointments.find(a => a.charId === p.id && coupOffices.includes(a.office));
    if (coupApp && p.faction === 'dayan' && p.renown >= 80) out.push({ id: 'coup', name: '发动政变', desc: '身居' + (D.OFFICES[coupApp.office] ? D.OFFICES[coupApp.office].name : (p.post || '要职')) + '，可联络宿卫与朝臣，逼宫夺位（成败系于声望与人心）' });
    return out;
  }
  function claimEmperor(method, stateName) {
    const S = DT.S, p = P();
    const list = canClaim(); const item = list.find(x => x.id === method);
    if (!item) return { ok: false, msg: '条件未足，不能称帝' };
    if (method === 'coup') {
      // 成功率
      const sup = S.appointments.filter(a => { const c = S.chars[a.charId]; return c && c.alive && (c.rel || 0) > 35; }).length / Math.max(1, S.appointments.length);
      const mil = S.parties.filter(x => x.faction === 'dayan' && !x.dead && (x.leaderId === 'player' || (S.chars[x.leaderId] && (S.chars[x.leaderId].rel || 0) > 40))).reduce((s, x) => s + power(x.troops), 0) / Math.max(1, powerFaction('dayan'));
      const ch = clamp(0.18 + p.renown / 260 + sup * 0.35 + mil * 0.35 + (p.attrs.mei - 50) / 200 - (S.factions.dayan.prestige - 50) / 220, 0.05, 0.92);
      if (!chance(ch)) {
        p.relAll = -30;
        DT.chronicle('【政变】' + p.name + '谋变事泄，朝廷下诏讨逆', 'war');
        declareWar(p.faction === 'player' ? 'dayan' : p.faction, 'dayan');
        // 与朝廷决裂
        p.faction = 'player'; p.rank = 0; p.title = '';
        Object.values(S.factions).forEach(x => { if (x.type === 'vassal') x.loyalty = clamp(x.loyalty + 8, 0, 100); });
        return { ok: false, msg: '政变失败！事泄，朝廷下诏讨逆（成功率 ' + Math.round(ch * 100) + '%）' };
      }
    }
    // 登基
    const old = S.factions.dayan.rulerId ? S.chars[S.factions.dayan.rulerId] : null;
    if (method === 'coup' || method === 'conquer') {
      if (old && old.id !== p.id) { old.role = 'taishang'; old.title = '太上皇'; old.alive = method === 'coup'; if (!old.alive) old.deathDay = S.dayAbs; }
      // 吞并大晏
      p.faction = 'dayan'; S.factions.dayan.rulerId = p.id;
      for (const s of Object.values(S.sites)) if (s.owner === 'player') s.owner = 'dayan';
      if (S.factions.player) { S.factions.player.type = 'player'; }
      for (const f of Object.values(S.factions)) if (f.type === 'vassal') f.loyalty = clamp(f.loyalty - 10, 0, 100);
      Object.keys(S.diplo).forEach(k => { if (k.includes('player')) { const d = S.diplo[k]; if (d.status === 'war') d.status = 'peace'; } });
    } else {
      p.faction = 'player';
      const f = S.factions.player;
      f.type = 'central'; f.name = stateName || ('大' + (p.surname || '新')); f.short = f.name.slice(1, 2) || p.surname; f.capital = (Object.values(S.sites).find(s => s.owner === 'player') || {}).id || null;
      f.prestige = 60; f.stability = 60; f.treasury = p.money * 0.5;
      // 称帝即与旧朝对立
      const d = dip('player', 'dayan'); d.status = 'peace'; d.rel = 20;
      DT.chronicle('【开国】' + p.name + ' 于 ' + (f.capital ? S.sites[f.capital].name : '军中') + ' 祭天称帝，国号' + f.name, 'court');
    }
    p.role = 'emperor'; p.title = '皇帝'; p.rank = 9; p.post = '';
    S.flags.playerReign = true; S.flags.dynasty = method === 'coup' || method === 'conquer' ? (S.flags.dynasty || '大晏') : (S.factions[p.faction].name);
    p.prestige = 100;
    DT.tip('你已登基称帝，君临天下！', 'gold');
    S.inbox.push({ day: S.dayAbs, text: '登基大典：' + p.name + ' 即位称帝，改元建极', kind: 'court' });
    return { ok: true, msg: '登基称帝！' };
  }

  // 皇帝奏折
  function addMemorial(kind, title, text, data, target) {
    const S = DT.S; S.memorials = S.memorials || [];
    if (S.memorials.filter(m => m.status === '待批').length >= 6) return;
    S.memorials.push({ id: 'm' + (S.ax = (S.ax || 0) + 1), kind, title, text, data: data || {}, day: S.dayAbs, status: '待批', target: target ? target.name : '' });
  }
  function emperorDaily() {
    const S = DT.S, p = P();
    if (p.role !== 'emperor') return;
    S.memorials = S.memorials || [];
    const pending = S.memorials.filter(m => m.status === '待批');
    if (pending.length < 4 && chance(0.55)) {
      const r = apptRandomOfficer();
      const roll = chance(0.4) ? 'disaster' : chance(0.5) ? 'prince' : 'impeach';
      if (roll === 'disaster') {
        const s = pickRand(Object.values(S.sites).filter(x => x.owner === p.faction || x.owner === 'dayan'));
        if (s) addMemorial('disaster', s.name + '灾情急报', s.name + '奏：今岁水旱相继，民不聊生，请开仓赈济（需国库 400 两）。', { siteId: s.id }, { name: s.name });
      } else if (roll === 'prince') {
        const vs = Object.values(S.factions).filter(x => x.type === 'vassal');
        if (vs.length) { const v = pickRand(vs); addMemorial('prince', v.name + '上书', v.name + '遣使入朝，贡方物并请增封邑。', { faction: v.id }, { name: v.name }); }
      } else if (r) {
        addMemorial('impeach', '弹劾 ' + r.name, '御史弹劾 ' + r.name + '（' + r.post + '）贪墨枉法，请旨查办。', { charId: r.id }, r);
      }
    }
    // AI 自动审批（若玩家不批，不自动处理；仅标记超期）
    pending.forEach(m => { if (S.dayAbs - m.day > 12) { m.status = '留中'; } });
  }
  function apptRandomOfficer() {
    const S = DT.S; const a = S.appointments.filter(x => x.faction === 'dayan' || x.faction === P().faction);
    if (!a.length) return null; const t = a[Math.floor(Math.random() * a.length)]; return S.chars[t.charId] || null;
  }
  function pickRand(a) { return a.length ? a[Math.floor(Math.random() * a.length)] : null; }
  function handleMemorial(id, approve) {
    const S = DT.S, p = P(), m = (S.memorials || []).find(x => x.id === id);
    if (!m || m.status !== '待批' || p.role !== 'emperor') return { ok: false };
    m.status = approve ? '准奏' : '驳回';
    const fac = F(p.faction === 'dayan' ? 'dayan' : 'player');
    if (m.kind === 'disaster') {
      if (approve) { fac.treasury = Math.max(0, fac.treasury - 400); fac.stability = clamp(fac.stability + 4, 0, 100); DT.chronicle('【赈灾】帝准所请，开仓赈济' + m.target, 'court'); return { ok: true, msg: '准奏：拨银 400 两赈灾，民心大悦' }; }
      fac.stability = clamp(fac.stability - 4, 0, 100); return { ok: true, msg: '驳回：灾民失望，民心动摇' };
    }
    if (m.kind === 'prince') {
      const v = F(m.data.faction);
      if (approve) { fac.treasury = Math.max(0, fac.treasury - 300); v.treasury += 300; v.loyalty = clamp(v.loyalty + 9, 0, 100); return { ok: true, msg: '准奏：赐 ' + v.name + ' 银 300 两，忠诚 +9' }; }
      v.loyalty = clamp(v.loyalty - 6, 0, 100); return { ok: true, msg: '驳回：' + v.name + ' 怏怏而归，忠诚 -6' };
    }
    if (m.kind === 'impeach') {
      const c = S.chars[m.data.charId]; if (!c) return { ok: true };
      if (approve) { dismiss(c.id); c.corruption = 0; c.rel -= 15; DT.chronicle('【吏治】帝准弹劾，罢' + c.name + '之官', 'court'); return { ok: true, msg: '准奏：' + c.name + ' 被罢官，百官肃然' }; }
      c.rel += 4; fac.stability = clamp(fac.stability - 1, 0, 100); return { ok: true, msg: '驳回：' + c.name + ' 感激涕零' };
    }
    return { ok: true };
  }

  // ================= 任务 =================
  function genQuestOffer() {
    const S = DT.S, p = P();
    const near = Object.values(S.sites).filter(s => s.owner === p.faction || s.owner === 'dayan' || s.type !== 'zhai').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const here = near.filter(s => ['capital', 'zhou', 'jun', 'xian'].includes(s.type)).slice(0, 6);
    if (!here.length) return;
    const from = pickRand(here);
    const far = pickRand(Object.values(S.sites).filter(s => ['capital', 'zhou', 'jun'].includes(s.type) && s.id !== from.id && s.owner !== 'zei'));
    const types = ['deliver', 'bandit', 'recruit', 'tax', 'escort', 'grain', 'talent', 'feast'];
    const type = pickRand(types);
    let q = null;
    if (type === 'deliver' || type === 'escort') q = { type, title: type === 'deliver' ? '鸿雁传书' : '护送行旅', desc: (type === 'deliver' ? '将一封书信送往 ' : '护送一位贵人前往 ') + far.name + '。', siteId: from.id, to: far.id, toName: far.name, reward: { money: type === 'escort' ? ri(110, 190) : ri(70, 130), renown: 4, merit: 3, rel: 4 }, deadline: S.dayAbs + 30 };
    else if (type === 'bandit') q = { type, title: '清剿草寇', desc: '剿灭 ' + ri(2, 3) + ' 股流寇匪徒，保境安民。', count: 0, siteId: from.id, reward: { money: ri(130, 240), renown: 8, merit: 8, rel: 6 }, deadline: S.dayAbs + 45 };
    else if (type === 'recruit') q = { type, title: '招募乡勇', desc: '为官府募集 ' + 6 + ' 名乡勇。', count: 6, siteId: from.id, reward: { money: 110, renown: 3, merit: 6, rel: 5 }, deadline: S.dayAbs + 40 };
    else if (type === 'tax') { const cun = pickRand(Object.values(S.sites).filter(s => s.type === 'cun' && Math.hypot(s.x - from.x, s.y - from.y) < 420)); if (!cun) return; q = { type, title: '下乡催科', desc: '前往 ' + cun.name + ' 催缴赋税，收齐 ' + 80 + ' 两后回缴。', to: cun.id, toName: cun.name, need: 80, siteId: from.id, reward: { money: 60, renown: 3, merit: 5, rel: 4 }, deadline: S.dayAbs + 28 }; }
    else if (type === 'grain') q = { type, title: '调运粮草', desc: '筹办 ' + 12 + ' 石粮草交付官府。', need: 12, siteId: from.id, reward: { money: 95, renown: 3, merit: 5, rel: 4 }, deadline: S.dayAbs + 30 };
    else if (type === 'talent') q = { type, title: '访贤求才', desc: '寻访贤才 ' + (S.flags.talentName || '在野名士') + ' 并与之结交。', siteId: from.id, reward: { money: 140, renown: 10, merit: 6, rel: 6 }, deadline: S.dayAbs + 50 };
    else if (type === 'feast') q = { type, title: '校场夺魁', desc: '参加城中的比武大会并夺得头名。', siteId: from.id, reward: { money: 120, renown: 10, merit: 4, rel: 5 }, deadline: S.dayAbs + 35 };
    if (!q) return;
    q.id = 'q' + (S.questSeq++); q.from = from.id; q.fromName = from.name; q.giver = (from.lordId && S.chars[from.lordId]) ? S.chars[from.lordId].name : (officeHolder('taishou', from.id) || officeHolder('xianling', from.id) || {}).name || from.name + '官府';
    q.status = 'offer'; q.offerDay = S.dayAbs;
    S.quests.offers.push(q);
    if (S.quests.offers.length > 6) S.quests.offers.shift();
  }
  function acceptQuest(qid) {
    const S = DT.S; const i = S.quests.offers.findIndex(q => q.id === qid); if (i < 0) return { ok: false, msg: '任务已失效' };
    const q = S.quests.offers.splice(i, 1)[0]; q.status = 'active'; q.acceptDay = S.dayAbs; q.progress = 0; q.acceptYear = Math.floor(S.dayAbs / 360);
    S.quests.active.push(q); return { ok: true, msg: '已接取：' + q.title };
  }
  function finishQuest(q, fail) {
    const S = DT.S, p = P();
    q.status = fail ? 'failed' : 'done'; q.endDay = S.dayAbs;
    S.quests.active = S.quests.active.filter(x => x.id !== q.id);
    S.quests.done.unshift(q); if (S.quests.done.length > 20) S.quests.done.pop();
    if (fail) { p.renown = Math.max(0, p.renown - 3); return; }
    p.money += q.reward.money || 0; p.renown += q.reward.renown || 0; p.merit += q.reward.merit || 0;
    // 提高 giver 关系
    const giverId = q.from && S.sites[q.from] && S.sites[q.from].lordId;
    if (giverId && S.chars[giverId]) S.chars[giverId].rel = clamp((S.chars[giverId].rel || 0) + (q.reward.rel || 4), -100, 100);
    DT.tip('任务完成：' + q.title + '，得银 ' + (q.reward.money || 0) + ' 两、声望 +' + (q.reward.renown || 0), 'good');
  }
  function questDaily() {
    const S = DT.S, p = P();
    if (S.dayAbs % 3 === 0 && S.quests.offers.length < 4 && S.quests.offers.filter(q => S.dayAbs - q.offerDay < 20).length < 4) genQuestOffer();
    S.quests.offers = S.quests.offers.filter(q => S.dayAbs - q.offerDay < 25);
    for (const q of S.quests.active.slice()) {
      const done = (() => {
        if (q.type === 'deliver' || q.type === 'escort') return p.at === q.to;
        if (q.type === 'recruit') return totalTroops(p.troops) >= q.count;
        if (q.type === 'grain') return (p.food || 0) >= q.need;
        if (q.type === 'tax') return p.at === q.to && p.money >= q.need;
        if (q.type === 'bandit') return (q.progress || 0) >= (q.need || 3);
        if (q.type === 'talent') return (q.progress || 0) >= 1;
        if (q.type === 'feast') return (q.progress || 0) >= 1;
        if (q.type === 'exam') return p.exam.year >= q.acceptYear && p.exam.rank && p.exam.xiang >= 0 && (p.exam.passDay || S.dayAbs) >= q.acceptDay;
        return false;
      })();
      if (done) {
        if (q.type === 'grain') p.food -= q.need;
        else if (q.type === 'tax') p.money -= q.need;
        finishQuest(q, false);
      } else if (S.dayAbs > q.deadline) finishQuest(q, true);
    }
  }

  // ================= 队伍 AI =================
  function arriveParty(p) {
    const S = DT.S, st = p.tx != null ? null : null;
    if (p.kind === 'bandit') { if (p.goal && p.goal.type === 'raid') raidByBandit(p, p.goal.site); p.goal = null; return; }
    if (p.kind === 'caravan') { if (p.goal && p.goal.site && S.sites[p.goal.site]) { const f = F(p.faction); if (f) f.treasury += ri(30, 90); } p.goal = null; return; }
    if (p.goal && p.goal.type === 'attack' && p.goal.site) {
      const s = S.sites[p.goal.site];
      if (s && s.owner !== p.faction && !s.siege && totalTroops(p.troops) > 20) {
        s.siege = { by: p.faction, partyId: p.id, days: 0, need: 5 };
        p.status = 'siege';
        DT.chronicle('【兵戈】' + F(p.faction).name + '军兵临 ' + s.name + ' 城下', 'war');
        if (s.owner === P().faction || s.lordId === 'player') DT.tip('敌军兵临 ' + s.name + ' 城下！', 'bad');
        if (P().at === s.id && isMySite(s) && (s.owner === P().faction || s.owner === 'player')) { S.paused = true; S.flags.underSiege = s.id; }
      } else p.goal = null;
    }
  }
  function raidByBandit(p, sid) {
    const S = DT.S, s = S.sites[sid]; if (!s) return;
    s.wealth = Math.max(6, s.wealth - 7); s.security = Math.max(5, s.security - 8);
    if (s.owner === P().faction || s.lordId === 'player') DT.tip(s.name + ' 遭流寇劫掠，损失惨重', 'bad');
    DT.chronicle('【贼警】' + p.name + ' 劫掠 ' + s.name, 'war');
  }
  function partyDaily() {
    const S = DT.S, p = P();
    for (const q of S.parties) {
      if (!q.dead) continue;
      if (q.respawn > 0) { q.respawn--; if (q.respawn <= 0) respawnParty(q); }
      continue;
    }
    for (const q of S.parties) {
      if (q.dead) continue;
      if (q.kind === 'bandit') { banditThink(q); continue; }
      if (q.kind === 'caravan') { caravanThink(q); continue; }
      const f = F(q.faction);
      if (!f || f.dead || f.type === 'destroyed') { q.dead = true; q.troops = {}; q.goal = null; q.tx = null; q.ty = null; q.status = 'idle'; q.respawn = 0; continue; }
      const wars = warTargets(q.faction);
      if (wars.length) {
        const resting = q.retreatUntil && S.dayAbs < q.retreatUntil;
        if (resting) {
          // 新败之师退守本城，休整期间不再出击
          if (q.goal && q.goal.type === 'home' && q.tx == null && chance(0.4)) { const h = S.sites[q.home] || S.sites[f.capital]; if (h && Math.hypot(q.x - h.x, q.y - h.y) > 46) { q.tx = h.x + rnd(-14, 14); q.ty = h.y + rnd(-14, 14); } }
        } else {
          if (!q.goal || q.goal.type !== 'attack' || !S.sites[q.goal.site] || S.sites[q.goal.site].owner === q.faction) {
            if (chance(0.45)) {
              const tg = pickTargetSite(q.faction, wars, q);
              if (tg) { q.goal = { type: 'attack', site: tg.id }; q.tx = tg.x + rnd(-8, 8); q.ty = tg.y + rnd(-8, 8); }
            }
          }
          // 守城救援
          for (const s of Object.values(S.sites)) if (s.siege && s.owner === q.faction && q.status !== 'siege' && chance(0.3) && s.id !== (q.goal && q.goal.site)) { q.goal = { type: 'attack', site: s.id }; q.tx = s.x; q.ty = s.y; }
        }
      } else if (!q.goal || q.goal.type === 'attack') {
        q.goal = { type: 'home' };
        const h = S.sites[q.home] || S.sites[f.capital];
        if (h) { q.tx = h.x + rnd(-14, 14); q.ty = h.y + rnd(-14, 14); }
      } else if (!q.tx && q.goal && q.goal.type === 'home' && chance(0.15)) {
        const h = S.sites[q.home] || S.sites[f.capital];
        if (h) { q.tx = h.x + rnd(-16, 16); q.ty = h.y + rnd(-16, 16); }
      }
    }
    // AI 诸侯之间的野战
    aiFieldBattles();
    resolveSieges();
  }
  function pickTargetSite(fac, wars, q) {
    const S = DT.S; let best = null, bs = -1e9;
    for (const s of Object.values(S.sites)) {
      if (!wars.includes(s.owner) || s.siege) continue;
      if (s.type === 'zhai') continue;
      const d = Math.hypot(s.x - q.x, s.y - q.y);
      let sc = -d + (s.type === 'capital' || s.type === 'zhou' ? 160 : s.type === 'jun' ? 60 : 0) + (4 - garrisonPower(s) / 140);
      if (sc > bs) { bs = sc; best = s; }
    }
    return best;
  }
  function aiFieldBattles() {
    const S = DT.S;
    for (let i = 0; i < S.parties.length; i++) {
      const a = S.parties[i]; if (a.dead || !['lord', 'royal'].includes(a.kind)) continue;
      for (let j = i + 1; j < S.parties.length; j++) {
        const b = S.parties[j]; if (b.dead || !['lord', 'royal'].includes(b.kind)) continue;
        if (!isWar(a.faction, b.faction)) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) > 30) continue;
        // 战斗
        const pa = power(a.troops) * rnd(0.85, 1.15), pb = power(b.troops) * rnd(0.85, 1.15);
        const win = pa >= pb ? a : b, lose = win === a ? b : a;
        const ratio = Math.min(3, (win === a ? pa : pb) / Math.max(1, lose === a ? pa : pb));
        softenTroops(lose.troops, clamp(0.62 / ratio, 0.3, 0.8));
        softenTroops(win.troops, clamp(0.16 / ratio, 0.06, 0.3));
        // 败者退却/溃散
        if (totalTroops(lose.troops) < 15) { lose.dead = true; lose.respawn = ri(10, 22); lose.tx = null; lose.goal = null; lose.troops = {}; }
        else { const h = S.sites[lose.home] || S.sites[F(lose.faction).capital]; if (h) { lose.tx = h.x; lose.ty = h.y; lose.goal = { type: 'home' }; } }
        DT.chronicle('【战报】' + F(win.faction).name + '军在' + nearSiteName(win.x, win.y) + '大破' + F(lose.faction).name + '军', 'war');
        if (win.faction === P().faction || lose.faction === P().faction) DT.tip('前线战报：' + (win.faction === P().faction ? '我军告捷' : '我军失利'), win.faction === P().faction ? 'good' : 'bad');
        break;
      }
    }
  }
  function nearSiteName(x, y) { const S = DT.S; let best = null, bd = 1e9; for (const s of Object.values(S.sites)) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } } return best ? best.name + '一带' : '野外'; }
  function softenTroops(t, frac) { for (const k in t) { const n = Math.round((t[k] || 0) * frac); t[k] = Math.max(0, t[k] - n); if (t[k] === 0) delete t[k]; } }
  function respawnParty(q) {
    const S = DT.S, f = F(q.faction);
    q.status = 'idle';
    if (q.kind === 'bandit') { q.troops = { militia: ri(40, 70), archer: ri(10, 24) }; const h = S.sites[q.home] || S.sites.heifeng; q.x = h.x + rnd(-10, 10); q.y = h.y + rnd(-10, 10); q.dead = false; return; }
    if (!f || f.dead || f.type === 'destroyed') { q.dead = true; q.respawn = 0; return; }
    const cap = S.sites[f.capital] || S.sites.luoyang; q.troops = { militia: 100, spear: 50, archer: 50, cavalry: 30 }; q.x = cap.x; q.y = cap.y; q.dead = false; q.home = cap.id; q.respawn = 0;
  }
  function banditThink(q) {
    const S = DT.S, p = P();
    if (q.goal && q.goal.type === 'raid') return;
    if (chance(0.3)) {
      const cuns = Object.values(S.sites).filter(s => s.type === 'cun' && Math.hypot(s.x - q.x, s.y - q.y) < 330);
      if (cuns.length) { const c = pickRand(cuns); q.goal = { type: 'raid', site: c.id }; q.tx = c.x; q.ty = c.y; return; }
    }
    // 追击弱旅
    if (chance(0.25)) {
      const tgt = Object.values(S.sites).filter(s => s.type !== 'zhai' && Math.hypot(s.x - q.x, s.y - q.y) < 300);
      if (tgt.length) { const c = pickRand(tgt); q.tx = c.x + rnd(-20, 20); q.ty = c.y + rnd(-20, 20); }
    }
  }
  function caravanThink(q) {
    const S = DT.S; if (chance(0.5)) return;
    const cities = Object.values(S.sites).filter(s => ['capital', 'zhou', 'jun'].includes(s.type) && (s.owner === q.faction || dip(q.faction, s.owner).status !== 'war') && Math.hypot(s.x - q.x, s.y - q.y) < 600);
    if (cities.length) { const c = pickRand(cities); q.goal = { type: 'trade', site: c.id }; q.tx = c.x; q.ty = c.y; }
  }
  // 解围/守城得胜后：围城之师退兵回本城休整（10 日内不再犯）
  function retreatParty(q) {
    const S = DT.S; if (!q || q.dead) return;
    q.status = 'idle'; q.goal = { type: 'home' }; q.retreatUntil = S.dayAbs + 10;
    const f = F(q.faction);
    const h = S.sites[q.home] || S.sites[(f && f.capital) || 'luoyang'] || S.sites.luoyang;
    if (h) { q.tx = h.x + rnd(-14, 14); q.ty = h.y + rnd(-14, 14); } else { q.tx = q.ty = null; }
  }

  function resolveSieges() {
    const S = DT.S, p = P();
    for (const sid in S.sites) {
      const s = S.sites[sid], sg = s.siege; if (!sg) continue;
      const party = S.parties.find(q => q.id === sg.partyId);
      const drop = () => { s.siege = null; if (party && party.status === 'siege') party.status = 'idle'; };
      if (!party || party.dead || totalTroops(party.troops) < 10) { drop(); continue; }
      // 守方有玩家驻防 → 等待玩家亲征（不自动结算；玩家离城后照常结算）
      if (p.at === sid && isMySite(s)) { sg.playerDefend = true; continue; }
      if (isWar(s.owner, sg.by) === false) { drop(); continue; }
      const atk = power(party.troops), def = garrisonPower(s);
      if (atk > def * 1.1) {
        sg.days += 1 + (atk > def * 2 ? 0.5 : 0);
        // 断粮：守军损耗
        if (sg.days > 2) softenTroops(s.garrison, 0.06);
        if (sg.days >= sg.need) captureSite(sid, sg.by, party);
      } else {
        if (chance(0.5)) { softenTroops(party.troops, 0.12); if (totalTroops(party.troops) < 10) { party.dead = true; party.respawn = 18; drop(); DT.chronicle('【解围】' + s.name + '守军奋击，' + F(sg.by).name + '军溃退', 'war'); } }
        else sg.days += 0.3;
      }
    }
  }
  function captureSite(sid, newOwner, party, byPlayer) {
    const S = DT.S, s = S.sites[sid]; if (!s || s.owner === newOwner) return;
    const oldOwner = s.owner, oldName = (F(oldOwner) || {}).name || oldOwner, newName = (F(newOwner) || {}).name || newOwner;
    s.owner = newOwner; s.siege = null; s.lordId = null;
    s.garrison = s.type === 'cun' ? { militia: 10 } : { militia: 40, spear: 12, archer: 12, sword: 8 };
    s.wealth = Math.max(10, s.wealth - 10); s.security = Math.max(15, s.security - 15);
    if (party) { party.status = 'idle'; party.goal = null; party.tx = party.x; party.ty = party.y; }
    if (newOwner === 'dayan') { const a = S.appointments.find(x => x.office === 'taishou' && x.siteId === sid); if (a) s.lordId = a.charId; }
    DT.chronicle('【易帜】' + newName + '攻取 ' + s.name + '（原属' + oldName + '）', 'war');
    const p = P();
    if (newOwner === p.faction || byPlayer) DT.tip('我军攻克 ' + s.name + '！', 'gold');
    else if (oldOwner === p.faction) DT.tip(s.name + ' 陷落！', 'bad');
    if (s.type === 'capital') { const of = F(oldOwner); if (of) { of.prestige -= 15; of.stability -= 18; } }
    // 势力灭国判定
    const remain = Object.values(S.sites).filter(x => x.owner === oldOwner && x.type !== 'zhai').length;
    if (remain === 0 && F(oldOwner) && oldOwner !== 'dayan' && oldOwner !== 'player' && F(oldOwner).type !== 'bandit') {
      const of = F(oldOwner);
      // 玩家亲自攻取其最后一地（且得地者为玩家或其君主角色）→ 不由系统直接灭国，改由玩家抉择「受降 / 灭国」
      const mineConquest = byPlayer && (newOwner === 'player' || ['emperor', 'ruler', 'prince'].includes(p.role));
      if (mineConquest && !S.flags.fallenOffer) {
        S.flags.fallenOffer = { faction: oldOwner, name: of.name, siteId: sid, day: S.dayAbs };
        DT.chronicle('【亡国】' + of.name + ' 疆土尽失，社稷存亡待决', 'war');
        DT.tip('已尽取 ' + of.name + ' 之地！可决其降或灭其国', 'gold');
      } else {
        of.dead = true; of.type = 'destroyed';
        DT.chronicle('【灭国】' + of.name + '失其社稷，国除', 'war');
      }
    }
    if (newOwner === 'player') s.lordId = 'player';
    return true;
  }

  // ================= 降国处置：受降（为我所用）/ 灭国 =================
  function resolveFallen(fid, act) {
    const S = DT.S, p = P(), of = F(fid);
    const offer = S.flags.fallenOffer;
    if (!of || of.dead || of.type === 'destroyed') { if (offer && offer.faction === fid) S.flags.fallenOffer = null; return { ok: false, msg: '此国已亡', joined: [], granted: [] }; }
    S.flags.fallenOffer = null;
    const newFid = p.faction || 'player';
    const newFac = F(newFid) || F('player');
    const newName = (newFac && newFac.name) || '我';
    // 撤去该国在外围城，免其既降仍困我城
    for (const sid in S.sites) {
      const s = S.sites[sid], sg = s.siege;
      if (sg && sg.by === fid) {
        s.siege = null;
        const q = S.parties.find(x => x.id === sg.partyId);
        if (q && q.status === 'siege') { q.status = 'idle'; q.goal = null; q.tx = q.x; q.ty = q.y; }
      }
    }
    // 该国残部一律解散（避免亡国之后仍在图上流窜）
    const wipeArmy = () => S.parties.forEach(q => {
      if (q.faction === fid && !q.dead) { q.dead = true; q.troops = {}; q.goal = null; q.tx = null; q.ty = null; q.status = 'idle'; q.respawn = 0; q.retreatUntil = 0; }
    });
    // 原政权任命尽数撤销
    S.appointments = S.appointments.filter(a => a.faction !== fid);
    Object.values(S.chars).forEach(c => { if (c.faction === fid && c.post) c.post = ''; });

    if (act !== 'surrender') {
      of.dead = true; of.type = 'destroyed'; of.destroyedBy = newFid; of.surrenderedTo = null; of.mergedInto = null;
      wipeArmy();
      p.renown += 8; p.merit += 4;
      DT.chronicle('【灭国】' + of.name + ' 社稷倾覆，宗庙绝祀，其地尽归' + newName, 'war');
      DT.tip(of.name + ' 已亡，社稷不存', 'gold');
      return { ok: true, act: 'destroy', msg: of.name + ' 已灭，社稷不存，宗庙绝祀。', joined: [], granted: [] };
    }

    // ---- 受降：举国归附，国君与文武入君幕府为臣 ----
    of.dead = true; of.type = 'destroyed'; of.surrenderedTo = newFid; of.destroyedBy = newFid; of.mergedInto = newFid;
    wipeArmy();
    const pfid = p.familyId || 'fam_player';
    const fam = S.families[pfid];
    const joined = [], granted = [];
    const pool = Object.values(S.chars).filter(c => c.alive && c.faction === fid && c.id !== p.id && !p.prisoners.includes(c.id));
    const rulerId = of.rulerId;
    const brass = pool.filter(c => ['ruler', 'official', 'general', 'prince'].includes(c.role) && c.gender === 'male')
      .sort((a, b) => ((b.id === rulerId ? 1 : 0) - (a.id === rulerId ? 1 : 0)) || ((a.role === 'ruler' ? -1 : 0) - (b.role === 'ruler' ? -1 : 0)) || (((b.attrs.zheng || 0) + (b.attrs.tong || 0)) - ((a.attrs.zheng || 0) + (a.attrs.tong || 0))));
    brass.forEach(c => {
      c.formerFaction = c.formerFaction || fid; c.formerRole = c.formerRole || c.role; c.formerPost = c.formerPost || (c.post || '');
      c.formerTitle = c.title || '';
      c.isFallenRuler = (c.id === rulerId) || c.role === 'ruler';
      c.faction = newFid; c.role = 'follower'; c.post = '降臣'; c.title = ''; c.rank = 0;
      c.rel = clamp(Math.max(c.rel || 0, 45), 0, 100); c.seat = p.at || c.seat;
      if (fam && !fam.members.includes(c.id)) fam.members.push(c.id);
      joined.push(c);
    });
    // 其余妇孺、族眷、旧吏不再隶于亡国，改隶新主（保留原身份）
    pool.forEach(c => { if (c.faction === fid) { c.faction = newFid; c.post = ''; } });

    // 若君主已登基称帝：即刻授官——先补降国故地/本朝城池的地方主官，再补佐官
    if (p.role === 'emperor') {
      const rank = { capital: 0, zhou: 1, jun: 2, xian: 3 };
      const sites = Object.values(S.sites).filter(s => s.owner === newFid && ['capital', 'zhou', 'jun', 'xian'].includes(s.type))
        .sort((a, b) => ((a.id === (offer && offer.siteId) ? -1 : 0) - (b.id === (offer && offer.siteId) ? -1 : 0)) || ((rank[a.type] || 9) - (rank[b.type] || 9)));
      const officesFor = s => s.type === 'zhou' ? ['zhoumu', 'cishi'] : (s.type === 'jun' || s.type === 'capital') ? ['taishou', 'juncheng'] : ['xianling', 'xiancheng'];
      const vacant = (off, siteId) => !S.appointments.some(a => a.faction === newFid && a.office === off && (a.siteId || null) === (siteId || null));
      // 先每城授一名主官（每位降臣最多一职），再授佐官
      joined.forEach(c => {
        let done = false;
        for (const pass of [0, 1]) {
          if (done) break;
          for (const s of sites) {
            if (done) break;
            const offs = officesFor(s).slice(pass, pass + 1);
            for (const off of offs) {
              if (!vacant(off, s.id)) continue;
              if (assign(off, c.id, s.id, newFid)) {
                const o = D.OFFICES[off];
                granted.push({ id: c.id, name: c.name, office: o.name, site: s.name });
                done = true; break;
              }
            }
          }
        }
      });
    }
    const gold = Math.max(0, Math.round((of.treasury || 0) * 0.3));
    if (gold > 0) p.money += gold;
    if (newFac) { newFac.prestige = Math.min(100, (newFac.prestige || 50) + 4); }
    p.renown += 15; p.merit += 8; p.honor = (p.honor || 0) + 6;
    const head = joined.find(c => c.id === rulerId) || joined.find(c => c.formerRole === 'ruler') || joined[0];
    DT.chronicle('【受降】' + of.name + ' 举国归降，' + (head ? head.name : '其君臣') + ' 等' + joined.length + '人入' + newName + '为臣', 'war');
    DT.tip('受降：' + of.name + ' 君臣归附，入你幕府' + (granted.length ? '，已授 ' + granted.length + ' 人官职' : ''), 'gold');
    return {
      ok: true, act: 'surrender', msg: of.name + ' 举国归降，国君及文武 ' + joined.length + ' 人归入你麾下。',
      joined: joined.map(c => ({ id: c.id, name: c.name, formerRole: c.formerRole || '', formerTitle: c.formerTitle || '', isRuler: !!c.isFallenRuler, post: c.post || '降臣' })),
      granted, gold,
    };
  }

  // ================= 战斗结算 =================
  function onBattleEnd(ctx, res) {
    const S = DT.S, p = P();
    ctx = ctx || {}; res = res || {};
    const win = !!res.win;
    S.stats.battles++; if (win) S.stats.wins++;
    p.troops = res.troops || p.troops || {};
    // 敌方存活
    let enemyAlive = totalTroops(res.enemies);
    if (ctx.partyId) {
      const q = S.parties.find(x => x.id === ctx.partyId);
      if (q) {
        q.troops = res.enemies || {};
        if (totalTroops(q.troops) < 4) {
          q.dead = true; q.troops = {}; q.tx = null; q.ty = null; q.goal = null; q.status = 'idle';
          q.respawn = q.kind === 'bandit' ? ri(10, 16) : q.kind === 'caravan' ? 30 : ri(8, 18);
          if (q.kind !== 'bandit' && q.kind !== 'caravan' && ctx.leaderId) { /* 领主败走 */ }
        } else if (!win) { q.goal = null; }
      }
    }
    if (ctx.kind === 'arena') {
      if (win) {
        p.renown += 6; p.money += res.prize || 80; p.merit += 2;
        DT.tip('校场比武夺魁！得赏银 ' + (res.prize || 80) + ' 两、声望 +6', 'good');
        for (const q of S.quests.active) if (q.type === 'feast') q.progress = 1;
        DT.chronicle('【比武】' + p.name + ' 于 ' + nearSiteName(p.x, p.y) + '比武夺魁', 'world');
      } else DT.tip('比武落败，技不如人', 'info');
      return { msg: win ? '比武夺魁' : '比武落败' };
    }
    if (win) {
      // 击败围城之师 / 守城成功 → 解除我方城池之围，并令残敌退兵休整
      let lifted = false;
      if (ctx.partyId) {
        const q = S.parties.find(x => x.id === ctx.partyId);
        if (ctx.kind !== 'defend') {
          for (const sid2 in S.sites) {
            const s2 = S.sites[sid2], sg2 = s2.siege;
            if (sg2 && sg2.partyId === ctx.partyId && isMySite(s2)) {
              s2.siege = null; lifted = true;
              DT.tip('围城已解：' + s2.name + ' 转危为安！', 'gold');
              DT.chronicle('【解围】' + p.name + ' 于 ' + s2.name + ' 城下击退 ' + ((F(q ? q.faction : '') || {}).name || '敌军') + '，围城遂解', 'war');
            }
          }
        }
        if (lifted) { p.renown += 8; p.merit += 4; }
        if ((lifted || ctx.kind === 'defend') && q && !q.dead) { softenTroops(q.troops, 0.12); retreatParty(q); }
      }
      ctx._lifted = lifted;
      const loot = res.loot != null ? res.loot : Math.round(25 + power(ctx.enemyTroops || {}) * 0.5 + rnd(0, 30));
      p.money += loot; p.renown += ctx.renown || 4; p.merit += ctx.merit || 2; p.morale = clamp(p.morale + 8, 0, 100);
      p.xp += ctx.xp || Math.round(30 + power(ctx.enemyTroops || {}) * 1.3);
      p.troopXP = p.troopXP || {};
      for (const k in p.troops) p.troopXP[k] = (p.troopXP[k] || 0) + (p.troops[k] || 0) * 1.2 + 2;
      levelUpCheck();
      // 俘虏
      (ctx.captives || []).forEach(cid => { const c = S.chars[cid]; if (c && c.alive && !p.prisoners.includes(cid)) { p.prisoners.push(cid); c.captiveBy = 'player'; } });
      if (ctx.kind === 'siege' && ctx.siteId) {
        const s = S.sites[ctx.siteId];
        let newOwner = p.faction;
        if (p.faction === 'player' || p.role === 'emperor' || p.role === 'prince') newOwner = p.faction === 'player' ? 'player' : p.faction;
        if (s && s.owner !== newOwner) { captureSite(ctx.siteId, newOwner, null, true); }
        S.flags.lastCapture = { siteId: ctx.siteId, day: S.dayAbs, owner: newOwner };
      }
      if (ctx.kind === 'defend' && ctx.siteId) { const s = S.sites[ctx.siteId]; if (s) { s.siege = null; p.renown += 8; DT.chronicle('【守城】' + p.name + ' 坚守 ' + s.name + '，却敌于城下', 'war'); } }
      if (ctx.kind === 'bandit') {
        for (const q of S.quests.active) if (q.type === 'bandit') q.progress = (q.progress || 0) + 1;
        if (ctx.siteId && S.sites[ctx.siteId] && S.sites[ctx.siteId].type === 'zhai') { const z = S.sites[ctx.siteId]; z.garrison = { militia: 8 }; z.wealth = Math.max(6, z.wealth - 10); for (const s of Object.values(S.sites)) if (s.type === 'cun' && Math.hypot(s.x - z.x, s.y - z.y) < 300) s.security = Math.min(90, s.security + 8); DT.chronicle('【剿匪】' + p.name + ' 攻破 ' + z.name, 'world'); }
      }
      if (ctx.kind === 'raid') {
        const s = S.sites[ctx.siteId]; if (s) { p.money += 60; s.wealth = Math.max(8, s.wealth - 22); s.security = Math.max(8, s.security - 18); p.renown = Math.max(0, p.renown - 4); if (s.owner && s.owner !== 'zei') dip(p.faction, s.owner).rel = clamp(dip(p.faction, s.owner).rel - 15, -100, 100); DT.chronicle('【劫掠】' + p.name + ' 掠 ' + s.name, 'war'); }
      }
      return { msg: '大捷！缴获 ' + loot + ' 两' + (lifted ? ' · 围城已解' : '') };
    } else {
      p.renown = Math.max(0, p.renown - 3); p.morale = Math.max(0, p.morale - 16);
      p.money = Math.round(p.money * 0.55);
      softenTroops(p.troops, 0.2); // 溃散者
      if (ctx.kind === 'defend' && ctx.siteId && ctx.siteId) {
        const s = S.sites[ctx.siteId];
        if (s) {
          s.siege = null; captureIfPlayerLost(s, ctx);
          if (ctx.partyId) { const qd = S.parties.find(x => x.id === ctx.partyId); if (qd) { qd.status = 'idle'; qd.goal = null; qd.tx = qd.x; qd.ty = qd.y; } }
        }
      }
      if (res.escape) {
        const home = nearestOwnSite(); if (home) { p.x = home.x; p.y = home.y; p.at = home.id; }
        p.tx = p.ty = null; p.xp += 10;
        DT.tip('战败，仅以身免，损失惨重', 'bad');
      } else {
        const by = ctx.enemyFaction || (ctx.partyId && (S.parties.find(x => x.id === ctx.partyId) || {}).faction) || 'zei';
        p.captive = { by, since: S.dayAbs, days: 0, ransom: Math.round(80 + p.renown * 1.8 + Math.max(0, p.money) * 0.25) };
        DT.tip('兵败被俘！可缴纳赎金或设法脱身', 'bad');
        DT.chronicle('【败绩】' + p.name + ' 兵败为' + ((F(by) || {}).name || '贼') + '所俘', 'war');
      }
      return { msg: '战败' };
    }
  }
  function captureIfPlayerLost(s, ctx) {
    const S = DT.S; s.owner = ctx.enemyFaction || 'zei'; s.siege = null; s.lordId = null;
    s.garrison = { militia: 50, spear: 14, archer: 14 };
    DT.chronicle('【陷城】' + s.name + ' 失守', 'war'); DT.tip(s.name + ' 失守！', 'bad');
  }
  function levelUpCheck() {
    const p = P();
    while (p.xp >= p.xpNext) { p.xp -= p.xpNext; p.level++; p.xpNext = Math.round(p.xpNext * 1.35); p.attrPts = (p.attrPts || 0) + 2; p.skillPts = (p.skillPts || 0) + 2; p.maxHp = 100 + p.level * 6; p.hp = p.maxHp; DT.tip('等级提升！获得 2 点属性与 2 点技能点', 'gold'); }
  }
  function spendAttr(key) {
    const p = P(); if ((p.attrPts || 0) <= 0 || !(key in p.attrs)) return { ok: false, msg: '无可用属性点' };
    p.attrs[key] = clamp(p.attrs[key] + 3, 0, 99); p.attrPts--; p.partyCap = partyCap(); return { ok: true, msg: '属性提升：' + key };
  }
  function spendSkill(key) {
    const p = P(); if ((p.skillPts || 0) <= 0 || !(key in p.skills)) return { ok: false, msg: '无可用技能点' };
    p.skills[key] = clamp(p.skills[key] + 5, 0, 99); p.skillPts--; return { ok: true, msg: '技能提升：' + key };
  }

  // ================= 战败处置 =================
  function prisonerOptions(cid) {
    const p = P(), c = DT.S.chars[cid]; if (!c) return [];
    const isLord = ['prince', 'official', 'general', 'ruler', 'emperor', 'official'].includes(c.role) || c.rank >= 4 || (c.post || '').length > 0;
    const opt = [{ id: 'release', name: '释放', desc: '以德服人，声望与道义俱增' }];
    if (isLord) opt.push({ id: 'ransom', name: '索取赎金', desc: '按身份索要 ' + ransomOf(c) + ' 两' });
    opt.push({ id: 'recruit', name: '收为己用', desc: '晓以利害，劝其归附（取决于魅力、声望与关系）' });
    if (isLord) {
      opt.push({ id: 'vassal', name: '强迫称臣', desc: '迫其势力成为附庸' });
      opt.push({ id: 'hostage', name: '扣押为质', desc: '留作政治人质，可影响其势力外交' });
      opt.push({ id: 'marry', name: '政治联姻', desc: '令其家族适龄成员与你和亲（需有适龄未嫁女眷）' });
      opt.push({ id: 'tribute', name: '索贡', desc: '迫其势力岁岁纳贡' });
      if (c.faction && c.faction !== 'zei') opt.push({ id: 'cede', name: '索割城池', desc: '要求其势力割让一座城池' });
      opt.push({ id: 'execute', name: '处决', desc: '明正典刑，威慑天下（道义大损，结下死仇）' });
    }
    return opt;
  }
  function ransomOf(c) { return Math.round(80 + (c.rank || 0) * 70 + (c.prestige || 30) * 2 + (c.post ? 150 : 0)); }
  function disposePrisoner(cid, act, opt) {
    const S = DT.S, p = P(), c = S.chars[cid]; opt = opt || {};
    if (!c || !p.prisoners.includes(cid)) return { ok: false, msg: '非我方俘虏' };
    const remove = () => { p.prisoners = p.prisoners.filter(x => x !== cid); c.captiveBy = null; };
    const of = c.faction ? F(c.faction) : null;
    if (act === 'release') {
      remove(); c.rel = clamp((c.rel || 0) + 22, -100, 100); p.renown += 3; p.honor = (p.honor || 0) + 4;
      if (of) dip(p.faction, c.faction).rel = clamp(dip(p.faction, c.faction).rel + 6, -100, 100);
      DT.chronicle('【宽仁】' + p.name + ' 释 ' + c.name + ' 归', 'world'); return { ok: true, msg: '已释放 ' + c.name + '，声望 +3' };
    }
    if (act === 'ransom') {
      const m = ransomOf(c); if (!opt.force) { c.rel = clamp((c.rel || 0) - 8, -100, 100); }
      p.money += m; remove();
      if (of) of.treasury = Math.max(-500, of.treasury - m);
      return { ok: true, msg: '收赎金 ' + m + ' 两，释 ' + c.name };
    }
    if (act === 'recruit') {
      let ch = 0.22 + (p.attrs.mei - 45) / 220 + p.renown / 340 + (c.rel || 0) / 300 - (c.pers.loy || 50) / 320 - (c.rank || 0) * 0.006;
      if (opt.force) ch = 1;
      if (!chance(clamp(ch, 0.03, 0.95))) { c.rel = clamp((c.rel || 0) - 10, -100, 100); return { ok: false, msg: c.name + ' 宁死不降' }; }
      if (c.faction === 'dayan' && p.faction === 'dayan') return { ok: false, msg: '同朝之臣，不可私相招揽' };
      remove();
      if (of && of.offices) for (const k in of.offices) if (of.offices[k] === cid) of.offices[k] = null;
      S.appointments = S.appointments.filter(a => { if (a.charId === cid) { if (a.siteId && S.sites[a.siteId] && S.sites[a.siteId].lordId === cid) S.sites[a.siteId].lordId = null; return false; } return true; });
      c.role = 'follower'; c.post = '家臣'; c.faction = p.faction; c.rel = 62; c.seat = p.at || null; c.title = '';
      const pfid2 = p.familyId || 'fam_player';
      if (S.families[pfid2]) S.families[pfid2].members.push(cid); c.familyId = pfid2;
      DT.tip(c.name + ' 愿效犬马之劳，加入麾下', 'good');
      DT.chronicle('【归附】' + c.name + ' 归降 ' + p.name, 'world');
      return { ok: true, msg: c.name + ' 已收为己用（家臣）' };
    }
    if (act === 'vassal') {
      if (!of || c.faction === 'zei') return { ok: false, msg: '草寇无国可附' };
      let ch = 0.2 + (powerFaction(p.faction) / Math.max(1, powerFaction(c.faction)) - 1) * 0.35 + (c.rel || 0) / 300; if (opt.force) ch = 1;
      if (!chance(clamp(ch, 0.05, 0.95))) return { ok: false, msg: c.name + ' 拒不称臣' };
      of.vassalOf = p.faction; of.type = 'vassal'; of.loyalty = 46; of.tribute = 300;
      const d = dip(p.faction, c.faction); d.status = 'vassal'; d.rel = 50;
      remove();
      DT.chronicle('【臣服】' + of.name + ' 向 ' + p.name + ' 称臣', 'diplo');
      return { ok: true, msg: of.name + ' 已成附庸' };
    }
    if (act === 'hostage') {
      remove(); c.captiveBy = 'player';
      S.flags.hostages = S.flags.hostages || []; S.flags.hostages.push({ at: p.faction, of: c.faction, charId: cid, day: S.dayAbs });
      if (of) dip(p.faction, c.faction).hostage.push(cid);
      c.hostage = { at: p.faction, since: S.dayAbs };
      return { ok: true, msg: c.name + ' 已扣押为质，其国投鼠忌器' };
    }
    if (act === 'marry') {
      // 从对方家族找适龄未嫁女性
      const fam = c.familyId ? S.families[c.familyId] : null;
      let fem = Object.values(S.chars).find(x => x.alive && x.gender === 'female' && x.familyId === (c.familyId || '') && x.age >= 18 && x.age <= 34 && !x.husbandId && x.id !== cid);
      if (!fem) fem = Object.values(S.chars).find(x => x.alive && x.gender === 'female' && x.faction === c.faction && x.role === 'princess' && x.age >= 18 && x.age <= 30 && !x.husbandId);
      if (!fem) return { ok: false, msg: '对方家族暂无适龄未嫁之女' };
      const type = (p.wives || []).length ? 'concubine' : 'wife';
      const ok = forceWedPlayer(p, fem, type);
      if (!ok) return { ok: false, msg: '联姻未成' };
      remove(); c.rel = clamp((c.rel || 0) + 12, -100, 100);
      if (of) { const d = dip(p.faction, c.faction); d.rel = clamp(d.rel + 16, 0, 100); d.marriage = (d.marriage || 0) + 1; }
      return { ok: true, msg: '政治联姻已成：' + fem.name + (type === 'wife' ? ' 嫁与你和亲' : ' 入府为侧室') + '，' + (of ? of.name + ' 关系 +16' : '') };
    }
    if (act === 'tribute') {
      if (!of) return { ok: false, msg: '草寇无可索贡' };
      const d = dip(p.faction, c.faction);
      if (!chance(clamp(0.35 + (powerFaction(p.faction) / Math.max(1, powerFaction(c.faction)) - 1) * 0.4, 0.1, 0.95)) && !opt.force) return { ok: false, msg: c.name + ' 宁死不从' };
      d.status = 'tribute'; d.rel = 30; d.tribute = 200 + Math.round((c.rank || 0) * 30); of.tributaryOf = p.faction;
      remove();
      DT.chronicle('【朝贡】' + of.name + ' 向 ' + p.name + ' 岁贡 ' + d.tribute + ' 两', 'diplo');
      return { ok: true, msg: of.name + ' 岁贡 ' + d.tribute + ' 两' };
    }
    if (act === 'cede') {
      if (!of) return { ok: false, msg: '无可割之城' };
      const sid = opt.siteId;
      const targets = Object.values(S.sites).filter(s => s.owner === c.faction);
      const st = sid ? S.sites[sid] : pickRand(targets);
      if (!st || st.owner !== c.faction) return { ok: false, msg: '城池不属其国' };
      if (targets.length <= 1) return { ok: false, msg: '其国仅余一城，断不肯割' };
      if (!chance(clamp(0.3 + (powerFaction(p.faction) / Math.max(1, powerFaction(c.faction)) - 1) * 0.4, 0.1, 0.95)) && !opt.force) return { ok: false, msg: c.name + ' 断然拒绝割地' };
      st.owner = p.faction === 'dayan' ? 'dayan' : p.faction; st.lordId = p.faction === 'player' ? 'player' : null; st.siege = null; st.garrison = { militia: 30 };
      remove(); c.rel = clamp((c.rel || 0) - 14, -100, 100);
      if (of.type === 'vassal' && of.vassalOf === p.faction) of.loyalty = clamp(of.loyalty - 10, 0, 100);
      DT.tip('已受让 ' + st.name, 'good'); DT.chronicle('【割地】' + of.name + ' 将 ' + st.name + ' 割让与 ' + p.name, 'diplo');
      return { ok: true, msg: of.name + ' 割让 ' + st.name };
    }
    if (act === 'execute') {
      remove(); c.alive = false; c.deathDay = S.dayAbs; c.role = 'dead';
      p.renown = Math.max(0, p.renown - 2); p.honor = (p.honor || 0) - 18; p.prestige = (p.prestige || 0) + 6;
      c.rel = -100;
      for (const x of Object.values(S.chars)) if (x.alive && x.familyId && c.familyId && x.familyId === c.familyId) x.rel = clamp((x.rel || 0) - 50, -100, 100);
      for (const fid in S.factions) if (fid !== p.faction && fid !== 'zei' && dip(p.faction, fid).status !== 'war') dip(p.faction, fid).rel = clamp(dip(p.faction, fid).rel - 5, -100, 100);
      if (of) dip(p.faction, c.faction).rel = clamp(dip(p.faction, c.faction).rel - 25, -100, 100);
      DT.chronicle('【刑戮】' + p.name + ' 处决 ' + c.name + '，天下侧目', 'war');
      return { ok: true, msg: '已处决 ' + c.name + '（道义 −18，其家族结下死仇）' };
    }
    return { ok: false, msg: '无此处置' };
  }
  function forceWedPlayer(p, fem, type) {
    const S = DT.S;
    if (!fem || !fem.alive || fem.age < 18 || fem.husbandId) return false;
    p.wives = p.wives || []; p.concubines = p.concubines || [];
    if (type === 'wife') { if (p.wives.length) return false; p.wives.push(fem.id); fem.isConcubine = false; fem.title = '正妻'; }
    else { p.concubines.push(fem.id); fem.isConcubine = true; fem.title = '侧室'; }
    fem.husbandId = p.id; fem.rel = Math.max(0, fem.rel || 0) + 8;
    if (fem.familyId && S.families[fem.familyId]) { const fam = S.families[fem.familyId]; fam.allies = fam.allies || []; const pf = p.familyId || 'fam_player'; if (!fam.allies.includes(pf)) fam.allies.push(pf); }
    DT.chronicle('【联姻】' + fem.name + ' 嫁与 ' + p.name, 'family');
    return true;
  }

  // ================= 玩家行动辅助 =================
  function recruitPool(siteId) {
    const S = DT.S, s = S.sites[siteId], regions = D.PROVINCES[s.prov].region;
    const w = D.TROOP_BY_REGION[regions] || D.TROOP_BY_REGION['中原'];
    const ownerF = F(s.owner);
    // 只有乡勇/枪兵/弓手等基础兵在城中可招；骑兵看地区
    return { weights: w, capacity: Math.max(1, Math.round(s.pop * 0.05 + s.wealth * 0.12)), restock: 0 };
  }

  DT.sim = {
    P, F, site, dip, k2, isWar, totalTroops, power, troopText, charName, powerFaction, garrisonPower,
    effOf, appointmentsOf, officeHolder, officeAt, assign, dismiss, nearSite, price, buyPrice, sellPrice,
    tick, advanceDays, daily, playerSpeed, partyCap, partyCapBase, movePlayer, moveParties, releaseCaptive, payRansom, escapeCaptive,
    declareWar, makePeace, warTargets, diploCan, diploAct,
    canMarry, marry, giveBirth, familyDaily, succession, inheritPlayer,
    examDaily, bribeExam, onExamPass,
    issueEdict, applyEdict, edictDaily, rebel, vassalDaily, cutPrivilege,
    canClaim, claimEmperor, handleMemorial, addMemorial,
    genQuestOffer, acceptQuest, finishQuest, questDaily,
    onBattleEnd, levelUpCheck, spendAttr, spendSkill,
    prisonerOptions, disposePrisoner, ransomOf, recruitPool,
    captureSite, resolveFallen, nearSiteName, softenTroops, healTroops, desert, isWarAny: isWar, isMySite, retreatParty,
    playerIsEmperor, findHostage, addHostage, pickVacantXian, success: succession,
  };
})(typeof window !== 'undefined' ? window : globalThis);
