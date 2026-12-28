// ============================================================
// MUSIC: the DM plays a YouTube video or playlist, everyone hears the
// same moment, each laptop sets its own volume. See docs/rework/CONTRACT.md.
//
// session/music = { kind:'video'|'playlist', videoId, listId, title, index,
//                   playing, posSec, setAt, entryId }
//   position now = playing ? posSec + (now - setAt)/1000 : posSec
// dm/musicLibrary = [ { id, name, kind, videoId, listId, tag, tracks } ]
//
// Every client has one hidden YouTube player that follows session/music.
// The DM's desk window keeps its player muted (the table window makes the
// sound), but uses it for progress and playlist navigation.
// ============================================================
(function () {
  const VOL_KEY = 'chronicler_volume', MUTE_KEY = 'chronicler_muted';
  const SUGGESTED_TAGS = ['Combat', 'Haunting', 'Boss', 'Chase', 'Ambience', 'Tavern', 'Village'];
  const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isDesk = () => !!(window.Session && Session.isDeskWindow);
  const isDM = () => !!(window.Session && Session.isDM());

  let player = null, ready = false, apiRequested = false;
  let cur = null;               // latest session/music
  let loadedKey = '', loadedIndex = -1;
  let applyingAt = 0;           // when we last told the player to load/seek
  let blocked = false;          // browser refused to start sound without a click
  let blockTimer = null;
  let ytError = '';
  const mounts = new Set();     // DM panels
  let progTimer = null;
  let popEl = null, popAnchor = null;

  // ---------- volume (per device) ----------
  function volume() { const v = parseInt(localStorage.getItem(VOL_KEY), 10); return isNaN(v) ? 60 : Math.max(0, Math.min(100, v)); }
  function muted() { return localStorage.getItem(MUTE_KEY) === '1'; }
  function setVolume(v) {
    v = Math.max(0, Math.min(100, Math.round(+v || 0)));
    localStorage.setItem(VOL_KEY, String(v));
    if (v > 0 && muted()) localStorage.setItem(MUTE_KEY, '0');
    applyVolume(); refreshVolumeUI();
  }
  function setMuted(m) { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); applyVolume(); refreshVolumeUI(); }
  function applyVolume() {
    if (!ready || !player || !player.setVolume) return;
    try {
      player.setVolume(volume());
      if (muted() || isDesk()) player.mute(); else player.unMute();
    } catch {}
  }
  // Another window of this browser (the DM's desk) changed the volume
  window.addEventListener('storage', e => { if (e.key === VOL_KEY || e.key === MUTE_KEY) { applyVolume(); refreshVolumeUI(); } });

  // ---------- links ----------
  function parseYouTube(s) {
    s = String(s || '').trim();
    if (!s) return null;
    if (/^[\w-]{11}$/.test(s)) return { kind: 'video', videoId: s, listId: null };
    let u;
    try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
    const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    if (!/^(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(host)) return null;
    let vid = u.searchParams.get('v');
    if (host === 'youtu.be') vid = u.pathname.slice(1).split('/')[0];
    const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);
    if (m) vid = m[2];
    if (vid && !/^[\w-]{11}$/.test(vid)) vid = null;
    let list = u.searchParams.get('list');
    if (list && !/^[\w-]+$/.test(list)) list = null;
    // Auto-generated "mix" lists (RD...) can't be loaded as playlists: play the video
    if (list && /^RD/.test(list) && vid) list = null;
    if (list) return { kind: 'playlist', listId: list, videoId: vid || null };
    if (vid) return { kind: 'video', videoId: vid, listId: null };
    return null;
  }

  // ---------- following session/music ----------
  const keyOf = m => (m ? (m.kind === 'playlist' ? 'p:' + m.listId : 'v:' + m.videoId) : '');
  const hasTrack = m => !!(m && (m.kind === 'playlist' ? m.listId : m.videoId));
  function expectedPos(m) {
    if (!m) return 0;
    const p = +m.posSec || 0;
    return m.playing ? p + Math.max(0, (Date.now() - (+m.setAt || Date.now())) / 1000) : p;
  }
  function pState() { try { return player.getPlayerState(); } catch { return -1; } }
  function pIndex() { try { const i = player.getPlaylistIndex(); return typeof i === 'number' ? i : -1; } catch { return -1; } }
  function pTime() { try { return player.getCurrentTime() || 0; } catch { return 0; } }
  function pDur() { try { return player.getDuration() || 0; } catch { return 0; } }
  function pList() { try { return player.getPlaylist() || null; } catch { return null; } }
  function pTitle() { try { return (player.getVideoData() || {}).title || ''; } catch { return ''; } }

  function apply(force) {
    if (!ready || !player) return;
    const m = cur;
    if (!hasTrack(m)) {
      if (loadedKey) { try { player.stopVideo(); } catch {} loadedKey = ''; loadedIndex = -1; }
      setBlocked(false);
      renderAll();
      return;
    }
    const key = keyOf(m), pos = expectedPos(m), idx = +m.index || 0;
    ytError = '';
    applyingAt = Date.now();
    try {
      if (key !== loadedKey || (m.kind === 'playlist' && idx !== loadedIndex)) {
        loadedKey = key; loadedIndex = idx;
        if (m.kind === 'playlist') {
          const a = { list: m.listId, listType: 'playlist', index: idx, startSeconds: pos };
          m.playing ? player.loadPlaylist(a) : player.cuePlaylist(a);
        } else {
          const a = { videoId: m.videoId, startSeconds: pos };
          m.playing ? player.loadVideoById(a) : player.cueVideoById(a);
        }
      } else {
        if (force || Math.abs(pTime() - pos) > 2.5) player.seekTo(pos, true);
        if (m.playing) player.playVideo(); else player.pauseVideo();
      }
    } catch (e) { console.warn('Music: player call failed', e); }
    applyVolume();
    clearTimeout(blockTimer);
    if (m.playing) {
      blockTimer = setTimeout(() => {
        const st = pState();
        if (cur && cur.playing && st !== 1 && st !== 3 && !ytError) setBlocked(true);
      }, 4000);
    } else setBlocked(false);
    renderAll();
  }

  function setBlocked(b) {
    if (isDesk()) b = false; // the desk window is muted anyway
    if (blocked === b) return;
    blocked = b;
    addTopButton();
    renderPop();
  }

  // A click anywhere counts as the gesture the browser wants
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => {
    if (!blocked || !ready) return;
    try { player.seekTo(expectedPos(cur), true); player.playVideo(); } catch {}
    applyVolume();
    setTimeout(() => { if (pState() === 1 || pState() === 3) setBlocked(false); }, 1500);
  }, true));

  function onState(e) {
    const st = e.data;
    if (st === 1) setBlocked(false);
    // The playlist moved on by itself: the DM's player records it so late joiners match
    if (cur && cur.kind === 'playlist' && (st === 1 || st === 5)) {
      const i = pIndex();
      if (i >= 0) loadedIndex = i;
      if (isDM() && st === 1 && i >= 0 && i !== (+cur.index || 0) && Date.now() - applyingAt > 4000) {
        const list = pList();
        Session.set('music', { ...cur, index: i, videoId: list && list[i] || null, posSec: pTime(), setAt: Date.now(), playing: true });
      }
      // Remember how many tracks the playlist has (shown in the library)
      if (isDM()) {
        const list = pList();
        const lib = library();
        const ent = lib.find(l => l.id === cur.entryId) || lib.find(l => l.kind === 'playlist' && l.listId === cur.listId);
        if (list && ent && ent.tracks !== list.length) saveLibrary(lib.map(l => (l === ent ? { ...l, tracks: list.length } : l)));
      }
    }
    // Someone's player started on its own while the DM has it paused
    if (st === 1 && cur && !cur.playing && Date.now() - applyingAt > 1500) { try { player.pauseVideo(); } catch {} }
    renderAll();
  }
  function onError(e) {
    const c = e && e.data;
    ytError = c === 101 || c === 150 ? 'The owner of this video doesn\u2019t allow it to play outside YouTube.'
      : c === 100 ? 'This video was removed or is private.'
      : c === 2 ? 'That link doesn\u2019t point to a video YouTube can play.'
      : 'YouTube couldn\u2019t play this (error ' + c + ').';
    console.warn('Music: ' + ytError);
    setBlocked(false);
    renderAll();
  }

  // ---------- the hidden player ----------
  function loadApi() {
    if (apiRequested) return;
    apiRequested = true;
    const host = document.createElement('div');
    host.id = 'music-host';
    host.setAttribute('aria-hidden', 'true');
    host.innerHTML = '<div id="music-yt"></div>';
    document.body.appendChild(host);
    const make = () => {
      try {
        player = new YT.Player('music-yt', {
          width: '200', height: '200',
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
          events: {
            onReady: () => { ready = true; apply(true); },
            onStateChange: onState,
            onError,
            onAutoplayBlocked: () => setBlocked(true),
          },
        });
      } catch (e) { console.warn('Music: could not create the YouTube player', e); }
    };
    if (window.YT && window.YT.Player) { make(); return; }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (typeof prev === 'function') try { prev(); } catch {} make(); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { ytError = 'YouTube didn\u2019t load (offline or blocked).'; renderAll(); };
    document.head.appendChild(s);
  }

  // ---------- top button and popover (everyone at the table) ----------
  const ICON = {
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    prev: '<path d="M6 5v14M19 5L9 12l10 7z"/>',
    next: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
    list: '<path d="M4 6h12M4 12h12M4 18h8"/><path d="M18 14v6l4-3z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const svg = (k, cls) => `<svg class="${cls || 'mus-ic'}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

  function buttonLabel() {
    if (blocked) return 'Click to join the music';
    if (muted()) return 'Music muted';
    return 'Music ' + volume() + '%';
  }
  let lastLabel = '';
  function addTopButton(force) {
    if (!window.Session) return;
    const label = buttonLabel();
    if (!force && label === lastLabel) return;
    lastLabel = label;
    Session.addTopButton({
      id: 'music', label, icon: muted() ? ICON.mute : ICON.music,
      roles: ['dm', 'player'], screens: ['table'], order: 30,
      onClick: (ev, el) => {
        if (blocked) { try { player.seekTo(expectedPos(cur), true); player.playVideo(); } catch {} applyVolume(); }
        togglePop(el || (ev && ev.currentTarget));
      },
    });
    // The rendered button: mark it while the browser waits for a click
    setTimeout(() => {
      document.querySelectorAll('[data-tb="music"], [data-btn-id="music"], [data-id="music"]').forEach(b => b.classList.toggle('mus-needs-click', blocked));
    }, 0);
  }

  function nowTitle() {
    if (!hasTrack(cur)) return { main: 'Nothing playing', sub: 'The DM hasn\u2019t started any music yet.' };
    const t = ready ? pTitle() : '';
    const main = cur.title || t || 'Music';
    let sub = cur.playing ? 'Playing' : 'Paused';
    if (cur.kind === 'playlist') sub += ' \u00b7 track ' + ((+cur.index || 0) + 1);
    if (t && t !== main) sub += ' \u00b7 ' + t;
    return { main, sub };
  }

  function togglePop(anchor) {
    if (popEl) { closePop(); return; }
    popAnchor = anchor || null;
    popEl = document.createElement('div');
    popEl.className = 'mus-pop';
    popEl.setAttribute('role', 'dialog');
    popEl.setAttribute('aria-label', 'Music');
    document.body.appendChild(popEl);
    renderPop();
    placePop();
    const r = popEl.querySelector('input[type=range]'); r && r.focus();
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', placePop);
  }
  function closePop() {
    if (!popEl) return;
    popEl.remove(); popEl = null;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', placePop);
    if (popAnchor && popAnchor.isConnected) try { popAnchor.focus(); } catch {}
  }
  function outside(e) {
    if (!popEl || popEl.contains(e.target)) return;
    if ((popAnchor && popAnchor.contains(e.target)) || (e.target.closest && e.target.closest('[data-tb="music"]'))) return; // the button toggles it
    closePop();
  }
  function onKey(e) { if (e.key === 'Escape' && popEl) { e.stopPropagation(); closePop(); } }
  function placePop() {
    if (!popEl) return;
    const w = popEl.offsetWidth || 300;
    let top = 56, left = window.innerWidth - w - 16;
    if (popAnchor && popAnchor.isConnected) {
      const r = popAnchor.getBoundingClientRect();
      top = r.bottom + 8;
      left = Math.min(Math.max(12, r.right - w), window.innerWidth - w - 12);
    }
    popEl.style.top = top + 'px'; popEl.style.left = left + 'px';
  }
  function renderPop() {
    if (!popEl) return;
    const t = nowTitle(), v = volume(), mu = muted();
    popEl.innerHTML = `
      <div class="mus-pop-np"><span class="mus-kicker">Now playing</span><b>${escH(t.main)}</b><span class="mus-sub">${escH(t.sub)}</span></div>
      ${blocked ? `<button type="button" class="mus-join">${svg('play')}Click to join the music</button>` : ''}
      <div class="mus-pop-vol">
        <button type="button" class="mus-mute" aria-pressed="${mu}" aria-label="${mu ? 'Unmute' : 'Mute'}" title="${mu ? 'Unmute' : 'Mute'}">${svg(mu ? 'mute' : 'vol')}</button>
        <input type="range" min="0" max="100" step="1" value="${v}" aria-label="Your music volume">
        <output>${mu ? 'Muted' : v + '%'}</output>
      </div>
      <p class="mus-note">The DM picks the music. This only changes what you hear on this laptop.</p>`;
    const range = popEl.querySelector('input[type=range]');
    range.oninput = () => setVolume(range.value);
    popEl.querySelector('.mus-mute').onclick = () => setMuted(!muted());
    const j = popEl.querySelector('.mus-join');
    if (j) j.onclick = () => { try { player.seekTo(expectedPos(cur), true); player.playVideo(); } catch {} applyVolume(); };
  }
  function refreshVolumeUI() {
    addTopButton();
    if (popEl) {
      const r = popEl.querySelector('input[type=range]'), o = popEl.querySelector('output'), b = popEl.querySelector('.mus-mute');
      if (r && document.activeElement !== r) r.value = volume();
      if (o) o.textContent = muted() ? 'Muted' : volume() + '%';
      if (b) { b.setAttribute('aria-pressed', muted()); b.innerHTML = svg(muted() ? 'mute' : 'vol'); b.setAttribute('aria-label', muted() ? 'Unmute' : 'Mute'); }
    }
    mounts.forEach(m => {
      const r = m.el.querySelector('.mus-head input[type=range]');
      if (r && document.activeElement !== r) r.value = volume();
      const o = m.el.querySelector('.mus-head output'); if (o) o.textContent = muted() ? 'Muted' : volume() + '%';
    });
  }

  // ---------- DM: library and controls ----------
  function library() {
    const d = window.Session && Session.get('dm');
    const lib = d && d.musicLibrary;
    if (!lib) return [];
    return (Array.isArray(lib) ? lib : Object.values(lib)).filter(Boolean);
  }
  function saveLibrary(lib) { Session.setDM('musicLibrary', lib); }

  function currentEntry() {
    if (!hasTrack(cur)) return null;
    const lib = library();
    return lib.find(l => l.id === cur.entryId) ||
      lib.find(l => l.kind === cur.kind && (cur.kind === 'playlist' ? l.listId === cur.listId : l.videoId === cur.videoId)) || null;
  }
  function encounter() {
    const d = window.Session && Session.get('dm');
    const id = d && d.tracker && d.tracker.encounterId;
    if (!id || !window.ENCOUNTERS) return null;
    const list = Array.isArray(ENCOUNTERS) ? ENCOUNTERS : Object.values(ENCOUNTERS);
    return list.find(e => e && (e.id === id || String(e.num) === String(id))) || null;
  }
  function suggestion() {
    const e = encounter();
    if (!e || !e.music) return null;
    const tags = (Array.isArray(e.music) ? e.music : [e.music]).map(t => String(t).trim().toLowerCase());
    const ent = library().find(l => l.tag && tags.includes(String(l.tag).trim().toLowerCase()));
    return ent ? { enc: e, ent } : { enc: e, ent: null, tag: Array.isArray(e.music) ? e.music[0] : e.music };
  }

  function playEntry(ent) {
    if (!ent || !isDM()) return;
    const ce = currentEntry();
    if (ce && ce.id === ent.id) { if (!cur.playing) togglePlay(); return; }
    Session.set('music', {
      kind: ent.kind, videoId: ent.videoId || null, listId: ent.listId || null, title: ent.name,
      entryId: ent.id, index: 0, playing: true, posSec: 0, setAt: Date.now(),
    });
  }
  function dmPos() {
    // The DM's own player knows the true position; fall back to the clock
    if (ready && keyOf(cur) === loadedKey) { const t = pTime(); if (t > 0) return t; }
    return expectedPos(cur);
  }
  function togglePlay() {
    if (!isDM() || !hasTrack(cur)) return;
    Session.set('music', { ...cur, playing: !cur.playing, posSec: dmPos(), setAt: Date.now() });
  }
  function step(dir) {
    if (!isDM() || !cur || cur.kind !== 'playlist') return;
    const list = pList();
    const n = list ? list.length : Infinity;
    const i = Math.max(0, Math.min(n - 1, (+cur.index || 0) + dir));
    if (i === (+cur.index || 0)) return;
    Session.set('music', { ...cur, index: i, videoId: list && list[i] || null, posSec: 0, setAt: Date.now(), playing: true });
  }
  function seekFrac(f) {
    if (!isDM() || !hasTrack(cur)) return;
    const d = pDur(); if (!d) return;
    Session.set('music', { ...cur, posSec: Math.max(0, Math.min(d - 1, f * d)), setAt: Date.now() });
  }

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function mountDM(el) {
    if (!el) return;
    if (!isDM()) { el.innerHTML = ''; return; }
    for (const m of mounts) if (m.el === el) { renderMount(m, true); return; }
    const m = { el, addOpen: false, confirmId: null };
    mounts.add(m);
    el.innerHTML = `<section class="mus-panel" aria-label="Music">
      <header class="mus-head"><h2>Music</h2><span class="mus-grow"></span>
        <label class="mus-vol" title="${isDesk() ? 'Sound plays from your table window' : 'Only changes what you hear'}">${svg('vol')}<span>Your volume</span>
          <input type="range" min="0" max="100" step="1" value="${volume()}" aria-label="Your volume"><output>${muted() ? 'Muted' : volume() + '%'}</output></label>
      </header>
      <div class="mus-body">
        <div class="mus-suggest" hidden></div>
        <div class="mus-np"></div>
        <div class="mus-prog"><button type="button" class="mus-bar" aria-label="Jump to a point in the track"><i></i></button><span class="mus-time"></span></div>
        <div class="mus-err" role="status" hidden></div>
        <div class="mus-libhead"><h3>Library</h3><span class="mus-hint">One click plays it for everyone</span><span class="mus-grow"></span>
          <button type="button" class="mus-btn mus-addbtn" aria-expanded="false">${svg('plus')}Add link</button></div>
        <form class="mus-add" hidden>
          <input type="text" name="url" placeholder="Paste a YouTube video or playlist link" aria-label="YouTube link" autocomplete="off" spellcheck="false">
          <div class="mus-add-row">
            <input type="text" name="name" placeholder="Name it, e.g. Wolves at night" aria-label="Name">
            <input type="text" name="tag" placeholder="Tag, e.g. Combat" aria-label="Tag" list="mus-tags">
          </div>
          <datalist id="mus-tags"></datalist>
          <div class="mus-add-acts"><button type="submit" class="mus-btn mus-primary">Save to library</button><button type="button" class="mus-btn mus-cancel">Cancel</button>
            <span class="mus-add-msg" aria-live="polite"></span></div>
        </form>
        <div class="mus-lib" role="list"></div>
      </div>
    </section>`;
    const q = s => el.querySelector(s);
    const range = q('.mus-head input[type=range]');
    range.oninput = () => setVolume(range.value);
    q('.mus-bar').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); seekFrac((e.clientX - r.left) / r.width); };
    const form = q('.mus-add'), addBtn = q('.mus-addbtn');
    const openAdd = open => {
      m.addOpen = open; form.hidden = !open; addBtn.setAttribute('aria-expanded', open);
      if (open) { fillTags(m); form.url.focus(); } else { form.reset(); form.querySelector('.mus-add-msg').textContent = ''; addBtn.focus(); }
    };
    addBtn.onclick = () => openAdd(!m.addOpen);
    q('.mus-cancel').onclick = () => openAdd(false);
    form.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); openAdd(false); } });
    form.onsubmit = e => {
      e.preventDefault();
      const msg = form.querySelector('.mus-add-msg');
      const p = parseYouTube(form.url.value);
      if (!p) { msg.textContent = 'Paste a YouTube link: watch?v=\u2026, youtu.be/\u2026, or a playlist link with list=\u2026'; form.url.focus(); return; }
      const name = form.name.value.trim() || (p.kind === 'playlist' ? 'New playlist' : 'New video');
      const ent = { id: Session.newId('mu'), name, kind: p.kind, videoId: p.videoId || null, listId: p.listId || null, tag: form.tag.value.trim() || null, tracks: null };
      saveLibrary(library().concat(ent));
      openAdd(false);
      flash(m, `Saved \u201c${name}\u201d as a ${p.kind}. One click plays it for everyone.`);
    };
    renderMount(m, true);
    startProgress();
  }

  function fillTags(m) {
    const tags = new Set(SUGGESTED_TAGS);
    library().forEach(l => l.tag && tags.add(l.tag));
    (Array.isArray(window.ENCOUNTERS) ? ENCOUNTERS : []).forEach(e => e && e.music && [].concat(e.music).forEach(t => tags.add(t)));
    const dl = m.el.querySelector('datalist'); if (dl) dl.innerHTML = [...tags].map(t => `<option value="${escH(t)}">`).join('');
  }
  function flash(m, text) {
    const e = m.el.querySelector('.mus-err');
    if (!e) return;
    e.textContent = text; e.hidden = false; e.classList.add('mus-ok');
    clearTimeout(m._fl); m._fl = setTimeout(() => { e.classList.remove('mus-ok'); renderMount(m); }, 3500);
  }

  function renderMount(m) {
    const el = m.el;
    if (!el.isConnected || !el.querySelector('.mus-panel')) return;
    const q = s => el.querySelector(s);
    const ce = currentEntry();
    const lib = library();
    // suggestion
    const sg = suggestion(), sEl = q('.mus-suggest');
    if (sg && sg.ent && !(ce && ce.id === sg.ent.id)) {
      sEl.hidden = false;
      sEl.innerHTML = `${svg('music')}<span>Suggested for this fight: <b>${escH(sg.ent.name)}</b></span><button type="button" class="mus-btn">${svg('play')}Play</button>`;
      sEl.querySelector('button').onclick = () => playEntry(sg.ent);
    } else if (sg && !sg.ent && sg.tag) {
      sEl.hidden = false;
      sEl.innerHTML = `${svg('music')}<span>This fight suits <b>${escH(sg.tag)}</b> music. Tag a library entry \u201c${escH(sg.tag)}\u201d to get a one-click suggestion.</span>`;
    } else { sEl.hidden = true; sEl.innerHTML = ''; }
    // now playing
    const np = q('.mus-np');
    const t = nowTitle();
    const pl = cur && cur.kind === 'playlist';
    const list = pl ? pList() : null;
    const n = list ? list.length : (ce && ce.tracks) || null;
    const i = (cur && +cur.index) || 0;
    const sig = JSON.stringify([t, pl, n, i, !!(cur && cur.playing), hasTrack(cur)]);
    if (np._sig !== sig) {
      np._sig = sig;
      np.innerHTML = `<div class="mus-ctl">
          ${pl ? `<button type="button" class="mus-btn mus-icon mus-prev" aria-label="Previous track" title="Previous track" ${i <= 0 ? 'disabled' : ''}>${svg('prev')}</button>` : ''}
          <button type="button" class="mus-btn mus-play ${cur && cur.playing ? '' : 'mus-primary'}" ${hasTrack(cur) ? '' : 'disabled'}>${svg(cur && cur.playing ? 'pause' : 'play')}${cur && cur.playing ? 'Pause' : 'Play'}</button>
          ${pl ? `<button type="button" class="mus-btn mus-icon mus-next" aria-label="Next track" title="Next track" ${n && i >= n - 1 ? 'disabled' : ''}>${svg('next')}</button>` : ''}
        </div>
        <div class="mus-nptxt"><b>${escH(hasTrack(cur) ? t.main : 'Nothing playing')}</b>
          <span>${hasTrack(cur) ? escH((pl ? 'Track ' + (i + 1) + (n ? ' of ' + n : '') : 'Video') + ' \u00b7 ' + (cur.playing ? 'playing for everyone' : 'paused') + (ready && pTitle() && pTitle() !== t.main ? ' \u00b7 ' + pTitle() : '')) : 'Pick something from the library below.'}</span></div>`;
      const pb = np.querySelector('.mus-play'); pb.onclick = () => togglePlay();
      const pv = np.querySelector('.mus-prev'); if (pv) pv.onclick = () => step(-1);
      const nx = np.querySelector('.mus-next'); if (nx) nx.onclick = () => step(1);
    }
    // error / status line
    const er = q('.mus-err');
    if (!er.classList.contains('mus-ok')) {
      const txt = ytError || (blocked ? 'Your browser is waiting for a click before it plays sound. Click anywhere on this page.' : '');
      er.textContent = txt; er.hidden = !txt;
    }
    // library
    const lb = q('.mus-lib');
    const lsig = JSON.stringify([lib, ce && ce.id, m.confirmId]);
    if (lb._sig !== lsig) {
      lb._sig = lsig;
      const focusId = document.activeElement && lb.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
      lb.innerHTML = lib.length ? lib.map(l => {
        const on = ce && ce.id === l.id;
        const meta = (l.kind === 'playlist' ? 'Playlist' + (l.tracks ? ' \u00b7 ' + l.tracks + ' tracks' : '') : 'Video') + (on ? ' \u00b7 playing now' : '');
        return `<div class="mus-item ${on ? 'mus-on' : ''}" role="listitem">
          <button type="button" class="mus-pick" data-id="${escH(l.id)}" data-focus-key="p${escH(l.id)}" aria-current="${on ? 'true' : 'false'}">
            <span class="mus-k">${svg(l.kind === 'playlist' ? 'list' : 'play')}</span>
            <b>${escH(l.name)}</b>
            <small><span class="mus-badge mus-${l.kind === 'playlist' ? 'pl' : 'vid'}">${l.kind === 'playlist' ? 'Playlist' : 'Video'}</span>${escH(meta.replace(/^(Playlist|Video)( \u00b7 )?/, ''))}</small>
          </button>
          ${l.tag ? `<span class="mus-tag">${escH(l.tag)}</span>` : '<span></span>'}
          <button type="button" class="mus-rm ${m.confirmId === l.id ? 'mus-rm-ask' : ''}" data-rm="${escH(l.id)}" data-focus-key="r${escH(l.id)}" aria-label="${m.confirmId === l.id ? 'Click again to remove ' + escH(l.name) : 'Remove ' + escH(l.name) + ' from the library'}" title="Remove from library">${m.confirmId === l.id ? 'Remove?' : svg('x')}</button>
        </div>`;
      }).join('') : `<p class="mus-empty">No music saved yet. Use <b>Add link</b> to paste a YouTube video or playlist; it stays here for every session.</p>`;
      lb.querySelectorAll('.mus-pick').forEach(b => b.onclick = () => playEntry(lib.find(l => l.id === b.dataset.id)));
      lb.querySelectorAll('.mus-rm').forEach(b => {
        b.onclick = () => {
          const id = b.dataset.rm;
          if (m.confirmId !== id) { m.confirmId = id; renderMount(m); const nb = lb.querySelector(`[data-rm="${CSS.escape(id)}"]`); nb && nb.focus(); clearTimeout(m._cf); m._cf = setTimeout(() => { m.confirmId = null; renderMount(m); }, 4000); return; }
          m.confirmId = null;
          saveLibrary(library().filter(l => l.id !== id));
        };
        b.onblur = () => { if (m.confirmId === b.dataset.rm) setTimeout(() => { if (m.confirmId && !lb.contains(document.activeElement)) { m.confirmId = null; renderMount(m); } }, 200); };
      });
      if (focusId) { const f = lb.querySelector(`[data-focus-key="${CSS.escape(focusId)}"]`); f && f.focus(); }
    }
    updateProgress(m);
  }

  function updateProgress(m) {
    const bar = m.el.querySelector('.mus-bar i'), tm = m.el.querySelector('.mus-time'), btn = m.el.querySelector('.mus-bar');
    if (!bar) return;
    if (!hasTrack(cur)) { bar.style.width = '0%'; tm.textContent = ''; btn.disabled = true; return; }
    const d = ready ? pDur() : 0;
    const t = ready && keyOf(cur) === loadedKey ? pTime() : expectedPos(cur);
    btn.disabled = !d;
    bar.style.width = d ? Math.min(100, (t / d) * 100).toFixed(1) + '%' : '0%';
    tm.textContent = d ? fmt(t) + ' of ' + fmt(d) : fmt(t);
  }
  function startProgress() {
    if (progTimer) return;
    progTimer = setInterval(() => {
      mounts.forEach(m => { if (!m.el.isConnected) mounts.delete(m); });
      if (!mounts.size) { clearInterval(progTimer); progTimer = null; return; }
      mounts.forEach(m => { updateProgress(m); renderMount(m); });
      if (popEl) { const s = popEl.querySelector('.mus-sub'); if (s) s.textContent = nowTitle().sub; }
    }, 1000);
  }
  function renderAll() {
    mounts.forEach(m => { if (m.el.isConnected) renderMount(m); else mounts.delete(m); });
    if (popEl) { const b = popEl.querySelector('.mus-pop-np'); const t = nowTitle(); if (b) { b.querySelector('b').textContent = t.main; b.querySelector('.mus-sub').textContent = t.sub; } }
  }

  // ---------- wiring ----------
  if (window.Session) {
    Session.on('launch', () => { loadApi(); addTopButton(true); });
    Session.on('music', v => { cur = v || null; apply(); renderPop(); });
    Session.on('dm', () => renderAll());
  }

  window.Music = {
    mountDM,
    parseYouTube,
    volume, setVolume, muted, setMuted,
    // for the desk / table and for testing
    state: () => ({ cur, ready, loadedKey, loadedIndex, blocked, error: ytError, playerState: ready ? pState() : null, time: ready ? pTime() : null, expected: expectedPos(cur) }),
    playEntry: id => playEntry(library().find(l => l.id === id)),
    togglePlay, next: () => step(1), prev: () => step(-1),
  };
})();
