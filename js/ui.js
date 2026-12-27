/* ============ 帝业：天下 · 界面框架（顶栏/面板/模态/头像/开局） ============ */
(function (g) {
  const DT = g.DT, U = DT.U, D = DT.DATA, $ = U.$, $$ = U.$$, esc = U.esc;

  const UI = (DT.UI = {
    panel: null, panelArg: null, tab: null, _lastTop: 0, _pcache: {}, _actBound: false,
    selOrigin: 'scholar', _hint: '',
  });

  // ---------------- Toast / 小记 ----------------
  UI.toast = function (text, kind) {
    const box = $('#toast'); if (!box) return;
    const d = document.createElement('div');
    d.className = 'toast-item ' + (kind || '');
    d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 3100);
  };
  DT.miniLog = function (text, kind) {
    const box = $('#mini-log'); if (!box) return;
    const d = document.createElement('div');
    d.textContent = text;
    if (kind === 'bad' || kind === 'war') d.style.borderLeftColor = '#d0685a';
    if (kind === 'good' || kind === 'court') d.style.borderLeftColor = '#7fbf9f';
    if (kind === 'gold') d.style.borderLeftColor = '#e2bf78';
    box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { if (d.parentNode) d.style.opacity = '0.0', d.style.transition = 'opacity .6s'; }, 5200);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 6000);
  };
  UI.setHint = function (text) { if (text === UI._hint) return; UI._hint = text; const el = $('#hint'); if (el) el.textContent = text; };

  // ---------------- 程序化人物立绘 ----------------
  const SKIN = ['#f0d2ad', '#e9c59c', '#e2b98d', '#f4d9b8', '#dcb086'];
  const ROBE_M = ['#2f4f66', '#5b3a5e', '#3f5d3a', '#6b3a2c', '#4a4a55', '#7a5a2a', '#315b58', '#6e2f2f'];
  const ROBE_F = ['#a8486a', '#7d5a8c', '#3f7d7a', '#b0613c', '#5476a8', '#8c4a5e', '#9a7a3a', '#5f8a6a'];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  UI.portrait = function (c) {
    if (!c) return '';
    const key = c.id + ':' + (c.role || '') + ':' + (c.title || '');
    if (UI._pcache[key]) return UI._pcache[key];
    const sz = 128, cv = document.createElement('canvas'); cv.width = cv.height = sz;
    const x = cv.getContext('2d'), S = 2, seed = hash(String(c.id) + (c.portraitSeed || 0) + (c.gender || ''));
    const rnd = (n) => ((seed >> (n % 24)) & 255) / 255;
    const fem = c.gender === 'female';
    // 背景
    const bgA = fem ? '#ecd3c2' : '#d9d0b8', bgB = fem ? '#c9a58e' : '#a89a7c';
    const gr = x.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, bgA); gr.addColorStop(1, bgB);
    x.fillStyle = gr; x.fillRect(0, 0, sz, sz);
    // 纹饰
    x.globalAlpha = 0.12; x.strokeStyle = '#5a3a1e'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(sz - 12, 14, 12 + i * 12, 0, 7); x.stroke(); }
    x.globalAlpha = 1;
    x.save(); x.scale(sz / 96, sz / 96);
    // 衣袍
    const robe = fem ? ROBE_F[seed % ROBE_F.length] : (c.role === 'emperor' ? '#7d1d17' : c.role === 'prince' || c.title ? '#5a2d4a' : ROBE_M[seed % ROBE_M.length]);
    x.fillStyle = robe;
    x.beginPath(); x.moveTo(8, 96); x.quadraticCurveTo(12, 66, 36, 58); x.lineTo(60, 58); x.quadraticCurveTo(84, 66, 88, 96); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.stroke();
    // 衣领交领
    x.fillStyle = fem ? '#f3e6d2' : '#e8ddc4';
    x.beginPath(); x.moveTo(36, 58); x.lineTo(48, 74); x.lineTo(60, 58); x.lineTo(55, 57); x.lineTo(48, 66); x.lineTo(41, 57); x.closePath(); x.fill();
    if (!fem) { x.strokeStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.moveTo(46, 72); x.lineTo(48, 96); x.stroke(); }
    // 颈
    x.fillStyle = SKIN[seed % SKIN.length]; x.beginPath(); x.moveTo(42, 50); x.lineTo(54, 50); x.lineTo(56, 62); x.lineTo(40, 62); x.closePath(); x.fill();
    // 脸
    const face = SKIN[(seed >> 3) % SKIN.length];
    x.fillStyle = face;
    x.beginPath(); x.ellipse(48, 38, 15, 18, 0, 0, 7); x.fill();
    // 耳
    x.beginPath(); x.ellipse(33, 39, 2.6, 4.2, 0, 0, 7); x.ellipse(63, 39, 2.6, 4.2, 0, 0, 7); x.fill();
    // 发
    x.fillStyle = fem ? '#1c1512' : '#191512';
    if (fem) {
      x.beginPath(); x.ellipse(48, 28, 17, 14, 0, Math.PI, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(48, 14, 8, 0, 7); x.fill();               // 髻
      x.beginPath(); x.ellipse(31, 42, 3.5, 11, 0, 0, 7); x.ellipse(65, 42, 3.5, 11, 0, 0, 7); x.fill();
      // 发簪
      x.strokeStyle = '#d9b978'; x.lineWidth = 2; x.beginPath(); x.moveTo(36, 15); x.lineTo(62, 11); x.stroke();
      x.fillStyle = '#c23a2c'; x.beginPath(); x.arc(62, 11, 2.4, 0, 7); x.fill();
    } else {
      x.beginPath(); x.ellipse(48, 27, 16.5, 11, 0, Math.PI, Math.PI * 2); x.fill();
      if (c.role === 'emperor') {
        // 冕冠
        x.fillStyle = '#221a15'; x.fillRect(24, 10, 48, 7);
        x.fillStyle = '#d9b978'; x.fillRect(22, 8, 52, 3.5); x.fillRect(30, 16, 36, 5);
        for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#d9b978' : '#c23a2c'; x.fillRect(25 + i * 7.6, 17, 2, 10); }
      } else if (c.role === 'official' || c.post) {
        // 乌纱帽
        x.fillStyle = '#171310'; x.fillRect(36, 15, 24, 13); x.beginPath(); x.ellipse(48, 16, 13, 6, 0, Math.PI, Math.PI * 2); x.fill();
        x.fillRect(17, 22, 12, 3.2); x.fillRect(67, 22, 12, 3.2);
        if (D.OFFICES && (c.post && ['丞相', '太尉', '御史大夫', '尚书令'].includes(c.post))) { x.fillStyle = '#b4322a'; x.fillRect(46, 13, 4, 4); }
      } else if (['prince', 'general', 'ruler'].includes(c.role) || c.title) {
        // 头盔
        x.fillStyle = '#7d848c'; x.beginPath(); x.arc(48, 26, 16, Math.PI, Math.PI * 2); x.fill();
        x.fillRect(32, 24, 32, 4); x.fillStyle = '#d9b978'; x.fillRect(46, 4, 4, 8);
        x.fillStyle = '#c23a2c'; x.beginPath(); x.moveTo(48, 2); x.quadraticCurveTo(56, 8, 49, 14); x.quadraticCurveTo(46, 8, 48, 2); x.fill();
      } else {
        // 束发巾
        x.fillStyle = '#4a3a2a'; x.fillRect(34, 18, 28, 6);
        x.beginPath(); x.moveTo(40, 18); x.lineTo(48, 9); x.lineTo(56, 18); x.closePath(); x.fill();
      }
    }
    // 眉眼
    x.strokeStyle = '#2a1d14'; x.lineWidth = 1.6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(39.5, 36.5); x.quadraticCurveTo(42.5, 35, 45.2, 36.5); x.stroke();
    x.beginPath(); x.moveTo(50.8, 36.5); x.quadraticCurveTo(53.5, 35, 56.5, 36.5); x.stroke();
    x.fillStyle = '#1b1410';
    x.beginPath(); x.ellipse(42.4, 39.6, 1.9, 1.3, 0, 0, 7); x.fill();
    x.beginPath(); x.ellipse(53.6, 39.6, 1.9, 1.3, 0, 0, 7); x.fill();
    // 鼻、口
    x.strokeStyle = 'rgba(90,50,30,.5)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(48, 40); x.lineTo(47, 44.5); x.lineTo(49, 44.8); x.stroke();
    x.strokeStyle = fem ? '#a03a3a' : '#7a3a2a'; x.lineWidth = fem ? 1.8 : 1.5;
    x.beginPath(); x.moveTo(44.6, 48.4); x.quadraticCurveTo(48, 50.2, 51.4, 48.4); x.stroke();
    if (fem) { x.fillStyle = 'rgba(190,80,80,.22)'; x.beginPath(); x.arc(38.5, 44, 3.4, 0, 7); x.arc(57.5, 44, 3.4, 0, 7); x.fill(); }
    // 须

    if (!fem && (c.age || 30) >= 32 && c.role !== 'emperor') {
      const b = ((seed >> 7) % 3);
      x.strokeStyle = '#241b14'; x.lineWidth = 1.4;
      if (b === 0) { x.beginPath(); x.moveTo(45, 51); x.lineTo(44, 56); x.moveTo(51, 51); x.lineTo(52, 56); x.stroke(); }
      else if (b === 1) { x.beginPath(); x.moveTo(42, 50.5); x.quadraticCurveTo(48, 60, 54, 50.5); x.stroke(); }
      else if (b === 2 && (c.age || 30) >= 46) { x.fillStyle = '#2a2018'; x.beginPath(); x.moveTo(43, 49); x.quadraticCurveTo(48, 63, 53, 49); x.lineTo(50, 49); x.quadraticCurveTo(48, 55, 46, 49); x.closePath(); x.fill(); }
    }
    if (c.role === 'emperor') { x.strokeStyle = '#2a2018'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(44, 49.5); x.quadraticCurveTo(48, 52.5, 52, 49.5); x.moveTo(46, 52); x.lineTo(45, 57); x.moveTo(50, 52); x.lineTo(51, 57); x.stroke(); }
    x.restore();
    const url = cv.toDataURL('image/png');
    UI._pcache[key] = url;
    return url;
  };
  UI.avat = function (c, cls) {
    if (!c) return '';
    return '<img class="avat ' + (cls || '') + '" alt="' + esc(c.name) + '" src="' + UI.portrait(c) + '">';
  };

  // ---------------- 顶栏 ----------------
  function factionLabel(p, S) {
    const f = S.factions[p.faction];
    if (!f) return '';
    if (f.id === 'player' && f.type === 'player') return ''; // 未建国之白身，不称国号
    return f.name;
  }
  UI.updateTop = function (force) {
    const S = DT.S; if (!S) return;
    const now = performance.now(); if (!force && now - UI._lastTop < 180) return; UI._lastTop = now;
    const p = DT.sim.P(); if (!p) return;
    const dateEl = $('#tb-date'); if (dateEl) dateEl.textContent = DT.fmtDate(S.dayAbs);
    const tEl = $('#tb-title'); if (tEl) {
      const parts = [];
      if (p.role === 'emperor') parts.push((S.factions[p.faction] || { name: '' }).name + '皇帝');
      else {
        if (p.title) parts.push(p.title);
        if (p.post) parts.push(p.post);
        const fn = factionLabel(p, S);
        if (fn && !['在野'].includes(fn)) parts.push(fn);
      }
      if (!parts.length) parts.push(S.flags && S.flags.dynasty ? '大晏 · 布衣' : '在野 · 布衣');
      if (S.flags && S.flags.cheat) parts.push('作弊');
      tEl.textContent = parts.join(' · ');
    }
    const money = Math.round(p.money || 0);
    const food = Math.floor(p.food || 0);
    const tot = DT.sim.totalTroops(p.troops || {});
    // 大数缩写（作弊模式下可达亿万级，避免顶栏被挤出屏幕）
    const bigNum = v => { const n = Math.abs(v); if (n >= 1e12) return (v / 1e12).toFixed(2) + ' 万亿'; if (n >= 1e8) return (v / 1e8).toFixed(2) + ' 亿'; return null; };
    const mEl = $('#tb-money'); if (mEl) { const mb = bigNum(money); mEl.innerHTML = '<b>银</b>' + (mb ? mb + '两' : U.money(money)); mEl.title = '银两：' + U.money(money); mEl.className = 'chip' + (money < 0 ? ' warn' : ''); }
    const fEl = $('#tb-food'); if (fEl) { const fb = bigNum(food); fEl.innerHTML = '<b>粮</b>' + (fb ? fb + '石' : food + ' 石'); fEl.title = '粮草：' + food + ' 石 · 每人每日耗 0.32 石，可在集市购买'; fEl.className = 'chip' + (food <= 2 ? ' warn' : ''); }
    const tEl2 = $('#tb-troops'); if (tEl2) { tEl2.innerHTML = '<b>兵</b>' + tot + '/' + (p.partyCap || DT.sim.partyCap()); tEl2.className = 'chip' + (tot > DT.sim.partyCap() ? ' warn' : ''); }
    const rEl = $('#tb-renown'); if (rEl) { rEl.innerHTML = '<b>望</b>' + Math.round(p.renown || 0); }
    // 速度按钮
    const sp = S.paused || S.phase === 'battle';
    const set = (id, on) => { const b = $(id); if (b) b.classList.toggle('on', !!on); };
    set('#sp-pause', sp); set('#sp-1', !sp && (S.speed || 1) === 1); set('#sp-2', !sp && S.speed === 2); set('#sp-3', !sp && S.speed === 3);
    // 提示行
    let hint = '';
    if (p.captive) hint = '⚠ 你被 ' + ((S.factions[p.captive.by] || {}).name || '贼军') + ' 扣为人质，已 ' + (p.captive.days || 0) + ' 日。可缴赎金或设法脱身（点击提示处理）。';
    else if (p.moving) { const tx = p.tx, ty = p.ty; hint = '行军中……（日行 ' + Math.round(DT.sim.playerSpeed()) + ' 里）'; }
    else {
      const s = p.at ? S.sites[p.at] : null;
      const season = DT.season(S.dayAbs);
      if (s) hint = '身在 ' + s.name + '（' + (D.PROVINCES[s.prov] ? D.PROVINCES[s.prov].name : '') + '·' + D.TYPE_NAME[s.type] + '） · 点击城池可入城，点击大地图任意处可行军 · ' + season + '季';
      else hint = '野外 · 点击地图行军，点击城池/队伍交互 · ' + season + '季';
      if (p.role === 'emperor') { const fac = S.factions[p.faction]; hint += ' · 国库 ' + U.money(fac ? fac.treasury : 0); }
    }
    UI.setHint(hint);
  };

  // ---------------- 面板 ----------------
  UI.openPanel = function (name, arg, tab) {
    if (!DT.S) return;
    UI.panel = name; if (arg != null) UI.panelArg = arg;
    UI.tab = tab || null;
    const panel = $('#panel'); if (!panel) return;
    panel.classList.remove('hidden'); panel.setAttribute('aria-hidden', 'false');
    $$('#dock button').forEach(b => b.classList.toggle('hot', b.dataset.panel === name));
    UI.renderPanel();
  };
  UI.closePanel = function () {
    UI.panel = null; UI.panelArg = null; UI.tab = null;
    const panel = $('#panel'); if (panel) { panel.classList.add('hidden'); panel.setAttribute('aria-hidden', 'true'); }
    $$('#dock button').forEach(b => b.classList.remove('hot'));
  };
  UI.renderPanel = function (keepScroll) {
    if (!UI.panel || !DT.S) return;
    const body = $('#panel-body'); if (!body) return;
    const st = keepScroll ? body.scrollTop : 0;
    let r;
    try { r = DT.Panels.render(UI.panel, UI.panelArg, UI.tab); }
    catch (err) { console.error(err); r = { title: '卷宗', sub: '', html: '<div class="card">卷宗暂不可读：' + esc(err.message) + '</div>' }; }
    if (!r) return;
    $('#panel-title').textContent = r.title || '卷宗';
    $('#panel-sub').textContent = r.sub || '';
    body.innerHTML = r.html || '';
    UI.updateTop(true);
    if (st) body.scrollTop = st;
  };
  UI.refresh = function () { if (UI.panel) UI.renderPanel(true); UI.updateTop(true); };

  // ---------------- 模态 ----------------
  UI.modal = function (o) {
    o = o || {};
    const box = $('#modal-box'); const wrap = $('#modal');
    if (!box || !wrap) return;
    const acts = o.acts || [{ label: '知道了', cls: 'primary' }];
    const macts = acts.map((a, i) => '<button class="btn ' + (a.cls || '') + '" data-mact="' + i + '">' + esc(a.label) + '</button>').join('');
    box.className = o.wide ? 'wide' : '';
    box.innerHTML =
      '<div class="m-head"><div class="m-title">' + esc(o.title || '') + '</div></div>' +
      '<div class="m-body">' + (o.body || '') + '</div>' +
      '<div class="m-acts">' + macts + '</div>';
    wrap.classList.remove('hidden');
    UI._modalActs = acts; UI._modalOpts = o;
    box.querySelectorAll('[data-mact]').forEach(b => {
      b.onclick = () => {
        const a = acts[+b.dataset.mact]; if (!a) return;
        let keep = false;
        if (a.fn) { try { keep = a.fn() === false; } catch (err) { console.error(err); UI.toast('操作出错：' + err.message, 'bad'); } }
        if (!keep) UI.closeModal();
      };
    });
    UI.updateTop(true);
  };
  UI.closeModal = function () {
    const wrap = $('#modal'); if (wrap) wrap.classList.add('hidden');
    UI._modalActs = null; UI._modalOpts = null;
  };
  UI.modalOpen = function () { const w = $('#modal'); return w && !w.classList.contains('hidden'); };
  UI.confirm = function (title, body, onYes, yesLabel, cls) {
    UI.modal({
      title, body, acts: [
        { label: '取消', cls: 'ghost' },
        { label: yesLabel || '确定', cls: cls || 'primary', fn: () => { if (onYes) onYes(); } },
      ],
    });
  };
  UI.prompt = function (title, body, defVal, onOk, okLabel) {
    UI.modal({
      title, body: body + '<div style="margin-top:10px"><input id="m-input" class="m-input" value="' + esc(defVal || '') + '"></div>',
      acts: [{ label: '取消', cls: 'ghost' }, { label: okLabel || '确定', cls: 'primary', fn: () => { const v = ($('#m-input') || {}).value || ''; onOk(v.trim()); } }],
    });
    setTimeout(() => { const i = $('#m-input'); if (i) { i.focus(); i.select(); } }, 60);
  };

  // ---------------- 面板标题/标签辅助 ----------------
  UI.tabs = function (base, cur, list) {
    return '<div class="tabs">' + list.map(([k, label]) => '<button class="' + (cur === k ? 'on' : '') + '" data-act="tab" data-tab="' + k + '">' + label + '</button>').join('') + '</div>';
  };
  UI.sec = function (title, extra) { return '<div class="sec-h">' + title + (extra ? ' <small>' + extra + '</small>' : '') + '</div>'; };
  UI.tag = function (text, cls) { return '<span class="tag ' + (cls || '') + '">' + esc(text) + '</span>'; };
  UI.bar = function (v, max, cls) { return U.bar(v, max, cls); };
  UI.seal = function (text, cls) { return '<span class="seal-mini ' + (cls || '') + '">' + esc(text) + '</span>'; };

  // ---------------- 开局界面 ----------------
  UI.startMode = 'origin'; // 'origin' 布衣出身 | 'role' 角色开局
  UI.selRole = 'emperor';
  UI.renderStart = function () {
    const inner = $('#start-inner'); if (!inner) return;
    const origins = Object.values(D.ORIGINS);
    const roles = D.ROLE_STARTS || [];
    const mode = UI.startMode === 'role' && roles.length ? 'role' : 'origin';
    const hasSave = DT.Save && DT.Save.hasAny && DT.Save.hasAny();
    const atName = { wu: '武力', zhi: '智略', zheng: '治政', mei: '魅力', ti: '体魄', tong: '统率' };
    const skName = { wen: '文才', wu: '武艺', tong: '统兵', zheng: '理政', shang: '商事', wai: '外交' };
    const selRole = roles.find(r => r.id === UI.selRole) || roles[0] || null;
    const modeBtns = '<div class="st-mode">' +
      '<button class="st-mode-b ' + (mode === 'origin' ? 'on' : '') + '" data-act="pickMode" data-mode="origin">布衣出身 · 自草莽而起</button>' +
      '<button class="st-mode-b ' + (mode === 'role' ? 'on' : '') + '" data-act="pickMode" data-mode="role">角色开局 · 帝王将相</button>' +
      '</div>';

    let left = '', right = '', placeholder = '输入你的姓名（1–4 字）', startLabel = '入 世';
    if (mode === 'origin') {
      const cards = origins.map(o => {
        const site = D.SITES[o.site];
        return '<button class="st-opt ' + (UI.selOrigin === o.id ? 'on' : '') + '" data-act="pickOrigin" data-id="' + o.id + '">' +
          '<i>' + o.tag + '</i><b>' + esc(o.name) + '</b>' +
          '<span>' + esc(o.desc) + '</span>' +
          '<span class="st-opt-meta">起于 ' + esc(site ? site.name : '') + ' · 银 ' + o.money + ' 两 · 兵 ' + (U.sum(o.troops) || 0) + ' 人</span></button>';
      }).join('');
      const o = D.ORIGINS[UI.selOrigin] || origins[0];
      const site = D.SITES[o.site];
      const attrRows = Object.keys(atName).map(k => '<div class="st-stat"><span>' + atName[k] + '</span><b>' + o.attrs[k] + '</b></div>').join('');
      const skillRows = Object.keys(skName).map(k => '<div class="st-stat"><span>' + skName[k] + '</span><b>' + o.skills[k] + '</b></div>').join('');
      left = '<div class="st-box"><h3><i>一</i>择出身 &amp; 立名</h3>' + modeBtns +
        '<div class="st-grid">' + cards + '</div>' +
        '<div class="st-row" style="margin-top:12px"><label>姓 名</label>' +
          '<input id="st-name" class="st-input" maxlength="4" autocomplete="off" placeholder="' + placeholder + '" value=""></div>' +
        '<div class="st-row"><label>姓</label><input id="st-surname" class="st-input" maxlength="1" autocomplete="off" placeholder="单姓，如 李" value=""></div>' +
        '<div class="tiny" style="color:#a99672;line-height:1.7">可只填姓名（如「李承志」）。不填姓氏则沿用姓名首字为姓。想直接当皇帝、藩王或名将？切到上方「角色开局」。</div></div>';
      right = '<div class="st-box"><h3><i>二</i>初始之资</h3>' +
        '<div class="small" style="color:#f1dfb8;font-family:var(--kai);font-size:15px;margin-bottom:4px">' + esc(o.name) + ' · 起于 ' + esc(site ? site.name : '') + '</div>' +
        '<div class="grid g2"><div>' + attrRows + '</div><div>' + skillRows + '</div></div>' +
        '<button class="st-go" data-act="startGame">' + startLabel + '</button>' +
        (hasSave ? '<button class="btn wide ghost" style="margin-top:8px;background:rgba(250,238,212,.12);color:#f1dfb8;border-color:rgba(200,165,100,.45)" data-act="openLoadFromStart">读取存档</button>' : '') +
        '<button class="btn wide ghost" style="margin-top:8px;background:rgba(250,238,212,.12);color:#f1dfb8;border-color:rgba(200,165,100,.45)" data-act="importPrompt">导入存档</button>' +
        '<div class="st-foot">支持键鼠与触屏 · 可离线游玩 · 存档保存在本机浏览器</div></div>';
    } else {
      const groups = D.ROLE_GROUPS || [];
      const cards = groups.map(g => {
        const list = roles.filter(r => r.group === g);
        if (!list.length) return '';
        return '<div class="st-group-h">' + esc(g) + ' <span>' + list.length + ' 位</span></div><div class="st-grid">' + list.map(r => {
          const site = D.SITES[r.site];
          return '<button class="st-opt role ' + (selRole && selRole.id === r.id ? 'on' : '') + '" data-act="pickRole" data-id="' + r.id + '">' +
            '<i>' + r.tag + '</i><b>' + esc(r.name) + ' <span class="who">' + esc(r.who) + '</span></b>' +
            '<span>' + esc(r.desc) + '</span>' +
            '<span class="st-opt-meta">起于 ' + esc(site ? site.name : '') + ' · 银 ' + r.money + ' 两 · 兵 ' + (U.sum(r.troops) || 0) + ' 人</span></button>';
        }).join('') + '</div>';
      }).join('');
      const r = selRole;
      placeholder = r ? '留空沿用本名 · ' + r.who : '输入你的姓名（1–4 字）';
      const troopText = r ? Object.keys(r.troops || {}).filter(k => r.troops[k] > 0).map(k => (D.TROOPS[k] ? D.TROOPS[k].name : k) + '×' + r.troops[k]).join('、') : '';
      const rs = r ? D.SITES[r.site] : null;
      left = '<div class="st-box"><h3><i>一</i>择角色 &amp; 立名</h3>' + modeBtns +
        '<div class="st-roles">' + cards + '</div>' +
        '<div class="st-row" style="margin-top:12px"><label>姓 名</label>' +
          '<input id="st-name" class="st-input" maxlength="4" autocomplete="off" placeholder="' + esc(placeholder) + '" value=""></div>' +
        '<div class="st-row"><label>姓</label><input id="st-surname" class="st-input" maxlength="1" autocomplete="off" placeholder="可留空" value=""></div>' +
        '<div class="tiny" style="color:#a99672;line-height:1.7">角色开局将直接以该人物身份入世：其家族、官爵、部曲与恩怨一并由你继承。姓名可留空沿用本名，也可改名。</div></div>';
      right = '<div class="st-box"><h3><i>二</i>角色之资</h3>' + (r ?
        '<div class="small" style="color:#f1dfb8;font-family:var(--kai);font-size:17px;margin-bottom:2px">' + esc(r.name) + ' · ' + esc(r.who) + '</div>' +
        '<div class="tiny muted" style="margin-bottom:6px;color:#a99672">' + esc(r.group) + ' · 起于 ' + esc(rs ? rs.name : '') + '</div>' +
        '<div class="st-stat"><span>起始银两</span><b>' + r.money + ' 两</b></div>' +
        '<div class="st-stat"><span>起始粮草</span><b>' + r.food + ' 石</b></div>' +
        '<div class="st-stat"><span>部曲上限加成</span><b>+' + r.cap + '</b></div>' +
        '<div class="st-stat"><span>初始部曲</span><b>' + (U.sum(r.troops) || 0) + ' 人</b></div>' +
        '<div class="tiny" style="margin-top:6px;color:#cdb98f;line-height:1.7">' + esc(troopText) + '</div>' +
        '<div class="tiny" style="margin-top:6px;color:#a99672;line-height:1.7">属性、才能与家族成员依该人物而定；官职、爵位、封地与关系网即时生效。</div>'
        : '') +
        '<button class="st-go" data-act="startGame">' + startLabel + '</button>' +
        (hasSave ? '<button class="btn wide ghost" style="margin-top:8px;background:rgba(250,238,212,.12);color:#f1dfb8;border-color:rgba(200,165,100,.45)" data-act="openLoadFromStart">读取存档</button>' : '') +
        '<div class="st-foot">支持键鼠与触屏 · 可离线游玩 · 存档保存在本机浏览器</div></div>';
    }

    inner.innerHTML =
      '<div class="st-hero">' +
        '<div class="st-kicker">大晏 · 承平三年 · 天下将乱</div>' +
        '<h1 class="st-title">帝业<em>·</em>天下</h1>' +
        '<div class="st-seal">历史战争沙盒</div>' +
      '</div>' +
      '<p class="st-lead">大晏立国百年，承平日久，<b>藩镇拥兵自重</b>，朝堂党争不息，北狄叩边、群盗蜂起。<br>你自一介布衣起于草莽，或<b>科举入仕</b>、或<b>沙场积功</b>、或<b>结交世家</b>，终要在这乱世之中，立下自己的<b>帝业</b>；亦可<b>角色开局</b>，以帝王将相之身入局。</p>' +
      '<div class="st-body">' + left + right + '</div>' +
      '<div class="st-foot" style="margin-top:18px">《帝业：天下》 · 机制蓝本致敬开源项目 WebBand（AGPL-3.0） · 本作全部代码与美术为原创重写</div>';
  };

  // ---------------- 事件绑定 ----------------
  UI.init = function () {
    // 全局 [data-act] 委托
    if (!UI._actBound) {
      UI._actBound = true;
      document.addEventListener('click', e => {
        const t = e.target.closest('[data-act]'); if (!t) return;
        const fn = DT.Act && DT.Act[t.dataset.act];
        if (fn) { e.preventDefault(); try { fn(t.dataset, t, e); } catch (err) { console.error(err); UI.toast('操作失败：' + err.message, 'bad'); } }
      });
      const modal = $('#modal');
      if (modal) modal.addEventListener('pointerdown', e => { if (e.target === modal && UI._modalOpts && UI._modalOpts.dismiss !== false) UI.closeModal(); });
    }
    const close = $('#panel-close'); if (close) close.onclick = () => UI.closePanel();
    $$('#dock button').forEach(b => { b.onclick = () => { if (UI.panel === b.dataset.panel) UI.closePanel(); else UI.openPanel(b.dataset.panel); }; });
    const sys = $('#btn-sys'); if (sys) sys.onclick = () => { if (UI.panel === 'system') UI.closePanel(); else UI.openPanel('system'); };
    const bindSpeed = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
    bindSpeed('#sp-pause', () => DT.main.togglePause());
    bindSpeed('#sp-1', () => DT.main.setSpeed(1));
    bindSpeed('#sp-2', () => DT.main.setSpeed(2));
    bindSpeed('#sp-3', () => DT.main.setSpeed(3));
    // 点击提示条：处理被俘
    const hint = $('#hint'); if (hint) { hint.style.pointerEvents = 'auto'; hint.style.cursor = 'pointer'; hint.onclick = () => { if (DT.Act && DT.Act.captivePrompt) DT.Act.captivePrompt(); }; }
    // 键盘
    window.addEventListener('keydown', e => {
      if (!DT.S || $('#start') && !$('#start').classList.contains('hidden')) {
        if (e.key === 'Enter' && $('#start') && !$('#start').classList.contains('hidden')) { const b = $('[data-act="startGame"]'); if (b && !e.target.matches('input')) b.click(); }
        return;
      }
      if (DT.Battle && DT.Battle.active) return;
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === 'Escape') { if (UI.modalOpen()) UI.closeModal(); else if (UI.panel) UI.closePanel(); }
      else if (e.code === 'Space') { e.preventDefault(); DT.main.togglePause(); }
      else if (e.key === '1') DT.main.setSpeed(1);
      else if (e.key === '2') DT.main.setSpeed(2);
      else if (e.key === '3') DT.main.setSpeed(3);
      else if (e.key.toLowerCase() === 'c') { if (UI.panel === 'char') UI.closePanel(); else UI.openPanel('char'); }
      else if (e.key.toLowerCase() === 'm') { if (UI.panel === 'army') UI.closePanel(); else UI.openPanel('army'); }
      else if (e.key.toLowerCase() === 'f') { if (UI.panel === 'family') UI.closePanel(); else UI.openPanel('family'); }
    });
    // 窗口尺寸
    window.addEventListener('resize', () => {
      if (DT.Map && DT.Map.resize) { DT.Map.resize(); if (DT.S && DT.S.ui && DT.S.ui.cam) DT.Map.clampCam && DT.Map.clampCam(); }
      if (DT.Battle && DT.Battle.resize) DT.Battle.resize();
    });
  };

  // ---------------- 每帧轻量刷新 ----------------
  UI.tick = function () {
    if (!DT.S) return;
    UI.updateTop(false);
    const p = DT.sim.P();
    if (p && p.captive && !UI._captiveShown && !DT.Battle.active) { UI._captiveShown = true; if (DT.Act && DT.Act.captivePrompt) DT.Act.captivePrompt(); }
    if (p && !p.captive) UI._captiveShown = false;
  };

  UI.hideLoading = function () {
    const ld = $('#loading'); if (!ld) return;
    ld.style.transition = 'opacity .45s'; ld.style.opacity = '0';
    setTimeout(() => ld.classList.add('hidden'), 480);
  };
  UI.showLoading = function (text) {
    const ld = $('#loading'); if (!ld) return;
    ld.classList.remove('hidden'); ld.style.opacity = '1';
    const t = $('#ld-text'); if (t && text) t.textContent = text;
  };
})(typeof window !== 'undefined' ? window : globalThis);
