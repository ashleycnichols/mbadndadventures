// ============================================================
// SESSION: live-table state shared by the table, desk, map, hand,
// music, video, dice and handout modules. See docs/rework/CONTRACT.md.
// ============================================================
//
// Firebase layout (added by the rework):
//   campaigns/<id>/session/...   everyone reads; players write only their own bits
//     combat     { on, round, turn, order:[OrderEntry] }   order holds no HP, no init
//     used/<charId>   { action, bonus, reaction, moved }  turn economy, reset at the start of that char's turn
//     initRolls/<charId>  number                         players type their own initiative
//     music      { kind:'video'|'playlist', videoId, listId, title, index, playing, posSec, setAt }
//     handouts/<id>   { id, title, img, text, shownAt }  only handouts the DM has shown
//     tarokka    { open, cards:[{ name, text, up }] }
//     pings/<id>      { mapId, x, y, color, by, t }      x,y are map fractions (0..1)
//     areas/<id>      { mapId, shape, x, y, sizeFt, angle, color, by }
//     presence/<clientId> { clientId, name, isDM, charIds:[], at }
//   campaigns/<id>/fog/<mapId>   [ { t:'reveal'|'cover', kind:'rect'|'circle', x,y,w,h | x,y,r } ] fractions
//   campaigns/<id>/dm/...        DM only (only DM screens subscribe)
//     tracker    { encounterId, combatants: { <key>: Combatant } }
//     progress/<encounterId>  { done }
//     notes      string
//     musicLibrary [ { id, name, kind, videoId, listId, tag, tracks } ]
//     monsters/<id>  Monster (workshop library)
//     preparedMapId
//     handoutLibrary/<id>  { id, title, img, text }
//
(function () {
  const listeners = {};            // key -> Set(fn)
  const data = {};                 // key -> latest value
  let offs = [];                   // unsubscribe functions
  let started = false;

  // The DM's desk popup (index.html?desk=1) is not a laptop at the table: it gets its own id
  // (window.open copies sessionStorage, so it would otherwise share the table window's id)
  const isDeskWindow = new URLSearchParams(location.search).has('desk');
  const clientId = (() => {
    let id = sessionStorage.getItem('chronicler_client');
    if (!id) { id = 'c' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('chronicler_client', id); }
    if (isDeskWindow) {
      let d = sessionStorage.getItem('chronicler_client_desk');
      if (!d) { d = id.replace(/-desk$/, '') + '-desk'; sessionStorage.setItem('chronicler_client_desk', d); }
      return d;
    }
    return id;
  })();

  function emit(key, value) {
    (listeners[key] || []).forEach(fn => { try { fn(value); } catch (e) { console.error('Session listener ' + key, e); } });
    (listeners['*'] || []).forEach(fn => { try { fn(key, value); } catch (e) { console.error(e); } });
  }

  const base = () => 'campaigns/' + state.campaignId;
  const clean = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

  const Session = {
    clientId,
    on(key, fn) { (listeners[key] = listeners[key] || new Set()).add(fn); return () => listeners[key].delete(fn); },
    emit,
    get(key) { return data[key]; },
    isDM() { return !!state.currentUser?.isDM; },
    me() {
      return {
        clientId, isDM: Session.isDM(), name: state.currentUser?.name || '',
        charIds: Session.myCharIds(),
      };
    },
    // The characters played at this laptop (one or two). Empty until chosen.
    myCharIds() {
      if (Session.isDM()) return []; // the DM never sits at a character, even if this tab was a player's before
      try { return JSON.parse(sessionStorage.getItem('chronicler_mychars') || '[]'); } catch { return []; }
    },
    setMyChars(ids) {
      sessionStorage.setItem('chronicler_mychars', JSON.stringify(ids || []));
      Session.announce();
      emit('me', Session.me());
    },
    isMine(charId) { return Session.myCharIds().includes(charId); },
    char(id) { return state.characters.find(c => c.id === id) || null; },

    // One colour per character, used everywhere (seat, token ring, turn medallion, ping)
    PALETTE: ['#C77DC1', '#7DBE7F', '#6E9FDB', '#D9A15B', '#5FB7B0', '#D97A8C', '#A7B85A', '#9C8BE0'],
    colorOf(charId) {
      const c = Session.char(charId); if (c && c.color) return c.color;
      const ids = state.characters.map(x => x.id).sort();
      const i = ids.indexOf(charId);
      return Session.PALETTE[(i < 0 ? 0 : i) % Session.PALETTE.length];
    },
    DM_COLOR: '#BFB6A6',

    // Paths
    path(rest) { return base() + '/session' + (rest ? '/' + rest : ''); },
    dmPath(rest) { return base() + '/dm' + (rest ? '/' + rest : ''); },
    fogPath(mapId) { return base() + '/fog/' + mapId; },

    // Writes (fire and forget; Firebase echoes them back through the listeners)
    set(rest, value) { return window.fbSet ? window.fbSet(Session.path(rest), clean(value)) : Promise.resolve(); },
    setDM(rest, value) { if (!Session.isDM()) return Promise.resolve(); return window.fbSet ? window.fbSet(Session.dmPath(rest), clean(value)) : Promise.resolve(); },
    setFog(mapId, ops) { return window.fbSet ? window.fbSet(Session.fogPath(mapId), clean(ops)) : Promise.resolve(); },
    newId(prefix) { return (prefix || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

    // Who is online, with which characters
    announce() {
      if (Session.isDeskWindow) return; // the desk is the DM's second screen, not a seat
      if (!state.campaignId || !window.fbSet) return;
      const me = Session.me();
      window.fbSet(Session.path('presence/' + clientId), { clientId, name: me.name, isDM: me.isDM, charIds: me.charIds, at: Date.now() });
    },

    // Combat helpers everyone can read
    combat() { return data.combat || { on: false, round: 0, turn: 0, order: [] }; },
    currentEntry() { const c = Session.combat(); return c.on && c.order && c.order.length ? c.order[c.turn % c.order.length] : null; },
    isTurnOf(charId) { const e = Session.currentEntry(); return !!e && e.kind === 'pc' && e.charId === charId; },
    used(charId) { return (data.used || {})[charId] || { action: false, bonus: false, reaction: false, moved: 0 }; },
    setUsed(charId, patch) { Session.set('used/' + charId, { ...Session.used(charId), ...patch }); },

    // Top-bar buttons other modules can add to the table and desk screens.
    // btn: { id, label, icon (svg inner markup, optional), roles:['dm','player'], screens:['table','desk'], order, onClick(ev, btnEl), badge() }
    _buttons: [],
    removeTopButton(id) { Session._buttons = Session._buttons.filter(b => b.id !== id); emit('buttons'); },
    addTopButton(btn) { Session._buttons = Session._buttons.filter(b => b.id !== btn.id).concat(btn).sort((a, b) => (a.order || 50) - (b.order || 50)); emit('buttons'); },
    topButtons(screen) {
      const role = Session.isDM() ? 'dm' : 'player';
      return Session._buttons.filter(b => (!b.roles || b.roles.includes(role)) && (!b.screens || b.screens.includes(screen)));
    },

    // Start listening once the campaign is known (called after login)
    start() {
      if (started || !window.fbOn || !state.campaignId) return;
      started = true;
      const sub = (key, p) => offs.push(window.fbOn(p, v => { data[key] = v; emit(key, v); }));
      ['combat', 'used', 'initRolls', 'music', 'handouts', 'tarokka', 'pings', 'areas', 'presence'].forEach(k => sub(k, Session.path(k)));
      sub('fog', base() + '/fog');
      if (Session.isDM()) sub('dm', Session.dmPath());
      if (!Session.isDeskWindow) {
        Session.announce();
        setInterval(Session.announce, 60000);
        window.addEventListener('beforeunload', () => { window.fbSet && window.fbSet(Session.path('presence/' + clientId), null); });
      }
      emit('live', true);
    },
    stop() { offs.forEach(f => f && f()); offs = []; started = false; },
    isLive() { return started; },
    // The desk popup leaves the world to the table window that opened it (it may hold a stale copy)
    deskReadOnly() {
      if (!Session.isDeskWindow) return false;
      try { return !!(window.opener && !window.opener.closed && window.opener.Session); } catch (e) { return false; }
    },
  };

  // Character and world changes from persistence.js reach the table through these events
  function hookRerender() {
    if (typeof window._rerender !== 'function' || window._rerender._sessionHooked) return;
    const orig = window._rerender;
    window._rerender = function () { const r = orig.apply(this, arguments); emit('chars', state.characters); emit('world', state.maps); return r; };
    window._rerender._sessionHooked = true;
  }
  // persistence.js declares _rerender as a global function, so reassigning it works
  hookRerender();

  // Start once the app launches (login.js calls _launchApp)
  if (typeof window._launchApp === 'function') {
    const origLaunch = window._launchApp;
    window._launchApp = function () {
      const r = origLaunch.apply(this, arguments);
      sessionStorage.setItem('chronicler_login', JSON.stringify({ campaignId: state.campaignId, user: state.currentUser }));
      whenFirebaseReady(ready => {
        if (ready) Session.start();
        else {
          // Slow connection: keep waiting and start the live table as soon as Firebase is there
          const retry = setInterval(() => {
            if (window._fbReady && window.fbListen && state.campaignId) { clearInterval(retry); Session.start(); }
          }, 1000);
        }
        emit('launch', Session.me());
        if (!Session.isDeskWindow) showPanel('table');
      }, 8000);
      return r;
    };
  }

  // The DM's second screen: index.html?desk=1 opened from the table reuses this tab's login
  Session.isDeskWindow = isDeskWindow;
  Session.openDeskWindow = function () {
    window.open(location.pathname + '?desk=1' + (window._fakeMode ? '&fake=1' : ''), 'chronicler-desk', 'width=1600,height=1000');
  };
  document.addEventListener('DOMContentLoaded', () => {
    if (!Session.isDeskWindow) return;
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('chronicler_login') || 'null'); } catch {}
    if (!saved || !saved.user?.isDM) return; // fall back to the normal login
    state.campaignId = saved.campaignId;
    state.currentUser = saved.user;
    document.documentElement.classList.add('desk-window');
    Session.on('launch', () => showPanel('desk'));
    window._launchApp();
  });

  window.Session = Session;
})();
