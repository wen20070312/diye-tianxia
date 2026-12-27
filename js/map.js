/* ============ 帝业：天下 · 大地图（青绿山水） ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U;
  const M = (DT.Map = { canvas: null, ctx: null, base: null, relief: null, terr: null, _terrKey: '', _terrT: 0, cw: 0, ch: 0, dpr: 1, hover: null, onTap: null, pointers: new Map(), drag: null, pinch: null });

  const LAND = [[40,150],[140,120],[260,130],[360,100],[480,70],[600,42],[720,35],[840,50],[960,58],[1080,82],[1200,100],[1300,150],[1420,182],[1452,232],[1424,292],[1372,322],[1322,300],[1272,280],[1232,272],[1192,290],[1162,268],[1148,240],[1100,226],[1052,236],[1038,272],[1002,300],[1020,338],[1080,352],[1140,350],[1182,370],[1232,364],[1272,340],[1302,354],[1262,390],[1200,410],[1140,436],[1100,470],[1076,510],[1092,550],[1122,580],[1142,610],[1162,640],[1202,650],[1236,670],[1246,710],[1226,750],[1210,790],[1180,830],[1140,860],[1090,880],[1040,904],[1000,914],[960,904],[920,900],[882,926],[860,950],[830,925],[790,910],[750,924],[720,898],[690,880],[660,870],[620,875],[560,860],[500,870],[440,880],[400,842],[360,802],[330,760],[300,722],[260,692],[220,660],[190,620],[160,572],[120,522],[100,472],[70,422],[55,360],[58,300],[40,240],[30,190]];
  const RANGES = [
    { pts: [[10, 235], [120, 225], [250, 236], [400, 250]], n: 40, s: 12 }, { pts: [[0, 186], [110, 180], [220, 196]], n: 18, s: 10 },
    { pts: [[150, 310], [260, 330], [400, 345]], n: 24, s: 11 }, { pts: [[470, 520], [560, 528], [660, 522], [724, 535]], n: 28, s: 12 },
    { pts: [[740, 286], [760, 350], [790, 410], [790, 442]], n: 24, s: 11 }, { pts: [[445, 222], [560, 225], [680, 215]], n: 20, s: 10 },
    { pts: [[900, 214], [1000, 220], [1110, 236]], n: 20, s: 10 }, { pts: [[1150, 60], [1220, 110], [1280, 180]], n: 28, s: 13 },
    { pts: [[1290, 216], [1350, 250], [1400, 280]], n: 16, s: 11 }, { pts: [[930, 570], [970, 580], [1012, 586]], n: 10, s: 9 },
    { pts: [[650, 626], [690, 650], [722, 666]], n: 12, s: 9 }, { pts: [[830, 770], [930, 786], [1042, 778]], n: 24, s: 10 },
    { pts: [[1140, 720], [1180, 760], [1206, 800]], n: 16, s: 10 }, { pts: [[390, 640], [410, 720], [440, 800]], n: 24, s: 12 },
    { pts: [[600, 790], [690, 810], [760, 815]], n: 14, s: 9 }, { pts: [[955, 430], [976, 438], [996, 446]], n: 9, s: 9 },
    { pts: [[762, 468], [780, 478]], n: 7, s: 8 }, { pts: [[632, 462], [650, 472]], n: 7, s: 8 }, { pts: [[540, 650], [552, 665]], n: 6, s: 8 },
  ];
  const FORESTS = [[1190, 140, 72, 56], [1250, 170, 54, 36], [1035, 200, 44, 26], [790, 330, 42, 24], [690, 560, 52, 30], [455, 700, 56, 32], [520, 770, 48, 28], [1000, 590, 42, 22], [1135, 745, 62, 42], [900, 795, 78, 42], [640, 790, 46, 26], [760, 270, 36, 20]];

  M.init = function (canvas) {
    M.canvas = canvas; M.ctx = canvas.getContext('2d'); M.resize();
  };
  M.resize = function () {
    if (!M.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    M.cw = window.innerWidth; M.ch = window.innerHeight; M.dpr = dpr;
    M.canvas.width = Math.round(M.cw * dpr); M.canvas.height = Math.round(M.ch * dpr);
    if (DT.S && DT.S.ui && DT.S.ui.cam) clampCam();
  };

  // ---------- 底图烘焙 ----------
  function pathPoly(c, pts, close) { c.beginPath(); pts.forEach((p, i) => { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); if (close !== false) c.closePath(); }
  function blob(c, x, y, rx, ry, color, a) {
    c.save(); c.globalAlpha = a == null ? 0.75 : a; c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.restore();
  }
  function smoothPath(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]);
  }
  function drawRange(c, pts, n, size) {
    // 山脉：沿折线撒山峰
    for (let i = 0; i < n; i++) {
      const t = (i + Math.random() * 0.8) / n; const seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))); const lt = t * (pts.length - 1) - seg;
      const px = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt + (Math.random() - 0.5) * 26;
      const py = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt + (Math.random() - 0.5) * 20;
      const s = size * (0.65 + Math.random() * 0.7);
      // 背阴
      c.fillStyle = 'rgba(72,86,62,.55)'; c.beginPath(); c.ellipse(px, py + s * 0.34, s * 1.15, s * 0.36, 0, 0, 7); c.fill();
      // 左暗坡
      c.fillStyle = 'rgba(84,100,74,.92)'; c.beginPath(); c.moveTo(px - s * 0.95, py + s * 0.3); c.lineTo(px - s * 0.08, py - s * 0.95); c.lineTo(px + s * 0.2, py + s * 0.3); c.closePath(); c.fill();
      // 右亮坡
      c.fillStyle = 'rgba(136,150,106,.95)'; c.beginPath(); c.moveTo(px + s * 0.2, py + s * 0.3); c.lineTo(px - s * 0.08, py - s * 0.95); c.lineTo(px + s * 1.0, py + s * 0.3); c.closePath(); c.fill();
      if (s > 11) { c.fillStyle = 'rgba(239,235,214,.85)'; c.beginPath(); c.moveTo(px - s * 0.34, py - s * 0.42); c.lineTo(px - s * 0.08, py - s * 0.95); c.lineTo(px + s * 0.16, py - s * 0.44); c.lineTo(px - s * 0.06, py - s * 0.56); c.closePath(); c.fill(); }
      // 墨线
      c.strokeStyle = 'rgba(46,58,44,.55)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - s * 0.95, py + s * 0.3); c.lineTo(px - s * 0.08, py - s * 0.95); c.lineTo(px + s * 1.0, py + s * 0.3); c.stroke();
    }
  }
  function drawTree(c, x, y, s) {
    c.fillStyle = 'rgba(36,54,32,.9)'; c.beginPath(); c.ellipse(x, y + s * 0.2, s * 0.95, s * 0.34, 0, 0, 7); c.fill();
    c.fillStyle = '#3f6538'; c.beginPath(); c.moveTo(x - s * 0.8, y + s * 0.2); c.lineTo(x, y - s); c.lineTo(x + s * 0.8, y + s * 0.2); c.closePath(); c.fill();
    c.fillStyle = '#557f44'; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.8, y + s * 0.2); c.lineTo(x + s * 0.15, y + s * 0.2); c.closePath(); c.fill();
  }
  function drawRiver(c, pts, w) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    smoothPath(c, pts); c.strokeStyle = 'rgba(54,94,96,.5)'; c.lineWidth = w * 0.62 + 2.4; c.stroke();
    smoothPath(c, pts); c.strokeStyle = '#8bb9bd'; c.lineWidth = w * 0.56; c.stroke();
    smoothPath(c, pts); c.strokeStyle = 'rgba(224,242,238,.45)'; c.lineWidth = Math.max(1, w * 0.15); c.stroke();
    c.restore();
  }

  // ---------- 势力涂色板块（Voronoi 分区 + 国界线） ----------
  const TCELL = 4, TW = 400, TH = 250;
  function terrKey(S) { let k = ''; for (const id in S.sites) k += S.sites[id].owner + '|'; return k; }
  M.buildTerr = function () {
    const S = DT.S;
    let cv = M.terr;
    if (!cv) cv = M.terr = document.createElement('canvas');
    cv.width = 1600; cv.height = 1000;
    const c = cv.getContext('2d'); c.clearRect(0, 0, 1600, 1000);
    if (!S) { M._terrKey = ''; return; }
    M._terrKey = terrKey(S);
    const facIds = [], facCol = [], sites = [];
    for (const id in S.sites) {
      const s = S.sites[id]; if (!s.owner || s.owner === 'zei') continue;
      const f = S.factions[s.owner]; if (!f) continue;
      if (facIds.indexOf(s.owner) < 0) { facIds.push(s.owner); facCol.push(f.color); }
      sites.push(s);
    }
    if (!sites.length) return;
    const fi = {}; facIds.forEach((id, i) => { fi[id] = i; });
    // 低分辨率网格：逐格归属最近据点的势力
    const own = new Int16Array(TW * TH).fill(-1);
    for (let gy = 0; gy < TH; gy++) {
      const py = gy * TCELL + TCELL / 2;
      for (let gx = 0; gx < TW; gx++) {
        const px = gx * TCELL + TCELL / 2; let bd = 1e18, bi = -1;
        for (let i = 0; i < sites.length; i++) { const s = sites[i]; const dx = s.x - px, dy = s.y - py; const d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
        if (bi >= 0) own[gy * TW + gx] = fi[sites[bi].owner];
      }
    }
    // 低分辨率着色（每格 1 像素），再平滑放大到 1600×1000，形成柔和的水彩板块
    const low = document.createElement('canvas'); low.width = TW; low.height = TH; const lc = low.getContext('2d');
    for (let gy = 0; gy < TH; gy++) {
      let gx = 0;
      while (gx < TW) {
        const a = own[gy * TW + gx];
        if (a < 0) { gx++; continue; }
        let ex = gx + 1; while (ex < TW && own[gy * TW + ex] === a) ex++;
        lc.fillStyle = facCol[a]; lc.fillRect(gx, gy, ex - gx, 1);
        gx = ex;
      }
    }
    c.save(); pathPoly(c, LAND); c.clip();
    c.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high';
    c.globalAlpha = 0.55; c.drawImage(low, 0, 0, TW, TH, 0, 0, 1600, 1000); c.globalAlpha = 1;
    // 国界：不同势力相邻的格子边缘描线（浅色衬底 + 深墨线）
    const segs = [];
    for (let gy = 0; gy < TH; gy++) for (let gx = 0; gx < TW; gx++) {
      const a = own[gy * TW + gx]; if (a < 0) continue;
      if (gx + 1 < TW) { const b = own[gy * TW + gx + 1]; if (b >= 0 && b !== a) segs.push((gx + 1) * TCELL, gy * TCELL, (gx + 1) * TCELL, (gy + 1) * TCELL); }
      if (gy + 1 < TH) { const b = own[(gy + 1) * TW + gx]; if (b >= 0 && b !== a) segs.push(gx * TCELL, (gy + 1) * TCELL, (gx + 1) * TCELL, (gy + 1) * TCELL); }
    }
    if (segs.length) {
      const strokeAll = (color, w, alpha) => {
        c.globalAlpha = alpha; c.beginPath();
        for (let i = 0; i < segs.length; i += 4) { c.moveTo(segs[i], segs[i + 1]); c.lineTo(segs[i + 2], segs[i + 3]); }
        c.strokeStyle = color; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
      };
      strokeAll('#fbf1d6', 4.0, 0.5);
      strokeAll('#2c2012', 1.8, 0.9);
      c.globalAlpha = 1;
    }
    c.restore();
  };

  // ---------- 底图烘焙：地形底色 + 地貌层 + 势力涂色板块 ----------
  M.build = function () {
    const S = DT.S;
    const W = 1600, H = 1000, K = 2;
    // ===== 1) 底图：海面、陆地底色、大区风貌、沙石点 =====
    const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; const c = cv.getContext('2d'); c.scale(K, K);
    // 海
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f9c9e'); g.addColorStop(0.5, '#83afa8'); g.addColorStop(1, '#659195'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.1;
    for (let i = 0; i < 480; i++) { const x = Math.random() * W, y = Math.random() * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 3, x + 17, y); c.stroke(); }
    // 远山（海上的装饰岛影）
    blob(c, 1330, 760, 70, 20, '#a9c3b0', 0.45); blob(c, 1390, 470, 40, 14, '#a9c3b0', 0.35);
    c.fillStyle = 'rgba(214,224,200,.55)'; c.beginPath(); c.ellipse(1360, 770, 46, 14, 0, 0, 7); c.fill();

    c.save(); pathPoly(c, LAND); c.fillStyle = '#c2cf93'; c.fill(); c.clip();
    // 区域色块（大区风貌）
    const lg = c.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, '#bcc98a'); lg.addColorStop(0.3, '#c6d196'); lg.addColorStop(0.62, '#b8cd8b'); lg.addColorStop(1, '#a9c17f'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
    // 西北沙漠
    blob(c, 240, 300, 235, 78, '#e5d4a4', 0.92); blob(c, 120, 250, 130, 86, '#e9dab0', 0.85); blob(c, 330, 250, 90, 44, '#dfcd9e', 0.7); blob(c, 60, 330, 70, 60, '#dcc898', 0.8);
    // 塞外草原
    blob(c, 650, 105, 420, 78, '#c8cd8c', 0.9); blob(c, 900, 125, 250, 62, '#c4c988', 0.8); blob(c, 490, 80, 130, 50, '#c2c684', 0.7);
    // 西域高原
    blob(c, 58, 280, 85, 120, '#d5c596', 0.8); blob(c, 430, 720, 62, 110, '#b5bb84', 0.8); blob(c, 500, 850, 120, 70, '#b9c08c', 0.9);
    // 江南 / 岭南 水绿
    blob(c, 1130, 690, 215, 160, '#a9c47f', 0.85); blob(c, 940, 850, 200, 88, '#a6c179', 0.85); blob(c, 880, 660, 230, 100, '#b4c987', 0.7); blob(c, 720, 660, 170, 90, '#bccccf', 0.2);
    // 河北 / 中原 平原
    blob(c, 880, 430, 210, 96, '#ccd79c', 0.75); blob(c, 620, 600, 140, 60, '#c8d497', 0.6);
    // 草原沙点、戈壁砾石
    for (let i = 0; i < 260; i++) { const x = 60 + Math.random() * 400, y = 210 + Math.random() * 130; c.fillStyle = 'rgba(150,120,70,.35)'; c.fillRect(x, y, 2, 1.4); }
    for (let i = 0; i < 520; i++) { const x = 200 + Math.random() * 840, y = 45 + Math.random() * 110; c.fillStyle = 'rgba(120,130,70,.35)'; c.fillRect(x, y, 1.4, 3); }
    c.restore();
    M.base = cv;

    // ===== 2) 地貌层：森林、山脉、湖泊、河流、官道（在势力色块之上，保持山水清晰） =====
    const rv = document.createElement('canvas'); rv.width = W * K; rv.height = H * K; const r = rv.getContext('2d'); r.scale(K, K);
    r.save(); pathPoly(r, LAND); r.clip();
    // 森林
    FORESTS.forEach(([fx, fy, fr, fn]) => {
      for (let i = 0; i < fn; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * fr; drawTree(r, fx + Math.cos(a) * d, fy + Math.sin(a) * d * 0.7, 3.2 + Math.random() * 2.6); }
    });
    // 山脉
    RANGES.forEach(rg => drawRange(r, rg.pts, rg.n, rg.s));
    // 河流与湖泊
    D.RIVERS.forEach(rv2 => drawRiver(r, rv2.pts, rv2.w));
    D.LAKE.forEach(([lx, ly, rx0, ry0]) => { const rx = rx0 * 0.8, ry = ry0 * 0.8; r.fillStyle = 'rgba(72,116,120,.45)'; r.beginPath(); r.ellipse(lx, ly + 1.5, rx + 2.5, ry + 2, 0, 0, 7); r.fill(); r.fillStyle = 'rgba(140,188,192,.92)'; r.beginPath(); r.ellipse(lx, ly, rx, ry, 0, 0, 7); r.fill(); r.strokeStyle = 'rgba(220,240,236,.42)'; r.lineWidth = 1.2; r.beginPath(); r.ellipse(lx - rx * 0.2, ly - ry * 0.25, rx * 0.5, ry * 0.4, 0, 0, 7); r.stroke(); });
    // 官道
    const siteMap = (S && S.sites) || {};
    r.save(); r.setLineDash([5, 5]); r.lineWidth = 1.5; r.strokeStyle = 'rgba(246,230,190,.62)';
    D.ROADS.forEach(([a, b]) => { const sa = siteMap[a], sb = siteMap[b]; if (!sa || !sb) return; r.beginPath(); r.moveTo(sa.x, sa.y); const mx = (sa.x + sb.x) / 2 + (sb.y - sa.y) * 0.06, my = (sa.y + sb.y) / 2 + (sa.x - sb.x) * 0.06; r.quadraticCurveTo(mx, my, sb.x, sb.y); r.stroke(); });
    r.restore();
    r.restore();
    // 海岸线（墨线）
    pathPoly(r, LAND); r.strokeStyle = 'rgba(34,52,46,.78)'; r.lineWidth = 2.5; r.lineJoin = 'round'; r.stroke();
    r.save(); pathPoly(r, LAND); r.clip(); pathPoly(r, LAND); r.strokeStyle = 'rgba(250,244,220,.55)'; r.lineWidth = 5.5; r.globalAlpha = 0.35; r.stroke(); r.restore();
    // 纸纹
    r.save(); r.globalAlpha = 0.05; for (let i = 0; i < 3200; i++) { r.fillStyle = Math.random() < 0.5 ? '#3a2c18' : '#fff6dc'; r.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2); } r.restore();
    M.relief = rv;

    // ===== 3) 势力涂色板块 =====
    M.buildTerr();
  };

  // ---------- 相机 ----------
  function clampCam() {
    const S = DT.S, cam = S.ui.cam; const vw = M.cw / cam.zoom, vh = M.ch / cam.zoom;
    cam.zoom = U.clamp(cam.zoom, 0.34, 2.4);
    if (vw >= 1600) cam.x = 800; else cam.x = U.clamp(cam.x, vw / 2 - 30, 1600 - vw / 2 + 30);
    if (vh >= 1000) cam.y = 500; else cam.y = U.clamp(cam.y, vh / 2 - 30, 1000 - vh / 2 + 30);
  }
  M.fitCam = function (instant) {
    const S = DT.S, cam = S.ui.cam; const z = Math.min(M.cw / 1600, M.ch / 1000) * (M.cw < 760 ? 1.55 : 1.02);
    cam.zoom = z; cam.x = 800; cam.y = 500; clampCam();
  };
  M.centerOn = function (x, y, z) { const S = DT.S, cam = S.ui.cam; if (z) cam.zoom = z; cam.x = x; cam.y = y; clampCam(); };
  M.zoomBy = function (k) { const S = DT.S, cam = S.ui.cam; cam.zoom *= k; clampCam(); };
  M.zoomAt = function (sx, sy, k) {
    const S = DT.S, cam = S.ui.cam; const wx = (sx - M.cw / 2) / cam.zoom + cam.x, wy = (sy - M.ch / 2) / cam.zoom + cam.y;
    cam.zoom *= k; clampCam();
    cam.x = wx - (sx - M.cw / 2) / cam.zoom; cam.y = wy - (sy - M.ch / 2) / cam.zoom; clampCam();
  };
  M.panBy = function (dxWorld, dyWorld) { const S = DT.S, cam = S.ui.cam; cam.x += dxWorld; cam.y += dyWorld; clampCam(); };
  M.s2w = function (sx, sy) { const cam = DT.S.ui.cam; return { x: (sx - M.cw / 2) / cam.zoom + cam.x, y: (sy - M.ch / 2) / cam.zoom + cam.y }; };
  M.w2s = function (x, y) { const cam = DT.S.ui.cam; return { x: (x - cam.x) * cam.zoom + M.cw / 2, y: (y - cam.y) * cam.zoom + M.ch / 2 }; };
  M.siteAtScreen = function (sx, sy) {
    const S = DT.S, cam = S.ui.cam, w = M.s2w(sx, sy); let best = null, bd = 1e9;
    const R = 15 + (cam.zoom < 0.7 ? 6 : 0);
    for (const id in S.sites) { const s = S.sites[id]; const d = Math.hypot(s.x - w.x, s.y - w.y); const rr = R + (['capital', 'zhou'].includes(s.type) ? 5 : 0); if (d < rr && d < bd) { bd = d; best = s.id; } }
    return best;
  };
  M.partyRing = partyRing; // 队伍关系配色（测试/面板可用）
  M.partyParked = function (q) {
    const S = DT.S; if (!S) return false;
    return q.kind !== 'bandit' && q.kind !== 'caravan' && q.home && S.sites[q.home] && !q.tx && (!q.goal || q.goal.type === 'home') && Math.hypot(q.x - S.sites[q.home].x, q.y - S.sites[q.home].y) < 26;
  };
  M.partyAtScreen = function (sx, sy) {
    const S = DT.S, cam = S.ui.cam, w = M.s2w(sx, sy); let best = null, bd = 17;
    const siteHit = M.siteAtScreen(sx, sy);
    for (const q of S.parties) {
      if (q.dead || M.partyParked(q)) continue;
      // 城池图标优先：紧贴城池的商队/军队不拦截入城点击
      if (siteHit && S.sites[siteHit] && Math.hypot(q.x - S.sites[siteHit].x, q.y - S.sites[siteHit].y) < 26) continue;
      const d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = q.id; }
    }
    return best;
  };

  // ---------- 输入 ----------
  M.bind = function () {
    const cv = M.canvas;
    cv.addEventListener('pointerdown', e => {
      if (DT.S.phase === 'battle') return;
      cv.setPointerCapture(e.pointerId);
      M.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (M.pointers.size === 1) M.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: DT.S.ui.cam.x, cy: DT.S.ui.cam.y, moved: false };
      else if (M.pointers.size === 2) { M.drag = null; M.startPinch(); }
    });
    cv.addEventListener('pointermove', e => {
      if (!M.pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') { M.hover = M.siteAtScreen(e.clientX, e.clientY); } return; }
      M.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (M.pointers.size === 2 && M.pinch) { M.movePinch(); return; }
      if (M.drag && M.drag.id === e.pointerId) {
        const dx = e.clientX - M.drag.sx, dy = e.clientY - M.drag.sy;
        if (!M.drag.moved && Math.hypot(dx, dy) > 7) { M.drag.moved = true; cv.classList.add('dragging'); }
        if (M.drag.moved) { const cam = DT.S.ui.cam; cam.x = M.drag.cx - dx / cam.zoom; cam.y = M.drag.cy - dy / cam.zoom; clampCam(); }
      }
    });
    const up = e => {
      if (!M.pointers.has(e.pointerId)) return;
      const wasSingle = M.pointers.size === 1; const d = M.drag;
      M.pointers.delete(e.pointerId); cv.classList.remove('dragging');
      if (M.pointers.size < 2) M.pinch = null;
      if (wasSingle && d && !d.moved && M.onTap) {
        const sx = e.clientX, sy = e.clientY;
        M.onTap({ sx, sy, ...M.s2w(sx, sy), site: M.siteAtScreen(sx, sy), party: M.partyAtScreen(sx, sy) });
      }
      if (!M.pointers.size) M.drag = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); M.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.14 : 1 / 1.14); }, { passive: false });
  };
  M.startPinch = function () {
    const pts = [...M.pointers.values()]; const dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y; const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
    const S = DT.S, cam = S.ui.cam; const w = M.s2w(mx, my);
    M.pinch = { d: Math.hypot(dx, dy) || 1, z: cam.zoom, wx: w.x, wy: w.y };
  };
  M.movePinch = function () {
    const pts = [...M.pointers.values()]; const dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y; const d = Math.hypot(dx, dy) || 1;
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2; const S = DT.S, cam = S.ui.cam;
    cam.zoom = U.clamp(M.pinch.z * d / M.pinch.d, 0.34, 2.4); clampCam();
    cam.x = M.pinch.wx - (mx - M.cw / 2) / cam.zoom; cam.y = M.pinch.wy - (my - M.ch / 2) / cam.zoom; clampCam();
  };

  // ---------- 绘制 ----------
  M.render = function (ts) {
    const S = DT.S, c = M.ctx; if (!c || !S) return;
    const cam = S.ui.cam; const t = ts * 0.001;
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    c.fillStyle = '#7ea19f'; c.fillRect(0, 0, M.cw, M.ch);
    _occ.length = 0;
    c.save(); c.translate(M.cw / 2, M.ch / 2); c.scale(cam.zoom, cam.zoom); c.translate(-cam.x, -cam.y);
    if (M.base) c.drawImage(M.base, 0, 0, 1600, 1000);
    // 势力涂色板块（版图变化时自动重建）
    if (S && (!M._terrT || ts - M._terrT > 500)) { M._terrT = ts; const tk = terrKey(S); if (tk !== M._terrKey) M.buildTerr(); }
    if (M.terr && S) c.drawImage(M.terr, 0, 0, 1600, 1000);
    if (M.relief) c.drawImage(M.relief, 0, 0, 1600, 1000);
    // 可视范围
    const vx0 = cam.x - M.cw / 2 / cam.zoom, vx1 = cam.x + M.cw / 2 / cam.zoom, vy0 = cam.y - M.ch / 2 / cam.zoom, vy1 = cam.y + M.ch / 2 / cam.zoom;
    // 城池图标与文字
    for (const id in S.sites) {
      const s = S.sites[id]; if (s.x < vx0 - 90 || s.x > vx1 + 90 || s.y < vy0 - 70 || s.y > vy1 + 70) continue;
      drawSite(c, s, cam.zoom, t);
    }
    // 围城标记（脉冲红圈 + 交叉刀剑 + 文字牌）
    for (const id in S.sites) {
      const s = S.sites[id]; if (!s.siege) continue;
      const k = 0.5 + 0.5 * Math.sin(t * 5 + s.x);
      c.fillStyle = 'rgba(196,48,36,' + (0.22 + k * 0.22) + ')'; c.beginPath(); c.arc(s.x, s.y, 30 + k * 8, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,210,150,' + (0.55 + k * 0.35) + ')'; c.lineWidth = 2.6 / Math.max(0.6, cam.zoom); c.beginPath(); c.arc(s.x, s.y, 27 + k * 6, 0, 7); c.stroke();
      c.save(); c.strokeStyle = '#fff0cf'; c.lineWidth = 3 / Math.max(0.7, cam.zoom); c.lineCap = 'round';
      c.beginPath(); c.moveTo(s.x - 9, s.y + 7); c.lineTo(s.x + 9, s.y - 7); c.moveTo(s.x + 9, s.y + 7); c.lineTo(s.x - 9, s.y - 7); c.stroke(); c.restore();
      const fs = Math.round(Math.max(11, Math.min(17, 12.5 / Math.max(0.55, cam.zoom))));
      const txt = ((S.factions[s.siege.by] || {}).short || '敌') + '军围城' + (s.owner === DT.sim.P().faction || s.lordId === 'player' ? ' · 我方' : '');
      c.save(); c.font = '700 ' + fs + 'px "Noto Serif CJK SC","Songti SC",serif'; c.textAlign = 'center'; c.lineJoin = 'round';
      const tw = c.measureText(txt).width + 16, th = fs + 8, ty = s.y - 46 - (s.type === 'capital' ? 10 : 0);
      const rx = s.x - tw / 2, ry = ty - th + 6;
      occAdd(s.x, ry, tw + 2, th + 2);
      c.fillStyle = 'rgba(110,22,18,.9)'; c.beginPath(); if (c.roundRect) c.roundRect(rx, ry, tw, th, 5); else c.rect(rx, ry, tw, th); c.fill();
      c.strokeStyle = 'rgba(255,214,160,.9)'; c.lineWidth = 1.3; c.beginPath(); if (c.roundRect) c.roundRect(rx, ry, tw, th, 5); else c.rect(rx, ry, tw, th); c.stroke();
      c.fillStyle = '#ffe9c8'; c.fillText(txt, s.x, ry + th - fs * 0.32); c.restore();
    }
    // 行军线
    const p = DT.sim.P();
    if (p.tx != null) {
      c.save(); c.setLineDash([8, 7]); c.lineDashOffset = -t * 26; c.strokeStyle = 'rgba(255,226,160,.8)'; c.lineWidth = Math.max(1.6, 2.2 / cam.zoom); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.tx, p.ty); c.stroke(); c.restore();
      c.fillStyle = 'rgba(255,226,160,.9)'; c.beginPath(); c.arc(p.tx, p.ty, 4 + Math.sin(t * 4) * 1.2, 0, 7); c.fill();
    }
    // NPC 队伍（驻于本城的守军不另绘旗，免与城池图标重叠）
    for (const q of S.parties) {
      if (q.dead || q.x < vx0 - 30 || q.x > vx1 + 30 || q.y < vy0 - 30 || q.y > vy1 + 30) continue;
      if (M.partyParked(q)) continue;
      drawParty(c, q, cam.zoom, t);
    }
    // 队伍名号（在全部兵力牌落位后绘制，遇其他牌自动上下避让）
    for (const q of S.parties) {
      if (q.dead || q.x < vx0 - 60 || q.x > vx1 + 60 || q.y < vy0 - 60 || q.y > vy1 + 60) continue;
      if (M.partyParked(q)) continue;
      drawPartyTag(c, q, cam.zoom);
    }
    // 玩家（名牌优先级最高，最后绘制并避让）
    drawPlayer(c, p, cam.zoom, t);
    c.restore();
    drawDecor(c, S, cam, t);
  };

  function drawSite(c, s, zoom, t) {
    const f = DT.S.factions[s.owner] || { color: '#888', short: '?' };
    const x = s.x, y = s.y, big = (s.type === 'capital' || s.type === 'zhou');
    const col = f.color;
    c.save(); c.lineJoin = 'round';
    // 悬停/选中圈
    if (DT.S.ui.selSite === s.id) { c.strokeStyle = 'rgba(255,236,180,.95)'; c.lineWidth = 2.4 / Math.max(0.6, zoom); c.beginPath(); c.ellipse(x, y + 2, 21, 11, 0, 0, 7); c.stroke(); }
    else if (M.hover === s.id) { c.strokeStyle = 'rgba(255,236,180,.6)'; c.lineWidth = 1.6 / Math.max(0.6, zoom); c.beginPath(); c.ellipse(x, y + 2, 19, 10, 0, 0, 7); c.stroke(); }
    // 图标
    if (s.type === 'capital') {
      c.fillStyle = 'rgba(20,14,8,.35)'; c.beginPath(); c.ellipse(x, y + 7, 19, 6, 0, 0, 7); c.fill();
      c.fillStyle = '#d8c08a'; c.fillRect(x - 15, y - 4, 30, 10); c.fillStyle = '#b23a2c'; c.fillRect(x - 17, y - 10, 34, 6);
      c.fillStyle = '#7c1f19'; c.beginPath(); c.moveTo(x - 20, y - 10); c.lineTo(x - 11, y - 20); c.lineTo(x + 11, y - 20); c.lineTo(x + 20, y - 10); c.closePath(); c.fill();
      c.fillStyle = '#e6c169'; c.fillRect(x - 12, y - 21, 24, 3); c.fillStyle = '#4a2a18'; c.fillRect(x - 4, y - 2, 8, 8);
      c.fillStyle = '#f2d485'; c.beginPath(); c.arc(x, y - 24, 3.4, 0, 7); c.fill();
    } else if (s.type === 'zhou') {
      c.fillStyle = 'rgba(20,14,8,.3)'; c.beginPath(); c.ellipse(x, y + 6, 15, 5, 0, 0, 7); c.fill();
      c.fillStyle = '#cdc09a'; c.fillRect(x - 12, y - 4, 24, 9); c.fillStyle = col; c.fillRect(x - 13, y - 8, 26, 5);
      c.fillStyle = '#5b2f1e'; c.beginPath(); c.moveTo(x - 16, y - 8); c.lineTo(x - 9, y - 16); c.lineTo(x + 9, y - 16); c.lineTo(x + 16, y - 8); c.closePath(); c.fill();
      c.fillStyle = '#3a2414'; c.fillRect(x - 3, y - 1, 6, 6);
      c.fillStyle = '#e2c572'; c.fillRect(x - 2, y - 19, 4, 4);
    } else if (s.type === 'jun') {
      c.fillStyle = 'rgba(20,14,8,.28)'; c.beginPath(); c.ellipse(x, y + 5, 11, 4, 0, 0, 7); c.fill();
      c.fillStyle = '#c9bd98'; c.fillRect(x - 9, y - 3, 18, 7); c.fillStyle = col; c.fillRect(x - 10, y - 6, 20, 4);
      c.fillStyle = '#4f2c1c'; c.beginPath(); c.moveTo(x - 12, y - 6); c.lineTo(x - 6, y - 12); c.lineTo(x + 6, y - 12); c.lineTo(x + 12, y - 6); c.closePath(); c.fill();
    } else if (s.type === 'xian') {
      c.fillStyle = '#c4b892'; c.fillRect(x - 7, y - 3, 14, 6); c.fillStyle = col; c.fillRect(x - 7, y - 6, 14, 3); c.fillStyle = '#3a2414'; c.fillRect(x - 2, y - 1, 4, 4);
    } else if (s.type === 'cun') {
      c.fillStyle = '#b9a678'; c.beginPath(); c.moveTo(x - 9, y + 3); c.lineTo(x - 4, y - 4); c.lineTo(x + 2, y + 3); c.closePath(); c.fill();
      c.fillStyle = '#a89264'; c.beginPath(); c.moveTo(x - 1, y + 4); c.lineTo(x + 4, y - 3); c.lineTo(x + 10, y + 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(70,50,30,.5)'; c.fillRect(x - 5, y + 2, 12, 2);
    } else if (s.type === 'guan') {
      c.fillStyle = '#8e8672'; c.fillRect(x - 14, y - 8, 8, 12); c.fillRect(x + 6, y - 8, 8, 12);
      c.fillStyle = col; c.fillRect(x - 15, y - 11, 10, 3); c.fillRect(x + 5, y - 11, 10, 3);
      c.fillStyle = '#3a2a1c'; c.fillRect(x - 6, y - 10, 12, 7); c.fillStyle = '#e3c377'; c.fillRect(x - 7, y - 12, 14, 2);
      c.fillStyle = 'rgba(20,14,8,.5)'; c.fillRect(x - 3, y - 3, 6, 6);
    } else if (s.type === 'gang') {
      c.fillStyle = '#8a6a44'; c.fillRect(x - 10, y + 1, 20, 4); c.fillStyle = '#f3ead2'; c.beginPath(); c.moveTo(x - 3, y - 12); c.lineTo(x + 6, y - 3); c.lineTo(x - 3, y - 3); c.closePath(); c.fill();
      c.strokeStyle = '#5b3f26'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4, y - 12); c.lineTo(x - 4, y + 2); c.stroke(); c.fillStyle = col; c.fillRect(x + 8, y - 10, 5, 7);
    } else if (s.type === 'du') {
      c.fillStyle = '#8a6a44'; c.beginPath(); c.moveTo(x - 10, y - 1); c.lineTo(x + 10, y - 1); c.lineTo(x + 6, y + 5); c.lineTo(x - 6, y + 5); c.closePath(); c.fill();
      c.fillStyle = '#e3d8b8'; c.fillRect(x - 2, y - 8, 4, 7); c.fillStyle = col; c.fillRect(x + 1, y - 8, 4, 4);
    } else if (s.type === 'wai') {
      c.fillStyle = '#c9b78c'; c.beginPath(); c.moveTo(x - 11, y + 4); c.lineTo(x - 6, y - 9); c.lineTo(x + 6, y - 9); c.lineTo(x + 11, y + 4); c.closePath(); c.fill();
      c.fillStyle = '#7c5a36'; c.beginPath(); c.moveTo(x - 5, y + 4); c.lineTo(x, y - 5); c.lineTo(x + 5, y + 4); c.closePath(); c.fill(); c.fillStyle = col; c.fillRect(x - 1, y - 13, 2, 6);
    } else if (s.type === 'zhai') {
      c.strokeStyle = '#2a2018'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x - 6, y - 14); c.lineTo(x + 4, y - 10); c.lineTo(x - 6, y - 6); c.stroke();
      c.fillStyle = '#5a4030'; c.fillRect(x - 12, y, 14, 4); c.fillRect(x + 2, y - 2, 10, 5);
      c.fillStyle = '#2a2018'; c.beginPath(); c.moveTo(x + 12, y - 4); c.lineTo(x + 12, y - 14); c.stroke();
    }
    // 势力小旗标
    c.fillStyle = col; c.beginPath(); c.arc(x + (big ? 15 : 11), y - (big ? 16 : 11), 3, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,248,230,.85)'; c.lineWidth = 1; c.stroke();

    // 名称
    const nm = s.name;
    const fs = s.type === 'capital' ? 15 : s.type === 'zhou' ? 14 : s.type === 'jun' ? 13 : s.type === 'xian' ? 12 : s.type === 'cun' ? 11 : 12;
    const ly = y + (s.type === 'capital' ? 24 : s.type === 'zhou' ? 20 : 16);
    c.font = (s.type === 'capital' || s.type === 'zhou' ? '700 ' : '600 ') + fs + 'px "Noto Serif CJK SC","Songti SC","STSong",serif';
    c.textAlign = 'center'; c.lineJoin = 'round';
    occAdd(x, ly - fs * 0.84, c.measureText(nm).width + 6, fs + 3);
    c.strokeStyle = 'rgba(250,242,220,.95)'; c.lineWidth = 3.4; c.strokeText(nm, x, ly);
    c.fillStyle = s.type === 'capital' ? '#7c1f19' : s.type === 'cun' || s.type === 'zhai' ? '#4a3c2c' : '#2c2115'; c.fillText(nm, x, ly);
    if (s.type === 'capital') { c.font = '600 10px "Noto Serif CJK SC",serif'; c.strokeStyle = 'rgba(250,242,220,.9)'; c.lineWidth = 2.6; c.strokeText('京师', x, ly + 12); c.fillStyle = '#8a251c'; c.fillText('京师', x, ly + 12); }
    c.restore();
  }

  function rrect(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  // ---- 标签避让（同一帧内文字牌互不重叠：城名 → 围城牌 → 兵力牌 → 队伍名号 → 玩家名牌）----
  const _occ = [];
  function occAdd(cx, top, w, h) { _occ.push({ x: cx - w / 2, y: top, w, h }); }
  function occHit(cx, top, w, h) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = top, y1 = top + h;
    for (const o of _occ) if (x0 < o.x + o.w && x1 > o.x && y0 < o.y + o.h && y1 > o.y) return true;
    return false;
  }
  // 沿 dir 方向（-1 向上 / +1 向下）依次尝试放置标签，返回最终顶部 y 并占位；skip=true 时无处可放则返回 null（不占位）
  function placeRect(cx, top, w, h, dir, tries, skip) {
    dir = dir || 1; tries = tries == null ? 2 : tries;
    for (let i = 0; i <= tries; i++) {
      const ty = top + dir * i * (h + 2);
      if (!occHit(cx, ty, w, h)) { occAdd(cx, ty, w, h); return ty; }
    }
    if (skip) return null;
    const ty = top + dir * (tries + 1) * (h + 2);
    occAdd(cx, ty, w, h);
    return ty;
  }
  // 队伍与我方的关系配色：我军/属国=金白，交战敌军=赤红，中立=素白
  function partyRing(q) {
    const S = DT.S, p = DT.sim.P();
    if (q.kind === 'bandit') return '#ff7a55';
    if (q.kind === 'caravan') return '#ead58e';
    if (q.faction === p.faction) return '#ffe6a8';
    const f = S.factions[q.faction];
    if (f && f.vassalOf && f.vassalOf === p.faction) return '#ffe6a8';
    if (q.faction !== 'zei' && DT.sim.isWar(p.faction, q.faction)) return '#ff5a44';
    return '#d9d2c0';
  }
  function drawParty(c, q, zoom, t) {
    const S = DT.S, f = S.factions[q.faction] || { color: '#555', short: '?' };
    const n = DT.sim.totalTroops(q.troops);
    let col = f.color, label = q.kind === 'bandit' ? '寇' : q.kind === 'caravan' ? '商' : f.short;
    if (q.kind === 'bandit') col = '#4a2c22';
    if (q.kind === 'caravan') col = '#b58f4c';
    const rel = partyRing(q);
    const foe = rel === '#ff5a44' || q.kind === 'bandit';
    const k = Math.max(0.9, Math.min(1.55, 1.2 / Math.max(0.55, zoom)));
    const kk = Math.max(0.92, Math.min(1.35, 1.16 / Math.max(0.6, zoom)));
    const x = q.x, y = q.y;
    c.save();
    c.translate(x, y);
    // 敌军/草寇：红色脉冲警示圈
    if (foe) {
      const pu = 0.5 + 0.5 * Math.sin(t * 4 + q.x * 0.05);
      c.fillStyle = 'rgba(230,80,60,' + (0.10 + pu * 0.13) + ')'; c.beginPath(); c.arc(0, 0, 21 + pu * 4, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,112,82,' + (0.45 + pu * 0.35) + ')'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 17 + pu * 3, 0, 7); c.stroke();
    }
    c.scale(k, k);
    // 阴影
    c.fillStyle = 'rgba(16,12,8,.5)'; c.beginPath(); c.ellipse(0, 5, 13, 5, 0, 0, 7); c.fill();
    // 底盘圆徽（势力色 + 关系色描边）
    c.fillStyle = '#1b140d'; c.beginPath(); c.arc(0, 1, 9.6, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(0, 1, 7.4, 0, 7); c.fill();
    c.strokeStyle = rel; c.lineWidth = 2.3; c.beginPath(); c.arc(0, 1, 8.5, 0, 7); c.stroke();
    // 旗杆与旗面
    c.strokeStyle = '#2a1f14'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 1); c.lineTo(0, -27); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -27); c.lineTo(26, -21); c.lineTo(0, -13); c.closePath(); c.fill();
    c.strokeStyle = foe ? '#ffd9c6' : '#fff2d6'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = '#fff6dc'; c.font = '700 11.5px "Noto Serif CJK SC",serif'; c.textAlign = 'center'; c.fillText(label, 9, -19);
    if (q.kind === 'bandit') { c.fillStyle = '#c0392b'; c.beginPath(); c.arc(0, 2, 3.4, 0, 7); c.fill(); }
    if (q.status === 'siege') {
      c.strokeStyle = '#ffe2b0'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-7, -31); c.lineTo(7, -39); c.moveTo(7, -31); c.lineTo(-7, -39); c.stroke();
    }
    c.restore();

    // 兵力牌（任何缩放都显示；若与城名/围城牌相撞则下移避让）
    c.save();
    c.textAlign = 'center'; c.font = '700 ' + Math.round(11 * kk) + 'px "Noto Serif CJK SC",serif';
    const txt = n + ' 人', tw = c.measureText(txt).width + 12, th = 16 * kk;
    const ty = placeRect(x, y + 13.5 * k, tw, th, 1, 2);
    c.fillStyle = 'rgba(18,13,8,.86)'; rrect(c, x - tw / 2, ty, tw, th, 5); c.fill();
    c.strokeStyle = rel; c.globalAlpha = foe ? 0.95 : 0.8; c.lineWidth = foe ? 1.6 : 1.1; rrect(c, x - tw / 2, ty, tw, th, 5); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = foe ? '#ffe0d2' : '#ffeccb'; c.fillText(txt, x, ty + th - 4 * kk);
    c.restore();
  }

  // 名号单独一遍：围城之师 / 草寇必显（可上移避让）；其余大军名号遇挤则让位（兵力牌始终在）
  function drawPartyTag(c, q, zoom) {
    if (zoom < 0.55) return;
    const n = DT.sim.totalTroops(q.troops);
    const imp = q.status === 'siege' || q.kind === 'bandit';
    if (!imp && n < 300) return;
    const rel = partyRing(q), foe = rel === '#ff5a44' || q.kind === 'bandit';
    const k = Math.max(0.9, Math.min(1.55, 1.2 / Math.max(0.55, zoom)));
    const kk = Math.max(0.92, Math.min(1.35, 1.16 / Math.max(0.6, zoom)));
    const x = q.x, y = q.y;
    c.save();
    const fs = Math.round(11.5 * kk);
    c.font = '700 ' + fs + 'px "Noto Serif CJK SC",serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    const nm = q.name, nw = c.measureText(nm).width + 8;
    const top = placeRect(x, y - 36 * k - 6 - fs * 0.84, nw, fs + 4, -1, imp ? 3 : 1, !imp);
    if (top == null) { c.restore(); return; }
    const by = top + fs * 0.84;
    c.strokeStyle = 'rgba(18,13,8,.92)'; c.lineWidth = 3.4; c.strokeText(nm, x, by);
    c.fillStyle = foe ? '#ffd6c4' : '#fff0cf'; c.fillText(nm, x, by);
    c.restore();
  }

  function drawPlayer(c, p, zoom, t) {
    const S = DT.S; const x = p.x, y = p.y;
    const col = (S.factions[p.faction] || {}).color || '#d97706';
    const k = Math.max(0.95, Math.min(1.7, 1.26 / Math.max(0.55, zoom)));
    const kk = Math.max(0.95, Math.min(1.4, 1.15 / Math.max(0.6, zoom)));
    c.save();
    c.translate(x, y);
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    // 金色外圈光晕
    c.fillStyle = 'rgba(255,214,130,' + (0.09 + pulse * 0.1) + ')'; c.beginPath(); c.arc(0, 0, 25 * k + pulse * 5, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,224,150,' + (0.55 + pulse * 0.35) + ')'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, (21 + pulse * 3) * k, 0, 7); c.stroke();
    c.scale(k, k);
    c.fillStyle = 'rgba(16,12,8,.5)'; c.beginPath(); c.ellipse(0, 6, 15, 6, 0, 0, 7); c.fill();
    // 底盘
    c.fillStyle = '#1b140d'; c.beginPath(); c.arc(0, 2, 11.5, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(0, 2, 9.2, 0, 7); c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 2, 10.4, 0, 7); c.stroke();
    // 旗杆与旗面
    c.strokeStyle = '#2a1f14'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -31); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -31); c.lineTo(31, -25); c.lineTo(0, -16); c.closePath(); c.fill();
    c.strokeStyle = '#fff0cf'; c.lineWidth = 1.7; c.stroke();
    c.fillStyle = '#fff6dc'; c.font = '800 14px "Noto Serif CJK SC",serif'; c.textAlign = 'center'; c.fillText('我', 10, -21.5);
    if (p.captive) { c.fillStyle = '#ff6b5a'; c.font = '700 12px "Noto Serif CJK SC",serif'; c.fillText('囚', 25, 6); }
    if (p.tx != null) {
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      c.save(); c.rotate(ang); c.fillStyle = '#ffe9a8'; c.beginPath(); c.moveTo(31, 0); c.lineTo(22, -5.5); c.lineTo(22, 5.5); c.closePath(); c.fill(); c.restore();
    }
    c.restore();

    // 名牌与兵力（屏幕恒定大小，醒目金边）
    const tot = DT.sim.totalTroops(p.troops);
    const nm = p.name + '（我）';
    c.save();
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.font = '700 ' + Math.round(13 * kk) + 'px "Noto Serif CJK SC","Songti SC",serif';
    const nameW = c.measureText(nm).width + 18, nameH = 20 * kk, ny = y - 38 * k - nameH - 6;
    c.fillStyle = 'rgba(20,14,8,.86)'; rrect(c, x - nameW / 2, ny, nameW, nameH, 6); c.fill();
    c.strokeStyle = 'rgba(255,224,150,.9)'; c.lineWidth = 1.6; rrect(c, x - nameW / 2, ny, nameW, nameH, 6); c.stroke();
    c.fillStyle = '#ffeec4'; c.fillText(nm, x, ny + nameH - 6 * kk);
    c.font = '700 ' + Math.round(11.5 * kk) + 'px "Noto Serif CJK SC",serif';
    const tt = '兵 ' + tot, tw2 = c.measureText(tt).width + 16, th2 = 18 * kk, ty2 = y + 15 * k + 4;
    c.fillStyle = 'rgba(20,14,8,.86)'; rrect(c, x - tw2 / 2, ty2, tw2, th2, 5); c.fill();
    c.strokeStyle = 'rgba(246,215,146,.7)'; c.lineWidth = 1.2; rrect(c, x - tw2 / 2, ty2, tw2, th2, 5); c.stroke();
    c.fillStyle = '#f6d792'; c.fillText(tt, x, ty2 + th2 - 4.5 * kk);
    c.restore();
  }

  function drawDecor(c, S, cam, t) {
    c.save();
    // 右下角题签
    const w = 44, h = 150, x = M.cw - w - 10, y = M.ch - h - 14;
    c.globalAlpha = 0.92; c.fillStyle = 'rgba(244,234,210,.9)'; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(110,80,40,.75)'; c.lineWidth = 1.6; c.strokeRect(x, y, w, h);
    c.fillStyle = '#2c2115'; c.font = '700 15px "Noto Serif CJK SC","KaiTi",serif'; c.textAlign = 'center';
    '天下舆图'.split('').forEach((ch, i) => c.fillText(ch, x + w / 2, y + 22 + i * 21));
    c.fillStyle = '#9c2a22'; c.fillRect(x + w / 2 - 10, y + h - 34, 20, 20); c.fillStyle = '#f7e9c9'; c.font = '700 11px "Noto Serif CJK SC",serif'; c.fillText('帝业', x + w / 2, y + h - 20);
    // 指北
    const cx = M.cw - 44, cy = 92;
    c.fillStyle = 'rgba(244,234,210,.75)'; c.beginPath(); c.arc(cx, cy, 20, 0, 7); c.fill(); c.strokeStyle = 'rgba(110,80,40,.7)'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#9c2a22'; c.beginPath(); c.moveTo(cx, cy - 14); c.lineTo(cx + 5, cy + 2); c.lineTo(cx, cy - 1); c.lineTo(cx - 5, cy + 2); c.closePath(); c.fill();
    c.fillStyle = '#2c2115'; c.font = '700 10px "Noto Serif CJK SC",serif'; c.fillText('北', cx, cy + 14);
    c.restore();
    c.textAlign = 'left';
  }
})(typeof window !== 'undefined' ? window : globalThis);
