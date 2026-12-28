// ============================================================
// DICE: the DM's private dice roller (desk panel). See docs/rework/CONTRACT.md.
//   Dice.mount(el)          render the panel into el (several mounts share one state)
//   Dice.roll(expr, label)  roll now (stat-block clicks), returns the result
// Local only: nothing is written to Firebase.
// ============================================================
(function () {
  const DIE = [4, 6, 8, 10, 12, 20, 100];
  const MAX_DICE = 100;

  // Simple original silhouettes for the die buttons (24x24 viewBox)
  const SHAPE = {
    4: '<path d="M12 3L21.5 20H2.5z"/>',
    6: '<rect x="4" y="4" width="16" height="16" rx="3"/>',
    8: '<path d="M12 2L21 12 12 22 3 12z"/>',
    10: '<path d="M12 2L21 10 12 22 3 10z"/><path d="M3 10l9 3 9-3M12 13v9"/>',
    12: '<path d="M12 2.5l9 6.6-3.4 10.6H6.4L3 9.1z"/>',
    20: '<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z"/><path d="M12 2L7 14h10zM3.3 7L7 14M20.7 7L17 14M7 14l5 8 5-8"/>',
    100: '<path d="M8 3l6 6-6 12-6-12z"/><path d="M16 3l6 6-6 12-1.5-3"/>',
  };

  const S = {
    pool: { groups: [], mod: 0 },   // groups: [{ n, s, keep:null|{hi:bool,k} }]
    text: '',                       // what the expression box shows
    label: '',                      // label of the current pool (from Dice.roll), cleared when edited
    adv: null,                      // 'adv' | 'dis' | null
    last: null,                     // last result
    hist: [],                       // previous results, newest first
    msg: '',
    rolled: false,                  // true right after a roll: the next die click starts a fresh pool
  };
  const mounts = new Set();

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Fair random integer 1..n
  function rnd(n) {
    const buf = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n;
    let x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= lim);
    return 1 + (x % n);
  }

  // "2d6 + 1d20 - 1", "d20-1", "4d6kh3", "+4" (a bare modifier means d20 + it), "1d8+2 piercing"
  function parse(expr) {
    let s = String(expr || '').toLowerCase().replace(/[−–]/g, '-').replace(/[a-z]{3,}/g, '').replace(/\s+/g, '').replace(/d%/g, 'd100');
    if (!s) return { groups: [], mod: 0 };
    if (/^[+-]\d+$/.test(s)) s = 'd20' + s;
    const terms = s.match(/[+-]?[^+-]+/g);
    if (!terms || terms.join('') !== s) return null;
    const groups = []; let mod = 0, count = 0;
    for (const t of terms) {
      const sign = t[0] === '-' ? -1 : 1, body = t.replace(/^[+-]/, '');
      const m = body.match(/^(\d*)d(\d+)(?:(kh|kl|k|dh|dl)(\d+))?$/);
      if (m) {
        const n = m[1] ? parseInt(m[1], 10) : 1, sides = parseInt(m[2], 10);
        if (!n || sides < 2 || sides > 1000 || sign < 0) return null;
        count += n; if (count > MAX_DICE) return null;
        let keep = null;
        if (m[3]) {
          const x = parseInt(m[4], 10);
          if (m[3] === 'kh' || m[3] === 'k') keep = { hi: true, k: x };
          else if (m[3] === 'kl') keep = { hi: false, k: x };
          else if (m[3] === 'dl') keep = { hi: true, k: n - x };
          else keep = { hi: false, k: n - x };
          if (keep.k < 1) return null;
          if (keep.k >= n) keep = null;
        }
        const same = !keep && groups.find(g => g.s === sides && !g.keep);
        if (same) same.n += n; else groups.push({ n, s: sides, keep });
      } else if (/^\d+$/.test(body)) mod += sign * parseInt(body, 10);
      else return null;
    }
    return { groups, mod };
  }

  const groupText = g => g.n + 'd' + g.s + (g.keep ? (g.keep.hi ? 'kh' : 'kl') + g.keep.k : '');
  function poolText(p) {
    const d = p.groups.map(groupText).join(' + ');
    if (!p.mod) return d;
    if (!d) return String(p.mod);
    return d + (p.mod > 0 ? ' + ' : ' - ') + Math.abs(p.mod);
  }

  // Roll a parsed pool. adv: 'adv' | 'dis' | null (applies only when the pool has exactly one d20)
  function rollPool(pool, adv, label) {
    const d20s = pool.groups.reduce((a, g) => a + (g.s === 20 ? g.n : 0), 0);
    const single20 = d20s === 1;
    const useAdv = adv && single20 ? adv : null;
    let total = pool.mod, nat = null;
    const parts = pool.groups.map(g => {
      let dice;
      if (g.s === 20 && g.n === 1 && useAdv) {
        const a = rnd(20), b = rnd(20);
        const keepA = useAdv === 'adv' ? a >= b : a <= b;
        dice = [{ v: a, kept: keepA }, { v: b, kept: !keepA }];
      } else {
        dice = Array.from({ length: g.n }, () => ({ v: rnd(g.s), kept: true }));
        if (g.keep) {
          const order = dice.map((d, i) => i).sort((i, j) => g.keep.hi ? dice[j].v - dice[i].v : dice[i].v - dice[j].v);
          dice.forEach(d => { d.kept = false; });
          order.slice(0, g.keep.k).forEach(i => { dice[i].kept = true; });
        }
      }
      dice.forEach(d => { if (d.kept) total += d.v; });
      if (g.s === 20 && single20) nat = dice.find(d => d.kept).v;
      return { s: g.s, dice };
    });
    const advNote = useAdv ? (useAdv === 'adv' ? 'advantage' : 'disadvantage') : '';
    const expr = poolText(pool);
    const text = parts.map(p => '[' + p.dice.map(d => d.kept ? d.v : '~' + d.v + '~').join(', ') + ']').join(' + ')
      + (pool.mod ? (pool.mod > 0 ? ' + ' : ' - ') + Math.abs(pool.mod) : '') + ' = ' + total;
    return {
      label: label || expr, expr, total, nat, adv: advNote, mod: pool.mod, parts,
      dice: parts.map(p => p.dice.map(d => d.v)),
      text, at: Date.now(),
      advIgnored: !!adv && !single20,
    };
  }

  function sumHTML(r) {
    return r.parts.map(p => '[' + p.dice.map(d => d.kept ? '<b>' + d.v + '</b>' : '<s title="Dropped">' + d.v + '</s>').join(', ') + ']').join(' + ')
      + (r.mod ? (r.mod > 0 ? ' + ' : ' − ') + Math.abs(r.mod) : '') + ' = <b>' + r.total + '</b>';
  }

  function record(r) {
    if (S.last) S.hist.unshift(S.last);
    S.hist = S.hist.slice(0, 5);
    S.last = r;
  }

  function doRoll() {
    const p = parse(S.text);
    if (!p) { S.msg = 'Could not read that. Try 2d6+2, d20-1 or 4d6kh3.'; render(); return null; }
    if (!p.groups.length) { S.msg = 'Add a die first, or type something like 2d6+2.'; render(); return null; }
    S.pool = p; S.text = poolText(p);
    const r = rollPool(p, S.adv, S.label);
    S.msg = r.advIgnored ? 'Advantage and disadvantage only apply to a single d20, so this was rolled normally.' : '';
    record(r);
    S.rolled = true;
    render();
    return r;
  }

  function editPool(fn) {
    const p = parse(S.text) || S.pool;
    S.rolled = false;
    fn(p);
    S.pool = p; S.text = poolText(p); S.label = ''; S.msg = '';
  }

  // ---------- render ----------
  function html() {
    const p = parse(S.text) || S.pool, L = S.last;
    const count = s => p.groups.filter(g => g.s === s && !g.keep).reduce((a, g) => a + g.n, 0)
      + p.groups.filter(g => g.s === s && g.keep).reduce((a, g) => a + g.n, 0);
    const chips = [];
    p.groups.forEach((g, gi) => {
      for (let i = 0; i < g.n; i++) chips.push(`<button type="button" class="dice-chip" data-unroll="${gi}" aria-label="Remove one d${g.s}" title="Click to remove">d${g.s}${g.keep && i === 0 ? `<small>${g.keep.hi ? 'keep high' : 'keep low'} ${g.keep.k}</small>` : ''}</button>`);
    });
    if (p.mod) chips.push(`<span class="dice-modchip">${p.mod > 0 ? '+' : '−'}${Math.abs(p.mod)}</span>`);
    const natMark = L && L.nat === 20 ? '<em class="dice-nat hi">Natural 20</em>' : L && L.nat === 1 ? '<em class="dice-nat lo">Natural 1</em>' : '';
    return `<section class="dice" aria-label="Dice roller">
      <header class="dice-head"><h3>Dice</h3><span class="dice-note">Only you see these rolls.</span></header>
      <div class="dice-body">
        <div class="dice-build">
          <div class="dice-dierow" role="group" aria-label="Add dice">${DIE.map(n => { const c = count(n); return `<button type="button" class="dice-die${c ? ' has' : ''}" data-die="${n}" aria-label="Add a d${n}${c ? ', ' + c + ' in the tray' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${SHAPE[n]}</svg><span>d${n}</span>${c ? `<i class="dice-cnt">×${c}</i>` : ''}</button>`; }).join('')}</div>
          <div class="dice-tray" aria-label="Dice to roll">${chips.length ? chips.join('') : '<span class="dice-empty">Click a die to add it. Click again to add another.</span>'}</div>
          <div class="dice-row">
            <input type="text" class="dice-expr" value="${esc(S.text)}" placeholder="…or type 2d6+2" aria-label="Dice to roll. Enter rolls." spellcheck="false" autocomplete="off">
            <div class="dice-step" role="group" aria-label="Flat bonus"><span class="dice-lbl">Bonus</span><button type="button" class="x-btn small" data-mod="-1" aria-label="Bonus minus one">−</button><span class="dice-modval">${p.mod > 0 ? '+' + p.mod : p.mod}</span><button type="button" class="x-btn small" data-mod="1" aria-label="Bonus plus one">+</button></div>
          </div>
          <div class="dice-row">
            <button type="button" class="x-btn small toggle" data-adv="adv" aria-pressed="${S.adv === 'adv'}">Advantage</button>
            <button type="button" class="x-btn small toggle" data-adv="dis" aria-pressed="${S.adv === 'dis'}">Disadvantage</button>
            <span class="x-grow"></span>
            <button type="button" class="x-btn small" data-act="clear">Clear</button>
            <button type="button" class="x-btn primary" data-act="roll"><svg viewBox="0 0 24 24" aria-hidden="true">${SHAPE[20]}</svg>Roll</button>
          </div>
          <div class="dice-msg" role="status">${esc(S.msg)}</div>
        </div>
        <div class="dice-result" aria-live="polite">
          ${L ? `<div class="dice-label">${esc(L.label)}${L.adv ? ' · ' + L.adv : ''}</div>
            <div class="dice-total">${L.total}${natMark}</div>
            <div class="dice-sum">${sumHTML(L)}</div>`
          : '<div class="dice-sum dice-none">No rolls yet. Click a stat block attack to roll it here.</div>'}
          ${S.hist.length ? `<ol class="dice-hist" aria-label="Earlier rolls">${S.hist.map(h => `<li><span>${esc(h.label)}${h.adv ? ' · ' + h.adv : ''}</span><b>${h.total}</b></li>`).join('')}</ol>` : ''}
        </div>
      </div>
    </section>`;
  }

  function render() {
    mounts.forEach(el => {
      const a = document.activeElement, keep = a && el.contains(a) ? focusKey(a) : null;
      const caret = a && a.classList && a.classList.contains('dice-expr') ? a.selectionStart : null;
      el.innerHTML = html();
      wire(el);
      if (keep) {
        const f = el.querySelector(keep);
        if (f) { f.focus(); if (caret != null && f.setSelectionRange) { const c = Math.min(caret, f.value.length); f.setSelectionRange(c, c); } }
      }
    });
  }
  function focusKey(a) {
    if (a.classList.contains('dice-expr')) return '.dice-expr';
    for (const k of ['data-die', 'data-mod', 'data-adv', 'data-act']) if (a.hasAttribute(k)) return `[${k}="${a.getAttribute(k)}"]`;
    if (a.hasAttribute('data-unroll')) return '[data-act="roll"]';
    return null;
  }

  function wire(el) {
    const q = s => el.querySelectorAll(s);
    const ex = el.querySelector('.dice-expr');
    ex.addEventListener('input', () => {
      S.text = ex.value; S.label = ''; S.msg = ''; S.rolled = false;
      // Live update the tray if it parses, without losing the caret
      const p = parse(S.text); if (p) { S.pool = p; render(); }
    });
    ex.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); S.text = ex.value; doRoll(); } });
    q('[data-die]').forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.die;
      if (S.rolled) { S.text = ''; S.pool = { groups: [], mod: 0 }; }
      editPool(p => {
        if (p.groups.reduce((a, g) => a + g.n, 0) >= MAX_DICE) return;
        const g = p.groups.find(x => x.s === n && !x.keep); g ? g.n++ : p.groups.push({ n: 1, s: n, keep: null });
      });
      render();
    }));
    q('[data-unroll]').forEach(b => b.addEventListener('click', () => {
      const gi = +b.dataset.unroll;
      editPool(p => {
        const g = p.groups[gi]; if (!g) return;
        g.n--;
        if (g.keep && g.keep.k >= g.n) g.keep = null;
        if (g.n <= 0) p.groups.splice(gi, 1);
      });
      render();
    }));
    q('[data-mod]').forEach(b => b.addEventListener('click', () => { editPool(p => { p.mod += +b.dataset.mod; }); render(); }));
    q('[data-adv]').forEach(b => b.addEventListener('click', () => { S.adv = S.adv === b.dataset.adv ? null : b.dataset.adv; S.msg = ''; render(); }));
    q('[data-act="roll"]').forEach(b => b.addEventListener('click', () => { S.text = ex.value; doRoll(); }));
    q('[data-act="clear"]').forEach(b => b.addEventListener('click', () => {
      S.pool = { groups: [], mod: 0 }; S.text = ''; S.label = ''; S.adv = null; S.last = null; S.msg = '';
      render();
    }));
  }

  window.Dice = {
    mount(el) {
      if (!el) return;
      mounts.forEach(m => { if (!m.isConnected && m !== el) mounts.delete(m); });
      mounts.add(el);
      el.classList.add('dice-mount');
      render();
    },
    unmount(el) { mounts.delete(el); },
    // Roll right away into the panel (stat-block clicks). Returns the result or null.
    roll(expr, label) {
      const p = parse(expr);
      if (!p || !p.groups.length) { S.msg = 'Could not read "' + (expr || '') + '".'; render(); return null; }
      S.pool = p; S.text = poolText(p); S.label = label || '';
      return doRoll();
    },
    parse,
    get last() { return S.last; },
  };
})();
