/* ============ 帝业：天下 · 主循环、存档与启动 ============ */
(function (g) {
  const DT = g.DT, D = DT.DATA, U = DT.U, UI = DT.UI, sim = DT.sim;
  const P = () => sim.P(), S = () => DT.S;
  const $ = U.$;
  const main = (DT.main = { started: false, mapBound: false, _lastDay: -1, _raf: 0, _last: 0 });

  // ================= 存档 =================
  const PREFIX = 'dt_save_v1_';
  const Save = (DT.Save = {});
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function metaOf(st) {
    if (!st || !st.chars || !st.chars[st.pid]) return '';
    const p = st.chars[st.pid];
    const t = p.title || (p.role === 'emperor' ? '皇帝' : p.post || '布衣');
    return p.name + ' · ' + t + ' · ' + DT.fmtDate(st.dayAbs) + ' · 声望 ' + Math.round(p.renown || 0);
  }
  Save.hasAny = function () {
    const ls = store(); if (!ls) return false;
    return ['auto', '1', '2', '3'].some(s => !!ls.getItem(PREFIX + s));
  };
  Save.slots = function () {
    const ls = store();
    const defs = [['auto', '自动存档'], ['1', '存档一'], ['2', '存档二'], ['3', '存档三']];
    return defs.map(([id, name]) => {
      const raw = ls ? ls.getItem(PREFIX + id) : null;
      let meta = '';
      if (raw) { try { const o = JSON.parse(raw); meta = o.meta || metaOf(o.state); } catch (e) { meta = '（数据损坏）'; } }
      const exists = !!raw && meta !== '（数据损坏）';
      let buttons = '';
      if (id !== 'auto') buttons += '<button class="btn xs primary" data-act="saveSlot" data-slot="' + id + '">存档</button>';
      if (exists) buttons += '<button class="btn xs" data-act="loadSlot" data-slot="' + id + '">读取</button>';
      if (exists && id !== 'auto') buttons += '<button class="btn xs ghost" data-act="delSlot" data-slot="' + id + '">删除</button>';
      return { id, name, exists, meta: exists ? meta : '（空）', buttons };
    });
  };
  Save.save = function (slot, silent) {
    const ls = store(); if (!ls || !DT.S) return { ok: false, msg: '无法访问本地存储' };
    try {
      const data = JSON.stringify({ v: 1, at: Date.now(), meta: metaOf(DT.S), state: DT.S });
      ls.setItem(PREFIX + slot, data);
      return { ok: true };
    } catch (e) { return { ok: false, msg: '存档失败（存储空间不足）：' + e.message }; }
  };
  Save.load = function (slot) {
    const ls = store(); if (!ls) return { ok: false, msg: '无法访问本地存储' };
    const raw = ls.getItem(PREFIX + slot); if (!raw) return { ok: false, msg: '该存档位为空' };
    try {
      const o = JSON.parse(raw);
      const st = o && o.state ? o.state : (o && o.chars ? o : null);
      if (!st || !st.chars || !st.chars[st.pid]) return { ok: false, msg: '存档数据不完整' };
      DT.S = st; main.afterLoad();
      return { ok: true };
    } catch (e) { return { ok: false, msg: '存档损坏：' + e.message }; }
  };
  Save.del = function (slot) { const ls = store(); if (ls) ls.removeItem(PREFIX + slot); };
  Save.pack = function () { return { v: 1, at: Date.now(), meta: metaOf(DT.S), state: DT.S }; };
  Save.exportFile = function () {
    if (!DT.S) return;
    const blob = new Blob([JSON.stringify(Save.pack(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '帝业天下-存档-' + (P().name || '无名') + '-' + DT.fmtShort(DT.S.dayAbs).replace(/[月日]/g, '') + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 400);
    UI.toast('已导出存档文件', 'good');
  };
  Save.parse = function (txt) {
    let o;
    try { o = JSON.parse(txt); } catch (e) { return { ok: false, msg: '解析失败：' + e.message }; }
    const st = o && o.state ? o.state : (o && o.chars ? o : null);
    if (!st || !st.chars || !st.chars[st.pid] || typeof st.dayAbs !== 'number') return { ok: false, msg: '不是有效的存档数据' };
    return { ok: true, state: st, meta: (o && o.meta) || metaOf(st), at: (o && o.at) || 0 };
  };
  Save.importText = function (txt) {
    const r = Save.parse(txt);
    if (!r.ok) return r;
    DT.S = r.state; main.afterLoad();
    return r;
  };

  // ================= 启动 =================
  main.ensureMap = function () {
    const M = DT.Map;
    if (main.mapBound) return;
    M.onTap = function (t) { if (!main.started || !DT.S || DT.Battle.active) return; if (DT.UI.modalOpen() || DT.UI.panel) { /* 面板/弹窗打开时点击地图：关闭面板 */ if (!DT.Battle.active) { DT.UI.closePanel(); DT.UI.closeModal(); } return; } DT.Act.onTap(t); };
    M.bind();
    main.mapBound = true;
  };

  main.boot = function () {
    if (main._booted) return; main._booted = true;
    UI.init();
    const cv = $('#map-canvas'); if (cv) { DT.Map.init(cv); }
    UI.renderStart();
    UI.hideLoading();
    main._raf = requestAnimationFrame(frame);
    // 每 60 秒自动存档
    setInterval(() => { if (main.started && DT.S && !DT.Battle.active && S().phase !== 'battle') { if (S().dayAbs % 4 === 0) Save.save('auto', true); } }, 30000);
    window.addEventListener('beforeunload', () => { if (main.started && DT.S && !DT.Battle.active) Save.save('auto', true); });
  };

  main.startGame = function (originId, playerName, roleId) {
    try {
      UI.showLoading('正在展开山河图卷……');
      setTimeout(() => {
        try {
          const seed = ((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
          DT.world.create(seed, originId || 'scholar', playerName || '', roleId || null);
          const st = DT.S;
          st.ui = { cam: { x: 800, y: 500, zoom: 1 }, selSite: null };
          st.phase = null; st.paused = false; st.speed = 1;
          main._lastDay = st.dayAbs;
          main.ensureMap();
          main.started = true;
          const stEl = $('#start'); if (stEl) stEl.classList.add('hidden');
          DT.UI.closeModal(); DT.UI.closePanel(); DT.UI._captiveShown = false;
          DT.Map.build();
          DT.Map.fitCam();
          const p = P();
          DT.Map.centerOn(p.x, p.y, Math.max(0.95, Math.min(1.35, DT.Map.cw < 760 ? 0.95 : 1.1)));
          UI.updateTop(true);
          const rs = roleId ? ((DT.DATA.ROLE_STARTS || []).find(r => r.id === roleId) || (DT.S.flags && DT.S.flags.roleStart ? DT.DATA.ROLE_STARTS.find(r => r.id === DT.S.flags.roleStart) : null)) : null;
          const s = st.sites[p.at] || st.sites.luoyang;
          const tips = {
            scholar: '你自洛阳起家，寒窗十载，腹有诗书。三年一试的科举，便是登天之梯。',
            soldier: '你自蓟城边营起家，帐下十余名弟兄愿随你闯荡。乱世之中，刀与马最是靠得住。',
            noble: '你自长安世家旧宅起家，祖上荣光犹在。世家大族盘根错节，人脉即是本钱。',
            merchant: '你自吴郡起家，囊中颇丰，识得行情。江南富庶，正是经商积资的好去处。',
          };
          const rtips = {
            emperor: '你已御极承平，君临天下。朝堂圣旨、奏折任免、藩国生死，皆在你一念之间。',
            prince: '你以藩王之身镇守一方，有封地、兵甲与百官；是拱卫王室，还是问鼎中原？',
            office: '你身居朝堂要职，位列公卿。辅佐天子、周旋党争，权柄与杀机同在。',
            general: '你掌天下兵马，帐下皆是百战之卒。沙场建功，抑或拥兵自立，全凭心意。',
            ruler: '你为一邦之主，与中原朝贡互市、时战时和。铁骑所指，便是疆土。',
          };
          setTimeout(() => UI.toast(rs ? (rs.name + ' ' + rs.who + '：' + (rtips[rs.kind] || '乱世将启，前路自择。')) : (tips[originId] || '乱世将启，前路自择。'), 'gold'), 400);
          setTimeout(() => { if (main.started) UI.hideLoading(); }, 150);
          setTimeout(() => { if (main.started && !UI.modalOpen() && !UI.panel) { UI.setHint('点击城池可入城，点击大地图可行军'); } }, 2500);
        } catch (err) {
          console.error(err);
          UI.hideLoading();
          UI.toast('开局失败：' + err.message, 'bad');
        }
      }, 40);
    } catch (err) { console.error(err); UI.hideLoading(); }
  };

  main.afterLoad = function () {
    const st = DT.S;
    st.ui = st.ui || {}; st.ui.cam = st.ui.cam || { x: 800, y: 500, zoom: 1 };
    if (!st.ui.cam.zoom || st.ui.cam.zoom < 0.34) st.ui.cam.zoom = 0.9;
    st.phase = st.phase === 'battle' ? null : st.phase;
    main.ensureMap();
    main.started = true;
    main._lastDay = st.dayAbs;
    UI.closeModal(); UI.closePanel(); UI._captiveShown = false;
    const stEl = $('#start'); if (stEl) stEl.classList.add('hidden');
    const bt = $('#battle'); if (bt) bt.classList.add('hidden');
    document.body.classList.remove('in-battle', 'touch-battle');
    if (DT.Battle) { DT.Battle.active = false; }
    DT.Map.build();
    DT.Map.fitCam();
    const p = P();
    DT.Map.centerOn(p.x, p.y, Math.max(0.95, Math.min(1.4, DT.Map.cw < 760 ? 0.95 : 1.1)));
    UI._pcache = {};
    UI.updateTop(true);
  };

  main.toStart = function () {
    main.started = false;
    UI.closeModal(); UI.closePanel();
    if (DT.S) DT.S.paused = true;
    if (DT.Battle) { DT.Battle.active = false; }
    const bt = $('#battle'); if (bt) bt.classList.add('hidden');
    document.body.classList.remove('in-battle', 'touch-battle');
    const stEl = $('#start'); if (stEl) stEl.classList.remove('hidden');
    UI.renderStart();
    UI.updateTop(true);
  };

  main.togglePause = function () {
    if (!DT.S || DT.Battle.active) return;
    DT.S.paused = !DT.S.paused;
    UI.updateTop(true);
  };
  main.setSpeed = function (n) {
    if (!DT.S) return;
    DT.S.speed = n; DT.S.paused = false;
    UI.updateTop(true);
  };
  main.enterBattle = function () { if (DT.S) { DT.S.phase = 'battle'; DT.S.paused = false; } };
  main.exitBattle = function () { if (DT.S) { DT.S.phase = null; main._lastDay = DT.S.dayAbs; } };

  // ================= 每日事件 =================
  main.onNewDay = function () {
    const st = DT.S, p = P(); if (!st || !p) return;
    // 自动存档
    if (st.dayAbs % 4 === 0) Save.save('auto', true);
    // 玩家寿元
    if (p.alive && p.age >= 60) {
      const prob = 0.00013 * Math.pow(1.15, p.age - 60);
      if (Math.random() < prob) { main.playerDies(); return; }
    }
    // 面板刷新（保留滚动位置）
    if (UI.panel && ['court', 'quest', 'char', 'army', 'diplo', 'family', 'site'].includes(UI.panel) && !UI.modalOpen()) {
      UI.renderPanel(true);
    }
  };
  main.playerDies = function () {
    const st = DT.S, p = P();
    const oldName = p.name, oldAge = p.age;
    const heirs = (p.children || []).map(id => st.chars[id]).filter(c => c && c.alive && c.age >= 12)
      .sort((a, b) => ((b.gender === 'male' ? 1 : 0) - (a.gender === 'male' ? 1 : 0)) || (b.age - a.age));
    if (heirs.length) {
      const h = heirs[0];
      const r = sim.inheritPlayer(h.id);
      if (r.ok) {
        UI.closeModal();
        if (st.ui && st.ui.cam) DT.Map.centerOn(h.x, h.y, st.ui.cam.zoom);
        UI.updateTop(true); if (UI.panel) UI.renderPanel(true);
        UI.modal({
          title: '寿终 · 承家',
          body: '<div class="lead">' + U.esc(oldName) + ' 寿终正寝，享年 ' + oldAge + ' 岁。</div><p class="small">族中治丧既定，' + U.esc(h.name) + '（' + h.age + ' 岁）继承家业、爵位与部曲。薪火相传，基业不绝。</p>',
          acts: [{ label: '继往开来', cls: 'primary' }],
        });
        return;
      }
    }
    st.paused = true;
    UI.modal({
      title: '寿终正寝', dismiss: false,
      body: '<div class="lead">' + U.esc(oldName) + ' 寿终正寝，享年 ' + oldAge + ' 岁。</div><p class="small">膝下无成年子嗣承继家业，一生功业，随风而散……</p><p class="tiny muted">可读取旧档，或重开新局，再图大业。</p>',
      acts: [{ label: '重开新局', cls: 'primary', fn: () => { main.toStart(); } }],
    });
  };

  // ================= 主循环 =================
  function frame(ts) {
    main._raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (ts - main._last) / 1000) || 0);
    main._last = ts;
    if (DT.Battle && DT.Battle.active) { DT.Battle.update(dt); DT.Battle.draw(); return; }
    if (!main.started || !DT.S) return;
    const st = DT.S;
    if (!st.paused) {
      sim.tick(dt);
      if (st.dayAbs !== main._lastDay) { main._lastDay = st.dayAbs; try { main.onNewDay(); } catch (err) { console.error(err); } }
    }
    // 敌军兵临我方城池：弹出守城抉择（开城迎战 / 坚守不出）
    if (st.flags && st.flags.underSiege) {
      const sid = st.flags.underSiege; st.flags.underSiege = null;
      const s = st.sites[sid], p = P();
      if (s && s.siege && sim.isMySite(s) && p && p.at === sid && !UI.modalOpen() && !DT.Battle.active) {
        const q = st.parties.find(x => x.id === s.siege.partyId);
        const foe = (st.factions[s.siege.by] || {}).name || '敌军';
        st.paused = true;
        UI.modal({
          title: '兵临城下 · ' + s.name, dismiss: false,
          body: '<div class="lead c-red" style="font-family:var(--kai);font-size:19px">' + U.esc(foe) + '大军兵临城下！</div>' +
            '<p class="small">围城之兵约 <b>' + (q ? sim.totalTroops(q.troops) : 0) + '</b> 人，城中守军 <b>' + sim.totalTroops(s.garrison) + '</b> 人，你麾下部曲 <b>' + sim.totalTroops(p.troops) + '</b> 人。</p>' +
            '<p class="small muted">开城迎战：依托城墙、护城河与城内街巷击退来敌；守住的围城之军将退兵休整。坚守不出：围城暂缓，但你身在城中，城池暂时无虞。<br>若你出城在外，则可在城外野战驰援解围。</p>',
          acts: [
            { label: '坚守不出（暂闭城门）', cls: 'ghost', fn: () => { st.paused = false; UI.updateTop(true); UI.toast('已下令闭城坚守。可随时在城池面板中「开城迎战」。', 'info'); } },
            { label: '开城迎战（守城战）', cls: 'primary', fn: () => { DT.Act.defendSite({ sid: sid }); } },
          ],
        });
      }
    }
    // 降国待决：若抉择弹窗被意外关闭（如按 Esc），重新弹出，直至玩家择定受降或灭国
    if (st.flags && st.flags.fallenOffer && !DT.Battle.active && !UI.modalOpen() && DT.Act && DT.Act.fallOfferModal) {
      DT.Act.fallOfferModal();
    }
    DT.Map.render(ts);
    UI.tick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => main.boot());
  else main.boot();
})(typeof window !== 'undefined' ? window : globalThis);
