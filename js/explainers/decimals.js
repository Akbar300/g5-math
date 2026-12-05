/* Explainers for Unit 5 decimal computation (5.CE.3).
   EX.build({ id: 'dec-mul', a: '3.4', b: '6' })              where the decimal point goes in a product
   EX.build({ id: 'dec-div', a: '7.65', b: 3 })                decimal ÷ whole number, shared out with base-ten blocks
   EX.build({ id: 'dec-est', op: '×', a: '4.82', b: '3.1' })   estimate to check (×, ÷ by a whole number, +, −)
   Every one takes wrong: the student's answer (optional) and shows where it goes wrong.
   All math is done on whole numbers of the smallest place, so there are no floating-point slips. */
(function (w) {
  'use strict';
  if (!w.EX || !w.EX.register) return;
  const P = w.EX.prim;
  const { span, ease, easeOut, lerp, at, txt, pop, shuffle, pick, clamp } = P;
  const r1 = P.r1;

  /* ---------- number helpers ---------- */
  const clean = (s) => String(s == null ? '' : s).replace(/[^\d.\-]/g, '');
  function dec(s) {                                   // '3.40' → { I: 34, p: 1 } (trailing zeros dropped)
    let x = clean(s);
    if (x.indexOf('.') >= 0) x = x.replace(/0+$/, '').replace(/\.$/, '');
    const i = x.indexOf('.');
    const p = i < 0 ? 0 : x.length - i - 1;
    return { I: parseInt(x.replace('.', ''), 10), p };
  }
  function raw(I, p) {                                // keeps trailing zeros: (2820, 3) → '2.820'
    let s = String(Math.abs(I));
    if (p <= 0) return (I < 0 ? '-' : '') + s + '0'.repeat(-p || 0);
    while (s.length <= p) s = '0' + s;
    return (I < 0 ? '-' : '') + s.slice(0, s.length - p) + '.' + s.slice(s.length - p);
  }
  function nice(I, p) {                               // (2820, 3) → '2.82'
    let s = raw(I, p);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  const val = (s) => { const d = dec(s); return d.I / Math.pow(10, d.p); };
  /* The student's answer counts only when it is a plain number (an MC sentence is not). */
  const numAns = (s) => { const x = String(s == null ? '' : s).trim(); return /^\$?\s*-?\d*\.?\d+\s*[a-zA-Z]{0,6}$/.test(x) ? clean(x) : null; };
  const same = (x, y) => Math.abs(x - y) < 1e-9;
  const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
  const placeWord = (n) => n === 1 ? '1 decimal place' : n + ' decimal places';
  /* Pad a quiz's wrong answers to 3 distinct ones that differ from the right one. */
  function three(right, cands, extra) {
    const out = [];
    cands.concat(extra || []).forEach((c) => {
      if (c == null) return;
      const s = String(c);
      if (!s || /NaN|undefined|Infinity/.test(s) || s === right || same(val(s), val(right)) || out.some((o) => same(val(o), val(s)))) return;
      if (out.length < 3) out.push(s);
    });
    return out;
  }
  /* A digit row centered at cx with the point drawn as a dot that can sit after any digit. */
  function digits(str, cx, cy, fs, cls, hide) {
    return at(cx, cy, 1, 1, txt(hide ? str.replace('.', '') : str, fs, cls || 'ex-big'));
  }

  /* =====================================================================
     dec-mul: where the decimal point goes in a product
     ===================================================================== */
  function estOf(v) {                                 // friendly estimate for a factor
    if (v >= 1) return Math.round(v);
    return Math.round(v * 10) / 10 || 0.1;
  }
  function mulExplainer(o) {
    const A = dec(o.a), B = dec(o.b);
    const a = raw(A.I, A.p), b = raw(B.I, B.p);
    const Pi = A.I * B.I, p = A.p + B.p;
    const ans = nice(Pi, p), ansRaw = raw(Pi, p);
    const va = A.I / Math.pow(10, A.p), vb = B.I / Math.pow(10, B.p);
    const ea = estOf(va), eb = estOf(vb), est = Math.round(ea * eb * 100) / 100;
    const big = va >= 1 && vb >= 1;
    const scenes = [];
    const q = `${a} × ${b}`;
    scenes.push({
      dur: 3400,
      cap: `<b>${q}</b> = ? The digits come from whole-number multiplying. The hard part is <b>where the decimal point goes</b>.`,
      draw(t) {
        const s = pop(t, 100);
        return at(200, 92, s.s, s.o, txt(q + ' = ?', 34, 'ex-big')) +
          at(200, 160, 1, easeOut(span(t, 1200, 1800)), txt('Two checks: estimate, and count places', 15, 'ex-teal-t'));
      }
    });
    /* estimate */
    const estCap = big
      ? `Estimate first. ${a} is about ${ea} and ${b} is about ${eb}, so the answer is near <b>${ea} × ${eb} = ${est}</b>.`
      : (va < 1 && vb < 1
        ? `Estimate first. Both numbers are less than 1, so the answer is <b>less than both</b> of them.`
        : `Estimate first. Multiplying by ${va < 1 ? a : b}, a number less than 1, makes <b>less than ${va < 1 ? b : a}</b>.${(va < 1 ? vb : va) >= 1 ? ` About ${ea} × ${eb} = ${est}.` : ''}`);
    const estLine = big || ((va < 1) !== (vb < 1) && (va < 1 ? vb : va) >= 1) ? `${ea} × ${eb} = ${est}` : `less than ${va < vb ? a : b}`;
    scenes.push({
      dur: 4600,
      cap: estCap,
      say: big ? `Estimate first. Round each number. ${ea} times ${eb} is ${est}.` : undefined,
      draw(t) {
        const r = easeOut(span(t, 300, 1000)), e = easeOut(span(t, 1500, 2200));
        let s = at(200, 40, 1, 1, txt(q, 22, 'ex-muted'));
        s += at(120, 92, 1, r, txt(a + ' ≈ ' + ea, 22, 'ex-big')) + at(280, 92, 1, r, txt(b + ' ≈ ' + eb, 22, 'ex-big'));
        s += at(200, 150, 1, e, `<rect x="-130" y="-24" width="260" height="48" rx="12" class="ex-tgt"/>` + txt(estLine, 22, 'ex-big'));
        s += at(200, 205, 1, easeOut(span(t, 2600, 3200)), txt('the answer should be close to this', 14, 'ex-teal-t'));
        return s;
      }
    });
    /* multiply as whole numbers */
    const wa = String(A.I), wb = String(B.I), wp = String(Pi);
    scenes.push({
      dur: 4200,
      cap: `Hide the points and multiply whole numbers: <b>${wa} × ${wb} = ${wp}</b>.`,
      draw(t) {
        const f = easeOut(span(t, 300, 1100)), m = easeOut(span(t, 1500, 2300));
        let s = at(200, 64, 1, 1 - f * 0.65, txt(q, 26, 'ex-big'));
        s += at(200, 124, 1, f, txt(wa + ' × ' + wb, 30, 'ex-big'));
        s += at(200, 182, 1, m, txt('= ' + wp, 34, 'ex-teal'));
        return s;
      }
    });
    /* place the point: count places and hop */
    const digs = wp.length >= p + 1 ? wp : '0'.repeat(p + 1 - wp.length) + wp;
    scenes.push({
      dur: 5600,
      cap: `Count decimal places: ${a} has ${A.p}, ${b} has ${B.p}. That is <b>${placeWord(p)}</b> in all, so the point hops ${p} place${p === 1 ? '' : 's'} left: <b>${ansRaw}</b>.`,
      say: `Count the decimal places in both numbers. ${p} in all, so the point hops ${p} place${p === 1 ? '' : 's'} to the left.`,
      draw(t) {
        const fs = 40, cw = fs * 0.62, n = digs.length;
        const x0 = 200 - (n * cw) / 2;
        let s = at(200, 36, 1, 1, txt(`${a} → ${A.p}   ${b} → ${B.p}   total ${p}`, 16, 'ex-muted'));
        for (let i = 0; i < n; i++) s += at(x0 + cw * (i + 0.5), 120, 1, 1, txt(digs[i], fs, 'ex-big'));
        const k = clamp(span(t, 1300, 1300 + 900 * Math.max(1, p)) * p, 0, p);
        const hop = Math.floor(k + 1e-6), frac = k - hop;
        const px = x0 + cw * (n - hop) - cw * frac;
        for (let j = 0; j < hop && j < p; j++) {
          const xa = x0 + cw * (n - j), xb = xa - cw;
          s += `<path d="M${r1(xa)} 146 Q${r1((xa + xb) / 2)} 168 ${r1(xb)} 146" class="ex-hop"/>`;
        }
        s += `<circle cx="${r1(px)}" cy="${r1(130 - Math.sin(frac * Math.PI) * 18)}" r="5.5" class="ex-dot-coral"/>`;
        s += at(200, 212, 1, easeOut(span(t, 1300 + 900 * p + 300, 1300 + 900 * p + 900)), txt('= ' + ansRaw + (ansRaw !== ans ? '  = ' + ans : ''), 24, 'ex-teal'));
        return s;
      }
    });
    /* check against the estimate: three cards */
    const opts3 = [Pi / Math.pow(10, p + 1), Pi / Math.pow(10, p), Pi / Math.pow(10, p - 1)];
    const lab3 = [nice(Pi, p + 1), ans, nice(Pi, p - 1)];
    scenes.push({
      dur: 4800,
      cap: `Check with the estimate: of ${lab3.join(', ')}, only <b>${ans}</b> is ${big ? 'close to ' + est : 'the right size'}.`,
      draw(t) {
        let s = at(200, 34, 1, 1, txt(big ? 'Which one is close to ' + est + '?' : 'Same digits, three places for the point', 16, 'ex-muted'));
        for (let i = 0; i < 3; i++) {
          const x = 70 + i * 130, ap = pop(t, 200 + i * 300);
          const ok = i === 1, judge = easeOut(span(t, 1800, 2400));
          s += at(x, 120, ap.s, ap.o, `<rect x="-58" y="-34" width="116" height="68" rx="12" class="${ok && judge > 0.5 ? 'ex-tgt' : 'ex-off'}"/>` + txt(lab3[i], lab3[i].length > 6 ? 18 : 24, 'ex-big'));
          if (judge > 0 && !ok) s += at(x, 120, 1, judge, `<line x1="-44" y1="26" x2="44" y2="-26" class="ex-strike"/>`);
          if (judge > 0) s += at(x, 178, 1, judge, txt(ok ? 'just right' : (i === 0 ? 'too small' : 'too big'), 14, ok ? 'ex-teal-t' : 'ex-coral-t'));
        }
        return s;
      }
    });
    /* trap */
    let trapS = null;
    const wn = numAns(o.wrong);
    if (wn && isFinite(val(wn)) && !same(val(wn), Pi / Math.pow(10, p))) trapS = wn;
    else if (A.p && B.p) trapS = nice(Pi, Math.max(A.p, B.p));          // counted one factor only
    else trapS = nice(Pi, p + 1);
    const tv = val(trapS), av = Pi / Math.pow(10, p);
    const why = same(tv * 10, av) || same(tv * 100, av) ? 'too small: the point went too far left'
      : same(tv, av * 10) || same(tv, av * 100) ? 'too big: the point did not move far enough'
        : 'not close to the estimate';
    scenes.push({
      dur: 4400,
      cap: `Trap: <b>${trapS}</b> is ${why}. ${A.p && B.p ? 'Count the places in <b>both</b> factors.' : 'Check the size with the estimate.'}`,
      draw(t) {
        const a1 = pop(t, 100), x = easeOut(span(t, 1000, 1500)), g = easeOut(span(t, 1800, 2400));
        return at(200, 50, 1, 1, txt(q, 22, 'ex-muted')) +
          at(200, 108, a1.s, a1.o, txt(trapS, 34, 'ex-coral-t')) +
          at(200, 108, 1, x, `<line x1="-70" y1="16" x2="70" y2="-16" class="ex-strike"/>`) +
          at(200, 180, 1, g, `<rect x="-90" y="-26" width="180" height="52" rx="12" class="ex-tgt"/>` + txt(ans, 28, 'ex-big'));
      }
    });
    /* quiz: same shape, new numbers */
    const Q = quizMul(A.p, B.p, big);
    return { title: `Place the point · ${q}`, scenes, quiz: Q };
  }
  function quizMul(pa, pb, big) {
    const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    pa = Math.min(pa, 2); pb = Math.min(pb, 2);
    for (let g = 0; g < 200; g++) {
      const A = pa === 0 ? ri(2, 9) : ri(11, 99), B = pb === 0 ? ri(2, 9) : (big ? ri(11, 49) : ri(2, 9));
      if (A % 10 === 0 || B % 10 === 0) continue;
      const a = raw(A, pa), b = raw(B, pb), Pi = A * B, p = pa + pb;
      if (!p) continue;
      const right = nice(Pi, p);
      const wrong = three(right, [nice(Pi, p + 1), nice(Pi, p - 1), nice(Pi, Math.max(pa, pb)), nice(Pi + 1, p)], [nice(Pi, p + 2), nice(Pi * 10, p - 1)]);
      if (wrong.length < 3) continue;
      return { q: `Your turn: <b>${a} × ${b}</b> = ?`, right, wrong,
        yes: `Yes! ${A} × ${B} = ${Pi}, and ${placeWord(p)} make ${right}.`,
        no: `${A} × ${B} = ${Pi}. Count the places: ${pa} + ${pb} = ${p}. So ${right}.` };
    }
    return { q: 'Your turn: <b>2.5 × 4</b> = ?', right: '10', wrong: ['1', '100', '0.1'], yes: 'Yes! 25 × 4 = 100, one place: 10.0 = 10.', no: '25 × 4 = 100, one decimal place: 10.' };
  }

  /* =====================================================================
     dec-div: decimal ÷ whole number, shared with base-ten blocks
     Pieces: one = square, tenth = rod, hundredth = small cube.
     ===================================================================== */
  function divFits(a, b) {
    const A = dec(a), d = +b;
    if (!(d >= 2 && d <= 9 && Math.floor(d) === d)) return false;
    if (A.p > 2 || A.I <= 0) return false;
    const H = A.I * Math.pow(10, 2 - A.p);            // dividend in hundredths
    if (H >= 1000) return false;                       // ones ≤ 9
    if (H % d !== 0) return false;                     // quotient ends by the hundredths
    const ones = Math.floor(H / 100), tenths = Math.floor(H / 10) % 10, r1 = ones % d;
    const t2 = tenths + r1 * 10, h3 = H % 10 + (t2 % d) * 10;
    return t2 <= 39 && h3 <= 39;                       // the pile fits on screen
  }
  function divExplainer(o) {
    const d = +o.b, A = dec(o.a);
    const H = A.I * Math.pow(10, 2 - A.p);
    const qH = H / d;
    const qS = nice(qH, 2);
    const aS = raw(A.I, A.p);
    const ones = Math.floor(H / 100), tenths = Math.floor(H / 10) % 10, hund = H % 10;
    /* sharing steps */
    const q1 = Math.floor(ones / d), r1o = ones - q1 * d;
    const t2 = tenths + r1o * 10, q2 = Math.floor(t2 / d), r2 = t2 - q2 * d;
    const h3 = hund + r2 * 10, q3 = Math.floor(h3 / d);
    const pq = qH % 100 === 0 ? 0 : qH % 10 === 0 ? 1 : 2;
    const pD = Math.max(A.p, pq);                      // places shown on paper (annexed zeros included)
    const annexT = A.p < 1 && pD >= 1, annexH = A.p < 2 && pD >= 2;
    const needsH = q3 > 0 || hund > 0;
    const groupW = Math.min(120, (384 - (d - 1) * 5) / d);
    const gx = (i) => 8 + i * (groupW + 5) + groupW / 2;

    /* draw a pile of pieces in a column (x0..x1), counts n of a kind */
    function piece(kind, x, y, s, cls) {
      if (kind === 'one') return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(17 * s)}" height="${r1(17 * s)}" rx="2" class="${cls || 'ex-on'}" stroke="var(--ink)" stroke-width="1"/>`;
      if (kind === 'ten') return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(4.5 * s)}" height="${r1(17 * s)}" rx="1" class="${cls || 'ex-on'}" stroke="var(--ink)" stroke-width=".8"/>`;
      return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(5.5 * s)}" height="${r1(5.5 * s)}" rx=".8" class="${cls || 'ex-on'}" stroke="var(--ink)" stroke-width=".6"/>`;
    }
    const PILE = { one: [12, 50], ten: [138, 50], hun: [282, 50] };
    function pilePos(kind, i) {
      const [x, y] = PILE[kind];
      if (kind === 'one') return [x + (i % 5) * 21, y + Math.floor(i / 5) * 21];
      if (kind === 'ten') return [x + (i % 10) * 8.5, y + Math.floor(i / 10) * 19];
      return [x + (i % 10) * 8.5, y + 4 + Math.floor(i / 10) * 9];
    }
    function groupPos(kind, g, i) {
      const cx = gx(g), left = cx - groupW / 2 + (groupW < 50 ? 3 : 6);
      if (kind === 'one') return [left + (i % 4) * 17, 132];
      if (kind === 'ten') return [left + (i % 5) * 6.5, 150 + Math.floor(i / 5) * 16];
      return [left + (i % 5) * 6.5, 184 + Math.floor(i / 5) * 7.5];
    }
    function pileLabels(o2) {
      return at(PILE.one[0] + 50, 34, 1, o2, txt('ones', 13, 'ex-muted')) + at(PILE.ten[0] + 40, 34, 1, o2, txt('tenths', 13, 'ex-muted')) +
        (needsH || annexH ? at(PILE.hun[0] + 40, 34, 1, o2, txt('hundredths', 13, 'ex-muted')) : '');
    }
    function groups(op) {
      let s = '';
      for (let g = 0; g < d; g++) {
        const cx = gx(g);
        s += `<rect x="${r1(cx - groupW / 2)}" y="128" width="${r1(groupW)}" height="74" rx="10" class="ex-pbar" opacity="${op}"/>` +
          `<rect x="${r1(cx - groupW / 2)}" y="128" width="${r1(groupW)}" height="74" rx="10" class="ex-pbar-edge" opacity="${op}" style="stroke-width:1.5"/>`;
      }
      return s;
    }
    /* state: how many of each kind are in the pile and in each group, plus moving pieces */
    function drawState(st, t, move) {
      let s = pileLabels(1) + groups(1);
      const kinds = [['one', st.pOne], ['ten', st.pTen], ['hun', st.pHun]];
      kinds.forEach(([k, n]) => { for (let i = 0; i < n; i++) { const [x, y] = pilePos(k, i); s += piece(k === 'hun' ? 'h' : k, x, y, 1); } });
      for (let g = 0; g < d; g++) {
        for (let i = 0; i < st.gOne; i++) { const [x, y] = groupPos('one', g, i); s += piece('one', x, y, 0.9); }
        for (let i = 0; i < st.gTen; i++) { const [x, y] = groupPos('ten', g, i); s += piece('ten', x, y, 0.9); }
        for (let i = 0; i < st.gHun; i++) { const [x, y] = groupPos('hun', g, i); s += piece('h', x, y, 0.9); }
      }
      if (move) s += move(t);
      return s;
    }
    /* a sharing animation: n per group of kind k flies from the pile (starting at pile index base) */
    function shareMove(kind, per, pileBase, groupBase, t0, t) {
      let s = '';
      const total = per * d;
      for (let j = 0; j < total; j++) {
        const g = j % d, i = groupBase + Math.floor(j / d);
        const f = ease(span(t, t0 + j * 140, t0 + j * 140 + 600));
        const [x0, y0] = pilePos(kind, pileBase + j), [x1, y1] = groupPos(kind, g, i);
        s += piece(kind === 'hun' ? 'h' : kind, lerp(x0, x1, f), lerp(y0, y1, f), lerp(1, 0.9, f));
      }
      return s;
    }
    const scenes = [];
    const lo = Math.floor(H / 100 / d), hi = lo + 1;
    scenes.push({
      dur: 4600,
      cap: `<b>${aS} ÷ ${d}</b>: share ${aS} into ${d} equal groups. Estimate: ${d * lo} ÷ ${d} = ${lo} and ${d * hi} ÷ ${d} = ${hi}, so the answer is <b>between ${lo} and ${hi}</b>.`,
      say: `Share ${aS} into ${d} equal groups. Estimate: the answer is between ${lo} and ${hi}.`,
      draw(t) {
        const g = easeOut(span(t, 1600, 2200));
        let s = at(200, 14, 1, 1, txt(`${aS} = ${ones} ones, ${tenths} tenths${hund ? ', ' + hund + ' hundredths' : ''}`, 13, 'ex-teal-t'));
        s += pileLabels(1);
        [['one', ones], ['ten', tenths], ['hun', hund]].forEach(([k, n]) => { for (let i = 0; i < n; i++) { const [x, y] = pilePos(k, i); const pp = pop(t, 100 + i * 60); s += at(0, 0, 1, pp.o, piece(k === 'hun' ? 'h' : k, x, y, 1)); } });
        s += groups(g);
        for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, g, txt('group ' + (i + 1), 12, 'ex-muted'));
        return s;
      }
    });
    /* share the ones */
    scenes.push({
      dur: 3200 + ones * 140,
      cap: q1 ? `Share the ones: ${ones} ÷ ${d} = <b>${q1} each</b>${r1o ? ', with <b>' + r1o + ' left over</b>' : ''}.` : `${ones} one${ones === 1 ? '' : 's'} can't go ${d} ways. Each group gets <b>0 ones</b>.`,
      draw(t) {
        const st = { pOne: ones - q1 * d, pTen: tenths, pHun: hund, gOne: 0, gTen: 0, gHun: 0 };
        const move = (tt) => shareMove('one', q1, st.pOne, 0, 300, tt);
        let s = drawState(st, t, move);
        const lab = easeOut(span(t, 600 + q1 * d * 140, 1200 + q1 * d * 140));
        for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, lab, txt(String(q1), 15, 'ex-big'));
        return s;
      }
    });
    /* trade leftover ones for tenths */
    if (r1o > 0) {
      scenes.push({
        dur: 3800,
        cap: (annexT ? `${aS} has no tenths showing, so <b>annex a zero</b>: ${aS} = ${raw(H / 10, 1)}. ` : '') + `Trade each leftover one for <b>10 tenths</b>. Now there are ${t2} tenths to share.`,
        draw(t) {
          const st = { pOne: 0, pTen: tenths, pHun: hund, gOne: q1, gTen: 0, gHun: 0 };
          let s = drawState(st, t);
          const f = ease(span(t, 400, 1600));
          for (let i = 0; i < r1o; i++) { const [x, y] = pilePos('one', i); s += at(0, 0, 1, 1 - f, piece('one', x, y, 1, 'ex-decider-fill')); }
          for (let i = 0; i < r1o * 10; i++) { const [x, y] = pilePos('ten', tenths + i); s += at(0, 0, 1, f, piece('ten', x, y, 1, 'ex-decider-fill')); }
          for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, 1, txt(String(q1), 15, 'ex-big'));
          return s;
        }
      });
    }
    /* share the tenths */
    scenes.push({
      dur: 3400 + q2 * d * 140,
      cap: `Share the tenths: ${t2} ÷ ${d} = <b>${q2} each</b>${r2 ? ', ' + r2 + ' left over' : ''}. The point goes after the ones: <b>${q1}.${q2}</b>${r2 ? ' so far' : ''}.`,
      draw(t) {
        const st = { pOne: 0, pTen: t2 - q2 * d, pHun: hund, gOne: q1, gTen: 0, gHun: 0 };
        const move = (tt) => shareMove('ten', q2, st.pTen, 0, 300, tt);
        let s = drawState(st, t, move);
        const lab = easeOut(span(t, 600 + q2 * d * 140, 1200 + q2 * d * 140));
        for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, 1, txt(lab > 0.5 ? q1 + '.' + q2 : String(q1), 15, 'ex-big'));
        return s;
      }
    });
    if (r2 > 0 || hund > 0) {
      if (r2 > 0) {
        scenes.push({
          dur: 3800,
          cap: (annexH ? `${aS} has no hundredths, so <b>annex a zero</b>: ${aS} = ${raw(H, 2)}. ` : '') + `Trade ${r2 === 1 ? 'the leftover tenth' : 'each leftover tenth'} for <b>10 hundredths</b>: ${h3} hundredths to share.`,
          draw(t) {
            const st = { pOne: 0, pTen: 0, pHun: hund, gOne: q1, gTen: q2, gHun: 0 };
            let s = drawState(st, t);
            const f = ease(span(t, 400, 1600));
            for (let i = 0; i < r2; i++) { const [x, y] = pilePos('ten', i); s += at(0, 0, 1, 1 - f, piece('ten', x, y, 1, 'ex-decider-fill')); }
            for (let i = 0; i < r2 * 10; i++) { const [x, y] = pilePos('hun', hund + i); s += at(0, 0, 1, f, piece('h', x, y, 1, 'ex-decider-fill')); }
            for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, 1, txt(q1 + '.' + q2, 15, 'ex-big'));
            return s;
          }
        });
      }
      scenes.push({
        dur: 3400 + q3 * d * 140,
        cap: `Share the hundredths: ${h3} ÷ ${d} = <b>${q3} each</b>. Nothing is left. Each group has <b>${qS}</b>.`,
        draw(t) {
          const st = { pOne: 0, pTen: 0, pHun: 0, gOne: q1, gTen: q2, gHun: 0 };
          const move = (tt) => shareMove('hun', q3, 0, 0, 300, tt);
          let s = drawState(st, t, move);
          const lab = easeOut(span(t, 600 + q3 * d * 140, 1200 + q3 * d * 140));
          for (let i = 0; i < d; i++) s += at(gx(i), 222, 1, 1, txt(lab > 0.5 ? qS : q1 + '.' + q2, 15, 'ex-big'));
          return s;
        }
      });
    }
    /* point straight up */
    const divS = raw(H / Math.pow(10, 2 - pD), pD);
    scenes.push({
      dur: 4600,
      cap: `On paper it is the same: the point in the answer goes <b>straight up</b> from the point in ${divS}. ${aS} ÷ ${d} = <b>${qS}</b>, between ${lo} and ${hi} as estimated.`,
      say: `On paper, the point in the answer goes straight up from the point in the number you divide. The answer is ${qS}.`,
      draw(t) {
        const fs = 34, cw = fs * 0.62;
        const n = divS.length, x0 = 170, y = 140;
        const qs = raw(qH / Math.pow(10, 2 - pD), pD);
        const qAligned = ' '.repeat(Math.max(0, n - qs.length)) + qs;
        let s = '';
        s += at(x0 - 30, y, 1, 1, txt(String(d), fs, 'ex-big'));
        s += `<path d="M${x0 - 10} ${y + 18} Q${x0} ${y - 6} ${x0 - 6} ${y - 30} L${r1(x0 + n * cw + 8)} ${y - 30}" class="ex-part" style="stroke-width:2.5"/>`;
        for (let i = 0; i < n; i++) s += at(x0 + cw * (i + 0.5), y, 1, 1, txt(divS[i], fs, 'ex-big'));
        const f = easeOut(span(t, 600, 1600));
        for (let i = 0; i < qAligned.length; i++) if (qAligned[i] !== ' ') s += at(x0 + cw * (i + 0.5), y - 50, 1, qAligned[i] === '.' ? 1 : f, txt(qAligned[i], fs, qAligned[i] === '.' ? 'ex-coral-t' : 'ex-teal'));
        const di = divS.indexOf('.');
        if (di >= 0) {
          const up = easeOut(span(t, 200, 900));
          s += `<line x1="${r1(x0 + cw * (di + 0.5))}" y1="${y - 10}" x2="${r1(x0 + cw * (di + 0.5))}" y2="${r1(y - 10 - 26 * up)}" class="ex-hop-big"/>`;
        }
        s += at(200, 216, 1, easeOut(span(t, 2000, 2600)), txt(`check: ${qS} × ${d} = ${aS}`, 16, 'ex-teal-t'));
        return s;
      }
    });
    /* trap */
    let trapS = String(qH), trapWhy = `${H % 100 === 0 ? '' : 'Dropping the point gives ' + qH + '. '}That is far from the estimate (${lo} to ${hi}).`;
    const wn = numAns(o.wrong);
    if (wn && isFinite(val(wn)) && !same(val(wn), qH / 100)) {
      trapS = wn; const tv = val(trapS);
      trapWhy = tv > hi ? `It is bigger than ${hi}, but the estimate says between ${lo} and ${hi}.` : tv < lo ? `It is smaller than ${lo}, but the estimate says between ${lo} and ${hi}.` : `Multiply back: ${trapS} × ${d} is not ${aS}.`;
    } else if (H % 10 !== 0 && qH % 10 !== 0) {
      trapS = String(qH);
    } else {
      trapS = nice(qH, 3); trapWhy = `The point slid one place too far. The estimate says between ${lo} and ${hi}.`;
    }
    if (same(val(trapS), qH / 100)) { trapS = nice(qH, 1); trapWhy = `That is 10 times too big. The estimate says between ${lo} and ${hi}.`; }
    scenes.push({
      dur: 4000,
      cap: `Trap: <b>${trapS}</b>? ${trapWhy}`,
      draw(t) {
        const a1 = pop(t, 100), x = easeOut(span(t, 1000, 1500)), g = easeOut(span(t, 1800, 2400));
        return at(200, 48, 1, 1, txt(`${aS} ÷ ${d}`, 22, 'ex-muted')) +
          at(200, 104, a1.s, a1.o, txt(trapS, 34, 'ex-coral-t')) +
          at(200, 104, 1, x, `<line x1="-60" y1="16" x2="60" y2="-16" class="ex-strike"/>`) +
          at(200, 178, 1, g, `<rect x="-80" y="-26" width="160" height="52" rx="12" class="ex-tgt"/>` + txt(qS, 28, 'ex-big'));
      }
    });
    return { title: `Share it out · ${aS} ÷ ${d}`, scenes, quiz: quizDiv() };
  }
  function makeDiv() {
    for (let g = 0; g < 300; g++) {
      const d = 2 + Math.floor(Math.random() * 6);
      const q = 101 + Math.floor(Math.random() * 300);      // quotient in hundredths
      const H = q * d;
      if (H >= 1000 || q % 10 === 0) continue;
      if (!divFits(H % 10 === 0 ? nice(H / 10, 1) : raw(H, 2), d)) continue;
      return { a: H % 10 === 0 ? nice(H / 10, 1) : raw(H, 2), b: d, qH: q, H };
    }
    return { a: '7.65', b: 3, qH: 255, H: 765 };
  }
  function quizDiv() {
    const z = makeDiv(), right = nice(z.qH, 2);
    const wrong = three(right, [String(z.qH), nice(z.qH, 3), nice(z.qH, 1), nice(z.qH + 10, 2)], [nice(z.qH - 10, 2), nice(z.qH * 10, 2)]);
    return { q: `Your turn: <b>${z.a} ÷ ${z.b}</b> = ?`, right, wrong,
      yes: `Yes! ${right} × ${z.b} = ${z.a}. The point went straight up.`,
      no: `Share it out, or divide ${z.H} hundredths by ${z.b}: ${z.qH} hundredths = ${right}. Check: ${right} × ${z.b} = ${z.a}.` };
  }

  /* =====================================================================
     dec-est: estimate to check (op: × ÷ + −)
     ===================================================================== */
  function estParts(op, a, b) {
    const va = val(a), vb = val(b);
    if (op === '÷') {
      const d = Math.round(vb);
      let m = Math.max(1, Math.round(va / d)) * d;                  // compatible number
      return { ea: m, eb: d, e: m / d, how: `${a} is close to ${m}, which ${d} divides evenly` };
    }
    const ea = va >= 1 ? Math.round(va) : Math.round(va * 10) / 10, eb = vb >= 1 ? Math.round(vb) : Math.round(vb * 10) / 10;
    const e = op === '×' ? ea * eb : op === '+' ? ea + eb : ea - eb;
    return { ea, eb, e: Math.round(e * 100) / 100, how: 'round each number to the nearest whole number' };
  }
  function exact(op, a, b) {
    const A = dec(a), B = dec(b);
    if (op === '×') return nice(A.I * B.I, A.p + B.p);
    const p = Math.max(A.p, B.p), x = A.I * Math.pow(10, p - A.p), y = B.I * Math.pow(10, p - B.p);
    if (op === '+') return nice(x + y, p);
    if (op === '−') return nice(x - y, p);
    /* ÷ by a whole number (quotient to the thousandths) */
    const q = Math.round(val(a) / val(b) * 1000);
    return nice(q, 3);
  }
  function estExplainer(o) {
    const op = o.op || '×', a = clean(o.a), b = clean(o.b);
    const E = estParts(op, a, b), ex = exact(op, a, b), exv = val(ex);
    let claim = null;
    const wn = numAns(o.wrong);
    if (wn && isFinite(val(wn)) && !same(val(wn), exv)) claim = wn;
    if (o.claim && !claim) claim = clean(o.claim);
    const q = `${a} ${op} ${b}`;
    const scenes = [];
    scenes.push({
      dur: 3600,
      cap: claim ? `Is <b>${q} = ${claim}</b> reasonable? An estimate tells you in seconds.` : `<b>${q}</b>: before (and after) you work it out, make a quick estimate.`,
      draw(t) {
        const s = pop(t, 100);
        return at(200, 90, s.s, s.o, txt(claim ? `${q} = ${claim} ?` : `${q} = ?`, claim ? 28 : 34, 'ex-big')) +
          at(200, 160, 1, easeOut(span(t, 1300, 1900)), txt('estimate → solve → check', 16, 'ex-teal-t'));
      }
    });
    /* round each */
    function mini(cx, v, e, t, t0) {
      const lo = Math.floor(v), hi = lo + 1;
      const W = 120, x0 = cx - W / 2;
      const f = easeOut(span(t, t0, t0 + 700));
      if (v < 1 || op === '÷') return at(cx, 120, 1, f, txt(`${nice(dec(String(v)).I, dec(String(v)).p)} ≈ ${e}`, 22, 'ex-big'));
      const px = x0 + (v - lo) * W, ex2 = x0 + (e - lo) * W;
      let s = `<line x1="${x0}" y1="130" x2="${x0 + W}" y2="130" class="ex-axis" opacity="${f}"/>`;
      s += at(x0, 150, 1, f, txt(String(lo), 14, 'ex-muted')) + at(x0 + W, 150, 1, f, txt(String(hi), 14, 'ex-muted'));
      s += `<line x1="${x0 + W / 2}" y1="124" x2="${x0 + W / 2}" y2="136" class="ex-ptick" opacity="${f}"/>`;
      s += at(px, 130, 1, f, '<circle r="6" class="ex-dot-coral"/>') + at(px, 108, 1, f, txt(nice(dec(String(v)).I, dec(String(v)).p), 15, 'ex-coral-t'));
      const g = easeOut(span(t, t0 + 900, t0 + 1500));
      s += g > 0 ? `<circle cx="${r1(lerp(px, ex2, g))}" cy="130" r="7" class="ex-dot-big"/>` : '';
      s += at(cx, 186, 1, g, txt('≈ ' + e, 22, 'ex-teal'));
      return s;
    }
    scenes.push({
      dur: 4800,
      cap: op === '÷' ? `Use a <b>compatible number</b>: ${E.how}. <b>${E.ea} ÷ ${E.eb} = ${E.e}</b>.` : `Round each number: ${a} ≈ <b>${E.ea}</b> and ${b} ≈ <b>${E.eb}</b>.`,
      draw(t) {
        if (op === '÷') {
          const f = pop(t, 200), g = easeOut(span(t, 1400, 2000));
          return at(200, 70, 1, 1, txt(q, 24, 'ex-muted')) + at(200, 128, f.s, f.o, txt(`${a} → ${E.ea}`, 26, 'ex-big')) +
            at(200, 190, 1, g, `<rect x="-100" y="-24" width="200" height="48" rx="12" class="ex-tgt"/>` + txt(`${E.ea} ÷ ${E.eb} = ${E.e}`, 22, 'ex-big'));
        }
        return at(200, 40, 1, 1, txt(q, 22, 'ex-muted')) + mini(105, val(a), E.ea, t, 300) + at(200, 130, 1, 1, txt(op, 26, 'ex-big')) + mini(295, val(b), E.eb, t, 1000);
      }
    });
    scenes.push({
      dur: 3600,
      cap: `Estimate: <b>${E.ea} ${op} ${E.eb} = ${E.e}</b>. The real answer should be close to ${E.e}.`,
      draw(t) {
        const g = pop(t, 200);
        return at(200, 60, 1, 1, txt(q, 22, 'ex-muted')) +
          at(200, 128, g.s, g.o, `<rect x="-120" y="-30" width="240" height="60" rx="14" class="ex-tgt"/>` + txt(`≈ ${E.e}`, 32, 'ex-big'));
      }
    });
    /* number line: estimate, exact, and the 10x-off answers */
    const cands = [{ s: ex, v: exv, ok: true }];
    const off = claim ? { s: claim, v: val(claim) } : { s: nice(dec(ex).I, dec(ex).p + 1), v: exv / 10 };
    const max = Math.max(E.e, exv) * 2 || 1;
    scenes.push({
      dur: 5200,
      cap: `On a number line, <b>${ex}</b> lands right next to ${E.e}. ${off.v > max ? '<b>' + off.s + '</b> is way off the line.' : '<b>' + off.s + '</b> is far away.'}`,
      draw(t) {
        const X0 = 30, X1 = 370, Y = 130, sx = (v) => X0 + (X1 - X0) * clamp(v / max, 0, 1);
        const f = easeOut(span(t, 200, 900));
        let s = `<line x1="${X0}" y1="${Y}" x2="${r1(lerp(X0, X1, f))}" y2="${Y}" class="ex-axis"/>`;
        s += at(X0, Y + 22, 1, f, txt('0', 14, 'ex-muted')) + at(X1, Y + 22, 1, f, txt(nice(Math.round(max * 100), 2), 14, 'ex-muted'));
        const e = easeOut(span(t, 900, 1500));
        s += at(sx(E.e), Y, 1, e, `<rect x="-26" y="-14" width="52" height="28" rx="8" class="ex-tgt" opacity=".6"/>`) + at(sx(E.e), Y + 40, 1, e, txt('≈ ' + E.e, 14, 'ex-teal-t'));
        const c = easeOut(span(t, 1800, 2400));
        s += at(sx(exv), Y, 1, c, '<circle r="7" class="ex-dot-big"/>') + at(sx(exv), Y - 26, 1, c, txt(ex, 16, 'ex-teal-t'));
        const d2 = easeOut(span(t, 2900, 3500));
        if (off.v > max) s += at(X1 - 4, Y - 26, 1, d2, txt(off.s + ' →', 16, 'ex-coral-t', 'end')) + at(X1 - 4, Y - 46, 1, d2, txt('way off the line', 12, 'ex-coral-t', 'end'));
        else s += at(sx(off.v), Y, 1, d2, '<circle r="6" class="ex-dot-coral"/>') + at(sx(off.v), Y + 62, 1, d2, txt(off.s, 15, 'ex-coral-t'));
        return s;
      }
    });
    scenes.push({
      dur: 4200,
      cap: claim ? `So <b>${claim}</b> is not reasonable. The answer is <b>${ex}</b>.` : `Trap: the same digits with the point in the wrong place (like <b>${off.s}</b>) are 10 times off. The estimate catches it.`,
      draw(t) {
        const a1 = pop(t, 100), x = easeOut(span(t, 900, 1400)), g = easeOut(span(t, 1700, 2300));
        return at(200, 50, 1, 1, txt(q, 22, 'ex-muted')) + at(200, 104, a1.s, a1.o, txt(off.s, 32, 'ex-coral-t')) +
          at(200, 104, 1, x, `<line x1="-70" y1="16" x2="70" y2="-16" class="ex-strike"/>`) +
          at(200, 178, 1, g, `<rect x="-90" y="-26" width="180" height="52" rx="12" class="ex-tgt"/>` + txt(ex, 28, 'ex-big'));
      }
    });
    return { title: `Estimate to check · ${q}`, scenes, quiz: quizEst(op) };
  }
  function quizEst(op) {
    for (let g = 0; g < 200; g++) {
      let a, b;
      if (op === '÷') { const d = 3 + Math.floor(Math.random() * 6), q = 101 + Math.floor(Math.random() * 800); if (q % 10 === 0) continue; a = raw(q * d, 2); b = String(d); }
      else { const A = 21 + Math.floor(Math.random() * 78), B = 21 + Math.floor(Math.random() * 68); if (A % 10 === 0 || B % 10 === 0) continue; a = raw(A, 1); b = raw(B, 1); }
      const right = exact(op === '÷' ? '÷' : op, a, b), D = dec(right);
      const wrong = three(right, [nice(D.I, D.p + 1), nice(D.I, D.p - 1), nice(D.I, D.p - 2)], [nice(D.I, D.p + 2)]);
      if (wrong.length < 3 || D.p > 3) continue;
      const E = estParts(op, a, b);
      return { q: `Your turn: use an estimate. Which is <b>${a} ${op} ${b}</b>?`, right, wrong,
        yes: `Yes! About ${E.ea} ${op} ${E.eb} = ${E.e}, and ${right} is close.`, no: `Estimate: ${E.ea} ${op} ${E.eb} = ${E.e}. Only ${right} is close to ${E.e}.` };
    }
    return { q: 'Your turn: use an estimate. Which is <b>4.9 × 3.1</b>?', right: '15.19', wrong: ['1.519', '151.9', '1519'], yes: 'Yes! About 5 × 3 = 15.', no: 'Estimate: 5 × 3 = 15. Only 15.19 is close.' };
  }

  /* ---------- matching practice questions after a miss ---------- */
  const plain = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/,/g, '').replace(/\s+/g, ' ');
  function matchMul(item, ctx) {
    const q = plain(item.q);
    if (/estimate/i.test(q) && !/digits/i.test(q)) return null;
    const re = /(\d*\.?\d+)\s*×\s*(\d*\.?\d+)/g;
    let m = null, x;
    while ((x = re.exec(q))) if (x[1].indexOf('.') >= 0 || x[2].indexOf('.') >= 0) { m = x; break; }
    if (!m) return null;
    const A = dec(m[1]), B = dec(m[2]);
    if (!(A.I > 0 && B.I > 0) || A.p + B.p > 4 || String(A.I * B.I).length > 6) return null;
    return { id: 'dec-mul', a: m[1], b: m[2], wrong: ctx && ctx.answer };
  }
  function matchDiv(item, ctx) {
    const q = plain(item.q);
    const m = /(\d*\.\d+)\s*÷\s*(\d)\b(?!\.)/.exec(q) || /\$(\d+\.\d+) is shared equally by (\d) /.exec(q);
    if (!m || !divFits(m[1], m[2])) return null;
    return { id: 'dec-div', a: m[1], b: +m[2], wrong: ctx && ctx.answer };
  }
  function matchEst(item, ctx) {
    const q = plain(item.q);
    if (!/estimate|reasonable/i.test(q)) return null;
    const m = /(\d*\.?\d+)\s*([×÷+−])\s*(\d*\.?\d+)/.exec(q);
    if (!m || (m[1].indexOf('.') < 0 && m[3].indexOf('.') < 0)) return null;
    if (m[2] === '÷' && (m[3].indexOf('.') >= 0 || +m[3] < 2)) return null;
    const c = /=\s*(\d*\.?\d+)\s*\.?\s*Is that reasonable/i.exec(q);
    return { id: 'dec-est', op: m[2], a: m[1], b: m[3], claim: c ? c[1] : null, wrong: ctx && ctx.answer };
  }

  w.EX.register('dec-mul', { build: mulExplainer, label: (o) => `place the point in ${o.a} × ${o.b}`, match: matchMul, order: 40 });
  w.EX.register('dec-div', { build: divExplainer, label: (o) => `share ${o.a} into ${o.b} groups`, match: matchDiv, order: 41 });
  w.EX.register('dec-est', { build: estExplainer, label: (o) => `estimate ${o.a} ${o.op || '×'} ${o.b}`, match: matchEst, order: 30 });
  w.EX.dec = { dec, raw, nice, divFits, makeDiv, exact, estParts };
})(window);
