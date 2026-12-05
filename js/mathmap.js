/* Math progress layer (Dec 2026): what has been practiced, how strong it is, and what to do next.
   - Unit pages: a "Next up" bar under the tabs and a mastery dot on every Practice skill button.
     Opening a unit with #next jumps straight to that next step.
   - Math Map (map.html): all 12 units with lessons done, skills starred and hub medals, plus one Next up button.
   - Home (index.html): a small progress line on every unit row and a Math Map button.
   Data: this device's unit records (g5lab_<unit>, the same ones the engine keeps and syncs) plus the hub's
   server medals (GET /api/v2?r=skills&room=math5) when the device is linked. Works offline with local data only.
   Skill dot: gold = mastered on the hub (spaced review done), green = starred here (3 right on 2 days),
   amber = started, grey = not tried yet. */
(function (w) {
  'use strict';
  var d = document;
  var META = w.UNIT_META || {};
  var CAT = w.CATALOG || { units: [], bridge: [] };
  var ALL = (CAT.units || []).concat(CAT.bridge || []);

  function k(base) { return w.KidsSync && KidsSync.key ? KidsSync.key(base) : base; }
  function rec(uid) { try { return JSON.parse(localStorage.getItem(k('g5lab_' + uid)) || 'null') || { les: {}, sk: {}, lvl: 'core' }; } catch (e) { return { les: {}, sk: {}, lvl: 'core' }; } }
  function starred(r) { return !!(r && r.c >= 3 && r.d && r.d.length >= 2); }
  function todayStr() { var x = new Date(); return [x.getFullYear(), String(x.getMonth() + 1).padStart(2, '0'), String(x.getDate()).padStart(2, '0')].join('-'); }
  function classUnit() {
    var t = todayStr(), U = CAT.units || [];
    return U.find(function (u) { return t >= u.dates[0] && t <= u.dates[1]; }) || U.find(function (u) { return u.dates[0] > t; }) || U[U.length - 1];
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- hub medals ---------- */
  var MEDALS = null;
  function loadMedals() {
    if (MEDALS) return Promise.resolve(MEDALS);
    var kid = 'k2';
    try { kid = (w.KidsSync && KidsSync.profile && KidsSync.profile()) || 'k2'; } catch (e) {}
    var tok = '';
    try { tok = (JSON.parse(localStorage.getItem('ks:tokens') || '{}') || {})[kid] || ''; } catch (e) {}
    if (!tok || !w.fetch) return Promise.resolve((MEDALS = {}));
    /* Inside the hub the API is same-site; the standalone copy (g5-math.vercel.app) asks the hub. */
    var API = /^\/arslan\//.test(location.pathname) ? '' : 'https://ballirim.vercel.app';
    return fetch(API + '/api/v2?r=skills&room=math5', { headers: { authorization: 'Bearer ' + tok } })
      .then(function (r) { return r.ok ? r.json() : { skills: [] }; })
      .then(function (j) {
        MEDALS = {};
        (j.skills || []).forEach(function (s) {
          var m = String(s.skill || '').match(/5-(u\d+)-(.+)$/);
          if (m) MEDALS[m[1] + '/' + m[2]] = s.medal;
        });
        return MEDALS;
      })
      .catch(function () { return (MEDALS = {}); });
  }
  function skillState(uid, sid, r) {
    var med = MEDALS && MEDALS[uid + '/' + sid];
    var loc = r && r.sk && r.sk[sid];
    if (med === 'gold') return 'gold';
    if (starred(loc)) return 'star';
    if ((loc && loc.n) || med === 'silver' || med === 'bronze') return 'started';
    return 'new';
  }

  /* ---------- next step for one unit ---------- */
  function nextStep(uid, lvl) {
    var m = META[uid], r = rec(uid);
    lvl = lvl || r.lvl || 'core';
    var t = m && (m[lvl] || m.core);
    if (!t) return null;
    var les = (t.lessons || []).find(function (L) { return !(r.les || {})[L.id]; });
    if (les) return { kind: 'learn', lvl: lvl, id: les.id, label: 'Learn: ' + les.name };
    var order = { started: 0, 'new': 1, star: 2, gold: 3 };
    var sk = (t.skills || []).map(function (s, i) { return { s: s, st: skillState(uid, s.id, r), i: i }; })
      .filter(function (x) { return x.st !== 'gold' && x.st !== 'star'; })
      .sort(function (a, b) { return order[a.st] - order[b.st] || a.i - b.i; })[0];
    if (sk) return { kind: 'practice', lvl: lvl, id: sk.s.id, label: (sk.st === 'started' ? 'Finish: ' : 'Practice: ') + sk.s.name };
    if (lvl === 'core' && m.advanced) return { kind: 'level', lvl: 'advanced', label: 'Core done! Start Advanced' };
    return { kind: 'test', lvl: lvl, label: 'Everything starred. Take the Test Lab' };
  }
  function unitStats(uid) {
    var m = META[uid], r = rec(uid), out = { les: 0, lesT: 0, star: 0, gold: 0, skT: 0, started: 0 };
    if (!m) return out;
    ['core', 'advanced'].forEach(function (lv) {
      var t = m[lv]; if (!t) return;
      (t.lessons || []).forEach(function (L) { out.lesT++; if ((r.les || {})[L.id]) out.les++; });
      (t.skills || []).forEach(function (s) {
        out.skT++;
        var st = skillState(uid, s.id, r);
        if (st === 'gold') { out.gold++; out.star++; } else if (st === 'star') out.star++; else if (st === 'started') out.started++;
      });
    });
    out.pct = out.lesT + out.skT ? Math.round(100 * (out.les + out.star) / (out.lesT + out.skT)) : 0;
    return out;
  }

  /* ---------- styles ---------- */
  var css = d.createElement('style');
  css.textContent = [
    '.mm-next{display:flex;align-items:center;gap:10px;margin:10px 12px 0;padding:10px 12px;border-radius:16px;background:var(--card);border:2px solid var(--accent);box-shadow:0 2px 0 rgba(0,0,0,.06)}',
    '.mm-next .mm-k{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--accent)}',
    '.mm-next .mm-l{font-weight:800;color:var(--ink);font-size:15px;line-height:1.25}',
    '.mm-next .mm-txt{flex:1;min-width:0}',
    '.mm-go{border:0;border-radius:12px;padding:10px 14px;font-weight:800;font-size:15px;background:var(--accent);color:#fff;white-space:nowrap;cursor:pointer;min-height:44px}',
    '.mm-map{font-size:13px;font-weight:800;color:var(--accent);text-decoration:none;white-space:nowrap}',
    '.mm-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-left:6px;vertical-align:middle;border:2px solid #9aa3b2;box-sizing:border-box}',
    '.mm-dot.started{background:#f5a524;border-color:#f5a524}.mm-dot.star{background:#22c55e;border-color:#22c55e}.mm-dot.gold{background:#eab308;border-color:#a16207;box-shadow:0 0 0 2px rgba(234,179,8,.35)}',
    '.mm-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:13px;color:var(--ink);opacity:.85;margin:8px 0 14px}',
    '.mm-bar{height:8px;border-radius:99px;background:rgba(127,127,127,.22);overflow:hidden}.mm-bar i{display:block;height:100%;background:var(--accent)}',
    '.mm-row-prog{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:12px;font-weight:700;opacity:.9}.mm-row-prog .mm-bar{flex:1;max-width:160px}',
    '.mm-grid{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:760px){.mm-grid{grid-template-columns:1fr 1fr}}',
    '.mm-card{display:block;text-decoration:none;color:var(--ink);background:var(--card);border-radius:18px;padding:14px;border:1px solid rgba(127,127,127,.25)}',
    '.mm-card.now{border:2px solid var(--accent)}',
    '.mm-card h3{margin:0 0 2px;font-size:17px}.mm-card .mm-sub{font-size:13px;opacity:.8}',
    '.mm-nums{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;margin:8px 0}.mm-nums b{font-size:16px}',
    '.mm-skills{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.mm-skills .mm-dot{margin:0}',
    '.mm-tag{display:inline-block;font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;background:var(--accent);color:#fff;margin-left:6px;vertical-align:middle}'
  ].join('\n');
  d.head.appendChild(css);

  var LEGEND = '<div class="mm-legend"><span><i class="mm-dot"></i> not tried</span><span><i class="mm-dot started"></i> started</span><span><i class="mm-dot star"></i> starred (3 right, 2 days)</span><span><i class="mm-dot gold"></i> mastered</span></div>';

  /* ---------- unit page ---------- */
  function unitPage() {
    var L = w.G5Lab, uid = L.unit.id;
    function bar() {
      var M = L.state(), st = nextStep(uid, M.lvl);
      var b = d.getElementById('mmNext');
      if (!b) {
        b = d.createElement('div'); b.id = 'mmNext'; b.className = 'mm-next';
        var tabs = d.getElementById('tabs');
        if (!tabs) return;
        tabs.parentNode.insertBefore(b, tabs.nextSibling);
      }
      if (!st) { b.style.display = 'none'; return; }
      b.style.display = '';
      /* Only rewrite when the step changed: rewriting on every tap made iPhone Safari swallow taps in Test Lab. */
      var key = st.kind + '|' + st.label;
      if (b.dataset.key === key) return;
      b.dataset.key = key;
      b.innerHTML = '<div class="mm-txt"><div class="mm-k">Next up</div><div class="mm-l">' + esc(st.label) + '</div></div>' +
        '<a class="mm-map" href="../map.html">Math Map</a><button class="mm-go" type="button">Go</button>';
      b.querySelector('.mm-go').onclick = function () { go(st); };
    }
    function go(st) {
      if (st.kind === 'learn') { L.show('learn'); }
      else if (st.kind === 'practice') { L.practice(st.id, st.lvl); }
      else if (st.kind === 'level') { var btn = d.querySelector('.lvl-toggle button[data-l="advanced"]'); if (btn) btn.click(); L.show('learn'); }
      else L.show('test');
      try { w.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    }
    function dots() {
      var r = rec(uid);
      d.querySelectorAll('#skillSeg button[data-sid]').forEach(function (b) {
        var st = skillState(uid, b.dataset.sid, r);
        var dot = b.querySelector('.mm-dot');
        if (!dot) { dot = d.createElement('i'); b.appendChild(dot); }
        dot.className = 'mm-dot ' + (st === 'new' ? '' : st);
        dot.title = { gold: 'Mastered', star: 'Starred', started: 'Started', 'new': 'Not tried yet' }[st];
      });
    }
    function refresh() { try { bar(); dots(); } catch (e) {} }
    w.addEventListener('g5lab:show', function () { setTimeout(refresh, 0); });
    var stage = d.getElementById('stage');
    if (stage && w.MutationObserver) {
      var t = null;
      new MutationObserver(function () { clearTimeout(t); t = setTimeout(refresh, 120); }).observe(stage, { childList: true, subtree: true });
    }
    refresh();
    loadMedals().then(refresh);
    if (/(^|[#&])next\b/.test(location.hash)) { var st = nextStep(uid, L.state().lvl); if (st) setTimeout(function () { go(st); }, 150); }
  }

  /* ---------- home page ---------- */
  function homePage() {
    function paint() {
      d.querySelectorAll('.hb-unit a[href^="units/unit"]').forEach(function (a) {
        var n = (a.getAttribute('href').match(/unit(\d+)\.html/) || [])[1];
        if (!n) return;
        var s = unitStats('u' + n);
        var host = a.querySelector('.hb-txt');
        if (!host) return;
        var row = host.querySelector('.mm-row-prog');
        if (!row) { row = d.createElement('span'); row.className = 'mm-row-prog'; host.appendChild(row); }
        row.innerHTML = s.les + s.star + s.started ? '<span class="mm-bar"><i style="width:' + s.pct + '%"></i></span><span>' + s.pct + '% · ' + s.star + ' ⭐</span>' : '<span style="opacity:.7">Not started</span>';
      });
    }
    var hero = d.getElementById('hero');
    if (hero && !d.getElementById('mmHeroBtn')) {
      var go = hero.querySelector('.hb-go');
      if (go) {
        var a = d.createElement('a'); a.id = 'mmHeroBtn'; a.className = 'hb-go'; a.href = 'map.html';
        a.style.marginLeft = '8px'; a.style.background = 'transparent'; a.style.border = '2px solid currentColor'; a.style.color = 'inherit';
        a.textContent = 'Math Map';
        go.after(a);
        go.href = go.getAttribute('href') + '#next';
        go.textContent = 'Next up in Unit ' + ((go.getAttribute('href').match(/unit(\d+)/) || [])[1] || '');
      }
    }
    paint();
    loadMedals().then(paint);
  }

  /* ---------- Math Map page ---------- */
  function mapPage(root) {
    function paint() {
      var cur = classUnit();
      var st = cur ? nextStep(cur.id) : null;
      var html = '';
      if (cur && st) {
        html += '<div class="mm-next" style="margin:0 0 16px"><div class="mm-txt"><div class="mm-k">Next up · Unit ' + cur.num + ' (in class)</div><div class="mm-l">' + esc(st.label) + '</div></div>' +
          '<a class="mm-go" style="text-decoration:none" href="units/unit' + cur.num + '.html#next">Go</a></div>';
      }
      html += LEGEND + '<div class="mm-grid">';
      ALL.forEach(function (u) {
        var s = unitStats(u.id), m = META[u.id], r = rec(u.id);
        var nx = nextStep(u.id);
        var skills = [];
        ['core', 'advanced'].forEach(function (lv) {
          ((m && m[lv] && m[lv].skills) || []).forEach(function (x) {
            var ss = skillState(u.id, x.id, r);
            skills.push('<i class="mm-dot ' + (ss === 'new' ? '' : ss) + '" title="' + esc((lv === 'advanced' ? 'Advanced: ' : '') + x.name) + '"></i>');
          });
        });
        html += '<a class="mm-card c-' + (u.color || 'teal') + (u === cur ? ' now' : '') + '" href="' + esc(u.file) + (nx ? '#next' : '') + '">' +
          '<h3>' + esc(u.emoji || '') + ' Unit ' + u.num + ': ' + esc(u.title) + (u === cur ? '<span class="mm-tag">In class</span>' : '') + (u.aap ? '<span class="mm-tag">AAP</span>' : '') + '</h3>' +
          '<div class="mm-sub">' + esc(u.short || u.blurb || '') + '</div>' +
          '<div class="mm-nums"><span><b>' + s.les + '/' + s.lesT + '</b> lessons</span><span><b>' + s.star + '/' + s.skT + '</b> skills ⭐</span><span><b>' + s.gold + '</b> mastered</span></div>' +
          '<div class="mm-bar"><i style="width:' + s.pct + '%"></i></div>' +
          '<div class="mm-skills">' + skills.join('') + '</div>' +
          (nx ? '<div class="mm-sub" style="margin-top:8px">Next: <b>' + esc(nx.label) + '</b></div>' : '') +
          '</a>';
      });
      html += '</div>';
      root.innerHTML = html;
    }
    paint();
    loadMedals().then(paint);
  }

  function boot() {
    var mapRoot = d.getElementById('mmMap');
    if (mapRoot) return mapPage(mapRoot);
    if (d.getElementById('hero') && d.getElementById('units')) return homePage();
    var tries = 0;
    (function wait() {
      if (w.G5Lab && d.getElementById('tabs')) return unitPage();
      if (++tries < 60) setTimeout(wait, 100);
    })();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
  w.MathMap = { nextStep: nextStep, unitStats: unitStats };
})(window);
