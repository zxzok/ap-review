/* GitHub Pages 静态版用：没有服务器，在浏览器里代替 /api/ 接口。
   直接以 Leo 的身份进入（不需要访问码）；做题记录和键值存在这台设备的 localStorage 里，不会同步到 AWS 线上站。 */
(function () {
  'use strict';
  var LEO = { id: 1, username: 'leo', role: 'student', display: 'Leo' };
  var P = 'apstatic.calc.';
  function load(n, d) { try { return JSON.parse(localStorage.getItem(P + n)) || d; } catch (e) { return d; } }
  function save(n, v) { try { localStorage.setItem(P + n, JSON.stringify(v)); } catch (e) { /* 存满了 */ } }
  function res(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } }));
  }
  var real = window.fetch.bind(window);
  var base = new URL('.', location.href).pathname;
  window.fetch = function (input, opt) {
    var u = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (u.origin !== location.origin || u.pathname.indexOf(base + 'api/') !== 0) return real(input, opt);
    var ep = u.pathname.slice(base.length + 4);
    var body = {};
    try { body = opt && opt.body ? JSON.parse(opt.body) : {}; } catch (e) { /* */ }
    if (ep === 'me' || ep === 'login') return res({ user: LEO, student: LEO });
    if (ep === 'logout' || ep === 'health') return res({ ok: true, time: Date.now() / 1000 });
    if (ep === 'bank') return real('bank.json', { cache: 'no-cache' });
    if (ep === 'state') return res({ student: LEO.id, events: load('events', []), kv: load('kv', {}), now: Date.now() / 1000 });
    if (ep === 'events') {
      var evs = load('events', []), have = {}, maxId = 0, n = 0, now = Date.now() / 1000;
      evs.forEach(function (e) { if (e.cid) have[e.cid] = 1; if (e.id > maxId) maxId = e.id; });
      (Array.isArray(body.events) ? body.events : []).forEach(function (e) {
        var kind = String(e.kind || '').slice(0, 24);
        if (!/^[a-z][a-z0-9_-]*$/.test(kind)) return;
        var cid = String(e.cid || '').slice(0, 64) || null;
        if (cid && have[cid]) return;
        var cts = Number(e.cts); if (!e.cts || !isFinite(cts)) cts = now;
        evs.push({ id: ++maxId, ts: now, cts: cts, kind: kind, cid: cid, data: e.data || {} });
        if (cid) have[cid] = 1;
        n++;
      });
      save('events', evs);
      return res({ ok: true, n: n });
    }
    if (ep === 'kv') {
      var kv = load('kv', {});
      kv[String(body.k || '').slice(0, 64)] = body.v;
      save('kv', kv);
      return res({ ok: true });
    }
    return res({ error: 'not found' }, 404);
  };
})();
