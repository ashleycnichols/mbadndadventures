// ============================================================
// PHONE COMPANION
// On a narrow screen (a phone, under 700px) a player gets the Table as a
// simple stacked view: their character card (HP, AC, conditions), the
// shared-laptop tabs, the turn order, the hand of action cards with what to
// roll, the bag, and the dice roller. No video, no map, no seats.
// Laptops keep the full Table; the DM always gets the full screens.
// The Table (js/table.js) still does the work: turn order, initiative entry,
// the hand, the bag button and the "who's at this laptop" picker. This file
// adds html.phone (css/phone.css hides the seats and the map), the
// character card above the hand, and the dice below it.
// ============================================================
(function () {
  const mq = window.matchMedia('(max-width: 700px)');
  const S = () => window.Session;
  let on = false, videoLeft = false, obs = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tryv = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
  const has = n => typeof window[n] === 'function';
  const fm = n => (n >= 0 ? '+' : '') + n;
  const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

  function shouldBe() {
    return mq.matches && !!S() && !S().isDeskWindow && typeof state !== 'undefined' && !!state.currentUser && !S().isDM();
  }

  function apply() {
    const want = shouldBe();
    if (want !== on) {
      on = want;
      document.documentElement.classList.toggle('phone', on);
      // no video on a phone; join again if the screen grows back to laptop size
      if (window.Video) {
        if (on) { videoLeft = true; tryv(() => Video.leave()); }
        else if (videoLeft) { videoLeft = false; tryv(() => Video.join()); }
      }
      if (window.Table && typeof Table.render === 'function') tryv(() => Table.render());
    }
    if (on) renderExtras();
  }

  // whose card: the HUD's selected tab on a shared laptop, else my first character
  function whoId() {
    const ids = tryv(() => S().myCharIds(), []) || [];
    const tab = document.querySelector('#tbl-hud [role="tab"][aria-selected="true"]');
    if (tab && ids.includes(tab.dataset.tab)) return tab.dataset.tab;
    return ids[0] || null;
  }
  const charById = id => (state.characters || []).find(c => c.id === id) || null;

  function cardMainHTML(c) {
    const find = (list, k) => { k = String(k || '').toLowerCase(); return (list || []).find(x => x.id === k || String(x.name).toLowerCase() === k); };
    const race = (find(typeof RACES !== 'undefined' ? RACES : [], c.race) || {}).name || c.race || '';
    const cls = (find(typeof CLASSES !== 'undefined' ? CLASSES : [], c.class) || {}).name || c.class || '';
    const hp = +c.currentHp || 0, max = +c.maxHp || 0, temp = +c.tempHp || 0;
    const pct = Math.max(0, Math.min(100, Math.round(hp / (max || 1) * 100)));
    const down = hp <= 0;
    const ac = tryv(() => (has('calcAC') ? calcAC(c) : c.ac), c.ac || 10);
    const speed = tryv(() => (has('raceSpeedText') ? raceSpeedText(c) : '30 ft'), '30 ft');
    const ini = tryv(() => (has('initiativeBonus') ? initiativeBonus(c) : 0), 0);
    const pp = tryv(() => (has('passivePerception') ? passivePerception(c) : 10), 10);
    const dc = tryv(() => { const k = has('casterClass') ? casterClass(c) : null; return k && (k.spellcaster || k.statHp) && has('spellSaveDC') ? spellSaveDC(c) : 0; }, 0);
    const conds = Array.isArray(c.conditions) ? c.conditions : [];
    const ds = c.deathSaves || {};
    const color = tryv(() => S().colorOf(c.id), 'var(--c-bronze-hi)');
    return `<div class="ph-who">
        <span class="ph-port" style="--c:${esc(color)}">${c.portrait ? `<img src="${esc(c.portrait)}" alt="">` : `<span>${esc(initials(c.name))}</span>`}</span>
        <div class="ph-name"><b>${esc(c.name || 'Unnamed')}</b><small>${esc([race, (cls + ' ' + (c.level || 1)).trim()].filter(Boolean).join(' · '))}</small></div>
      </div>
      <div class="ph-hp ${down ? 'down' : pct <= 50 ? 'low' : ''}">
        <div class="ph-hp-t"><b>${down ? 'Down' : hp} <small>/ ${max} HP</small></b>${temp > 0 ? `<span class="ph-temp">+${temp} temp</span>` : ''}</div>
        <div class="ph-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
        ${down ? `<p class="ph-ds">Death saves: ${+ds.success || 0} success · ${+ds.fail || 0} fail</p>` : ''}
      </div>
      <div class="ph-stats">
        <span><small>AC</small><b>${esc(ac)}</b></span>
        <span><small>Speed</small><b>${esc(String(speed).replace(/\s*ft\.?/, ''))}<i> ft</i></b></span>
        <span><small>Init</small><b>${fm(+ini || 0)}</b></span>
        <span><small>Perception</small><b>${esc(pp)}</b></span>
        ${dc ? `<span><small>Spell DC</small><b>${esc(dc)}</b></span>` : ''}
      </div>
      ${conds.length ? `<div class="ph-conds" aria-label="Conditions">${conds.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}`;
  }

  let lastSig = '';
  function renderExtras() {
    const tbl = document.getElementById('tbl'), hud = document.getElementById('tbl-hud');
    if (!tbl || !hud) return;
    let card = document.getElementById('ph-card');
    if (!card) {
      card = document.createElement('section');
      card.id = 'ph-card'; card.className = 'ph-card'; card.setAttribute('aria-label', 'Your character');
      card.innerHTML = `<div id="ph-card-main"></div>
        <form class="ph-hpform" id="ph-hpform" aria-label="Change hit points">
          <input type="number" inputmode="numeric" min="1" max="999" id="ph-hp-amt" placeholder="Amount" aria-label="Amount of damage or healing">
          <button type="submit" class="ph-btn" data-hp="-1">Damage</button>
          <button type="submit" class="ph-btn" data-hp="1">Heal</button>
        </form>`;
      tbl.insertBefore(card, hud);
      card.querySelector('form').addEventListener('submit', onHp);
      lastSig = '';
    }
    let dice = document.getElementById('ph-dice');
    if (!dice) {
      dice = document.createElement('section');
      dice.id = 'ph-dice'; dice.className = 'ph-dice'; dice.setAttribute('aria-label', 'Dice');
      dice.innerHTML = '<div id="ph-dice-mount"></div>';
      hud.insertAdjacentElement('afterend', dice);
    }
    const mount = document.getElementById('ph-dice-mount');
    if (mount && !mount._phMounted && window.Dice && typeof Dice.mount === 'function') { mount._phMounted = true; tryv(() => Dice.mount(mount)); }
    if (!obs) { obs = new MutationObserver(() => on && drawCard()); }
    obs.disconnect(); obs.observe(hud, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    drawCard();
  }

  function drawCard() {
    const main = document.getElementById('ph-card-main'), card = document.getElementById('ph-card');
    if (!main) return;
    const c = charById(whoId());
    card.hidden = !c;
    if (!c) return;
    const html = cardMainHTML(c);
    if (html !== lastSig) { lastSig = html; main.innerHTML = html; }
  }

  // Damage comes off temporary HP first and healing stops at max, as on the sheet (applyHpChange)
  function onHp(e) {
    e.preventDefault();
    const sign = +((e.submitter && e.submitter.dataset.hp) || -1);
    const input = document.getElementById('ph-hp-amt');
    const amt = Math.floor(+input.value);
    const c = charById(whoId());
    if (!c || !amt || amt < 0) { input.focus(); return; }
    if (has('applyHpChange')) applyHpChange(c, sign, amt);
    else c.currentHp = Math.max(0, Math.min(+c.maxHp || 0, (+c.currentHp || 0) + sign * amt));
    input.value = '';
    if (has('save')) tryv(() => save());
    if (has('refreshSheets')) tryv(() => refreshSheets());
    lastSig = ''; drawCard();
  }

  window.Phone = { active: () => on || shouldBe(), refresh: apply };

  if (mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply);
  if (window.Session) {
    ['launch', 'chars', 'combat', 'used', 'panel', 'me', 'live'].forEach(ev => Session.on(ev, () => setTimeout(apply, 0)));
  }
  // some browsers skip the events above (rotating, split screen): check now and then too
  setInterval(() => { if (shouldBe() !== on) apply(); }, 2000);
  window.addEventListener('resize', () => { clearTimeout(window._phT); window._phT = setTimeout(apply, 150); });
})();
