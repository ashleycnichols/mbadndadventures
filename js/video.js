// ============================================================
// VIDEO: everyone's camera in the table seats, through a Daily call
// object (daily-js is loaded from unpkg in index.html as DailyIframe).
// See docs/rework/CONTRACT.md.
//
// - Room link: campaignInfo.dailyRoom, set by the DM in Settings (field
//   injected below, saved with the campaign settings to campaignIndex/<id>).
// - Joins after login with userName = JSON.stringify({clientId, name}) so a
//   participant can be matched to the seat of that laptop.
// - Video.fillSeats(root) puts each participant's <video> into
//   .seat-video[data-video-key="<clientId>"], or a portrait/initials
//   placeholder when there is no video.
// - The DM's desk window does not join (it would be a second copy of the DM);
//   its mic/camera buttons drive the table window through a BroadcastChannel.
// ============================================================
(function () {
  const isDesk = () => !!(window.Session && Session.isDeskWindow);
  const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let call = null;            // Daily call object
  let roomUrl = '';           // the room we joined (or are joining)
  let status = 'idle';        // idle | joining | joined | failed
  let lastError = '';
  const parts = {};           // clientId|sessionId -> { key, sessionId, clientId, name, local, video, audio }
  const videoEls = {};        // key -> persistent <video>
  const audioEls = {};        // sessionId -> <audio> (remote only)
  let audioBox = null;
  let mic = true, cam = true; // local wishes / state
  let remote = null;          // desk window: last state from the table window
  const chan = ('BroadcastChannel' in window) ? new BroadcastChannel('chronicler-video') : null;

  // ---------- helpers ----------
  function roomFromInfo() {
    try { return (typeof campaignInfo !== 'undefined' && campaignInfo && campaignInfo.dailyRoom || '').trim(); } catch { return ''; }
  }
  function parseUserName(u) {
    try { const o = JSON.parse(u); if (o && typeof o === 'object') return { clientId: o.clientId || null, name: o.name || '' }; } catch {}
    return { clientId: null, name: u || '' };
  }
  function trackOn(t, local) {
    if (!t || !t.persistentTrack) return false;
    return t.state === 'playable' || (local && t.state === 'sendable');
  }
  function initials(name) {
    const w = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!w.length) return '?';
    if (/^(the )?(dm|dungeon master)$/i.test(String(name).trim())) return 'DM';
    return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
  }

  // ---------- participants ----------
  function rebuild() {
    if (!call) return;
    let ps = {};
    try { ps = call.participants() || {}; } catch { ps = {}; }
    const seen = new Set();
    Object.values(ps).forEach(p => {
      const who = p.local ? { clientId: Session.clientId, name: Session.me().name } : parseUserName(p.user_name);
      const key = who.clientId || p.session_id;
      seen.add(key);
      parts[key] = {
        key, sessionId: p.session_id, clientId: who.clientId, name: who.name, local: !!p.local,
        video: trackOn(p.tracks && p.tracks.video, p.local) ? p.tracks.video.persistentTrack : null,
        audio: !p.local && trackOn(p.tracks && p.tracks.audio, false) ? p.tracks.audio.persistentTrack : null,
      };
      if (p.local) {
        try { mic = !!call.localAudio(); cam = !!call.localVideo(); } catch { mic = !!(p.tracks && p.tracks.audio && p.tracks.audio.state !== 'off'); cam = !!parts[key].video; }
      }
    });
    Object.keys(parts).forEach(k => { if (!seen.has(k)) delete parts[k]; });
    syncAudio();
    fillSeats(document);
    publishState();
  }

  function videoFor(p) {
    let v = videoEls[p.key];
    if (!v) {
      v = document.createElement('video');
      v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', '');
      v.className = 'vid-el';
      videoEls[p.key] = v;
    }
    v.muted = true; // audio always goes through the hidden <audio> elements
    v.classList.toggle('vid-local', p.local);
    const t = p.video;
    const cur = v.srcObject && v.srcObject.getVideoTracks()[0];
    if (t && cur !== t) { v.srcObject = new MediaStream([t]); }
    if (!t && v.srcObject) v.srcObject = null;
    return v;
  }

  function syncAudio() {
    if (!audioBox) {
      audioBox = document.createElement('div');
      audioBox.id = 'video-audio';
      audioBox.setAttribute('aria-hidden', 'true');
      audioBox.style.display = 'none';
      document.body.appendChild(audioBox);
    }
    const want = {};
    Object.values(parts).forEach(p => { if (p.audio) want[p.sessionId] = p.audio; });
    Object.keys(audioEls).forEach(id => { if (!want[id]) { audioEls[id].srcObject = null; audioEls[id].remove(); delete audioEls[id]; } });
    Object.entries(want).forEach(([id, t]) => {
      let a = audioEls[id];
      if (!a) { a = document.createElement('audio'); a.autoplay = true; audioBox.appendChild(a); audioEls[id] = a; }
      const cur = a.srcObject && a.srcObject.getAudioTracks()[0];
      if (cur !== t) { a.srcObject = new MediaStream([t]); }
      const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
    });
  }
  // Browsers may block audio until the page is clicked: retry on any gesture
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => {
    Object.values(audioEls).forEach(a => { if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); } });
    Object.values(videoEls).forEach(v => { if (v.paused && v.srcObject) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } });
  }, true));

  // ---------- seats ----------
  // The laptop's characters, from presence (or our own choice for our seat)
  function seatInfo(clientId, slot) {
    const pres = (window.Session && Session.get('presence')) || {};
    const pr = pres[clientId] || null;
    // The table may also tell us on the slot itself (data-video-chars="ade,sza", data-video-name)
    const slotChars = slot && slot.getAttribute('data-video-chars');
    let charIds = pr && pr.charIds && pr.charIds.length ? pr.charIds : (slotChars ? slotChars.split(',').filter(Boolean) : []);
    let name = pr && pr.name || (slot && slot.getAttribute('data-video-name')) || '';
    let isDM = !!(pr && pr.isDM) || clientId === 'dm-seat';
    if (window.Session && clientId === Session.clientId) { charIds = Session.myCharIds(); name = Session.me().name; isDM = Session.isDM(); }
    const p = parts[clientId];
    if (!name && p) name = p.name;
    const chars = (charIds || []).map(id => (window.Session ? Session.char(id) : null)).filter(Boolean);
    return { chars, name, isDM };
  }

  function placeholderHTML(clientId, slot) {
    const s = seatInfo(clientId, slot);
    // Camera off (or no video yet): the character's portrait. A shared laptop shows both, side by side.
    if (s.chars.some(c => c.portrait)) {
      return `<div class="vid-ph-pair">${s.chars.map(c => c.portrait
        ? `<div class="vid-ph-img" style="background-image:url('${escH(c.portrait)}')" title="${escH(c.name)}"></div>`
        : `<div class="vid-ph-ini" style="--vid-c:${escH(Session.colorOf(c.id))}"><span>${escH(initials(c.name))}</span></div>`).join('')}</div>`;
    }
    const label = s.isDM ? 'DM' : (s.chars.length ? s.chars.map(c => initials(c.name)).join(' · ') : initials(s.name));
    const col = s.isDM ? Session.DM_COLOR : (s.chars[0] ? Session.colorOf(s.chars[0].id) : 'var(--c-bronze-hi)');
    return `<div class="vid-ph-ini" style="--vid-c:${escH(col)}"><span>${escH(label)}</span></div>`;
  }

  function fillSeats(root) {
    root = root || document;
    if (!root.querySelectorAll) return;
    root.querySelectorAll('.seat-video[data-video-key]').forEach(slot => {
      const key = slot.getAttribute('data-video-key');
      const p = parts[key];
      let ph = slot.querySelector(':scope > .vid-ph');
      if (!ph) { ph = document.createElement('div'); ph.className = 'vid-ph'; slot.appendChild(ph); }
      const phHTML = placeholderHTML(key, slot);
      if (ph._html !== phHTML) { ph.innerHTML = phHTML; ph._html = phHTML; }
      if (p && p.video) {
        const v = videoFor(p);
        if (v.parentNode !== slot) slot.appendChild(v);
        if (v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
        slot.classList.add('has-video');
      } else {
        const v = videoEls[key];
        if (v && v.parentNode === slot && !(p && p.video)) { v.remove(); }
        slot.classList.remove('has-video');
      }
      slot.classList.toggle('vid-muted', !!(p && !p.local && !p.audio));
    });
  }

  // ---------- joining ----------
  async function join(url) {
    if (isDesk() || !window.Session) return;
    // a phone is a companion screen: no video there (js/phone.js joins again if the screen grows)
    if (window.Phone && Phone.active()) { await leave(); return; }
    if (!url) { await leave(); return; }
    if (call && roomUrl === url && (status === 'joined' || status === 'joining')) return;
    await leave();
    if (!window.DailyIframe || !DailyIframe.createCallObject) { status = 'failed'; lastError = 'Daily did not load'; showHint(); publishState(); return; }
    roomUrl = url; status = 'joining'; publishState();
    try {
      call = DailyIframe.createCallObject({ audioSource: true, videoSource: true, subscribeToTracksAutomatically: true });
      ['joined-meeting', 'participant-joined', 'participant-updated', 'participant-left', 'track-started', 'track-stopped']
        .forEach(ev => call.on(ev, () => { if (ev === 'joined-meeting') status = 'joined'; rebuild(); }));
      call.on('left-meeting', () => { status = 'idle'; Object.keys(parts).forEach(k => delete parts[k]); syncAudio(); fillSeats(document); publishState(); });
      call.on('camera-error', e => { console.warn('Video: camera/mic not available', e); rebuild(); });
      call.on('error', e => { console.warn('Video: Daily error', e); status = 'failed'; lastError = (e && e.errorMsg) || 'error'; showHint(); publishState(); });
      const me = Session.me();
      await call.join({ url, userName: JSON.stringify({ clientId: Session.clientId, name: me.name }), startVideoOff: false, startAudioOff: false });
      status = 'joined';
      rebuild();
      addButtons();
    } catch (e) {
      console.warn('Video: could not join the Daily room', e);
      status = 'failed'; lastError = (e && (e.errorMsg || e.message)) || String(e);
      try { call && call.destroy(); } catch {}
      call = null;
      showHint();
      publishState();
    }
  }

  async function leave() {
    const c = call; call = null;
    if (c) { try { await c.leave(); } catch {} try { await c.destroy(); } catch {} }
    status = 'idle'; roomUrl = '';
    Object.keys(parts).forEach(k => delete parts[k]);
    syncAudio(); fillSeats(document); publishState();
  }

  function toggleMic() {
    if (isDesk()) { chan && chan.postMessage({ t: 'toggle', what: 'mic' }); return; }
    if (!call) return;
    try { call.setLocalAudio(!call.localAudio()); } catch (e) { console.warn(e); }
    setTimeout(rebuild, 50);
  }
  function toggleCam() {
    if (isDesk()) { chan && chan.postMessage({ t: 'toggle', what: 'cam' }); return; }
    if (!call) return;
    try { call.setLocalVideo(!call.localVideo()); } catch (e) { console.warn(e); }
    setTimeout(rebuild, 50);
  }

  // ---------- top buttons ----------
  const ICON = {
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    micOff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',
    cam: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l6-3v8l-6-3z"/>',
    camOff: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l6-3v8l-6-3zM3 4l17 17"/>',
  };
  let buttonsOn = false;
  function addButtons() {
    if (!window.Session) return;
    const m = isDesk() ? !!(remote && remote.mic) : mic;
    const c = isDesk() ? !!(remote && remote.cam) : cam;
    buttonsOn = true;
    Session.addTopButton({ id: 'video-mic', label: m ? 'Mic on' : 'Mic off', icon: m ? ICON.mic : ICON.micOff, roles: ['dm', 'player'], screens: ['table', 'desk'], order: 20,
      onClick: () => toggleMic() });
    Session.addTopButton({ id: 'video-cam', label: c ? 'Camera on' : 'Camera off', icon: c ? ICON.cam : ICON.camOff, roles: ['dm', 'player'], screens: ['table', 'desk'], order: 21,
      onClick: () => toggleCam() });
  }
  function removeButtons() {
    if (!buttonsOn || !window.Session) return;
    buttonsOn = false;
    Session._buttons = (Session._buttons || []).filter(b => b.id !== 'video-mic' && b.id !== 'video-cam');
    Session.emit('buttons');
  }
  let lastBtn = '';
  function publishState() {
    if (isDesk()) return;
    const s = { t: 'state', status, mic, cam };
    chan && chan.postMessage(s);
    const sig = status + mic + cam;
    if (sig === lastBtn) return;
    lastBtn = sig;
    if (status === 'joined') addButtons(); else removeButtons();
  }
  if (chan) chan.onmessage = e => {
    const d = e.data || {};
    if (isDesk()) {
      if (d.t === 'state') { remote = d; if (d.status === 'joined') addButtons(); else removeButtons(); }
    } else {
      if (d.t === 'toggle') { d.what === 'mic' ? toggleMic() : toggleCam(); }
      if (d.t === 'hello') { lastBtn = ''; publishState(); }
    }
  };

  // ---------- DM: hint and Settings field ----------
  function showHint() {
    if (!window.Session || !Session.isDM() || isDesk()) return;
    if (sessionStorage.getItem('chronicler_video_hint')) return;
    const panel = document.getElementById('panel-table');
    if (!panel) return;
    sessionStorage.setItem('chronicler_video_hint', '1');
    const failed = status === 'failed';
    const el = document.createElement('div');
    el.className = 'vid-hint';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span>${failed ? 'Video couldn\u2019t join the Daily room. Check the room link in Settings.' : 'Video is off. Paste a Daily room link in Settings to put everyone\u2019s camera in the seats.'}</span>
      <button type="button" class="vid-hint-go">Open Settings</button><button type="button" class="vid-hint-x" aria-label="Dismiss">\u00d7</button>`;
    panel.appendChild(el);
    const close = () => el.remove();
    el.querySelector('.vid-hint-x').onclick = close;
    el.querySelector('.vid-hint-go').onclick = () => { close(); if (typeof showPanel === 'function') showPanel('settings'); setTimeout(() => { const i = document.getElementById('campaign-daily-input'); i && i.focus(); }, 50); };
    el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    setTimeout(close, 20000);
  }

  function injectSettings() {
    if (document.getElementById('campaign-daily-input')) return;
    const nameInput = document.getElementById('campaign-name-input');
    const section = nameInput && nameInput.closest('.dm-only');
    if (!section) return;
    const group = document.createElement('div');
    group.className = 'input-group vid-settings';
    group.innerHTML = `<label class="form-label" for="campaign-daily-input">Video room link (Daily)</label>
      <input class="parchment-input" id="campaign-daily-input" type="url" placeholder="https://yourname.daily.co/strahd" autocomplete="off" spellcheck="false">
      <div class="vid-settings-help">Make a free room at daily.co, paste its link here. Everyone joins it with their camera when they open the table.</div>
      <div class="vid-settings-msg" id="campaign-daily-msg" aria-live="polite"></div>`;
    const saveBtn = section.querySelector('button[onclick*="saveCampaignSettings"]');
    const roll = document.getElementById('campaign-roll20-toggle');
    const before = saveBtn || (roll && roll.closest('label')) || null;
    section.insertBefore(group, before);
    const input = group.querySelector('input');
    input.value = roomFromInfo();
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); window.saveCampaignSettings && window.saveCampaignSettings(); } });
  }

  function validRoom(u) {
    if (!u) return true;
    try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)daily\.co$/i.test(x.hostname) && x.pathname.length > 1; } catch { return false; }
  }

  // Wrap the campaign settings save so the link is saved with the rest
  function wrapCampaignFns() {
    if (typeof window.saveCampaignSettings === 'function' && !window.saveCampaignSettings._video) {
      const orig = window.saveCampaignSettings;
      const wrapped = function () {
        const input = document.getElementById('campaign-daily-input');
        const msg = document.getElementById('campaign-daily-msg');
        if (input && state.currentUser && state.currentUser.isDM) {
          const v = input.value.trim();
          if (!validRoom(v)) { if (msg) msg.textContent = 'That doesn\u2019t look like a Daily room link (https://\u2026.daily.co/room-name).'; input.focus(); return; }
          if (msg) msg.textContent = '';
          campaignInfo = { ...campaignInfo, dailyRoom: v };
        }
        return orig.apply(this, arguments);
      };
      wrapped._video = true;
      window.saveCampaignSettings = wrapped;
    }
    if (typeof window.applyCampaignInfo === 'function' && !window.applyCampaignInfo._video) {
      const orig = window.applyCampaignInfo;
      const wrapped = function () {
        const r = orig.apply(this, arguments);
        const input = document.getElementById('campaign-daily-input');
        if (input && document.activeElement !== input) input.value = roomFromInfo();
        roomChanged();
        return r;
      };
      wrapped._video = true;
      window.applyCampaignInfo = wrapped;
    }
  }

  let launched = false;
  function roomChanged() {
    if (!launched) return;
    const url = roomFromInfo();
    if (url === roomUrl && (status === 'joined' || status === 'joining')) return;
    if (!url && !call) { status = 'idle'; roomUrl = ''; publishState(); return; }
    join(url);
  }

  // ---------- start ----------
  function start() {
    if (!window.Session) return;
    wrapCampaignFns();
    injectSettings();
  }
  if (window.Session) {
    // Registered right away: the desk window launches during DOMContentLoaded
    Session.on('launch', () => {
      launched = true;
      wrapCampaignFns();
      injectSettings();
      if (isDesk()) { chan && chan.postMessage({ t: 'hello' }); return; }
      const url = roomFromInfo();
      if (url) join(url);
      // campaignInfo arrives a moment after login; if there is still no link, tell the DM once
      setTimeout(() => { if (!roomFromInfo() && !call) showHint(); }, 5000);
    });
    // Placeholders follow who sits where and the characters' portraits
    ['presence', 'chars', 'me'].forEach(k => Session.on(k, () => fillSeats(document)));
    window.addEventListener('beforeunload', () => { if (call) { try { call.leave(); call.destroy(); } catch {} } });
  }

  window.Video = {
    fillSeats,
    join: () => join(roomFromInfo()),
    leave,
    toggleMic, toggleCam,
    // test hook (offline mode): pretend a participant with this track sits at clientId
    _fakeParticipant(clientId, videoTrack, local) {
      if (videoTrack) parts[clientId] = { key: clientId, sessionId: 'fake-' + clientId, clientId, name: '', local: !!local, video: videoTrack, audio: null };
      else delete parts[clientId];
      fillSeats(document);
    },
    state: () => ({ status, roomUrl, mic: isDesk() ? remote && remote.mic : mic, cam: isDesk() ? remote && remote.cam : cam, error: lastError, participants: Object.values(parts).map(p => ({ clientId: p.clientId, name: p.name, local: p.local, video: !!p.video, audio: !!p.audio })) }),
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
