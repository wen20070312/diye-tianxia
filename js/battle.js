/* ============ 帝业：天下 · 实时战斗（野战/攻城/守城/比武） ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U;
  const B = (DT.Battle = {
    active: false, paused: false, opts: null, units: [], arrows: [], fx: [], t: 0,
    field: { w: 1800, h: 1300 }, cam: { x: 900, y: 650, zoom: 1 }, order: 'charge',
    morale: { 0: 100, 1: 100 }, reserve: { 0: [], 1: [] }, overflow: { 0: {}, 1: {} }, startN: { 0: 0, 1: 0 },
    fieldCap: { 0: 0, 1: 0 }, terrains: [], _terKey: '', _terMsgT: 0,
    wall: null, gate: null, player: null, playerDown: false, nextId: 1, endT: 0, endWin: null,
    msgT: 0, keys: {}, mouse: { x: 0, y: 0, down: false, rdown: false }, joy: { active: false, x: 0, y: 0 },
    ctx: null, canvas: null, dpr: 1, cw: 0, ch: 0, ground: null, canvasBound: false,
  });
  const TYPES = D.TROOPS;
  const ATK_TIME = 0.50, HIT_AT = 0.21;

  // ---------- 初始化 DOM ----------
  B.init = function () {
    if (B.canvasBound) return; B.canvasBound = true;
    B.canvas = U.$('#battle-canvas'); B.ctx = B.canvas.getContext('2d');
    U.$('#b-orders').addEventListener('click', e => {
      const b = e.target.closest('button[data-od]'); if (!b) return; B.setOrder(b.dataset.od);
    });
    window.addEventListener('keydown', e => {
      if (!B.active) return;
      B.keys[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key.toLowerCase() === 'j') { e.preventDefault(); B.tryAttack(); }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); B.togglePause(); }
      if (e.key === '1') B.setOrder('charge'); if (e.key === '2') B.setOrder('follow'); if (e.key === '3') B.setOrder('hold'); if (e.key === '4') B.setOrder('volley');
    });
    window.addEventListener('keyup', e => { if (B.active) B.keys[e.key.toLowerCase()] = false; });
    B.canvas.addEventListener('mousemove', e => { const r = B.canvas.getBoundingClientRect(); B.mouse.x = e.clientX - r.left; B.mouse.y = e.clientY - r.top; });
    B.canvas.addEventListener('mousedown', e => {
      if (!B.active) return; e.preventDefault();
      if (e.button === 0) { B.mouse.down = true; B.tryAttack(true); }
      if (e.button === 2) B.mouse.rdown = true;
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) B.mouse.down = false; if (e.button === 2) B.mouse.rdown = false; });
    B.canvas.addEventListener('contextmenu', e => e.preventDefault());
    // 触屏摇杆
    const joy = U.$('#joy'), knob = U.$('#joy-knob');
    let jid = null;
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); B.joy.active = true; B.joyBase = joy.getBoundingClientRect(); moveJoy(e); e.preventDefault(); });
    joy.addEventListener('pointermove', e => { if (jid === e.pointerId) moveJoy(e); });
    const jend = e => { if (jid === e.pointerId) { jid = null; B.joy.active = false; B.joy.x = B.joy.y = 0; knob.style.transform = ''; } };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    function moveJoy(e) {
      const r = B.joyBase || joy.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), max = r.width * 0.36;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      B.joy.x = dx / max; B.joy.y = dy / max; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    const atk = U.$('#bt-atk'), blk = U.$('#bt-block');
    atk.addEventListener('pointerdown', e => { e.preventDefault(); B.tryAttack(); B.touchAtk = true; });
    atk.addEventListener('pointerup', () => { B.touchAtk = false; });
    blk.addEventListener('pointerdown', e => { e.preventDefault(); B.touchBlock = true; });
    blk.addEventListener('pointerup', () => { B.touchBlock = false; }); blk.addEventListener('pointercancel', () => { B.touchBlock = false; });
  };

  B.resize = function () {
    if (!B.canvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    B.dpr = dpr; B.cw = w; B.ch = h;
    B.canvas.width = Math.round(w * dpr); B.canvas.height = Math.round(h * dpr);
    const base = Math.max(0.55, Math.min(1.55, w < 720 ? w / 540 : Math.min(w / 1080, h / 820)));
    const wk = B.opts && (B.opts.kind === 'siege' || B.opts.kind === 'defend') ? 0.8 : 1;
    const big = B.totalN > 1100 ? 0.76 : B.totalN > 500 ? 0.88 : 1;
    B.cam.zoom = Math.max(0.46, Math.min(1.55, base * wk * big));
  };

  // ---------- 大规模战场配置 ----------
  const MAXB = 2000; // 单场战斗参战总兵力上限（双方合计）
  B.MAX = MAXB;
  const CELL = 68;

  // 布阵区域：按战场类型划分两军站位（大地图：1800×1300，城墙在 y=500）
  const WALL_Y = 500, SIDE_PAD = 60;
  function fieldRects(kind) {
    const F = B.field;
    const inCity = { x0: SIDE_PAD, x1: F.w - SIDE_PAD, yTop: 30, yBot: WALL_Y - 40 };
    const outField = { x0: SIDE_PAD, x1: F.w - SIDE_PAD, yTop: WALL_Y + 100, yBot: F.h - 30 };
    if (kind === 'siege') return { 0: { r: outField, frontTop: true }, 1: { r: inCity, frontTop: false } };
    if (kind === 'defend') return { 0: { r: inCity, frontTop: false }, 1: { r: outField, frontTop: true } };
    if (kind === 'arena') return {
      0: { r: { x0: F.w / 2 - 260, x1: F.w / 2 + 260, yTop: 760, yBot: 860 }, frontTop: true },
      1: { r: { x0: F.w / 2 - 260, x1: F.w / 2 + 260, yTop: 560, yBot: 650 }, frontTop: false },
    };
    // 野战：两军列大阵对峙，前排初始相距 300 世界单位
    return {
      0: { r: { x0: SIDE_PAD, x1: F.w - SIDE_PAD, yTop: 800, yBot: F.h - 30 }, frontTop: true },
      1: { r: { x0: SIDE_PAD, x1: F.w - SIDE_PAD, yTop: 30, yBot: 500 }, frontTop: false },
    };
  }
  // 军阵槽位：把 cap 名士卒排成密集方阵（列数随战场宽度自适应）
  function formationSlot(i, cap, geo) {
    const F = B.field, r = geo.r, span = r.x1 - r.x0;
    const cols = Math.max(1, Math.min(Math.max(1, cap), Math.floor(span / 17)));
    const rows = Math.max(1, Math.ceil(cap / cols));
    const sx = Math.min(26, span / cols);
    const sy = Math.min(24, (r.yBot - r.yTop) / Math.max(1, rows - 1 || 1));
    const row = Math.floor(i / cols), col = i % cols;
    const x = (r.x0 + r.x1) / 2 + (col - (cols - 1) / 2) * sx + ((row % 2) ? sx * 0.22 : -sx * 0.22);
    const y = geo.frontTop ? r.yTop + row * sy : r.yBot - row * sy;
    return { x: U.clamp(x, r.x0 + 8, r.x1 - 8), y: U.clamp(y, r.yTop, r.yBot) };
  }

  // ---------- 战场地形（带实际效果） ----------
  const TER = (B.TER = {
    plain:  { name: '草地', spd: 1.00, cav: 1.00, take: 1.00, atk: 1.00, rng: 1.00, short: '无特殊', desc: '开阔平地，行动如常' },
    road:   { name: '官道', spd: 1.18, cav: 1.08, take: 1.00, atk: 1.00, rng: 1.00, short: '移速+18%', desc: '官道行军，移速 +18%' },
    forest: { name: '森林', spd: 0.74, cav: 0.70, take: 0.86, atk: 0.96, rng: 0.90, noCharge: true, short: '移速-26%｜减伤14%', desc: '林间行动迟缓：移速 -26%（骑兵额外减速）· 受击伤害 -14% · 弓弩被林木遮挡伤害 -10% · 骑兵无法冲锋' },
    hill:   { name: '丘陵', spd: 0.86, cav: 0.80, take: 0.88, atk: 1.00, rng: 1.12, short: '移速-14%｜减伤12%｜远程+12%', desc: '据高临下：移速 -14%（骑兵额外减速）· 受击伤害 -12% · 弓弩居高伤害 +12%' },
    water:  { name: '浅滩', spd: 0.55, cav: 0.62, take: 1.12, atk: 0.94, rng: 1.00, noCharge: true, short: '移速-45%｜易伤12%', desc: '涉水而行：移速 -45%（骑兵额外减速）· 受击伤害 +12% · 骑兵无法冲锋 · 攻击 -6%' },
    marsh:  { name: '泥沼', spd: 0.62, cav: 0.66, take: 1.06, atk: 0.95, rng: 1.00, noCharge: true, short: '移速-38%｜易伤6%', desc: '泥泞难行：移速 -38%（骑兵额外减速）· 受击伤害 +6% · 骑兵无法冲锋 · 攻击 -5%' },
    paved:  { name: '石板', spd: 1.00, cav: 0.86, take: 1.00, atk: 1.00, rng: 1.00, short: '城内街巷', desc: '城内石板街巷，骑兵稍缓' },
  });

  // 生成当前战斗的地形（按绘制/覆盖顺序：后面的覆盖前面的判定）
  function buildTerrain(kind) {
    const F = B.field;
    if (kind === 'arena') return [];
    if (kind === 'siege' || kind === 'defend') {
      const W = WALL_Y;
      return [
        { t: 'paved', x: 0, y: 0, w: F.w, h: W, label: '城内石板' },
        { t: 'road', x: 190, y: 1092, w: F.w - 380, h: 76, label: '驰道' },
        { t: 'road', x: F.w / 2 - 104, y: W + 66, w: 208, h: F.h - W - 66, label: '官道' },
        { t: 'hill', x: 470, y: 900, r: 200, ry: 140, label: '丘陵' },
        { t: 'hill', x: 1360, y: 840, r: 190, ry: 135, label: '丘陵' },
        { t: 'forest', x: 200, y: 790, r: 165, ry: 130, label: '森林' },
        { t: 'forest', x: 1600, y: 1010, r: 190, ry: 150, label: '森林' },
        { t: 'forest', x: 400, y: 1240, r: 140, ry: 70, label: '森林' },
        { t: 'marsh', x: 1440, y: 660, r: 150, ry: 50, label: '泥沼' },
        { t: 'water', x: 90, y: W + 22, w: F.w - 180, h: 50, label: '护城河' },
        { t: 'road', x: F.w / 2 - 108, y: W + 14, w: 216, h: 66, br: true, label: '城门石桥' },
        { t: 'road', x: 360, y: W + 14, w: 120, h: 66, br: true, label: '木桥' },
        { t: 'road', x: 1320, y: W + 14, w: 120, h: 66, br: true, label: '木桥' },
      ];
    }
    // 野战 / 剿匪：中央官道跨河石桥，两翼丘陵、森林、泥沼
    return [
      { t: 'road', x: F.w / 2 - 44, y: 0, w: 88, h: F.h, label: '官道' },
      { t: 'hill', x: 420, y: 380, r: 190, ry: 130, label: '丘陵' },
      { t: 'hill', x: 1420, y: 410, r: 170, ry: 125, label: '丘陵' },
      { t: 'hill', x: 630, y: 1105, r: 165, ry: 110, label: '丘陵' },
      { t: 'forest', x: 190, y: 220, r: 155, ry: 125, label: '森林' },
      { t: 'forest', x: 1640, y: 230, r: 150, ry: 125, label: '森林' },
      { t: 'forest', x: 170, y: 1080, r: 165, ry: 135, label: '森林' },
      { t: 'forest', x: 1620, y: 1090, r: 175, ry: 135, label: '森林' },
      { t: 'marsh', x: 340, y: 752, r: 140, ry: 48, label: '泥沼' },
      { t: 'marsh', x: 1470, y: 590, r: 130, ry: 44, label: '泥沼' },
      { t: 'water', x: 0, y: 640, w: F.w, h: 76, label: '河流' },
      { t: 'road', x: F.w / 2 - 58, y: 626, w: 116, h: 104, br: true, label: '石桥' },
    ];
  }

  function terrainAt(x, y) {
    const arr = B.terrains;
    if (!arr || !arr.length) return { k: 'plain', d: TER.plain, name: '草地' };
    let hit = null;
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      if (f.w) { if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) hit = f; }
      else { const dx = (x - f.x) / f.r, dy = (y - f.y) / (f.ry || f.r); if (dx * dx + dy * dy <= 1) hit = f; }
    }
    if (!hit) return { k: 'plain', d: TER.plain, name: '草地' };
    const d = TER[hit.t] || TER.plain;
    return { k: hit.t, d, name: hit.label || d.name };
  }
  B.terrainAt = terrainAt;

  // ---------- 开始战斗 ----------
  B.start = function (opts) {
    B.init();
    B.opts = opts; B.active = true; B.paused = false; B.t = 0; B.nextId = 1; B.endT = 0; B.endWin = null;
    B.units = []; B.arrows = []; B.fx = []; B.morale = { 0: 100, 1: 100 }; B.reserve = { 0: [], 1: [] }; B.overflow = { 0: {}, 1: {} };
    B.terrains = buildTerrain(opts.kind); B._terKey = ''; B._terMsgT = 0;
    B.player = null; B.playerDown = false; B.order = opts.order || 'charge'; B.touchAtk = false; B.touchBlock = false;
    B.keys = {}; B.mouse.down = false; B.mouse.rdown = false; B.joy.x = B.joy.y = 0;
    B._grid = null; B.reinfT = 0; B.geo = null;
    const F = B.field;
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    document.body.classList.toggle('touch-battle', !!touch);
    document.body.classList.add('in-battle');
    U.$('#battle').classList.remove('hidden');

    // 统计双方兵力（不逐人展开，支持数万乃至数百万大军）
    const leader = opts.enemyLeader ? mkUnit(1, opts.enemyLeader.key || 'guard', 0, 0, { name: opts.enemyLeader.name, hpMul: 2.0, atkMul: 1.25, leader: true }) : null;
    const allyLeaderKey = opts.allyLeader ? opts.allyLeader.key : null;
    const allyLead = allyLeaderKey ? mkUnit(0, allyLeaderKey, 0, 0, { name: opts.allyLeader.name, hpMul: 1.7, atkMul: 1.15, leader: true }) : null;
    const hasP = opts.player !== false ? 1 : 0;

    const aC = troopCounts(opts.allies), eC = troopCounts(opts.enemies);
    const bodyA = aC.total, bodyE = eC.total;
    // 参战规模：整场战斗总兵力不超过 2000（可用 opts.cap 限制小规模战斗）
    const LIMIT = Math.max(2, Math.min(MAXB, opts.cap || MAXB));
    let keepA = bodyA, keepE = bodyE;
    const fixed = hasP + (allyLead ? 1 : 0) + (leader ? 1 : 0);
    const budget = Math.max(2, LIMIT - fixed);
    if (bodyA + bodyE > budget) {
      if (bodyA <= Math.floor(budget / 2)) { keepA = bodyA; keepE = Math.max(0, budget - bodyA); }
      else if (bodyE <= Math.floor(budget / 2)) { keepE = bodyE; keepA = Math.max(0, budget - bodyE); }
      else { keepA = Math.max(1, Math.round(budget * bodyA / (bodyA + bodyE))); keepE = Math.max(1, budget - keepA); }
    }
    // 名额分配：按兵种比例抽取上场部队，其余先编后备队（最多 300），再余留营未接战
    const remA = { counts: Object.assign({}, aC.counts), total: bodyA };
    const remE = { counts: Object.assign({}, eC.counts), total: bodyE };
    let allyList = drawForce(remA.counts, keepA); deductForce(remA, allyList);
    let enemyList = drawForce(remE.counts, keepE); deductForce(remE, enemyList);
    B.reserve[0] = drawReserve(remA, Math.min(300, remA.total));
    B.reserve[1] = drawReserve(remE, Math.min(300, remE.total));
    B.overflow[0] = remainingToOverflow(remA);
    B.overflow[1] = remainingToOverflow(remE);

    B.startN[0] = allyList.length + hasP + (allyLead ? 1 : 0);
    B.startN[1] = enemyList.length + (leader ? 1 : 0);
    B.fieldCap = { 0: keepA + hasP + (allyLead ? 1 : 0), 1: Math.max(1, keepE) };
    B.totalN = B.startN[0] + B.startN[1];
    // 规模缩放：兵多则小人、简化绘制、拉远视野
    B.unitScale = B.totalN > 1400 ? 0.56 : B.totalN > 800 ? 0.62 : B.totalN > 420 ? 0.7 : B.totalN > 220 ? 0.84 : 1;
    B.lod = B.unitScale < 0.9;

    B.resize();
    B.ground = makeGround(opts.kind);

    // 城墙（耐久按守军规模缩放）
    B.wall = null; B.gate = null;
    if (opts.kind === 'siege' || opts.kind === 'defend') {
      const defSide = opts.kind === 'defend' ? 0 : 1;
      const defN = defSide === 0 ? B.startN[0] : B.startN[1];
      const wf = Math.max(1, defN / 110);
      const hp0 = Math.round((520 + (opts.wallHp || 0)) * wf);
      B.wall = { y: WALL_Y, x0: SIDE_PAD, x1: F.w - SIDE_PAD, gateX0: F.w / 2 - 80, gateX1: F.w / 2 + 80, hp: hp0, max: hp0, defSide };
    }

    // 布阵
    const geo = fieldRects(opts.kind); B.geo = geo;
    const puPos = { x: F.w / 2, y: geo[0].frontTop ? geo[0].r.yTop + 30 : geo[0].r.yBot - 26 };
    let allySpawned = 0;
    // 玩家
    if (hasP) {
      const pu = B.player = mkUnit(0, 'player', puPos.x, puPos.y, { player: true });
      const p = DT.sim.P();
      pu.name = p.name; pu.hp = pu.maxHp = 100 + (p.level || 1) * 6 + (p.attrs.ti || 50) * 0.5;
      pu.atk = 13 + (p.attrs.wu || 50) * 0.2 + (p.skills.wu || 0) * 0.12; pu.def = 3 + (p.attrs.ti || 50) * 0.05;
      pu.spd = 108 + (p.attrs.wu || 50) * 0.12; pu.range = 50; pu.cd = 0.52; pu.weapon = ((p.items && p.items.weapon) || '铁剑');
      B.units.push(pu); allySpawned++;
    }
    if (allyLead) { place(allyLead, puPos.x - 44, puPos.y); B.units.push(allyLead); allySpawned++; }
    for (let i = 0; i < allyList.length; i++) {
      const s = formationSlot(i, allyList.length, geo[0]);
      B.units.push(mkUnit(0, allyList[i].k, s.x, s.y, {})); allySpawned++;
    }
    let enemySpawned = 0;
    if (leader) { place(leader, F.w / 2, geo[1].frontTop ? geo[1].r.yTop + 10 : geo[1].r.yBot - 10); B.units.push(leader); enemySpawned++; }
    for (let i = 0; i < enemyList.length; i++) {
      const key = enemyList[i].k || enemyList[i];
      const s = formationSlot(i, enemyList.length, geo[1]);
      B.units.push(mkUnit(1, key, s.x, s.y, {})); enemySpawned++;
    }
    // 守城方弓手站墙（攻城时守军，守城时玩家一方）
    if (B.wall) {
      const dSide = opts.kind === 'defend' ? 0 : 1;
      const dN = dSide === 0 ? B.startN[0] : B.startN[1];
      const wallN = Math.min(26, Math.max(6, Math.round(dN * 0.06)));
      let placed = 0;
      for (const u of B.units) {
        if (placed >= wallN) break;
        if (u.side === dSide && (u.type === 'archer' || u.type === 'crossbow')) {
          u.x = B.wall.x0 + 40 + (placed + 0.5) * ((B.wall.x1 - B.wall.x0 - 80) / wallN); u.y = B.wall.y - 14; placed++;
        }
      }
    }
    // 初始朝向
    B.units.forEach(u => { u.x0 = u.x; u.y0 = u.y; u.thinkT = Math.random() * 0.5; });

    // 相机
    B.cam.x = F.w / 2; B.cam.y = (B.player ? B.player.y : puPos.y) - ((opts.kind === 'siege' || opts.kind === 'defend') ? 45 : 0);
    B.cam.zoom = Math.min(B.cam.zoom, 1.4);
    B.setOrder(B.order, true);
    U.$('#b-kind').textContent = opts.title || '野战';
    U.$('#b-msg').textContent = ''; U.$('#b-msg').classList.remove('show');
    U.$('#b-pause-tip').classList.add('hidden');
    updateHud();
    showMsg(opts.msg || (opts.kind === 'siege' ? '攻城！破门而入，拿下此城' : opts.kind === 'defend' ? '守城！坚守待援，击退来敌' : opts.kind === 'arena' ? '比武开始！' : '两军相遇，列阵迎敌！'));
  };

  function place(u, x, y) { u.x = x; u.y = y; }
  function troopCounts(troops) {
    const counts = {}; let total = 0;
    for (const k in (troops || {})) { const n = Math.max(0, Math.floor(+troops[k] || 0)); if (n > 0) { counts[k] = (counts[k] || 0) + n; total += n; } }
    return { counts, total };
  }
  // 按比例从兵力池抽取 need 人上场（保持兵种混编），返回 {k} 列表
  function drawForce(counts, need) {
    const keys = Object.keys(counts), list = [];
    if (!keys.length || need <= 0) return list;
    let total = 0; for (const k of keys) total += counts[k];
    if (need >= total) {
      for (const k of keys) for (let i = 0; i < counts[k]; i++) list.push({ k });
      return list;
    }
    const pool = {}, rem = []; let used = 0;
    for (const k of keys) { const ex = counts[k] * need / total, n = Math.floor(ex); pool[k] = n; used += n; rem.push({ k, r: ex - n }); }
    rem.sort((a, b) => b.r - a.r);
    let left = need - used, i = 0;
    while (left > 0 && i < rem.length * 4 + 40) { const it = rem[i % rem.length]; if (pool[it.k] < counts[it.k]) { pool[it.k]++; left--; } i++; }
    for (const k of keys) { const m = Math.min(pool[k] || 0, counts[k]); for (let j = 0; j < m; j++) list.push({ k }); }
    for (let j = list.length - 1; j > 0; j--) { const q = Math.floor(Math.random() * (j + 1)); const t = list[j]; list[j] = list[q]; list[q] = t; }
    return list;
  }
  function deductForce(state, list) {
    for (const it of list) { const k = it.k || it; if (state.counts[k] > 0) { state.counts[k]--; state.total--; } }
  }
  function drawReserve(state, need) {
    const out = [], keys = Object.keys(state.counts);
    if (!keys.length) return out;
    while (out.length < need) {
      let any = false;
      for (const k of keys) { if (state.counts[k] > 0 && out.length < need) { out.push(k); state.counts[k]--; state.total--; any = true; } }
      if (!any) break;
    }
    return out;
  }
  function remainingToOverflow(state) {
    const ov = {};
    for (const k in state.counts) if (state.counts[k] > 0) ov[k] = state.counts[k];
    return ov;
  }
  function mkUnit(side, key, x, y, o) {
    o = o || {};
    const d = TYPES[key] || TYPES.militia; const isP = key === 'player';
    const hp = (isP ? 110 : d.hp) * (o.hpMul || 1);
    const u = {
      id: B.nextId++, side, key, name: o.name || (isP ? '你' : d.name), isPlayer: isP, isLeader: !!o.leader,
      x, y, hp, maxHp: hp, atk: (isP ? 22 : d.atk) * (o.atkMul || 1), def: d.def, spd: isP ? 110 : d.spd * 0.62,
      range: d.range, cd: d.cd, cdT: Math.random() * 0.4, dmgType: d.dmg, type: isP ? 'guard' : d.type,
      alive: true, atkT: 0, hitDone: false, hitT: 0, thinkT: 0, target: null, face: side === 0 ? -Math.PI / 2 : Math.PI / 2,
      chargeT: 0, chargeReady: true, moving: false, bob: Math.random() * 6, deadT: 0, blocked: false,
      savedX: x, savedY: y, swing: 0, shield: (d.type === 'inf' || d.type === 'guard') ? 1 : 0, walk: 0,
    };
    return u;
  }

  B.setOrder = function (od, silent) {
    B.order = od;
    U.$$('#b-orders button').forEach(b => b.classList.toggle('on', b.dataset.od === od));
    if (od === 'retreat') { endBattle(false, { escape: true, retreat: true }); return; }
    if (!silent) showMsg({ charge: '全军冲锋！', follow: '随我冲杀！', hold: '列阵坚守！', volley: '弓弩齐射，自由射击！' }[od] || '');
    for (const u of B.units) if (u.alive) { u.savedX = u.x; u.savedY = u.y; u.forcedTarget = null; }
  };

  B.togglePause = function () {
    if (!B.active) return; B.paused = !B.paused;
    U.$('#b-pause-tip').classList.toggle('hidden', !B.paused);
  };

  function showMsg(t) { const el = U.$('#b-msg'); if (!el) return; el.textContent = t; el.classList.add('show'); B.msgT = 1.6; }

  // ---------- 战斗更新 ----------
  B.update = function (dt) {
    if (!B.active) return;
    if (B.paused) return;
    dt = Math.min(dt, 0.05);
    B.t += dt;
    const F = B.field;
    if (B.msgT > 0) { B.msgT -= dt; if (B.msgT <= 0) U.$('#b-msg').classList.remove('show'); }

    // 玩家输入
    const p = B.player;
    if (p && p.alive) {
      let mx = 0, my = 0;
      if (B.keys['w'] || B.keys['arrowup']) my -= 1; if (B.keys['s'] || B.keys['arrowdown']) my += 1;
      if (B.keys['a'] || B.keys['arrowleft']) mx -= 1; if (B.keys['d'] || B.keys['arrowright']) mx += 1;
      if (B.joy.active) { mx += B.joy.x; my += B.joy.y; }
      const m = Math.hypot(mx, my); const blocking = B.mouse.rdown || B.keys['shift'] || B.touchBlock;
      p.blocking = blocking;
      if (m > 0.08) {
        const sp = p.spd * (blocking ? 0.5 : 1) * terrainAt(p.x, p.y).d.spd * dt * Math.min(1, m);
        tryMove(p, p.x + mx / m * sp, p.y + my / m * sp);
        if (m > 0.3 && !B.mouse.aiming) p.face = Math.atan2(my, mx);
      }
      // 朝鼠标
      if (B.mouse.x || B.mouse.y) {
        const wp = screenToWorld(B.mouse.x, B.mouse.y); p.face = Math.atan2(wp.y - p.y, wp.x - p.x);
      }
      if (B.touchAtk) { const t = nearestEnemy(p, 9999); if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x); }
      p.moving = m > 0.08;
      const tp = terrainAt(p.x, p.y);
      if (tp.k !== B._terKey) {
        B._terKey = tp.k;
        if (tp.k !== 'plain' && tp.k !== 'paved' && B.t - (B._terMsgT || 0) > 4) { B._terMsgT = B.t; showMsg('地形：' + tp.name + ' — ' + tp.d.desc); }
      }
    }
    // 单位
    buildGrid();
    for (const u of B.units) updateUnit(u, dt);
    // 增援
    reinforce();
    // 箭矢
    updateArrows(dt);
    // 特效
    for (let i = B.fx.length - 1; i >= 0; i--) { const f = B.fx[i]; f.t += dt; if (f.t > f.life) B.fx.splice(i, 1); }
    // 分离
    separate();
    // 清理死者
    for (let i = B.units.length - 1; i >= 0; i--) { const u = B.units[i]; if (!u.alive) { u.deadT += dt; if (u.deadT > 0.9) B.units.splice(i, 1); } }
    // 相机跟随
    let fx = B.cam.x, fy = B.cam.y;
    if (p && p.alive) { fx = p.x; fy = p.y; } else { let cx = 0, cy = 0, n = 0; for (const u of B.units) if (u.alive && u.side === 0) { cx += u.x; cy += u.y; n++; } if (n) { fx = cx / n; fy = cy / n; } }
    if (B.wall) fy = Math.max(300, Math.min(F.h - 255, fy));
    B.cam.x += (fx - B.cam.x) * Math.min(1, dt * 5); B.cam.y += (fy - B.cam.y) * Math.min(1, dt * 5);
    // 视野夹取在地面范围内
    { const hw = B.cw / B.cam.zoom / 2, hh = B.ch / B.cam.zoom / 2, pad = B.groundPad || 0;
      B.cam.x = F.w <= hw * 2 - pad * 2 ? F.w / 2 : Math.max(hw - pad, Math.min(F.w + pad - hw, B.cam.x));
      B.cam.y = F.h <= hh * 2 - pad * 2 ? F.h / 2 : Math.max(hh - pad, Math.min(F.h + pad - hh, B.cam.y)); }
    // 胜负
    const aAlive = countSide(0), eAlive = countSide(1);
    const aTot = aAlive + B.reserve[0].length, eTot = eAlive + B.reserve[1].length;
    if (B.endWin === null) {
      if (eTot === 0) B.endWin = true;
      else if (aTot === 0) B.endWin = false;
    }
    if (B.endWin !== null) {
      B.endT += dt; if (B.endT > 0.9) { const escaped = B.endWin === false && p && p.alive; endBattle(B.endWin, { escape: escaped && !p.captured }); }
    }
    updateHud();
  };

  // ---------- 空间网格（两千人混战时的邻域查询） ----------
  function buildGrid() {
    const g = new Map();
    for (let i = 0; i < B.units.length; i++) {
      const u = B.units[i]; if (!u.alive || u.gone) continue;
      const k = (Math.floor(u.x / CELL) + 2) * 1000 + (Math.floor(u.y / CELL) + 2);
      let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(u);
    }
    B._grid = g;
  }
  function gridNear(x, y, r) {
    const g = B._grid; if (!g) return null;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    const rad = Math.max(1, Math.ceil(r / CELL));
    const out = [];
    for (let ix = cx - rad; ix <= cx + rad; ix++) for (let iy = cy - rad; iy <= cy + rad; iy++) {
      const a = g.get((ix + 2) * 1000 + (iy + 2)); if (a) for (let j = 0; j < a.length; j++) out.push(a[j]);
    }
    return out;
  }
  function countSide(side) { let n = 0; for (const u of B.units) if (u.alive && u.side === side && !u.gone) n++; return n; }
  function nearestEnemy(u, maxD, wallBlock) {
    const w = (wallBlock && B.wall && B.wall.hp > 0) ? B.wall : null;
    const myTop = u.y < (w ? w.y : 0);
    const md = maxD || 1e9; let best = null, bd = md * md;
    if (B._grid) {
      const local = gridNear(u.x, u.y, Math.min(md, 240));
      if (local) {
        for (let i = 0; i < local.length; i++) {
          const v = local[i]; if (!v.alive || v.side === u.side || v.gone) continue;
          if (w && ((v.y < w.y) !== myTop)) continue;
          const dx = v.x - u.x, dy = v.y - u.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = v; }
        }
        if (best || md <= 260) return best;
      }
    }
    for (const v of B.units) {
      if (!v.alive || v.side === u.side || v.gone) continue;
      if (w && ((v.y < w.y) !== myTop)) continue;
      const dx = v.x - u.x, dy = v.y - u.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = v; }
    }
    return best;
  }
  function nearestEnemyTo(x, y, side, maxD, wallBlock) {
    const w = (wallBlock && B.wall && B.wall.hp > 0) ? B.wall : null;
    const myTop = y < (w ? w.y : 0);
    const md = maxD || 1e9; let best = null, bd = md * md;
    if (B._grid) {
      const local = gridNear(x, y, Math.min(md, 240));
      if (local) {
        for (let i = 0; i < local.length; i++) {
          const v = local[i]; if (!v.alive || v.side === side || v.gone) continue;
          if (w && ((v.y < w.y) !== myTop)) continue;
          const dx = v.x - x, dy = v.y - y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = v; }
        }
        if (best || md <= 260) return best;
      }
    }
    for (const v of B.units) {
      if (!v.alive || v.side === side || v.gone) continue;
      if (w && ((v.y < w.y) !== myTop)) continue;
      const dx = v.x - x, dy = v.y - y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = v; }
    }
    return best;
  }

  function tryMove(u, nx, ny) {
    const F = B.field, r = 12;
    nx = U.clamp(nx, 16, F.w - 16); ny = U.clamp(ny, 16, F.h - 16);
    const w = B.wall;
    if (w) {
      const cy = u.y < w.y, nyc = ny < w.y;
      if (cy !== nyc) {
        if (w.hp > 0) {
          // 撞墙/门：不可通过
          if (u.side !== w.defSide && u.x > w.gateX0 - 24 && u.x < w.gateX1 + 24) { u.atGate = true; }
          ny = cy ? Math.min(ny, w.y - r) : Math.max(ny, w.y + r);
          nx = U.clamp(nx, w.x0 + r, w.x1 - r);
          u.blocked = true;
        }
      } else u.atGate = false;
    }
    u.x = nx; u.y = ny;
  }

  function updateUnit(u, dt) {
    if (!u.alive) return;
    if (u.hitT > 0) u.hitT -= dt;
    if (u.cdT > 0) u.cdT -= dt;
    if (u.chargeT > 0) u.chargeT -= dt; else if (u.type === 'cav' || u.type === 'heavycav') u.chargeReady = true;
    if (u.isPlayer) { playerCombat(u, dt); return; }
    const p = B.player;
    // 目标
    u.thinkT -= dt;
    if (u.thinkT <= 0 || !u.target || !u.target.alive) {
      u.thinkT = 0.45 + Math.random() * 0.35;
      u.target = pickTarget(u);
    }
    let t = u.target;
    const isRanged = u.type === 'archer' || u.type === 'crossbow';
    // 行为：坚守 / 跟随 / 冲锋
    const followR = 200;
    if (B.order === 'hold') {
      const hx = u.x0, hy = u.y0, hd = Math.hypot(u.x - hx, u.y - hy);
      if (hd > 46) { moveTo(u, hx, hy, dt, 1); u.moving = hd > 52; return; }
      if (!t || Math.hypot(t.x - u.x, t.y - u.y) > (u.type === 'archer' || u.type === 'crossbow' ? u.range : u.range + 26)) { u.moving = false; return; }
    } else if (B.order === 'follow' && p && p.alive) {
      const pd = Math.hypot(p.x - u.x, p.y - u.y);
      if (pd > followR && (!t || Math.hypot(t.x - u.x, t.y - u.y) > 150)) { moveTo(u, p.x + ((u.id % 7) - 3) * 24, p.y + ((u.id % 5) - 2) * 20 - 10, dt, 1); u.moving = true; return; }
    }
    if (!t) {
      // 攻城方无同侧敌人可打：涌向城门、砸门
      if (B.wall && B.wall.hp > 0 && u.side !== B.wall.defSide && !isRanged) {
        const w = B.wall;
        if (u.atGate) { u.moving = false; u.face = u.side === 0 ? -Math.PI / 2 : Math.PI / 2; attackGate(u, dt); return; }
        // 已挤到门前：合力撞门
        if (u.x > w.gateX0 - 14 && u.x < w.gateX1 + 14 && u.y > w.y - 16 && u.y < w.y + 76) {
          u.moving = false; u.face = u.side === 0 ? -Math.PI / 2 : Math.PI / 2; attackGate(u, dt); return;
        }
        const gx = (w.gateX0 + w.gateX1) / 2 + ((u.id % 9) - 4) * 14;
        const gy = w.y + 22 + (u.id % 6) * 9;
        if (Math.hypot(gx - u.x, gy - u.y) > 10) { moveTo(u, gx, gy, dt, 1); u.moving = true; } else { u.moving = false; }
        return;
      }
      u.moving = false; return;
    }
    const d = Math.hypot(t.x - u.x, t.y - u.y);
    if (isRanged) {
      if (d < 90) { // 后退
        const ang = Math.atan2(u.y - t.y, u.x - t.x); const trb = terrainAt(u.x, u.y).d.spd; tryMove(u, u.x + Math.cos(ang) * u.spd * 0.8 * trb * dt, u.y + Math.sin(ang) * u.spd * 0.8 * trb * dt); u.face = ang + Math.PI; u.moving = true;
      } else if (d > u.range - 10) { moveTo(u, t.x, t.y, dt, 1); u.moving = true; }
      else { u.moving = false; u.face = Math.atan2(t.y - u.y, t.x - u.x); if (u.cdT <= 0 && !u.atkT) startAttack(u, t); }
    } else {
      const reach = u.range + 14;
      if (d > reach) {
        // 攻城：门前挡路时打门
        if (u.atGate && B.wall && B.wall.hp > 0) { attackGate(u, dt); u.moving = false; u.face = u.side === 0 ? -Math.PI / 2 : Math.PI / 2; return; }
        // 撞墙未到门：沿墙根涌向城门
        if (B.wall && B.wall.hp > 0 && u.side !== B.wall.defSide && u.y > B.wall.y && u.y < B.wall.y + 74 && (u.x < B.wall.gateX0 - 20 || u.x > B.wall.gateX1 + 20)) {
          const gx = (B.wall.gateX0 + B.wall.gateX1) / 2 + ((u.id % 7) - 3) * 12;
          moveTo(u, gx, B.wall.y + 26 + (u.id % 4) * 9, dt, 1); u.moving = true; return;
        }
        moveTo(u, t.x, t.y, dt, u.type === 'cav' || u.type === 'heavycav' ? 1.18 : 1); u.moving = true;
        // 冲锋：远距离且冷却好
        if ((u.type === 'cav' || u.type === 'heavycav') && d > 120 && u.chargeReady && !terrainAt(u.x, u.y).d.noCharge) { u.chargeT = 1.4; u.chargeReady = false; }
      } else {
        u.moving = false; u.face = Math.atan2(t.y - u.y, t.x - u.x);
        if (u.cdT <= 0 && !u.atkT) startAttack(u, t);
      }
    }
    if (u.atkT > 0) {
      u.atkT -= dt; u.swing = 1 - u.atkT / ATK_TIME;
      const elapsed = ATK_TIME - u.atkT;
      if (!u.hitDone && elapsed >= HIT_AT) {
        u.hitDone = true;
        if (isRanged) shootArrow(u, t);
        else meleeHit(u, t, d);
      }
      if (u.atkT <= 0) { u.atkT = 0; u.cdT = u.cd * (0.9 + Math.random() * 0.2); }
    }
  }
  function pickTarget(u) {
    const ranged = u.type === 'archer' || u.type === 'crossbow';
    if (B.order === 'volley' && ranged) return nearestEnemy(u, u.range + 40) || nearestEnemy(u, 9999);
    if (B.order === 'hold') {
      const r = ranged ? u.range : u.range + 40;
      return nearestEnemyTo(u.x, u.y, u.side, r, !ranged);
    }
    return nearestEnemy(u, 9999, !ranged);
  }
  function moveTo(u, tx, ty, dt, mul) {
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < 1) return;
    const tr = terrainAt(u.x, u.y).d;
    let sp = u.spd * (mul || 1) * tr.spd;
    if (u.type === 'cav' || u.type === 'heavycav') sp *= tr.cav;
    if (u.chargeT > 0) sp *= 1.45;
    tryMove(u, u.x + dx / d * sp * dt, u.y + dy / d * sp * dt);
    u.face = Math.atan2(dy, dx); u.walk += dt * 9;
  }
  function startAttack(u, t) { u.atkT = ATK_TIME; u.hitDone = false; u.swing = 0; u.target = t; if (t) u.face = Math.atan2(t.y - u.y, t.x - u.x); }

  function dmgTo(att, def, mult) {
    let dmg = att.atk * (0.86 + Math.random() * 0.28) * (mult || 1);
    // 地形修正：受击方所处地形减伤/易伤；攻方所处地形影响攻击与弓弩
    if (def && typeof def.x === 'number' && typeof def.y === 'number') dmg *= terrainAt(def.x, def.y).d.take;
    if (att && typeof att.x === 'number' && typeof att.y === 'number') {
      const atr = terrainAt(att.x, att.y).d;
      dmg *= atr.atk;
      if (att.type === 'archer' || att.type === 'crossbow') dmg *= atr.rng;
    }
    // 兵种克制
    if (att.type === 'spear' && (def.type === 'cav' || def.type === 'heavycav')) dmg *= 1.75;
    if (att.type === 'crossbow' && def.def >= 6) dmg *= 1.35;
    dmg *= 10 / (10 + def.def * (att.type === 'crossbow' ? 0.45 : 0.9));
    if (def.blocking) dmg *= 0.3;
    if (def.isPlayer && def.blocking) dmg *= 0.35;
    return Math.max(1.5, dmg);
  }
  function meleeHit(u, t, d) {
    if (!t || !t.alive) { t = nearestEnemy(u, u.range + 30, true) || null; if (!t) return; }
    const dist = Math.hypot(t.x - u.x, t.y - u.y);
    if (dist > u.range + 34) { return; }
    let mult = 1;
    if (u.isPlayer) mult *= 1 + (u.swingCrit || 0);
    if (u.chargeT > 0 && (u.type === 'cav' || u.type === 'heavycav')) {
      const dtr = terrainAt(t.x, t.y).d;
      if (dtr.noCharge) { mult *= 1.12; }
      else { mult *= u.type === 'heavycav' ? 1.85 : 1.55; spawnRing(t.x, t.y, '#f0c27a'); }
      u.chargeT = 0;
    }
    if (u.type === 'guard') mult *= 1.1;
    const dmg = dmgTo(u, t, mult);
    damageUnit(t, dmg, u);
    spawnSpark((t.x + u.x) / 2, (t.y + u.y) / 2 - 14, '#ffe6b0');
  }
  function attackGate(u, dt) {
    const w = B.wall; if (!w || w.hp <= 0) return;
    if (u.cdT > 0) return;
    u.cdT = u.cd * 0.9;
    const gx = (w.gateX0 + w.gateX1) / 2;
    w.hp = Math.max(0, w.hp - u.atk * 1.6); spawnSpark(gx + Math.random() * 40 - 20, w.y, '#d9b06a');
    if (w.hp <= 0) { spawnRing(gx, w.y, '#ffd27a'); showMsg('城门已破！杀入城中！'); B.fx.push({ kind: 'boom', x: gx, y: w.y, t: 0, life: 0.8 }); }
    updateHud();
  }
  function shootArrow(u, t) {
    if (!t || !t.alive) return;
    if (B.arrows.length > 700) return;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.max(1, Math.hypot(dx, dy));
    B.arrows.push({ x: u.x + Math.cos(u.face) * 10, y: u.y - 18 + Math.sin(u.face) * 6, tx: t.x, ty: t.y - 16, target: t, side: u.side, sp: u.type === 'crossbow' ? 620 : 520, dmg: u.atk, dmgType: u.dmgType, from: u, life: d / 520 + 0.1, t: 0, cross: u.type === 'crossbow' });
  }
  function updateArrows(dt) {
    for (let i = B.arrows.length - 1; i >= 0; i--) {
      const a = B.arrows[i]; a.t += dt;
      if (a.target && a.target.alive) { a.tx = a.target.x; a.ty = a.target.y - 16; }
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      const step = a.sp * dt;
      if (d <= step || a.t >= a.life + 0.5) {
        if (a.target && a.target.alive && Math.hypot(a.target.x - a.x, a.target.y - 14 - a.y) < 26) {
          const dmg = dmgTo({ atk: a.from.atk, type: a.from.type, x: a.from.x, y: a.from.y }, a.target, 1) * 0.95;
          damageUnit(a.target, dmg, a.from);
        }
        spawnSpark(a.x, a.y, '#e8dcc0'); B.arrows.splice(i, 1); continue;
      }
      a.x += dx / d * step; a.y += dy / d * step; a.ang = Math.atan2(dy, dx);
    }
  }
  function damageUnit(t, dmg, src) {
    if (!t.alive) return;
    if (t.isPlayer && t.blocking) dmg *= 0.32;
    t.hp -= dmg; t.hitT = 0.16;
    if (!t.isPlayer) { t.x += (src ? Math.sign(t.x - src.x) : 0) * 2; }
    if (t.hp <= 0) {
      t.hp = 0; t.alive = false; t.deadT = 0;
      B.morale[t.side] = Math.max(0, B.morale[t.side] - 100 / Math.max(8, B.startN[t.side] * 1.4));
      if (t.isLeader) { B.morale[t.side] = Math.max(0, B.morale[t.side] - 14); if (t.side === 1) showMsg(t.name + ' 已被斩于阵前！'); else showMsg('我方主将阵亡！'); }
      if (t.isPlayer) { B.playerDown = true; B.morale[0] = Math.max(0, B.morale[0] - 22); showMsg('你已负伤倒地……'); }
      spawnRing(t.x, t.y, t.side === 0 ? '#8fd4c0' : '#e07a6a');
    }
  }
  function playerCombat(u, dt) {
    if (u.atkT > 0) {
      u.atkT -= dt; u.swing = 1 - u.atkT / ATK_TIME;
      const elapsed = ATK_TIME - u.atkT;
      if (!u.hitDone && elapsed >= HIT_AT) {
        u.hitDone = true;
        const reach = u.range + 14; let hit = 0;
        for (const v of B.units) {
          if (!v.alive || v.side === 0) continue;
          if (B.wall && B.wall.hp > 0 && ((v.y < B.wall.y) !== (u.y < B.wall.y))) continue;
          const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy);
          if (d > reach + 10) continue;
          const ang = Math.atan2(dy, dx); let da = Math.abs(ang - u.face); if (da > Math.PI) da = Math.PI * 2 - da;
          if (da < 1.15) { const dmg = dmgTo(u, v, 1.0 + (u.combo || 0) * 0.06); damageUnit(v, dmg, u); hit++; }
        }
        if (hit) { u.combo = Math.min(5, (u.combo || 0) + 1); spawnSpark(u.x + Math.cos(u.face) * 40, u.y + Math.sin(u.face) * 40 - 10, '#ffe6b0'); }
        // 攻门
        if (B.wall && B.wall.hp > 0 && u.side !== B.wall.defSide && Math.abs(u.y - B.wall.y) < 56 && u.x > B.wall.gateX0 - 30 && u.x < B.wall.gateX1 + 30) { B.wall.hp = Math.max(0, B.wall.hp - u.atk * 2.2); spawnSpark(u.x, B.wall.y, '#d9b06a'); if (B.wall.hp <= 0) showMsg('城门已破！'); }
      }
      if (u.atkT <= 0) { u.atkT = 0; u.cdT = u.cd; }
    }
    if (u.cdT > 0) u.cdT -= dt;
  }
  B.tryAttack = function (fromMouse) {
    if (!B.active || B.paused) return;
    const u = B.player; if (!u || !u.alive || u.atkT > 0 || u.cdT > 0) return;
    if (fromMouse && (B.mouse.x || B.mouse.y)) { const wp = screenToWorld(B.mouse.x, B.mouse.y); u.face = Math.atan2(wp.y - u.y, wp.x - u.x); }
    else { const t = nearestEnemy(u, 200); if (t) u.face = Math.atan2(t.y - u.y, t.x - u.x); }
    u.atkT = ATK_TIME; u.hitDone = false; u.swing = 0;
  };
  function pushApart(a, b) {
    if (Math.abs(a.x - b.x) > 20 || Math.abs(a.y - b.y) > 20) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.1, min = a.isPlayer || b.isPlayer ? 15 : 17;
    if (d < min) { const push = (min - d) / 2; const ux = dx / d, uy = dy / d; if (!a.isPlayer) { a.x -= ux * push; a.y -= uy * push; } if (!b.isPlayer) { b.x += ux * push; b.y += uy * push; } }
  }
  function separate() {
    const g = B._grid;
    if (g) {
      for (const a of B.units) {
        if (!a.alive || a.gone) continue;
        const cx = Math.floor(a.x / CELL), cy = Math.floor(a.y / CELL);
        for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iy = cy - 1; iy <= cy + 1; iy++) {
          const arr = g.get((ix + 2) * 1000 + (iy + 2)); if (!arr) continue;
          for (let k = 0; k < arr.length; k++) {
            const b = arr[k]; if (b.id <= a.id || !b.alive || b.gone) continue;
            pushApart(a, b);
          }
        }
      }
      return;
    }
    const us = B.units.filter(u => u.alive);
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) pushApart(us[i], us[j]);
  }
  function reinforce() {
    if (B.t < 0.6) return;
    if (B.t - (B.reinfT || 0) < 0.9) return;
    B.reinfT = B.t;
    const geo = B.geo || fieldRects(B.opts.kind);
    for (const side of [0, 1]) {
      if (!B.reserve[side].length) continue;
      const alive = countSide(side);
      const capSide = Math.max(1, B.fieldCap[side] || B.startN[side]);
      if (alive > capSide * 0.72) continue;
      const n = Math.min(B.reserve[side].length, Math.max(4, Math.min(capSide - alive, Math.ceil(capSide * 0.05))));
      const r = geo[side].r, top = geo[side].frontTop;
      for (let i = 0; i < n; i++) {
        const key = B.reserve[side].shift();
        const slot = formationSlot(i, Math.max(n, 8), geo[side]);
        const u = mkUnit(side, key, U.clamp(slot.x, r.x0 + 20, r.x1 - 20), top ? r.yTop + 8 + (i % 3) * 12 : r.yBot - 8 - (i % 3) * 12, {});
        u.x0 = u.x; u.y0 = u.y; B.units.push(u);
      }
      if (side === 0) showMsg('后备队投入战场！'); else showMsg('敌军援兵已至！');
    }
  }
  function ovCount(side) { let n = 0; const ov = B.overflow[side] || {}; for (const k in ov) n += ov[k]; return n; }

  // ---------- 结束 ----------
  function endBattle(win, extra) {
    if (!B.active) return; B.active = false; B.paused = false;
    B._grid = null;
    extra = extra || {};
    const result = { win: !!win, troops: {}, enemies: {}, kills: 0, escape: !!extra.escape, retreat: !!extra.retreat };
    for (const u of B.units) {
      if (u.key === 'player') continue;
      if (u.alive && !u.gone) { (u.side === 0 ? result.troops : result.enemies)[u.key] = ((u.side === 0 ? result.troops : result.enemies)[u.key] || 0) + 1; }
    }
    for (const k of B.reserve[0]) result.troops[k] = (result.troops[k] || 0) + 1;
    for (const k of B.reserve[1]) result.enemies[k] = (result.enemies[k] || 0) + 1;
    const ovA = B.overflow[0] || {}, ovB = B.overflow[1] || {};
    if (!win) {
      // 败北：接战士卒部分溃回，留营未接战的大军多数有序退走
      for (const k in result.troops) result.troops[k] = Math.floor(result.troops[k] * 0.35);
      if (!result.escape && B.player && B.player.alive) result.escape = Math.random() < 0.5;
      if (result.retreat) {
        result.troops = {}; for (const k in (B.opts.allies || {})) result.troops[k] = Math.floor((B.opts.allies[k] || 0) * 0.85); result.escape = true;
      } else {
        for (const k in ovA) if (ovA[k] > 0) result.troops[k] = (result.troops[k] || 0) + Math.floor(ovA[k] * 0.8);
      }
      for (const k in ovB) if (ovB[k] > 0) result.enemies[k] = (result.enemies[k] || 0) + ovB[k];
    } else {
      // 胜利：留营未接战的大军完好无损（战后一并归队）
      for (const k in ovA) if (ovA[k] > 0) result.troops[k] = (result.troops[k] || 0) + ovA[k];
      for (const k in ovB) if (ovB[k] > 0) result.enemies[k] = (result.enemies[k] || 0) + ovB[k];
    }
    document.body.classList.remove('in-battle', 'touch-battle');
    U.$('#battle').classList.add('hidden');
    document.body.classList.remove('touch-battle');
    const cb = B.opts.onEnd; B.opts = null;
    if (cb) cb(result);
  }
  B.endBattle = endBattle;
  B.surrender = function () { if (B.active) { endBattle(false, { escape: false }); } };

  // ---------- 绘制 ----------
  function screenToWorld(sx, sy) {
    const z = B.cam.zoom, dpr = B.dpr;
    return { x: (sx - B.cw / 2) / z + B.cam.x, y: (sy - B.ch / 2) / z + B.cam.y };
  }
  function updateHud() {
    const a = countSide(0) + B.reserve[0].length + ovCount(0), e = countSide(1) + B.reserve[1].length + ovCount(1);
    const ae = U.$('#b-ally-n'), ee = U.$('#b-foe-n');
    if (ae) ae.textContent = '我军 ' + a + ' 人';
    if (ee) ee.textContent = '敌军 ' + e + ' 人';
    const am = U.$('#b-ally-mor b'), em = U.$('#b-foe-mor b');
    if (am) am.style.width = Math.max(0, Math.min(100, B.morale[0])) + '%';
    if (em) em.style.width = Math.max(0, Math.min(100, B.morale[1])) + '%';
    const cl = U.$('#b-clock'); if (cl) { const s = Math.floor(B.t); cl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    const te = U.$('#b-ter');
    if (te) {
      if (B.player && B.player.alive) { const tr = terrainAt(B.player.x, B.player.y); te.textContent = '地形 · ' + tr.name + '（' + tr.d.short + '）'; te.title = tr.d.desc; te.className = (tr.k === 'water' || tr.k === 'marsh') ? 'bad' : (tr.k === 'forest' || tr.k === 'hill') ? 'good' : ''; }
      else te.textContent = '';
    }
  }

  function makeGround(kind) {
    const F = B.field, PAD = 420; B.groundPad = PAD;
    const c = document.createElement('canvas'); c.width = F.w + PAD * 2; c.height = F.h + PAD * 2; const x = c.getContext('2d');
    const g1 = x.createLinearGradient(0, -PAD, 0, F.h + PAD);
    if (kind === 'siege' || kind === 'defend') { g1.addColorStop(0, '#56653f'); g1.addColorStop(0.28, '#5c6b45'); g1.addColorStop(0.55, '#6f7b4e'); g1.addColorStop(1, '#8a7b55'); } else { g1.addColorStop(0, '#5c6a3a'); g1.addColorStop(0.28, '#62713f'); g1.addColorStop(0.66, '#72814a'); g1.addColorStop(1, '#7e7a4c'); }
    x.fillStyle = g1; x.fillRect(0, 0, c.width, c.height);
    x.save(); x.translate(PAD, PAD);
    // 草地纹理（含边界外延，密度随场地面积）
    const AREA = (F.w * F.h) / (1100 * 900);
    for (let i = 0; i < Math.round(3600 * AREA); i++) {
      const px = -PAD + Math.random() * (F.w + PAD * 2), py = -PAD + Math.random() * (F.h + PAD * 2); x.fillStyle = Math.random() < 0.5 ? 'rgba(50,66,36,.35)' : 'rgba(150,160,90,.28)';
      x.fillRect(px, py, 2 + Math.random() * 2, 2 + Math.random() * 3);
    }
    // 石块
    for (let i = 0; i < Math.round(64 * AREA); i++) { const px = -PAD + Math.random() * (F.w + PAD * 2), py = -PAD + Math.random() * (F.h + PAD * 2), r = 3 + Math.random() * 6; x.fillStyle = 'rgba(90,88,76,.4)'; x.beginPath(); x.ellipse(px, py, r, r * 0.65, 0, 0, 7); x.fill(); }
    // 树丛（边界外）
    for (let i = 0; i < Math.round(30 * AREA); i++) {
      const edge = Math.random() < 0.5, px = -PAD + Math.random() * (F.w + PAD * 2), py = edge ? (Math.random() < 0.5 ? -PAD + Math.random() * PAD * 0.7 : F.h + PAD * 0.3 + Math.random() * PAD * 0.7) : (Math.random() < 0.5 ? -PAD + Math.random() * PAD * 0.7 : F.w + PAD * 0.3 + Math.random() * PAD * 0.7);
      x.fillStyle = 'rgba(40,58,32,.55)'; x.beginPath(); x.ellipse(px, py, 22 + Math.random() * 20, 16 + Math.random() * 12, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(74,96,54,.5)'; x.beginPath(); x.ellipse(px - 4, py - 4, 14 + Math.random() * 10, 10 + Math.random() * 6, 0, 0, 7); x.fill();
    }
    // 地形块（与 B.terrains 判定范围一致，依次叠画）
    for (const f of (B.terrains || [])) drawTerrainPatch(x, f);
    x.restore();
    return c;
  }

  // 绘制一块地形的视觉表现（世界坐标，已平移 PAD）
  function drawTerrainPatch(x, f) {
    if (f.t === 'paved') {
      x.save(); x.beginPath(); x.rect(f.x, f.y, f.w, f.h); x.clip();
      x.fillStyle = 'rgba(110,104,88,.55)'; x.fillRect(f.x, f.y, f.w, f.h);
      for (let yy = 0; yy < f.h; yy += 44) { x.strokeStyle = 'rgba(60,56,46,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, yy); x.lineTo(f.w, yy); x.stroke(); }
      for (let yy = 0; yy < f.h; yy += 44) { x.strokeStyle = 'rgba(60,56,46,.15)'; x.lineWidth = 1; for (let xx = (yy / 44 % 2) * 40; xx < f.w; xx += 80) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 44); x.stroke(); } }
      x.restore();
    } else if (f.t === 'road') {
      const xx = f.x, yy = f.y, ww = f.w, hh = f.h;
      if (f.br) {
        // 桥：石桥/木桥
        const stone = /石桥/.test(f.label || '');
        x.fillStyle = 'rgba(16,24,24,.38)'; x.fillRect(xx - 5, yy - 4, ww + 10, hh + 10);
        x.fillStyle = stone ? '#a9a08c' : '#8f7049'; x.fillRect(xx, yy, ww, hh);
        x.strokeStyle = stone ? 'rgba(70,64,52,.45)' : 'rgba(58,40,22,.5)'; x.lineWidth = 1.1;
        if (ww >= hh) { for (let px = xx + 8; px < xx + ww - 2; px += 15) { x.beginPath(); x.moveTo(px, yy + 3); x.lineTo(px, yy + hh - 3); x.stroke(); } }
        else { for (let py = yy + 8; py < yy + hh - 2; py += 15) { x.beginPath(); x.moveTo(xx + 3, py); x.lineTo(xx + ww - 3, py); x.stroke(); } }
        x.strokeStyle = stone ? '#d6cdb4' : '#caa97a'; x.lineWidth = 3.2;
        if (ww >= hh) { x.beginPath(); x.moveTo(xx, yy + 4); x.lineTo(xx + ww, yy + 4); x.moveTo(xx, yy + hh - 4); x.lineTo(xx + ww, yy + hh - 4); x.stroke(); }
        else { x.beginPath(); x.moveTo(xx + 4, yy); x.lineTo(xx + 4, yy + hh); x.moveTo(xx + ww - 4, yy); x.lineTo(xx + ww - 4, yy + hh); x.stroke(); }
      } else {
        x.fillStyle = 'rgba(178,152,104,.36)'; x.fillRect(xx, yy, ww, hh);
        x.strokeStyle = 'rgba(112,90,56,.34)'; x.lineWidth = 1.3;
        if (ww > hh) { for (const q of [0.3, 0.7]) { x.beginPath(); x.moveTo(xx + 4, yy + hh * q); x.lineTo(xx + ww - 4, yy + hh * q); x.stroke(); } }
        else { for (const q of [0.3, 0.7]) { x.beginPath(); x.moveTo(xx + ww * q, yy + 4); x.lineTo(xx + ww * q, yy + hh - 4); x.stroke(); } }
        x.strokeStyle = 'rgba(206,184,134,.3)'; x.lineWidth = 1.2; x.strokeRect(xx + 0.5, yy + 0.5, ww - 1, hh - 1);
      }
    } else if (f.t === 'hill') {
      const rx = f.r, ry = f.ry || f.r;
      x.save();
      const hg = x.createRadialGradient(f.x - rx * 0.15, f.y - ry * 0.28, rx * 0.04, f.x, f.y, rx);
      hg.addColorStop(0, 'rgba(176,182,112,.92)'); hg.addColorStop(0.5, 'rgba(132,146,86,.78)'); hg.addColorStop(1, 'rgba(92,108,64,0)');
      x.fillStyle = hg; x.beginPath(); x.ellipse(f.x, f.y, rx, ry, 0, 0, 7); x.fill();
      // 等高线
      for (const k of [0.84, 0.64, 0.44, 0.25]) {
        x.strokeStyle = 'rgba(62,78,42,' + (0.32 - k * 0.22) + ')'; x.lineWidth = 1.5;
        x.beginPath(); x.ellipse(f.x + (0.28 - k) * 10, f.y - (0.28 - k) * 8, rx * k, ry * k, 0, 0, 7); x.stroke();
      }
      // 山头高光与山石
      x.fillStyle = 'rgba(206,208,138,.32)'; x.beginPath(); x.ellipse(f.x - rx * 0.06, f.y - ry * 0.14, rx * 0.2, ry * 0.17, 0, 0, 7); x.fill();
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, d = 0.3 + (i % 2) * 0.28; x.fillStyle = 'rgba(90,84,68,.35)'; x.beginPath(); x.ellipse(f.x + Math.cos(a) * rx * d, f.y + Math.sin(a) * ry * d, 5 + i * 1.6, 3.4 + i, 0.3, 0, 7); x.fill(); }
      x.restore();
    } else if (f.t === 'forest') {
      const rx = f.r, ry = f.ry || f.r;
      x.save();
      x.fillStyle = 'rgba(40,58,32,.44)'; x.beginPath(); x.ellipse(f.x, f.y, rx * 0.98, ry * 0.95, 0, 0, 7); x.fill();
      const n = Math.round(rx * ry / 480) + 18;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 7, d = Math.sqrt(Math.random());
        const px = f.x + Math.cos(a) * d * rx * 0.92, py = f.y + Math.sin(a) * d * ry * 0.86;
        const sc = 0.82 + Math.random() * 0.55;
        x.fillStyle = 'rgba(52,40,26,.85)'; x.fillRect(px - 1.6, py - 4, 3.2, 9);
        x.fillStyle = 'rgba(32,54,28,.92)'; x.beginPath(); x.arc(px, py - 8, 9 * sc, 0, 7); x.fill();
        x.fillStyle = 'rgba(56,88,44,.92)'; x.beginPath(); x.arc(px - 3 * sc, py - 11 * sc, 6.2 * sc, 0, 7); x.fill();
        x.fillStyle = 'rgba(96,126,64,.55)'; x.beginPath(); x.arc(px - 4 * sc, py - 13 * sc, 3.2 * sc, 0, 7); x.fill();
      }
      x.restore();
    } else if (f.t === 'marsh') {
      const rx = f.r, ry = f.ry || f.r;
      x.save();
      x.fillStyle = 'rgba(88,84,58,.55)'; x.beginPath(); x.ellipse(f.x, f.y, rx, ry, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(92,128,122,.62)';
      for (let i = 0; i < 4; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * 0.55; x.beginPath(); x.ellipse(f.x + Math.cos(a) * rx * d, f.y + Math.sin(a) * ry * d, rx * (0.16 + Math.random() * 0.14), ry * (0.16 + Math.random() * 0.12), 0, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(60,80,44,.7)'; x.lineWidth = 1.2;
      for (let i = 0; i < 28; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()); const px = f.x + Math.cos(a) * rx * 0.9 * d, py = f.y + Math.sin(a) * ry * 0.85 * d; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 4, py - 5 - Math.random() * 5); x.stroke(); }
      x.restore();
    } else if (f.t === 'water') {
      const xx = f.x, yy = f.y, ww = f.w, hh = f.h, wave = hh > 64;
      x.save();
      x.beginPath();
      x.moveTo(xx, yy + 8);
      for (let px = xx; px <= xx + ww; px += 36) x.lineTo(px, yy + (wave ? Math.sin(px * 0.021) * 6 : 0));
      x.lineTo(xx + ww, yy + hh - 8);
      for (let px = xx + ww; px >= xx; px -= 36) x.lineTo(px, yy + hh + (wave ? Math.sin(px * 0.017 + 1.1) * 6 : 0));
      x.lineTo(xx, yy + 8); x.closePath();
      const wg = x.createLinearGradient(0, yy - 6, 0, yy + hh + 8);
      wg.addColorStop(0, 'rgba(82,124,126,.94)'); wg.addColorStop(0.5, 'rgba(104,150,146,.94)'); wg.addColorStop(1, 'rgba(72,114,116,.96)');
      x.fillStyle = wg; x.fill();
      x.strokeStyle = 'rgba(40,64,56,.6)'; x.lineWidth = 2.2; x.stroke();
      x.clip();
      x.strokeStyle = 'rgba(232,246,240,.32)'; x.lineWidth = 1.3;
      for (let i = 0; i < Math.round(ww / 36); i++) {
        const px = xx + Math.random() * ww, py = yy + 9 + Math.random() * (hh - 18), l = 14 + Math.random() * 18;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 3, px + l, py); x.stroke();
      }
      x.restore();
    }
  }

  B.draw = function () {
    const ctx = B.ctx, cw = B.cw, ch = B.ch, dpr = B.dpr, F = B.field;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1a1c14'; ctx.fillRect(0, 0, cw, ch);
    const z = B.cam.zoom;
    ctx.save();
    ctx.translate(cw / 2, ch / 2); ctx.scale(z, z); ctx.translate(-B.cam.x, -B.cam.y);
    // 地面（含外延，避免视野越界出现空白）
    {
      const pad = B.groundPad || 0, halfW = cw / z / 2, halfH = ch / z / 2;
      const vx0 = B.cam.x - halfW, vy0 = B.cam.y - halfH, vx1 = B.cam.x + halfW, vy1 = B.cam.y + halfH;
      ctx.fillStyle = '#66734a'; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
      if (B.ground) {
        const gx0 = Math.max(-pad, vx0), gy0 = Math.max(-pad, vy0), gx1 = Math.min(F.w + pad, vx1), gy1 = Math.min(F.h + pad, vy1);
        if (gx1 > gx0 && gy1 > gy0) ctx.drawImage(B.ground, gx0 + pad, gy0 + pad, gx1 - gx0, gy1 - gy0, gx0, gy0, gx1 - gx0, gy1 - gy0);
      }
    }
    // 战场边界：以四周草木/暗影柔化代替生硬线框
    { const eg = ctx.createLinearGradient(0, 0, 0, 90); eg.addColorStop(0, 'rgba(26,30,18,.42)'); eg.addColorStop(1, 'rgba(26,30,18,0)'); ctx.fillStyle = eg; ctx.fillRect(0, 0, F.w, 90);
      ctx.save(); ctx.translate(0, F.h); ctx.scale(1, -1); ctx.fillStyle = eg; ctx.fillRect(0, 0, F.w, 90); ctx.restore();
      const egx = ctx.createLinearGradient(0, 0, 90, 0); egx.addColorStop(0, 'rgba(26,30,18,.42)'); egx.addColorStop(1, 'rgba(26,30,18,0)'); ctx.fillStyle = egx; ctx.fillRect(0, 0, 90, F.h);
      ctx.save(); ctx.translate(F.w, 0); ctx.scale(-1, 1); ctx.fillStyle = egx; ctx.fillRect(0, 0, 90, F.h); ctx.restore(); }
    // 城墙
    if (B.wall) drawWall(ctx);
    // 箭矢
    for (const a of B.arrows) {
      ctx.strokeStyle = '#f1e2bd'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - Math.cos(a.ang) * 12, a.y - Math.sin(a.ang) * 12); ctx.stroke();
    }
    // 单位（按 y 排序）
    const us = B.units.slice().sort((a, b) => a.y - b.y);
    for (const u of us) drawUnit(ctx, u);
    // 特效
    for (const f of B.fx) {
      const k = f.t / f.life;
      if (f.kind === 'ring') { ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(f.x, f.y, 6 + k * 30, 3 + k * 12, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      else if (f.kind === 'spark') { ctx.fillStyle = f.color; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(f.x, f.y - k * 14, 2.2 - k, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      else if (f.kind === 'boom') { ctx.fillStyle = 'rgba(255,210,130,' + (1 - k) * 0.6 + ')'; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + k * 60, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    // 屏幕空间：我方主将/敌方主将血条已由 DOM；玩家血条画在屏幕底部
    drawPlayerBar(ctx, cw, ch);
  };
  function drawWall(ctx) {
    const w = B.wall, F = B.field;
    // 城墙体
    ctx.fillStyle = '#7d7668'; ctx.fillRect(w.x0, w.y - 20, w.x1 - w.x0, 26);
    ctx.fillStyle = '#8f8878'; ctx.fillRect(w.x0, w.y - 26, w.x1 - w.x0, 8);
    // 垛口
    ctx.fillStyle = '#9a9282'; for (let x = w.x0; x < w.x1; x += 34) ctx.fillRect(x, w.y - 34, 20, 10);
    ctx.fillStyle = 'rgba(40,34,26,.28)'; for (let x = w.x0 + 16; x < w.x1; x += 68) { ctx.fillRect(x, w.y - 14, 2, 16); }
    // 城门
    const gx0 = w.gateX0, gx1 = w.gateX1;
    if (w.hp > 0) {
      const dmg = 1 - w.hp / w.max;
      ctx.fillStyle = '#6a3d22'; ctx.fillRect(gx0, w.y - 56, gx1 - gx0, 68);
      ctx.fillStyle = '#7d4a2a'; for (let x = gx0 + 6; x < gx1 - 4; x += 16) ctx.fillRect(x, w.y - 52, 10, 60);
      ctx.fillStyle = '#3f2414'; ctx.fillRect(gx0, w.y - 6, gx1 - gx0, 4);
      ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc((gx0 + gx1) / 2 - 14, w.y - 20, 4, 0, 7); ctx.arc((gx0 + gx1) / 2 + 14, w.y - 20, 4, 0, 7); ctx.fill();
      // 门楼
      ctx.fillStyle = '#5d564a'; ctx.fillRect(gx0 - 16, w.y - 78, gx1 - gx0 + 32, 24);
      ctx.fillStyle = '#8a3a2c'; ctx.beginPath(); ctx.moveTo(gx0 - 30, w.y - 78); ctx.lineTo(gx0 + 8, w.y - 100); ctx.lineTo(gx1 - 8, w.y - 100); ctx.lineTo(gx1 + 30, w.y - 78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b23a2e'; ctx.fillRect(gx0 - 20, w.y - 82, gx1 - gx0 + 40, 5);
      // 门HP条
      ctx.fillStyle = 'rgba(20,14,10,.6)'; ctx.fillRect(gx0, w.y - 112, gx1 - gx0, 6);
      ctx.fillStyle = '#e0b25a'; ctx.fillRect(gx0, w.y - 112, (gx1 - gx0) * (w.hp / w.max), 6);
    } else {
      // 破门
      ctx.fillStyle = 'rgba(20,14,10,.45)'; ctx.fillRect(gx0, w.y - 30, gx1 - gx0, 44);
      ctx.fillStyle = '#6a3d22'; ctx.save(); ctx.translate(gx0 + 8, w.y - 10); ctx.rotate(-0.9); ctx.fillRect(-6, 0, 16, 42); ctx.restore();
      ctx.save(); ctx.translate(gx1 - 8, w.y - 10); ctx.rotate(0.85); ctx.fillRect(-10, 0, 16, 42); ctx.restore();
    }
  }
  function drawPlayerBar(ctx, cw, ch) {
    const p = B.player; if (!p) return;
    const touch = document.body.classList.contains('touch-battle');
    const w = touch ? 160 : 200, x = cw / 2 - w / 2, y = ch - (touch ? 196 : 74);
    ctx.fillStyle = 'rgba(14,10,6,.72)'; ctx.fillRect(x - 4, y - 4, w + 8, 20);
    ctx.fillStyle = 'rgba(255,240,210,.16)'; ctx.fillRect(x, y, w, 12);
    const k = p.alive ? Math.max(0, p.hp / p.maxHp) : 0;
    ctx.fillStyle = k > 0.35 ? '#c9a04e' : '#b8432f'; ctx.fillRect(x, y, w * k, 12);
    ctx.strokeStyle = 'rgba(230,200,140,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, 12);
    ctx.fillStyle = '#f5e7c8'; ctx.font = '12px "Noto Serif CJK SC",serif'; ctx.textAlign = 'center';
    ctx.fillText(p.alive ? (p.name + '  ' + Math.ceil(p.hp) + '/' + Math.round(p.maxHp)) : (p.name + '（倒地）'), cw / 2, y - 8);
    ctx.textAlign = 'left';
  }

  // 小人绘制
  function drawUnit(ctx, u) {
    const t = B.t, s = B.unitScale || 1, lod = B.lod;
    const isCav = u.type === 'cav' || u.type === 'heavycav';
    if (!u.alive) {
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - u.deadT / 0.9); ctx.translate(u.x, u.y); ctx.rotate(u.side === 0 ? 1.45 : -1.45); ctx.scale(s, s);
      if (lod) drawBodyLod(ctx, u, 0, true); else drawBody(ctx, u, 0, true);
      ctx.restore(); return;
    }
    ctx.save();
    ctx.translate(u.x, u.y);
    if (lod) {
      // 大规模战场：极简阴影，省绘制开销
      ctx.fillStyle = 'rgba(12,10,6,.28)'; ctx.beginPath(); ctx.ellipse(0, 1, 9 * s, 3.4 * s, 0, 0, 7); ctx.fill();
      if (u.isLeader) { ctx.fillStyle = 'rgba(240,200,110,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 18 * s, 7 * s, 0, 0, 7); ctx.fill(); }
      ctx.save(); ctx.scale(s, s); if (lod) drawBodyLod(ctx, u, t, false); ctx.restore();
      ctx.restore();
    } else {
      // 影子
      ctx.fillStyle = 'rgba(12,10,6,.32)'; ctx.beginPath(); ctx.ellipse(0, 2, u.isPlayer ? 13 : 10, u.isPlayer ? 5.5 : 4.2, 0, 0, 7); ctx.fill();
      if (u.isPlayer) { ctx.strokeStyle = 'rgba(246,214,138,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 2, 15, 6.4, 0, 0, 7); ctx.stroke(); }
      if (u.isLeader) { ctx.fillStyle = 'rgba(240,200,110,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 8, 0, 0, 7); ctx.fill(); }
      if (u.blocking) { ctx.strokeStyle = 'rgba(160,200,240,.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -16, 20, -1.1, 1.1); ctx.stroke(); }
      ctx.rotate(0); drawBody(ctx, u, t, false);
      ctx.restore();
    }
    // 血条（领袖/玩家；大规模战场仅显示主将与玩家）
    if (u.isLeader || u.isPlayer || (!lod && u.hp < u.maxHp * 0.45)) {
      const w = u.isLeader || u.isPlayer ? 32 : 20, k = Math.max(0, u.hp / u.maxHp);
      const by = u.y - (isCav ? 58 : 48) * s;
      ctx.fillStyle = 'rgba(14,10,6,.7)'; ctx.fillRect(u.x - w / 2 - 1, by, w + 2, 5);
      ctx.fillStyle = u.side === 0 ? '#6fc2a8' : '#d9705f'; ctx.fillRect(u.x - w / 2, by + 1, w * k, 3);
    }
    if (u.isLeader) { ctx.fillStyle = '#f6e4bc'; ctx.font = '11px "Noto Serif CJK SC",serif'; ctx.textAlign = 'center'; ctx.fillText(u.name, u.x, u.y - (isCav ? 64 : 54) * s - 4); ctx.textAlign = 'left'; }
  }
  // 大规模战场的简化小人（精兵千人同屏时使用）
  function drawBodyLod(ctx, u, t, dead) {
    const isA = u.side === 0;
    const main = isA ? '#2f7c6b' : '#a83228', dark = isA ? '#225d50' : '#7c2119';
    const dir = Math.cos(u.face) >= 0 ? 1 : -1;
    const walk = (u.moving && !dead) ? Math.sin(u.walk * 2.2 + u.bob) * 1.5 : 0;
    const isCav = u.type === 'cav' || u.type === 'heavycav';
    if (isCav) {
      ctx.fillStyle = u.type === 'heavycav' ? '#5b4636' : '#7a5b3e';
      ctx.beginPath(); ctx.ellipse(0, -13, 21, 8, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(dir * 20, -21, 7, 5, dir * 0.4, 0, 7); ctx.fill();
      ctx.fillRect(-14, -8, 3.4, 11); ctx.fillRect(11, -8, 3.4, 11);
      ctx.translate(0, -22);
    }
    ctx.fillStyle = '#3a2f24'; ctx.fillRect(-5.4, -10, 3.6, 10 + walk); ctx.fillRect(1.8, -10, 3.6, 10 - walk);
    ctx.fillStyle = main; ctx.fillRect(-7, -28, 14, 19);
    ctx.fillStyle = dark; ctx.fillRect(-7, -14, 14, 4);
    ctx.fillStyle = isA ? '#d9c48a' : '#e0b25a'; ctx.fillRect(-7, -27, 14, 2);
    ctx.fillStyle = '#e6bf94'; ctx.beginPath(); ctx.arc(0, -32, 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = u.type === 'militia' ? '#8a6b3d' : '#8d9298'; ctx.beginPath(); ctx.arc(0, -33, 5, Math.PI, Math.PI * 2); ctx.fill();
    const swing = u.atkT > 0 ? Math.sin(u.swing * Math.PI) * 0.9 - 0.4 : 0;
    ctx.save(); ctx.translate(dir * 5, -20); ctx.scale(dir, 1); ctx.rotate(swing);
    if (u.type === 'spear') { ctx.strokeStyle = '#c9b48d'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(28, -10); ctx.stroke(); }
    else if (u.type === 'archer' || u.type === 'crossbow') { ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(5, 0, 9, -1.2, 1.2); ctx.stroke(); }
    else if (isCav) { ctx.strokeStyle = '#e2d6b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(22, -10); ctx.stroke(); }
    else { ctx.strokeStyle = '#e2d6b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(17, -12); ctx.stroke(); }
    ctx.restore();
    if (u.type === 'sword' || u.type === 'guard') { ctx.fillStyle = isA ? '#3c5a78' : '#6e2c22'; ctx.beginPath(); ctx.arc(dir * 8, -17, 5.4, 0, 7); ctx.fill(); ctx.strokeStyle = '#cfb273'; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function drawBody(ctx, u, t, dead) {
    const side = u.side, isA = side === 0;
    const main = isA ? '#2f7c6b' : '#a83228', main2 = isA ? '#225d50' : '#7c2119', trim = isA ? '#d9c48a' : '#2a1a14';
    const isCav = u.type === 'cav' || u.type === 'heavycav';
    const dir = Math.cos(u.face) >= 0 ? 1 : -1;
    const walk = u.moving && !dead ? Math.sin(u.walk * 2.2 + u.bob) : 0;
    const bobY = u.moving && !dead ? Math.abs(Math.sin(u.walk * 2.2 + u.bob)) * 1.8 : 0;
    ctx.save();
    ctx.translate(0, -bobY);
    if (isCav) {
      // 马
      ctx.fillStyle = u.type === 'heavycav' ? '#5b4636' : '#7a5b3e';
      ctx.beginPath(); ctx.ellipse(0, -14, 24, 10, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(dir * 22, -22, 8, 6, dir * 0.4, 0, 7); ctx.fill(); // 头
      ctx.fillRect(-14, -8, 4, 12 + walk * 2); ctx.fillRect(10, -8, 4, 12 - walk * 2); ctx.fillRect(-6, -8, 4, 12 - walk * 2); ctx.fillRect(16, -8, 4, 12 + walk * 2);
      if (u.type === 'heavycav') { ctx.fillStyle = '#9aa0a6'; ctx.fillRect(-22, -24, 30, 8); ctx.fillStyle = '#b33a2e'; ctx.fillRect(-10, -30, 3, 10); }
      ctx.translate(0, -22);
    }
    // 腿
    ctx.fillStyle = '#3a2f24';
    if (!isCav) { ctx.fillRect(-6, -10, 4, 10 + walk * 1.6); ctx.fillRect(2, -10, 4, 10 - walk * 1.6); }
    // 身体
    const bh = u.type === 'guard' ? 22 : 19;
    ctx.fillStyle = main; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-8, -10 - bh, 16, bh, 4) : ctx.rect(-8, -10 - bh, 16, bh); ctx.fill();
    ctx.fillStyle = main2; ctx.fillRect(-8, -6, 16, 5);
    ctx.fillStyle = trim; ctx.fillRect(-8, -12 - bh + 4, 16, 2); // 襟边
    if (u.type === 'guard' || u.isPlayer) { ctx.fillStyle = isA ? '#d7b25f' : '#c9a24a'; ctx.fillRect(-8, -8, 16, 3); }
    // 盔甲片
    if (u.type === 'spear' || u.type === 'sword' || u.type === 'heavycav' || u.type === 'guard') { ctx.fillStyle = 'rgba(190,196,204,.55)'; ctx.fillRect(-7, -8 - bh, 14, 6); }
    // 头
    const hy = -14 - bh;
    ctx.fillStyle = '#e6bf94'; ctx.beginPath(); ctx.arc(0, hy, 6.2, 0, 7); ctx.fill();
    // 头盔
    ctx.fillStyle = u.type === 'militia' ? '#8a6b3d' : '#8d9298'; ctx.beginPath(); ctx.arc(0, hy - 1, 6.6, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-6.6, hy - 2, 13.2, 3);
    if (u.type === 'guard' || u.isLeader) { ctx.fillStyle = '#c8402f'; ctx.fillRect(-1.5, hy - 11, 3, 5); }
    // 武器
    let swing = 0;
    if (u.atkT > 0) { swing = Math.sin(u.swing * Math.PI) * 1.1 - 0.5; }
    ctx.save(); ctx.translate(dir * 6, -10 - bh + 6); ctx.scale(dir, 1); ctx.rotate(swing);
    if (u.type === 'spear') { ctx.strokeStyle = '#c9b48d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(34, -12); ctx.stroke(); ctx.fillStyle = '#d7dde4'; ctx.beginPath(); ctx.moveTo(34, -12); ctx.lineTo(30, -18); ctx.lineTo(38, -15); ctx.closePath(); ctx.fill(); }
    else if (u.type === 'archer' || u.type === 'crossbow') {
      if (u.type === 'archer') { ctx.strokeStyle = '#7a4e2a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(8, 0, 12, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = '#ddd2b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8 + Math.cos(-1.2) * 12, Math.sin(-1.2) * 12); ctx.lineTo(8, 0); ctx.lineTo(8 + Math.cos(1.2) * 12, Math.sin(1.2) * 12); ctx.stroke(); }
      else { ctx.fillStyle = '#5b4630'; ctx.fillRect(0, -4, 24, 6); ctx.fillStyle = '#9aa2ab'; ctx.fillRect(22, -3, 12, 4); ctx.strokeStyle = '#ddd2b8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(22, -6); ctx.lineTo(34, 0); ctx.moveTo(22, 2); ctx.lineTo(34, 0); ctx.stroke(); }
    } else if (u.type === 'cav' || u.type === 'heavycav') { ctx.strokeStyle = '#e2d6b8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(26, -12); ctx.stroke(); ctx.fillStyle = '#d7dde4'; ctx.beginPath(); ctx.moveTo(26, -12); ctx.lineTo(33, -16); ctx.lineTo(29, -8); ctx.closePath(); ctx.fill(); }
    else if (u.type === 'guard' || u.isPlayer) { ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -34); ctx.stroke(); ctx.fillStyle = '#dfe5ea'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(10, -28, 6, -18); ctx.quadraticCurveTo(3, -24, 0, -22); ctx.closePath(); ctx.fill(); }
    else if (u.type === 'sword' || u.type === 'inf') { ctx.strokeStyle = '#e2d6b8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(20, -14); ctx.stroke(); }
    else { ctx.strokeStyle = '#8a6b3d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(16, -10); ctx.stroke(); }
    ctx.restore();
    // 盾
    if (u.type === 'sword' || u.type === 'guard') { ctx.fillStyle = isA ? '#3c5a78' : '#6e2c22'; ctx.beginPath(); ctx.ellipse(dir * 9, -16, 6.5, 9, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#cfb273'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.fillStyle = '#cfb273'; ctx.beginPath(); ctx.arc(dir * 9, -16, 1.8, 0, 7); ctx.fill(); }
    if (u.hitT > 0) { ctx.globalAlpha = Math.min(0.7, u.hitT * 4); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -22, 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function spawnSpark(x, y, color) { if (B.fx.length > 240) return; B.fx.push({ kind: 'spark', x, y, color: color || '#ffe6b0', t: 0, life: 0.35 }); }
  function spawnRing(x, y, color) { if (B.fx.length > 260) return; B.fx.push({ kind: 'ring', x, y, color: color || '#ffe6b0', t: 0, life: 0.5 }); }
  B.spawnRing = spawnRing;

  // 供测试/调试
  B.debugState = function () { return { active: B.active, t: +B.t.toFixed(1), ally: countSide(0), enemy: countSide(1), units: B.units.length, totalN: B.totalN || 0, scale: B.unitScale || 1, zoom: +(B.cam.zoom || 0).toFixed(2), morale: B.morale, wallHp: B.wall ? B.wall.hp : null, order: B.order, playerHp: B.player ? Math.round(B.player.hp) : null }; };
})(typeof window !== 'undefined' ? window : globalThis);
