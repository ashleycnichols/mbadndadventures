// ============================================================
// DEV FAKE BACKEND: open index.html?fake=1 to run the whole app with no
// Firebase. Data lives in localStorage ('chronicler_fake_db') and syncs
// between tabs of the same browser, so two tabs = two laptops.
// Add &dm=1 to log straight in as the DM, &player=Name to log in as a player.
// Seeds a demo campaign 'test-rework' with three characters and a map.
// Never used unless ?fake is in the URL.
// ============================================================
(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has('fake')) return;
  window._fakeMode = true;
  const KEY = 'chronicler_fake_db';
  let db = {};
  try { db = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}

  const subs = []; // {path, cb}
  const split = p => p.split('/').filter(Boolean);
  function getAt(p) { let o = db; for (const k of split(p)) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; }
  function setAt(p, v) {
    const ks = split(p); let o = db;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (v === null || v === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v));
  }
  const related = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
  function notify(changed) { subs.forEach(s => { if (related(s.path, changed)) s.cb(clone(getAt(s.path))); }); }
  const clone = v => (v == null ? null : JSON.parse(JSON.stringify(v)));
  function persist(changed) { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem(KEY + '_ping', changed + '|' + Date.now() + Math.random()); }
  window.addEventListener('storage', e => {
    if (e.key !== KEY + '_ping') return;
    try { db = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
    notify((e.newValue || '').split('|')[0] || '');
  });

  window.fbSet = (p, v) => { setAt(p, v); persist(p); setTimeout(() => notify(p), 0); return Promise.resolve(); };
  window.fbGet = p => Promise.resolve(clone(getAt(p)));
  window.fbOn = (p, cb) => { const s = { path: p, cb }; subs.push(s); setTimeout(() => cb(clone(getAt(p))), 0); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; };
  const c = id => 'campaigns/' + id;
  window.fbSaveCharacter = (id, charId, data) => window.fbSet(c(id) + '/characters/' + charId, data);
  window.fbDeleteCharacter = (id, charId) => window.fbSet(c(id) + '/characters/' + charId, null);
  window.fbSaveWorld = (id, w) => window.fbSet(c(id) + '/world', w);
  window.fbSaveTokenPos = (id, mapId, tokenId, x, y) => window.fbSet(c(id) + '/tokenMoves/' + tokenId, { mapId, x, y, _t: Date.now() });
  window.fbClearTokenMove = (id, tokenId) => window.fbSet(c(id) + '/tokenMoves/' + tokenId, null);
  let offs = [];
  window.fbListen = (id, onChars, onWorld, onMove) => {
    window.fbStopListen();
    offs = [window.fbOn(c(id) + '/characters', v => onChars(v || {})), window.fbOn(c(id) + '/world', v => onWorld(v)), window.fbOn(c(id) + '/tokenMoves', v => onMove && onMove(v || {}))];
  };
  window.fbStopListen = () => { offs.forEach(f => f()); offs = []; };
  window.fbSaveMeta = (k, v) => window.fbSet('meta/' + k, v);
  window.fbFetchMeta = k => window.fbGet('meta/' + k);
  window._hardcodedConfig = {};

  // Seed the demo campaign once (reset with ?fake=1&reset=1)
  if (q.has('reset') || !getAt('campaigns/test-rework')) {
    db = {};
    const grid = (w, h, cell, fill) => { // a tiny generated map image: two crossing corridors
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      g.fillStyle = '#0b0806'; g.fillRect(0, 0, w, h);
      g.fillStyle = fill; g.fillRect(cell, h / 2 - cell, w - 2 * cell, cell * 2); g.fillRect(w / 2 - cell, cell, cell * 2, h - 2 * cell);
      g.fillRect(cell * 2, cell * 2, cell * 5, cell * 3); g.fillRect(w - cell * 8, h - cell * 6, cell * 6, cell * 4);
      g.strokeStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += cell) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += cell) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      return cv.toDataURL('image/jpeg', 0.8);
    };
    const ch = (id, name, player, cls, race, lvl, hp, max, stats, extra) => ({ id, name, player, class: cls, race, level: lvl, currentHp: hp, maxHp: max, tempHp: 0, stats, spells: [], weapons: [], skillProfs: [], expertise: [], conditions: [], usedSlots: {}, resUsed: {}, deathSaves: { success: 0, fail: 0 }, hitDiceUsed: 0, exhaustion: 0, racialApplied: true, racialRace: race, ...extra });
    setAt('campaignIndex/test-rework', { name: 'Test: rework', createdAt: Date.now(), logo: 'img/cos-logo.png', logoMark: 'img/cos-mark.png' });
    setAt('campaigns/test-rework/characters', {
      ade: ch('ade', 'Adelaide', 'Lacey', 'sorcerer', 'human', 3, 9, 14, { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 17 }, { spells: ['firebolt', 'mage-hand', 'prestidigitation', 'shocking-grasp', 'magic-missile', 'burning-hands', 'shield', 'misty-step'], weapons: ['dagger'], subclass: 'Draconic Bloodline' }),
      sza: ch('sza', 'Szardrin', 'Matt', 'rogue', 'half-elf', 3, 15, 15, { str: 10, dex: 16, con: 12, int: 12, wis: 13, cha: 14 }, { weapons: ['shortsword', 'shortbow', 'dagger'] }),
      vex: ch('vex', 'Vesper', 'Jordan', 'warlock', 'tiefling', 4, 27, 31, { str: 9, dex: 14, con: 14, int: 12, wis: 10, cha: 18 }, { spells: ['eldritch-blast', 'mage-hand', 'hex', 'armor-of-agathys'], weapons: ['dagger'], subclass: 'The Fiend' }),
      hex: ch('hex', 'Hexxus', 'Sierra', 'monk', 'tiefling', 3, 0, 17, { str: 12, dex: 16, con: 13, int: 10, wis: 15, cha: 8 }, { deathSaves: { success: 1, fail: 1 }, weapons: ['quarterstaff'] }),
    });
    setAt('campaigns/test-rework/world', {
      activeMapId: 'm1', gridSize: 50, showGrid: true, tokenLibrary: [],
      maps: [{ id: 'm1', name: '29 · The four-way crossroads', gridSize: 40, img: grid(1000, 640, 40, '#57473a'), tokens: [
        { id: 't-ade', name: 'Adelaide', type: 'player', charId: 'ade', x: 0.43, y: 0.48, size: 1 },
        { id: 't-sza', name: 'Szardrin', type: 'player', charId: 'sza', x: 0.59, y: 0.48, size: 1 },
        { id: 't-hex', name: 'Hexxus', type: 'player', charId: 'hex', x: 0.47, y: 0.6, size: 1 },
        { id: 't-g1', name: 'Ghoul 1', type: 'enemy', x: 0.55, y: 0.55, size: 1 },
        { id: 't-g2', name: 'Ghoul 2', type: 'enemy', x: 0.47, y: 0.75, size: 1, hidden: true },
      ] }],
    });
    localStorage.setItem(KEY, JSON.stringify(db));
    localStorage.setItem('chronicler_dm_pass_test-rework', '');
  }

  window._fbReady = true;
  (window._fbReadyQueue || []).forEach(fn => fn());
  window._fbReadyQueue = null;

  // Auto login: ?fake=1&dm=1 or ?fake=1&player=Lacey[&chars=ade,sza]
  document.addEventListener('DOMContentLoaded', () => {
    if (window.Session && Session.isDeskWindow) return;
    const who = q.get('player');
    if (!q.has('dm') && !who) return;
    state.campaignId = 'test-rework';
    state.currentUser = q.has('dm') ? { name: 'Dungeon Master', isDM: true } : { name: who, isDM: false };
    if (q.get('chars')) sessionStorage.setItem('chronicler_mychars', JSON.stringify(q.get('chars').split(',')));
    setTimeout(() => window._launchApp(), 0);
  });
})();
