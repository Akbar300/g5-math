/* Scratch pad (Dec 2 2026): a finger/stylus drawing area on every question card, so working out
   (long division, partial products, word-problem notes) happens on screen instead of on paper.
   - Lab.renderItem calls Scratch.attach(card, questionEl). Each card gets its own pad, so "Try another"
     / "Next" start with a clean pad.
   - Opens by itself on questions that need working out (word problems, 3+ numbers, multi-digit × ÷ + −),
     and fills the empty space under the answer box. Quick ones (rounding, place value, compare) get the button only.
   - The pad height choice (↕️) is remembered on this device (g5lab:scratchH).
   - Never logs anything and never counts as an answer.
   - Only the first finger that touches the pad draws; a thumb resting elsewhere doesn't break a stroke. */
(function (w) {
    const HKEY = 'g5lab:scratchH';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const dark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  const SIZES = [220, 340, 480];

  function attach(card, after, o) {
    o = o || {};
    if (!card || card.querySelector('.sp-wrap')) return null;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'sp-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '✏️ Scratch pad';

    const wrap = document.createElement('div');
    wrap.className = 'sp-wrap';
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="sp-tools" role="toolbar" aria-label="Scratch pad tools">' +
      '<button type="button" class="sp-b on" data-t="pen" aria-pressed="true">✏️ Pen</button>' +
      '<button type="button" class="sp-b" data-t="erase" aria-pressed="false">🧽 Erase</button>' +
      '<button type="button" class="sp-b" data-a="undo">↩️ Undo</button>' +
      '<button type="button" class="sp-b" data-a="clear">🗑️ Clear</button>' +
      '<button type="button" class="sp-b" data-a="size" aria-label="Make the pad taller or shorter">↕️</button>' +
      '</div><div class="sp-area"><canvas class="sp-canvas" aria-label="Scratch pad. Draw with your finger."></canvas>' +
      '<div class="sp-hint">Work it out here. This is just for you; it is not checked.</div></div>';

    const meta = card.querySelector('.q-meta');
    if (meta) meta.appendChild(toggle); else card.insertBefore(toggle, card.firstChild);
    /* Under the answer, feedback and explanation, above the Next bar, so it takes the card's empty space. */
    const actions = card.querySelector(':scope > .q-actions');
    if (actions) card.insertBefore(wrap, actions);
    else (after && after.parentNode === card ? after : card.firstChild).after(wrap);

    const canvas = wrap.querySelector('.sp-canvas');
    const area = wrap.querySelector('.sp-area');
    const hint = wrap.querySelector('.sp-hint');
    const ctx = canvas.getContext('2d');
    const strokes = []; // {erase, w, pts:[[x,y],...]} in CSS px
    let tool = 'pen', cur = null, activeId = null, cssW = 0, cssH = 0;
    let sizeIdx = Math.max(0, Math.min(SIZES.length - 1, +get(HKEY, 0) || 0));

    function grid() { ctx.clearRect(0, 0, canvas.width, canvas.height); }
    function dpr() { return Math.min(3, w.devicePixelRatio || 1); }
    function drawStroke(st) {
      const r = dpr();
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      ctx.strokeStyle = st.erase ? '#000' : (dark() ? '#f3f6fd' : '#1b2437');
      ctx.lineWidth = st.w * r;
      ctx.beginPath();
      const p = st.pts;
      ctx.moveTo(p[0][0] * r, p[0][1] * r);
      if (p.length === 1) ctx.lineTo(p[0][0] * r + .1, p[0][1] * r);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * r, p[i][1] * r);
      ctx.stroke();
      ctx.restore();
    }
    function redraw() {
      grid();
      // The grid is the CSS background of .sp-area; the eraser cuts ink out of the canvas (destination-out).
      strokes.forEach(drawStroke);
      hint.hidden = strokes.length > 0;
    }
    function fit() {
      if (wrap.hidden) return;
      area.style.minHeight = SIZES[sizeIdx] + 'px';
      const wpx = area.clientWidth, h = area.clientHeight;
      if (!wpx || !h) return;
      if (wpx === cssW && h === cssH) return;
      cssW = wpx; cssH = h;
      canvas.style.width = wpx + 'px';
      canvas.style.height = h + 'px';
      canvas.width = Math.round(wpx * dpr());
      canvas.height = Math.round(h * dpr());
      redraw();
    }
    function pt(e) { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }

    canvas.addEventListener('pointerdown', (e) => {
      if (activeId !== null || e.button > 0) return;
      e.preventDefault();
      activeId = e.pointerId;
      try { canvas.setPointerCapture(activeId); } catch (_) {}
      cur = { erase: tool === 'erase', w: tool === 'erase' ? 22 : (e.pointerType === 'pen' ? 2.5 : 3.5), pts: [pt(e)] };
      strokes.push(cur);
      hint.hidden = true;
      drawStroke(cur);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId || !cur) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (evs.length ? evs : [e]).forEach((ev) => cur.pts.push(pt(ev)));
      const last = { erase: cur.erase, w: cur.w, pts: cur.pts.slice(-(evs.length + 1)) };
      drawStroke(last);
    });
    const end = (e) => { if (e.pointerId !== activeId) return; activeId = null; cur = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);

    wrap.querySelector('.sp-tools').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.t) {
        tool = b.dataset.t;
        wrap.querySelectorAll('[data-t]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      } else if (b.dataset.a === 'undo') { strokes.pop(); redraw(); }
      else if (b.dataset.a === 'clear') { strokes.length = 0; redraw(); }
      else if (b.dataset.a === 'size') { sizeIdx = (sizeIdx + 1) % SIZES.length; set(HKEY, sizeIdx); cssH = 0; fit(); }
    });

    function open(on) {
      wrap.hidden = !on;
      toggle.classList.toggle('on', on);
      toggle.setAttribute('aria-expanded', String(on));
      toggle.innerHTML = on ? '✏️ Hide pad' : '✏️ Scratch pad';
      if (on) requestAnimationFrame(fit);
    }
    toggle.addEventListener('click', (e) => { e.stopPropagation(); open(wrap.hidden); });

    if (w.ResizeObserver) new ResizeObserver(() => fit()).observe(area);
    if (w.MutationObserver) new MutationObserver(() => { if (!wrap.hidden) redraw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /* Decide after the card's answer area is built: cards with their own paper work area keep the button only. */
    if (o.auto) requestAnimationFrame(() => { if (!card.querySelector('.paper-wrap') && needsWork(o.item, after)) open(true); });
    return { open, clear: () => { strokes.length = 0; redraw(); } };
  }

  /* Does this question need working out? Word problems, multi-part items, 3+ numbers, or an operation on
     big enough numbers (2-digit × 2-digit, 3+ digit ÷, long decimal + −). Quick skills stay closed. */
  function needsWork(item, qEl) {
    item = item || {};
    if (item.wp || item.type === 'multi') return true;
    const text = String((qEl && qEl.textContent) || item.q || '').replace(/\s+/g, ' ');
    if (/\bround|nearest|which place|place value|value of the digit|in word form|expanded form|compare|greatest|least|order these|estimate/i.test(text)) return false;
    const nums = (text.match(/\d[\d,]*(?:\.\d+)?|\.\d+/g) || []);
    if (nums.length >= 3) return true;
    if (nums.length < 2) return false;
    const dig = nums.map((n) => n.replace(/[^\d]/g, '').replace(/^0+/, '').length).sort((a, b) => b - a);
    if (/[÷]|divid|quotient|split .* equally|shared equally/i.test(text)) return dig[0] >= 3;
    if (/[×*]|times|product|multiply/i.test(text)) return dig[0] + dig[1] >= 4;
    if (/[+−-]|sum|difference|in all|altogether|how many more|left/i.test(text)) return dig[0] + dig[1] >= (nums.some((x) => x.indexOf('.') >= 0) ? 4 : 6);
    return false;
  }

  w.Scratch = { attach, needsWork };
})(window);
