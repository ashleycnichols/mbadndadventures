// ============================================================
// HANDOUTS + TAROKKA. See docs/rework/CONTRACT.md.
//   DM:      top button "Handouts" (table + desk) -> library drawer (dm/handoutLibrary),
//            Show to players writes session/handouts/<id>.
//            top button "Tarokka" (table) -> prepare five cards, Begin reading
//            writes session/tarokka, turn cards over one by one, close.
//   Players: toast when a new handout is shown, a viewer, a "Handouts" top button
//            (lit while one is unseen), and the Tarokka overlay with flipping cards.
// A face-down Tarokka card is written with an empty name/text; the DM's choice
// stays in dm/tarokkaDraft until the card is turned over.
// ============================================================
(function () {
  if (!window.Session) { console.warn('Handouts: Session missing'); return; }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const svg = (inner, cls) => `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
  const ICON = {
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M3 16l5-5 5 5 3-3 5 5"/>',
    cards: '<rect x="3" y="6" width="11" height="15" rx="2"/><path d="M9 3.5l9.5 2.6a2 2 0 0 1 1.4 2.4l-3 11"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };

  // ---------- shared dialog helper (native <dialog>: Escape closes) ----------
  function dialog(id, cls) {
    let d = document.getElementById(id);
    if (!d) {
      d = document.createElement('dialog');
      d.id = id; d.className = 'x-dialog ' + (cls || '');
      d.addEventListener('click', e => { if (e.target === d) d.close(); }); // click on the backdrop
      document.body.appendChild(d);
    }
    return d;
  }
  function openDialog(d) { if (!d.open) { try { d.showModal(); } catch { d.setAttribute('open', ''); } } }

  // ============================================================
  // HANDOUTS
  // ============================================================
  const shown = () => Session.get('handouts') || {};
  const library = () => (Session.get('dm') || {}).handoutLibrary || {};
  const seenKey = () => 'chronicler_seen_handouts_' + (state.campaignId || '');
  function seenMap() { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}'); } catch { return {}; } }
  function markSeen(h) { const m = seenMap(); m[h.id] = h.shownAt || 1; localStorage.setItem(seenKey(), JSON.stringify(m)); }
  const isUnseen = h => seenMap()[h.id] !== (h.shownAt || 1);
  const shownList = () => Object.values(shown()).filter(h => h && h.id).sort((a, b) => (b.shownAt || 0) - (a.shownAt || 0));
  const unseenList = () => shownList().filter(isUnseen);
  function when(t) {
    if (!t) return '';
    const d = new Date(t), now = new Date();
    const hm = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return d.toDateString() === now.toDateString() ? hm : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ', ' + hm;
  }

  // ---------- viewer (everyone) ----------
  function openViewer(h) {
    if (!h) return;
    const d = dialog('ho-viewer', 'ho-viewer');
    d.setAttribute('aria-label', h.title || 'Handout');
    d.innerHTML = `<div class="ho-sheet">
        <h2>${esc(h.title || 'Handout')}</h2>
        ${h.img ? `<img class="ho-img" src="${h.img}" alt="${esc(h.title || 'Handout')}">` : ''}
        ${h.text ? `<div class="ho-text">${esc(h.text)}</div>` : ''}
      </div>
      <div class="ho-foot"><span>${Session.isDM() ? 'Preview: what players see' : 'Shown by the DM · stays in your Handouts list'}</span><button type="button" class="x-btn" data-close>Close</button></div>`;
    $('[data-close]', d).onclick = () => d.close();
    openDialog(d);
    $('[data-close]', d).focus();
    if (!Session.isDM()) { markSeen(h); refreshPlayer(); }
  }

  // ---------- player: toast + list ----------
  let toastEl = null;
  function refreshPlayer() {
    if (Session.isDM()) { if (toastEl) toastEl.hidden = true; return; }
    const un = unseenList();
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'ho-toast'; toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    if (!un.length || !state.currentUser) { toastEl.hidden = true; toastEl.innerHTML = ''; }
    else {
      const h = un[0];
      toastEl.innerHTML = `${svg(ICON.image)}<span>The DM showed you a handout: <b>${esc(h.title || 'Untitled')}</b>${un.length > 1 ? ` <small>(${un.length - 1} more)</small>` : ''}</span><button type="button" class="x-btn small primary">Open</button>`;
      toastEl.querySelector('button').onclick = () => openViewer(h);
      toastEl.hidden = false;
    }
    Session.emit('buttons');
    const list = document.getElementById('ho-list');
    if (list && list.open) renderList(list);
  }

  function openList() {
    const d = dialog('ho-list', 'ho-drawer');
    d.setAttribute('aria-label', 'Handouts');
    renderList(d);
    openDialog(d);
  }
  function renderList(d) {
    const items = shownList();
    d.innerHTML = `<header class="ho-head"><h2>Handouts</h2><button type="button" class="x-btn small icon" data-close aria-label="Close">${svg(ICON.x)}</button></header>
      <div class="ho-scroll">${items.length ? `<ul class="ho-items">${items.map(h => `<li>
          <button type="button" class="ho-item" data-open="${esc(h.id)}">
            <span class="ho-thumb">${h.img ? `<img src="${h.img}" alt="">` : svg(ICON.image)}</span>
            <span class="ho-mn"><b>${esc(h.title || 'Untitled')}</b><small>${isUnseen(h) ? '<span class="ho-new">New</span> · ' : ''}Shown ${esc(when(h.shownAt))}</small></span>
          </button></li>`).join('')}</ul>`
        : '<p class="ho-empty">Nothing yet. When the DM shows you a handout it stays here.</p>'}</div>`;
    $('[data-close]', d).onclick = () => d.close();
    $$('[data-open]', d).forEach(b => b.onclick = () => { const h = shown()[b.dataset.open]; d.close(); openViewer(h); });
  }

  // ---------- DM: library drawer ----------
  let editing = null;      // null | { id, title, img, text } being edited (id may be new)
  let confirmDel = null;   // id awaiting delete confirmation
  function openDrawer() {
    const d = dialog('ho-drawer', 'ho-drawer');
    d.setAttribute('aria-label', 'Handouts');
    renderDrawer(d);
    openDialog(d);
  }
  function renderDrawer(d) {
    d = d || document.getElementById('ho-drawer');
    if (!d) return;
    const lib = Object.values(library()).filter(h => h && h.id).sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    const sh = shown();
    const form = editing ? `<form class="ho-form" novalidate>
        <h3>${library()[editing.id] ? 'Edit handout' : 'New handout'}</h3>
        <label class="x-field"><span>Title</span><input type="text" name="title" value="${esc(editing.title)}" placeholder="A sealed letter" required></label>
        <div class="x-field"><span>Picture <small>(optional)</small></span>
          <div class="ho-pic">${editing.img ? `<img src="${editing.img}" alt="">` : ''}<input type="file" accept="image/*" name="img" hidden tabindex="-1"><button type="button" class="x-btn small" data-pick>${editing.img ? 'Change picture' : 'Upload a picture'}</button>${editing.img ? '<button type="button" class="x-btn small" data-noimg>Remove</button>' : ''}<span class="ho-busy" hidden>Shrinking…</span></div></div>
        <label class="x-field"><span>Text <small>(optional)</small></span><textarea name="text" rows="5" placeholder="What the page says, or a note for the players">${esc(editing.text)}</textarea></label>
        <p class="ho-err" role="alert"></p>
        <div class="ho-acts"><button type="button" class="x-btn" data-cancel>Cancel</button><button type="submit" class="x-btn primary">Save handout</button></div>
      </form>` : `<button type="button" class="x-btn ho-add" data-add>+ Add a handout</button>`;
    const rows = lib.map(h => {
      const on = sh[h.id];
      return `<li class="ho-row${on ? ' on' : ''}">
        <button type="button" class="ho-thumb" data-preview="${esc(h.id)}" aria-label="Preview ${esc(h.title)}">${h.img ? `<img src="${h.img}" alt="">` : svg(ICON.image)}</button>
        <div class="ho-mn"><b>${esc(h.title || 'Untitled')}</b><small>${on ? `<span class="ho-live">Players can see it</span> · since ${esc(when(on.shownAt))}` : 'Not shown'}</small>
          ${h.text ? `<span class="ho-snip">${esc(h.text.slice(0, 90))}${h.text.length > 90 ? '…' : ''}</span>` : ''}
          <div class="ho-acts">
            ${on ? `<button type="button" class="x-btn small" data-hide="${esc(h.id)}">Hide from players</button>` : `<button type="button" class="x-btn small primary" data-show="${esc(h.id)}">Show to players</button>`}
            <button type="button" class="x-btn small" data-edit="${esc(h.id)}">Edit</button>
            ${confirmDel === h.id ? `<span class="ho-confirm">Delete for good? <button type="button" class="x-btn small danger" data-del-yes="${esc(h.id)}">Delete</button><button type="button" class="x-btn small" data-del-no>Keep</button></span>`
              : `<button type="button" class="x-btn small quiet" data-del="${esc(h.id)}">Delete</button>`}
          </div></div></li>`;
    }).join('');
    const fid = document.activeElement && d.contains(document.activeElement) ? document.activeElement.getAttribute('name') : null;
    d.innerHTML = `<header class="ho-head"><h2>Handouts</h2><span class="x-hint">Show one and it pops up for every player.</span><button type="button" class="x-btn small icon" data-close aria-label="Close">${svg(ICON.x)}</button></header>
      <div class="ho-scroll">${form}${lib.length ? `<ul class="ho-lib">${rows}</ul>` : (editing ? '' : '<p class="ho-empty">Your library is empty. Add a letter, a map scrap or a portrait, then show it when the moment comes.</p>')}</div>`;
    wireDrawer(d);
    if (fid) { const f = $(`[name="${fid}"]`, d); f && f.focus(); }
  }
  function wireDrawer(d) {
    $('[data-close]', d).onclick = () => d.close();
    const add = $('[data-add]', d);
    if (add) add.onclick = () => { editing = { id: Session.newId('ho'), title: '', img: '', text: '' }; renderDrawer(d); $('[name="title"]', d).focus(); };
    const f = $('.ho-form', d);
    if (f) {
      const F = f.elements;
      const sync = () => { editing.title = F.title.value; editing.text = F.text.value; };
      F.title.oninput = sync; F.text.oninput = sync;
      $('[data-pick]', d).onclick = () => F.img.click();
      $('[data-cancel]', d).onclick = () => { editing = null; renderDrawer(d); const a = $('[data-add]', d); a && a.focus(); };
      const noimg = $('[data-noimg]', d); if (noimg) noimg.onclick = () => { sync(); editing.img = ''; renderDrawer(d); };
      F.img.onchange = () => {
        const file = F.img.files && F.img.files[0]; if (!file) return;
        sync();
        $('.ho-busy', d).hidden = false;
        const r = new FileReader();
        r.onload = () => {
          const done = url => { if (!editing) return; editing.img = url; renderDrawer(d); };
          typeof compressImage === 'function' ? compressImage(r.result, 1600, 0.8, done) : done(r.result);
        };
        r.readAsDataURL(file);
      };
      f.onsubmit = e => {
        e.preventDefault(); sync();
        const title = editing.title.trim();
        if (!title) { $('.ho-err', d).textContent = 'Give it a title so you can find it again.'; F.title.focus(); return; }
        if (!editing.img && !editing.text.trim()) { $('.ho-err', d).textContent = 'Add a picture or some text.'; return; }
        const h = { id: editing.id, title, img: editing.img || '', text: editing.text || '' };
        Session.setDM('handoutLibrary/' + h.id, h);
        const live = shown()[h.id];
        if (live) Session.set('handouts/' + h.id, { ...h, shownAt: live.shownAt }); // keep players' copy up to date
        editing = null;
        renderDrawer(d);
      };
    }
    $$('[data-show]', d).forEach(b => b.onclick = () => {
      const h = library()[b.dataset.show]; if (!h) return;
      Session.set('handouts/' + h.id, { id: h.id, title: h.title || '', img: h.img || '', text: h.text || '', shownAt: Date.now() });
    });
    $$('[data-hide]', d).forEach(b => b.onclick = () => Session.set('handouts/' + b.dataset.hide, null));
    $$('[data-edit]', d).forEach(b => b.onclick = () => { const h = library()[b.dataset.edit]; if (!h) return; editing = { id: h.id, title: h.title || '', img: h.img || '', text: h.text || '' }; renderDrawer(d); $('[name="title"]', d).focus(); });
    $$('[data-preview]', d).forEach(b => b.onclick = () => openViewer(library()[b.dataset.preview]));
    $$('[data-del]', d).forEach(b => b.onclick = () => { confirmDel = b.dataset.del; renderDrawer(d); const y = $('[data-del-yes]', d); y && y.focus(); });
    $$('[data-del-no]', d).forEach(b => b.onclick = () => { confirmDel = null; renderDrawer(d); });
    $$('[data-del-yes]', d).forEach(b => b.onclick = () => {
      const id = b.dataset.delYes; confirmDel = null;
      Session.setDM('handoutLibrary/' + id, null);
      if (shown()[id]) Session.set('handouts/' + id, null);
      if (editing && editing.id === id) editing = null;
    });
  }
  // Re-render the open drawer when data changes, unless the DM is typing in the form
  function refreshDrawer() {
    const d = document.getElementById('ho-drawer');
    if (!d || !d.open) return;
    if (editing && d.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    renderDrawer(d);
  }

  // ============================================================
  // TAROKKA
  // ============================================================
  const SUITS = [
    { suit: 'Swords', names: ['Avenger', 'Paladin', 'Soldier', 'Mercenary', 'Myrmidon', 'Berserker', 'Hooded One', 'Dictator', 'Torturer'], master: 'Warrior' },
    { suit: 'Stars', names: ['Transmuter', 'Diviner', 'Enchanter', 'Abjurer', 'Elementalist', 'Evoker', 'Illusionist', 'Necromancer', 'Conjurer'], master: 'Wizard' },
    { suit: 'Coins', names: ['Swashbuckler', 'Philanthropist', 'Trader', 'Merchant', 'Guild Member', 'Beggar', 'Thief', 'Tax Collector', 'Miser'], master: 'Rogue' },
    { suit: 'Glyphs', names: ['Monk', 'Missionary', 'Healer', 'Shepherd', 'Druid', 'Anarchist', 'Charlatan', 'Bishop', 'Traitor'], master: 'Priest' },
  ];
  const HIGH = ['Artifact', 'Beast', 'Broken One', 'Dark Lord', 'Donjon', 'Executioner', 'Ghost', 'Horseman', 'Innocent', 'Marionette', 'Mists', 'Raven', 'Seer', 'Tempter'];
  const NUM = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  // The 54-card deck: 40 common (4 suits x 1-9 + Master) and 14 high cards
  const DECK = [];
  SUITS.forEach(s => {
    s.names.forEach((n, i) => DECK.push({ name: n, suit: s.suit, rank: i + 1, sub: NUM[i] + ' of ' + s.suit, deck: 'common' }));
    DECK.push({ name: s.master, suit: s.suit, rank: 10, sub: 'Master of ' + s.suit, deck: 'common' });
  });
  HIGH.forEach(n => DECK.push({ name: n, suit: 'High', sub: 'High card', deck: 'high' }));
  const card = name => DECK.find(c => c.name === name) || null;

  // Where each card sits in the cross (3x3 grid: col, row)
  const POS = [
    { pos: 1, short: 'The Tome', kind: 'A treasure', label: 'Where the Tome of Strahd lies', deck: 'common', col: 1, row: 2 },
    { pos: 2, short: 'The Holy Symbol', kind: 'A treasure', label: 'Where the Holy Symbol of Ravenkind lies', deck: 'common', col: 2, row: 1 },
    { pos: 3, short: 'The Sunsword', kind: 'A treasure', label: 'Where the Sunsword lies', deck: 'common', col: 3, row: 2 },
    { pos: 4, short: 'Your ally', kind: 'An ally', label: 'Who will help you against Strahd', deck: 'high', col: 2, row: 3 },
    { pos: 5, short: 'Strahd’s lair', kind: 'The enemy', label: 'Where Strahd waits in his castle', deck: 'high', col: 2, row: 2 },
  ];

  // Original suit marks (24x24, stroked)
  const GLYPH = {
    Swords: '<path d="M12 2.5l2 3V15h-4V5.5z"/><path d="M7 15h10M12 15v4.5"/><circle cx="12" cy="20.5" r="1.3"/>',
    Stars: '<path d="M12 2.8l2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.4l-5.6 3.4 1.5-6.3L3 9.3l6.4-.5z"/>',
    Coins: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><rect x="10.3" y="10.3" width="3.4" height="3.4"/>',
    Glyphs: '<path d="M12 2.5v19M6 6.5l6 5 6-5M6 17.5l6-5 6 5"/><circle cx="12" cy="12" r="1.2"/>',
    High: '<path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2.5M12 19.5V22"/>',
  };
  const BACK = '<circle cx="12" cy="12" r="6"/><path d="M14.6 7.4a5 5 0 1 0 0 9.2 6 6 0 0 1 0-9.2z"/><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4"/>';

  const reading = () => Session.get('tarokka') || null;
  const draftData = () => (Session.get('dm') || {}).tarokkaDraft || null;
  let draft = null; // DM's working copy: [{pos, name, text}]
  function loadDraft() {
    const d = draftData();
    draft = POS.map(p => { const c = d && d.cards && d.cards.find(x => x.pos === p.pos); return { pos: p.pos, name: c ? c.name || '' : '', text: c ? c.text || '' : '' }; });
  }
  let draftTimer = null;
  function saveDraft() { clearTimeout(draftTimer); draftTimer = setTimeout(() => Session.setDM('tarokkaDraft', { cards: draft }), 400); }

  // ---------- DM: prepare the reading ----------
  function openPrep() {
    loadDraft();
    const d = dialog('tk-prep', 'tk-prep');
    d.setAttribute('aria-label', 'Prepare a Tarokka reading');
    renderPrep(d);
    openDialog(d);
  }
  function options(sel, deck) {
    const grp = (label, list) => `<optgroup label="${label}">${list.map(c => `<option value="${esc(c.name)}"${c.name === sel ? ' selected' : ''}>${esc(c.name)} · ${esc(c.sub)}</option>`).join('')}</optgroup>`;
    const common = SUITS.map(s => grp(s.suit, DECK.filter(c => c.suit === s.suit)));
    const high = grp('High cards', DECK.filter(c => c.deck === 'high'));
    return `<option value="">Choose a card…</option>` + (deck === 'high' ? high + common.join('') : common.join('') + high);
  }
  function renderPrep(d) {
    const r = reading();
    d.innerHTML = `<header class="ho-head"><h2>Tarokka reading</h2><span class="x-hint">Choose the five cards and write what each one means in your own words. Players see the cards face down until you turn each one over.</span><button type="button" class="x-btn small icon" data-close aria-label="Close">${svg(ICON.x)}</button></header>
      <div class="ho-scroll"><ol class="tk-rows">${POS.map((p, i) => {
        const c = card(draft[i].name);
        return `<li class="tk-row">
          <span class="tk-mini${c ? '' : ' empty'}">${c ? svg(GLYPH[c.suit]) : p.pos}</span>
          <div class="tk-rowmain">
            <div class="tk-poslabel"><b>${p.pos} · ${esc(p.kind)}</b> <span>${esc(p.label)}</span></div>
            <select data-i="${i}" aria-label="Card ${p.pos}: ${esc(p.label)}">${options(draft[i].name, p.deck)}</select>
            <textarea data-t="${i}" rows="2" placeholder="What the card says, in your words (players read this when you turn it over)" aria-label="Meaning of card ${p.pos}">${esc(draft[i].text)}</textarea>
          </div></li>`;
      }).join('')}</ol></div>
      <footer class="tk-prepfoot"><p class="ho-err" role="alert"></p>
        <button type="button" class="x-btn" data-random>Draw at random</button>
        <span class="x-grow"></span>
        ${r && r.open ? '<button type="button" class="x-btn" data-view>Back to the reading</button>' : ''}
        <button type="button" class="x-btn primary" data-begin>${r && r.open ? 'Start a new reading' : 'Begin reading'}</button></footer>`;
    $('[data-close]', d).onclick = () => d.close();
    $$('select[data-i]', d).forEach(s => s.onchange = () => { draft[+s.dataset.i].name = s.value; saveDraft(); renderPrep(d); const n = $(`select[data-i="${s.dataset.i}"]`, d); n && n.focus(); });
    $$('textarea[data-t]', d).forEach(t => t.oninput = () => { draft[+t.dataset.t].text = t.value; saveDraft(); });
    $('[data-random]', d).onclick = () => {
      const pick = (pool, taken) => { const left = pool.filter(c => !taken.includes(c.name)); const buf = new Uint32Array(1); crypto.getRandomValues(buf); return left[buf[0] % left.length].name; };
      const taken = [];
      POS.forEach((p, i) => { const n = pick(DECK.filter(c => c.deck === p.deck), taken); taken.push(n); draft[i].name = n; });
      saveDraft(); renderPrep(d);
      $('[data-random]', d).focus();
    };
    const v = $('[data-view]', d); if (v) v.onclick = () => { d.close(); showOverlay(); };
    $('[data-begin]', d).onclick = () => {
      const missing = draft.filter(c => !c.name).map(c => c.pos);
      if (missing.length) { $('.ho-err', d).textContent = 'Choose a card for ' + (missing.length === 1 ? 'position ' : 'positions ') + missing.join(', ') + '.'; return; }
      const names = draft.map(c => c.name);
      if (new Set(names).size !== names.length) { $('.ho-err', d).textContent = 'Each card can only come up once.'; return; }
      clearTimeout(draftTimer); Session.setDM('tarokkaDraft', { cards: draft });
      Session.set('tarokka', { open: true, startedAt: Date.now(), cards: POS.map(p => ({ pos: p.pos, name: '', text: '', up: false })) });
      d.close();
      hiddenLocally = false;
    };
  }

  // ---------- overlay (everyone, table screen only) ----------
  let ov = null, hiddenLocally = false, lastSig = '';
  function buildOverlay() {
    ov = document.createElement('div');
    ov.className = 'tk-overlay'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Tarokka reading');
    ov.innerHTML = `<div class="tk-stage">
        <div class="tk-cross">${POS.map((p, i) => `<div class="tk-slot" style="grid-column:${p.col};grid-row:${p.row}">
          <button type="button" class="tk-card" data-card="${i}" aria-label="Card ${p.pos}, face down" title="${esc(p.pos + ' · ' + p.label)}">
            <span class="tk-inner"><span class="tk-back"><span class="tk-dmhint"></span>${svg(BACK)}<span class="tk-cap"><b>${p.pos}</b> ${esc(p.short)}</span></span><span class="tk-face"></span></span>
          </button>
        </div>`).join('')}</div>
        <aside class="tk-side">
          <h2>The Tarokka reading</h2>
          <p class="tk-lead"></p>
          <ol class="tk-said" aria-live="polite"></ol>
          <div class="tk-acts"></div>
        </aside></div>`;
    document.body.appendChild(ov);
    $$('.tk-card', ov).forEach(b => b.onclick = () => turnOver(+b.dataset.card));
  }
  function faceHTML(c, name) {
    const info = card(name) || { suit: 'High', sub: '' };
    const p = POS.find(x => x.pos === c.pos) || {};
    return `<span class="tk-suit">${svg(GLYPH[info.suit] || GLYPH.High)}</span><b class="tk-name">${esc(name)}</b><small>${esc(info.sub)}</small><span class="tk-cap"><b>${p.pos || ''}</b> ${esc(p.short || '')}</span>`;
  }
  function renderOverlay() {
    const r = reading();
    if (r && r.cards && !Array.isArray(r.cards)) r.cards = Object.keys(r.cards).sort((x, y) => x - y).map(k => r.cards[k]);
    if (Session.isDeskWindow || !state.currentUser) { if (ov) ov.hidden = true; return; }
    if (!r || !r.open || !Array.isArray(r.cards)) { if (ov) ov.hidden = true; hiddenLocally = false; lastSig = ''; return; }
    if (!ov) buildOverlay();
    const dm = Session.isDM();
    const sig = (r.startedAt || '') + ':' + r.cards.map(c => c.up ? 1 : 0).join('');
    if (sig !== lastSig) { hiddenLocally = false; lastSig = sig; } // a new card turned: show it again
    const dr = draftData();
    r.cards.forEach((c, i) => {
      const b = $(`.tk-card[data-card="${i}"]`, ov), p = POS[i];
      const up = !!c.up && !!c.name;
      if (up && b.dataset.name !== c.name) { $('.tk-face', b).innerHTML = faceHTML(c, c.name); b.dataset.name = c.name; }
      b.classList.toggle('up', up);
      b.setAttribute('aria-label', `Card ${p.pos}, ${up ? c.name : 'face down'}`);
      b.disabled = !dm || up;
      b.title = dm && !up ? 'Turn this card over for everyone' : '';
      const want = dr && dr.cards && dr.cards.find(x => x.pos === p.pos);
      $('.tk-dmhint', b).textContent = dm && !up && want && want.name ? want.name : '';
    });
    const upCards = r.cards.map((c, i) => ({ c, p: POS[i] })).filter(x => x.c.up && x.c.name);
    $('.tk-lead', ov).textContent = dm
      ? (upCards.length === r.cards.length ? 'Every card is turned over. Close the reading when you are done.' : 'Click a card to turn it over for everyone. Your choices show only to you.')
      : (upCards.length ? 'The DM turns the cards over one by one.' : 'Five cards lie face down. The DM will turn them over one by one.');
    $('.tk-said', ov).innerHTML = upCards.map(({ c, p }) => `<li><span class="tk-said-pos">${p.pos} · ${esc(p.label)}</span><b>${esc(c.name)}</b>${c.text ? `<p>${esc(c.text)}</p>` : ''}</li>`).join('');
    const acts = $('.tk-acts', ov);
    acts.innerHTML = dm
      ? `<button type="button" class="x-btn" data-hide>Hide for me</button><button type="button" class="x-btn" data-edit>Edit cards</button><button type="button" class="x-btn ${upCards.length === r.cards.length ? 'primary' : ''}" data-end>Close the reading</button>`
      : `<button type="button" class="x-btn" data-hide>Hide for now</button>`;
    $('[data-hide]', acts).onclick = () => { hiddenLocally = true; ov.hidden = true; };
    const ed = $('[data-edit]', acts); if (ed) ed.onclick = () => { hiddenLocally = true; ov.hidden = true; openPrep(); };
    const end = $('[data-end]', acts); if (end) end.onclick = () => Session.set('tarokka/open', false);
    ov.classList.toggle('dm', dm);
    const wasHidden = ov.hidden;
    ov.hidden = hiddenLocally;
    if (wasHidden && !ov.hidden) { const f = $('.tk-card:not([disabled])', ov) || $('[data-hide]', ov); f && f.focus({ preventScroll: true }); }
  }
  function showOverlay() { hiddenLocally = false; renderOverlay(); }
  function turnOver(i) {
    if (!Session.isDM()) return;
    const r = reading(); if (!r || !r.open) return;
    const dr = draftData(); const src = (dr && dr.cards && dr.cards.find(x => x.pos === POS[i].pos)) || (draft && draft[i]);
    if (!src || !src.name) return;
    // Write only this card so quick clicks on two cards don't overwrite each other
    Session.set('tarokka/cards/' + i, { pos: POS[i].pos, name: src.name, text: src.text || '', up: true });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov && !ov.hidden && !document.querySelector('dialog[open]')) { hiddenLocally = true; ov.hidden = true; }
  });

  // ============================================================
  // Top buttons
  // ============================================================
  Session.addTopButton({
    id: 'handouts-dm', label: 'Handouts', icon: ICON.image, roles: ['dm'], screens: ['table', 'desk'], order: 40,
    onClick: () => openDrawer(),
  });
  Session.addTopButton({
    id: 'handouts-player', label: 'Handouts', icon: ICON.image, roles: ['player'], screens: ['table'], order: 40,
    onClick: () => openList(),
    badge: () => unseenList().length || 0,
  });
  Session.addTopButton({
    id: 'tarokka', label: 'Tarokka', icon: ICON.cards, roles: ['dm'], screens: ['table'], order: 45,
    onClick: () => { const r = reading(); if (r && r.open) showOverlay(); else openPrep(); },
  });

  // ============================================================
  // Data
  // ============================================================
  Session.on('handouts', () => { refreshPlayer(); refreshDrawer(); });
  Session.on('dm', () => {
    refreshDrawer();
    const p = document.getElementById('tk-prep');
    if (ov && !ov.hidden) renderOverlay();
    if (p && !p.open) draft = null;
  });
  Session.on('tarokka', () => {
    renderOverlay();
    const p = document.getElementById('tk-prep');
    if (p && p.open && !p.contains(document.activeElement)) { loadDraft(); renderPrep(p); }
  });
  Session.on('launch', () => { refreshPlayer(); renderOverlay(); });

  window.Handouts = {
    openDrawer, openList, openViewer, openTarokka: openPrep, showTarokka: showOverlay,
    unseenCount: () => unseenList().length,
    DECK, POSITIONS: POS,
  };
})();
