/* ============================================================
   AP Calculus BC 期末冲刺系统 · 前端（单页应用，无框架）
   页面：登录、今日（首页的冲刺路线）、测试卷、章节复习、公式卡、知识地图、错题复习、模拟期末、大题、错题本、家长视图；
        诊断（#/diag）和自由练习（#/practice）保留，但首页不推。
   所有学习记录以事件形式写入服务器（/api/events），能力估计由 engine.js 从事件重放得到。
   ============================================================ */
(() => {
  'use strict';
  const FINAL_DATE = Engine.FINAL_DATE;   // 2026-12-18 周五 10:45–12:45
  const MOCK_N = Object.values(Engine.MOCK_MIX).reduce((a, b) => a + b, 0), MOCK_MIN = Engine.MOCK_MIN;
  // 老师发的练习和公式 PDF：只能用服务器 /res/ 白名单里的文件（server/app.py 的 RES_FILES），在新标签页打开
  const RES_DIR = 'AP微积分BC-GoogleClassroom/materials/';
  const resUrl = (file, page) => 'res/' + (RES_DIR + file).split('/').map(encodeURIComponent).join('/') + (page ? '#page=' + page : '');
  const PACKET = 'Final exam review ( November 2018 BC calc) (2).pdf';
  const F_DER = 'Basic_Differentiation_Formulas.pdf', F_INT = 'Integration formulas.pdf';
  // 章节复习：每章的范围说明 d、对应的公式卡 sheets（content/sheets/index.json 里有哪份就显示哪份）、老师的练习 pdfs [文件, 中文说明, 英文说明]
  const CHAPTERS = {
    C2: { sheets: ['thm'],
      d: ['求极限、单侧极限和无穷远处的极限，连续性与介值定理，导数的定义和可导性。', 'Evaluating limits, one-sided limits and limits at infinity; continuity and the Intermediate Value Theorem; the definition of the derivative and differentiability.'],
      pdfs: [[PACKET, '期末复习包：2018 年旧卷 44 题，极限、连续和导数定义的题在前面；后 12 页是解答', 'Final review packet: 44 items from a 2018 exam, with limits, continuity and the definition of the derivative near the front; the last 12 pages are solutions']] },
    C3: { sheets: ['der'],
      d: ['乘、商、链式法则，三角、指数、对数函数求导，隐函数和反函数求导，相关变化率。', 'Product, quotient and chain rules; trig, exponential and log derivatives; implicit and inverse-function derivatives; related rates.'],
      pdfs: [['Review_Practice_Derivatives_BC.pdf', '求导复习题', 'Derivatives review problems'],
        ['Review_Solutions_Derivatives_BC.pdf', '求导复习题的解答', 'Solutions to the derivatives review'],
        [F_DER, '老师发的求导公式表', 'The teacher’s differentiation formula sheet']] },
    C4: { sheets: ['thm'],
      d: ['极值和闭区间上的最值，中值定理，增减与凹凸，洛必达法则，最优化。', 'Extrema and absolute extrema on a closed interval, the Mean Value Theorem, increasing/decreasing and concavity, L’Hospital’s Rule, optimization.'],
      pdfs: [['Review_Problems_BC.pdf', '第 4 章小练习：洛必达、最优化、反函数的导数（题旁有答案）', 'Chapter 4 quick practice: L’Hospital, optimization, the derivative of an inverse (answers beside the problems)'],
        ['LH_Practice_Quesions.pdf', '洛必达法则练习', 'L’Hospital’s Rule practice'],
        ['Graphing_Calculator_Practice_BC.pdf', '图形计算器练习：给出 f′ 的式子，判断增减、极值和拐点', 'Graphing-calculator practice: from a formula for f′, find where f increases, its extrema and its inflection points']] },
    C5: { sheets: ['int'],
      d: ['原函数，黎曼和，定积分的性质，微积分基本定理，u 换元。', 'Antiderivatives, Riemann sums, properties of definite integrals, the Fundamental Theorem of Calculus, u-substitution.'],
      pdfs: [['BC_Chapter5_Review_Assignment.pdf', '第 5 章复习题：看图求积分、变限积分函数、FTC', 'Chapter 5 review: integrals from graphs, functions defined by integrals, the FTC'],
        ['Review_Assignment_Solutions_BC_FTC.pdf', '第 5 章复习题的解答', 'Solutions to the Chapter 5 review'],
        ['Review_Assignment_FTC_APFRQs.pdf', 'FTC 大题：进出速率和净变化量（可以用计算器）', 'FTC free-response: rates in and out, net change (calculator allowed)'],
        ['Solutions_Review_FTC_BC.pdf', 'FTC 大题的解答', 'Solutions to the FTC free-response set'],
        [F_INT, '老师发的积分公式表', 'The teacher’s integration formula sheet']] },
    C6: { sheets: ['app'],
      d: ['曲线间的面积，圆盘法和垫圈法求体积，已知截面的体积，函数的平均值。', 'Area between curves, volumes by disks and washers, volumes with known cross-sections, the average value of a function.'],
      pdfs: [['Review_Volume_BC.pdf', '第 6 章复习题：面积、旋转体和截面体积、平均值（题旁有答案）', 'Chapter 6 review: area, volumes of revolution and of known cross-sections, average value (answers beside the problems)'],
        ['Solutions_Chapter6_Review_BC.pdf', '第 6 章复习题的解答', 'Solutions to the Chapter 6 review'],
        ['Vol_Arc_Length_Practice_FRQ.pdf', '大题：面积、绕 y = −2 旋转的体积、周长（后面附解答）', 'FRQ: area, volume about y = −2, perimeter (solutions at the end)']] },
    C7: { sheets: ['int', 'app'],
      d: ['分部积分，三角积分，部分分式，梯形和，反常积分，弧长（8.1）。', 'Integration by parts, trigonometric integrals, partial fractions, trapezoidal sums, improper integrals, arc length (8.1).'],
      pdfs: [['Practice_Techniques_Integration_BC.pdf', '积分技巧综合练习 15 题：分部、部分分式、反常积分、弧长', 'Techniques of integration, 15 problems: parts, partial fractions, improper integrals, arc length'],
        ['Assignment#34_Solutions(CalculusBC).pdf', '上面 15 题的手写解答', 'Handwritten solutions to those 15 problems'],
        ['Parts_MCQ_Practice.pdf', '分部积分选择题（后面附解答）', 'Integration by parts, multiple choice (solutions at the end)'],
        ['Practice_Partial_fractions_2026-2027.pdf', '部分分式练习（12 月 9 日发的）', 'Partial fractions practice (posted Dec 9)'],
        ['Practice_Partial_Fractions_BC.pdf', '部分分式练习（随 7.4 笔记发的）', 'Partial fractions practice (posted with the 7.4 notes)'],
        ['Trapezoidal_FRQ_Arc_Length_Practice.pdf', '大题：列车速度表（梯形和）和一道弧长题（后面附解答）', 'FRQ: a train’s velocity table (trapezoidal sum) and an arc-length problem (solutions at the end)'],
        ['Practice_Volume_unbounded_BC.pdf', '大题：无界区域的面积和体积（反常积分），前面还有一道 ∫x sin²x dx', 'FRQ: area and volume of an unbounded region (improper integrals), after a warm-up ∫x sin²x dx'],
        [F_INT, '老师发的积分公式表', 'The teacher’s integration formula sheet']] },
  };
  // 大题：老师发过的 FRQ 练习。links = [文件, 页码（0 = 从头）, 中文, 英文]；t = 相关知识点
  const FRQ_SETS = [
    { id: 'packet', zh: '期末复习包里的 2 道大题', en: 'The 2 FRQs in the final review packet', t: ['int-ftc', 'int-props', 'int-riemann'],
      d: ['第 1 题给出 \\(f\'\\) 的图像（半圆和几段直线），求 \\(f(-6)\\)、\\(f(5)\\) 和 \\(f\\) 的增区间；第 2 题是慢跑的速度表：估计 \\(v\'(16)\\)，带单位解释 \\(\\int_0^{40}|v(t)|\\,\\dd t\\) 的含义，再用右黎曼和估算。',
        'FRQ 1 gives the graph of \\(f\'\\) (a semicircle and line segments): find \\(f(-6)\\), \\(f(5)\\) and where \\(f\\) is increasing. FRQ 2 is a jogger’s velocity table: estimate \\(v\'(16)\\), explain with units what \\(\\int_0^{40}|v(t)|\\,\\dd t\\) means, then approximate it with a right Riemann sum.'],
      links: [[PACKET, 10, '题目（第 10 页）', 'Problems (p. 10)'], [PACKET, 21, '解答（第 21 页）', 'Solutions (p. 21)']] },
    { id: 'trap-arc', zh: '梯形和与弧长', en: 'Trapezoidal sum and arc length', t: ['tech-trap', 'tech-arc', 'der-rates'],
      d: ['第 1 题是列车 A 的速度表：平均加速度，用介值定理说明速度能取到 −100，用梯形和估算位置，最后一问是相关变化率。第 2 题不用计算器求一条曲线的弧长。',
        'Problem 1 is train A’s velocity table: average acceleration, an Intermediate Value Theorem argument that the velocity reaches −100, a trapezoidal sum for the position, and a related-rates part. Problem 2 is an arc length without a calculator.'],
      links: [['Trapezoidal_FRQ_Arc_Length_Practice.pdf', 0, '题目（解答在后面几页）', 'Problems (solutions on the later pages)']] },
    { id: 'unbounded', zh: '无界区域的面积和体积', en: 'Area and volume of an unbounded region', t: ['tech-improper', 'vol-cross', 'vol-rev'],
      d: ['\\(y=\\tfrac1x\\) 和 \\(y=\\tfrac1{x^2}\\) 下面的两个区域：求面积，求已知截面的体积，求无界区域绕 x 轴旋转的体积（反常积分，要写明收敛）。前面还有一道 \\(\\int x\\sin^2x\\,\\dd x\\)。',
        'Two regions under \\(y=\\tfrac1x\\) and \\(y=\\tfrac1{x^2}\\): an area, a volume with known cross-sections, and the volume when an unbounded region is revolved about the x-axis (an improper integral; say that it converges). It opens with \\(\\int x\\sin^2x\\,\\dd x\\).'],
      links: [['Practice_Volume_unbounded_BC.pdf', 0, '题目（解答在后面几页）', 'Problems (solutions on the later pages)']] },
    { id: 'vol-arc', zh: '面积、体积和周长', en: 'Area, volume and perimeter', t: ['vol-area', 'vol-rev', 'tech-arc'],
      d: ['区域 R 由 \\(y=xe^{x^2}\\)、\\(y=-2x\\) 和 \\(x=1\\) 围成：求面积；列出绕 \\(y=-2\\) 旋转的体积的积分式；列出周长的式子（其中一段要用弧长公式）。',
        'Region R is bounded by \\(y=xe^{x^2}\\), \\(y=-2x\\) and \\(x=1\\): find its area; set up the volume when R is revolved about \\(y=-2\\); set up its perimeter (one side needs the arc-length formula).'],
      links: [['Vol_Arc_Length_Practice_FRQ.pdf', 0, '题目（解答在后面几页）', 'Problems (solutions on the later pages)']] },
    { id: 'ftc', zh: 'FTC 大题：进出速率', en: 'FTC free-response: rates in and out', t: ['int-ftc', 'app-extrema'],
      d: ['“顾客进店和离店的速率”这一类题：某一时刻店里有多少人，什么时候人最多（要比较端点和临界点并说明理由）。可以用计算器。',
        'Problems such as “customers enter and leave a store at given rates”: how many are inside at a given time, and when the number is greatest (compare the endpoints and the critical points, and justify). Calculator allowed.'],
      links: [['Review_Assignment_FTC_APFRQs.pdf', 0, '题目', 'Problems'], ['Solutions_Review_FTC_BC.pdf', 0, '解答', 'Solutions']] },
  ];
  const FRQ_TIPS = [
    ['先写出积分式（setup），再去算；只写一个数拿不到过程分。', 'Write the setup integral first, then compute; a bare number earns no credit for the work.'],
    ['下结论要给理由：写出 f′ 或 f″ 的符号怎么变（可以配符号表），或写出定理的名字并核对条件（IVT、MVT、EVT）。', 'Justify every conclusion: say how the sign of f′ or f″ changes (a sign chart helps), or name the theorem and check its conditions (IVT, MVT, EVT).'],
    ['有实际情境的题，答案要带单位。', 'In a context problem, give the units.'],
    ['反常积分先写成极限，最后写明 converges（收敛）还是 diverges（发散）。', 'Write an improper integral as a limit, and end by saying “converges” or “diverges”.'],
  ];
  // 粗心陷阱的类型（题目的 care 字段）：[中文名, 英文名, 中文说明, 英文说明]
  const CARE = {
    limits: ['上下限', 'Limits of integration', '上下限写反了，或换元后没把上下限换成 u 的值。', 'The limits were written in the wrong order, or not changed to u-values after a substitution.'],
    sign: ['符号', 'Signs', '负号丢了，或减法的顺序反了。', 'A minus sign was dropped, or a subtraction was done in the wrong order.'],
    which: ['问法是“哪个为假 / 不是”', 'Asked “which is FALSE / NOT”', '题目问的是哪个为假、哪个不是、哪些成立；先把 FALSE、NOT、EXCEPT 圈出来。', 'The question asks which is false, which is not, or which ones hold; circle FALSE, NOT, EXCEPT first.'],
    ask: ['问的量', 'What is asked', '顺手算出来的不是题目要的量，比如要的是 k，或是 f(5) 而不是 f′(5)。', 'What you computed is not what the question wants, e.g. it asks for k, or for f(5) rather than f′(5).'],
    const: ['常数和系数', 'Constants and coefficients', '漏了常数项、系数或区间长度。', 'A constant term, a coefficient or the interval length was left out.'],
    copy: ['抄题看题', 'Copying and reading', '题目里的数字或式子和另一个常见的式子很像，抄错或看错了。', 'A number or expression looks like another common one and was misread or miscopied.'],
    units: ['单位和语境', 'Units and context', '单位写错了，或没有按题目的情境解释结果。', 'The units are wrong, or the result was not interpreted in the context of the problem.'],
    cond: ['定理条件', 'Theorem conditions', '定理的条件没有核对（连续、可导），或区间端点的开闭弄错了。', 'A theorem’s conditions (continuous, differentiable) were not checked, or open and closed endpoints were mixed up.'],
  };
  const CARE_CHECK = [['圈出问的是什么', 'Circle what the question asks for'], ['上下限和负号抄对了吗', 'Are the limits and minus signs copied correctly?'],
    ['“FALSE、NOT、EXCEPT”圈出来', 'Circle “FALSE”, “NOT”, “EXCEPT”'], ['结果的正负和大小合理吗', 'Do the sign and size of the result make sense?']];
  const LV = { weak: ['薄弱', 'Weak'], shaky: ['不稳', 'Shaky'], ok: ['基本会', 'OK'], strong: ['掌握', 'Strong'], unknown: ['未测', 'Not tested'] };

  // ---------------------------------------------------------------- 小工具
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (zh, en) => `<span class="zh">${zh}</span><span class="en">${en}</span>`;
  const lang = () => (document.documentElement.dataset.lang === 'en' ? 'en' : 'zh');
  const tr = (zh, en) => (lang() === 'en' ? en : zh);
  const nowS = () => Date.now() / 1000;
  const pct = (x) => Math.round(x * 100) + '%';
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const fixSrc = (html) => (html || '').replace(/(<img\b[^>]*?\ssrc=")(?!\/|https?:|data:)/g, '$1content/');
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const fmtMin = (sec) => (sec < 60 ? Math.round(sec) + 's' : Math.round(sec / 60) + ' min');
  const fmtDate = (ts) => { const d = new Date(ts * 1000); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // MathJax 是异步加载的：等脚本真正就绪（最多 20 秒）再排版
  let mjWait = null;
  const mjReady = () => mjWait || (mjWait = new Promise((res) => {
    const t0 = Date.now();
    (function w() {
      if (window.MathJax && MathJax.typesetPromise && MathJax.startup && MathJax.startup.promise) return MathJax.startup.promise.then(res, res);
      if (Date.now() - t0 > 20000) return res();
      setTimeout(w, 60);
    })();
  }));
  async function typeset(node) {
    await mjReady();
    if (!window.MathJax || !MathJax.typesetPromise || !node.isConnected) return;
    try { await MathJax.typesetPromise([node]); } catch (e) { console.warn('MathJax', e); }
  }
  async function api(path, body) {
    const opt = body === undefined ? { credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const r = await fetch(path, opt);
    let j = null; try { j = await r.json(); } catch (e) { /* */ }
    if (!r.ok) { const e = new Error((j && j.error) || r.statusText); e.status = r.status; throw e; }
    return j;
  }

  // ---------------------------------------------------------------- 状态
  const A = { me: null, student: null, readOnly: false, topics: [], groups: [], T: {}, G: {}, eng: null, events: [], kv: {}, pending: [] };
  const tName = (id) => (A.T[id] ? tr(A.T[id].zh, A.T[id].en) : id);
  const tNameL = (id) => (A.T[id] ? L(esc(A.T[id].zh), esc(A.T[id].en)) : esc(id));
  // 题目来源：题库里的 srcLabel 是英文；中文界面下换成短的中文说法（老师复习包的题带题号，自编题只说“自编练习题”）
  const srcL = (it) => {
    const s = it.srcLabel || it.id || '';
    const m = /#\s*(\d+)/.exec(s);
    const zh = it.src === 'chowdhury' ? (/Review Packet/i.test(s) && m ? `老师期末复习包 第 ${m[1]} 题` : `老师原题 · ${s.replace(/^Chowdhury\s*·\s*/, '')}`) : it.src === 'original' ? '自编练习题' : s;
    return L(esc(zh), esc(s));
  };
  const gName = (id) => (A.G[id] ? L(esc(A.G[id].zh), esc(A.G[id].en)) : esc(id));
  const pendKey = () => 'ap.pending.' + (A.me ? A.me.username : '');
  const savePending = () => { try { localStorage.setItem(pendKey(), JSON.stringify(A.pending)); } catch (e) { /* */ } };

  // 没写到服务器的键值（进行中的卷子、模拟考等）也先存在本机，和作答记录一样稍后补传（2026-12-08 审查 F01）
  const kvPendKey = () => 'ap.kvpending.' + (A.me ? A.me.username : '');
  let kvPend = {};   // k -> { v, ts }
  const saveKvPend = () => { try { localStorage.setItem(kvPendKey(), JSON.stringify(kvPend)); } catch (e) { /* */ } };
  const pendCount = () => A.pending.length + Object.keys(kvPend).length;

  function logEvent(kind, data) {
    if (A.readOnly) return null;
    const ev = { kind, data, cts: nowS(), cid: rid() };
    A.events.push(ev); A.eng.apply(ev); A.pending.push(ev); savePending(); setSync(!syncErr); flush();
    return ev;
  }
  let flushing = false, flushTimer = 0, syncErr = false;
  const retryLater = () => { clearTimeout(flushTimer); flushTimer = setTimeout(() => { flushTimer = 0; flush(); }, 15000); };
  async function flush() {
    if (flushing || !pendCount()) return;
    flushing = true;
    let ok = false;
    try {
      if (A.pending.length) {
        const batch = A.pending.slice(0, 200);
        await api('api/events', { events: batch });
        A.pending.splice(0, batch.length); savePending();
      }
      for (const k of Object.keys(kvPend)) {
        const rec = kvPend[k];
        if (!rec) continue;   // 这条在等待期间已经由 kvSet 自己传完并删掉了（交卷时几条写入同时进行就会遇到）
        await api('api/kv', { k, v: rec.v });
        if (kvPend[k] === rec) { delete kvPend[k]; saveKvPend(); }
      }
      ok = true; setSync(true);
    } catch (e) {
      setSync(false, e);
      if (e.status === 401) { flushing = false; return showLogin(tr('登录已过期，请重新登录。未保存的记录会在登录后补传。', 'Session expired — please sign in again. Unsaved records will upload after you sign in.')); }
      retryLater();
    }
    flushing = false;
    if (ok && pendCount()) setTimeout(flush, 300);
  }
  // 同步状态分三种：服务器已保存 / 本机已保存、正在同步 / 未同步（记录留在本机，稍后自动重试）
  function setSync(ok) {
    syncErr = !ok;
    const s = $('#sync'); if (!s || A.readOnly) return;
    const n = pendCount();
    const st = !ok ? 'err' : n ? 'wait' : 'ok';
    s.className = 'sync' + (st === 'ok' ? '' : ' ' + st);
    s.dataset.state = st;
    s.innerHTML = st === 'ok' ? L('服务器已保存', 'Saved to server')
      : st === 'wait' ? L(`本机已保存 · 等待同步 ${n} 条`, `Saved on this device · syncing ${n}`)
        : L(`未同步 ${n} 条 · 已存在本机，稍后自动重试`, `${n} not synced · kept on this device, will retry`);
  }
  async function kvSet(k, v) {
    A.kv[k] = v;
    if (A.readOnly) return;
    const rec = { v, ts: nowS() };
    kvPend[k] = rec; saveKvPend();
    try {
      await api('api/kv', { k, v });
      if (kvPend[k] === rec) { delete kvPend[k]; saveKvPend(); }
      if (syncErr && pendCount()) flush(); else setSync(true);   // 之前有没传上去的记录：服务器通了，顺便补传
    } catch (e) { setSync(false, e); retryLater(); }
  }

  // ---------------------------------------------------------------- 启动
  async function boot() {
    let me;
    try { me = await api('api/me'); } catch (e) { return fatal(e); }
    if (!me.user) return showLogin();
    A.me = me.user; A.student = me.student; A.readOnly = me.user.role !== 'student';
    try { await loadData(); } catch (e) { return fatal(e); }
    shell();
    window.addEventListener('hashchange', route);
    // 点的链接就是当前地址（比如结果页上“下一张”和刚做完的是同一种卷）：地址不变，浏览器不会触发换页，这里手动重画
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (a && !a.target && a.getAttribute('href') === location.hash && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) { e.preventDefault(); route(); }
    });
    route();
  }
  function fatal(e) {
    $('#app').innerHTML = `<div class="login"><h1>${L('出错了', 'Something went wrong')}</h1><p class="err">${esc(e.message)}</p><button class="btn-sec" onclick="location.reload()">${L('重试', 'Retry')}</button></div>`;
  }
  async function loadData() {
    const [tp, bank, st] = await Promise.all([
      fetch('content/topics.json', { credentials: 'same-origin' }).then((r) => r.json()),
      api('api/bank'), api('api/state'),
    ]);
    A.topics = tp.topics; A.groups = tp.groups;
    A.T = Object.fromEntries(tp.topics.map((t) => [t.id, t])); A.G = Object.fromEntries(tp.groups.map((g) => [g.id, g]));
    A.eng = Engine.create({ topics: tp.topics, groups: tp.groups, items: Array.isArray(bank) ? bank : [] });   // 题库为空或缺文件时照常打开
    A.events = st.events; A.kv = st.kv || {};
    if (!A.readOnly) {
      try { A.pending = JSON.parse(localStorage.getItem(pendKey()) || '[]'); } catch (e) { A.pending = []; }
      const have = new Set(A.events.map((e) => e.cid).filter(Boolean));
      A.pending = A.pending.filter((e) => !have.has(e.cid));
      A.events = A.events.concat(A.pending);
      // 上次没传上去的键值：12 小时内的认为比服务器新，先用本机的并补传；更早的丢弃，以服务器为准
      try { kvPend = JSON.parse(localStorage.getItem(kvPendKey()) || '{}') || {}; } catch (e) { kvPend = {}; }
      for (const k of Object.keys(kvPend)) {
        const rec = kvPend[k];
        if (!rec || typeof rec !== 'object' || !(nowS() - rec.ts < 12 * 3600)) delete kvPend[k]; else A.kv[k] = rec.v;
      }
      saveKvPend();
    }
    A.eng.applyAll(A.events);
    if (pendCount()) flush();
  }

  // ---------------------------------------------------------------- 登录
  function showLogin(msg) {
    document.title = 'AP Calculus BC · ' + tr('登录', 'Sign in');
    $('#app').innerHTML = `
      <div class="login">
        <img src="web/favicon.svg" width="44" height="44" alt="">
        <h1>${L('AP Calculus BC 期末冲刺', 'AP Calculus BC Final Sprint')}</h1>
        <p class="muted">${L('先拿稳基础分，再练看题仔细，最后做模拟期末。', 'Basic points first, then careful reading, then the mock final.')}</p>
        <form id="lf">
          <label for="p">${L('访问码', 'Access code')}</label><input id="p" type="password" inputmode="numeric" autocomplete="current-password" required autofocus>
          <div class="err" id="le">${esc(msg || '')}</div>
          <button class="btn-pri btn-big" style="width:100%;margin-top:6px" type="submit">${L('进入', 'Enter')}</button>
        </form>
        <p class="row" style="margin-top:18px;justify-content:center">${langToggle()}</p>
      </div>`;
    bindToggles($('#app'));
    $('#lf').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#le').textContent = '';
      try {
        await api('api/login', { code: $('#p').value });
        if (!location.hash) location.hash = '#/';   // 登录后留在原来要去的页面
        location.reload();
      } catch (err) {
        $('#le').textContent = err.status === 429 ? tr('尝试次数太多，请 15 分钟后再试。', 'Too many attempts — try again in 15 minutes.')
          : tr('访问码不对。', 'Wrong access code.');
      }
    });
    $('#p').focus();
  }
  function langToggle() {
    return `<span class="seg" role="group" aria-label="language"><button type="button" data-setlang="zh" aria-pressed="${lang() === 'zh'}">中文</button><button type="button" data-setlang="en" aria-pressed="${lang() === 'en'}">EN</button></span>`;
  }
  function bindToggles(root) {
    $$('[data-setlang]', root).forEach((b) => b.addEventListener('click', () => {
      const l = b.dataset.setlang; const r = document.documentElement;
      r.dataset.lang = l; r.lang = l === 'en' ? 'en' : 'zh-CN';
      try { localStorage.setItem('ap.lang', l); } catch (e) { /* */ }
      $$('[data-setlang]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.setlang === l));
    }));
    $$('[data-theme-toggle]', root).forEach((b) => b.addEventListener('click', () => {
      const r = document.documentElement;
      const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      r.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('ap.theme', r.dataset.theme); } catch (e) { /* */ }
    }));
  }

  // ---------------------------------------------------------------- 外壳与路由
  function shell() {
    const parent = A.readOnly;
    const nav = parent
      ? [['', '概况', 'Overview'], ['browse', '浏览题目', 'Browse'], ['map', '知识地图', 'Skill map'], ['units', '章节复习', 'Chapters'], ['sheets', '公式卡', 'Formulas'], ['mistakes', '错题', 'Mistakes'], ['frq', '大题', 'FRQs']]
      : [['', '今日', 'Today'], ['browse', '浏览题目', 'Browse'], ['paper', '测试卷', 'Test papers'], ['units', '章节复习', 'Chapters'], ['sheets', '公式卡', 'Formulas'], ['map', '知识地图', 'Skill map'], ['review', '错题复习', 'Review'], ['mock', '模拟期末', 'Mock final'], ['frq', '大题', 'FRQs'], ['parent', '家长视图', 'Parent view']];
    $('#app').innerHTML = `
      <header class="topbar"><div class="in">
        <a class="brand" href="#/"><img src="web/favicon.svg" alt="">${L('微积分冲刺', 'Calc BC Sprint')}</a>
        <nav class="nav">${nav.map(([h, zh, en]) => `<a href="#/${h}" data-nav="${h}">${L(zh, en)}</a>`).join('')}</nav>
        <span class="sp"></span>
        <span class="tools">
          <span id="sync" class="sync">${parent ? L('家长只读', 'Parent · read-only') : ''}</span>
          ${langToggle()}
          <button type="button" class="btn-sec small" data-theme-toggle title="dark / light">◐</button>
          <button type="button" class="btn-sec small" id="logout">${L('退出', 'Sign out')}<span class="who"> · ${esc(A.me.display)}</span></button>
        </span>
      </div></header>
      <main class="view" id="view"></main>`;
    bindToggles($('#app'));
    $('#logout').addEventListener('click', async () => { await flush(); try { await api('api/logout', {}); } catch (e) { /* */ } location.hash = ''; location.reload(); });
    if (!parent) setSync(!syncErr);
  }
  let cleanup = [], routeSeq = 0;   // routeSeq：每次换页加一，异步载入的内容回来时用它判断页面是否已经换走
  const onLeave = (fn) => cleanup.push(fn);
  function route() {
    cleanup.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); cleanup = [];
    routeSeq++;
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const [name, arg] = parts;
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === (name || '')));
    const v = $('#view'); v.innerHTML = '';
    window.scrollTo(0, 0);
    const pages = A.readOnly
      ? { '': pageParent, browse: pageBrowse, map: pageMap, mistakes: pageMistakes, frq: pageFrq, units: pageUnits, sheets: pageSheets }
      : { '': pageHome, browse: pageBrowse, diag: pageDiag, practice: pagePractice, review: pageReview, map: pageMap, mock: pageMock, frq: pageFrq, mistakes: pageMistakes, parent: pageParent, paper: pagePaper, units: pageUnits, sheets: pageSheets };
    const fn = pages[name] || pages[''];
    document.title = 'AP Calculus BC · ' + tr('期末冲刺', 'Final Sprint');
    Promise.resolve(fn(v, arg, parts.slice(2))).catch((e) => { console.error(e); v.innerHTML = `<p class="empty">${esc(e.message)}</p>`; });
  }

  // ---------------------------------------------------------------- 共用组件
  // 掌握度的显示：整章都没作答的知识点不显示百分比，写“待测”；
  // 自己没作答、由同章其他知识点推算的，百分比后面带“估”。
  const mPct = (e) => (e.level === 'unknown' ? L('待测', 'not tested') : pct(e.mastery) + (e.n ? '' : ' <span class="muted small">' + L('估', 'est.') + '</span>'));
  function masteryMap(opts = {}) {
    const box = el(`<div class="map"></div>`);
    for (const g of A.groups) {
      const ts = A.topics.filter((t) => t.grp === g.id);
      const es = ts.map((t) => A.eng.est(t.id));
      const avg = es.reduce((a, e) => a + e.mastery, 0) / (es.length || 1);
      const none = es.every((e) => e.level === 'unknown');
      const sec = el(`<div class="grp"><h3>${gName(g.id)} <span class="pill">${chName(g)} · ${none ? L('待测', 'not tested') : pct(avg)}</span></h3><div class="tiles"></div></div>`);
      for (const e of es) {
        const t = A.T[e.id];
        const unk = e.level === 'unknown';
        const b = el(`<button type="button" class="tile lv-${e.level}${A.readOnly ? ' ro' : ''}" data-topic="${e.id}" title="${esc(t.en)}${unk ? esc(tr(`（初始估计 ${pct(e.mastery)}，还没有作答）`, ` (initial estimate ${pct(e.mastery)}; no answers yet)`)) : ''}">
          <span class="nm">${tNameL(e.id)}</span>
          <span class="mbar"><i style="width:${unk ? 0 : Math.round(e.mastery * 100)}%"></i></span>
          <span class="pc"><span>${L(LV[e.level][0], LV[e.level][1])}${e.n ? ` · ${e.k}/${e.n}` : unk ? '' : ' · ' + L('估', 'est.')}</span><b>${unk ? '—' : pct(e.mastery)}</b></span>
        </button>`);
        if (!A.readOnly) b.addEventListener('click', () => { location.hash = '#/paper/focus/' + e.id; });   // 点知识点：做它的专项卷（5 题）
        sec.querySelector('.tiles').appendChild(b);
      }
      box.appendChild(sec);
    }
    box.appendChild(el(`<div class="legend">${Object.entries(LV).map(([k, v]) => `<span class="lv-${k}"><i></i>${L(v[0], v[1])}</span>`).join('')}
      <span>${L('百分比 = 做一道中等难度题能做对的估计概率；“估” = 这个知识点还没作答，由同章其他知识点推算；“待测” = 整章都还没有作答',
        '% = estimated chance of solving a typical medium-difficulty item; “est.” = no answers on this topic yet, inferred from the rest of its chapter; “not tested” = no answers in the whole chapter yet')}</span></div>`));
    return box;
  }
  const lastAnsTs = () => { for (let i = A.events.length - 1; i >= 0; i--) if (A.events[i].kind === 'ans') return A.events[i].cts || A.events[i].ts || 0; return 0; };
  // 预计得分：没有作答记录时只是预设起点算出来的初始估计，要明说；有记录时写明依据多少道作答、何时更新
  function gauge(p) {
    const n = A.eng.stats().n, prior = n === 0, last = lastAnsTs();
    const a = Math.PI * (1 - p.pct), r = 60, cx = 75, cy = 80;
    const x = cx + r * Math.cos(a), y = cy - r * Math.sin(a);
    const col = prior ? 'var(--muted)' : p.pct < 0.6 ? 'var(--warn)' : p.pct < 0.75 ? 'var(--rot)' : p.pct < 0.85 ? 'var(--lin)' : 'var(--ok)';
    const note = prior
      ? `${L(`初始估计 ${pct(p.pct)}（${pct(p.lo)}–${pct(p.hi)}），还没有作答`, `Initial estimate ${pct(p.pct)} (${pct(p.lo)}–${pct(p.hi)}); nothing answered yet`)}<br>${L('依据：各知识点的预设起点。做完基础摸底卷后更新。', 'Basis: preset starting levels. It updates after the basics check.')}`
      : `${L('估计期末选择题得分', 'Estimated final MCQ score')}<br>${L('范围', 'range')} ${pct(p.lo)}–${pct(p.hi)}<br>${L(`依据 ${n} 道作答${n < 16 ? '，仍是初步估计' : ''}`, `Based on ${n} answer${n > 1 ? 's' : ''}${n < 16 ? '; still preliminary' : ''}`)}${last ? ` · ${L('更新于', 'updated')} ${fmtDate(last)}` : ''}`;
    return `<div class="gauge${prior ? ' prior' : ''}" data-basis="${prior ? 'prior' : 'answers'}"><svg viewBox="0 0 150 92" aria-hidden="true">
      <path d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke="var(--sunk)" stroke-width="13" stroke-linecap="round"/>
      <path d="M15 80 A60 60 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="13" stroke-linecap="round"${prior ? ' stroke-dasharray="3 9" opacity=".7"' : ''}/></svg>
      <div class="v">${prior ? L('待测', 'Not tested') : pct(p.pct)}</div>
      <div class="small muted">${note}</div></div>`;
  }
  // 题干与选项的中英两版：有中文译文时，中文界面显示中文、英文界面显示英文；每题都可一键切换看另一种（.flip）
  const stemHtml = (it) => `<div class="qstem">${it.stemZh ? `<div class="bi"><div class="qen" lang="en">${fixSrc(it.stem)}</div><div class="qzh" lang="zh-CN">${fixSrc(it.stemZh)}</div></div>` : fixSrc(it.stem)}${(it.img || []).map((s) => `<img src="content/${esc(s)}" alt="${esc(tr('题图（没显示出来时请点“重新加载”）', 'Figure for this question (tap Reload if it does not show)'))}">`).join('')}</div>`;
  // 题目里的图片没加载出来时的兜底（2026-12-08 审查 F01）：带 data-tex 的公式图换成公式文字（MathJax 排版）；
  // 其余图片记为缺失，回调 onChange(缺失数)，由调用方提示、停用作答、暂停计时。retry() 给缺失的图片换地址重新请求。
  function watchImages(root, onChange) {
    const bad = new Set();
    const report = () => { if (onChange) onChange(bad.size); };
    const fail = (im) => {
      if (!im.isConnected) return;
      if (im.dataset.tex) {
        const sp = document.createElement('span'); sp.className = 'eq-tex'; sp.textContent = '\\(' + im.dataset.tex + '\\)';
        im.replaceWith(sp); bad.delete(im); typeset(sp); report(); return;
      }
      im.classList.add('img-bad'); bad.add(im); report();
    };
    $$('img', root).forEach((im) => {
      im.addEventListener('error', () => fail(im));
      im.addEventListener('load', () => { im.classList.remove('img-bad'); if (bad.delete(im)) report(); });
      if (im.complete && im.getAttribute('src') && !im.naturalWidth && !/\.svg(\?|$)/i.test(im.getAttribute('src'))) fail(im);
    });
    return {
      count: () => bad.size,
      retry: () => [...bad].forEach((im) => { const u = im.getAttribute('src').replace(/[?&]r=\d+$/, ''); im.src = u + (u.includes('?') ? '&' : '?') + 'r=' + Date.now(); }),
    };
  }
  // 回看、讲解里的图片缺失：只提示并给“重新加载”，不拦操作
  function softImageGuard(node) {
    let bar = null;
    const w = watchImages(node, (n) => {
      if (n && !bar) {
        bar = el(`<p class="q-loadwarn" role="status"><span>${L('有图片没显示出来。', 'An image did not load.')}</span><button type="button" class="btn-sec small">${L('重新加载', 'Reload')}</button></p>`);
        bar.querySelector('button').addEventListener('click', () => w.retry());
        node.prepend(bar);
      }
      if (bar) bar.hidden = !n;
    });
    return w;
  }
  const optHtml = (op) => (op.hz ? `<span class="bi"><span class="qen" lang="en">${fixSrc(op.h)}</span><span class="qzh" lang="zh-CN">${fixSrc(op.hz)}</span></span>` : fixSrc(op.h));
  const hasZh = (it) => !!(it.stemZh || (it.opts || []).some((op) => op.hz));
  const flipBtn = (it) => (hasZh(it) ? `<button type="button" class="btn-sec small" data-flip>${L('看英文原题', '显示中文')}</button>` : '');
  function bindFlip(card) {
    $$('[data-flip]', card).forEach((b) => b.addEventListener('click', () => {
      const on = card.classList.toggle('flip');
      $$('[data-flip]', card).forEach((x) => { x.innerHTML = on ? L('回到中文', 'Back to English') : L('看英文原题', '显示中文'); });
    }));
  }
  // 讲解：有分步详解（content/bank_detail）就用详解，题库里的简要解析（exp / expZh）收进折叠框；没有详解就直接显示简要解析
  function expHtml(it) {
    const orig = it.exp ? (it.expZh ? `<div class="bi"><div class="qen" lang="en">${fixSrc(it.exp)}</div><div class="qzh" lang="zh-CN">${fixSrc(it.expZh)}</div></div>` : fixSrc(it.exp)) : '';
    if (it.detail && window.Detail) {
      return `<div class="exp"><p class="lab">${L('详解', 'WORKED SOLUTION')}</p>${Detail.html(it)}
        ${orig ? `<details class="exp-orig"><summary>${L('简要解析', 'Short explanation')}</summary>${orig}</details>` : ''}</div>`;
    }
    return `<div class="exp"><p class="lab">${L('讲解', 'EXPLANATION')}</p>${orig || `<p class="muted">${L('这道题没有附解析。', 'No explanation is attached to this item.')}</p>`}</div>`;
  }
  const mountExp = (node) => { if (window.Detail) Detail.mount(node); };
  const diffDots = (d) => `<span class="dots" title="difficulty ${d}/5">${'●'.repeat(d || 3)}${'○'.repeat(5 - (d || 3))}</span>`;

  // 渲染一道题。o: {mode, feedback, progress:[i,n], onAnswer(res), onNext(), extraHead}
  function renderQuestion(host, it, o) {
    const t0 = performance.now();
    const multi = it.multi;
    const sel = new Set(o.preset ? [...o.preset] : []);
    const card = el(`<div class="qwrap">
      <div class="qhead">${o.progress ? `<span>${o.progressLabel || ''} ${o.progress[0]} / ${o.progress[1]}</span><span class="prog"><span class="bar"><i style="width:${(100 * (o.progress[0] - 1)) / o.progress[1]}%"></i></span></span>` : ''}${o.extraHead || ''}</div>
      <div class="qcard">
        <div class="qmeta"><span class="pill">${tNameL(it.topic)}</span><span>${srcL(it)}</span>${diffDots(it.diff)}${multi ? `<span class="pill">${L('多选', 'Select all that apply')}</span>` : ''}
          ${flipBtn(it)}</div>
        ${stemHtml(it)}
        <div class="q-loadwarn" role="alert" hidden><span>${L('题目内容未完整加载（有图片没显示出来）。先别作答，点“重新加载”；这段时间不计时。', 'Part of this question did not load (an image is missing). Don’t answer yet: tap Reload. This time is not counted.')}</span>
          <button type="button" class="btn-pri small" data-reload>${L('重新加载', 'Reload')}</button></div>
        <ol class="opts">${it.opts.map((op) => `<li><button type="button" class="opt" data-k="${esc(op.k)}"><span class="k">${esc(op.k)}</span><span class="h">${optHtml(op)}</span></button></li>`).join('')}</ol>
        <div class="qact">
          ${o.allowSkip !== false ? `<button type="button" class="btn-sec" data-skip title="${esc(tr('不会就点这个，不要猜，系统才知道哪里要补', 'Use this instead of guessing, so the system knows what to fix'))}">${L('不会', "I don't know")}</button>` : ''}
          ${(multi || o.confirm) && !o.free ? `<button type="button" class="btn-pri" data-submit disabled>${L('提交', 'Submit')}</button>` : ''}
          <span class="sp"></span><span class="small muted"><kbd>A</kbd>–<kbd>E</kbd> ${L('选择', 'choose')}${o.feedback ? ` · <kbd>Enter</kbd> ${L('下一题', 'next')}` : ''}</span>
        </div>
        <div class="fbx"></div>
      </div></div>`);
    host.innerHTML = ''; host.appendChild(card);
    bindFlip(card);
    const optBtns = $$('.opt', card);
    const submitBtn = $('[data-submit]', card);
    let done = false;
    const mark = () => optBtns.forEach((b) => b.classList.toggle('sel', sel.has(b.dataset.k)));
    mark();
    let blockedMs = 0, blockT = 0;   // 题目没加载全的那段时间不计入作答用时
    const finish = (skip) => {
      if (done || blockT) return; done = true;
      const choice = skip ? '' : [...sel].sort().join('');
      const ok = !skip && choice === [...it.ans].sort().join('');
      const res = { item: it.id, ok, choice, skip: !!skip, ms: Math.max(0, Math.round(performance.now() - t0 - blockedMs)) };
      document.removeEventListener('keydown', onKey);
      o.onAnswer && o.onAnswer(res);
      if (o.feedback) showFeedback(res);
    };
    optBtns.forEach((b) => b.addEventListener('click', () => {
      if (done) return;
      const k = b.dataset.k;
      if (multi) { sel.has(k) ? sel.delete(k) : sel.add(k); } else { sel.clear(); sel.add(k); }
      mark();
      if (submitBtn) submitBtn.disabled = !sel.size;
      if (o.onSelect) o.onSelect([...sel].sort().join(''));
      if (!multi && !o.confirm && !o.free) finish(false);   // free：只记录选择（模拟考可改答案）
    }));
    if (submitBtn) submitBtn.addEventListener('click', () => sel.size && finish(false));
    const skipBtn = $('[data-skip]', card);
    if (skipBtn) skipBtn.addEventListener('click', () => finish(true));
    // 题干或选项里有图片没加载出来：提示、停用作答和提交、暂停计时；图片恢复后自动解除
    const warn = $('.q-loadwarn', card);
    const setBlocked = (n) => {
      const blocked = n > 0;
      if (blocked && !blockT) { blockT = performance.now(); if (o.onBlock) o.onBlock(true, 0); }
      else if (!blocked && blockT) { const d = performance.now() - blockT; blockedMs += d; blockT = 0; if (o.onBlock) o.onBlock(false, d); }
      warn.hidden = !blocked; card.classList.toggle('q-blocked', blocked);
      if (done) return;
      optBtns.forEach((b) => { b.disabled = blocked; });
      if (skipBtn) skipBtn.disabled = blocked;
      if (submitBtn) submitBtn.disabled = blocked || !sel.size;
    };
    const imgw = watchImages($('.qcard', card), setBlocked);
    $('[data-reload]', warn).addEventListener('click', () => imgw.retry());
    function onKey(e) {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      const k = e.key.toUpperCase();
      const b = optBtns.find((x) => x.dataset.k === k);
      if (b && !done && !e.metaKey && !e.ctrlKey) { b.click(); e.preventDefault(); }
    }
    document.addEventListener('keydown', onKey);
    onLeave(() => document.removeEventListener('keydown', onKey));
    function showFeedback(res) {
      optBtns.forEach((b) => { b.disabled = true; const k = b.dataset.k; if (it.ans.includes(k)) b.classList.add('right'); else if (res.choice.includes(k)) b.classList.add('wrong'); b.classList.remove('sel'); });
      if (skipBtn) skipBtn.disabled = true; if (submitBtn) submitBtn.disabled = true;
      const fb = $('.fbx', card);
      const e2 = A.eng.est(it.topic);
      const brief = o.feedback === 'brief';   // 测试卷：只标对错和正确答案，讲解折叠（交卷后还会集中讲错题）
      const verdict = res.ok ? L('✓ 正确', '✓ Correct') : res.skip ? L(`正确答案是 ${esc(it.ans)}`, `The answer is ${esc(it.ans)}`) : L(`✗ 答错了，正确答案是 ${esc(it.ans)}`, `✗ Not quite — the answer is ${esc(it.ans)}`);
      fb.innerHTML = `
        <div class="fb ${res.ok ? 'ok' : 'no'}" role="status"><div class="t">${verdict}</div>
          <div class="small">${brief
    ? (res.ok ? L('这题拿到了。', 'You got this one.') : L('交卷后会集中讲这道题；想现在看，点开下面的讲解。', 'This item is explained in the review after the paper; open the explanation below to see it now.'))
    : `${tNameL(it.topic)} · ${L('掌握度', 'mastery')} ${pct(e2.mastery)}${res.ok ? '' : ' · ' + L('这道题会在 15 分钟后和明天再出现一次。', 'You will see this item again in 15 minutes and tomorrow.')}`}</div></div>
        ${brief ? `<details class="exp-fold"><summary>${L('现在看讲解', 'Show the explanation now')}</summary><div data-exp></div></details>` : expHtml(it)}
        <div class="qact">
          <button type="button" class="btn-sec small" data-flag title="${esc(tr('题目、图或答案有问题就点这里，以后不再出这道题', 'Report a broken item; it will not be shown again'))}">${L('这题有问题', 'Report problem')}</button>
          <span class="sp"></span>
          ${o.onNext ? `<button type="button" class="btn-pri" data-next>${o.nextLabel || L('下一题 →', 'Next →')}</button>` : ''}
        </div>`;
      const fold = $('details.exp-fold', fb);
      if (fold) fold.addEventListener('toggle', () => {   // 讲解点开时才加载
        const b = $('[data-exp]', fold); if (!fold.open || b.dataset.done) return; b.dataset.done = '1';
        b.innerHTML = expHtml(it); mountExp(b); softImageGuard(b); typeset(b);
      });
      mountExp(fb);
      softImageGuard(fb);
      typeset(fb);
      $('[data-flag]', fb).addEventListener('click', (ev) => { logEvent('flag', { item: it.id }); ev.target.disabled = true; ev.target.innerHTML = L('已报告', 'Reported'); });
      const nb = $('[data-next]', fb);
      if (nb) {
        nb.addEventListener('click', () => o.onNext());
        const k2 = (e) => { if (e.key === 'Enter') { document.removeEventListener('keydown', k2); o.onNext(); } };
        setTimeout(() => document.addEventListener('keydown', k2), 50);
        onLeave(() => document.removeEventListener('keydown', k2));
        if (!res.ok || brief) fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    typeset(card);
    return { card, finish };
  }
  // 题目回看（答案 + 讲解），用于测试卷结果、模拟考结果、错题本
  function reviewItem(it, rec) {
    const d = el(`<details class="rv"><summary><span class="mk ${rec && rec.ok ? 'ok' : 'no'}">${rec ? (rec.ok ? '✓' : rec.skip ? '–' : '✗') : '·'}</span>
      <span class="ti">${tNameL(it.topic)} · <span class="muted">${srcL(it)}</span></span>
      ${rec && !rec.ok && rec.choice ? `<span class="pill">${L('你选', 'you')} ${esc(rec.choice)} · ${L('答案', 'key')} ${esc(it.ans)}</span>` : `<span class="pill">${L('答案', 'key')} ${esc(it.ans)}</span>`}</summary><div class="rvb"></div></details>`);
    let loaded = false;
    d.addEventListener('toggle', () => {
      if (!d.open || loaded) return; loaded = true;
      const b = $('.rvb', d);
      b.innerHTML = `${hasZh(it) ? `<p class="row" style="justify-content:flex-end;margin:0 0 6px">${flipBtn(it)}</p>` : ''}${stemHtml(it)}
        <ol class="opts">${it.opts.map((op) => `<li><div class="opt ${it.ans.includes(op.k) ? 'right' : rec && (rec.choice || '').includes(op.k) ? 'wrong' : ''}"><span class="k">${esc(op.k)}</span><span class="h">${optHtml(op)}</span></div></li>`).join('')}</ol>
        ${expHtml(it)}
        <div class="qact">${A.readOnly ? '' : `<a class="btn-sec small" href="#/review/item/${encodeURIComponent(it.id)}">${L('再做一遍', 'Redo')}</a>`}</div>`;
      bindFlip(d); mountExp(b); softImageGuard(b);
      typeset(b);
    });
    return d;
  }

  // ---------------------------------------------------------------- 浏览题目（不限制：任意翻看所有题、答案和讲解，不计分、不记录作答）
  // #/browse → 按章、知识点列出全部题；#/browse/<知识点>/<序号> → 逐题翻看，上一题 / 下一题，可点选项自测
  const browseTeacherOnly = () => { try { return localStorage.getItem('ap.browseTeacher') === '1'; } catch (e) { return false; } };
  const browseList = (t) => (A.eng.byTopic[t] || []).filter((it) => !(it.flags || []).includes('broken') && (!browseTeacherOnly() || it.src === 'chowdhury')).slice()
    .sort((a, b) => ((a.src === 'chowdhury' ? 0 : 1) - (b.src === 'chowdhury' ? 0 : 1)) || (a.diff - b.diff) || a.id.localeCompare(b.id, undefined, { numeric: true }));
  const browseSeq = () => A.topics.flatMap((t) => browseList(t.id).map((it, i) => [t.id, i]));
  // 看过哪些题：存在服务器（kv 'browsed'），换设备也接得上，家长视图也看得到；早先只存在本机的记录一并并进来
  function browseSeen() {
    const s = new Set(Array.isArray(A.kv.browsed) ? A.kv.browsed : []);
    if (!A.readOnly) { try { JSON.parse(localStorage.getItem('ap.browsed') || '[]').forEach((x) => s.add(x)); } catch (e) { /* */ } }
    return s;
  }
  function browseMarkSeen(id) {
    if (A.readOnly) return;
    const s = browseSeen(); if (s.has(id) && (A.kv.browsed || []).length === s.size) return;
    s.add(id); kvSet('browsed', [...s]);
    try { localStorage.removeItem('ap.browsed'); } catch (e) { /* */ }
  }
  // 总进度：看过、做过、做对的题数，冲刺路线完成几步，各章一行
  function progressCard() {
    const seen = browseSeen(), S = A.eng.state(), papers = A.kv.papers || [], sts = statusAll();
    const all = A.eng.items.filter((it) => !(it.flags || []).includes('broken'));
    const cnt = (its) => ({ n: its.length, v: its.filter((it) => seen.has(it.id)).length, d: its.filter((it) => (S.item[it.id] || {}).seen).length, k: its.filter((it) => (S.item[it.id] || {}).ok > 0).length });
    const T = cnt(all);
    const steps = [
      papers.some((x) => x.kind === 'base0'),
      papers.some((x) => x.kind === 'base' || x.kind === 'focus') && !A.topics.some((t) => sts[t.id] === 'gap'),
      careItems().length > 0 && !progressOf(careItems()).todo,
      choItems().length > 0 && !progressOf(choItems()).todo,
      papers.some((x) => x.kind === 'up'),
      A.eng.stats().mocks.length > 0,
    ];
    const bar = (a, n, cls = '') => `<span class="bar${cls}"><i style="width:${n ? (100 * a) / n : 0}%"></i></span>`;
    return el(`<div class="card" id="progress"><h3 style="margin-top:0">${L('总进度', 'Overall progress')}</h3>
      <div class="stats"><div><b>${T.v}/${T.n}</b><span>${L('浏览看过', 'items viewed')}</span></div><div><b>${T.d}/${T.n}</b><span>${L('做过', 'items attempted')}</span></div>
        <div><b>${T.k}/${T.n}</b><span>${L('做对过', 'items correct')}</span></div><div><b>${steps.filter(Boolean).length}/6</b><span>${L('冲刺路线', 'route steps')}</span></div></div>
      <div class="tblwrap" style="margin-top:10px"><table class="data"><tr><th>${L('章', 'Chapter')}</th><th class="num">${L('看过', 'Viewed')}</th><th style="width:22%"></th><th class="num">${L('做对', 'Correct')}</th><th style="width:22%"></th></tr>
        ${A.groups.map((g) => { const c = cnt(all.filter((it) => A.T[it.topic] && A.T[it.topic].grp === g.id));
          return `<tr><td><a href="#/browse">${chName(g)}</a> <span class="muted small">${gName(g.id)}</span></td><td class="num">${c.v}/${c.n}</td><td>${bar(c.v, c.n)}</td><td class="num">${c.k}/${c.n}</td><td>${bar(c.k, c.n)}</td></tr>`; }).join('')}</table></div></div>`);
  }
  function pageBrowse(v, topic, rest) {
    if (topic && A.T[topic]) return browseItem(v, topic, Math.max(0, parseInt((rest && rest[0]) || '0', 10) || 0));
    const seen = browseSeen();
    const all = A.topics.flatMap((t) => browseList(t.id));
    const nSeen = all.filter((it) => seen.has(it.id)).length;
    v.appendChild(el(`<div class="card"><h1>${L('浏览全部题目', 'Browse all items')}</h1>
      <p class="muted">${L('随便翻：每道题都能直接看答案和分步讲解，不计分、不影响测试卷。想自测就先点选项再看讲解。', 'Browse freely: every item shows its answer and worked solution on demand. Nothing is scored. To test yourself, tap an option before opening the solution.')}</p>
      <p>${L('每个知识点先列老师的原题（期末复习包和各章复习作业、练习卷），再列自编练习题。', 'Within each topic, the teacher’s own problems (final review packet, chapter reviews and practice sheets) come first, then original practice items.')}</p>
      <p><button type="button" class="btn-sec small${browseTeacherOnly() ? '' : ' on'}" data-bt="0">${L('全部题目', 'All items')}</button> <button type="button" class="btn-sec small${browseTeacherOnly() ? ' on' : ''}" data-bt="1">${L('只看老师的题', 'Teacher’s problems only')}</button></p>
      <p>${L(`共 ${all.length} 题，看过 ${nSeen} 题。`, `${all.length} items; ${nSeen} viewed.`)}</p>
      <div class="prog" style="max-width:420px"><span class="bar"><i style="width:${all.length ? (100 * nSeen) / all.length : 0}%"></i></span></div>
      ${all.length ? `<p style="margin-top:10px"><a class="btn-pri" href="#/browse/${A.topics.find((t) => browseList(t.id).length).id}/0">${L('从第一题开始翻', 'Start from the first item')}</a></p>` : ''}</div>`));
    $$('[data-bt]', v).forEach((b) => b.addEventListener('click', () => { try { localStorage.setItem('ap.browseTeacher', b.dataset.bt); } catch (e) { /* */ } route(); }));
    for (const g of A.groups) {
      const ts = A.topics.filter((t) => t.grp === g.id);
      v.appendChild(el(`<h2>${chName(g)} · ${gName(g.id)}</h2>`));
      v.appendChild(el(`<ul class="tasks">${ts.map((t) => {
        const its = browseList(t.id), k = its.filter((it) => seen.has(it.id)).length;
        return `<li class="task${its.length && k === its.length ? ' done' : ''}"><span class="ic">${k === its.length && its.length ? '✓' : its.length}</span><div class="bd"><b>${tNameL(t.id)}</b><span class="small">${L(`${its.length} 题，看过 ${k}`, `${its.length} items, ${k} viewed`)}</span></div>
          ${its.length ? `<a class="btn-sec" href="#/browse/${t.id}/${Math.min(k && k < its.length ? its.findIndex((it) => !seen.has(it.id)) : 0, its.length - 1)}">${k && k < its.length ? L('接着看', 'Continue') : L('翻看', 'Open')}</a>` : ''}</li>`; }).join('')}</ul>`));
    }
  }
  function browseItem(v, topic, i) {
    const its = browseList(topic);
    if (!its.length) { location.hash = '#/browse'; return; }
    if (i >= its.length) i = its.length - 1;
    const it = its[i];
    browseMarkSeen(it.id);
    const seq = browseSeq(), pos = seq.findIndex(([t, j]) => t === topic && j === i);
    const href = (p) => (p >= 0 && p < seq.length ? `#/browse/${seq[p][0]}/${seq[p][1]}` : '');
    const prev = href(pos - 1), next = href(pos + 1);
    const card = el(`<div class="qwrap">
      <div class="qhead"><span><a href="#/browse">${L('全部题目', 'All items')}</a> · ${tNameL(topic)} ${i + 1} / ${its.length}</span><span class="prog"><span class="bar"><i style="width:${(100 * (pos + 1)) / seq.length}%"></i></span></span><span class="small muted">${L(`总第 ${pos + 1} / ${seq.length} 题`, `item ${pos + 1} of ${seq.length}`)}</span></div>
      <div class="qact" style="margin:0 0 10px">${prev ? `<a class="btn-sec" href="${prev}" data-prev>← ${L('上一题', 'Prev')}</a>` : ''}<span class="sp"></span>
        <select class="btn-sec small" data-jump>${A.topics.filter((t) => browseList(t.id).length).map((t) => `<option value="${t.id}"${t.id === topic ? ' selected' : ''}>${esc(tr(A.T[t.id].zh || t.id, A.T[t.id].en || t.id))}</option>`).join('')}</select>
        <span class="sp"></span>${next ? `<a class="btn-pri" href="${next}" data-next>${L('下一题', 'Next')} →</a>` : ''}</div>
      <div class="qcard">
        <div class="qmeta"><span class="pill">${tNameL(it.topic)}</span><span>${srcL(it)}</span>${diffDots(it.diff)}${it.multi ? `<span class="pill">${L('多选', 'Select all that apply')}</span>` : ''} ${flipBtn(it)}</div>
        ${stemHtml(it)}
        <ol class="opts">${it.opts.map((op) => `<li><button type="button" class="opt" data-k="${esc(op.k)}"><span class="k">${esc(op.k)}</span><span class="h">${optHtml(op)}</span></button></li>`).join('')}</ol>
        <details class="exp-fold" data-sol><summary>${L('看答案和讲解', 'Show answer and solution')}</summary><p><b>${L('答案', 'Answer')}: ${esc(it.ans)}</b></p><div data-exp></div></details>
      </div>
      <div class="qact" style="margin-top:12px">${prev ? `<a class="btn-sec" href="${prev}">← ${L('上一题', 'Prev')}</a>` : ''}<span class="sp"></span><span class="small muted"><kbd>←</kbd> <kbd>→</kbd> ${L('翻题', 'flip')}</span><span class="sp"></span>${next ? `<a class="btn-pri" href="${next}">${L('下一题', 'Next')} →</a>` : `<a class="btn-sec" href="#/browse">${L('看完了，回目录', 'Done, back to list')}</a>`}</div></div>`);
    v.appendChild(card);
    bindFlip(card);
    const sol = $('[data-sol]', card);
    const open = () => { const b = $('[data-exp]', sol); if (b.dataset.done) return; b.dataset.done = '1'; b.innerHTML = expHtml(it); mountExp(b); softImageGuard(b); typeset(b); };
    sol.addEventListener('toggle', () => { if (sol.open) open(); });
    $$('.opt', card).forEach((b) => b.addEventListener('click', () => {   // 自测：点选项就标对错并展开讲解，不记录
      $$('.opt', card).forEach((x) => { x.classList.remove('sel', 'right', 'wrong'); if (it.ans.includes(x.dataset.k)) x.classList.add('right'); });
      if (!it.ans.includes(b.dataset.k)) b.classList.add('wrong');
      sol.open = true;
    }));
    $('[data-jump]', card).addEventListener('change', (e) => { location.hash = `#/browse/${e.target.value}/0`; });
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight' && next) location.hash = next;
      else if (e.key === 'ArrowLeft' && prev) location.hash = prev;
    };
    document.addEventListener('keydown', onKey);
    onLeave(() => document.removeEventListener('keydown', onKey));
    softImageGuard(card);
    typeset(card);
  }

  // ---------------------------------------------------------------- 今日（冲刺路线）
  const daysLeft = () => Math.round((Date.parse(FINAL_DATE) - Date.parse(A.eng.dayKey(nowS()))) / 86400000);
  // 路线固定六步：基础摸底卷 → 基础补分卷 / 专项卷 → 粗心陷阱卷 → 老师复习包原题 → 提高卷 → 模拟期末；
  // 当前建议做的那一步用主按钮标出（nextPaper），有没做完的卷子时第一条是“继续做”。
  function pageHome(v) {
    const loose = paperLoose();
    if (loose) return void paperSave(loose).then(() => { if (v.isConnected && !v.childElementCount) pageHome(v); });
    const tok = routeSeq;
    const pr = A.eng.predicted(), st = A.eng.stats(), days = daysLeft();
    v.appendChild(el(`<div class="dash-hero">
      <div class="card cd"><div class="muted small">${L('Chowdhury · AP Calculus BC 期末 · 12/18 周五 10:45', 'Chowdhury · AP Calculus BC final · Fri 12/18, 10:45')}</div>
        <div class="big">${days > 0 ? L(`还有 ${days} 天`, `${days} day${days > 1 ? 's' : ''} left`) : days === 0 ? L('今天考试', 'Exam day') : L('已考完', 'Done')}</div>
        <p class="muted" style="margin:6px 0 0">${L(`${esc(A.me.display)}，按下面的路线从上往下做：先用简单题拿稳基础分，再练看题和检查，最后做难题和模拟期末。`, `${esc(A.me.display)}, work down the route below: secure the basic points with easy items, then practise careful reading and checking, and only then the harder items and the mock final.`)}</p>
        <div class="stats"><div><b>${st.n}</b><span>${L('已做题', 'items done')}</span></div><div><b>${st.n ? pct(st.acc) : '—'}</b><span>${L('正确率', 'accuracy')}</span></div>
          <div><b>${fmtMin(st.sec)}</b><span>${L('做题时长', 'time on items')}</span></div><div><b>${A.eng.reviewPending().length}</b><span>${L('待复习错题', 'items to review')}</span></div></div></div>
      <div class="card">${gauge(pr)}</div></div>`));
    if (!A.eng.items.length) v.appendChild(el(`<div class="card cta" style="margin-top:14px"><b>${L('题库里还没有题。', 'The question bank is empty.')}</b> <span class="muted">${L('题目放进 content/bank/ 之后刷新页面。', 'Refresh after items are added to content/bank/.')}</span></div>`));
    const sts = statusAll(), nk = nextPaper(sts), cur = A.kv['paper-current'];
    const curOn = !!(cur && cur.items && cur.i < cur.items.length);
    const papers = A.kv.papers || [], b0 = [...papers].reverse().find((x) => x.kind === 'base0');
    const gaps = A.topics.filter((t) => sts[t.id] === 'gap').sort((a, b) => b.w - a.w);
    const cp = progressOf(careItems()), tp = progressOf(choItems());
    const due = A.eng.reviewDue(nowS()).length, lastMock = st.mocks[st.mocks.length - 1];
    const btn = (kind, zh, en, href) => `<a class="${!curOn && nk === kind ? 'btn-pri' : 'btn-sec'}" href="${href || '#/paper/' + kind}">${L(zh, en)}</a>`;
    const rows = [];
    if (curOn && PAPER[cur.kind]) rows.push({ ic: '▶', t: L(`继续做：${PAPER[cur.kind].zh}`, `Resume: ${PAPER[cur.kind].en}`), s: L(`已做 ${cur.i}/${cur.items.length} 题`, `${cur.i}/${cur.items.length} done`), a: `<a class="btn-pri" href="#/paper">${L('继续', 'Resume')}</a>` });
    if (due) rows.push({ ic: '↺', t: L(`错题复习：${due} 道到期`, `Review: ${due} due`), s: L('答错的题 15 分钟后和明天各再出一次。', 'Missed items return after 15 minutes and again tomorrow.'), a: `<a class="btn-sec" href="#/review">${L('复习', 'Review')}</a>` });
    rows.push({ ic: b0 ? '✓' : '1', step: 'base0', done: !!b0, t: L('基础摸底卷：16 道简单题', 'Basics check: 16 easy items'),
      s: b0 ? L(`做过了，答对 ${b0.k}/${b0.n}，不会 ${b0.skip}。`, `Done: ${b0.k}/${b0.n} correct, ${b0.skip} skipped.`)
        : L('约 15 分钟。各章重点知识点各出一道最简单的题；会就作答，不会就点“不会”，系统据此知道哪里要补。', 'About 15 minutes: one of the easiest items for each key topic. Answer what you can and tap “I don’t know” for the rest, so the system knows what to fix.'),
      a: btn('base0', b0 ? '换题再做' : '开始', b0 ? 'New items' : 'Start') });
    rows.push({ ic: '2', step: 'base', t: L('基础补分卷 / 专项卷', 'Basic points paper / focus papers'),
      s: !b0 ? L('补分卷只出简单题，专补还没拿到的基础分；专项卷一个知识点 5 道，由易到难。', 'The basic points paper has easy items only, for the points you are still missing; a focus paper is 5 items on one topic, easy to hard.')
        : gaps.length ? `${L(`要补 ${gaps.length} 个知识点，按期末权重排：`, `${gaps.length} topic${gaps.length > 1 ? 's' : ''} to fix, by exam weight: `)}${gaps.slice(0, 3).map((t) => tNameL(t.id)).join(' · ')}`
          : L('目前没有标成“要补”的知识点。', 'No topic is marked “fix this” right now.'),
      a: btn('base', '补分卷', 'Basic points') + (gaps.length ? `<a class="btn-sec" href="#/paper/focus/${gaps[0].id}">${L('专项 5 题', 'Focus: 5 items')}</a>` : '') });
    rows.push({ ic: '3', step: 'care', t: L('粗心陷阱卷：8 道', 'Careless-trap paper: 8 items'),
      s: L(`专门练看题仔细：上下限、负号、“哪个为假”、问的到底是哪个量。已做对 ${cp.ok}/${cp.n}。`, `Practice in reading carefully: limits of integration, minus signs, “which is FALSE”, what exactly is asked. ${cp.ok}/${cp.n} correct so far.`),
      a: btn('care', '开始', 'Start') });
    rows.push({ ic: '4', step: 'cho', t: L('老师原题：每组 10 道', 'Teacher’s own problems: sets of 10'),
      s: L(`Chowdhury 老师的期末复习包和各章复习作业、练习卷里的题，先易后难，没做对的先出。已做对 ${tp.ok}/${tp.n}。`, `Problems from Chowdhury’s final review packet and her chapter reviews and practice sheets, easy first, the ones you have not got right first. ${tp.ok}/${tp.n} correct so far.`),
      a: btn('cho', '开始', 'Start') });
    rows.push({ ic: '5', step: 'up', t: L('提高卷：8 道中难题', 'Step-up paper: 8 medium-to-hard items'),
      s: L('只在基础已经会的知识点上出题。', 'Only on topics whose basics you already have.'), a: btn('up', '开始', 'Start') });
    rows.push({ ic: '★', step: 'mock', t: L('模拟期末（建议 12/16 或 12/17 做）', 'Mock final (best on 12/16 or 12/17)'),
      s: L(`${MOCK_N} 道选择题，限时 ${MOCK_MIN} 分钟，按章配比；做的时候不显示对错。`, `${MOCK_N} multiple-choice items in ${MOCK_MIN} minutes, mixed by chapter; nothing is marked until you submit.`) + (lastMock ? ' ' + L(`上次 ${lastMock.k}/${lastMock.n}。`, `Last time ${lastMock.k}/${lastMock.n}.`) : ''),
      a: `<a class="btn-sec" href="#/mock">${L('打开', 'Open')}</a>` });
    v.appendChild(el(`<div class="card cta" style="margin-top:14px"><b>${L('想先翻翻所有题和讲解？', 'Want to look through every item and solution first?')}</b> <span class="muted">${L(`${A.eng.items.length} 道题按章排好，随便前后翻，答案和讲解随时看，不计分。`, `${A.eng.items.length} items by chapter; flip back and forth, see answers and solutions any time, nothing is scored.`)}</span> <a class="btn-pri" href="#/browse">${L('浏览全部题目', 'Browse all items')}</a></div>`));
    v.appendChild(progressCard());
    v.appendChild(el(`<h2>${L('冲刺路线：先拿基础分，再做难题', 'Sprint route: basic points first, hard items later')}</h2>`));
    if (b0) v.appendChild(el(statusChips(sts)));
    const ul = el(`<ul class="tasks" id="route"></ul>`);
    rows.forEach((x) => ul.appendChild(el(`<li class="task${x.done ? ' done' : ''}"${x.step ? ` data-step="${x.step}"` : ''}><span class="ic">${x.ic}</span><div class="bd"><b>${x.t}</b><span class="small">${x.s}</span></div>${x.a}</li>`)));
    v.appendChild(ul);
    v.appendChild(el(`<p class="small muted" style="margin-top:8px"><a href="#/paper">${L('全部测试卷', 'All papers')}</a> · <a href="#/practice">${L('自由练习', 'Free practice')}</a> · <a href="#/mistakes">${L('错题本', 'Mistake list')}</a> · <a href="#/frq">${L('大题', 'FRQs')}</a></p>`));
    // 公式卡
    v.appendChild(el(`<h2>${L('公式卡', 'Formula cards')}</h2>`));
    const fs = el(`<div class="card" id="home-sheets"><p class="muted small" style="margin:0">${L('加载中…', 'Loading…')}</p></div>`);
    v.appendChild(fs);
    loadSheetIndex().then((idx) => {
      if (tok !== routeSeq) return;
      fs.innerHTML = `${idx.length ? `<nav class="fs-tabs" style="margin:0 0 6px">${idx.map((s) => `<a href="#/sheets/${s.id}">${sheetName(s)}</a>`).join('')}</nav>` : `<p class="muted" style="margin:0 0 6px">${L('站内的公式卡还在准备。', 'The on-site formula cards are not ready yet.')}</p>`}
        <p class="small muted" style="margin:0">${teacherSheets()}</p>`;
    });
    // 章节复习
    v.appendChild(el(`<h2>${L('章节复习', 'Chapter review')}</h2>`));
    v.appendChild(el(`<ul class="tasks" id="home-chapters">${A.groups.map((g) => {
      const es = A.topics.filter((t) => t.grp === g.id).map((t) => A.eng.est(t.id));
      const none = es.every((e) => e.level === 'unknown'), avg = es.reduce((a, e) => a + e.mastery, 0) / (es.length || 1);
      return `<li class="task"><span class="ic">${esc(chNum(g))}</span><div class="bd"><b>${chName(g)} · ${gName(g.id)}</b><span class="small">${L(`${es.length} 个知识点`, `${es.length} topics`)} · ${none ? L('还没作答', 'no answers yet') : L('掌握度', 'mastery') + ' ' + pct(avg)}</span></div>
        <a class="btn-sec" href="#/units/${g.id}">${L('公式、专项卷和老师的练习', 'Formulas, focus papers, teacher’s practice')}</a></li>`; }).join('')}</ul>`));
    v.appendChild(el(`<h2>${L('知识地图', 'Skill map')}</h2>`));
    v.appendChild(masteryMap());
    v.appendChild(el(`<p class="small muted" style="margin-top:10px">${L('点任一格子，做这个知识点的专项卷（5 题，由易到难）。', 'Tap any tile for a focus paper on that topic (5 items, easy to hard).')}</p>`));
  }

  // ---------------------------------------------------------------- 诊断
  function pageDiag(v) {
    const plan = A.kv.diag;
    if (plan && plan.done) return diagResults(v, plan);
    if (!plan) {
      v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${L('诊断测试', 'Diagnostic')}</h1>
        <ul>
          <li>${L(`共 ${A.eng.diagTotal(null)} 题，约 ${Math.round(A.eng.diagTotal(null) * 1.5)} 分钟。可以随时离开，下次接着做。`, `${A.eng.diagTotal(null)} items, about ${Math.round(A.eng.diagTotal(null) * 1.5)} minutes. You can leave any time and resume later.`)}</li>
          <li>${L(`第一部分 ${Engine.DIAG_ANCHORS.length} 题，覆盖各章的重点知识点，中等难度；第二部分 ${Engine.DIAG_STAGE2} 题，系统根据你前面的表现挑题。`, `Part 1: ${Engine.DIAG_ANCHORS.length} medium items across the key topics of every chapter. Part 2: ${Engine.DIAG_STAGE2} items chosen from your results so far.`)}</li>
          <li>${L('每题答完马上告诉你对错和正确答案；讲解做完一起看，想当场看也可以点开。', 'After each item you see right or wrong and the answer; explanations come at the end, or open one on the spot.')}</li>
          <li><b>${L('不会就点“不会”，不要瞎猜。', 'If you don’t know, tap “I don’t know” — don’t guess.')}</b> ${L('猜对会让系统以为你会，冲刺计划就排错了。', 'A lucky guess makes the system think you know it, and your plan will be wrong.')}</li>
          <li>${L('准备好草稿纸。', 'Have scratch paper ready.')}</li>
        </ul>
        <button class="btn-pri btn-big" id="go">${L('开始', 'Begin')}</button></div></div>`));
      $('#go', v).addEventListener('click', async () => {
        const np = A.eng.diagInit(Math.floor(Math.random() * 1e6));
        if (!np.stage1.length) { v.innerHTML = `<p class="empty">${L('题库里还没有题。', 'The question bank is empty.')}</p>`; return; }
        await kvSet('diag', np); logEvent('diag', { action: 'start', n1: np.stage1.length });
        v.innerHTML = ''; diagRun(v, np);
      });
      return;
    }
    diagRun(v, plan);
  }
  function diagRun(v, plan) {
    const nx = A.eng.diagNext(plan);
    if (!nx) {
      plan.done = true; plan.doneTs = nowS();
      kvSet('diag', plan); logEvent('diag', { action: 'done', n: plan.stage1.length + plan.stage2.length });
      return diagResults(v, plan);
    }
    if (nx.newPlan) kvSet('diag', plan);
    const it = A.eng.item(nx.id);
    renderQuestion(v, it, {
      mode: 'diag', feedback: 'brief', progress: [nx.idx + 1, A.eng.diagTotal(plan)],
      progressLabel: nx.stage === 1 ? L('诊断 · 第一部分', 'Diagnostic · Part 1') : L('诊断 · 第二部分', 'Diagnostic · Part 2'),
      extraHead: `<a href="#/" class="small">${L('暂停，稍后继续', 'Pause and resume later')}</a>`,
      onAnswer: (res) => { logEvent('ans', Object.assign({ mode: 'diag', topic: it.topic }, res)); },
      onNext: () => { v.innerHTML = ''; diagRun(v, plan); },
      nextLabel: nx.idx + 1 >= A.eng.diagTotal(plan) ? L('看诊断结果', 'See the results') : null,
    });
  }
  function diagResults(v, plan) {
    const ans = A.eng.diagAnswered(plan);
    const ids = [...plan.stage1, ...plan.stage2];
    const k = ids.filter((id) => ans[id] && ans[id].ok).length;
    v.innerHTML = '';
    v.appendChild(el(`<div class="card"><h1>${L('诊断结果', 'Diagnostic results')}</h1>
      <p>${L(`答对 ${k} / ${ids.length}。下面的知识地图已经按你的作答更新（没测到的知识点按同章的表现估计，标“估”）。`, `${k} of ${ids.length} correct. The skill map below is updated from your answers (untested topics are estimated from the rest of their chapter and marked “est.”).`)}</p>
      <a class="btn-pri btn-big" href="#/">${L('回到冲刺路线', 'Back to the sprint route')}</a></div>`));
    v.appendChild(el(`<h2>${L('知识地图', 'Skill map')}</h2>`));
    v.appendChild(masteryMap());
    v.appendChild(el(`<h2>${L('逐题回看（点开看讲解）', 'Item review (tap to see explanations)')}</h2>`));
    for (const id of ids) { const it = A.eng.item(id); if (it) v.appendChild(reviewItem(it, ans[id])); }
  }

  // ---------------------------------------------------------------- 练习
  function snapshot() { return Object.fromEntries(A.topics.map((t) => [t.id, A.eng.est(t.id).mastery])); }
  function pickSmartTopic(avoid) {
    const pr = A.eng.priorities(nowS()).filter((p) => p.score > 0 && p.id !== avoid);
    const top = pr.slice(0, 3); const tot = top.reduce((a, p) => a + p.score, 0);
    let x = Math.random() * tot; for (const p of top) { x -= p.score; if (x <= 0) return p.id; }
    return top[0] && top[0].id;
  }
  function pagePractice(v, topic) {
    if (topic && !A.T[topic]) topic = null;
    if (!A.eng.items.length) { v.appendChild(el(`<p class="empty">${L('题库里还没有题。', 'The question bank is empty.')}</p>`)); return; }
    const first = pickSmartTopic();
    if (!topic && !(A.kv.papers || []).length && A.eng.stats().n < 5) {
      v.appendChild(el(`<div class="card cta"><p>${L('建议先做基础摸底卷，系统才知道该让你练什么。', 'Do the basics check first so the system knows what you need.')}</p><a class="btn-pri" href="#/paper/base0">${L('去做摸底卷', 'Go to the basics check')}</a>${first ? ` <a class="btn-sec" href="#/practice/${first}">${L('先随便练练', 'Practice anyway')}</a>` : ''}</div>`));
      return;
    }
    runSession(v, { topic, n: topic ? 6 : 8, mode: 'practice' });
  }
  function runSession(v, cfg) {
    const S = { i: 0, k: 0, seen: new Set(), log: [], before: snapshot(), lastTopic: null };
    const queue = cfg.items ? cfg.items.slice() : null;
    const total = queue ? queue.length : cfg.n;
    const label = cfg.mode === 'review' ? L('错题复习', 'Review') : cfg.topic ? tNameL(cfg.topic) : L('自由练习', 'Practice');
    const next = () => {
      if (S.i >= total) return summary();
      let it;
      if (queue) it = A.eng.item(queue[S.i]);
      else {
        const t = cfg.topic || pickSmartTopic(S.lastTopic) || A.topics[0].id;
        it = A.eng.pickItem(t, { exclude: S.seen, now: nowS() });
        if (!it && cfg.topic) { v.innerHTML = `<p class="empty">${L('这个知识点的题已经做完了。', 'No more items for this topic.')}</p>`; return; }
      }
      if (!it) return summary();
      S.seen.add(it.id); S.lastTopic = it.topic;
      renderQuestion(v, it, {
        mode: cfg.mode, feedback: true, progress: [S.i + 1, total], progressLabel: label,
        onAnswer: (res) => { logEvent('ans', Object.assign({ mode: cfg.mode, topic: it.topic }, res)); S.log.push([it, res]); if (res.ok) S.k++; S.i++; },
        onNext: next, nextLabel: S.i + 1 >= total ? L('看本组小结', 'See summary') : null,
      });
    };
    const summary = () => {
      const after = snapshot();
      const touched = [...new Set(S.log.map(([it]) => it.topic))];
      v.innerHTML = '';
      v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${L('本组小结', 'Set summary')}</h1>
        <p style="font-size:20px"><b>${S.k} / ${S.log.length}</b> ${L('答对', 'correct')}</p>
        <table class="data"><tr><th>${L('知识点', 'Topic')}</th><th class="num">${L('练前', 'Before')}</th><th class="num">${L('练后', 'After')}</th><th></th></tr>
        ${touched.map((t) => { const d = after[t] - S.before[t]; return `<tr><td>${tNameL(t)}</td><td class="num">${pct(S.before[t])}</td><td class="num"><b>${pct(after[t])}</b></td><td class="num" style="color:${d >= 0 ? 'var(--ok)' : 'var(--warn)'}">${d >= 0 ? '+' : ''}${Math.round(d * 100)}</td></tr>`; }).join('')}</table>
        <div class="qact"><a class="btn-pri" href="#/">${L('回到今日', 'Back to today')}</a>
          ${cfg.topic ? `<a class="btn-sec" href="#/practice/${cfg.topic}" id="again">${L('这个点再来一组', 'Another set on this topic')}</a>` : `<a class="btn-sec" href="#/practice" id="again">${L('再来一组', 'Another set')}</a>`}</div></div>
        <h2>${L('本组题目回看', 'Review this set')}</h2></div>`));
      const again = $('#again', v); if (again) again.addEventListener('click', (e) => { if (location.hash === again.getAttribute('href')) { e.preventDefault(); route(); } });
      const wrap = $('.qwrap', v);
      for (const [it, res] of S.log) wrap.appendChild(reviewItem(it, res));
    };
    next();
  }
  function pageReview(v, sub, rest) {
    if (sub === 'item' && rest && rest[0]) {
      const it = A.eng.item(decodeURIComponent(rest[0]));
      if (it) return runSession(v, { items: [it.id], mode: 'review' });
    }
    const due = A.eng.reviewDue(nowS());
    const pend = A.eng.reviewPending();
    if (!due.length) {
      const nextDue = pend.length ? Math.min(...pend.map((p) => p.due)) : null;
      v.appendChild(el(`<div class="card"><h1>${L('错题复习', 'Review')}</h1><p>${L('现在没有到期的错题。', 'Nothing is due right now.')}${nextDue ? ' ' + L(`下一道 ${fmtDate(nextDue)} 到期，共 ${pend.length} 道在排队。`, `Next one is due ${fmtDate(nextDue)}; ${pend.length} in the queue.`) : ''}</p>
        <a class="btn-pri" href="#/practice">${L('去自由练习', 'Go practice')}</a> <a class="btn-sec" href="#/mistakes">${L('看错题本', 'Mistake list')}</a></div>`));
      return;
    }
    runSession(v, { items: due.slice(0, 10), mode: 'review' });
  }


  // ---------------------------------------------------------------- 冲刺路线：测试卷（题少、先易后难、会/不会、组卷、专项；另有粗心陷阱卷和老师复习包原题）
  const PAPER_MIX = { C2: 2, C3: 3, C4: 3, C5: 4, C6: 2, C7: 2 };   // 摸底卷 16 题：各章权重最高的知识点各出一道最简单的题
  const SRC_PREF = { chowdhury: 0, original: 0.1 };
  const ST = { solid: ['稳了', 'Solid'], base: ['基础会', 'Basics OK'], gap: ['要补', 'Fix this'], unknown: ['未测', 'Not tested'] };
  const PAPER = {
    base0: { zh: '基础摸底卷', en: 'Basics check', d: ['16 道简单题，各章权重最高的知识点各一道，约 15 分钟。', '16 easy items, one for each of the highest-weight topics in every chapter, about 15 minutes.'] },
    base: { zh: '基础补分卷', en: 'Basic points paper', d: ['只出简单题，专补还没拿到的基础分，最多 10 道，约 12 分钟。', 'Easy items only, aimed at the basic points you are still missing; up to 10 items, about 12 minutes.'] },
    focus: { zh: '专项卷', en: 'Focus paper', d: ['一个知识点 5 道，由易到难，优先出还没做对的题。', 'Five items on one topic, easy to hard; items you have not got right come first.'] },
    care: { zh: '粗心陷阱卷', en: 'Careless-trap paper', d: ['8 道专门考看题仔细的题，优先出还没做对的，各种陷阱都出一点，约 12 分钟。', '8 items that test careful reading; the ones you have not got right come first, spread over the kinds of trap; about 12 minutes.'] },
    cho: { zh: '老师原题', en: 'Teacher’s own problems', d: ['Chowdhury 老师期末复习包和各章复习作业、练习卷里的题，每组最多 10 道，先易后难，优先出还没做对的。', 'Problems from Chowdhury’s final review packet and chapter reviews and practice sheets: up to 10 per set, easy first, items you have not got right first.'] },
    up: { zh: '提高卷', en: 'Step-up paper', d: ['基础稳了的知识点上中难题，8 道，约 16 分钟。', 'Medium-to-hard items on topics whose basics are solid; 8 items, about 16 minutes.'] },
  };
  const paperName = (kind, topic) => (PAPER[kind] ? L(PAPER[kind].zh, PAPER[kind].en) : esc(kind)) + (topic ? ' · ' + tNameL(topic) : '');
  const usable = (it) => it && !it.multi && !(it.flags || []).some((f) => f === 'broken' || f === 'answer-unsure') && !A.eng.state().flagged.has(it.id);
  const careItems = () => A.eng.items.filter((it) => it.care && CARE[it.care] && usable(it));
  const choItems = () => A.eng.items.filter((it) => it.src === 'chowdhury' && usable(it));
  function progressOf(its) {   // 一组题里做对过几道、还剩几道没做对
    const S = A.eng.state(); let ok = 0, seen = 0;
    for (const it of its) { const s = S.item[it.id]; if (s && s.seen) seen++; if (s && s.ok > 0) ok++; }
    return { n: its.length, ok, seen, todo: its.length - ok };
  }
  const careChecklist = () => `<div class="carebox"><b>${L('每道题都过一遍这 4 条', 'Run these 4 checks on every item')}</b><ol>${CARE_CHECK.map(([z, e]) => `<li>${L(z, e)}</li>`).join('')}</ol></div>`;
  function markLog() {   // 看完讲解后的“看懂了 / 还不会”：每题取最后一次
    const m = {};
    for (const e of A.events) if (e.kind === 'mark' && e.data && e.data.item) m[e.data.item] = { v: e.data.v, ts: e.cts || e.ts, topic: e.data.topic };
    return m;
  }
  function topicStatus(t, marks = markLog()) {
    const ans = A.eng.state().answers.filter((a) => a.topic === t);
    if (!ans.length) return 'unknown';
    const D = (a) => (A.eng.item(a.id) || {}).diff || 3;
    const easy = ans.filter((a) => D(a) <= 2), hard = ans.filter((a) => D(a) >= 3);
    const lastOk = Math.max(0, ...ans.filter((a) => a.ok).map((a) => a.ts));
    const noMark = Object.values(marks).some((m) => m.topic === t && m.v === 'no' && m.ts > lastOk);
    const easyOk = easy.some((a) => a.ok), hardOk = hard.some((a) => a.ok);
    const lastEasy = easy[easy.length - 1], lastHard = hard[hard.length - 1];
    if (noMark || (!easyOk && !hardOk) || (lastEasy && !lastEasy.ok)) return 'gap';
    if (lastHard && lastHard.ok) return 'solid';
    return 'base';
  }
  function statusAll() { const m = markLog(); return Object.fromEntries(A.topics.map((t) => [t.id, topicStatus(t.id, m)])); }
  // 选题：知识点 t 里难度在 [lo, hi] 的可用题，没做对过的才出；难度低的优先，没见过的优先，老师的题优先
  function pickPaperItem(t, ex, lo = 1, hi = 2) {
    const S = A.eng.state();
    const pool = (A.eng.byTopic[t] || []).filter((it) => usable(it) && !ex.has(it.id) && it.diff >= lo && it.diff <= hi && !((S.item[it.id] || {}).ok > 0));
    pool.sort((a, b) => (a.diff - b.diff) || (((S.item[a.id] || {}).seen ? 1 : 0) - ((S.item[b.id] || {}).seen ? 1 : 0)) || ((SRC_PREF[a.src] ?? 0.3) - (SRC_PREF[b.src] ?? 0.3)) || a.id.localeCompare(b.id));
    return pool[0] || null;
  }
  function buildPaper(kind, topic) {
    const ex = new Set(), items = [];
    const add = (it) => { if (it) { items.push(it.id); ex.add(it.id); } return !!it; };
    const W = (t) => (A.T[t] ? A.T[t].w : 0);
    const S = A.eng.state(), okd = (it) => ((S.item[it.id] || {}).ok > 0 ? 1 : 0), seen = (it) => ((S.item[it.id] || {}).seen ? 1 : 0);
    const byDiff = (a, b) => (a.diff - b.diff) || (seen(a) - seen(b)) || a.id.localeCompare(b.id, undefined, { numeric: true });
    if (kind === 'base0') {
      let short = 0;
      for (const g of A.groups) {
        const ts = A.topics.filter((t) => t.grp === g.id).sort((a, b) => b.w - a.w);
        let need = PAPER_MIX[g.id] || 1;
        for (const t of ts) { if (!need) break; if (add(pickPaperItem(t.id, ex, 1, 2) || pickPaperItem(t.id, ex, 1, 3))) need--; }
        for (const t of ts) { if (!need) break; if (add(pickPaperItem(t.id, ex, 1, 2))) need--; }   // 这一章有知识点没有简单题：同章其他知识点多出一道
        short += need;
      }
      // 某一章的简单题不够：按期末权重从其他章补，尽量凑满 16 道
      for (const t of A.topics.slice().sort((a, b) => b.w - a.w)) { if (short <= 0) break; if (add(pickPaperItem(t.id, ex, 1, 2))) short--; }
    } else if (kind === 'base') {
      const st = statusAll();
      const ts = A.topics.map((t) => t.id).filter((t) => st[t] === 'gap' || st[t] === 'unknown')
        .sort((a, b) => ((st[b] === 'gap') - (st[a] === 'gap')) || (W(b) - W(a)));
      for (const t of ts) { if (items.length >= 10) break; add(pickPaperItem(t, ex, 1, 2)); }
      for (const t of ts.filter((x) => st[x] === 'gap')) { if (items.length >= 10) break; add(pickPaperItem(t, ex, 1, 2)); }
    } else if (kind === 'focus') {
      for (const [lo, hi] of [[1, 2], [1, 2], [3, 3], [3, 3], [4, 5]]) add(pickPaperItem(topic, ex, lo, hi) || pickPaperItem(topic, ex, Math.max(1, lo - 1), hi + 1));
      for (let k = items.length; k < 5; k++) if (!add(pickPaperItem(topic, ex, 1, 5))) break;   // 某个难度段没题：用这个知识点剩下的题补到 5 道
      // 没做对过的题不够 5 道：用做对过的题补满（先补难的），保证专项卷有 5 道可练
      const redo = (A.eng.byTopic[topic] || []).filter((it) => usable(it) && !ex.has(it.id)).sort((a, b) => (b.diff - a.diff) || a.id.localeCompare(b.id));
      for (const it of redo) { if (items.length >= 5) break; add(it); }
      items.sort((a, b) => byDiff(A.eng.item(a), A.eng.item(b)));
    } else if (kind === 'up') {
      const st = statusAll();
      const ts = A.topics.map((t) => t.id).filter((t) => st[t] === 'base' || st[t] === 'solid')
        .sort((a, b) => ((st[a] === 'base') ? 0 : 1) - ((st[b] === 'base') ? 0 : 1) || (W(b) * (1 - A.eng.est(b).mastery)) - (W(a) * (1 - A.eng.est(a).mastery)));
      for (const t of ts) { if (items.length >= 8) break; add(pickPaperItem(t, ex, 3, 4)); }
    } else if (kind === 'care') {
      // 粗心陷阱卷：8 道带 care 标签的题。先在还没做对的题里各种类型轮流取（同类型里先易后难）；不够 8 道再用做对过的补
      const pool = careItems();
      const lists = (f) => Object.keys(CARE).map((c) => pool.filter((it) => it.care === c && f(it)).sort(byDiff)).filter((l) => l.length);
      const rr = (ls) => { for (let r = 0; items.length < 8 && ls.some((l) => l[r]); r++) for (const l of ls) if (l[r] && items.length < 8) add(l[r]); };
      rr(lists((it) => !okd(it)));
      if (items.length < 8) rr(lists((it) => okd(it)));
    } else if (kind === 'cho') {
      // 老师复习包原题：每组 10 道，没做对过的先出（都做对了就从头再来），组内按难度从易到难
      const pool = choItems().sort((a, b) => (okd(a) - okd(b)) || byDiff(a, b)).slice(0, 10);
      pool.sort(byDiff).forEach(add);
    }
    return { id: rid(), kind, topic: topic || null, items, i: 0, recs: {}, t0: nowS() };
  }
  // 下一步建议：摸底 → 有“要补 / 未测”就出补分卷 → 粗心陷阱卷 → 老师复习包原题 → 提高卷
  function nextPaper(st = statusAll()) {
    if (!(A.kv.papers || []).some((x) => x.kind === 'base0')) return 'base0';
    if (A.topics.some((t) => st[t.id] === 'gap' || st[t.id] === 'unknown') && buildPaper('base').items.length) return 'base';
    if (progressOf(careItems()).todo) return 'care';
    if (progressOf(choItems()).todo) return 'cho';
    return 'up';
  }
  // 一张卷已经答完、但还没记进“做过的卷”（答完最后一题后直接关了页面）：补上结算
  const paperLoose = () => { const c = A.kv['paper-current']; return c && c.items && c.items.length && c.i >= c.items.length ? c : null; };
  function pagePaper(v, kind, rest) {
    const loose = paperLoose();
    if (loose) return void paperSave(loose).then((res) => paperResult(v, res));
    const cur = A.kv['paper-current'];
    if (cur && cur.items && cur.i < cur.items.length) return paperRun(v, cur);
    if (kind === 'last' && (A.kv.papers || []).length) return paperResult(v, A.kv.papers[A.kv.papers.length - 1]);
    if (kind && PAPER[kind]) {
      const topic = kind === 'focus' ? decodeURIComponent((rest && rest[0]) || '') : null;
      if (kind === 'focus' && !A.T[topic]) { location.hash = '#/paper'; return; }
      const pp = buildPaper(kind, topic);
      if (!pp.items.length) {
        const why = !(kind === 'focus' ? (A.eng.byTopic[topic] || []) : kind === 'care' ? careItems() : kind === 'cho' ? choItems() : A.eng.items).length
          ? L('题库里还没有这类题。', 'The bank has no items of this kind yet.')
          : kind === 'up' ? L('提高卷只在基础已经会的知识点上出题；先做摸底卷和补分卷。', 'The step-up paper only uses topics whose basics you have; do the basics check and a basic points paper first.')
            : L('这张卷暂时组不出来：相关的题你都做对过了。', 'Nothing to put on this paper: you have already answered these items correctly.');
        v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${paperName(kind, topic)}</h1><p>${why}</p><a class="btn-pri" href="#/paper">${L('回到测试卷', 'Back to papers')}</a></div></div>`)); return;
      }
      const tok = routeSeq;
      v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${paperName(kind, topic)}</h1>
        <p>${L(PAPER[kind].d[0], PAPER[kind].d[1])} ${L(`本卷 ${pp.items.length} 题。`, `${pp.items.length} items.`)}</p>
        ${kind === 'care' ? `<p>${L('这些题的难点不在方法，而在看清题目。做的时候把题目要的量写在草稿纸上，写完答案再对一遍。', 'The hard part of these items is reading the question, not the method. Write down what is asked on your scratch paper, and check it again once you have an answer.')}</p>${careChecklist()}<p class="small" id="caresheet" hidden></p>` : ''}
        <ul><li><b>${L('会做就作答；不会就点“不会”，不要猜。', 'If you can do it, answer; if not, tap “I don’t know”. Don’t guess.')}</b> ${L('系统靠这个判断哪里要补。', 'That is how the system knows what to fix.')}</li>
        <li>${L('每题答完马上告诉你对错和正确答案。交卷后集中讲错题和不会的题，每题看完标“看懂了 / 还不会”。', 'After each item you see right or wrong and the answer. After the paper the missed and skipped items are explained together, and you mark each “Got it” or “Still stuck”.')}</li>
        <li>${L('可以随时离开，下次接着做。', 'You can leave any time and resume later.')}</li></ul>
        <button class="btn-pri btn-big" id="go">${L('开始', 'Begin')}</button> <a class="btn-sec" href="#/paper">${L('换一张', 'Pick another')}</a></div></div>`));
      $('#go', v).addEventListener('click', async () => { await kvSet('paper-current', pp); logEvent('paper', { action: 'start', kind, topic: pp.topic, n: pp.items.length }); v.innerHTML = ''; paperRun(v, pp); });
      if (kind === 'care') careSheetLink(tok, $('#caresheet', v));
      return;
    }
    paperHub(v);
  }
  // 公式卡里有“care”这一份（看题和检查的清单）时，在粗心陷阱卷的说明和结果页给出链接
  function careSheetLink(tok, node) {
    if (!node) return;
    loadSheetIndex().then((idx) => {
      const s = idx.find((x) => x.id === 'care');
      if (tok !== routeSeq || !s || !node.isConnected) return;
      node.innerHTML = `${L('完整的清单见公式卡：', 'The full checklist is on the formula card: ')}<a href="#/sheets/care">${sheetName(s)}</a>`; node.hidden = false;
    });
  }
  function statusChips(st) {
    const cnt = { solid: 0, base: 0, gap: 0, unknown: 0 };
    for (const t of A.topics) cnt[st[t.id]]++;
    return `<div class="pstat">${Object.keys(cnt).map((k) => `<span class="ps ps-${k}"><b>${cnt[k]}</b> ${L(ST[k][0], ST[k][1])}</span>`).join('')}</div>`;
  }
  function paperHub(v) {
    const st = statusAll(), nk = nextPaper(st);
    const hist = (A.kv.papers || []).slice().reverse();
    const gaps = A.topics.filter((t) => st[t.id] === 'gap').sort((a, b) => b.w - a.w);
    const cp = progressOf(careItems()), tp = progressOf(choItems());
    const row = (kind, extra, label) => `<li class="task"><span class="ic">${kind === nk ? '→' : '·'}</span><div class="bd"><b>${paperName(kind)}</b><span class="small">${L(PAPER[kind].d[0], PAPER[kind].d[1])}${extra ? ' ' + extra : ''}</span></div>
      <a class="btn-sec" href="#/paper/${kind}">${label || L('开始', 'Start')}</a></li>`;
    v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${L('测试卷', 'Test papers')}</h1>
      <p class="muted">${L('先拿基础分，再练看题仔细，最后做难题：摸底卷 → 基础补分卷 / 专项卷 → 粗心陷阱卷 → 老师原题 → 提高卷。每张卷都按你最新的作答现组。', 'Basic points first, then careful reading, hard items last: basics check → basic points paper / focus papers → careless-trap paper → teacher’s own problems → step-up paper. Each paper is assembled from your latest answers.')}</p>
      ${statusChips(st)}
      <p><a class="btn-pri btn-big" href="#/paper/${nk}">${L('下一张：', 'Next: ')}${paperName(nk)}</a></p>
      <p class="small muted">${L(PAPER[nk].d[0], PAPER[nk].d[1])}</p></div>
      ${gaps.length ? `<h2>${L('专项卷（要补的知识点，按期末权重排）', 'Focus papers (topics to fix, by exam weight)')}</h2><ul class="tasks">${gaps.slice(0, 8).map((t) => `<li class="task"><span class="ic">!</span><div class="bd"><b>${tNameL(t.id)}</b><span class="small">${L(`期末权重 ${Math.round(t.w * 100)}%`, `exam weight ${Math.round(t.w * 100)}%`)}</span></div>
        <a class="btn-pri" href="#/paper/focus/${t.id}">${L('专项 5 题', '5 items')}</a></li>`).join('')}</ul>` : ''}
      <h2>${L('全部卷种', 'All papers')}</h2>
      <ul class="tasks" id="paper-kinds">${row('base0', '', hist.some((x) => x.kind === 'base0') ? L('换题再做', 'New items') : null)}${row('base')}
        ${row('care', L(`已做对 ${cp.ok}/${cp.n}。`, `${cp.ok}/${cp.n} correct so far.`))}${row('cho', L(`已做对 ${tp.ok}/${tp.n}。`, `${tp.ok}/${tp.n} correct so far.`))}${row('up')}</ul>
      <p class="small muted" style="margin-top:8px">${L('其他知识点的专项卷：在', 'Focus papers for other topics: tap a topic on the ')}<a href="#/units">${L('章节复习', 'chapter review')}</a>${L('或', ' or the ')}<a href="#/map">${L('知识地图', 'skill map')}</a>${L('里点知识点。', '.')}</p>
      ${hist.length ? `<h2>${L('做过的卷', 'Papers done')}</h2><div class="tblwrap"><table class="data">${hist.map((x, i) => `<tr><td>${fmtDate(x.ts)}</td><td>${paperName(x.kind, x.topic)}</td><td class="num"><b>${x.k}/${x.n}</b></td><td class="num">${L(`不会 ${x.skip}`, `skipped ${x.skip}`)}</td><td>${i === 0 ? `<a href="#/paper/last">${L('看讲解', 'Review')}</a>` : ''}</td></tr>`).join('')}</table></div>` : ''}</div>`));
  }
  function paperRun(v, pp) {
    v.innerHTML = '';
    if (pp.i >= pp.items.length) return paperFinish(v, pp);
    const it = A.eng.item(pp.items[pp.i]);
    if (!it) { pp.i++; return paperRun(v, pp); }
    const last = pp.i + 1 >= pp.items.length;
    let saved = null;   // 最后一题答完就结算（这时还停在反馈上）
    renderQuestion(v, it, {
      mode: 'paper', feedback: 'brief', progress: [pp.i + 1, pp.items.length], progressLabel: paperName(pp.kind, pp.topic),
      extraHead: `<a href="#/" class="small">${L('暂停，稍后继续', 'Pause and resume later')}</a> · <a href="#/browse/${it.topic}/0" class="small">${L('先翻看这个知识点的题和讲解', 'Browse this topic with solutions')}</a>`,
      onAnswer: (res) => {
        logEvent('ans', Object.assign({ mode: 'paper', paper: pp.kind, topic: it.topic }, res));
        pp.recs[it.id] = { ok: res.ok, skip: res.skip, choice: res.choice }; pp.i++;
        if (pp.i >= pp.items.length) saved = paperSave(pp); else kvSet('paper-current', pp);
      },
      onNext: () => { if (saved) saved.then((res) => paperResult(v, res)); else paperRun(v, pp); },
      nextLabel: last ? L('看本卷结果 →', 'See the result →') : null,
    });
  }
  // 结算一张答完的卷：记进“做过的卷”，清掉进行中的卷。同一张卷只记一次
  async function paperSave(pp) {
    const done = (A.kv.papers || []).find((x) => x.id === pp.id);
    if (done) { if (A.kv['paper-current']) await kvSet('paper-current', null); return done; }
    const recs = Object.values(pp.recs);
    const res = { id: pp.id, kind: pp.kind, topic: pp.topic, items: pp.items, recs: pp.recs, ts: nowS(), n: recs.length, k: recs.filter((r) => r.ok).length, skip: recs.filter((r) => r.skip).length };
    A.kv['paper-current'] = null;   // 下面几步之间页面就可能被重新渲染，先在本机清掉
    // 另一台设备或另一个标签页可能刚记过别的卷：先取服务器上最新的“做过的卷”，按 id 合并，免得后交的盖掉先交的；取不到（断网）就用本机的
    let mine = A.kv.papers || [];
    try {
      const theirs = ((await api('api/state')).kv || {}).papers || [];
      const ids = new Set(mine.map((x) => x.id));
      mine = mine.concat(theirs.filter((x) => x && !ids.has(x.id))).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    } catch (e) { /* 断网：用本机的列表 */ }
    const dup = mine.find((x) => x.id === pp.id);   // 这张卷已经在别处结算过
    if (dup) { A.kv.papers = mine; await kvSet('paper-current', null); return dup; }
    const hist = mine.concat([res]).slice(-30);
    await kvSet('papers', hist); await kvSet('paper-current', null);
    logEvent('paper', { action: 'done', kind: pp.kind, topic: pp.topic, n: res.n, k: res.k, skip: res.skip });
    return res;
  }
  async function paperFinish(v, pp) { paperResult(v, await paperSave(pp)); }
  function paperResult(v, res) {
    v.innerHTML = '';
    const tok = routeSeq;
    const st = statusAll(), nk = nextPaper(st);
    const items = res.items.map((id) => A.eng.item(id)).filter(Boolean);
    const miss = items.filter((it) => !(res.recs[it.id] || {}).ok);
    const ok = items.filter((it) => (res.recs[it.id] || {}).ok);
    const missTopics = [...new Set(miss.map((it) => it.topic))].filter((t) => A.T[t]).sort((a, b) => A.T[b].w - A.T[a].w);
    const easy = items.filter((it) => it.diff <= 2), easyOk = easy.filter((it) => (res.recs[it.id] || {}).ok).length;
    const isCare = res.kind === 'care';
    const wrap = el(`<div class="qwrap"><div class="card"><h1>${paperName(res.kind, res.topic)} · ${L('结果', 'result')}</h1>
      <p style="font-size:20px"><b>${res.k} / ${res.n}</b> ${L('答对', 'correct')} · ${L(`不会 ${res.skip} 题`, `${res.skip} skipped`)}${easy.length ? ` · ${L(`简单题 ${easyOk}/${easy.length}`, `easy items ${easyOk}/${easy.length}`)}` : ''}</p>
      ${statusChips(st)}
      ${isCare ? `${careChecklist()}<p class="small" id="caresheet" hidden></p>` : ''}
      <h3>${L('接下来（按顺序）', 'Next, in order')}</h3>
      <ol class="nexts">
        ${miss.length ? `<li>${L('看下面错题和不会的题的讲解，重点看“易错”和“10 秒检查”，每题标“看懂了 / 还不会”。', 'Read the explanations below for the missed and skipped items, especially “Trap” and “10-second check”, and mark each “Got it” or “Still stuck”.')}</li>` : `<li>${L('这张卷全对。', 'Everything on this paper was correct.')}</li>`}
        ${!isCare && missTopics.length && !A.readOnly ? `<li>${L('错得多的知识点做专项卷：', 'Focus papers for the topics you missed: ')}${missTopics.slice(0, 2).map((t) => `<a class="btn-sec small" href="#/paper/focus/${t}">${tNameL(t)}</a>`).join(' ')}</li>` : ''}
        ${A.readOnly ? '' : `<li><a class="btn-sec" href="#/paper/${nk}">${L('下一张：', 'Next: ')}${paperName(nk)}</a></li>`}
      </ol></div></div>`);
    v.appendChild(wrap);
    if (isCare) careSheetLink(tok, $('#caresheet', wrap));
    if (miss.length) {
      wrap.appendChild(el(`<h2>${isCare ? L('错在哪一类（看讲解，标会 / 不会）', 'Where it went wrong (read, then mark)') : L('错题和不会的题（看讲解，标会 / 不会）', 'Missed and skipped (read, then mark)')}</h2>`));
      const marks = markLog();
      const missBox = (it, showCare) => {
        const box = el(`<div class="pmiss"></div>`);
        box.appendChild(reviewItem(it, res.recs[it.id]));
        if (showCare && it.care && CARE[it.care]) box.appendChild(el(`<p class="care-note small"><span class="pill">${L('看题陷阱', 'Reading trap')}</span> <b>${L(CARE[it.care][0], CARE[it.care][1])}</b>${L('：', ': ')}${L(CARE[it.care][2], CARE[it.care][3])}</p>`));
        const m = marks[it.id];
        const row = el(`<div class="pmark"><span class="small muted">${L('看完讲解后：', 'After reading:')}</span>
          <button type="button" class="btn-sec small${m && m.v === 'got' ? ' on' : ''}" data-v="got">✓ ${L('看懂了', 'Got it')}</button>
          <button type="button" class="btn-sec small${m && m.v === 'no' ? ' on' : ''}" data-v="no">✗ ${L('还不会', 'Still stuck')}</button></div>`);
        if (A.readOnly) $$('button[data-v]', row).forEach((b) => (b.disabled = true));
        $$('button[data-v]', row).forEach((b) => b.addEventListener('click', () => {
          logEvent('mark', { item: it.id, topic: it.topic, v: b.dataset.v, paper: res.kind });
          $$('button[data-v]', row).forEach((x) => x.classList.toggle('on', x === b));
        }));
        box.appendChild(row);
        return box;
      };
      if (isCare) {
        // 粗心陷阱卷：错题按陷阱类型分组，每类一行说明
        for (const c of Object.keys(CARE)) {
          const its = miss.filter((it) => it.care === c);
          if (!its.length) continue;
          const sec = el(`<section class="care-grp" data-care="${c}"><h3>${L(CARE[c][0], CARE[c][1])} <span class="pill">${L(`${its.length} 题`, `${its.length} item${its.length > 1 ? 's' : ''}`)}</span></h3><p class="small muted">${L(CARE[c][2], CARE[c][3])}</p></section>`);
          for (const it of its) sec.appendChild(missBox(it, false));
          wrap.appendChild(sec);
        }
        for (const it of miss.filter((x) => !CARE[x.care])) wrap.appendChild(missBox(it, false));
      } else for (const it of miss) wrap.appendChild(missBox(it, true));
      const first = $('details.rv', wrap); if (first) first.open = true;
    }
    if (ok.length) {
      const dd = el(`<details class="okfold"><summary>${L(`答对的 ${ok.length} 题（点开回看）`, `${ok.length} correct (tap to review)`)}</summary></details>`);
      for (const it of ok) dd.appendChild(reviewItem(it, res.recs[it.id]));
      wrap.appendChild(dd);
    }
  }

  // ---------------------------------------------------------------- 公式卡与章节复习
  // 公式卡：content/sheets/index.json 列出有哪几份，每份是 content/sheets/<id>.html（.fsheet 结构，样式在 web/sheets.css）。
  // 页面完全由 index.json 驱动：有哪份就出哪个标签；一份都没有时只给老师发的公式表 PDF。
  let sheetIndex = null;
  async function loadSheetIndex() {
    if (sheetIndex) return sheetIndex;
    let idx = [];
    try { const r = await fetch('content/sheets/index.json', { credentials: 'same-origin', cache: 'no-cache' }); if (r.ok) idx = await r.json(); } catch (e) { /* 没有或写坏了：当作还没有公式卡 */ }
    idx = Array.isArray(idx) ? idx.filter((s) => s && typeof s.id === 'string' && /^[A-Za-z0-9_-]+$/.test(s.id)) : [];
    if (idx.length) sheetIndex = idx;   // 空的不缓存：内容补上后不用重新登录就能看到
    return idx;
  }
  const sheetName = (s) => L(esc(s.zh || s.en || s.id), esc(s.en || s.zh || s.id));
  const teacherSheets = () => `${L('老师发的公式表（PDF）：', 'The teacher’s formula sheets (PDF): ')}<a href="${resUrl(F_DER)}" target="_blank" rel="noopener">${L('求导公式', 'differentiation')}</a> · <a href="${resUrl(F_INT)}" target="_blank" rel="noopener">${L('积分公式', 'integration')}</a>`;
  async function pageSheets(v, which, rest) {
    const tok = routeSeq;
    document.title = 'AP Calculus BC · ' + tr('公式卡', 'Formula cards');
    const idx = await loadSheetIndex();
    if (tok !== routeSeq) return;
    if (!idx.length) {
      v.appendChild(el(`<div><h1>${L('公式卡', 'Formula cards')}</h1><div class="card"><p>${L('站内的公式卡还在准备，可以先看老师发的公式表。', 'The on-site formula cards are not ready yet; use the teacher’s formula sheets for now.')}</p><p style="margin:0">${teacherSheets()}</p></div></div>`));
      return;
    }
    const sh = idx.find((s) => s.id === which) || idx[0];
    const parts = Array.isArray(sh.parts) ? sh.parts : [], boxes = Array.isArray(sh.boxes) ? sh.boxes : [];
    const safeHref = (u) => (typeof u === 'string' && /^(\/|https?:)/.test(u) ? esc(u) : '');
    const pr = (lg, lab) => {
      const p = sh.print && sh.print[lg]; if (!p) return '';
      const a = [safeHref(p.html) ? `<a href="${safeHref(p.html)}" target="_blank" rel="noopener">${L('网页', 'web page')}</a>` : '', safeHref(p.pdf) ? `<a href="${safeHref(p.pdf)}" target="_blank" rel="noopener">PDF</a>` : ''].filter(Boolean);
      return a.length ? `<span>${lab}：${a.join('')}</span>` : '';
    };
    const prs = pr('zh', '中文') + ' ' + pr('en', 'English');
    const toc = boxes.length ? `<div class="fs-toc">${(parts.length ? parts : [null]).map((p, i) => `${parts.length > 1 ? `<span class="fs-toc-part">${L(esc(p.zh || ''), esc(p.en || p.zh || ''))}</span>` : ''}${boxes.filter((b) => !parts.length || (b.part || 1) === i + 1).map((b) => `<button type="button" data-box="${esc(b.id)}"><b>${esc(b.n ?? '')}</b>${L(esc(b.zh || ''), esc(b.en || b.zh || ''))}</button>`).join('')}`).join('')}</div>` : '';
    const head = el(`<div><h1>${L('公式卡', 'Formula cards')}</h1>
      <p class="muted" style="margin:0">${L('AP Calculus 考试不发公式表，这些都要记住。用这些卡片复习，也可以把卡片盖住，自己默写一遍再对照。', 'There is no formula sheet on the AP Calculus exam, so all of these have to be known. Use the cards to review, or cover a card, write the formulas out from memory and compare.')}</p>
      <nav class="fs-tabs" aria-label="formula sheets">${idx.map((s) => `<a href="#/sheets/${s.id}" class="${s.id === sh.id ? 'on' : ''}">${sheetName(s)}</a>`).join('')}</nav>
      ${sh.desc ? `<p class="small" style="margin:0">${L(esc(sh.desc.zh || ''), esc(sh.desc.en || sh.desc.zh || ''))}</p>` : ''}
      ${toc}
      <p class="fs-print">${prs.trim() ? `${L('打印版', 'Printable')}　${prs} · ` : ''}${teacherSheets()}</p>
      ${sh.bilingual === false ? `<p class="small muted en">This sheet is in Chinese only.</p>` : ''}
      <div id="fsbody"><p class="muted">${L('加载中…', 'Loading…')}</p></div></div>`);
    v.appendChild(head);
    const body = $('#fsbody', head);
    let htmlText = null;
    try { const r = await fetch(`content/sheets/${encodeURIComponent(sh.id)}.html`, { credentials: 'same-origin', cache: 'no-cache' }); if (r.ok) htmlText = await r.text(); } catch (e) { /* */ }
    if (tok !== routeSeq) return;
    if (!htmlText) { body.innerHTML = `<p class="empty">${L('这份公式卡没加载出来。', 'This set of cards did not load.')} <button type="button" class="btn-sec small" id="fsretry">${L('重新加载', 'Reload')}</button></p>`; $('#fsretry', body).addEventListener('click', route); return; }
    body.innerHTML = htmlText;
    const jump = (id) => { const b = document.getElementById(id); if (!b) return; b.scrollIntoView({ behavior: 'smooth', block: 'start' }); $$('.fs-hit', body).forEach((x) => x.classList.remove('fs-hit')); b.classList.add('fs-hit'); setTimeout(() => b.classList.remove('fs-hit'), 1600); };
    $$('[data-box]', head).forEach((b) => b.addEventListener('click', () => jump(b.dataset.box)));
    await typeset(body);
    if (rest && rest[0] && tok === routeSeq) jump(`fs-${sh.id}-b${rest[0]}`);
  }

  // 章节复习：每章一张卡，按“公式卡 → 各知识点的专项卷 → 老师发的练习”排好。章和知识点来自 topics.json，公式卡和 PDF 的对应关系在 CHAPTERS。
  const chNum = (g) => (g.id === 'C7' ? '7–8' : String(g.ch ?? g.id));   // C7 组含第 8 章的 8.1 弧长
  const chName = (g) => (g.id === 'C7' ? L('第 7、8 章', 'Ch. 7–8') : L(`第 ${esc(g.ch ?? g.id)} 章`, `Ch. ${esc(g.ch ?? g.id)}`));
  async function pageUnits(v, which) {
    const tok = routeSeq;
    document.title = 'AP Calculus BC · ' + tr('章节复习', 'Chapter review');
    const idx = await loadSheetIndex();
    if (tok !== routeSeq) return;
    const have = Object.fromEntries(idx.map((s) => [s.id, s]));
    const cur = A.kv['paper-current'], curOn = !!(cur && cur.items && cur.i < cur.items.length);
    v.appendChild(el(`<div><h1>${L('章节复习', 'Chapter review')}</h1>
      <p class="muted" style="margin:0 0 4px">${L('期末考 Stewart 第 2–8 章里上过的小节。每章按这个顺序过一遍：公式卡 → 各知识点的专项卷（5 题，由易到难）→ 老师发的练习。积分部分（第 5 章起）多花时间。', 'The final covers the sections taught from Stewart chapters 2–8. Go through each chapter in this order: formula cards → a focus paper per topic (5 items, easy to hard) → the teacher’s practice. Spend more of your time on integration (chapter 5 onward).')}</p>
      ${curOn && !A.readOnly ? `<p class="note">${L('有一张没做完的卷子，点专项卷会先接着做它。', 'A paper is in progress; opening a focus paper resumes it first.')} <a href="#/paper">${L('继续做', 'Resume')}</a></p>` : ''}</div>`));
    for (const g of A.groups) {
      const C = CHAPTERS[g.id] || { sheets: [], d: null, pdfs: [] };
      const es = A.topics.filter((t) => t.grp === g.id).map((t) => A.eng.est(t.id));
      const none = es.every((e) => e.level === 'unknown'), avg = es.reduce((a, e) => a + e.mastery, 0) / (es.length || 1);
      const sheets = C.sheets.filter((id) => have[id]);
      const card = el(`<div class="card unit-card" id="unit-${g.id}">
        <h2>${chName(g)} · ${gName(g.id)} <span class="pill">${none ? L('还没作答', 'no answers yet') : L('掌握度', 'mastery') + ' ' + pct(avg)}</span></h2>
        ${C.d ? `<p class="muted" style="margin:0">${L(C.d[0], C.d[1])}</p>` : ''}
        <ul class="unit-rows">
          <li><span class="ic">1</span><div class="bd"><b>${L('公式卡', 'Formula cards')}</b>
            <div class="acts">${sheets.length ? sheets.map((id) => `<a class="btn-pri" data-sheet="${id}" href="#/sheets/${id}">${sheetName(have[id])}</a>`).join('') : `<span class="small muted">${L('这一章的站内公式卡还在准备。', 'The on-site cards for this chapter are not ready yet.')}</span>`}</div></div></li>
          <li><span class="ic">2</span><div class="bd"><b>${L('知识点和专项卷', 'Topics and focus papers')}</b>
            <span class="small">${L('每个知识点 5 道题，由易到难；优先出还没做对的题。', 'Five items per topic, easy to hard; items you have not got right come first.')}</span>
            <ul class="ch-topics">${es.map((e) => `<li data-topic="${e.id}"><span class="nm"><span class="lv-${e.level}" style="color:var(--lv)">■</span> ${tNameL(e.id)}${A.T[e.id].ced ? ` <span class="small muted">§${esc(A.T[e.id].ced)}</span>` : ''}</span>
              <span class="ms small">${mPct(e)}${e.n ? ` · ${e.k}/${e.n}` : ''}</span>
              ${A.readOnly ? '' : e.items ? `<a class="btn-sec small" href="#/paper/focus/${e.id}">${L('专项 5 题', '5 items')}</a>` : `<span class="small muted">${L('暂无题', 'no items yet')}</span>`}</li>`).join('')}</ul></div></li>
          ${C.pdfs.length ? `<li><span class="ic">3</span><div class="bd"><b>${L('老师发的练习', 'The teacher’s practice')}</b>
            <span class="small">${L('PDF，在新标签页打开。先自己做，再对答案。', 'PDFs, opened in a new tab. Work the problems first, then check the answers.')}</span>
            <ul class="ch-pdfs">${C.pdfs.map(([f, zh, en]) => `<li><a target="_blank" rel="noopener" href="${resUrl(f)}">${L(zh, en)}</a></li>`).join('')}</ul></div></li>` : ''}
        </ul></div>`);
      v.appendChild(card);
    }
    if (which && A.G[which]) { const c = document.getElementById('unit-' + which); if (c) setTimeout(() => { if (tok === routeSeq) c.scrollIntoView({ block: 'start' }); }, 30); }
  }

  // ---------------------------------------------------------------- 知识地图页
  function pageMap(v) {
    const pr = A.eng.priorities(nowS());
    const rank = Object.fromEntries(pr.map((p, i) => [p.id, i + 1]));
    document.title = 'AP Calculus BC · ' + tr('知识地图', 'Skill map');
    v.appendChild(el(`<h1>${L('知识地图', 'Skill map')}</h1>`));
    v.appendChild(masteryMap());
    if (!A.readOnly) v.appendChild(el(`<p class="small muted" style="margin-top:10px">${L('点任一格子，做这个知识点的专项卷（5 题，由易到难）。', 'Tap any tile for a focus paper on that topic (5 items, easy to hard).')}</p>`));
    v.appendChild(el(`<h2>${L('全部知识点（按建议优先级）', 'All topics (by suggested priority)')}</h2>`));
    const tb = el(`<table class="data"><thead><tr><th>#</th><th>${L('知识点', 'Topic')}</th><th>${L('教材小节', 'Section')}</th><th class="num">${L('掌握度', 'Mastery')}</th><th class="num">${L('作答', 'Answered')}</th><th class="num">${L('期末权重', 'Weight')}</th><th class="num">${L('题库', 'Bank')}</th><th></th></tr></thead><tbody></tbody></table>`);
    for (const p of pr) {
      tb.tBodies[0].appendChild(el(`<tr><td>${rank[p.id]}</td><td><span class="lv-${p.level}" style="color:var(--lv)">■</span> ${tNameL(p.id)}</td><td class="small">${esc(A.T[p.id].ced || '')}</td>
        <td class="num">${mPct(p)}</td><td class="num">${p.k}/${p.n}</td><td class="num">${Math.round(p.w * 100)}%</td><td class="num">${p.items}</td>
        <td>${A.readOnly || !p.items ? '' : `<a href="#/paper/focus/${p.id}">${L('专项', 'Focus')}</a> · <a href="#/practice/${p.id}">${L('练', 'Practice')}</a>`}</td></tr>`));
    }
    v.appendChild(el(`<div style="overflow-x:auto"></div>`)).appendChild(tb);
  }

  // ---------------------------------------------------------------- 模拟期末
  function pageMock(v, sub) {
    const cur = A.kv['mock-current'];
    if (cur && !cur.submitted) return mockRun(v, cur);
    if (sub === 'last' && A.kv['mock-last']) return mockResult(v, A.kv['mock-last']);
    const st = A.eng.stats();
    const mix = A.groups.filter((g) => Engine.MOCK_MIX[g.id]).map((g) => [g, Engine.MOCK_MIX[g.id]]);
    document.title = 'AP Calculus BC · ' + tr('模拟期末', 'Mock final');
    v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${L('模拟期末', 'Mock final')}</h1>
      <ul><li>${L(`${MOCK_N} 道选择题，限时 ${MOCK_MIN} 分钟（每题 2 分钟，和 AP 考试不用计算器部分的节奏一样）。建议 12/16 或 12/17 找一整段时间做。`, `${MOCK_N} multiple-choice items in ${MOCK_MIN} minutes (2 minutes per item, the pace of the AP no-calculator section). Best done in one sitting on 12/16 or 12/17.`)}</li>
      <li>${L(`题目按章配比：${mix.map(([g, n]) => `${esc(g.zh)} ${n}`).join('、')}。优先出你没做过的题。`, `Mix by chapter: ${mix.map(([g, n]) => `${esc(g.en)} ${n}`).join(', ')}. Unseen items first.`)}</li>
      <li>${L('可以跳题、标记、回头改。时间到自动交卷。按真实考试来，做的时候不显示对错；交卷后每题都有对错、正确答案和讲解，还有分章得分。', 'Skip, flag and come back freely. It submits automatically when time runs out. As in the real exam, nothing is marked right or wrong while you work; after you submit, every item shows right or wrong, the answer and its explanation, with a score per chapter.')}</li>
      <li>${L('大题（FRQ）在“大题”页单独练。', 'Practice FRQs separately on the FRQs page.')}</li></ul>
      ${A.eng.items.length ? `<button class="btn-pri btn-big" id="go">${L('开始计时', 'Start the clock')}</button>` : `<p class="note">${L('题库里还没有题，暂时不能开始。', 'The question bank is empty, so the mock cannot start yet.')}</p>`}
      ${A.kv['mock-last'] ? ` <a class="btn-sec" href="#/mock/last">${L('看上次成绩', 'Last result')}</a>` : ''}</div>
      ${st.mocks.length ? `<h2>${L('历次模拟', 'Past mocks')}</h2><table class="data">${st.mocks.map((m) => `<tr><td>${fmtDate(m.ts)}</td><td class="num"><b>${m.k}/${m.n}</b></td><td class="num">${pct(m.k / m.n)}</td><td class="num">${fmtMin(m.sec)}</td></tr>`).join('')}</table>` : ''}</div>`));
    const go = $('#go', v);
    if (go) go.addEventListener('click', async () => {
      const items = A.eng.mockBuild(Math.floor(Math.random() * 1e9));
      if (!items.length) return;
      const m = { id: rid(), items, start: nowS(), dur: MOCK_MIN * 60, answers: {}, marked: [], cur: 0 };
      await kvSet('mock-current', m); logEvent('mock', { action: 'start', id: m.id, n: items.length });
      v.innerHTML = ''; mockRun(v, m);
    });
  }
  function mockRun(v, m) {
    if (!(m.items || []).some((id) => A.eng.item(id))) {   // 这场模拟的题都已不在题库里：作废，回到说明页
      kvSet('mock-current', null);
      v.appendChild(el(`<div class="card"><p>${L('上次没做完的模拟考用的题已经不在题库里了，这一场作废。', 'The items of your unfinished mock are no longer in the bank, so that attempt was dropped.')}</p><a class="btn-pri" href="#/mock">${L('重新开始', 'Start again')}</a></div>`));
      $('a', v).addEventListener('click', (e) => { e.preventDefault(); route(); });
      return;
    }
    const save = () => kvSet('mock-current', m);
    let timer = 0, blockSince = 0;
    // 当前题没加载全（图片缺失）时倒计时停住；恢复、换题或交卷时把这段时间补回考试时长
    const settleBlock = () => { if (blockSince) { const d = nowS() - blockSince; blockSince = 0; m.dur += d; m.blocked = (m.blocked || 0) + d; save(); } };
    const left = () => Math.max(0, m.start + m.dur + (blockSince ? nowS() - blockSince : 0) - nowS());
    const render = () => {
      settleBlock();
      const it = A.eng.item(m.items[m.cur]);
      if (!it) { m.cur = (m.cur + 1) % m.items.length; return render(); }
      v.innerHTML = '';
      const top = el(`<div class="qwrap"><div class="row" style="margin-bottom:8px"><b>${L('模拟期末', 'Mock final')}</b><span class="timer" id="tm"></span><span class="sp" style="flex:1"></span>
        <button class="btn-sec small" id="mk">${m.marked.includes(m.cur) ? L('取消标记', 'Unflag') : L('标记', 'Flag')}</button>
        <button class="btn-pri small" id="sub">${L('交卷', 'Submit')}</button></div>
        <div class="navgrid">${m.items.map((id, i) => `<button type="button" data-i="${i}" class="${m.answers[id] ? 'ans' : ''} ${i === m.cur ? 'cur' : ''} ${m.marked.includes(i) ? 'mk' : ''}">${i + 1}</button>`).join('')}</div></div>`);
      v.appendChild(top);
      const qh = el(`<div></div>`); v.appendChild(qh);
      renderQuestion(qh, it, { mode: 'mock', feedback: false, free: true, allowSkip: false, preset: m.answers[it.id] || '',
        progress: [m.cur + 1, m.items.length], progressLabel: L('题号', 'Item'),
        onSelect: (c) => { m.answers[it.id] = c; save(); $$('.navgrid button', v)[m.cur].classList.toggle('ans', !!c); },
        onBlock: (on) => { if (on) blockSince = blockSince || nowS(); else settleBlock(); tick(); },
        onAnswer: () => {} });
      // 选择后不自动跳题：允许改答案；用上一题/下一题按钮移动
      const nav = el(`<div class="qwrap qact"><button class="btn-sec" id="pv" ${m.cur === 0 ? 'disabled' : ''}>← ${L('上一题', 'Prev')}</button><span class="sp"></span><button class="btn-pri" id="nx">${m.cur === m.items.length - 1 ? L('最后一题', 'Last item') : L('下一题', 'Next') + ' →'}</button></div>`);
      v.appendChild(nav);
      $('#pv', v).addEventListener('click', () => { m.cur--; save(); render(); });
      $('#nx', v).addEventListener('click', () => { if (m.cur < m.items.length - 1) { m.cur++; save(); render(); } });
      $$('.navgrid button', v).forEach((b) => b.addEventListener('click', () => { m.cur = +b.dataset.i; save(); render(); }));
      $('#mk', v).addEventListener('click', () => { const i = m.marked.indexOf(m.cur); i >= 0 ? m.marked.splice(i, 1) : m.marked.push(m.cur); save(); render(); });
      $('#sub', v).addEventListener('click', () => {
        const un = m.items.filter((id) => !m.answers[id]).length;
        if (!confirm(un ? tr(`还有 ${un} 题没答，确定交卷？`, `${un} unanswered. Submit anyway?`) : tr('确定交卷？', 'Submit now?'))) return;
        submit();
      });
      tick();
    };
    const tick = () => {
      const s = left(), t = $('#tm', v);
      if (t) { t.textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; t.classList.toggle('low', s < 300); }
      if (s <= 0) return submit();
    };
    timer = setInterval(tick, 1000);
    onLeave(() => clearInterval(timer));
    const submit = () => {
      clearInterval(timer);
      if (m.submitted) return;
      settleBlock();
      m.submitted = true;
      const sec = Math.max(0, Math.min(m.dur, nowS() - m.start) - (m.blocked || 0));
      const per = Math.round((sec * 1000) / m.items.length);
      let k = 0; const recs = {};
      for (const id of m.items) {
        const it = A.eng.item(id); if (!it) continue;
        const c = m.answers[id] || '';
        const ok = !!c && c === [...it.ans].sort().join('');
        if (ok) k++;
        recs[id] = { ok, choice: c, skip: !c };
        logEvent('ans', { item: id, topic: it.topic, ok, choice: c, skip: !c, ms: per, mode: 'mock' });
      }
      logEvent('mock', { action: 'submit', id: m.id, n: m.items.length, k, sec: Math.round(sec) });
      const res = { id: m.id, items: m.items, recs, k, n: m.items.length, sec: Math.round(sec), ts: nowS() };
      kvSet('mock-last', res); kvSet('mock-current', null);
      mockResult(v, res);
    };
    render();
  }
  function mockResult(v, res) {
    v.innerHTML = '';
    const byG = {};
    for (const id of res.items) { const it = A.eng.item(id); if (!it) continue; const g = A.T[it.topic].grp; byG[g] = byG[g] || [0, 0]; byG[g][1]++; if ((res.recs[id] || {}).ok) byG[g][0]++; }
    v.appendChild(el(`<div class="qwrap"><div class="card"><h1>${L('模拟期末成绩', 'Mock final result')}</h1>
      <p style="font-size:24px"><b>${res.k} / ${res.n}</b> · ${pct(res.k / res.n)} <span class="small muted">${L('用时', 'time')} ${fmtMin(res.sec)}</span></p>
      <table class="data">${A.groups.filter((g) => byG[g.id]).map((g) => `<tr><td>${chName(g)} · ${gName(g.id)}</td><td class="num">${byG[g.id][0]}/${byG[g.id][1]}</td><td style="width:45%"><span class="bar"><i style="width:${(100 * byG[g.id][0]) / byG[g.id][1]}%"></i></span></td></tr>`).join('')}</table>
      <p class="small muted" style="margin-top:10px">${L('错题已加入复习队列，知识地图已按这次成绩更新。', 'Missed items are queued for review; the skill map has been updated.')}</p>
      <div class="qact"><a class="btn-pri" href="#/">${L('回到今日', 'Back to today')}</a><a class="btn-sec" href="#/review">${L('复习错题', 'Review mistakes')}</a></div></div>
      <h2>${L('逐题讲解', 'Item-by-item review')}</h2></div>`));
    const wrap = $('.qwrap', v);
    res.items.forEach((id) => { const it = A.eng.item(id); if (it) wrap.appendChild(reviewItem(it, res.recs[id])); });
  }

  // ---------------------------------------------------------------- 大题（FRQ）
  // 老师发过的 FRQ 练习（PDF）。“做完并对过答案”存在键值 frq-done = {id: 时间}，家长视图里能看到。
  function pageFrq(v) {
    document.title = 'AP Calculus BC · ' + tr('大题', 'FRQs');
    const done = Object.assign({}, A.kv['frq-done'] || {});
    v.appendChild(el(`<h1>${L('大题（FRQ）', 'Free-response questions')}</h1>`));
    v.appendChild(el(`<div class="card"><p style="margin-top:0">${L('下面是 Chowdhury 老师发过的大题练习。做法：', 'These are the free-response practice sets the teacher handed out. How to use them:')}</p>
      <ol style="margin-bottom:0"><li>${L('打开题目，<b>先别看解答</b>，在纸上限时写完（每道约 15 分钟）。', 'Open the problems and <b>don’t look at the solutions</b>; write each one on paper under time (about 15 minutes each).')}</li>
      <li>${L('对照解答一步一步核对，看自己哪一步没写、哪一步写错。', 'Check your work against the solutions line by line: which step is missing, which is wrong.')}</li>
      <li>${L('对完之后回到这里，点“做完并对过答案”。', 'Then come back here and tap “Done and checked”.')}</li></ol></div>`));
    v.appendChild(el(`<div class="key frq-tips" style="margin-top:14px"><span class="lab">${L('FRQ 写法提醒', 'How to write an FRQ')}</span><ul>${FRQ_TIPS.map(([z, e]) => `<li>${L(z, e)}</li>`).join('')}</ul></div>`));
    v.appendChild(el(`<h2>${L('大题练习', 'Practice sets')} <span class="pill" id="frq-count"></span></h2>`));
    const box = el(`<div class="card" id="frq-list"></div>`);
    const cnt = () => { const n = FRQ_SETS.filter((f) => done[f.id]).length; $('#frq-count', v).innerHTML = L(`已完成 ${n}/${FRQ_SETS.length}`, `${n}/${FRQ_SETS.length} done`); };
    for (const f of FRQ_SETS) {
      const row = el(`<div class="frq-row" data-frq="${f.id}"><div class="nm"><b>${L(esc(f.zh), esc(f.en))}</b>
          <div class="small frq-d">${L(f.d[0], f.d[1])}</div>
          <div class="chip-row" style="margin-top:4px">${f.t.filter((t) => A.T[t]).map((t) => { const e = A.eng.est(t); return `<span class="pill lv-${e.level}" style="color:var(--lv)">${tNameL(t)} ${mPct(e)}</span>`; }).join('')}</div></div>
        <div class="frq-acts">${f.links.map(([file, page, zh, en]) => `<a class="btn-sec small" target="_blank" rel="noopener" href="${resUrl(file, page)}">${L(zh, en)}</a>`).join('')}
          <button type="button" class="btn-sec small frq-done" data-done aria-pressed="false"></button><span class="small muted" data-when></span></div></div>`);
      const b = $('[data-done]', row), when = $('[data-when]', row);
      const paint = () => {
        const ts = done[f.id];
        b.classList.toggle('on', !!ts); b.setAttribute('aria-pressed', ts ? 'true' : 'false');
        b.innerHTML = ts ? '✓ ' + L('做完并对过答案', 'Done and checked') : A.readOnly ? L('还没做', 'Not done yet') : L('做完并对过答案', 'Done and checked');
        when.textContent = ts ? fmtDate(ts) : '';
      };
      paint();
      if (A.readOnly) b.disabled = true;
      else b.addEventListener('click', () => {
        if (done[f.id]) delete done[f.id]; else done[f.id] = Math.round(nowS());
        paint(); cnt(); kvSet('frq-done', Object.assign({}, done)); logEvent('frq', { id: f.id, done: !!done[f.id] });
      });
      box.appendChild(row);
    }
    v.appendChild(box);
    cnt();
    typeset(v);
  }

  // ---------------------------------------------------------------- 错题本
  function pageMistakes(v) {
    const ms = A.eng.mistakes();
    v.appendChild(el(`<h1>${L('错题本', 'Mistake list')}</h1>`));
    if (!ms.length) { v.appendChild(el(`<p class="empty">${L('还没有错题。', 'No mistakes yet.')}</p>`)); return; }
    const byT = {};
    for (const m of ms) (byT[m.topic] = byT[m.topic] || []).push(m);
    v.appendChild(el(`<p class="muted">${L(`共 ${ms.length} 道，${ms.filter((m) => m.graduated).length} 道已经复习过关。按知识点分组，点开看讲解。`, `${ms.length} items, ${ms.filter((m) => m.graduated).length} already re-mastered. Grouped by topic; tap to see explanations.`)}</p>`));
    const order = Object.keys(byT).sort((a, b) => byT[b].length - byT[a].length);
    for (const t of order) {
      v.appendChild(el(`<h2 style="font-size:18px">${tNameL(t)} <span class="pill">${byT[t].length}</span></h2>`));
      for (const m of byT[t]) {
        const it = A.eng.item(m.id);
        if (!it) continue;   // 题已不在题库里
        const last = [...A.eng.state().answers].reverse().find((a) => a.id === m.id);
        const d = reviewItem(it, last);
        $('.ti', d).insertAdjacentHTML('beforeend', ` <span class="small muted">· ${L(`错 ${m.wrong} 次`, `missed ${m.wrong}×`)}${m.graduated ? ' · ' + L('已过关', 'mastered') : m.due ? ' · ' + L('待复习', 'queued') : ''}</span>`);
        v.appendChild(d);
      }
    }
  }

  // ---------------------------------------------------------------- 家长视图
  function pageParent(v) {
    const st = A.eng.stats(), pr = A.eng.predicted();
    const lastTs = A.events.length ? A.events[A.events.length - 1].cts || A.events[A.events.length - 1].ts : null;
    const name = A.student ? A.student.display : 'Leo';
    const ps = (A.kv.papers || []).slice().reverse(), b0 = ps.find((x) => x.kind === 'base0');
    const frqDone = A.kv['frq-done'] || {};
    const cp = progressOf(careItems()), tp = progressOf(choItems());
    document.title = 'AP Calculus BC · ' + tr('家长视图', 'Parent view');
    v.appendChild(el(`<h1>${L(`${esc(name)} 的微积分期末冲刺 · 家长视图`, `${esc(name)}’s Calculus BC final sprint · parent view`)}</h1>`));
    v.appendChild(el(`<p class="muted small">${L('只读汇总：每日做题时长和题数、测试卷成绩、要补的知识点、模拟考成绩、大题完成情况、最近的错题。', 'Read-only summary: daily time and items, test-paper results, topics to fix, mock scores, FRQ sets done, recent mistakes.')}</p>`));
    v.appendChild(el(`<div class="dash-hero"><div class="card cd">
      <div class="stats"><div><b>${st.n}</b><span>${L('已做题', 'items')}</span></div><div><b>${st.n ? pct(st.acc) : '—'}</b><span>${L('正确率', 'accuracy')}</span></div>
      <div><b>${fmtMin(st.sec)}</b><span>${L('累计做题时长', 'total time on items')}</span></div><div><b>${ps.length}</b><span>${L('测试卷', 'papers')}</span></div>
      <div><b>${st.mocks.length}</b><span>${L('模拟考', 'mocks')}</span></div><div><b>${FRQ_SETS.filter((f) => frqDone[f.id]).length}/${FRQ_SETS.length}</b><span>${L('大题练习', 'FRQ sets')}</span></div></div>
      <p class="small muted" style="margin-top:10px">${L('基础摸底卷', 'Basics check')}：${b0 ? L(`已做（${fmtDate(b0.ts)}，${b0.k}/${b0.n}）`, `done (${fmtDate(b0.ts)}, ${b0.k}/${b0.n})`) : L('还没做', 'not done yet')}
      · ${L('最近一次活动', 'Last activity')}：${lastTs ? fmtDate(lastTs) : '—'}</p></div><div class="card">${gauge(pr)}</div></div>`));
    v.appendChild(el(`<h2>${L('总进度', 'Overall progress')}</h2>`));
    v.appendChild(progressCard());
    // 每日记录
    const days = Object.entries(st.days).sort((a, b) => a[0].localeCompare(b[0]));
    v.appendChild(el(`<h2>${L('每日学习记录', 'Daily log')}</h2>`));
    if (!days.length) v.appendChild(el(`<p class="empty">${L('还没有学习记录。', 'No activity yet.')}</p>`));
    else {
      const mx = Math.max(...days.map(([, d]) => d.sec), 60);
      v.appendChild(el(`<div class="card tblwrap"><table class="data" id="daily"><tr><th>${L('日期', 'Date')}</th><th class="num">${L('做题时长', 'Time')}</th><th class="num">${L('做题', 'Items')}</th><th class="num">${L('正确率', 'Accuracy')}</th><th style="width:30%"></th></tr>
        ${days.map(([k, d]) => `<tr><td>${k}</td><td class="num">${fmtMin(d.sec)}</td><td class="num">${d.n}</td><td class="num">${d.n ? pct(d.k / d.n) : '—'}</td><td><span class="bar"><i style="width:${(100 * d.sec) / mx}%"></i></span></td></tr>`).join('')}</table></div>`));
    }
    v.appendChild(el(`<h2>${L('测试卷', 'Test papers')}</h2>`));
    v.appendChild(el(`<div class="card" id="parent-papers">${statusChips(statusAll())}
      <p class="small">${L(`粗心陷阱题做对 ${cp.ok}/${cp.n}；老师复习包原题做对 ${tp.ok}/${tp.n}。`, `Careless-trap items correct: ${cp.ok}/${cp.n}; teacher’s review packet items correct: ${tp.ok}/${tp.n}.`)}</p>
      ${ps.length ? `<div class="tblwrap"><table class="data">${ps.map((x) => `<tr><td>${fmtDate(x.ts)}</td><td>${paperName(x.kind, x.topic)}</td><td class="num"><b>${x.k}/${x.n}</b></td><td class="num">${L(`不会 ${x.skip}`, `skipped ${x.skip}`)}</td></tr>`).join('')}</table></div>` : `<p class="small muted" style="margin-bottom:0">${L('还没做测试卷。', 'No test papers yet.')}</p>`}</div>`));
    v.appendChild(el(`<h2>${L('最需要补的 6 个知识点', 'Top 6 topics to work on')}</h2>`));
    const pr6 = A.eng.priorities(nowS()).slice(0, 6);
    v.appendChild(el(`<div class="card tblwrap"><table class="data">${pr6.map((p) => `<tr><td>${tNameL(p.id)}</td><td class="num">${mPct(p)}</td><td class="num">${p.k}/${p.n}</td><td class="small muted">${L(`期末权重 ${Math.round(p.w * 100)}%`, `weight ${Math.round(p.w * 100)}%`)}</td></tr>`).join('')}</table></div>`));
    v.appendChild(el(`<h2>${L('知识地图', 'Skill map')}</h2>`));
    v.appendChild(masteryMap());
    v.appendChild(el(`<h2>${L('模拟考与大题', 'Mocks and FRQs')}</h2>`));
    v.appendChild(el(`<div class="card tblwrap"><table class="data" id="parent-frq">${st.mocks.map((m) => `<tr><td>${L('模拟期末', 'Mock final')} · ${fmtDate(m.ts)}</td><td class="num"><b>${m.k}/${m.n}</b> (${pct(m.k / m.n)})</td></tr>`).join('') || `<tr><td>${L('模拟期末', 'Mock final')}</td><td class="num muted">${L('还没做', 'not done yet')}</td></tr>`}
      ${FRQ_SETS.map((f) => `<tr data-frq="${f.id}"><td>${L('大题', 'FRQ')} · ${L(esc(f.zh), esc(f.en))}</td><td class="num">${frqDone[f.id] ? `<b>✓</b> ${L('做完并对过答案', 'done and checked')} · ${fmtDate(frqDone[f.id])}` : `<span class="muted">${L('还没做', 'not done yet')}</span>`}</td></tr>`).join('')}</table></div>`));
    const recent = A.eng.mistakes().slice(0, 10);
    if (recent.length) {
      v.appendChild(el(`<h2>${L('最近的错题', 'Recent mistakes')}</h2>`));
      for (const m of recent) { const it = A.eng.item(m.id); const last = [...A.eng.state().answers].reverse().find((a) => a.id === m.id); if (it) v.appendChild(reviewItem(it, last)); }
    }
  }

  boot();
})();
