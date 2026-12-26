/* ============ 帝业：天下 · 核心工具 ============ */
(function (g) {
  const DT = (g.DT = g.DT || {});

  // ---- 确定性随机（mulberry32）----
  DT.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    const f = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (a2, b2) => Math.floor(f() * (b2 - a2 + 1)) + a2;
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.chance = p => f() < p;
    f.pickw = obj => { let s = 0, k; for (k in obj) s += obj[k]; let r = f() * s; for (k in obj) { r -= obj[k]; if (r <= 0) return k; } return k; };
    f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return f;
  };

  DT.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    money: n => (n < 0 ? '−' : '') + '¥' + Math.abs(Math.round(n)).toLocaleString('zh-CN'),
    num: n => Math.round(n).toLocaleString('zh-CN'),
    pct: n => Math.round(n * 100) + '%',
    $: (s, r) => (r || document).querySelector(s),
    $$: (s, r) => Array.from((r || document).querySelectorAll(s)),
    sum: o => { let s = 0; for (const k in o) s += o[k] || 0; return s; },
    // 0-100 进度条
    bar: (v, max, cls) => `<div class="bar ${cls || ''}"><b style="width:${Math.max(0, Math.min(100, (v / (max || 1)) * 100)).toFixed(1)}%"></b></div>`,
    uid: (() => { let n = 0; return p => (p || 'x') + (++n); })(),
  };

  // ---- 中文数字与日期 ----
  const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  DT.cnNum = function (n) {
    n = Math.max(0, Math.floor(n));
    if (n < 10) return CN[n];
    if (n < 20) return '十' + (n % 10 ? CN[n % 10] : '');
    if (n < 100) return CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
    if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return CN[h] + '百' + (r === 0 ? '' : (r < 10 ? '零' + CN[r] : (r < 20 ? '一' + DT.cnNum(r) : DT.cnNum(r)))); }
    return String(n);
  };
  DT.YEAR0 = 2 * 360 + 60;            // 开局：承平三年 二月初一
  DT.dateParts = function (dayAbs) {
    dayAbs = Math.max(0, Math.floor(dayAbs));
    return { year: Math.floor(dayAbs / 360) + 1, month: Math.floor((dayAbs % 360) / 30) + 1, d: (dayAbs % 30) + 1 };
  };
  DT.fmtDate = function (dayAbs) {
    const p = DT.dateParts(dayAbs);
    return '承平' + DT.cnNum(p.year) + '年 ' + DT.cnNum(p.month) + '月' + DT.cnNum(p.d) + '日';
  };
  DT.fmtShort = function (dayAbs) { const p = DT.dateParts(dayAbs); return DT.cnNum(p.month) + '月' + DT.cnNum(p.d) + '日'; };
  DT.season = function (dayAbs) { const m = ((dayAbs % 360) / 30); return m < 2 || m >= 11 ? '冬' : m < 5 ? '春' : m < 8 ? '夏' : '秋'; };

  // ---- 姓名库 ----
  const SUR = '李王张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦方白邹孟熊秦邱江尹薛段雷侯龙史陶黎贺顾毛郝龚邵万钱严戴孔向汤温庄樊葛伍申尤毕聂焦柳'.split('');
  const MG = ['承远','昭明','子陵','长卿','怀瑾','知节','守拙','伯昭','仲卿','叔夜','季常','元亮','子安','仲宣','公瑾','伯符','孟起','汉升','云长','翼德','子龙','孔明','孝直','士元','元直','文若','奉孝','仲谋','公达','伯约','文远','仲达','景行','明轩','思远','致远','安之','若愚','守仁','知行','敬之','慎言','崇文','允武','克己','复礼','卫道','宗岳','定边','平虏','靖海','安东','承志','继先','耀祖','光世','兴邦','济民','国柱','天佑','世昌','延年','永年','景略','子猷','逸之','清和','慕白','星河','砚舟','听澜','云起','长风','惊鸿','逐鹿'];
  const FG = ['婉','清','璃','素','纨','漪','昭华','明玥','青鸾','紫烟','采薇','若兰','素雪','灵犀','芷若','清晏','知微','若弦','云舒','疏影','晚晴','听雪','书瑶','静姝','令仪','玉衡','清漪','漪澜','婉仪','婉容','淑宁','慧娘','玉娘','秀娘','素娘','锦书','瑶光','含章','令姜','道韫','谢娘','无双','红拂','绿珠','小蛮','樊素','朝云','暮雪','秋水','春华','夏荷','冬梅','疏桐','碧落','青黛','月白','霜华','云岫','星阑'];

  function asRng(rng) { return (rng && rng.pick) ? rng : DT.rng(((Math.random() * 0x7fffffff) | 0) || 1); }
  DT.genName = function (rng, gender) {
    rng = asRng(rng);
    const s = rng.pick(SUR);
    let given;
    if (gender === 'female') given = rng.chance(0.45) ? rng.pick(FG) : rng.pick(FG).slice(0, 1) + rng.pick(FG).slice(0, 1);
    else given = rng.chance(0.6) ? rng.pick(MG) : rng.pick(MG).slice(0, 1) + rng.pick(MG).slice(0, 1);
    return s + given;
  };
  DT.genCourtesy = function (rng) { rng = asRng(rng); return rng.pick(['子安','伯昭','仲卿','叔夜','季常','元亮','公瑾','文远','景行','守拙','知节','怀瑾','明远','子猷','清和','允之','敬之','景略','承先','允文','孟章','伯言']); };
  DT.makeFamilyName = function (rng) { rng = asRng(rng); return rng.pick(['清河','陇西','颍川','太原','琅琊','陈郡','弘农','吴郡','会稽','京兆','扶风','河东','范阳','赵郡','荥阳','颍阴','安定','武威','敦煌','丹阳','庐江','渤海','博陵']) + rng.pick(SUR); };

  // ---- 通知 ----
  DT.tip = function (text, kind) {
    if (g.DT && DT.UI && DT.UI.toast) DT.UI.toast(text, kind);
    if (DT.S) {
      DT.S.inbox.push({ day: DT.S.dayAbs, text, kind: kind || 'info' });
      if (DT.S.inbox.length > 120) DT.S.inbox.splice(0, DT.S.inbox.length - 120);
      DT.miniLog && DT.miniLog(text, kind);
    }
  };
  DT.chronicle = function (text, kind) {
    if (!DT.S) return;
    DT.S.chronicle.push({ day: DT.S.dayAbs, text, kind: kind || 'world' });
    if (DT.S.chronicle.length > 600) DT.S.chronicle.splice(0, DT.S.chronicle.length - 600);
  };
})(typeof window !== 'undefined' ? window : globalThis);
