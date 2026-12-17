/* ============================================================
   自适应引擎（纯函数，无 DOM；浏览器和 node 测试共用）
   能力模型：每个知识点一个能力 θ（正态后验 m, v），题目用三参数 Logistic：
     P(对) = c + (1−c)·σ(θ − b)，b 由难度 1–5 换算，c 为蒙对概率（4 选 1 取 0.25，5 选 1 取 0.2，"不会"按 0）。
   能力分三层：θ_t = μ_t（先验） + g（整体水平） + u_章 + d_t（知识点自身），
   三层合成一个高斯状态向量（1 + 组数 + 知识点数；AP Calculus BC 是 1 + 6 + 28 维，带完整协方差）。
   每答一题做一步拉普拉斯近似（把 Logistic 似然在当前点二阶展开成伪观测，再做一次卡尔曼更新），
   于是一道题同时修正整体、章和知识点三层：没做过的知识点也会随整体水平和同章表现自动调整。
   组和知识点全部来自 content/topics.json，这里不写死。
   每次观测前给该知识点方差加一点过程噪声，让最近的作答权重更大——学生在进步，旧错题不应永远拖后腿。
   全部状态都由事件流重放得到，服务器只存事件。
   ============================================================ */
(function (G) {
  'use strict';
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MIN = 60, HOUR = 3600, DAY = 86400;
  const Q_OBS = 0.02;        // 每次观测的过程噪声（方差）
  const Q_DAY = 0.03;        // 每隔一天的过程噪声
  const B_OF = (d) => ((+d || 3) - 3) * 0.75;    // 难度 1..5 → b ∈ [−1.5, 1.5]
  const FINAL_B = 0.3;       // 期末题平均难度（略高于中等）
  const FINAL_DATE = '2026-12-18';   // 期末：周五 10:45–12:45

  // 诊断第一阶段：各章的代表知识点（共 11 题，中等难度；积分部分多放几个）
  const DIAG_ANCHORS = ['lim-eval', 'der-def', 'der-rules', 'der-implicit', 'app-shape', 'app-lhop', 'int-ftc', 'int-usub', 'vol-rev', 'tech-parts', 'tech-improper'];
  const DIAG_STAGE2 = 9;
  // 模拟期末：30 题 60 分钟，按章配比（老师的复习包偏重第 4、5 章，第 7、8 章是 12 月新学的）
  const MOCK_MIX = { C2: 4, C3: 4, C4: 5, C5: 8, C6: 4, C7: 5 };
  const MOCK_MIN = 60;
  // 来源偏好：越小越先选（老师复习包里的题最贴近期末的出题风格）
  const SRC_RANK = { chowdhury: 0, original: 0.2 };
  // 错题复习间隔（Leitner 盒子）：答错 → 15 分钟后；复习对 1 次 → 1 天后；再对 → 毕业
  const BOX_GAP = [15 * MIN, 1 * DAY];

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const dayKey = (ts, tzOffsetMin) => { // 本地日期 YYYY-MM-DD
    const d = new Date((ts - (tzOffsetMin ?? new Date(ts * 1000).getTimezoneOffset()) * 60) * 1000);
    return d.toISOString().slice(0, 10);
  };

  function create(cfg) {
    const topics = cfg.topics, groups = cfg.groups;
    const T = Object.fromEntries(topics.map((t) => [t.id, t]));
    const usable = (it) => it && it.type === 'mcq' && it.ans && Array.isArray(it.opts) && it.opts.length >= 2 && T[it.topic] &&
      !(it.flags || []).some((f) => f === 'broken' || f === 'outside-scope');
    const items = [];
    const I = {};
    for (const raw of cfg.items || []) {
      if (!usable(raw)) continue;
      const n = raw.opts.length, multi = (raw.ans || '').length > 1 || (raw.flags || []).includes('multi');
      const it = Object.assign({}, raw, { b: B_OF(raw.diff), c: multi ? 0.05 : Math.min(0.34, 1 / n), multi, unsure: (raw.flags || []).includes('answer-unsure') });   // 蒙对概率 = 1/选项数（老师的题有五选的）
      items.push(it); I[it.id] = it;
    }
    const byTopic = {};
    for (const t of topics) byTopic[t.id] = [];
    for (const it of items) byTopic[it.topic].push(it);
    const byTopic2 = {};
    for (const t of topics) byTopic2[t.id] = items.filter((it) => (it.topics2 || []).includes(t.id) && it.topic !== t.id);

    // ---- 状态向量下标：0 = 整体 g；1..G = 章；1+G.. = 知识点
    const NG = groups.length, NT = topics.length, N = 1 + NG + NT;
    const gIdx = Object.fromEntries(groups.map((g, i) => [g.id, 1 + i]));
    const tIdx = Object.fromEntries(topics.map((t, i) => [t.id, 1 + NG + i]));
    const SIG_G = 0.8, SIG_U = 0.4, SIG_D = 0.5;
    const hOf = (t) => [0, gIdx[T[t].grp], tIdx[t]];

    let S;
    function reset() {
      const P = new Float64Array(N * N);
      P[0] = SIG_G * SIG_G;
      for (let i = 1; i <= NG; i++) P[i * N + i] = SIG_U * SIG_U;
      for (let i = 1 + NG; i < N; i++) P[i * N + i] = SIG_D * SIG_D;
      S = {
        x: new Float64Array(N), P,
        th: Object.fromEntries(topics.map((t) => [t.id, { n: 0, k: 0, last: 0, prior: t.prior }])),
        item: {},            // id -> {seen, ok, last, box, due, wrong}
        answers: [],         // {ts, id, topic, ok, mode, ms, choice}
        flagged: new Set(),
        mocks: [],           // {id, ts, n, k, sec}
        days: {},            // YYYY-MM-DD -> {n, k, sec}
        lastTs: 0,
      };
    }
    reset();

    function meanVar(t) {
      const h = hOf(t), x = S.x, P = S.P;
      let m = T[t].prior, v = 0;
      for (const a of h) { m += x[a]; for (const b of h) v += P[a * N + b]; }
      return [m, Math.max(v, 1e-4)];
    }
    function bumpVar(t, q) { const i = tIdx[t]; S.P[i * N + i] = Math.min(S.P[i * N + i] + q, 1.0); }
    function observe(t, b, c, xo, w, ts) {
      const st = S.th[t];
      if (st.last && ts > st.last) bumpVar(t, Q_DAY * Math.min((ts - st.last) / DAY, 5));
      bumpVar(t, Q_OBS);
      const [m] = meanVar(t);
      const s = sig(m - b), p = c + (1 - c) * s, dp = (1 - c) * s * (1 - s);
      const pp = Math.max(p * (1 - p), 1e-6);
      const grad = w * (xo - p) * dp / pp, info = w * dp * dp / pp;
      if (info < 1e-9) return;
      const h = hOf(t), P = S.P, x = S.x;
      const Ph = new Float64Array(N);
      for (let k = 0; k < N; k++) { let acc = 0; for (const a of h) acc += P[k * N + a]; Ph[k] = acc; }
      let Sv = 0; for (const a of h) Sv += Ph[a];
      const denom = Sv + 1 / info, step = grad / info;
      for (let k = 0; k < N; k++) x[k] += (Ph[k] / denom) * step;
      for (let i = 0; i < N; i++) { const Ki = Ph[i] / denom; if (!Ki) continue; for (let j = 0; j < N; j++) P[i * N + j] -= Ki * Ph[j]; }
      for (let i = 0; i < N; i++) if (P[i * N + i] < 1e-4) P[i * N + i] = 1e-4;
      st.last = ts;
    }
    const day = (ts) => {
      const k = dayKey(ts, cfg.tz);
      return (S.days[k] = S.days[k] || { n: 0, k: 0, sec: 0 });
    };

    function apply(ev) {
      const d = ev.data || {}, ts = ev.cts || ev.ts || 0;
      S.lastTs = Math.max(S.lastTs, ts);
      if (ev.kind === 'ans') {
        const it = I[d.item];
        const ok = !!d.ok, skip = !!d.skip;
        const rec = { ts, id: d.item, topic: it ? it.topic : d.topic, ok, skip, mode: d.mode, ms: d.ms || 0, choice: d.choice };
        S.answers.push(rec);
        const dd = day(ts); dd.n++; if (ok) dd.k++; dd.sec += Math.min((d.ms || 0) / 1000, 300);
        if (!it) return;
        const st = S.th[it.topic];
        observe(it.topic, it.b, skip ? 0 : it.c, ok ? 1 : 0, 1, ts);
        st.n++; if (ok) st.k++;
        for (const t2 of it.topics2 || []) if (S.th[t2] && t2 !== it.topic) observe(t2, it.b, skip ? 0 : it.c, ok ? 1 : 0, 0.4, ts);
        const is = (S.item[it.id] = S.item[it.id] || { seen: 0, ok: 0, last: 0, box: null, due: null, wrong: 0 });
        is.seen++; if (ok) is.ok++; is.last = ts;
        if (!ok) { is.wrong++; is.box = 0; is.due = ts + BOX_GAP[0]; is.graduated = false; }
        else if (is.box !== null) {
          is.box++;
          if (is.box >= BOX_GAP.length) { is.box = null; is.due = null; is.graduated = true; }
          else is.due = ts + BOX_GAP[is.box];
        }
      } else if (ev.kind === 'flag') {
        S.flagged.add(d.item);
      } else if (ev.kind === 'mock' && d.action === 'submit') {
        S.mocks.push({ id: d.id, ts, n: d.n, k: d.k, sec: d.sec });
      }   // 其他事件（paper、mark、diag 等）不影响能力估计，由页面自己读事件流
    }
    function applyAll(evs) { reset(); for (const e of evs) apply(e); }

    // ---------------- 估计
    function est(t) {
      const st = S.th[t];
      const [m, v] = meanVar(t);
      const mastery = sig(m);
      let level = mastery < 0.4 ? 'weak' : mastery < 0.6 ? 'shaky' : mastery < 0.8 ? 'ok' : 'strong';
      const grpSeen = topics.some((x) => x.grp === T[t].grp && S.th[x.id].n > 0);
      if (st.n === 0 && !grpSeen) level = 'unknown';
      return { id: t, m, v, sd: Math.sqrt(v), n: st.n, k: st.k, mastery, level, borrowed: st.n === 0, items: byTopic[t].length };
    }
    const overall = () => ({ g: S.x[0], sd: Math.sqrt(S.P[0]) });
    function predicted() {
      let p = 0, lo = 0, hi = 0, W = 0;
      for (const t of topics) {
        const e = est(t.id); W += t.w;
        const f = (m) => 0.25 + 0.75 * sig(m - FINAL_B);
        p += t.w * f(e.m); lo += t.w * f(e.m - e.sd); hi += t.w * f(e.m + e.sd);
      }
      return { pct: p / W, lo: lo / W, hi: hi / W };
    }
    function priorities(now) {
      const tk = dayKey(now || S.lastTs || Date.now() / 1000, cfg.tz);
      return topics.map((t) => {
        const e = est(t.id);
        const today = S.answers.filter((a) => a.topic === t.id && dayKey(a.ts, cfg.tz) === tk).length;
        // 优先级 = 期末权重^0.6 × (1−掌握度)² × (1 + 0.8·不确定度)；系数沿用物理站用模拟学生比较选出的那一组
        let s = Math.pow(t.w, 0.6) * Math.pow(1 - e.mastery, 2) * (1 + 0.8 * e.sd);
        s /= 1 + (today / 6) ** 2;   // 同一天在一个点上练得越多，边际收益越低
        if (e.mastery > 0.85 && e.n >= 4) s *= 0.3;
        if (!byTopic[t.id].length) s = 0;
        return Object.assign(e, { w: t.w, grp: t.grp, score: s, today });
      }).sort((a, b) => b.score - a.score);
    }

    // ---------------- 选题
    function pickItem(t, o = {}) {
      const ex = o.exclude || new Set(), r = o.rand || Math.random;
      const e = est(t);
      const target = o.target ?? (e.m - 0.35);   // 让答对概率约 0.7：有挑战又不打击
      const now = o.now || S.lastTs || 0;
      // 答案存疑（answer-unsure）的题等人工裁决，先不出；学生报告过有问题的题也不出
      const can = (it) => !ex.has(it.id) && !S.flagged.has(it.id) && !it.unsure;
      let pool = byTopic[t].filter(can);
      const fresh = pool.filter((it) => !S.item[it.id]);
      if (fresh.length < 2 && !o.own) pool = pool.concat(byTopic2[t].filter(can));   // own：只用主知识点是 t 的题
      if (o.diffRange) pool = pool.filter((it) => it.diff >= o.diffRange[0] && it.diff <= o.diffRange[1]) .concat([]);
      if (!pool.length) return null;
      let best = null, bs = Infinity;
      for (const it of pool) {
        const is = S.item[it.id];
        let s = Math.abs(it.b - target) + (SRC_RANK[it.src] ?? 0.3) + r() * 0.35;
        if (o.prefer && o.prefer(it)) s -= 0.6;
        if (is) { s += 0.8 * is.seen; if (now - is.last < 6 * HOUR) s += 3; }
        if (it.topic !== t) s += 0.5;
        if (s < bs) { bs = s; best = it; }
      }
      return best;
    }
    function reviewDue(now) {
      return Object.entries(S.item).filter(([id, s]) => s.due !== null && s.due <= now && I[id] && !S.flagged.has(id))
        .sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
    }
    function reviewPending() {
      return Object.entries(S.item).filter(([id, s]) => s.due !== null && I[id] && !S.flagged.has(id)).map(([id, s]) => ({ id, due: s.due, box: s.box }));
    }

    // ---------------- 诊断（两阶段：第一阶段定位，第二阶段逐题自适应）
    // plan = {stage1:[ids], stage2:[ids], seed}；返回下一题或 null
    function diagAnswered(plan) {
      const ids = new Set([...(plan.stage1 || []), ...(plan.stage2 || [])]);
      const ans = {};
      for (const a of S.answers) if (a.mode === 'diag' && ids.has(a.id)) ans[a.id] = a;
      return ans;
    }
    function diagInit(seed) {
      const r = rng(seed || 1), used = new Set(), stage1 = [];
      const prefer = (it) => it.src === 'chowdhury';
      for (const t of DIAG_ANCHORS) {
        if (!byTopic[t] || !byTopic[t].length) continue;
        const it = pickItem(t, { exclude: used, target: 0, rand: r, prefer });
        if (it) { stage1.push(it.id); used.add(it.id); }
      }
      return { stage1, stage2: [], seed: seed || 1, started: Date.now() / 1000 };
    }
    function diagNext(plan) {
      const ans = diagAnswered(plan);
      for (const id of plan.stage1) if (!ans[id]) return { id, stage: 1, idx: plan.stage1.indexOf(id), plan };
      for (const id of plan.stage2) if (!ans[id]) return { id, stage: 2, idx: plan.stage1.length + plan.stage2.indexOf(id), plan };
      if (plan.stage2.length >= DIAG_STAGE2) return null;
      // 第一阶段答对率决定第二阶段整体偏难还是偏易（类似 SAT 第二模块）
      const s1 = plan.stage1.map((id) => ans[id]).filter(Boolean);
      const acc = s1.filter((a) => a.ok).length / Math.max(1, s1.length);
      const off = acc >= 0.6 ? 0.35 : acc <= 0.35 ? -0.45 : 0;
      const asked = {}, grpN = {};
      for (const id of [...plan.stage1, ...plan.stage2]) { const it = I[id]; if (!it) continue; asked[it.topic] = (asked[it.topic] || 0) + 1; grpN[T[it.topic].grp] = (grpN[T[it.topic].grp] || 0) + 1; }
      let bestT = null, bs = -1;
      for (const t of topics) {
        if (!byTopic[t.id].length) continue;
        const e = est(t.id);
        let s = t.w * e.v * (asked[t.id] ? 0.3 : 1) * ((grpN[t.grp] || 0) < 2 ? 1.6 : 1);
        if (s > bs) { bs = s; bestT = t.id; }
      }
      if (!bestT) return null;   // 题库是空的
      const used = new Set([...plan.stage1, ...plan.stage2]);
      const e = est(bestT);
      const it = pickItem(bestT, { exclude: used, target: e.m + 0.15 + off, rand: rng((plan.seed || 1) + plan.stage2.length * 7919) });
      if (!it) return null;
      plan.stage2.push(it.id);
      return { id: it.id, stage: 2, idx: plan.stage1.length + plan.stage2.length - 1, plan, newPlan: true };
    }
    const DIAG_TOTAL = DIAG_ANCHORS.length + DIAG_STAGE2;
    const diagTotal = (plan) => (plan && plan.stage1 ? plan.stage1.length : DIAG_ANCHORS.length) + DIAG_STAGE2;

    // ---------------- 模拟期末
    function mockBuild(seed) {
      const r = rng(seed), out = [], used = new Set();
      const prefer = (q) => !S.item[q.id] && q.diff >= 2 && q.diff <= 4;
      // 在给定的知识点里按期末权重抽一个，出一道题；这个知识点没题可出了就换下一个
      const draw = (ts) => {
        const left = ts.slice();
        while (left.length) {
          let x = r() * left.reduce((a, t) => a + t.w, 0), k = left.length - 1;
          for (let i = 0; i < left.length; i++) { x -= left[i].w; if (x <= 0) { k = i; break; } }
          const t = left.splice(k, 1)[0];
          const it = pickItem(t.id, { exclude: used, target: 0.15 + (r() - 0.5) * 1.2, rand: r, prefer, own: true });
          if (it) { out.push(it.id); used.add(it.id); return true; }
        }
        return false;
      };
      let short = 0;
      for (const [g, n] of Object.entries(MOCK_MIX)) {
        const ts = topics.filter((t) => t.grp === g && byTopic[t.id].length);
        for (let i = 0; i < n; i++) if (!draw(ts)) short++;
      }
      // 某一章的题不够：用其他章的题补足总数
      const all = topics.filter((t) => byTopic[t.id].length);
      while (short > 0 && draw(all)) short--;
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    }

    // ---------------- 冲刺计划
    // finalDate: 'YYYY-MM-DD'；返回从今天到考试日每天的任务
    function plan(now, opts = {}) {
      const finalDate = opts.finalDate || FINAL_DATE;
      const tk = dayKey(now, cfg.tz);
      const daysLeft = Math.round((Date.parse(finalDate) - Date.parse(tk)) / 86400000);
      const pr = priorities(now);
      const diagDone = !!opts.diagDone;
      const tasks = [];
      if (!diagDone) tasks.push({ type: 'diag', min: 30 });
      const nTopics = daysLeft <= 0 ? 0 : daysLeft === 1 ? 2 : 3;
      const fixed = opts.fixedTopics && opts.fixedTopics.length ? opts.fixedTopics : pr.filter((p) => p.score > 0).slice(0, nTopics).map((p) => p.id);
      for (const t of fixed) {
        const e = est(t), today = S.answers.filter((a) => a.topic === t && dayKey(a.ts, cfg.tz) === tk);
        tasks.push({ type: 'topic', topic: t, target: 6, done: today.length, min: e.mastery < 0.65 ? 15 : 12 });
      }
      const due = reviewDue(now).length;
      if (due) tasks.push({ type: 'review', n: due, min: Math.ceil(due * 1.5) });
      if (daysLeft === 1 && !S.mocks.some((m) => dayKey(m.ts, cfg.tz) === tk)) tasks.push({ type: 'mock', min: MOCK_MIN });
      if (daysLeft === 0) tasks.push({ type: 'sheet', min: 15 });
      return { today: tk, daysLeft, tasks, topics: fixed };
    }

    // ---------------- 统计
    function stats() {
      const n = S.answers.length, k = S.answers.filter((a) => a.ok).length;
      const sec = Object.values(S.days).reduce((a, d) => a + d.sec, 0);
      return { n, k, acc: n ? k / n : 0, sec, days: S.days, mocks: S.mocks };
    }
    function mistakes() {
      const out = [];
      for (const [id, s] of Object.entries(S.item)) if (s.wrong && I[id]) out.push({ id, topic: I[id].topic, wrong: s.wrong, seen: s.seen, last: s.last, due: s.due, graduated: !!s.graduated });
      return out.sort((a, b) => b.last - a.last);
    }

    return {
      reset, apply, applyAll, est, overall, predicted, priorities, pickItem, reviewDue, reviewPending,
      diagInit, diagNext, diagAnswered, DIAG_TOTAL, diagTotal, mockBuild, plan, stats, mistakes,
      item: (id) => I[id], items, byTopic, topics, groups, T, state: () => S, dayKey: (ts) => dayKey(ts, cfg.tz),
      itemState: (id) => S.item[id] || null,
    };
  }

  const Engine = { create, sig, rng, dayKey, DIAG_ANCHORS, DIAG_STAGE2, MOCK_MIX, MOCK_MIN, SRC_RANK, FINAL_DATE };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else G.Engine = Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
