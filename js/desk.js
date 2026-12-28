// ============================================================
// DESK: the DM's second screen. See docs/rework/CONTRACT.md (Desk row).
//   left   encounters (ENCOUNTERS + dm/progress), the picked fight's card, notes (dm/notes)
//   middle combat tracker (dm/tracker), dice (#desk-dice -> Dice.mount)
//   right  stat block of the selected monster, music (#desk-music -> Music.mountDM)
// Exposes window.Desk = { render, startCombat, endCombat, nextTurn, openMapPicker, closeMapPicker }
// Monster HP lives only in dm/...; session/combat gets the public order (no HP, no init).
// ============================================================
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const h = s => (s === null || s === undefined) ? '' : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const mod = n => Math.floor(((+n || 10) - 10) / 2);
  const sgn = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  const d20 = () => 1 + Math.floor(Math.random() * 20);
  const CONDS = () => (typeof CONDITION_LIST !== 'undefined' ? CONDITION_LIST : ['Blinded', 'Charmed', 'Deafened', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious']);

  // ---------- icons (one stroke family) ----------
  const P = {
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    show: '<path d="M4 12h12M12 6l6 6-6 6"/>',
    next: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    swords: '<path d="M4 4l10 10M14 18l4-4M16 16l4 4M20 4L10 14M6 14l4 4M8 16l-4 4"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    setup: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13"/><path d="M12 7c-2-4-6-3-5-.5M12 7c2-4 6-3 5-.5"/>',
  };
  const ic = n => `<svg class="dk-ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  // Magic items (js/items.js): the DM gives loot; the player reviews and confirms it on their screen
  const canGive = () => !!(window.Items && typeof Items.openGivePicker === 'function');
  function giveItem(charId) { try { Items.openGivePicker(charId || undefined); } catch (e) { console.warn('Items.openGivePicker', e); } }

  // Book data (window.ENCOUNTERS / window.MONSTERS) starts empty and is filled in place from dm/book:
  // always read it here, at render time, never keep a copy.
  const encounters = () => (Array.isArray(window.ENCOUNTERS) ? window.ENCOUNTERS : []);
  function monsters() {
    let list = null;
    try { if (window.Workshop && typeof Workshop.allMonsters === 'function') list = Workshop.allMonsters(); } catch (e) { console.warn(e); }
    if (!list || (typeof list === 'object' && !Object.keys(list).length)) list = window.MONSTERS || [];
    return (Array.isArray(list) ? list : Object.values(list)).filter(Boolean);
  }
  const monster = id => monsters().find(m => m && m.id === id) || null;
  const encById = id => encounters().find(e => e.id === id) || null;
  // the desk's own top bar shows the campaign logo, or its name
  function deskBrand() {
    const ci = (typeof campaignInfo !== 'undefined' && campaignInfo) || {};
    return ci.logo ? `<img class="dk-logo" src="${h(ci.logo)}" alt="${h(ci.name || 'The Chronicler')}">` : h(ci.name || 'The Chronicler');
  }
  const bookTitle = () => { const b = dm().book; return (b && (b.title || b.source)) || ''; };

  // ---------- DM data (local cache, updated optimistically, replaced by Firebase echoes) ----------
  let dmCache = {};
  const dm = () => dmCache || {};
  const tracker = () => dm().tracker || {};
  const combs = () => tracker().combatants || {};
  function writeDM(path, value) {
    const ks = path.split('/'); let o = dmCache = dmCache || {};
    for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (value === null || value === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(value));
    if (window.Session) Session.setDM(path, value === undefined ? null : value);
  }
  const setComb = (key, patch) => { const c = { ...(combs()[key] || {}), ...patch, key }; writeDM('tracker/combatants/' + key, c); return c; };

  // The window that holds the live map: the table window that opened this desk, else this one
  function host() {
    try { if (window.opener && !window.opener.closed && typeof window.opener.openMapLocally === 'function') return window.opener; } catch (e) { /* cross-origin */ }
    return window;
  }
  // state and mapState are top-level `let`s (not window properties), so read the host's through eval
  function hostVar(name) {
    const w = host();
    if (w === window) return name === 'state' ? state : (typeof mapState !== 'undefined' ? mapState : null);
    try { return w.eval(name); } catch (e) { return null; }
  }
  const hostMapView = () => { const w = host(); return w.MapView || window.MapView || null; };

  // ---------- local UI state ----------
  const U = {
    encSel: null,          // encounter id whose card is open
    selKey: null,          // combatant key shown in the stat block
    lastRoll: null,        // fallback roller output when Dice is missing
    flash: '', flashT: null,
    shareInit: localStorage.getItem('chronicler_desk_share_init') !== '0',
    notesDraft: null,      // notes typed but not saved yet
    encChap: localStorage.getItem('chronicler_desk_chap') || '',   // chapter shown in the fight list
    encQ: '',              // fight search text (searches every chapter)
    hideDone: localStorage.getItem('chronicler_desk_hidedone') === '1',
    midView: null, midViewAt: null,   // 'rooms' | 'tracker' chosen by hand, and whether combat was on then
    roomId: null,          // room open in the Room view
    roomQ: '',             // jump box text
  };
  function flash(msg) { U.flash = msg; clearTimeout(U.flashT); U.flashT = setTimeout(() => { U.flash = ''; schedule(); }, 6000); schedule(); }

  // ---------- tokens and maps ----------
  function findToken(tokenId) {
    if (!tokenId) return null;
    try {
      const ms = hostVar('mapState');
      const t = ms && (ms.tokens || []).find(t => t.id === tokenId);
      if (t) return t;
      for (const m of (hostVar('state') || state).maps || []) { const x = (m.tokens || []).find(t => t.id === tokenId); if (x) return x; }
    } catch (e) { /* ignore */ }
    return null;
  }
  const maps = () => (state.maps || []);
  const mapById = id => maps().find(m => m.id === id) || null;
  function encMap(enc) {
    if (!enc) return null;
    const ms = maps();
    if (enc.mapId) { const m = mapById(enc.mapId); if (m) return m; }
    // match on whole words, so "Barovia (Lands of Barovia)" finds that map and not "Village of Barovia";
    // map names may keep their file-name dressing ("01 - … (p36)"), which is ignored
    const words = t => String(t || '').toLowerCase().replace(/\(p\.?\s*\d+\)/g, ' ').replace(/^\s*\d+\s*[-–·.]\s*/, '').replace(/[^a-z0-9']+/g, ' ').trim().split(' ').filter(Boolean);
    const hw = words(enc.mapHint);
    if (hw.length) {
      let best = null, bestExtra = Infinity;
      ms.forEach(m => { const mw = words(m.name); if (hw.every(w => mw.includes(w))) { const extra = mw.length - hw.length; if (extra < bestExtra) { best = m; bestExtra = extra; } } });
      if (best) return best;
      const hint = (enc.mapHint || '').toLowerCase().replace(/\(.*?\)/g, '').trim();
      const m = hint && ms.find(m => (m.name || '').toLowerCase().includes(hint)); if (m) return m;
    }
    const num = String(enc.num || '').toLowerCase();
    if (num) { const m = ms.find(m => { const n = (m.name || '').toLowerCase(); return n.startsWith(num + ' ') || n.startsWith(num + '·') || n.includes('area ' + num); }); if (m) return m; }
    return null;
  }

  // ---------- combatant views ----------
  function pcRows() {
    return [...(state.characters || [])].sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(c => {
      const key = 'pc_' + c.id, cb = combs()[key] || {};
      const rolls = (window.Session && Session.get('initRolls')) || {};
      let init = cb.init; if ((init === null || init === undefined || init === '') && Number.isFinite(+rolls[c.id]) && rolls[c.id] !== null) init = +rolls[c.id];
      const ac = typeof calcAC === 'function' ? calcAC(c) : (c.ac || 10);
      const hp = +c.currentHp || 0, max = +c.maxHp || 0;
      return { key, kind: 'pc', charId: c.id, name: c.name || 'Unnamed', init: init === undefined || init === '' ? null : init, ac, hp, max,
        cond: c.conditions || [], spare: false, hidden: !!cb.hidden, out: hp <= 0, color: window.Session ? Session.colorOf(c.id) : '#999',
        dex: c.stats ? mod(c.stats.dex) : 0, rolled: Number.isFinite(+rolls[c.id]) && rolls[c.id] !== null, char: c, img: c.portrait };
    });
  }
  function npcRows() {
    return Object.values(combs()).filter(c => c && c.kind !== 'pc').map(c => {
      const m = monster(c.monsterId);
      const tok = findToken(c.tokenId);
      const max = +c.max || (m ? +m.hp : 0) || 0, dmg = +c.dmg || 0, hp = Math.max(0, max - dmg);
      const hidden = tok ? !!tok.hidden : !!c.hidden;
      const out = typeof c.out === 'boolean' ? c.out : hp <= 0;
      return { key: c.key, kind: 'npc', tokenId: c.tokenId, monsterId: c.monsterId, name: c.name || (m && m.name) || 'Monster',
        init: c.init === undefined || c.init === '' ? null : c.init, ac: c.ac ?? (m && m.ac), hp, max, dmg, dmgText: c.dmgText || (dmg ? String(dmg) : ''),
        cond: c.cond || [], spare: !!c.spare, hidden, out, outSet: typeof c.out === 'boolean', color: (m && m.color) || 'var(--c-foe)',
        dex: m && m.stats ? mod(m.stats.dex) : 0, img: (tok && tok.img) || (m && m.img) || '', m, order: c.order || 0 };
    });
  }
  const byInit = (a, b) => {
    const ai = a.init === null ? -999 : +a.init, bi = b.init === null ? -999 : +b.init;
    if (bi !== ai) return bi - ai;
    if (b.dex !== a.dex) return b.dex - a.dex;
    if (a.kind !== b.kind) return a.kind === 'pc' ? -1 : 1;
    return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, undefined, { numeric: true });
  };
  function allRows() {
    const rows = [...pcRows(), ...npcRows()];
    const live = rows.filter(r => !r.spare).sort(byInit), spares = rows.filter(r => r.spare).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return live.concat(spares);
  }
  // Public order: visible, non-spare, init order; no HP, no init
  function computeOrder() {
    return allRows().filter(r => !r.spare && !r.hidden).map(r => {
      const e = { key: r.key, kind: r.kind, name: r.name };
      if (r.kind === 'pc') { e.charId = r.charId; e.color = r.color; } else { if (r.tokenId) e.tokenId = r.tokenId; if (r.m && r.m.color) e.color = r.m.color; }
      if (r.img && /^https?:/.test(r.img)) e.img = r.img;   // data: images stay out of the shared order (size)
      if (r.out) e.out = true;
      return e;
    });
  }

  // Firebase hands objects back with their keys sorted and drops null/undefined/empty values,
  // so compare in that canonical form (a plain JSON.stringify would never match)
  function canonJSON(v) {
    const c = x => {
      if (Array.isArray(x)) return x.map(c).filter(y => y !== undefined);
      if (x && typeof x === 'object') {
        const o = {}; Object.keys(x).sort().forEach(k => { const y = c(x[k]); if (y !== undefined) o[k] = y; });
        return Object.keys(o).length ? o : undefined;
      }
      return x === null ? undefined : x;
    };
    return JSON.stringify(c(v)) || '';
  }
  const asArr = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);

  // ---------- combat ----------
  const combat = () => (window.Session ? Session.combat() : { on: false, round: 0, turn: 0, order: [] });
  const resetUsed = charId => window.Session && Session.set('used/' + charId, { action: false, bonus: false, reaction: false, moved: 0 });
  const skippable = e => e && e.kind === 'npc' && e.out;

  function startCombat() {
    if (!window.Session || !Session.isDM()) return;
    Session.set('initRolls', null);
    Object.values(combs()).forEach(c => { if (c.kind === 'pc' && c.rollSeen !== undefined) setComb(c.key, { rollSeen: null }); });
    const order = computeOrder();
    let turn = 0; while (turn < order.length - 1 && skippable(order[turn])) turn++;
    order.filter(e => e.kind === 'pc').forEach(e => resetUsed(e.charId));
    writeDM('tracker/begun', false);
    Session.set('combat', { on: true, round: 1, turn, order });
    flash('Combat started. Players type their initiative; it lands in the tracker.');
    schedule();
  }
  function endCombat() {
    if (!window.Session || !Session.isDM()) return;
    Session.set('combat', { on: false, round: 0, turn: 0, order: [] });
    Session.set('initRolls', null);
    Object.values(combs()).forEach(c => { if (c.kind === 'pc') setComb(c.key, { init: null, rollSeen: null }); });
    writeDM('tracker/begun', false);
    flash('Combat ended.');
    schedule();
  }
  function nextTurn() {
    if (!window.Session || !Session.isDM()) return;
    const c = combat();
    if (!c.on) return startCombat();
    const order = computeOrder();
    if (!order.length) return;
    const curKey = c.order && c.order.length ? (c.order[c.turn % c.order.length] || {}).key : null;
    let idx = order.findIndex(e => e.key === curKey);
    if (idx < 0) idx = Math.min(c.turn || 0, order.length) - 1;
    let round = c.round || 1;
    for (let step = 0; step < order.length; step++) {
      idx++; if (idx >= order.length) { idx = 0; round++; }
      if (!skippable(order[idx])) break;
    }
    const e = order[idx];
    if (e.kind === 'pc') resetUsed(e.charId);
    writeDM('tracker/begun', true);
    Session.set('combat', { on: true, round, turn: idx, order });
    schedule();
  }
  // Keep the public order in step with the tracker (init edits, reveals, downs)
  function publishOrder() {
    if (!window.Session || !Session.isDM()) return;
    const c = combat(); if (!c.on) return;
    const order = computeOrder();
    let turn;
    if (!tracker().begun) { turn = 0; while (turn < order.length - 1 && skippable(order[turn])) turn++; }
    else {
      const curKey = c.order && c.order.length ? (c.order[c.turn % c.order.length] || {}).key : null;
      turn = order.findIndex(e => e.key === curKey);
      if (turn < 0) turn = Math.min(c.turn || 0, Math.max(0, order.length - 1));
    }
    if (canonJSON(order) === canonJSON(asArr(c.order)) && turn === (+c.turn || 0)) return;
    Session.set('combat', { on: true, round: c.round || 1, turn, order });
  }
  function collectRolls() {
    const rolls = (window.Session && Session.get('initRolls')) || {};
    Object.keys(rolls).forEach(charId => {
      const n = +rolls[charId]; if (rolls[charId] === null || !Number.isFinite(n)) return;
      const key = 'pc_' + charId, cb = combs()[key] || {};
      if (cb.rollSeen === n) return;
      setComb(key, { kind: 'pc', charId, name: (Session.char(charId) || {}).name || '', init: n, rollSeen: n });
    });
  }

  // Only one DM window keeps things in step: the desk if it is showing anywhere, else the table window
  const BEAT = 'chronicler_desk_beat';
  const deskVisible = () => !!document.querySelector('#panel-desk.active') || !!(window.Session && Session.isDeskWindow);
  function isLeader() {
    if (deskVisible()) return true;
    return Date.now() - (+localStorage.getItem(BEAT) || 0) > 10000;
  }
  setInterval(() => { if (deskVisible() && window.Session && Session.isDM()) localStorage.setItem(BEAT, String(Date.now())); }, 4000);
  let syncT = null;
  function autoSync() {
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      if (!window.Session || !Session.isDM() || !state.campaignId || !isLeader()) return;
      collectRolls();
      publishOrder();
    }, 250);
  }

  // ---------- tracker actions ----------
  function sumExpr(text) {
    const s = String(text || '').replace(/\s+/g, '').replace(/−/g, '-');
    if (!s) return { ok: true, total: 0, text: '' };
    if (!/^[+-]?\d+([+-]\d+)*$/.test(s)) return { ok: false };
    return { ok: true, total: (s.match(/[+-]?\d+/g) || []).reduce((a, b) => a + parseInt(b, 10), 0), text: s.replace(/^\+/, '') };
  }
  // "7+5" sets the running total; "+4" or "-3" adds to what is there
  function applyDamage(key, raw) {
    const cb = combs()[key]; if (!cb) return null;
    let v = String(raw || '').replace(/\s+/g, '').replace(/−/g, '-');
    const old = cb.dmgText || (cb.dmg ? String(cb.dmg) : '');
    if (/^[+-]/.test(v) && v !== old) v = old ? old + v : v;
    const r = sumExpr(v);
    if (!r.ok) { flash('Type damage like 7+5, or -3 to heal.'); return null; }
    const dmg = Math.max(0, r.total);
    if (dmg === (+cb.dmg || 0) && r.text === (cb.dmgText || '')) return r.text;
    setComb(key, { dmg, dmgText: dmg ? r.text : '' });
    autoSync();
    return dmg ? r.text : '';
  }
  function applyInit(key, raw) {
    const v = String(raw || '').trim();
    const n = v === '' ? null : parseInt(v, 10);
    if (v !== '' && !Number.isFinite(n)) return;
    if (key.startsWith('pc_')) {
      const charId = key.slice(3), cb = combs()[key] || {};
      if ((cb.init ?? null) === n) return;
      setComb(key, { kind: 'pc', charId, name: (Session.char(charId) || {}).name || '', init: n });
    } else {
      const cb = combs()[key]; if (!cb || (cb.init ?? null) === n) return;
      setComb(key, { init: n });
    }
    autoSync();
  }
  function rollMonsterInit() {
    const groups = {};
    npcRows().filter(r => !r.spare).forEach(r => {
      const g = U.shareInit ? (r.monsterId || r.key) : r.key;
      if (!(g in groups)) groups[g] = d20() + r.dex;
      setComb(r.key, { init: groups[g] });
    });
    flash('Monster initiative rolled. Only the order reaches the players.');
    autoSync();
  }
  function bringIn(key) {
    const r = npcRows().find(x => x.key === key); if (!r) return;
    let init = r.init;
    if (init === null) {
      const mate = U.shareInit && npcRows().find(x => !x.spare && x.monsterId === r.monsterId && x.init !== null);
      init = mate ? mate.init : d20() + r.dex;
    }
    setComb(key, { spare: false, hidden: false, init });
    const MV = hostMapView();
    if (r.tokenId && MV && typeof MV.reveal === 'function') { try { MV.reveal([r.tokenId]); } catch (e) { console.warn(e); } }
    flash(r.name + ' joins the fight' + (r.tokenId ? ' and is revealed on the map.' : '.'));
    autoSync();
  }
  function revealRow(key) {
    const r = npcRows().find(x => x.key === key); if (!r) return;
    const MV = hostMapView();
    if (r.tokenId && MV && typeof MV.reveal === 'function') { try { MV.reveal([r.tokenId]); } catch (e) { console.warn(e); } }
    setComb(key, { hidden: false });
    autoSync();
  }
  function setCond(key, cond, add) {
    if (key.startsWith('pc_')) {
      const charId = key.slice(3), c = Session.char(charId); if (!c) return;
      let list = (Array.isArray(c.conditions) ? c.conditions : Object.values(c.conditions || {})).slice();
      if (add && !list.includes(cond)) list.push(cond);
      if (!add) list = list.filter(x => x !== cond);
      // Only that field: a whole-character save could overwrite what the player changed meanwhile
      if (typeof saveCharField === 'function') saveCharField(charId, 'conditions', list);
      else { c.conditions = list; if (window.fbSet && state.campaignId) window.fbSet('campaigns/' + state.campaignId + '/characters/' + charId + '/conditions', list.length ? list : null); }
      if (typeof refreshSheets === 'function') { try { refreshSheets({ skipIfTyping: true }); } catch (e) { /* ignore */ } }
    } else {
      const cb = combs()[key]; if (!cb) return;
      let list = (cb.cond || []).slice();
      if (add && !list.includes(cond)) list.push(cond);
      if (!add) list = list.filter(x => x !== cond);
      setComb(key, { cond: list });
    }
    schedule();
  }
  // opts: { tokenId, name, hidden } when the creature also has a token on the map
  function addMonster(monsterId, opts) {
    opts = opts || {};
    const m = monster(monsterId); if (!m) return null;
    const same = Object.values(combs()).filter(c => c.monsterId === monsterId).length;
    const key = Session.newId('cb');
    setComb(key, { kind: 'npc', monsterId, ...(opts.tokenId ? { tokenId: opts.tokenId } : {}), name: opts.name || (m.name + ' ' + (same + 1)), init: null, ac: m.ac, max: +m.hp || 0, dmg: 0, dmgText: '', cond: [], spare: false, hidden: !!opts.hidden, order: Date.now() });
    U.selKey = key;
    autoSync(); schedule();
    return key;
  }

  // Load setup: drop the encounter's creatures on the map (hidden) and fill the tracker
  // Reset to book setup: take this fight's tokens off the map and place them again, fresh tracker
  // Nothing changes until the DM clicks the new spot: the old tokens go at that moment (placeSetup's
  // replace), then the tracker is rebuilt. Esc leaves the fight exactly as it was.
  function resetSetup() {
    const encId = tracker().encounterId || U.encSel;
    if (!encById(encId)) { flash('Pick a fight first.'); return; }
    if (!confirm('Put this fight back to the book setup? Damage and positions reset.')) return;
    loadSetup(encId, { replace: npcRows().map(r => r.tokenId).filter(Boolean) });
  }
  function loadSetup(encId, how) {
    how = how || {};
    const enc = encById(encId); if (!enc) return;
    const creatures = enc.creatures || [];
    const slots = [];
    creatures.forEach(c => {
      const run = Math.max(0, +c.count || 0), total = Math.max(run, +c.inBook || 0, run ? 0 : 1);
      for (let i = 0; i < total; i++) slots.push({ monsterId: c.monsterId, spare: i >= run, hidden: c.hiddenAtStart !== false });
    });
    if (!slots.length) { flash('This fight has no creatures to set up.'); return; }
    let done = false;
    const fill = ids => {
      if (done) return; done = true;
      ids = Array.isArray(ids) ? ids : [];
      const combsNext = {};
      Object.values(combs()).forEach(c => { if (c.kind === 'pc') combsNext[c.key] = { ...c, init: null, rollSeen: null }; });
      const counts = {};
      slots.forEach((s, i) => {
        const m = monster(s.monsterId) || { name: s.monsterId, hp: 0, ac: 10 };
        let tokenId = ids[i] || null;
        // prefer a token that says which monster it is
        const tok = tokenId && findToken(tokenId);
        counts[s.monsterId] = (counts[s.monsterId] || 0) + 1;
        const key = Session.newId('cb');
        combsNext[key] = { key, kind: 'npc', monsterId: s.monsterId, tokenId: tokenId || undefined,
          name: (tok && tok.name) || (m.name + (slots.filter(x => x.monsterId === s.monsterId).length > 1 ? ' ' + counts[s.monsterId] : '')),
          init: null, ac: m.ac, max: +m.hp || 0, dmg: 0, dmgText: '', cond: [], spare: s.spare, hidden: s.hidden || s.spare, order: i };
      });
      writeDM('tracker', { encounterId: enc.id, combatants: combsNext, begun: false });
      U.selKey = null;
      flash(`${enc.name}: ${slots.length} creature${slots.length > 1 ? 's' : ''} in the tracker, hidden${ids.length ? ' on the map' : ''}. Reveal them from the table when the fight starts.`);
      autoSync();
    };
    const MV = hostMapView();
    if (MV && typeof MV.placeSetup === 'function') {
      const w = host();
      // the DM clicks on the map: in the table window that opened this desk, else on this window's table panel
      const back = w === window && !!document.querySelector('#panel-desk.active');
      if (w === window && !how.here && typeof showPanel === 'function') showPanel('table');
      if (w !== window) { try { w.focus(); } catch (e) { /* ignore */ } }
      // one entry per creature (spares too) so the returned token ids line up with the slots
      const perSlot = slots.map(s => ({ monsterId: s.monsterId, count: 1, hiddenAtStart: true }));
      const em = encMap(enc);
      const opts = { encounterId: enc.id, hidden: true, ...(how.replace && how.replace.length ? { replace: how.replace } : {}) };
      if (em) { opts.mapId = em.id; if (em.id !== state.activeMapId) writeDM('preparedMapId', em.id); }
      const got = ids => {
        if (back && Session.isDeskWindow && typeof showPanel === 'function') showPanel('desk');
        if (Array.isArray(ids) && ids.length) fill(ids); else flash(how.replace ? 'Reset cancelled. Nothing changed.' : 'Nothing was placed. Press Load setup again to retry.');
      };
      try {
        const ret = MV.placeSetup(perSlot, opts);
        if (ret && typeof ret.then === 'function') ret.then(got, () => got([]));
        else got(ret);
        flash(how.here ? 'Click on the map to drop the creatures (hidden). Esc cancels.' : 'Click on the map in the Table screen to drop the creatures (hidden). Esc cancels.');
      } catch (e) { console.warn('placeSetup failed', e); fill([]); }
    } else {
      fill([]);
    }
  }

  // ---------- maps: prepare / show ----------
  function prepareMap(id) {
    const w = host();
    try { (w.viewMap || w.openMapLocally)(id); } catch (e) { console.warn(e); }
    writeDM('preparedMapId', id);
    const m = mapById(id);
    flash(`Prepared ${m ? m.name : 'the map'}. Only you see it until you show it.`);
    closeMapPicker(); schedule();
  }
  function showMap(id) {
    const w = host();
    try {
      const hs = hostVar('state');
      if ((!hs || hs.viewMapId !== id) && w.openMapLocally) w.openMapLocally(id);
      if (w.showMapToPlayers) w.showMapToPlayers();
    } catch (e) { console.warn(e); }
    if (dm().preparedMapId) writeDM('preparedMapId', null);
    const m = mapById(id);
    flash(`Players now see ${m ? m.name : 'the new map'}.`);
    closeMapPicker(); schedule();
  }

  // ---------- rolling (stat block) ----------
  function localRoll(expr) {
    const s = String(expr).replace(/\s+/g, '').replace(/−/g, '-').toLowerCase();
    const terms = s.match(/[+-]?[^+-]+/g) || []; let total = 0; const parts = [];
    terms.forEach(t => {
      const sign = t[0] === '-' ? -1 : 1, b = t.replace(/^[+-]/, ''), m = b.match(/^(\d*)d(\d+)$/);
      if (m) { const n = +(m[1] || 1), d = +m[2]; const r = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * d)); total += sign * r.reduce((a, x) => a + x, 0); parts.push('[' + r.join(', ') + ']'); }
      else if (/^\d+$/.test(b)) { total += sign * +b; parts.push((sign < 0 ? '−' : '+') + b); }
    });
    return { total, text: parts.join(' ') };
  }
  function roll(expr, label) {
    if (window.Dice && typeof Dice.roll === 'function') { try { Dice.roll(expr, label); return; } catch (e) { console.warn(e); } }
    const r = localRoll(expr); U.lastRoll = { label, expr, ...r }; schedule();
  }

  // ---------- HTML ----------
  const btn = (act, label, extra = '', cls = '') => `<button type="button" class="dk-btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;

  function topbarHTML() {
    const c = combat();
    const live = mapById(state.activeMapId), prep = dm().preparedMapId && dm().preparedMapId !== state.activeMapId ? mapById(dm().preparedMapId) : null;
    const cur = Session.currentEntry && Session.currentEntry();
    const combatTxt = c.on ? `<span class="dk-combat on"><b>Round ${c.round || 1}</b>${cur ? ` · ${h(cur.name)}'s turn` : ''}</span>${btn('end-combat', ic('stop') + 'End combat', '', 'small')}`
      : `<span class="dk-combat">Exploring</span>${btn('start-combat', ic('swords') + 'Start combat', '', 'small primary')}`;
    const tops = (Session.topButtons ? Session.topButtons('desk') : []).map(b => {
      let badge = ''; try { const n = b.badge && b.badge(); if (n) badge = `<i class="dk-badge">${h(n)}</i>`; } catch (e) { /* ignore */ }
      return `<button type="button" class="dk-btn" data-topbtn="${h(b.id)}">${b.icon ? `<svg class="dk-ic" viewBox="0 0 24 24" aria-hidden="true">${b.icon}</svg>` : ''}${h(b.label)}${badge}</button>`;
    }).join('');
    return `<header class="dk-top" data-key="top">
      <span class="dk-brand">${deskBrand()}</span><span class="dk-place">DM desk</span>
      <button type="button" class="dk-btn dk-mapbtn" data-act="map-picker" aria-haspopup="dialog" title="Change the map">${ic('map')}<span>Players see <b>${h(live ? live.name : 'no map')}</b></span>${ic('chev')}</button>
      ${prep ? `<span class="dk-prep">${ic('eye')}Prepared: <b>${h(prep.name)}</b> ${btn('show-map', 'Show to players', `data-id="${h(prep.id)}"`, 'small primary')}</span>` : ''}
      <span class="dk-grow"></span>
      ${combatTxt}
      <span class="dk-sep"></span>
      ${tops}
      ${canGive() ? btn('give-item', ic('gift') + 'Give an item', 'aria-haspopup="dialog" title="Give a character an item; they confirm it on their screen"') : ''}
      ${btn('table-screen', ic('monitor') + 'Table screen')}
    </header>`;
  }

  // ---------- the fight list: one chapter at a time, or a search across the whole book ----------
  const chapOf = e => e.chapter || 'Encounters';
  function chapters() {
    const out = [], seen = new Set();
    encounters().forEach(e => { const c = chapOf(e); if (!seen.has(c)) { seen.add(c); out.push(c); } });
    return out;
  }
  function currentChap() {
    const cs = chapters(), prog = dm().progress || {};
    if (cs.includes(U.encChap)) return U.encChap;
    const cur = encById(tracker().encounterId);
    if (cur) return chapOf(cur);
    const open = encounters().find(e => !(prog[e.id] && prog[e.id].done));
    return open ? chapOf(open) : (cs[0] || '');
  }
  function encMatches(e, q) {
    const names = (e.creatures || []).map(c => { const m = monster(c.monsterId); return m ? m.name : c.monsterId; }).join(' ');
    return [e.num, e.name, e.where, e.group, names].join(' ').toLowerCase().includes(q);
  }
  function encFilterHTML() {
    if (!encounters().length) return '';
    const cs = chapters(), cur = currentChap(), prog = dm().progress || {};
    const opts = cs.map(c => {
      const list = encounters().filter(e => chapOf(e) === c), done = list.filter(e => prog[e.id] && prog[e.id].done).length;
      return `<option value="${h(c)}" ${c === cur ? 'selected' : ''}>${h(c)} (${done}/${list.length})</option>`;
    }).join('');
    return `<div class="dk-encf" data-key="encf">
      ${cs.length > 1 ? `<select class="dk-sel dk-encf-chap" data-chap aria-label="Chapter">${opts}</select>` : ''}
      <div class="dk-encf-row">
        <input class="dk-encf-q" data-encq type="search" placeholder="Search all fights…" aria-label="Search all fights" value="${h(U.encQ)}" autocomplete="off" spellcheck="false">
        <label class="dk-encf-hide" title="Hide fights marked done"><input type="checkbox" data-hidedone ${U.hideDone ? 'checked' : ''}> Hide done</label>
      </div>
    </div>`;
  }
  function encListHTML() {
    const prog = dm().progress || {}, curEnc = tracker().encounterId;
    if (!encounters().length) return '<p class="dk-empty" data-key="nobook">No book fights loaded yet. Import the book file in Settings.</p>';
    const q = U.encQ.trim().toLowerCase(), chap = currentChap();
    const isDone = e => !!(prog[e.id] && prog[e.id].done);
    let list = q ? encounters().filter(e => encMatches(e, q)) : encounters().filter(e => chapOf(e) === chap);
    if (U.hideDone) list = list.filter(e => !isDone(e) || e.id === U.encSel || e.id === curEnc);
    if (!list.length) return `<p class="dk-empty" data-key="nofights">${q ? 'No fights match that search.' : 'Every fight in this chapter is done.'}</p>`;
    let lastHead = null;
    return list.map(e => {
      const head = q ? chapOf(e) : (e.group || '');
      const headHTML = head && head !== lastHead ? `<h3 class="dk-encg" data-key="g-${h(head)}">${h(head)}</h3>` : '';
      lastHead = head;
      const done = isDone(e), open = U.encSel === e.id;
      const kind = e.kind === 'random' ? '<span class="dk-kind">random</span>' : e.kind === 'event' ? '<span class="dk-kind">event</span>' : '';
      return `${headHTML}<div class="dk-enc ${open ? 'open' : ''} ${done ? 'done' : ''} ${curEnc === e.id ? 'cur' : ''}" data-key="enc-${h(e.id)}">
        <div class="dk-enc-row">
          <button type="button" class="dk-enc-main" data-act="enc" data-id="${h(e.id)}" aria-expanded="${open}">
            <span class="dk-num">${h(e.num || '')}</span><span class="dk-enc-t"><b>${h(e.name)}${kind}</b><small>${h(e.where || '')}${q && e.group ? ' · ' + h(e.group) : ''}</small></span>
          </button>
          <label class="dk-done" title="Done"><input type="checkbox" data-done="${h(e.id)}" ${done ? 'checked' : ''} aria-label="${h(e.name)} done"></label>
        </div>
        ${open ? encCardHTML(e) : ''}
      </div>`;
    }).join('');
  }
  function enemiesText(e) {
    return (e.creatures || []).map(c => {
      const m = monster(c.monsterId), run = +c.count || 0, spare = Math.max(0, (+c.inBook || 0) - run);
      return `${run ? run + ' × ' : ''}${h(m ? m.name : c.monsterId)}${spare ? ` <span class="dk-muted">(+${spare} spare)</span>` : ''}`;
    }).join(', ');
  }
  function encCardHTML(e) {
    const m = encMap(e), live = state.activeMapId, prep = dm().preparedMapId;
    let mapLine;
    if (m && m.id === live) mapLine = `<p class="dk-mapline">${ic('map')}Players are on this map: <b>${h(m.name)}</b></p>`;
    else if (m) mapLine = `<p class="dk-mapline">${ic('map')}${h(m.name)}${prep === m.id ? ' · <i>prepared</i>' : ''}</p>
      <div class="dk-acts">${btn('prep-map', ic('eye') + (prep === m.id ? 'Prepared' : 'Prepare map'), `data-id="${h(m.id)}" aria-pressed="${prep === m.id}"`, 'small')}${btn('show-map', ic('show') + 'Show to players', `data-id="${h(m.id)}"`, 'small primary')}</div>
      <p class="dk-hint">Players stay on the current map until you show them the new one.</p>`;
    else mapLine = `<p class="dk-mapline">${ic('map')}${e.mapHint ? `No map named “${h(e.mapHint)}” yet.` : 'No map linked.'} ${btn('map-picker', 'Choose a map', '', 'small link')}</p>`;
    return `<div class="dk-card">
      <p class="dk-enemies">${enemiesText(e)}</p>
      ${e.trigger ? `<h4>Trigger</h4><p>${h(e.trigger)}</p>` : ''}
      ${e.tactics ? `<h4>Tactics</h4><p>${h(e.tactics)}</p>` : ''}
      ${e.partyNotes ? `<h4>This party</h4><p>${h(e.partyNotes)}</p>` : ''}
      ${mapLine}
      <div class="dk-acts">${btn('load-setup', ic('setup') + 'Load setup', `data-id="${h(e.id)}"`, 'small')}</div>
    </div>`;
  }

  function trackerHTML() {
    const c = combat(), rows = allRows();
    const cur = Session.currentEntry && Session.currentEntry();
    const conds = CONDS();
    const rowHTML = r => {
      const now = c.on && cur && cur.key === r.key;
      const hpCls = r.max && r.hp <= 0 ? 'zero' : r.max && r.hp <= r.max / 2 ? 'bloodied' : '';
      const initCell = r.spare ? '<span class="dk-muted">–</span>'
        : `<input class="dk-init" data-init="${h(r.key)}" value="${r.init === null ? '' : h(r.init)}" inputmode="numeric" aria-label="Initiative for ${h(r.name)}" placeholder="–">${r.kind === 'pc' && r.rolled ? '<small class="dk-rolled" title="Typed by the player">rolled</small>' : ''}`;
      const hpCell = r.kind === 'pc'
        ? `<span class="dk-hp ${hpCls}">${r.hp} / ${r.max}</span>`
        : `<span class="dk-hp ${hpCls}">${r.hp} / ${r.max}</span>`;
      const dmgCell = r.kind === 'pc' ? '<span class="dk-muted">Player tracks</span>'
        : r.spare ? btn('bring-in', ic('plus') + 'Bring in', `data-ck="${h(r.key)}"`, 'small')
        : `<input class="dk-dmg" data-dmg="${h(r.key)}" value="${h(r.dmgText)}" placeholder="e.g. 7+5" aria-label="Damage taken by ${h(r.name)}. Running total; -3 heals." autocomplete="off" spellcheck="false">`;
      const chips = r.cond.map(x => `<button type="button" class="dk-chip" data-act="cond-off" data-ck="${h(r.key)}" data-cond="${h(x)}" title="Remove ${h(x)}">${h(x)}<span aria-hidden="true">×</span></button>`).join('')
        + (r.kind === 'pc' && r.out && !r.cond.includes('Unconscious') ? '<span class="dk-chip static">Down</span>' : '');
      const add = r.spare ? '' : `<select class="dk-addcond" data-addcond="${h(r.key)}" aria-label="Add a condition to ${h(r.name)}"><option value="">+</option>${conds.filter(x => !r.cond.includes(x)).map(x => `<option>${h(x)}</option>`).join('')}</select>`;
      let tools = '';
      if (r.kind === 'npc' && !r.spare) {
        tools = (r.hidden ? btn('reveal', ic('eye') + 'Reveal', `data-ck="${h(r.key)}" title="Reveal on the map"`, 'small') : '')
          + btn('toggle-out', r.out ? 'Out' : 'In', `data-ck="${h(r.key)}" aria-pressed="${r.out}" title="${r.out ? 'Out of the fight (skipped in the turn order). Click to bring back.' : 'Mark out of the fight'}"`, 'small ' + (r.out ? 'is-out' : ''));
      }
      if (r.kind === 'npc') tools += `<button type="button" class="dk-x" data-act="remove" data-ck="${h(r.key)}" aria-label="Remove ${h(r.name)} from the tracker" title="Remove">${ic('x')}</button>`;
      if (r.kind === 'pc') tools = (canGive() ? btn('give-item', ic('gift') + 'Give', `data-ck="${h(r.key)}" aria-haspopup="dialog" aria-label="Give ${h(r.name)} an item" title="Give ${h(r.name)} an item"`, 'small') : '') + btn('sit-out', r.hidden ? 'Sitting out' : 'In', `data-ck="${h(r.key)}" aria-pressed="${r.hidden}" title="${r.hidden ? 'Not in this fight. Click to add back.' : 'Leave this character out of the fight'}"`, 'small ' + (r.hidden ? 'is-out' : ''));
      const cls = ['dk-row', r.kind, now ? 'now' : '', r.spare ? 'spare' : '', r.hidden ? 'is-hidden' : '', r.out ? 'down' : '', U.selKey === r.key ? 'sel' : ''].join(' ');
      return `<tr class="${cls}" data-key="row-${h(r.key)}" data-row="${h(r.key)}" tabindex="0" aria-selected="${U.selKey === r.key}">
        <td class="dk-mark">${now ? ic('play') : ''}</td>
        <td class="dk-name"><i style="background:${h(r.color)}"></i><span>${h(r.name)}</span>${r.hidden && r.kind === 'npc' && !r.spare ? '<small class="dk-tag">hidden</small>' : ''}${r.spare ? '<small class="dk-tag">spare</small>' : ''}</td>
        <td class="dk-c">${initCell}</td><td class="dk-c">${h(r.ac ?? '–')}</td><td class="dk-c">${hpCell}</td>
        <td>${dmgCell}</td><td class="dk-conds">${chips}${add}</td><td class="dk-tools">${tools}</td></tr>`;
    };
    const live = rows.filter(r => !r.spare), spares = rows.filter(r => r.spare);
    const waiting = c.on ? pcRows().filter(r => !r.hidden && r.init === null).map(r => r.name) : [];
    const order = c.on ? computeOrder() : [];
    const curIdx = cur ? order.findIndex(e => e.key === cur.key) : -1;
    let nextName = '';
    if (order.length) { for (let i = 1; i <= order.length; i++) { const e = order[(curIdx + i) % order.length]; if (!skippable(e)) { nextName = e.name; break; } } }
    const enc = encById(tracker().encounterId);
    const monOpts = monsters().slice().sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(m => `<option value="${h(m.id)}">${h(m.name)}</option>`).join('');
    return `<section class="dk-sec dk-tracker" data-key="tracker">
      <header class="dk-head"><h2>Combat tracker</h2>${enc ? `<span class="dk-sub">${h(enc.name)}</span>` : ''}${c.on ? `<span class="dk-sub">Round ${c.round || 1}</span>` : ''}<span class="dk-grow"></span>
        <label class="dk-check" title="Monsters of the same kind share one initiative roll"><input type="checkbox" data-share ${U.shareInit ? 'checked' : ''}> Groups share</label>
        ${btn('roll-init', ic('dice') + 'Roll monster initiative', '', 'small')}</header>
      <div class="dk-scroll">
        <table class="dk-trk"><thead><tr><th></th><th>Combatant</th><th class="dk-c">Init</th><th class="dk-c">AC</th><th class="dk-c">HP</th><th>Damage taken</th><th>Conditions</th><th></th></tr></thead>
        <tbody>${live.map(rowHTML).join('')}
        ${spares.length ? `<tr class="dk-split" data-key="split"><td></td><td colspan="7">Spares · the book's extra creatures, ready to bring in mid-fight</td></tr>${spares.map(rowHTML).join('')}` : ''}
        </tbody></table>
        ${npcRows().length ? '' : '<p class="dk-empty">No monsters yet. Open a fight on the left and press <b>Load setup</b>, or add one below.</p>'}
        <div class="dk-trk-foot">
          <select class="dk-addmon" data-addmon aria-label="Add a monster to the tracker"><option value="">Add a monster…</option>${monOpts}</select>
          ${window.Workshop && typeof Workshop.pick === 'function' ? btn('workshop-pick', ic('plus') + 'From workshop', '', 'small') : ''}
          <span class="dk-hint">Type damage as a running total, like 7+5; -3 heals. Orange HP is bloodied, red is down. Players never see monster HP.</span>
        </div>
      </div>
      <footer class="dk-turnbar">
        ${c.on ? `<span class="dk-now">Now: <b>${h(cur ? cur.name : '–')}</b>${nextName ? ` · next ${h(nextName)}` : ''}</span>
          ${waiting.length ? `<span class="dk-wait">Waiting for initiative: ${h(waiting.join(', '))}</span>` : ''}<span class="dk-grow"></span>
          ${btn('next-turn', ic('next') + 'Next turn', 'id="dk-next"', 'primary')}`
        : `<span class="dk-now dk-muted">Not in combat. Load a setup, roll initiative, then start.</span><span class="dk-grow"></span>${btn('start-combat', ic('swords') + 'Start combat', '', 'primary')}`}
      </footer>
    </section>`;
  }

  function fmtField(v) {
    if (v === null || v === undefined || v === '') return '';
    if (Array.isArray(v)) return v.map(fmtField).join(', ');
    if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k[0].toUpperCase() + k.slice(1)} ${typeof x === 'number' ? sgn(x) : x}`).join(', ');
    return String(v);
  }
  // Make "+4 to hit" and "7 (2d4+2)" in action text clickable
  function rollable(text, who, act) {
    let s = h(text || '');
    s = s.replace(/([+-]\d+) to hit/g, (all, b) => `<button type="button" class="dk-rl" data-roll="d20${b}" data-label="${h(who + ' · ' + act)}" title="Roll d20${b}">${b} to hit</button>`);
    s = s.replace(/(\d+) \((\d*d\d+(?:\s*[+\-−]\s*\d+)?)\)/g, (all, avg, ex) => `<button type="button" class="dk-rl" data-roll="${h(ex.replace(/\s+/g, '').replace('−', '-'))}" data-label="${h(who + ' · ' + act + ' damage')}" title="Roll ${h(ex)}">${avg} (${ex})</button>`);
    return s;
  }
  function actionHTML(a, who) {
    const txt = rollable(a.text, who, a.name);
    const hasHit = /data-roll="d20/.test(txt), hasDmg = a.damage && txt.includes(`data-roll="${h(String(a.damage).replace(/\s+/g, ''))}"`);
    const extra = (!hasHit && a.toHit ? ` <button type="button" class="dk-rl" data-roll="d20${h(a.toHit)}" data-label="${h(who + ' · ' + a.name)}">${h(a.toHit)} to hit</button>` : '')
      + (!hasDmg && a.damage ? ` <button type="button" class="dk-rl" data-roll="${h(a.damage)}" data-label="${h(who + ' · ' + a.name + ' damage')}">${h(a.damage)} damage</button>` : '');
    return `<p class="dk-act"><b>${h(a.name)}.</b>${extra} ${txt}</p>`;
  }
  function statHTML() {
    const rows = allRows();
    let sel = rows.find(r => r.key === U.selKey);
    let m = null, who = '';
    const enc = encById(tracker().encounterId) || encById(U.encSel);
    if (sel && sel.kind === 'pc') return `<section class="dk-sec dk-stat" data-key="stat"><header class="dk-head"><h2>${h(sel.name)}</h2></header><div class="dk-scroll">${pcStatHTML(sel)}</div></section>`;
    if (sel && sel.kind === 'npc') { m = sel.m; who = sel.name; }
    if (!m) {
      const first = enc && (enc.creatures || [])[0];
      m = first ? monster(first.monsterId) : null; who = m ? m.name : '';
    }
    let body;
    if (!m) body = '<p class="dk-empty">Click a monster in the tracker to see its stat block here.</p>';
    else {
      const s = m.stats || {};
      const kv = [['AC', `${h(m.ac)}${m.acNote ? ` (${h(m.acNote)})` : ''}`],
        ['HP', `${h(m.hp)}${m.hpFormula ? ` (${h(m.hpFormula)})` : ''}${sel && sel.kind === 'npc' ? ` · <b class="dk-hp ${sel.hp <= 0 ? 'zero' : sel.hp <= sel.max / 2 ? 'bloodied' : ''}">${h(sel.name)} has ${sel.hp}</b>` : ''}`],
        ['Speed', h(fmtField(m.speed))], ['Saves', h(fmtField(m.saves))], ['Skills', h(fmtField(m.skills))],
        ['Vulnerable', h(fmtField(m.vulnerabilities))], ['Resist', h(fmtField(m.resistances))], ['Immune', h(fmtField(m.immunities))],
        ['Cond. immune', h(fmtField(m.conditionImmunities))], ['Senses', h(fmtField(m.senses))], ['Languages', h(fmtField(m.languages))],
        ['Challenge', m.cr !== undefined && m.cr !== '' ? `${h(m.cr)}${m.xp ? ` (${h(m.xp)} XP)` : ''}` : '']].filter(x => x[1]);
      const ab = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(k => `<div><small>${k.toUpperCase()}</small>${h(s[k] ?? 10)} <span>(${sgn(mod(s[k] ?? 10))})</span></div>`).join('');
      const list = (title, arr, fn) => arr && arr.length ? `<h4>${title}</h4>${arr.map(fn).join('')}` : '';
      const tactics = m.tactics || (enc && enc.tactics), party = m.partyNotes || (enc && enc.partyNotes);
      body = `<div class="dk-sb">
        <div class="dk-sb-title"><h3>${h(m.name)}</h3><p class="dk-ty">${h([m.size, m.type].filter(Boolean).join(' '))}${m.alignment ? ', ' + h(m.alignment) : ''}</p></div>
        <dl class="dk-kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        <div class="dk-abil">${ab}</div>
        ${list('Traits', m.traits, t => `<p class="dk-act"><b>${h(t.name)}.</b> ${rollable(t.text, who, t.name)}</p>`)}
        ${list('Actions', m.actions, a => actionHTML(a, who))}
        ${list('Reactions', m.reactions, a => actionHTML(a, who))}
        ${list('Legendary actions', m.legendary, a => actionHTML(a, who))}
        ${tactics ? `<div class="dk-note"><h4>Tactics</h4><p>${h(tactics)}</p></div>` : ''}
        ${party ? `<div class="dk-note"><h4>This party</h4><p>${h(party)}</p></div>` : ''}
        ${U.lastRoll ? `<p class="dk-lastroll" aria-live="polite">${h(U.lastRoll.label)}: <b>${U.lastRoll.total}</b> <span class="dk-muted">${h(U.lastRoll.text)}</span></p>` : ''}
      </div>`;
    }
    return `<section class="dk-sec dk-stat" data-key="stat"><header class="dk-head"><h2>Stat block</h2>${m && who && who !== m.name ? `<span class="dk-sub">${h(who)}</span>` : ''}</header><div class="dk-scroll">${body}</div></section>`;
  }
  function pcStatHTML(r) {
    const c = r.char, f = (fn, ...a) => { try { return typeof window[fn] === 'function' ? window[fn](...a) : null; } catch (e) { return null; } };
    const cls = [c.class, c.level].filter(Boolean).join(' ');
    const pp = f('passivePerception', c), ib = f('initiativeBonus', c);
    const ds = c.deathSaves || {};
    return `<div class="dk-sb"><p class="dk-ty">${h([c.race, cls, c.subclass].filter(Boolean).join(' · '))}${c.player ? ' · played by ' + h(c.player) : ''}</p>
      <dl class="dk-kv"><dt>HP</dt><dd><b class="dk-hp ${r.hp <= 0 ? 'zero' : r.hp <= r.max / 2 ? 'bloodied' : ''}">${r.hp} / ${r.max}</b>${c.tempHp ? ` · ${h(c.tempHp)} temp` : ''}</dd>
      <dt>AC</dt><dd>${h(r.ac)}</dd>${ib !== null ? `<dt>Init</dt><dd>${sgn(ib)}</dd>` : ''}${pp !== null ? `<dt>Passive Perc.</dt><dd>${h(pp)}</dd>` : ''}
      ${r.hp <= 0 ? `<dt>Death saves</dt><dd>${h(ds.success || 0)} success, ${h(ds.fail || 0)} fail</dd>` : ''}
      ${r.cond.length ? `<dt>Conditions</dt><dd>${h(r.cond.join(', '))}</dd>` : ''}</dl>
      <p class="dk-hint">The player tracks HP on their sheet.</p>
      ${canGive() ? `<p class="dk-pc-bag">${bagLine(c)}${btn('give-item', ic('gift') + 'Give an item', `data-ck="pc_${h(c.id)}" aria-haspopup="dialog"`, 'small')}</p>` : ''}</div>`;
  }

  function bagLine(c) {
    let s = ''; try { s = typeof Items.bagSummary === 'function' ? Items.bagSummary(c) : ''; } catch (e) { s = ''; }
    return s ? `<span class="dk-muted">Bag: ${h(s)}</span>` : '';
  }

  // ---------- rooms: the book's area text for the map the players see (dm/rooms) ----------
  function roomsAll() {
    const r = dm().rooms;
    if (!r) return [];
    if (r === roomsAll._src) return roomsAll._list;
    roomsAll._src = r;
    roomsAll._list = Object.values(r).filter(x => x && x.code).sort((a, b) => (a.n ?? 0) - (b.n ?? 0));
    roomsAll._byCode = new Map(roomsAll._list.map(x => [x.code.toLowerCase(), x]));
    return roomsAll._list;
  }
  const roomByCode = c => { roomsAll(); return (roomsAll._byCode && roomsAll._byCode.get(String(c || '').toLowerCase())) || null; };
  const roomById = id => roomsAll().find(x => x.id === id) || null;
  const roomsOnMap = id => roomsAll().filter(x => (x.maps || []).includes(id));
  function midView() {
    const on = !!combat().on;
    if (U.midView && U.midViewAt === on) return U.midView;
    return on ? 'tracker' : 'rooms';
  }
  // "area K24" in the text becomes a link to that room (same chapter letter only)
  function roomText(s, room) {
    const pre = room.code.replace(/\d.*$/, '');
    return h(s).replace(/\b([A-Z]\d{1,2}[a-z]?)\b/g, (m, code) => {
      const r = code.charAt(0) === pre && roomByCode(code);
      return r && r.id !== room.id ? `<button type="button" class="dk-rlink" data-act="room" data-id="${h(r.id)}" title="${h(r.title)}">${m}</button>` : m;
    });
  }
  function roomsHTML() {
    const all = roomsAll();
    const live = mapById(state.activeMapId);
    const tabs = '';
    if (!all.length) return `<section class="dk-sec dk-rooms" data-key="rooms">${tabs}<p class="dk-empty">No room text loaded yet.</p></section>`;
    const q = U.roomQ.trim().toLowerCase();
    const here = live ? roomsOnMap(live.id) : [];
    const hit = r => r.code.toLowerCase().startsWith(q) || r.code.replace(/^DH/, '').toLowerCase().startsWith(q) || r.title.toLowerCase().includes(q);
    const list = q ? here.filter(hit).concat(all.filter(r => !here.includes(r) && hit(r))).slice(0, 60) : here;
    if (U.roomMap !== state.activeMapId) { U.roomMap = state.activeMapId; U.roomId = null; U.roomPinned = false; }
    let room = roomById(U.roomId);
    if (!room || (!q && live && !(room.maps || []).includes(live.id) && !U.roomPinned)) room = here[0] || null;
    const idx = room ? here.indexOf(room) : -1;
    const chips = list.map(r => `<button type="button" class="dk-rchip${room && r.id === room.id ? ' on' : ''}" data-act="room" data-id="${h(r.id)}" title="${h(r.title)}" aria-pressed="${!!room && r.id === room.id}">${h(r.code.replace(/^DH/, ''))}${q ? `<small>${h(r.title)}</small>` : ''}</button>`).join('');
    const body = room ? room.paras.map(p => p.t === 'read' ? `<blockquote class="dk-read">${roomText(p.s, room)}</blockquote>`
      : p.t === 'sub' ? `<h4 class="dk-rsub">${h(p.s)}</h4>`
      : p.t === 'side' ? `<p class="dk-rside">${roomText(p.s, room)}</p>`
      : `<p>${roomText(p.s, room)}</p>`).join('') : '';
    return `<section class="dk-sec dk-rooms" data-key="rooms">
      ${tabs}
      <header class="dk-head"><h2>Rooms</h2><span class="dk-sub">${live ? h(live.name) : 'No map shown'}</span><span class="dk-grow"></span>
        <input class="dk-rjump" data-roomjump value="${h(U.roomQ)}" placeholder="Jump: K27 or a name" aria-label="Jump to a room by its number or name" autocomplete="off" spellcheck="false"></header>
      <div class="dk-rchips" data-key="rchips">${chips || `<p class="dk-empty">${q ? 'No room matches that.' : 'No rooms in the book for this map.'}</p>`}</div>
      ${room ? `<article class="dk-room" data-key="room-${h(room.id)}">
        <header class="dk-rhead"><h3><span class="dk-rcode">${h(room.code.replace(/^DH/, ''))}</span> ${h(room.title)}</h3><span class="dk-grow"></span>
          ${idx >= 0 ? `${btn('room-prev', '‹ Prev', `${idx > 0 ? '' : 'disabled'} data-id="${h(here[idx - 1]?.id || '')}"`, 'small')}${btn('room-next', 'Next ›', `${idx < here.length - 1 ? '' : 'disabled'} data-id="${h(here[idx + 1]?.id || '')}"`, 'small')}` : ''}</header>
        <div class="dk-rbody">${body}<p class="dk-rmeta">${h(room.chapter)} · book page ${h(room.page)}</p></div></article>` : ''}
    </section>`;
  }
  function midTabsHTML() {
    const v = midView();
    return `<div class="dk-midtabs" role="tablist" aria-label="Middle panel" data-key="midtabs">
      <button type="button" role="tab" data-act="mid-view" data-view="rooms" aria-selected="${v === 'rooms'}">Room</button>
      <button type="button" role="tab" data-act="mid-view" data-view="tracker" aria-selected="${v === 'tracker'}">Combat tracker${combat().on ? ' · live' : ''}</button></div>`;
  }

  function deskHTML() {
    return `<div class="dk" data-key="dk">
      ${topbarHTML()}
      ${U.flash ? `<div class="dk-flash" role="status" data-key="flash">${h(U.flash)}</div>` : '<div class="dk-flash empty" data-key="flash"></div>'}
      <div class="dk-cols" data-key="cols">
        <div class="dk-col dk-left" data-key="left">
          <section class="dk-sec dk-encs" data-key="encs"><header class="dk-head"><h2>Encounters</h2><span class="dk-sub">${h(bookTitle())}</span></header>
            ${encFilterHTML()}
            <div class="dk-scroll" data-key="encscroll">${encListHTML()}</div></section>
          <section class="dk-sec dk-notes" data-key="notes"><header class="dk-head"><h2>Notes</h2><span class="dk-sub dk-saved" data-key="saved">${U.notesSaved ? 'Saved' : ''}</span></header>
            <textarea class="dk-notes-ta" data-notes aria-label="DM notes (only you see these)" placeholder="Only you see these.">${h(U.notesDraft !== null ? U.notesDraft : (dm().notes || ''))}</textarea></section>
        </div>
        <div class="dk-col dk-mid${midView() === 'rooms' ? ' is-rooms' : ''}" data-key="mid">
          ${midTabsHTML()}${midView() === 'rooms' ? roomsHTML() : trackerHTML()}
          <div id="desk-dice" class="dk-mount dk-dice" data-mount data-key="dice"></div>
        </div>
        <div class="dk-col dk-right" data-key="right">
          ${statHTML()}
          <div id="desk-music" class="dk-mount dk-music" data-mount data-key="music"></div>
        </div>
      </div>
    </div>`;
  }

  // ---------- a tiny DOM morph so focus and typed text survive re-renders ----------
  function same(a, b) {
    if (a.nodeType !== b.nodeType) return false;
    if (a.nodeType !== 1) return true;
    return a.tagName === b.tagName && (a.getAttribute('data-key') || '') === (b.getAttribute('data-key') || '') && (a.id || '') === (b.id || '');
  }
  function morph(live, next) {
    if (live.nodeType === 3 || live.nodeType === 8) { if (live.nodeValue !== next.nodeValue) live.nodeValue = next.nodeValue; return; }
    if (live.hasAttribute('data-mount')) return;   // another module owns this element
    for (const a of [...live.attributes]) if (!next.hasAttribute(a.name)) live.removeAttribute(a.name);
    for (const a of next.attributes) if (live.getAttribute(a.name) !== a.value) live.setAttribute(a.name, a.value);
    const focused = live === document.activeElement;
    if (live.tagName === 'INPUT') {
      if (live.type === 'checkbox') live.checked = next.hasAttribute('checked');
      else if (!focused) { const v = next.getAttribute('value') || ''; if (live.value !== v) live.value = v; }
      return;
    }
    if (live.tagName === 'TEXTAREA') { if (!focused && !(live.hasAttribute('data-notes') && U.notesDraft !== null) && live.value !== next.value) live.value = next.value; return; }
    morphChildren(live, next);
    if (live.tagName === 'SELECT' && !focused) live.value = next.value;
  }
  function morphChildren(live, next) {
    const nc = [...next.childNodes];
    const keyed = new Map();
    [...live.childNodes].forEach(n => { if (n.nodeType === 1 && n.hasAttribute('data-key')) keyed.set(n.getAttribute('data-key'), n); });
    nc.forEach((n, i) => {
      let l = live.childNodes[i];
      const k = n.nodeType === 1 && n.getAttribute('data-key');
      if (k && keyed.has(k) && keyed.get(k) !== l) { const cand = keyed.get(k); live.insertBefore(cand, l || null); l = cand; }
      if (!l) { live.appendChild(n); return; }
      if (same(l, n)) morph(l, n); else live.replaceChild(n, l);
    });
    while (live.childNodes.length > nc.length) live.removeChild(live.lastChild);
  }

  // ---------- render ----------
  let rq = null;
  // rAF when visible; a timer too, because background windows get no animation frames
  function schedule() {
    if (rq) return;
    const run = () => { if (!rq) return; cancelAnimationFrame(rq.a); clearTimeout(rq.t); rq = null; render(); };
    rq = { a: requestAnimationFrame(run), t: setTimeout(run, 60) };
  }
  function render() {
    const root = document.getElementById('desk-root');
    if (!root || !window.Session || !Session.isDM() || !state.currentUser) return;
    const ae = document.activeElement, selS = ae && 'selectionStart' in ae ? [ae.selectionStart, ae.selectionEnd] : null;
    const tpl = document.createElement('template');
    tpl.innerHTML = deskHTML();
    if (!root.firstElementChild) root.appendChild(tpl.content);
    else { const wrap = document.createElement('div'); wrap.appendChild(tpl.content); morphChildren(root, wrap); }
    if (ae && ae !== document.body && ae.isConnected && document.activeElement !== ae) {
      ae.focus({ preventScroll: true });
      if (selS) { try { ae.setSelectionRange(selS[0], selS[1]); } catch (e) { /* not a text input */ } }
    }
    const dice = $('#desk-dice', root), music = $('#desk-music', root);
    if (dice && !dice._dkMounted && window.Dice && typeof Dice.mount === 'function') { dice._dkMounted = true; try { Dice.mount(dice); } catch (e) { console.warn('Dice.mount', e); } }
    if (music && !music._dkMounted && window.Music && typeof Music.mountDM === 'function') { music._dkMounted = true; try { Music.mountDM(music); } catch (e) { console.warn('Music.mountDM', e); } }
    if (!root._dkWired) wire(root);
    if (drawerEl) renderDrawer();
  }

  // ---------- events (delegated, so morphing never drops handlers) ----------
  let notesT = null;
  function wire(root) {
    root._dkWired = true;
    root.addEventListener('click', e => {
      const tb = e.target.closest('[data-topbtn]');
      if (tb) { const b = (Session.topButtons('desk') || []).find(x => x.id === tb.dataset.topbtn); if (b && b.onClick) b.onClick(e, tb); return; }
      const rl = e.target.closest('[data-roll]');
      if (rl) { roll(rl.dataset.roll, rl.dataset.label || rl.dataset.roll); return; }
      const a = e.target.closest('[data-act]');
      if (a) {
        const id = a.dataset.id, key = a.dataset.ck;
        switch (a.dataset.act) {
          case 'enc':
            U.encSel = U.encSel === id ? null : id;
            // the table's setup tray follows dm/tracker.encounterId; follow the pick while no monsters are loaded
            if (U.encSel && !npcRows().length && tracker().encounterId !== id) writeDM('tracker/encounterId', id);
            break;
          case 'prep-map': prepareMap(id); break;
          case 'show-map': showMap(id); break;
          case 'load-setup': loadSetup(id); break;
          case 'room': case 'room-prev': case 'room-next':
            if (id) { U.roomId = id; const r = roomById(id); const live = state.activeMapId; U.roomPinned = !!(r && live && !(r.maps || []).includes(live)); }
            if (a.dataset.act === 'room' && U.roomQ) U.roomQ = '';
            { const b = root.querySelector('.dk-rbody'); if (b) b.scrollTop = 0; }
            break;
          case 'mid-view': U.midView = a.dataset.view; U.midViewAt = !!combat().on; break;
          case 'map-picker': openMapPicker(a); return;
          case 'start-combat': startCombat(); break;
          case 'end-combat': endCombat(); break;
          case 'next-turn': nextTurn(); break;
          case 'roll-init': rollMonsterInit(); break;
          case 'bring-in': bringIn(key); break;
          case 'reveal': revealRow(key); break;
          case 'toggle-out': { const r = npcRows().find(x => x.key === key); if (r) { setComb(key, { out: !r.out }); autoSync(); } break; }
          case 'sit-out': { const cb = combs()[key] || {}; setComb(key, { kind: 'pc', charId: key.slice(3), name: (Session.char(key.slice(3)) || {}).name || '', hidden: !cb.hidden }); autoSync(); break; }
          case 'remove': { const r = npcRows().find(x => x.key === key); if (r && confirm(`Remove ${r.name} from the tracker? (The token stays on the map.)`)) { writeDM('tracker/combatants/' + key, null); if (U.selKey === key) U.selKey = null; autoSync(); } break; }
          case 'cond-off': setCond(key, a.dataset.cond, false); break;
          case 'workshop-pick': try {
            // Workshop.pick calls back with { monsterId, count, monster }
            Workshop.pick(p => { if (p && p.monsterId) for (let i = 0; i < Math.max(1, Math.min(20, +p.count || 1)); i++) addMonster(p.monsterId); });
          } catch (err) { console.warn(err); } break;
          case 'table-screen': goTable(); break;
          case 'give-item': giveItem(key && key.startsWith('pc_') ? key.slice(3) : null); return;
        }
        schedule(); return;
      }
      const row = e.target.closest('[data-row]');
      if (row && !e.target.closest('input,select,button,label')) { U.selKey = row.dataset.row; schedule(); }
    });
    root.addEventListener('keydown', e => {
      const t = e.target;
      if (e.key === 'Enter' && t.matches('.dk-dmg')) { e.preventDefault(); const v = applyDamage(t.dataset.dmg, t.value); if (v !== null) { t.value = v; t.setSelectionRange(v.length, v.length); } schedule(); return; }
      if (e.key === 'Enter' && t.matches('.dk-init')) { e.preventDefault(); applyInit(t.dataset.init, t.value); schedule(); return; }
      if (e.key === 'Escape' && t.matches('.dk-dmg,.dk-init')) { const r = allRows().find(x => x.key === (t.dataset.dmg || t.dataset.init)); if (r) t.value = t.matches('.dk-dmg') ? r.dmgText : (r.init ?? ''); t.blur(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && t.matches('[data-row]')) { e.preventDefault(); U.selKey = t.dataset.row; schedule(); }
      if (t.matches('[data-roomjump]')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          const q = t.value.trim().toLowerCase();
          const live = roomsOnMap(state.activeMapId);
          const r = live.find(x => x.code.toLowerCase() === q || x.code.replace(/^DH/, '').toLowerCase() === q) || roomByCode(q) || roomByCode('dh' + q) || roomsAll().find(x => x.code.toLowerCase().startsWith(q)) || roomsAll().find(x => x.title.toLowerCase().includes(q));
          if (r) { U.roomId = r.id; U.roomPinned = !(r.maps || []).includes(state.activeMapId); U.roomQ = ''; t.value = ''; }
          else flash('No room called "' + t.value + '".');
          schedule();
        } else if (e.key === 'Escape') { U.roomQ = ''; t.value = ''; schedule(); }
      }
    });
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('.dk-dmg')) { const v = applyDamage(t.dataset.dmg, t.value); if (v !== null && document.activeElement !== t) t.value = v; schedule(); }
      else if (t.matches('.dk-init')) { applyInit(t.dataset.init, t.value); schedule(); }
      else if (t.matches('[data-chap]')) { U.encChap = t.value; U.encQ = ''; localStorage.setItem('chronicler_desk_chap', t.value); schedule(); }
      else if (t.matches('[data-hidedone]')) { U.hideDone = t.checked; localStorage.setItem('chronicler_desk_hidedone', t.checked ? '1' : '0'); schedule(); }
      else if (t.matches('[data-done]')) { writeDM('progress/' + t.dataset.done, t.checked ? { done: true } : null); schedule(); }
      else if (t.matches('[data-addcond]')) { if (t.value) setCond(t.dataset.addcond, t.value, true); t.value = ''; }
      else if (t.matches('[data-addmon]')) { if (t.value) addMonster(t.value); t.value = ''; schedule(); }
      else if (t.matches('[data-share]')) { U.shareInit = t.checked; localStorage.setItem('chronicler_desk_share_init', t.checked ? '1' : '0'); }
    });
    // Notes: the latest typed text is kept here (U.notesDraft) until it is saved, so a re-render in
    // between never puts the old text back; saved 600 ms after typing stops, or at once on leaving the box
    root.addEventListener('input', e => {
      if (e.target.matches('[data-encq]')) { U.encQ = e.target.value; schedule(); return; }
      if (e.target.matches('[data-roomjump]')) { U.roomQ = e.target.value; schedule(); return; }
      if (!e.target.matches('[data-notes]')) return;
      U.notesDraft = e.target.value; U.notesSaved = false; clearTimeout(notesT);
      notesT = setTimeout(saveNotes, 600);
    });
    root.addEventListener('focusout', e => { if (e.target.matches('[data-notes]') && U.notesDraft !== null) saveNotes(); });
  }
  function saveNotes() {
    clearTimeout(notesT); notesT = null;
    if (U.notesDraft === null) return;
    const text = U.notesDraft;
    writeDM('notes', text);
    U.notesDraft = null; U.notesSaved = true; schedule();
    setTimeout(() => { U.notesSaved = false; schedule(); }, 1500);
  }
  window.addEventListener('beforeunload', () => { if (U.notesDraft !== null) saveNotes(); });
  function goTable() {
    try { if (window.opener && !window.opener.closed) { window.opener.focus(); if (window.opener.showPanel) window.opener.showPanel('table'); return; } } catch (e) { /* ignore */ }
    if (typeof showPanel === 'function') showPanel('table');
  }

  // ---------- map picker drawer (used by the desk and the table top bars) ----------
  let drawerEl = null, drawerAnchor = null, pickId = null;
  const thumbs = {};   // mapId -> src
  function thumbFor(m) {
    if (m.img) return m.img;
    const c = thumbs[m.id];
    if (c && c.v === m.imgV) return c.src;
    if (!c || c.v !== m.imgV) {
      thumbs[m.id] = { v: m.imgV, src: '' };
      if (window.fbGet && state.campaignId) window.fbGet('campaigns/' + state.campaignId + '/mapImages/' + m.id).then(src => { if (src) { thumbs[m.id] = { v: m.imgV, src }; if (drawerEl) renderDrawer(); } }).catch(() => {});
    }
    return '';
  }
  function mapGroups() {
    const ms = maps(), groupOf = m => { const n = m.group || m.folder || ''; if (n) return n; const p = (m.name || '').split(/\s[·:–-]\s|:\s/)[0]; return p && p !== m.name ? p : ''; };
    const counts = {}; ms.forEach(m => { const g = groupOf(m); if (g) counts[g] = (counts[g] || 0) + 1; });
    const groups = new Map();
    ms.forEach(m => { let g = groupOf(m); if (!g || counts[g] < 2) g = 'Maps'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(m); });
    return [...groups.entries()];
  }
  function drawerHTML() {
    const live = state.activeMapId, prep = dm().preparedMapId;
    const sel = mapById(pickId) ? pickId : mapById(prep) ? prep : live;
    const m = mapById(sel);
    const usedBy = id => encounters().filter(e => { const x = encMap(e); return x && x.id === id; }).map(e => e.num).filter(Boolean);
    const opts = typeof mapOptionsHTML === 'function' ? mapOptionsHTML(sel)
      : maps().map(x => `<option value="${h(x.id)}" ${x.id === sel ? 'selected' : ''}>${h(x.name || 'Untitled map')}</option>`).join('');
    let card = '';
    if (m) {
      const cur = m.id === live, isPrep = m.id === prep && !cur, src = thumbFor(m), u = usedBy(m.id);
      card = `<div class="dk-mapcard">
          <span class="dk-mapprev" ${src ? `style="background-image:url('${src.replace(/'/g, '%27')}')"` : ''}></span>
          <div class="dk-mn"><b>${h(m.name || 'Untitled map')}</b>${m.group ? `<small>${h(m.group)}</small>` : ''}${u.length ? `<small>Fights ${h(u.join(', '))}</small>` : ''}</div>
          ${cur ? '<p class="dk-mtag">Players are on this map</p>'
            : `${isPrep ? '<p class="dk-mtag">Prepared: only you see it</p>' : '<p class="dk-hint">Players stay on the current map until you show them this one.</p>'}
              <div class="dk-acts">${isPrep ? '' : btn('prep-map', ic('eye') + 'Prepare (only you see it)', `data-id="${h(m.id)}"`, 'small')}${btn('show-map', ic('show') + 'Show to players now', `data-id="${h(m.id)}"`, 'small primary')}</div>`}
        </div>`;
    }
    const liveMap = mapById(live);
    return `<div class="dk-drawer-in">
      <header><h3>${ic('map')}Maps</h3><span class="dk-hint">Players see ${h(liveMap ? liveMap.name : 'no map')}</span><span class="dk-grow"></span>
        <button type="button" class="dk-x" data-close aria-label="Close maps">${ic('x')}</button></header>
      <div class="dk-dbody">${maps().length ? `<label class="dk-msel"><span>Map</span><select data-mapsel aria-label="Choose a map">${opts}</select></label>${card}` : '<p class="dk-empty">No maps yet. Upload one in the Map Setup tab.</p>'}</div>
      <footer><button type="button" class="dk-btn small" data-manage>${ic('map')}Manage maps</button><span class="dk-hint">Upload and edit maps in the Map Setup tab.</span></footer></div>`;
  }
  function renderDrawer() {
    if (!drawerEl) return;
    const tpl = document.createElement('template'); tpl.innerHTML = drawerHTML();
    if (!drawerEl.firstElementChild) drawerEl.appendChild(tpl.content);
    else { const w = document.createElement('div'); w.appendChild(tpl.content); morphChildren(drawerEl, w); }
    const a = drawerAnchor && drawerAnchor.isConnected ? drawerAnchor.getBoundingClientRect() : null;
    drawerEl.style.left = Math.max(12, Math.min(a ? a.left : 20, window.innerWidth - drawerEl.offsetWidth - 12)) + 'px';
    drawerEl.style.top = ((a ? a.bottom : 52) + 8) + 'px';
  }
  function openMapPicker(anchor) {
    if (!window.Session || !Session.isDM()) return;
    if (drawerEl) { closeMapPicker(); return; }
    drawerAnchor = anchor && anchor.getBoundingClientRect ? anchor : (anchor && anchor.currentTarget) || document.activeElement;
    pickId = null;
    drawerEl = document.createElement('div');
    drawerEl.className = 'dk-drawer'; drawerEl.setAttribute('role', 'dialog'); drawerEl.setAttribute('aria-label', 'Maps');
    document.body.appendChild(drawerEl);
    drawerEl.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) { closeMapPicker(true); return; }
      if (e.target.closest('[data-manage]')) { closeMapPicker(); const w = host(); try { w.focus(); w.showPanel && w.showPanel('map'); } catch (err) { /* ignore */ } return; }
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'prep-map') { prepareMap(a.dataset.id); return; }
      if (a && a.dataset.act === 'show-map') { showMap(a.dataset.id); return; }
    });
    drawerEl.addEventListener('change', e => { if (e.target.matches('[data-mapsel]')) { pickId = e.target.value; renderDrawer(); } });
    renderDrawer();
    const first = drawerEl.querySelector('[data-mapsel]') || drawerEl.querySelector('[data-close]');
    if (first) first.focus();
    setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
  }
  function outside(e) { if (drawerEl && !drawerEl.contains(e.target) && !(drawerAnchor && drawerAnchor.contains && drawerAnchor.contains(e.target))) closeMapPicker(); }
  function closeMapPicker(refocus) {
    if (!drawerEl) return;
    document.removeEventListener('mousedown', outside, true);
    drawerEl.remove(); drawerEl = null; pickId = null;
    if (refocus && drawerAnchor && drawerAnchor.isConnected) drawerAnchor.focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawerEl) { e.preventDefault(); closeMapPicker(true); } });

  // ---------- wiring to the session ----------
  if (window.Session) {
    dmCache = Session.get('dm') || {};
    Session.on('dm', v => { dmCache = v || {}; schedule(); autoSync(); });
    ['combat', 'used', 'presence', 'buttons'].forEach(k => Session.on(k, () => schedule()));
    ['initRolls', 'chars', 'world'].forEach(k => Session.on(k, () => { schedule(); autoSync(); }));
    Session.on('book', () => { schedule(); autoSync(); });
    Session.on('panel', id => { if (id === 'desk') { schedule(); autoSync(); } });
    Session.on('launch', () => { schedule(); });
  }
  window.addEventListener('resize', () => { if (drawerEl) renderDrawer(); });
  // The desk window must open on the desk. session.js registers its own 'launch' handler after
  // calling _launchApp, which can miss a synchronous launch, so make sure here too.
  if (window.Session && Session.isDeskWindow) {
    const ensure = () => { if (state.currentUser && state.currentUser.isDM && !document.querySelector('#panel-desk.active') && typeof showPanel === 'function') showPanel('desk'); };
    Session.on('launch', () => setTimeout(ensure, 0));
    document.addEventListener('DOMContentLoaded', () => setTimeout(ensure, 0));
  }

  // the book fights that happen on a map, in adventure order, with whether each is done
  const fightsOn = id => encounters().filter(e => { const m = encMap(e); return m && m.id === id; })
    .map(e => ({ id: e.id, num: e.num || '', name: e.name || '', done: !!((dm().progress || {})[e.id] || {}).done, count: (e.creatures || []).reduce((n, c) => { const run = Math.max(0, +c.count || 0); return n + Math.max(run, +c.inBook || 0, run ? 0 : 1); }, 0),
      running: (e.creatures || []).reduce((n, c) => n + Math.max(0, +c.count || 0), 0) }));
  window.Desk = { render: schedule, startCombat, endCombat, nextTurn, openMapPicker, closeMapPicker, loadSetup, resetSetup, computeOrder, addMonster, fightsOn, _canonJSON: canonJSON };
})();
