// ============================================================
// MAP / CANVAS
// ============================================================
let canvas, ctx, mapImage = null;
let pendingTokenImg = null;


// ============================================================
// COMBAT SIDEBAR (player map panel)
// ============================================================
// The sidebar reuses the sheet's actions; refreshSheets() redraws the sidebar
function mapToggleSlot(id, spellLevel, slotIndex) { toggleSlot(id, spellLevel, slotIndex); }
function mapUseHitDie(id) { useHitDie(id); }
function mapShortRest(id) { doShortRest(id); }
function mapLongRest(id) { doLongRest(id); }
function mapToggleDeathSave(id, type, index) { toggleDeathSave(id, type, index); }

// Compact character view: the map sidebar and the Quick View (for Roll20 campaigns)
function compactSheetHTML(c, prefix) {
  normalizeChar(c);

  const cls = casterClass(c);
  const race = RACES.find(r => r.id === c.race);
  const profBonus = Math.ceil(c.level / 4) + 1;
  const getMod = s => Math.floor(((c.stats[s]||10) - 10) / 2);
  const hpPct = Math.max(0, Math.round(c.currentHp / c.maxHp * 100));
  const hpColor = hpPct > 60 ? 'var(--green-health)' : hpPct > 25 ? 'var(--amber)' : 'var(--blood)';
  const initMod = initiativeBonus(c);
  const spellMod = cls?.statHp ? getMod(cls.statHp) : 0;
  const spellDC = 8 + profBonus + spellMod;
  const spellAtk = profBonus + spellMod;

  // Spell slots
  const lvlIdx = Math.min(c.level - 1, 19);
  const slotCounts = cls?.spellSlots?.[lvlIdx] || [];
  const hasSlots = slotCounts.some(Boolean);

  // Weapons
  const weaponObjs = (c.weapons||[]).map(id => WEAPONS.find(w => w.id === id)).filter(Boolean);

  // Spells
  const spellObjs = allSpellIds(c).map(id => SPELLS.find(s => s.id === id)).filter(Boolean);
  const cantrips = spellObjs.filter(s => s.level === 0);
  const leveled = spellObjs.filter(s => s.level > 0);

  // Dead / dying
  const isDying = c.currentHp <= 0;

  // Section styles
  const sec = 'padding:0.75rem;border-bottom:1px solid var(--border)';
  const label = 'font-family:var(--font-ui);font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:0.3rem';
  const pipBtn = (filled, onclick) => `<button onclick="${onclick}" style="width:14px;height:14px;border-radius:50%;border:1.5px solid ${filled ? (hpColor) : 'var(--border)'};background:${filled ? hpColor : 'transparent'};cursor:pointer;padding:0;flex-shrink:0;transition:all 0.15s"></button>`;

  let html = '';

  // ── Character name + quick meta ──
  html += `<div style="${sec};background:var(--parchment-dark)">
    <div style="font-family:var(--font-heading);font-size:0.9rem;color:var(--text-main);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
    <div style="font-size:0.7rem;color:var(--text-muted);margin-top:0.1rem">${race?.name||''} ${cls?.name||''} · Lvl ${c.level}${c.inspiration ? ' ⭐' : ''}</div>
  </div>`;

  // ── HP block ──
  html += `<div style="${sec}">
    <div style="${label}">Hit Points</div>
    <div style="display:flex;align-items:baseline;gap:0.4rem;margin-bottom:0.3rem">
      <span style="font-family:var(--font-ui);font-weight:600;font-variant-numeric:lining-nums;font-size:2rem;color:${hpColor};line-height:1">${c.currentHp}</span>
      <span style="color:var(--text-muted);font-size:0.85rem">/ ${c.maxHp}</span>
      ${c.tempHp > 0 ? `<span style="font-size:0.75rem;color:var(--blue)">+${c.tempHp}</span>` : ''}
    </div>
    <div style="height:5px;background:var(--parchment-dark);border-radius:3px;margin-bottom:0.5rem;overflow:hidden">
      <div style="height:100%;width:${hpPct}%;background:${hpColor};transition:width 0.3s"></div>
    </div>
    <div style="display:flex;align-items:center;gap:0.3rem;margin-bottom:0.4rem">
      <input id="${prefix}-hp-adjust" type="number" min="1" placeholder="amt" style="width:52px;border:1px solid var(--border);background:var(--parchment);border-radius:2px;padding:0.3rem 0.4rem;font-family:var(--font-ui);font-size:0.8rem;color:var(--text-main);text-align:center">
      <button onclick="sheetAdjustHP('${c.id}',1,'${prefix}-hp-adjust')" style="flex:1;padding:0.3rem;background:rgba(45,106,45,0.15);border:1px solid var(--green-health);border-radius:2px;cursor:pointer;font-family:var(--font-ui);font-size:0.7rem;color:var(--green-health)">+ Heal</button>
      <button onclick="sheetAdjustHP('${c.id}',-1,'${prefix}-hp-adjust')" style="flex:1;padding:0.3rem;background:rgba(139,26,26,0.1);border:1px solid var(--blood);border-radius:2px;cursor:pointer;font-family:var(--font-ui);font-size:0.7rem;color:var(--blood)">− Dmg</button>
    </div>
    ${isDying ? `<div style="margin-bottom:0.4rem">
      <div style="${label};color:var(--blood)">Death Saves</div>
      <div style="display:flex;gap:0.5rem;align-items:center">
        <span style="font-size:0.72rem;color:var(--green-health);font-family:var(--font-ui)">✓</span>
        <div style="display:flex;gap:0.25rem">${[0,1,2].map(i => pipBtn(i < c.deathSaves.success, `mapToggleDeathSave('${c.id}','success',${i})`)).join('')}</div>
        <span style="font-size:0.72rem;color:var(--blood);font-family:var(--font-ui)">✗</span>
        <div style="display:flex;gap:0.25rem">${[0,1,2].map(i => pipBtn(i < c.deathSaves.fail, `mapToggleDeathSave('${c.id}','fail',${i})`)).join('')}</div>
      </div>
    </div>` : ''}
    <div style="display:flex;gap:0.3rem">
      <button onclick="mapShortRest('${c.id}')" style="flex:1;padding:0.25rem 0.3rem;background:none;border:1px solid var(--border);border-radius:2px;cursor:pointer;font-family:var(--font-ui);font-size:0.72rem;color:var(--text-muted);white-space:nowrap">☕ Short</button>
      <button onclick="mapLongRest('${c.id}')" style="flex:1;padding:0.25rem 0.3rem;background:none;border:1px solid var(--border);border-radius:2px;cursor:pointer;font-family:var(--font-ui);font-size:0.72rem;color:var(--text-muted);white-space:nowrap">🌙 Long</button>
      <button onclick="mapUseHitDie('${c.id}')" style="flex:1;padding:0.25rem 0.3rem;background:none;border:1px solid var(--border);border-radius:2px;cursor:pointer;font-family:var(--font-ui);font-size:0.72rem;color:var(--text-muted);white-space:nowrap" title="Use Hit Die">🎲 d${cls?.hd||8}</button>
    </div>
  </div>`;

  html += `<div style="${sec};padding-top:0">${concentrationControl(c)}</div>`;

  // ── Quick stats ──
  const qStats = [
    ['AC', calcAC(c)],
    ['Prof', '+'+profBonus],
    ['Init', (initMod>=0?'+':'')+initMod],
    ['Perc', passivePerception(c)],
  ];
  if (cls?.spellcaster) {
    qStats.push(['DC', spellDC]);
    qStats.push(['Atk', (spellAtk>=0?'+':'')+spellAtk]);
  }
  html += `<div style="${sec};display:grid;grid-template-columns:repeat(${qStats.length},1fr);gap:0.2rem;text-align:center">
    ${qStats.map(([l,v]) => `<div style="background:var(--parchment-dark);border:1px solid var(--border);border-radius:2px;padding:0.3rem 0.1rem">
      <div style="font-family:var(--font-ui);font-weight:600;font-variant-numeric:lining-nums;font-size:0.85rem;color:var(--gold-text)">${v}</div>
      <div style="font-size:0.72rem;font-family:var(--font-ui);color:var(--text-muted);text-transform:uppercase">${l}</div>
    </div>`).join('')}
  </div>`;

  // ── Ability scores compact ──
  const statKeys = ['str','dex','con','int','wis','cha'];
  html += `<div style="${sec}">
    <div style="${label}">Abilities</div>
    <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:0.15rem;text-align:center">
      ${statKeys.map(s => {
        const mod = getMod(s);
        return `<div style="background:var(--parchment-dark);border:1px solid var(--border);border-radius:2px;padding:0.2rem 0">
          <div style="font-size:0.7rem;font-family:var(--font-ui);color:var(--gold-text)">${mod>=0?'+':''}${mod}</div>
          <div style="font-size:0.72rem;font-family:var(--font-ui);color:var(--text-muted)">${s.toUpperCase()}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;

  // ── Weapons ──
  if (weaponObjs.length) {
    html += `<div style="${sec}">
      <div style="${label}">Attacks</div>
      ${weaponObjs.map(w => {
        const wa = weaponAttack(c, w);
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:0.25rem 0;border-bottom:1px solid rgba(0,0,0,0.05);font-size:0.72rem">
          <span style="color:var(--text-main);font-family:var(--font-ui);font-size:0.72rem">${w.name}${wa.proficient ? '' : ' ⚠'}</span>
          <span style="color:var(--gold-text);font-family:var(--font-ui)">${fmtMod(wa.atk)} · ${wa.dmg}</span>
        </div>`;
      }).join('')}
    </div>`;
  }

  // ── Class resources (Ki, Rage...) ──
  const resHTML = resourcesHTML(c, true);
  if (resHTML) html += `<div style="${sec}"><div style="${label}">Resources</div>${resHTML}</div>`;

  // ── Spell slots ──
  if (hasSlots) {
    html += `<div style="${sec}">
      <div style="${label}">Spell Slots</div>
      ${slotCounts.map((total, i) => {
        if (!total) return '';
        const level = i + 1;
        const used = c.usedSlots[level] || 0;
        const remaining = total - used;
        return `<div style="display:flex;align-items:center;gap:0.35rem;margin-bottom:0.3rem">
          <span style="font-size:0.72rem;font-family:var(--font-ui);color:var(--text-muted);width:16px">L${level}</span>
          <div style="display:flex;gap:0.2rem;flex-wrap:wrap">
            ${Array.from({length:total}, (_,si) => `<button onclick="mapToggleSlot('${c.id}',${level},${si})"
              style="width:14px;height:14px;border-radius:50%;border:1.5px solid ${si < remaining ? 'var(--gold)' : 'var(--border)'};background:${si < remaining ? 'var(--gold)' : 'transparent'};cursor:pointer;padding:0;transition:all 0.15s"></button>`).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  // ── Cantrips ──
  if (cantrips.length) {
    html += `<div style="${sec}">
      <div style="${label}">Cantrips</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.25rem">
        ${cantrips.map(sp => `<span onclick="showSheetSpellDetail('${sp.id}','${c.id}')" style="font-size:0.72rem;font-family:var(--font-ui);background:var(--parchment-dark);border:1px solid var(--border);border-radius:2px;padding:0.15rem 0.35rem;cursor:pointer;color:var(--text-muted)" title="${esc(sp.name)}">${esc(sp.name)}</span>`).join('')}
      </div>
    </div>`;
  }

  // ── Leveled spells (compact, grouped by level) ──
  if (leveled.length) {
    const byLevel = {};
    leveled.forEach(sp => { (byLevel[sp.level] = byLevel[sp.level]||[]).push(sp); });
    html += `<div style="${sec}">
      <div style="${label}">Spells</div>
      ${Object.entries(byLevel).map(([lvl, spells]) =>
        `<div style="margin-bottom:0.3rem">
          <div style="font-size:0.72rem;font-family:var(--font-ui);color:var(--text-muted);text-transform:uppercase;margin-bottom:0.15rem">Level ${lvl}</div>
          <div style="display:flex;flex-wrap:wrap;gap:0.2rem">
            ${spells.map(sp => `<span onclick="showSheetSpellDetail('${sp.id}','${c.id}')" style="font-size:0.72rem;font-family:var(--font-ui);background:var(--parchment-dark);border:1px solid var(--border);border-radius:2px;padding:0.12rem 0.3rem;cursor:pointer;color:var(--text-muted)">${esc(sp.name)}</span>`).join('')}
          </div>
        </div>`
      ).join('')}
    </div>`;
  }

  // ── Conditions ──
  if (c.conditions.length) {
    html += `<div style="${sec}">
      <div style="${label}">Conditions</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.2rem">
        ${c.conditions.map(cond => `<span onclick="removeCondition('${c.id}','${cond}')" style="font-size:0.72rem;background:rgba(139,26,26,0.12);border:1px solid var(--blood);color:var(--blood);padding:0.1rem 0.3rem;border-radius:2px;cursor:pointer" title="Click to remove">${cond} ✕</span>`).join('')}
      </div>
    </div>`;
  }

  return html;
}

// Convert fractional token position to canvas pixels

function renderCombatSidebar() {
  const container = document.getElementById('combat-sidebar-content');
  if (!container) return;
  const c = myActiveChar();
  if (!c) {
    container.innerHTML = `<div style="padding:1rem;font-size:0.8rem;color:var(--text-muted);font-style:italic;font-family:var(--font-ui)">
      No character linked to <strong>${esc(state.currentUser?.name)}</strong>.<br>
      <button onclick="showPanel('characters',this)" class="btn-secondary btn-sm" style="margin-top:0.75rem">Create Character</button>
    </div>`;
    return;
  }
  container.innerHTML = compactSheetHTML(c, 'map') + `<div style="padding:0.75rem;display:flex;align-items:center;gap:0.4rem">
    <input type="checkbox" id="grid-toggle-player" onchange="toggleGrid(this)" ${effectiveShowGrid() ? 'checked' : ''} style="cursor:pointer">
    <label for="grid-toggle-player" style="font-family:var(--font-ui);font-size:0.7rem;color:var(--text-muted);cursor:pointer">Show Grid</label>
  </div>`;
}

// ============================================================
// MAP GEOMETRY, ZOOM AND PAN
// ============================================================
// Token positions are stored as fractions (0 to 1) of the map image, so they
// land on the same spot on every screen. The image is fitted inside the canvas
// without stretching, then zoomed and panned per device (mapView is never synced).
// The grid is measured in map-image pixels and set per map.
let mapView = { zoom: 1, panX: 0, panY: 0 };
const MIN_ZOOM = 0.5, MAX_ZOOM = 5;
// Canvas size in CSS pixels. The backing store is DPR times bigger so text stays sharp.
let VW = 1, VH = 1, DPR = 1;

function viewedMap() { return state.maps.find(m => m.id === state.viewMapId) || null; }
function mapGridSize() { return viewedMap()?.gridSize || state.gridSize || 50; }

function mapRect() {
  if (!canvas) return { x: 0, y: 0, w: 1, h: 1, scale: 1 };
  let bw, bh, baseScale;
  if (mapImage && mapImage.naturalWidth) {
    baseScale = Math.min(VW / mapImage.naturalWidth, VH / mapImage.naturalHeight);
    bw = mapImage.naturalWidth * baseScale; bh = mapImage.naturalHeight * baseScale;
  } else {
    baseScale = 1; bw = VW; bh = VH;
  }
  const w = bw * mapView.zoom, h = bh * mapView.zoom;
  return { x: (VW - w) / 2 + mapView.panX, y: (VH - h) / 2 + mapView.panY, w, h, scale: baseScale * mapView.zoom };
}
function gridPx() { return mapGridSize() * mapRect().scale; }
// Where the grid starts, in map px (0..size): lets the grid match squares printed off the image's corner
function mapGridOff() {
  const m = viewedMap(), gs = mapGridSize();
  const md = v => ((+v || 0) % gs + gs) % gs;
  return { x: md(m && m.gridOffX), y: md(m && m.gridOffY) };
}
// The grid's origin in canvas px
function gridOrigin() { const r = mapRect(), o = mapGridOff(); return { x: r.x + o.x * r.scale, y: r.y + o.y * r.scale }; }
function tokX(t) { const r = mapRect(); return r.x + t.x * r.w; }
function tokY(t) { const r = mapRect(); return r.y + t.y * r.h; }
function canvasToTok(px, dim) { return dim > 0 ? px / dim : 0; }
// Old saves kept pixel positions; convert any to fractions
function migrateTokenCoords(tokens) {
  if (!canvas || !tokens) return tokens;
  return tokens.map(t => (t.x > 1 || t.y > 1)
    ? { ...t, x: canvasToTok(t.x, VW), y: canvasToTok(t.y, VH) } : t);
}
// Canvas pixels <-> map fractions
function pxToFrac(x, y) { const r = mapRect(); return { x: (x - r.x) / r.w, y: (y - r.y) / r.h }; }
function fracToPx(f) { const r = mapRect(); return { x: r.x + f.x * r.w, y: r.y + f.y * r.h }; }

// Zoom around a point on the canvas (defaults to the centre)
function zoomMap(factor, cx, cy) {
  if (!canvas) return;
  cx = cx ?? VW / 2; cy = cy ?? VH / 2;
  const before = mapRect();
  const fx = (cx - before.x) / before.w, fy = (cy - before.y) / before.h;
  mapView.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, mapView.zoom * factor));
  const after = mapRect();
  // Keep the point under the cursor where it was
  mapView.panX += (cx - fx * after.w) - after.x;
  mapView.panY += (cy - fy * after.h) - after.y;
  redrawMap();
  updateZoomLabel();
}
// DM: grid size belongs to the open map
function setMapGridSize(v) {
  const m = viewedMap();
  const n = Math.round(Math.max(5, Math.min(300, +v || 50)) * 100) / 100;
  if (m && n !== mapGridSize()) { m.gridSize = n; save(); }
  redrawMap();
}

function resetMapView() { mapView = { zoom: 1, panX: 0, panY: 0 }; redrawMap(); updateZoomLabel(); }
function updateZoomLabel() {
  const el = document.getElementById('map-zoom-label');
  if (el) el.textContent = Math.round(mapView.zoom * 100) + '%';
}
// Size the map area to fill the window exactly, so the page itself never scrolls
function fitMapLayout() {
  const panel = document.getElementById('panel-map');
  const box = panel?.querySelector('.map-container');
  if (!box) return;
  if (!panel.classList.contains('active') || window.innerWidth <= 700) { box.style.height = ''; return; }
  const top = box.getBoundingClientRect().top + window.scrollY;
  const main = document.querySelector('.main-content');
  const below = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
  box.style.height = Math.max(360, Math.floor(window.innerHeight - top - below - 2)) + 'px';
}
window.addEventListener('resize', fitMapLayout);

// Side panel sections fold up when you click their heading; remembered per device
function setupSidebarFolding() {
  const saved = JSON.parse(localStorage.getItem('chronicler_folded') || '{}');
  document.querySelectorAll('.map-sidebar .sidebar-section[id]').forEach(sec => {
    if (saved[sec.id]) sec.classList.add('collapsed');
    const title = sec.querySelector(':scope > .sidebar-title');
    if (!title || title._fold) return;
    title._fold = true;
    title.title = 'Click to fold or unfold';
    title.addEventListener('click', () => {
      sec.classList.toggle('collapsed');
      const now = JSON.parse(localStorage.getItem('chronicler_folded') || '{}');
      now[sec.id] = sec.classList.contains('collapsed');
      localStorage.setItem('chronicler_folded', JSON.stringify(now));
    });
  });
}

function toggleWideMap() {
  const box = document.querySelector('.map-container');
  if (!box) return;
  box.classList.toggle('map-wide');
  localStorage.setItem('chronicler_map_wide', box.classList.contains('map-wide') ? '1' : '');
  fitMapLayout();
}

// ============================================================
// MAP IMAGES: stored at campaigns/<id>/mapImages/<mapId>, fetched when needed
// ============================================================
const _mapImgCache = {}; // mapId -> { v, src }
let _mapImgWanted = null;

function mapImageKey(m) { return m ? m.id + ':' + (m.img ? 'inline' : (m.imgV || '')) : ''; }

function ensureMapImage() {
  const m = viewedMap();
  const key = mapImageKey(m);
  if (!m || (!m.img && !m.imgV)) { _mapImgWanted = key; if (mapImage) { mapImage = null; redrawMap(); } return; }
  if (_mapImgWanted === key && mapImage) return;
  _mapImgWanted = key;
  const show = src => {
    const img = new Image();
    img.onload = () => { if (_mapImgWanted === key) { mapImage = img; redrawMap(); } };
    img.src = src;
  };
  if (m.img) return show(m.img); // older maps kept the image inline
  const cached = _mapImgCache[m.id];
  if (cached && cached.v === m.imgV) return show(cached.src);
  mapImage = null; redrawMap();
  if (!window.fbGet || !state.syncEnabled) return;
  window.fbGet('campaigns/' + state.campaignId + '/mapImages/' + m.id).then(src => {
    if (!src) return;
    _mapImgCache[m.id] = { v: m.imgV, src };
    if (_mapImgWanted === key) show(src);
  });
}

// DM: move images that older versions stored inside the world into their own path
let _migratingImages = false;
function migrateInlineMapImages() {
  if (_migratingImages || !state.currentUser?.isDM || !state.syncEnabled || !window.fbSet) return;
  const inline = state.maps.filter(m => m.img);
  if (!inline.length) return;
  _migratingImages = true;
  Promise.all(inline.map(m => {
    const v = Date.now();
    return window.fbSet('campaigns/' + state.campaignId + '/mapImages/' + m.id, m.img).then(() => {
      _mapImgCache[m.id] = { v, src: m.img };
      delete m.img; m.imgV = v;
    });
  })).then(() => { _migratingImages = false; saveNow(); });
}

let _mapInited = false;
function initMap() {
  if (_mapInited) return; // set up once; a second call would double every handler
  _mapInited = true;
  canvas = document.getElementById('map-canvas');
  ctx = canvas.getContext('2d');

  mvBuildStage();
  new ResizeObserver(mvResize).observe(mv.stage);
  mvResize();
  if (localStorage.getItem('chronicler_map_wide')) document.querySelector('.map-container')?.classList.add('map-wide');

  ensureMapImage();
  renderTokenList();
  renderTokenLibrary();
  renderQuickTokens();
  setupSidebarFolding();
  if (!state.currentUser?.isDM) renderCombatSidebar();

  canvas.addEventListener('pointerdown', onMapMouseDown);
  canvas.addEventListener('pointermove', onMapMouseMove);
  canvas.addEventListener('pointerup', onMapMouseUp);
  canvas.addEventListener('pointercancel', onMapMouseUp);
  canvas.addEventListener('pointerleave', () => { if (!mv.drag) { mv.hover = null; mv.hoverTok = null; mvDraw(); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    zoomMap(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  canvas.style.touchAction = 'none';
  document.addEventListener('keydown', mvKey);
  mvHookSession();
  updateZoomLabel();
}

function loadMapImage(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  evt.target.value = '';
  loadMapFile(file);
}
// From the upload button or a file dropped on the map
function loadMapFile(file) {
  if (!file || !/^image\//.test(file.type)) { showLimitWarning('That file is not an image.'); return; }
  const reader = new FileReader();
  reader.onload = e => {
    // Up to 2000px: sharp when zoomed in. Stored separately, so it's sent only once.
    compressImage(e.target.result, 2000, 0.82, compressed => {
      let m = viewedMap();
      if (!m) {
        m = { id: 'map_' + Date.now(), name: 'Map 1', tokens: [] };
        state.maps.push(m);
        state.viewMapId = m.id;
        if (!state.activeMapId) state.activeMapId = m.id;
      }
      const v = Date.now();
      delete m.img;
      m.imgV = v;
      _mapImgCache[m.id] = { v, src: compressed };
      const send = window.fbSet && state.syncEnabled
        ? window.fbSet('campaigns/' + state.campaignId + '/mapImages/' + m.id, compressed)
        : Promise.resolve();
      // The image goes first, then the map record that points to it
      send.then(() => saveNow());
      resetMapView();
      ensureMapImage();
      renderMapTabs();
    });
  };
  reader.readAsDataURL(file);
}

// ============================================================
// MAP LIBRARY (DM): open any map privately, show one to players
// ============================================================
// Maps in book order: by m.order when set, else the order they were added; grouped by m.group
function mapsInBookOrder() {
  return state.maps.map((m, i) => ({ m, i }))
    .sort((a, b) => ((a.m.order ?? 1e6 + a.i) - (b.m.order ?? 1e6 + b.i)) || a.i - b.i)
    .map(x => x.m);
}
// <option>s for a map dropdown, in <optgroup>s by chapter. Names lose a repeated place prefix
// ("Castle Ravenloft - Map 03" under "Ch 4 · Castle Ravenloft" shows as "Map 03").
function mapOptionsHTML(selectedId) {
  const list = mapsInBookOrder();
  const anyGroup = list.some(m => m.group);
  const groups = [];
  list.forEach(m => {
    const g = m.group || (anyGroup ? 'Other maps' : '');
    let last = groups[groups.length - 1];
    if (!last || last.g !== g) groups.push(last = { g, maps: [] });
    last.maps.push(m);
  });
  const opt = (m, g) => {
    const base = String(g || '').replace(/^(ch(apter)?\s*\d+|appendix\s*\w+)\s*[·:.-]\s*/i, '').trim();
    let label = m.name || 'Untitled map';
    if (base && label.toLowerCase().startsWith(base.toLowerCase() + ' - ')) label = label.slice(base.length + 3);
    const live = m.id === state.activeMapId;
    return `<option value="${esc(m.id)}" ${m.id === selectedId ? 'selected' : ''}>${esc(label)}${live ? ' (players see this)' : ''}${(m.img || m.imgV) ? '' : ' (no image)'}</option>`;
  };
  return groups.map(x => x.g ? `<optgroup label="${esc(x.g)}">${x.maps.map(m => opt(m, x.g)).join('')}</optgroup>` : x.maps.map(m => opt(m, '')).join('')).join('');
}

function renderMapTabs() {
  const bar = document.getElementById('map-tabs-bar');
  if (!bar) return;
  if (!state.currentUser?.isDM) { bar.style.display = 'none'; return; }
  bar.style.display = 'flex';

  // one dropdown in book order instead of a button per map
  let html = `<label for="map-pick" style="font-family:var(--font-ui);font-size:0.9rem;color:var(--text-muted)">Map</label>
    <select id="map-pick" onchange="viewMap(this.value)" title="Open a map privately to prepare it" style="min-width:min(420px,60vw);max-width:100%;padding:0.35rem 0.5rem;font-family:var(--font-ui);font-size:0.95rem">${state.maps.length ? mapOptionsHTML(state.viewMapId) : '<option>No maps yet</option>'}</select>`;
  html += `<button onclick="addNewMap()" style="background:none;border:1px dashed var(--border);border-radius:2px;cursor:pointer;padding:0.3rem 0.6rem;font-family:var(--font-ui);font-size:0.9rem;color:var(--text-muted)" title="Add a new map">+ New Map</button>`;
  if (bar._html !== html) { bar._html = html; bar.innerHTML = html; }   // leave an open dropdown alone
  fitMapLayout(); // the tab row can wrap and change height

  // Actions for the open map
  const m = viewedMap();
  const nameInput = document.getElementById('active-map-name');
  if (nameInput && document.activeElement !== nameInput) nameInput.value = m ? m.name : '';
  const liveBox = document.getElementById('map-live-status');
  if (liveBox) {
    liveBox.innerHTML = !m ? '' : m.id === state.activeMapId
      ? `<div style="font-size:0.9rem;color:var(--blood);font-weight:600">● Players can see this map</div>`
      : `<button class="control-btn" onclick="showMapToPlayers()" style="border-color:var(--blood);color:var(--blood);font-weight:600">📡 Show this map to players</button>
         <div style="font-size:0.82rem;color:var(--text-muted);font-style:italic;margin-top:0.25rem">Players see "${esc(state.maps.find(x => x.id === state.activeMapId)?.name || 'nothing')}" until you do.</div>`;
  }
  mvRenderTools(); // the fog switch belongs to the open map
}

// Keep the open map's tokens filed under it before opening another
function stashViewedTokens() {
  const cur = viewedMap();
  if (cur) cur.tokens = mapState.tokens;
}

function openMapLocally(id) {
  stashViewedTokens();
  state.viewMapId = id;
  const next = viewedMap();
  mapState.tokens = next ? [...(next.tokens || [])] : [];
  mapState.dragging = null;
  mv.drag = null; mv.ruler = null;
  resetMapView();
  ensureMapImage();
  syncGridControls();
  renderMapTabs();
  renderTokenList();
}

// DM: open a map to look at or prepare. Players keep seeing the live map.
function viewMap(id) {
  if (id === state.viewMapId) return;
  openMapLocally(id);
}

function showMapToPlayers() {
  const m = viewedMap();
  if (!m) return;
  state.activeMapId = m.id;
  saveNow();
  renderMapTabs();
  showLimitWarning(`Players now see "${m.name}".`);
}

function addNewMap() {
  stashViewedTokens();
  const newMap = { id: 'map_' + Date.now(), name: `Map ${state.maps.length + 1}`, tokens: [], gridSize: state.gridSize || 50 };
  state.maps.push(newMap);
  if (!state.activeMapId) state.activeMapId = newMap.id;
  save();
  openMapLocally(newMap.id);
  showLimitWarning('New map created. Players won\'t see it until you press "Show this map to players".');
}

function duplicateMap() {
  const src = viewedMap();
  if (!src) return;
  stashViewedTokens();
  const id = 'map_' + Date.now();
  const copy = JSON.parse(JSON.stringify({ ...src, id, name: src.name + ' (copy)' }));
  copy.tokens = (copy.tokens || []).map((t, i) => ({ ...t, id: 'tok_' + Date.now() + '_' + i }));
  const finish = () => { state.maps.push(copy); saveNow(); openMapLocally(id); showLimitWarning(`Copied to "${copy.name}".`); };
  if (src.img || !src.imgV) return finish();
  // Copy the image too, so deleting either map leaves the other intact
  const path = 'campaigns/' + state.campaignId + '/mapImages/';
  const cached = _mapImgCache[src.id];
  (cached ? Promise.resolve(cached.src) : window.fbGet(path + src.id)).then(img => {
    if (img) { _mapImgCache[id] = { v: copy.imgV, src: img }; return window.fbSet(path + id, img); }
  }).then(finish);
}

function deleteMap(id) {
  id = id || state.viewMapId;
  const m = state.maps.find(x => x.id === id);
  if (!m) return;
  if (state.maps.length <= 1) { showLimitWarning("Can't delete the last map."); return; }
  if (!confirm(`Delete "${m.name}" and its tokens? This cannot be undone.`)) return;
  const other = state.maps.find(x => x.id !== id);
  if (state.viewMapId === id) openMapLocally(other.id);
  if (state.activeMapId === id) state.activeMapId = state.viewMapId;
  state.maps = state.maps.filter(x => x.id !== id);
  delete _mapImgCache[id];
  if (window.fbSet && state.syncEnabled) window.fbSet('campaigns/' + state.campaignId + '/mapImages/' + id, null);
  saveNow();
  renderMapTabs();
}

function renameActiveMap(name) {
  const m = viewedMap();
  if (m && name.trim() && m.name !== name.trim()) { m.name = name.trim(); save(); renderMapTabs(); }
}

function compressImage(dataUrl, maxSize, quality, callback) {
  const canvas = document.createElement('canvas');
  const img = new Image();
  img.onload = () => {
    let w = img.width, h = img.height;
    if (w > maxSize || h > maxSize) {
      if (w > h) { h = Math.round(h * maxSize / w); w = maxSize; }
      else { w = Math.round(w * maxSize / h); h = maxSize; }
    }
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    callback(canvas.toDataURL('image/jpeg', quality));
  };
  img.onerror = () => callback(dataUrl); // fall back to original if compression fails
  img.src = dataUrl;
}

function loadTokenImage(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const name = file.name.replace(/\.[^.]+$/, '');
  const reader = new FileReader();
  reader.onload = e => {
    compressImage(e.target.result, 128, 0.75, img => {
      pendingTokenImg = img;
      if (!state.tokenLibrary.find(l => l.name === name)) {
        state.tokenLibrary.push({ id: 'lib_' + Date.now(), name, img });
        save();
      }
      showTokenImgPreview(img);
      renderTokenLibrary();
      const nameInput = document.getElementById('new-token-name');
      if (nameInput && !nameInput.value) nameInput.value = name;
    });
  };
  reader.readAsDataURL(file);
}

function selectLibraryToken(id) {
  const entry = state.tokenLibrary.find(l => l.id === id);
  if (!entry) return;
  pendingTokenImg = entry.img;
  showTokenImgPreview(entry.img);
  // Pre-fill name
  const nameInput = document.getElementById('new-token-name');
  if (nameInput && !nameInput.value) nameInput.value = entry.name;
  // Highlight selected
  document.querySelectorAll('.lib-token-btn').forEach(b => b.style.outline = 'none');
  const btn = document.getElementById('lib-btn-' + id);
  if (btn) btn.style.outline = '2px solid var(--gold)';
}

function deleteLibraryToken(id) {
  const removed = state.tokenLibrary.find(l => l.id === id);
  state.tokenLibrary = state.tokenLibrary.filter(l => l.id !== id);
  if (removed && pendingTokenImg === removed.img) {
    pendingTokenImg = null;
    hideTokenImgPreview();
  }
  save();
  renderTokenLibrary();
}

function showTokenImgPreview(src) {
  const preview = document.getElementById('token-img-preview');
  const img = document.getElementById('token-img-preview-img');
  if (preview && img) { img.src = src; preview.style.display = ''; }
}

function hideTokenImgPreview() {
  const preview = document.getElementById('token-img-preview');
  if (preview) preview.style.display = 'none';
}

function renderTokenLibrary() {
  const section = document.getElementById('token-library-section');
  const grid = document.getElementById('token-library-grid');
  if (!section || !grid) return;

  if (!state.tokenLibrary.length) { section.style.display = 'none'; return; }
  section.style.display = '';

  grid.innerHTML = state.tokenLibrary.map(entry => `
    <div style="position:relative" title="${esc(entry.name)}">
      <button id="lib-btn-${entry.id}" class="lib-token-btn" onclick="quickAddLibrary('${entry.id}')" oncontextmenu="event.preventDefault();selectLibraryToken('${entry.id}')"
        style="width:44px;height:44px;border-radius:50%;border:2px solid var(--border);background:var(--parchment-dark);cursor:pointer;overflow:hidden;padding:0;outline:${pendingTokenImg===entry.img?'2px solid var(--gold)':'none'}">
        <img src="${entry.img}" style="width:100%;height:100%;object-fit:cover">
      </button>
      <button onclick="event.stopPropagation();deleteLibraryToken('${entry.id}')"
        style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;border:none;background:var(--blood);color:#fff;font-size:9px;cursor:pointer;line-height:16px;text-align:center;padding:0;display:none"
        class="lib-delete-btn">✕</button>
    </div>`).join('');

  // Show delete buttons on hover
  grid.querySelectorAll('div').forEach(wrap => {
    const del = wrap.querySelector('.lib-delete-btn');
    if (!del) return;
    wrap.addEventListener('mouseenter', () => del.style.display = 'block');
    wrap.addEventListener('mouseleave', () => del.style.display = 'none');
  });
}

// ---- Placing tokens ----
// Where the middle of the DM's current view falls on the map, as fractions
function viewCentreFrac() {
  const r = mapRect();
  return { x: Math.min(0.95, Math.max(0.05, (VW / 2 - r.x) / r.w)),
           y: Math.min(0.95, Math.max(0.05, (VH / 2 - r.y) / r.h)) };
}

// n grid-snapped positions in a tight block around a centre point
function clusterPositions(n, size, centre) {
  const r = mapRect();
  const gs = gridPx();
  const cols = Math.ceil(Math.sqrt(n));
  const step = Math.max(1, size);
  const g = gridOrigin();
  const cx = r.x + centre.x * r.w, cy = r.y + centre.y * r.h;
  const startCol = Math.floor((cx - g.x) / gs) - Math.floor((cols - 1) * step / 2);
  const startRow = Math.floor((cy - g.y) / gs) - Math.floor((Math.ceil(n / cols) - 1) * step / 2);
  const out = [];
  for (let i = 0; i < n; i++) {
    const col = startCol + (i % cols) * step;
    const row = startRow + Math.floor(i / cols) * step;
    const px = g.x + col * gs + (size * gs) / 2, py = g.y + row * gs + (size * gs) / 2;
    out.push({ x: Math.min(1, Math.max(0, (px - r.x) / r.w)), y: Math.min(1, Math.max(0, (py - r.y) / r.h)) });
  }
  return out;
}

// Names continue from what's already on the map: Goblin 1, Goblin 2...
function numberedNames(base, n) {
  const re = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?: (\\d+))?$');
  let max = 0, exists = false;
  mapState.tokens.forEach(t => { const m = (t.name || '').match(re); if (m) { exists = true; max = Math.max(max, +(m[1] || 1)); } });
  if (n === 1 && !exists) return [base];
  return Array.from({ length: n }, (_, i) => `${base} ${max + i + 1}`);
}

function newTokenId() { return 'tok_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function placeTokens(spec, n) {
  const m = viewedMap();
  if (!m) { showLimitWarning('Add a map first.'); return []; }
  n = Math.max(1, Math.min(20, n || 1));
  const size = spec.size || 1;
  const names = numberedNames(spec.name || 'Token', n);
  const spots = clusterPositions(n, size, viewCentreFrac());
  const made = names.map((name, i) => ({
    id: newTokenId(),
    name, type: spec.type || 'monster', size, charId: spec.charId || '',
    img: spec.img || null, hidden: !!spec.hidden, x: spots[i].x, y: spots[i].y,
    ...(spec.color ? { color: spec.color } : {}), ...(spec.monsterId ? { monsterId: spec.monsterId } : {}),
  }));
  mapState.tokens.push(...made);
  mapState.dragging = null;
  m.tokens = mapState.tokens;
  save();
  redrawMap();
  renderTokenList();
  return made;
}

function quickQty() { return +document.getElementById('quick-qty')?.value || 1; }
function quickSize() { return +document.getElementById('new-token-size')?.value || 1; }
function quickHidden() { return !!document.getElementById('quick-hidden')?.checked; }
function setQuickQty(delta) {
  const el = document.getElementById('quick-qty');
  if (el) el.value = Math.max(1, Math.min(20, (+el.value || 1) + delta));
}

// One click: add N tokens of a kind (from the presets or the saved images)
const TOKEN_PRESETS = [
  { key: 'monster', label: '👹 Monster', name: 'Monster', type: 'monster' },
  { key: 'guard',   label: '🛡 Guard',   name: 'Guard',   type: 'npc' },
  { key: 'npc',     label: '🧑 NPC',     name: 'NPC',     type: 'npc' },
  { key: 'beast',   label: '🐺 Beast',   name: 'Beast',   type: 'monster' },
  { key: 'undead',  label: '💀 Undead',  name: 'Undead',  type: 'monster' },
];
function quickAddPreset(key) {
  const p = TOKEN_PRESETS.find(x => x.key === key);
  if (!p) return;
  const made = placeTokens({ name: p.name, type: p.type, size: quickSize(), hidden: quickHidden() }, quickQty());
  if (made.length) showLimitWarning(`Added ${made.length} ${p.name.toLowerCase()} token${made.length > 1 ? 's' : ''}. Drag them where you want them.`);
}
function quickAddLibrary(id) {
  const entry = state.tokenLibrary.find(l => l.id === id);
  if (!entry) return;
  const ch = entry.charId && state.characters.find(c => c.id === entry.charId);
  const made = placeTokens({ name: ch ? ch.name : entry.name, type: entry.type || (ch ? 'player' : 'monster'), img: entry.img,
    size: quickSize(), charId: ch ? ch.id : '', hidden: quickHidden() }, ch ? 1 : quickQty());
  if (made.length) showLimitWarning(`Added ${made.length} × ${made[0].name.replace(/ \d+$/, '')}.`);
}

function renderQuickTokens() {
  const box = document.getElementById('quick-token-presets');
  if (box) box.innerHTML = TOKEN_PRESETS.map(p =>
    `<button class="quick-chip" onclick="quickAddPreset('${p.key}')" title="Add ${p.name.toLowerCase()} tokens">${p.label}</button>`).join('');
}

function generatePlayerTokens() {
  const m = viewedMap();
  if (!m) { showLimitWarning('Add a map first.'); return; }
  const missing = state.characters.filter(ch => !mapState.tokens.some(t => t.charId === ch.id));
  if (!missing.length) { showLimitWarning('All player characters already have tokens on this map.'); return; }
  const spots = clusterPositions(missing.length, 1, viewCentreFrac());
  missing.forEach((ch, i) => mapState.tokens.push({
    id: 'tok_' + Date.now() + '_' + ch.id, name: ch.name, type: 'player', charId: ch.id, size: 1,
    x: spots[i].x, y: spots[i].y, img: ch.portrait || null, hidden: false,
  }));
  m.tokens = mapState.tokens;
  save();
  redrawMap();
  renderTokenList();
}

// The detailed form: name, type, linked character, image, size and quantity
function addToken() {
  const name = document.getElementById('new-token-name').value.trim() || 'Token';
  const type = document.getElementById('new-token-type').value;
  const charId = document.getElementById('new-token-char').value;
  placeTokens({ name, type, charId, size: quickSize(), img: pendingTokenImg || null, hidden: quickHidden() }, charId ? 1 : quickQty());
  pendingTokenImg = null;
  document.getElementById('new-token-name').value = '';
  document.getElementById('token-img-input').value = '';
  hideTokenImgPreview();
  document.querySelectorAll('.lib-token-btn').forEach(b => b.style.outline = 'none');
}

function duplicateToken(id) {
  const t = mapState.tokens.find(x => x.id === id);
  if (!t) return;
  const base = (t.name || 'Token').replace(/ \d+$/, '');
  // A numbered original ("Goblin 2") makes "Goblin 3"; an unnumbered one becomes "Goblin 1" and the copy "Goblin 2"
  if (!/ \d+$/.test(t.name || '') && !mapState.tokens.some(x => x !== t && x.name.startsWith(base + ' '))) t.name = base + ' 1';
  const gs = gridPx(), r = mapRect();
  const name = numberedNames(base, 1)[0]; // next free number after the existing ones
  const copy = { ...t, id: newTokenId(), name, charId: t.type === 'player' ? '' : t.charId,
    x: Math.min(1, t.x + (gs * (t.size || 1)) / r.w), y: t.y };
  mapState.tokens.push(copy);
  const m = viewedMap(); if (m) m.tokens = mapState.tokens;
  save(); redrawMap(); renderTokenList();
}

// DM: grid on/off for everyone. Player: a view setting for this device only.
function toggleGrid(el) {
  if (state.currentUser?.isDM) {
    state.showGrid = document.getElementById('grid-toggle').checked;
    save();
  } else {
    const on = (el || document.getElementById('grid-toggle-player')).checked;
    localStorage.setItem('chronicler_player_grid', on ? 'on' : 'off');
  }
  redrawMap();
}

function effectiveShowGrid() {
  // a map can switch its grid off (map.showGrid === false): drawn in 3D, or an overview with no 5 ft squares
  if (viewedMap()?.showGrid === false) return false;
  if (state.currentUser?.isDM) return state.showGrid;
  const pref = localStorage.getItem('chronicler_player_grid');
  return pref === 'on' ? true : pref === 'off' ? false : state.showGrid;
}

// ============================================================
// LIVE TABLE MAP (MapView): tools, fog, areas, pings, mounting
// See docs/rework/CONTRACT.md (Map row)
// ============================================================
const mv = {
  tool: 'move',
  drag: null,        // { kind:'tok'|'pan'|'ruler'|'brush'|'box'|'cover', ... }
  hover: null,       // pointer position in canvas px
  area: null,        // pending spell area { shape, sizeFt, charId, origin, needOrigin, resolve }
  setup: null,       // pending book setup { specs, opts, resolve }
  ruler: null,       // { a, b (fractions), label }
  rulerTimer: null,
  brushR: 1.5,       // reveal brush radius, in squares
  fogLocal: null,    // { mapId, ops } DM edits not yet echoed back by the database
  fogVer: 0,
  pingSeen: {},      // pingId -> performance.now() when first seen here
  pingDel: {},       // pingIds this client has scheduled to delete
  anim: false,
  areaHits: [],      // drawn areas, for the x and right-click removal
  hintTimer: null,
  stage: null, tools: null, hintEl: null, pop: null, zoom: null,
  mountEl: null,     // last element the table mounted the map into
};

function mvIsDM() { return !!state.currentUser?.isDM; }
const MV_COL = {};
function mvCol(name, fallback) {
  if (!(name in MV_COL)) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    MV_COL[name] = v || fallback;
  }
  return MV_COL[name] || fallback;
}
function mvAlpha(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
const MV_FONT = '"EB Garamond", Georgia, serif';

// ---- Who is "me" at this laptop ----
function mvMyCharIds() {
  const ids = window.Session ? Session.myCharIds() : [];
  if (ids.length) return ids;
  // Not picked yet: fall back to the characters whose player matches the login name
  return state.characters.filter(c => typeof isMine === 'function' && isMine(c)).map(c => c.id);
}
function mvIsMine(charId) { return !!charId && mvMyCharIds().includes(charId); }
function mvActiveCharId() {
  const mine = mvMyCharIds();
  const turn = window.Session && mine.find(id => Session.isTurnOf(id));
  return turn || mine[0] || null;
}
function mvMyColor() {
  if (mvIsDM()) return (window.Session && Session.DM_COLOR) || '#BFB6A6';
  const id = mvActiveCharId();
  return id && window.Session ? Session.colorOf(id) : '#ECE1CB';
}
function mvCharName(charId) { return state.characters.find(c => c.id === charId)?.name || ''; }

// ---- Feet: 5 ft a square, diagonals also 5 ft (Chebyshev) ----
function mvMapPx() { const r = mapRect(); return { w: r.w / r.scale, h: r.h / r.scale }; }
function mvCell(f, size) {
  const m = mvMapPx(), gs = mapGridSize(), s = size || 1, o = mapGridOff();
  return { c: Math.round((f.x * m.w - o.x) / gs - s / 2), r: Math.round((f.y * m.h - o.y) / gs - s / 2) };
}
function mvFeetBetween(a, b, size) {
  const p = mvCell(a, size), q = mvCell(b, size);
  return Math.max(Math.abs(p.c - q.c), Math.abs(p.r - q.r)) * 5;
}
// Snap a free point to the middle of its square
function mvSnapCentre(f) {
  const m = mvMapPx(), gs = mapGridSize(), o = mapGridOff();
  return { x: ((Math.floor((f.x * m.w - o.x) / gs) + 0.5) * gs + o.x) / m.w, y: ((Math.floor((f.y * m.h - o.y) / gs) + 0.5) * gs + o.y) / m.h };
}

// ---- Fog of war ----
// Session.get('fog')[mapId] = ops applied in order. A circle's r is a fraction of the map width.
let _fogOpsCache = { v: null, arr: [] };
function mvFogOps(mapId) {
  mapId = mapId || state.viewMapId;
  if (!mapId) return [];
  if (mv.fogLocal && mv.fogLocal.mapId === mapId) return mv.fogLocal.ops;
  const all = window.Session && Session.get('fog');
  const v = all && all[mapId];
  if (!v) return [];
  if (_fogOpsCache.v === v) return _fogOpsCache.arr; // same data as last frame: same array, so the raster is reused
  const arr = (Array.isArray(v) ? v : Object.keys(v).sort((a, b) => a - b).map(k => v[k])).filter(Boolean);
  _fogOpsCache = { v, arr };
  return arr;
}
function mvFogOn(mapId) { return mvFogOps(mapId).length > 0; }
function mvInOp(op, f, rect) {
  if (op.kind === 'circle') {
    const dx = (f.x - op.x) * rect.w, dy = (f.y - op.y) * rect.h, rr = op.r * rect.w;
    return dx * dx + dy * dy <= rr * rr;
  }
  return f.x >= op.x && f.x <= op.x + op.w && f.y >= op.y && f.y <= op.y + op.h;
}
// Is this map point under fog?
function mvFogged(f, ops, rect) {
  ops = ops || mvFogOps(); if (!ops.length) return false;
  rect = rect || mapRect();
  let fogged = false;
  ops.forEach(op => { if (mvInOp(op, f, rect)) fogged = op.t === 'cover'; });
  return fogged;
}
// The fog is drawn once into an offscreen canvas at map-image resolution (plus a margin around
// the map) and only redrawn when the ops change. Every frame (pan, zoom, token drag) just draws
// that canvas with the view transform. Players get a soft edge, blurred once at raster time;
// the DM gets the hatch, laid over the raster's shape each frame.
const FOG_MAX = 2048;
const _fog = { key: '', ops: null, n: 0, last: null, mask: null, soft: null, softDirty: true, w: 1, h: 1, M: 0, scratch: null, pat: null };
let _hatch = null;
function mvHatch(c) {
  if (!_hatch) {
    _hatch = document.createElement('canvas'); _hatch.width = _hatch.height = 12;
    const g = _hatch.getContext('2d');
    g.fillStyle = 'rgba(6,4,3,0.58)'; g.fillRect(0, 0, 12, 12);
    g.strokeStyle = 'rgba(236,225,203,0.16)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-2, 14); g.lineTo(14, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(10, 14); g.lineTo(14, 10); g.stroke();
  }
  return c.createPattern(_hatch, 'repeat');
}
function mvFogDrawOps(g, ops, from) {
  const w = _fog.w, h = _fog.h, M = _fog.M;
  for (let i = from; i < ops.length; i++) {
    const op = ops[i]; if (!op) continue;
    g.globalCompositeOperation = op.t === 'reveal' ? 'destination-out' : 'source-over';
    g.fillStyle = '#060403';
    g.beginPath();
    if (op.kind === 'circle') g.arc(M + op.x * w, M + op.y * h, Math.max(0.5, op.r * w), 0, Math.PI * 2);
    else {
      let x0 = M + op.x * w, y0 = M + op.y * h, x1 = x0 + op.w * w, y1 = y0 + op.h * h;
      if (op.t === 'cover') { // covers that touch the map edge reach into the margin, so the edge never glows through
        if (op.x <= 0.001) x0 = 0; if (op.y <= 0.001) y0 = 0;
        if (op.x + op.w >= 0.999) x1 = w + 2 * M; if (op.y + op.h >= 0.999) y1 = h + 2 * M;
      }
      g.rect(x0, y0, x1 - x0, y1 - y0);
    }
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
}
function mvFogRaster(ops, dm) {
  const mp = mvMapPx();
  const W = mapImage && mapImage.naturalWidth ? mapImage.naturalWidth : Math.max(1, Math.round(mp.w));
  const H = mapImage && mapImage.naturalHeight ? mapImage.naturalHeight : Math.max(1, Math.round(mp.h));
  const k = Math.min(1, FOG_MAX / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const key = [state.viewMapId, w, h, mapGridSize()].join('|');
  // Only new ops appended (the DM painting): draw just those onto the mask
  const append = key === _fog.key && _fog.ops && ops.length > _fog.n && _fog.n > 0 && ops[_fog.n - 1] === _fog.last;
  if (!append && key === _fog.key && ops === _fog.ops && ops.length === _fog.n) return k; // nothing changed
  if (!append) {
    _fog.key = key; _fog.w = w; _fog.h = h;
    _fog.M = Math.round(Math.max(w, h) * 0.05) + 8;
    _fog.mask = _fog.mask || document.createElement('canvas');
    _fog.mask.width = w + 2 * _fog.M; _fog.mask.height = h + 2 * _fog.M;
  }
  const g = _fog.mask.getContext('2d');
  mvFogDrawOps(g, ops, append ? _fog.n : 0);
  _fog.ops = ops; _fog.n = ops.length; _fog.last = ops[ops.length - 1];
  _fog.softDirty = true;
  return k;
}
function mvFogSoft(k) {
  if (!_fog.softDirty && _fog.soft) return _fog.soft;
  _fog.softDirty = false;
  const cw = _fog.mask.width, ch = _fog.mask.height;
  _fog.soft = _fog.soft || document.createElement('canvas');
  if (_fog.soft.width !== cw || _fog.soft.height !== ch) { _fog.soft.width = cw; _fog.soft.height = ch; }
  const s = _fog.soft.getContext('2d');
  s.clearRect(0, 0, cw, ch);
  s.filter = `blur(${Math.max(2, Math.min(30, mapGridSize() * k * 0.3))}px)`;
  s.drawImage(_fog.mask, 0, 0);
  s.filter = 'none';
  s.drawImage(_fog.mask, 0, 0); // keep the middle fully opaque
  return _fog.soft;
}
function mvDrawFog(rect, ops, dm) {
  const k = mvFogRaster(ops, dm);
  const sx = rect.w / _fog.w, sy = rect.h / _fog.h, M = _fog.M;
  const dx = rect.x - M * sx, dy = rect.y - M * sy, dw = (_fog.w + 2 * M) * sx, dh = (_fog.h + 2 * M) * sy;
  if (!dm) { ctx.drawImage(mvFogSoft(k), dx, dy, dw, dh); return; }
  // DM: the raster's shape filled with the hatch (crisp at any zoom)
  const W = Math.max(1, Math.round(VW * DPR)), H = Math.max(1, Math.round(VH * DPR));
  const sc = _fog.scratch = _fog.scratch || document.createElement('canvas');
  if (sc.width !== W || sc.height !== H) { sc.width = W; sc.height = H; _fog.pat = null; }
  const g = sc.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, W, H);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.drawImage(_fog.mask, dx, dy, dw, dh);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = _fog.pat = _fog.pat || mvHatch(g);
  g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(sc, 0, 0);
  ctx.restore();
}
function mvRound(v) { return Math.round(v * 10000) / 10000; }
function mvPushFog(op) {
  const mapId = state.viewMapId; if (!mapId) return;
  // Covering the whole map makes everything before it pointless
  const whole = op.t === 'cover' && op.kind === 'rect' && op.x <= 0.001 && op.y <= 0.001 && op.x + op.w >= 0.999 && op.y + op.h >= 0.999;
  const base = whole ? [] : mvFogOps(mapId).slice();
  base.push(op);
  mv.fogLocal = { mapId, ops: base };
  mv.fogVer++;
}
function mvCommitFog() {
  if (!mv.fogLocal || !window.Session) return;
  Session.setFog(mv.fogLocal.mapId, mv.fogLocal.ops);
}
function mvSetFog(on) {
  const mapId = state.viewMapId;
  if (!mapId || !window.Session || !mvIsDM()) return;
  if (on) {
    mv.fogLocal = { mapId, ops: [{ t: 'cover', kind: 'rect', x: 0, y: 0, w: 1, h: 1 }] };
    Session.setFog(mapId, mv.fogLocal.ops);
    mvFlash('Fog is on. Players see nothing of this map until you reveal it.');
  } else {
    if (mvFogOps(mapId).length > 1 && !confirm('Turn fog off for this map? Everything you revealed is forgotten, and players see the whole map.')) return;
    mv.fogLocal = { mapId, ops: [] };
    Session.setFog(mapId, null);
    mvFlash('Fog is off. Players see the whole map.');
  }
  mv.fogVer++;
  mvRenderTools();
  mvDraw();
}

// ---- Spell areas ----
const MV_AREA_DEFAULT = { circle: 20, cone: 15, line: 30, cube: 15 };
function mvAreas() {
  const all = (window.Session && Session.get('areas')) || {};
  return Object.entries(all).filter(([, a]) => a && a.mapId === state.viewMapId).map(([id, a]) => ({ ...a, id: a.id || id }));
}
function mvCanRemoveArea(a) {
  if (mvIsDM()) return true;
  return a.by === (window.Session && Session.clientId) || mvIsMine(a.charId);
}
function mvAreaLabel(a) {
  const ft = a.sizeFt + ' ft ' + ({ circle: 'radius', cone: 'cone', line: 'line', cube: 'cube' }[a.shape] || '');
  return (a.name ? a.name + ' · ' : '') + ft;
}
// Geometry of an area in canvas px: { kind:'circle', cx, cy, r } or { kind:'poly', pts }, plus a label point
function mvAreaGeom(a) {
  const r = mapRect(), gs = gridPx();
  const ox = r.x + a.x * r.w, oy = r.y + a.y * r.h;
  const L = (a.sizeFt / 5) * gs, ang = a.angle || 0;
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
  if (a.shape === 'circle') return { kind: 'circle', cx: ox, cy: oy, r: L, lx: ox, ly: oy - L - 16 };
  if (a.shape === 'cube') return { kind: 'poly', pts: [[ox - L / 2, oy - L / 2], [ox + L / 2, oy - L / 2], [ox + L / 2, oy + L / 2], [ox - L / 2, oy + L / 2]], lx: ox, ly: oy - L / 2 - 16 };
  if (a.shape === 'line') {
    const hw = ((+a.widthFt || 5) / 5) * gs / 2, ex = ox + dx * L, ey = oy + dy * L; // 5 ft wide unless widthFt
    return { kind: 'poly', pts: [[ox + px * hw, oy + py * hw], [ex + px * hw, ey + py * hw], [ex - px * hw, ey - py * hw], [ox - px * hw, oy - py * hw]], lx: ex + dx * 18, ly: ey + dy * 18 };
  }
  // cone: as wide at the end as it is long
  const ex = ox + dx * L, ey = oy + dy * L;
  return { kind: 'poly', pts: [[ox, oy], [ex + px * L / 2, ey + py * L / 2], [ex - px * L / 2, ey - py * L / 2]], lx: ex + dx * 20, ly: ey + dy * 20 };
}
function mvInGeom(g, x, y) {
  if (g.kind === 'circle') return (x - g.cx) ** 2 + (y - g.cy) ** 2 <= g.r * g.r;
  let inside = false; const p = g.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (((p[i][1] > y) !== (p[j][1] > y)) && (x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) inside = !inside;
  }
  return inside;
}
function mvPill(text, x, y, opt) {
  opt = opt || {};
  ctx.font = `700 15px ${MV_FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 18, h = 24;
  let bx = x - w / 2;
  ctx.fillStyle = opt.bg || mvCol('--c-overlay', '#9FD9E6');
  ctx.beginPath(); mvRoundRect(bx, y - h / 2, w, h, h / 2); ctx.fill();
  if (opt.ring) { ctx.strokeStyle = opt.ring; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.fillStyle = opt.ink || mvCol('--c-overlay-ink', '#0d2a31');
  ctx.fillText(text, x, y + 1);
  return { x: bx, y: y - h / 2, w, h };
}
function mvRoundRect(x, y, w, h, r) {
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function mvDrawArea(a, preview) {
  const g = mvAreaGeom(a);
  const ov = mvCol('--c-overlay', '#9FD9E6');
  const col = preview ? ov : (a.color || ov);
  ctx.save();
  ctx.beginPath();
  if (g.kind === 'circle') ctx.arc(g.cx, g.cy, Math.max(1, g.r), 0, Math.PI * 2);
  else { ctx.moveTo(g.pts[0][0], g.pts[0][1]); g.pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); }
  ctx.fillStyle = mvAlpha(col, preview ? 0.14 : 0.2);
  ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5;
  ctx.setLineDash(preview ? [7, 6] : []);
  ctx.stroke();
  ctx.setLineDash([]);
  const label = mvAreaLabel(a);
  if (preview) { mvPill(label, g.lx, g.ly); ctx.restore(); return null; }
  const box = mvPill(label, g.lx, g.ly, { bg: 'rgba(10,7,5,0.82)', ink: mvCol('--c-text', '#ECE1CB'), ring: col });
  let xBtn = null;
  if (mvCanRemoveArea(a)) {
    xBtn = { cx: box.x + box.w + 13, cy: box.y + box.h / 2, r: 11 };
    ctx.beginPath(); ctx.arc(xBtn.cx, xBtn.cy, xBtn.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,7,5,0.88)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = mvCol('--c-text', '#ECE1CB'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xBtn.cx - 4, xBtn.cy - 4); ctx.lineTo(xBtn.cx + 4, xBtn.cy + 4); ctx.moveTo(xBtn.cx + 4, xBtn.cy - 4); ctx.lineTo(xBtn.cx - 4, xBtn.cy + 4); ctx.stroke();
  }
  ctx.restore();
  return { id: a.id, g, xBtn, removable: mvCanRemoveArea(a) };
}
// The area being aimed right now (follows the pointer)
function mvPendingArea() {
  const p = mv.area; if (!p || !mv.hover) return null;
  const f = pxToFrac(mv.hover.x, mv.hover.y);
  if (p.shape === 'circle' || p.shape === 'cube') return { shape: p.shape, sizeFt: p.sizeFt, widthFt: p.widthFt, x: f.x, y: f.y, angle: 0, name: p.name };
  const tok = p.originTok && mapState.tokens.find(t => t.id === p.originTok);
  if (tok) p.origin = { x: tok.x, y: tok.y }; // follows the token if it moves
  if (!p.origin) return null;
  const o = fracToPx(p.origin);
  return { shape: p.shape, sizeFt: p.sizeFt, widthFt: p.widthFt, x: p.origin.x, y: p.origin.y, angle: Math.atan2(mv.hover.y - o.y, mv.hover.x - o.x), name: p.name };
}
function mvTokenFor(charId) { return charId ? mapState.tokens.find(t => t.charId === charId) : null; }

function mvPlaceArea(spec) {
  spec = spec || {};
  mvCancelPlacement();
  const shape = ['circle', 'cone', 'line', 'cube'].includes(spec.shape) ? spec.shape : 'circle';
  const sizeFt = Math.max(5, +spec.sizeFt || MV_AREA_DEFAULT[shape]);
  const dm = mvIsDM();
  let charId = spec.charId || (dm ? null : mvActiveCharId());
  let origin = null, originTok = null;
  if (spec.origin && typeof spec.origin === 'object' && isFinite(spec.origin.x)) origin = { x: +spec.origin.x, y: +spec.origin.y };
  else if (shape === 'cone' || shape === 'line') {
    let tok = null;
    if (typeof spec.origin === 'string') tok = mapState.tokens.find(t => t.id === spec.origin || t.charId === spec.origin);
    if (!tok && charId) tok = mvTokenFor(charId);
    if (!tok && dm && window.Session) {
      const e = Session.currentEntry();
      if (e) tok = mapState.tokens.find(t => (e.tokenId && t.id === e.tokenId) || (e.charId && t.charId === e.charId));
    }
    if (tok) { origin = { x: tok.x, y: tok.y }; originTok = tok.id; }
  }
  const name = charId ? mvCharName(charId) : (dm ? 'DM' : '');
  return new Promise(resolve => {
    mv.area = { shape, sizeFt, charId, origin, needOrigin: (shape === 'cone' || shape === 'line') && !origin, originTok, name, resolve,
      widthFt: shape === 'line' && +spec.widthFt > 0 ? +spec.widthFt : undefined };
    mvSetTool('area', true);
    mvFlash(mv.area.needOrigin ? 'Click where the ' + shape + ' starts, then aim it and click again. Esc to cancel.'
      : shape === 'cone' || shape === 'line' ? `Aim the ${sizeFt} ft ${shape} with the pointer and click to place it. Esc to cancel.`
      : `Point to place the ${sizeFt} ft ${shape === 'circle' ? 'radius circle' : 'cube'}, then click. Esc to cancel.`, 0);
    mvDraw();
  });
}
function mvClickArea(x, y) {
  const p = mv.area; if (!p) return;
  if (p.needOrigin && !p.origin) { p.origin = pxToFrac(x, y); mvFlash('Now aim it and click to place it.', 0); mvDraw(); return; }
  mv.hover = { x, y };
  const a = mvPendingArea(); if (!a) return;
  const id = window.Session ? Session.newId('area') : 'area' + Date.now();
  const rec = { id, mapId: state.viewMapId, shape: a.shape, sizeFt: a.sizeFt, ...(a.widthFt ? { widthFt: a.widthFt } : {}), x: mvRound(a.x), y: mvRound(a.y), angle: Math.round((a.angle || 0) * 1000) / 1000,
    color: p.charId && window.Session ? Session.colorOf(p.charId) : mvMyColor(), by: window.Session ? Session.clientId : '', charId: p.charId || '', name: p.name || '', at: Date.now() };
  if (window.Session) Session.set('areas/' + id, rec);
  mv.area = null;
  p.resolve && p.resolve(id);
  mvSetTool('move', true);
  mvFlash('Area placed. Everyone sees it. Click its × (or right-click it) to remove it.');
}
function mvRemoveArea(id) {
  const a = mvAreas().find(x => x.id === id);
  if (!a || !mvCanRemoveArea(a)) return false;
  if (window.Session) Session.set('areas/' + id, null);
  return true;
}
function mvClearAreas(all) {
  mvAreas().forEach(a => { if (all ? mvIsDM() : (a.by === Session.clientId || mvIsMine(a.charId))) Session.set('areas/' + a.id, null); });
}

// ---- Pings: Alt+click anywhere ----
function mvSendPing(x, y) {
  if (!window.Session || !state.viewMapId) return;
  const f = pxToFrac(x, y);
  const id = Session.newId('ping');
  Session.set('pings/' + id, { mapId: state.viewMapId, x: mvRound(f.x), y: mvRound(f.y), color: mvMyColor(), by: Session.clientId, t: Date.now() });
  mv.pingDel[id] = true;
  setTimeout(() => Session.set('pings/' + id, null), 4000);
}
// Laptop clocks differ, so a ping's age is judged by when it arrived here, not by its t.
// The pinger deletes its own after 4 s; the DM's screen deletes pings it has itself seen for 8 s
// (their sender went away). Only pings that look many hours old (left over) are never shown.
function mvOnPings(v) {
  v = v || {};
  const now = performance.now();
  Object.entries(v).forEach(([id, p]) => {
    if (!p || mv.pingSeen[id] !== undefined) return;
    const leftover = p.t && Date.now() - p.t > 6 * 3600 * 1000;
    mv.pingSeen[id] = leftover ? -1e9 : now;
    if (mvIsDM() && !mv.pingDel[id]) {
      mv.pingDel[id] = true;
      setTimeout(() => { if ((Session.get('pings') || {})[id]) Session.set('pings/' + id, null); }, 8000);
    }
  });
  mvAnimate();
}
function mvDrawPings(now) {
  const all = (window.Session && Session.get('pings')) || {};
  let live = false;
  const gs = Math.max(16, gridPx());
  Object.entries(all).forEach(([id, p]) => {
    if (!p || p.mapId !== state.viewMapId) return;
    const age = now - (mv.pingSeen[id] ?? now);
    if (age > 4000 || age < 0) return;
    live = true;
    const c = fracToPx(p);
    const fade = age > 3200 ? 1 - (age - 3200) / 800 : 1;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const tt = ((age - i * 380) / 1300) % 1;
      if (age < i * 380) continue;
      ctx.globalAlpha = Math.max(0, (1 - tt) * fade);
      ctx.strokeStyle = p.color || mvCol('--c-overlay', '#9FD9E6');
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, gs * 0.35 + tt * gs * 2.4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = fade;
    ctx.strokeStyle = mvCol('--c-overlay', '#9FD9E6'); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c.x, c.y, gs * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = p.color || mvCol('--c-overlay', '#9FD9E6');
    ctx.beginPath(); ctx.arc(c.x, c.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  return live;
}
function mvAnimate() {
  if (mv.anim) return;
  mv.anim = true;
  const step = () => {
    mv.anim = false;
    if (mvDraw()) { mv.anim = true; requestAnimationFrame(step); }
  };
  requestAnimationFrame(step);
}

// ---- Book setups ----
function mvSizeNum(s) {
  if (typeof s === 'number') return Math.max(1, Math.min(4, Math.round(s)));
  const k = String(s || '').toLowerCase();
  return k.startsWith('garg') ? 4 : k.startsWith('huge') ? 3 : k.startsWith('large') ? 2 : 1;
}
function mvMonster(id) {
  if (!id) return null;
  try {
    if (window.Workshop && Workshop.allMonsters) { const m = (Workshop.allMonsters() || []).find(x => x.id === id); if (m) return m; }
  } catch (e) { /* workshop not ready */ }
  const M = window.MONSTERS;
  if (!M) return null;
  return Array.isArray(M) ? M.find(x => x.id === id) || null : M[id] || null;
}
function mvExpandCreatures(creatures, opts) {
  const out = [];
  (creatures || []).forEach(c => {
    if (!c) return;
    const mon = c.monster || mvMonster(c.monsterId);
    const n = Math.max(1, Math.min(20, +c.count || 1));
    const hidden = opts.hidden !== undefined ? !!opts.hidden : (c.hidden ?? c.hiddenAtStart ?? true) !== false;
    for (let i = 0; i < n; i++) out.push({
      name: c.name || mon?.name || 'Creature', type: c.type || 'enemy', img: c.img || mon?.img || null,
      color: c.color || mon?.color || '', size: mvSizeNum(c.size ?? mon?.size), monsterId: c.monsterId || mon?.id || '', hidden, charId: c.charId || '',
    });
  });
  return out;
}
// replace: token ids to take off the map at the moment of the drop (Reset to book setup), so
// nothing is lost if the DM cancels, and the new tokens are numbered from 1 again
function mvDropSetup(specs, centre, replace) {
  const m = viewedMap(); if (!m) return [];
  if (replace && replace.length) {
    const drop = new Set(replace);
    mapState.tokens = mapState.tokens.filter(t => !drop.has(t.id));
    m.tokens = mapState.tokens;
    state.maps.forEach(x => { if (x.id !== state.viewMapId && (x.tokens || []).some(t => drop.has(t.id))) x.tokens = x.tokens.filter(t => !drop.has(t.id)); });
  }
  const maxSize = Math.max(...specs.map(s => s.size || 1));
  const spots = clusterPositions(specs.length, maxSize, centre);
  // Number each kind after what's already on the map: Ghoul 1, Ghoul 2...
  const counts = {}; specs.forEach(s => { counts[s.name] = (counts[s.name] || 0) + 1; });
  const names = {}; Object.keys(counts).forEach(n => { names[n] = numberedNames(n, counts[n]); });
  const made = specs.map((s, i) => ({
    id: newTokenId(), name: s.charId ? s.name : names[s.name].shift(), type: s.type, size: s.size, charId: s.charId || '', img: s.img || null,
    hidden: !!s.hidden, x: spots[i].x, y: spots[i].y, ...(s.color ? { color: s.color } : {}), ...(s.monsterId ? { monsterId: s.monsterId } : {}),
  }));
  mapState.tokens.push(...made);
  m.tokens = mapState.tokens;
  save();
  redrawMap();
  return made.map(t => t.id);
}
function mvPlaceSetup(creatures, opts) {
  opts = opts || {};
  if (!mvIsDM()) return Promise.resolve([]);
  if (opts.mapId && opts.mapId !== state.viewMapId && state.maps.some(m => m.id === opts.mapId)) openMapLocally(opts.mapId);
  if (!viewedMap()) { showLimitWarning('Add a map first.'); return Promise.resolve([]); }
  const specs = mvExpandCreatures(creatures, opts);
  if (!specs.length) return Promise.resolve([]);
  if (opts.at && isFinite(opts.at.x)) return Promise.resolve(mvDropSetup(specs, opts.at, opts.replace));
  mvCancelPlacement();
  return new Promise(resolve => {
    mv.setup = { specs, opts, resolve };
    const kinds = {}; specs.forEach(s => { kinds[s.name] = (kinds[s.name] || 0) + 1; });
    const list = Object.entries(kinds).map(([n, c]) => c > 1 ? `${n} ×${c}` : n).join(', ');
    mvFlash(opts.hint || `Click on the room to place ${list}${specs.every(s => s.hidden) ? ' (hidden)' : ''}. Esc to cancel.`, 0);
    mvDraw();
  });
}
function mvCancelPlacement() {
  if (mv.setup) { const r = mv.setup.resolve; mv.setup = null; r && r([]); }
  if (mv.area) { const r = mv.area.resolve; mv.area = null; r && r(null); if (mv.tool === 'area') mv.tool = 'move'; }
  mvHint();
  mvRenderTools();
  mvDraw();
}

// ---- Token helpers for other modules ----
function mvAllTokenLists() {
  return [mapState.tokens, ...state.maps.filter(m => m.id !== state.viewMapId).map(m => m.tokens || (m.tokens = []))];
}
function mvSetHidden(ids, hidden) {
  if (!mvIsDM()) return;
  const set = new Set([].concat(ids || []));
  let changed = false;
  mvAllTokenLists().forEach(list => list.forEach(t => { if (set.has(t.id) && !!t.hidden !== hidden) { t.hidden = hidden; changed = true; } }));
  if (!changed) return;
  const m = viewedMap(); if (m) m.tokens = mapState.tokens;
  saveNow(); redrawMap(); // hidden tokens move between the world and the DM-only path (persistence.js)
}
function mvAddToken(spec) {
  spec = spec || {};
  if (!mvIsDM()) return null;
  const onOther = spec.mapId && spec.mapId !== state.viewMapId && state.maps.find(m => m.id === spec.mapId);
  const hasPos = isFinite(spec.x) && isFinite(spec.y) && spec.x !== null && spec.y !== null;
  if (!onOther && !hasPos) {
    const made = placeTokens({ ...spec, size: mvSizeNum(spec.size), type: spec.type || 'enemy' }, 1);
    if (made[0]) { Object.assign(made[0], spec.charId ? { charId: spec.charId } : {}); return made[0].id; }
    return null;
  }
  const list = onOther ? (onOther.tokens = onOther.tokens || []) : mapState.tokens;
  const t = {
    id: spec.id || newTokenId(), name: onOther ? (spec.name || 'Token') : numberedNames(spec.name || 'Token', 1)[0],
    type: spec.type || 'enemy', size: mvSizeNum(spec.size), charId: spec.charId || '', img: spec.img || null,
    hidden: !!spec.hidden, x: hasPos ? +spec.x : 0.5, y: hasPos ? +spec.y : 0.5,
    ...(spec.color ? { color: spec.color } : {}), ...(spec.monsterId ? { monsterId: spec.monsterId } : {}),
  };
  list.push(t);
  const m = viewedMap(); if (m) m.tokens = mapState.tokens;
  save(); redrawMap();
  return t.id;
}

// ---- Tool state, toolbar and hints ----
const MV_ICON = {
  move: '<path d="M5 3l14 7-6 2-2 6z"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  area: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/>',
  ping: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
  box: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2"/>',
  cover: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 22 12a14 14 0 0 1-3 3.6M6.3 6.3A14 14 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.3-1"/>',
  fog: '<path d="M4 9h13a3 3 0 1 0-3-3M3 13h16M5 17h11a3 3 0 1 1-3 3"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  cone: '<path d="M4 12l16-7v14z"/>',
  line: '<path d="M3 10h18v4H3z"/>',
  cube: '<rect x="5" y="5" width="14" height="14"/>',
};
const mvSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${MV_ICON[k] || ''}</svg>`;
const MV_TOOL_HINT = {
  move: () => mvIsDM() ? 'You see through fog. Hidden tokens have a dashed ring. Alt+click to ping.' : 'Drag your token to move · Alt+click to ping',
  ruler: () => 'Drag to measure. 5 ft a square, diagonals too.',
  area: () => 'Pick a shape and size for the spell area.',
  ping: () => 'Click to ping everyone.',
  brush: () => 'Paint to reveal · [ and ] change the brush size',
  box: () => 'Drag a box to reveal a room.',
  cover: () => 'Drag a box to put fog back.',
};
function mvSetTool(tool, keep) {
  if (!keep && tool !== 'area' && mv.area) mvCancelPlacement();
  if (!mvIsDM() && ['brush', 'box', 'cover', 'ping'].includes(tool)) tool = 'move';
  mv.tool = tool;
  mvRenderTools();
  if (!keep) mvHint();
  if (tool === 'area' && !mv.area) mvOpenAreaPop(); else mvCloseAreaPop();
  if (canvas) canvas.style.cursor = mvCursor();
  mvDraw();
}
function mvCursor() {
  if (mv.setup || mv.area || mv.align) return 'crosshair';
  return { move: '', ruler: 'crosshair', ping: 'crosshair', brush: 'none', box: 'crosshair', cover: 'crosshair', area: 'crosshair' }[mv.tool] || '';
}
// ---- Line up grid (Map setup): the DM drags a square over one printed square ----
function mvStartGridAlign() {
  if (!mvIsDM() || !viewedMap()) return;
  if (!mapImage) { showLimitWarning('Upload the map image first.'); return; }
  mvCancelPlacement();
  const m = viewedMap();
  if (m.showGrid === false) { delete m.showGrid; }
  state.showGrid = true;
  mv.align = true;
  canvas.style.cursor = 'crosshair';
  mvFlash('Drag a box over one square of the printed grid. Zoom in first for a closer fit. Esc to stop.', 0);
  mvDraw();
  if (typeof MapSetup !== 'undefined') MapSetup.refresh();
}
function mvStopGridAlign(msg) {
  if (!mv.align) return;
  mv.align = false;
  if (canvas) canvas.style.cursor = mvCursor();
  if (msg) mvFlash(msg); else mvHint();
  mvDraw();
  if (typeof MapSetup !== 'undefined') MapSetup.refresh();
}
function mvFinishGridBox(d) {
  if (!d.b) return;
  const r = mapRect();
  const s = Math.max(Math.abs(d.b.x - d.a.x), Math.abs(d.b.y - d.a.y));
  if (s < 6) { mvFlash('That box is too small. Drag across a whole square.', 0); return; }
  const x0 = d.b.x < d.a.x ? d.a.x - s : d.a.x, y0 = d.b.y < d.a.y ? d.a.y - s : d.a.y;
  const size = Math.round((s / r.scale) * 100) / 100;
  const m = viewedMap(); if (!m) return;
  m.gridSize = Math.max(5, Math.min(300, size));
  m.gridOffX = Math.round((((x0 - r.x) / r.scale) % m.gridSize + m.gridSize) % m.gridSize * 100) / 100;
  m.gridOffY = Math.round((((y0 - r.y) / r.scale) % m.gridSize + m.gridSize) % m.gridSize * 100) / 100;
  save();
  syncGridControls();
  mvStopGridAlign('Grid lined up. Use the fine-tune buttons if it drifts across the map.');
}
// Fine-tune: dx, dy move the grid; ds grows or shrinks the squares (all in map px)
function nudgeGrid(dx, dy, ds) {
  const m = viewedMap(); if (!m) return;
  if (ds) m.gridSize = Math.round(Math.max(5, Math.min(300, mapGridSize() + ds)) * 100) / 100;
  if (dx) m.gridOffX = Math.round(((+m.gridOffX || 0) + dx) * 100) / 100;
  if (dy) m.gridOffY = Math.round(((+m.gridOffY || 0) + dy) * 100) / 100;
  save();
  syncGridControls();
  redrawMap();
}
function setMapHasGrid(on) {
  const m = viewedMap(); if (!m) return;
  if (on) { delete m.showGrid; state.showGrid = true; } else { m.showGrid = false; mvStopGridAlign(); }
  save();
  syncGridControls();
  redrawMap();
}

function mvRenderTools() {
  if (!mv.tools) return;
  const dm = mvIsDM();
  const b = (tool, label, act) => `<button type="button" class="mv-btn${mv.tool === tool && !act ? ' on' : ''}" ${act ? `data-act="${act}"` : `data-tool="${tool}"`} aria-pressed="${mv.tool === tool && !act}" title="${label}">${mvSvg(tool)}<span>${label}</span></button>`;
  let html = `<div class="mv-group" role="toolbar" aria-label="Map tools">${b('move', 'Move')}${b('ruler', 'Measure')}${b('area', 'Spell area')}${dm ? b('ping', 'Ping') : ''}</div>`;
  if (dm) {
    const on = mvFogOn();
    html += `<div class="mv-group mv-fog" role="toolbar" aria-label="Fog of war">
      ${b('brush', 'Reveal brush')}${b('box', 'Reveal box')}${b('cover', 'Cover again')}
      <button type="button" class="mv-btn mv-fogswitch${on ? ' lit' : ''}" data-act="fog" aria-pressed="${on}" title="${on ? 'Fog is on for this map. Click to turn it off.' : 'Fog is off for this map. Click to cover the whole map.'}">${mvSvg('fog')}<span>${on ? 'Fog on' : 'Fog off'}</span></button>
    </div>`;
  }
  mv._fogOnShown = dm && mvFogOn();
  if (html !== mv._toolsHtml) { mv._toolsHtml = html; mv.tools.innerHTML = html; }
}
function mvOpenAreaPop() {
  if (!mv.pop) return;
  const shapes = [['circle', 'Circle'], ['cone', 'Cone'], ['line', 'Line'], ['cube', 'Cube']];
  const mine = mvAreas().filter(a => mvIsDM() || a.by === Session.clientId || mvIsMine(a.charId)).length;
  mv.pop.innerHTML = `<div class="mv-pop-title">Spell area</div>
    <div class="mv-shapes">${shapes.map(([k, l]) => `<button type="button" class="mv-btn" data-shape="${k}">${mvSvg(k)}<span>${l}</span></button>`).join('')}</div>
    <label class="mv-size">Size <input type="number" min="5" max="120" step="5" value="${mv.lastSize || ''}" placeholder="auto" aria-label="Size in feet"> ft</label>
    <div class="mv-pop-note">Circle: radius. Cone and line start at your token.</div>
    ${mine ? `<button type="button" class="mv-link" data-act="clear-areas">${mvIsDM() ? 'Remove all areas' : 'Remove my areas'} (${mine})</button>` : ''}`;
  mv.pop.hidden = false;
}
function mvCloseAreaPop() { if (mv.pop) mv.pop.hidden = true; }
// Short message on the map; ms = 0 keeps it until the next one
function mvFlash(text, ms) {
  if (!mv.hintEl) return;
  clearTimeout(mv.hintTimer);
  mv.hintEl.textContent = text;
  mv.hintEl.classList.add('flash');
  if (ms !== 0) mv.hintTimer = setTimeout(mvHint, ms || 3500);
}
function mvHint() {
  if (!mv.hintEl) return;
  clearTimeout(mv.hintTimer);
  mv.hintEl.classList.remove('flash');
  mv.hintEl.textContent = (MV_TOOL_HINT[mv.tool] || MV_TOOL_HINT.move)();
}

function mvBuildStage() {
  if (mv.stage) return;
  const stage = document.createElement('div');
  stage.className = 'mv-stage mv-home';
  const popup = document.getElementById('token-popup');
  canvas.parentNode.insertBefore(stage, canvas);
  stage.appendChild(canvas);
  if (popup) stage.appendChild(popup);
  stage.insertAdjacentHTML('beforeend', `<div class="mv-tools"></div><div class="mv-pop" hidden></div>
    <div class="mv-zoom" role="group" aria-label="Zoom"><button type="button" class="mv-btn" data-act="zoomout" title="Zoom out" aria-label="Zoom out">−</button><button type="button" class="mv-btn" data-act="fit" title="Fit the whole map">Fit</button><button type="button" class="mv-btn" data-act="zoomin" title="Zoom in" aria-label="Zoom in">+</button></div>
    <div class="mv-hint" aria-live="polite"></div>`);
  mv.stage = stage;
  mv.tools = stage.querySelector('.mv-tools');
  mv.pop = stage.querySelector('.mv-pop');
  mv.zoom = stage.querySelector('.mv-zoom');
  mv.hintEl = stage.querySelector('.mv-hint');
  stage.addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || !stage.contains(btn)) return;
    if (btn.dataset.tool) {
      if (btn.dataset.tool === 'area' && mv.tool === 'area') {
        if (mv.area) { mvCancelPlacement(); mvSetTool('area'); } else mvSetTool('move'); // a second click closes it
        return;
      }
      mvSetTool(btn.dataset.tool); return;
    }
    if (btn.dataset.shape) {
      const v = +mv.pop.querySelector('input')?.value;
      mv.lastSize = v || '';
      mvPlaceArea({ shape: btn.dataset.shape, sizeFt: v || MV_AREA_DEFAULT[btn.dataset.shape] });
      return;
    }
    const act = btn.dataset.act;
    if (act === 'fog') mvSetFog(!mvFogOn());
    else if (act === 'zoomin') zoomMap(1.25);
    else if (act === 'zoomout') zoomMap(1 / 1.25);
    else if (act === 'fit') resetMapView();
    else if (act === 'clear-areas') { mvClearAreas(mvIsDM()); mvCloseAreaPop(); mvSetTool('move'); }
  });
  mvRenderTools();
  mvHint();
}
function mvResize() {
  if (!mv.stage || !canvas) return;
  const w = mv.stage.clientWidth, h = mv.stage.clientHeight;
  if (!w || !h) return; // hidden: wait until it shows again
  DPR = window.devicePixelRatio || 1;
  VW = w; VH = h;
  canvas.width = Math.round(w * DPR);
  canvas.height = Math.round(h * DPR);
  mapState.tokens = migrateTokenCoords(mapState.tokens);
  redrawMap();
}
// Move the map (canvas, popup, tools) into el, or back to the Battle Map panel
function mvMount(el) {
  if (!canvas) { if (typeof initMap === 'function' && document.getElementById('map-canvas')) initMap(); if (!canvas) return; }
  const home = document.getElementById('map-viewport');
  const target = el || home;
  if (!target) return;
  if (el) mv.mountEl = el;
  // Mounting again into the same element (e.g. from a ResizeObserver) only resizes and redraws:
  // no listeners are added here, and this device's zoom and pan are kept
  const moved = mv.stage.parentNode !== target;
  if (moved) {
    if (getComputedStyle(target).position === 'static') target.style.position = 'relative';
    target.appendChild(mv.stage);
    mv.stage.classList.toggle('mv-home', !el);
    mv.stage.classList.toggle('mv-mounted', !!el);
    mapView = { zoom: 1, panX: 0, panY: 0 }; // a new place starts with the whole map in view
    updateZoomLabel();
  }
  mvResize();
}

// ---- Drawing ----
function mvDraw() {
  if (!canvas || !ctx || !VW) return false;
  // The box changed size and the ResizeObserver hasn't run yet (e.g. a background tab)
  if (mv.stage && mv.stage.clientWidth && mv.stage.clientHeight && (mv.stage.clientWidth !== VW || mv.stage.clientHeight !== VH)) { mvResize(); return false; }
  const dm = mvIsDM();
  const now = performance.now();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const rect = mapRect();
  const gs = gridPx();
  ctx.clearRect(0, 0, VW, VH);

  // The room: a dark void, the map fitted without stretching, warm torchlight in the middle
  ctx.fillStyle = mvCol('--c-inset', '#0C0907');
  ctx.fillRect(0, 0, VW, VH);
  if (mapImage) {
    ctx.drawImage(mapImage, rect.x, rect.y, rect.w, rect.h);
  } else {
    ctx.fillStyle = mvCol('--c-muted', '#AE9E84');
    ctx.font = `italic 19px ${MV_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(dm ? 'Upload a map image to begin' : 'The DM has not shown a map yet', VW / 2, VH / 2);
  }
  const torch = ctx.createRadialGradient(VW / 2, VH * 0.48, 0, VW / 2, VH * 0.48, Math.max(VW, VH) * 0.62);
  torch.addColorStop(0, 'rgba(240,168,90,0.13)');
  torch.addColorStop(0.55, 'rgba(240,168,90,0.03)');
  torch.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = torch;
  ctx.fillRect(0, 0, VW, VH);

  // Grid, over the map area only
  if (mapImage && effectiveShowGrid() && gs >= 6) {
    ctx.strokeStyle = mv.align ? 'rgba(159,217,230,0.55)' : 'rgba(236,225,203,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const g = gridOrigin();
    for (let x = g.x - Math.floor((g.x - rect.x) / gs) * gs; x <= rect.x + rect.w + 0.5; x += gs) { ctx.moveTo(Math.round(x) + 0.5, rect.y); ctx.lineTo(Math.round(x) + 0.5, rect.y + rect.h); }
    for (let y = g.y - Math.floor((g.y - rect.y) / gs) * gs; y <= rect.y + rect.h + 0.5; y += gs) { ctx.moveTo(rect.x, Math.round(y) + 0.5); ctx.lineTo(rect.x + rect.w, Math.round(y) + 0.5); }
    ctx.stroke();
  }

  // Players: foes and NPCs sit under the fog, the party stays visible above it.
  // The DM sees through the fog, so every token is drawn above the hatch.
  const fog = mvFogOps();
  const isPC = t => t.type === 'player' || !!t.charId;
  const above = t => dm || isPC(t);
  mapState.tokens.forEach(t => { if (!above(t) && !t.hidden) drawToken(t, gs); });
  if (fog.length) mvDrawFog(rect, fog, dm);
  mapState.tokens.forEach(t => { if (above(t) && (!t.hidden || dm)) drawToken(t, gs); });

  // Spell areas (everyone's), then whatever is being aimed or dragged
  mv.areaHits = mvAreas().map(a => mvDrawArea(a, false)).filter(Boolean);
  const pend = mvPendingArea();
  if (pend) mvDrawArea(pend, true);
  else if (mv.area && mv.area.needOrigin && mv.hover) mvDot(mv.hover.x, mv.hover.y);
  if (mv.setup && mv.hover) mvDrawSetupGhost();
  mvDrawDrag(gs);
  if (mv.ruler) mvDrawRuler();
  const live = mvDrawPings(now);
  return live;
}
function mvDot(x, y) {
  ctx.save();
  ctx.fillStyle = mvCol('--c-overlay', '#9FD9E6');
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function mvDrawSetupGhost() {
  const specs = mv.setup.specs;
  const maxSize = Math.max(...specs.map(s => s.size || 1));
  const spots = clusterPositions(specs.length, maxSize, pxToFrac(mv.hover.x, mv.hover.y));
  const gs = gridPx();
  ctx.save();
  spots.forEach((s, i) => {
    const sz = specs[i].size || 1, r = sz === 1 ? gs * 0.42 : (sz * gs) / 2 - gs * 0.08;
    const p = fracToPx(s);
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(58,29,24,0.6)'; ctx.fill();
    ctx.setLineDash([5, 4]); ctx.lineWidth = 2.5; ctx.strokeStyle = specs[i].color || mvCol('--c-foe', '#C24A3E'); ctx.stroke();
  });
  ctx.restore();
}
function mvDrawLine(a, b, label) {
  const ov = mvCol('--c-overlay', '#9FD9E6');
  ctx.save();
  ctx.strokeStyle = ov; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.setLineDash([9, 6]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ov;
  ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill();
  mvPill(label, (a.x + b.x) / 2, (a.y + b.y) / 2 - 20);
  ctx.restore();
}
function mvDrawRuler() {
  const a = fracToPx(mv.ruler.a), b = fracToPx(mv.ruler.b);
  mvDrawLine(a, b, mv.ruler.label);
}
function mvDrawDrag(gs) {
  const d = mv.drag;
  const ov = mvCol('--c-overlay', '#9FD9E6');
  if (d && d.kind === 'tok') {
    const ft = mvFeetBetween({ x: d.x0, y: d.y0 }, d.t, d.t.size);
    mvDrawLine(fracToPx({ x: d.x0, y: d.y0 }), fracToPx(d.t), ft + ' ft');
  } else if (d && d.kind === 'gridbox' && d.b) {
    const s = Math.max(Math.abs(d.b.x - d.a.x), Math.abs(d.b.y - d.a.y));
    const x0 = d.b.x < d.a.x ? d.a.x - s : d.a.x, y0 = d.b.y < d.a.y ? d.a.y - s : d.a.y;
    ctx.save();
    ctx.fillStyle = mvAlpha(ov, 0.15); ctx.strokeStyle = ov; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x0, y0, s, s); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (d && (d.kind === 'box' || d.kind === 'cover') && d.b) {
    const a = fracToPx(d.a), b = fracToPx(d.b);
    ctx.save();
    ctx.fillStyle = d.kind === 'cover' ? 'rgba(6,4,3,0.45)' : mvAlpha(ov, 0.12);
    ctx.strokeStyle = ov; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // The reveal brush shows its size as a ring under the pointer
  if (mv.tool === 'brush' && mv.hover && mvIsDM()) {
    ctx.save();
    ctx.strokeStyle = ov; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(mv.hover.x, mv.hover.y, mv.brushR * gs, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// Whole redraw: the canvas and the token list beside it
function redrawMap() {
  if (!canvas || !ctx) return;
  if (mvDraw()) mvAnimate();
  renderTokenList();
}

// Initials for a token: "Ad" for Adelaide, "G2" for Ghoul 2
function mvInitials(name) {
  name = (name || '?').trim();
  const num = name.match(/(\d+)$/);
  if (num) return name.charAt(0).toUpperCase() + num[1];
  const parts = name.split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.charAt(0).toUpperCase() + (name.charAt(1) || '').toLowerCase();
}
function mvTokenColor(t) {
  if (t.charId && window.Session) return Session.colorOf(t.charId);
  if (t.type === 'player') return mvCol('--c-bronze-hi', '#C8A877');
  if (t.color) return t.color;
  if (t.type === 'npc') return mvCol('--c-bronze-hi', '#C8A877');
  return mvCol('--c-foe', '#C24A3E');
}
function mvIsTurnToken(t) {
  const e = window.Session && Session.currentEntry();
  if (!e) return false;
  return (e.tokenId && e.tokenId === t.id) || (e.charId && e.charId === t.charId);
}

function drawToken(t, gs) {
  const sz = t.size || 1;
  const r = sz === 1 ? gs * 0.42 : (sz * gs) / 2 - gs * 0.08;
  if (r < 1) return;
  const cx = tokX(t), cy = tokY(t);
  const pc = t.type === 'player' || !!t.charId;
  const ch = t.charId ? state.characters.find(c => c.id === t.charId) : null;
  const down = !!ch && ch.currentHp <= 0;
  const ring = mvTokenColor(t);
  const lw = Math.max(2.5, r * 0.17);
  ctx.save();

  // Whose turn it is: a soft fire glow
  if (mvIsTurnToken(t)) {
    ctx.save();
    ctx.shadowColor = mvCol('--c-fire-glow', 'rgba(233,160,74,.45)');
    ctx.shadowBlur = Math.max(10, r * 0.9);
    ctx.strokeStyle = mvCol('--c-fire', '#E9A04A');
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(cx, cy, r + lw * 0.5 + Math.max(3, r * 0.18), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  ctx.globalAlpha = t.hidden ? 0.5 : down ? 0.55 : 1;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = pc ? '#3b2c24' : '#3a1d18';
  ctx.fill();

  let drewImg = false;
  if (t.img) {
    let cached = tokenImgCache[t.id];
    if (!cached || cached._src !== t.img) {
      // New token or changed image (for example a new portrait)
      cached = tokenImgCache[t.id] = new Image();
      cached._src = t.img;
      cached.onload = () => redrawMap();
      cached.src = t.img;
    }
    if (cached.complete && cached.naturalWidth) {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      if (down) ctx.filter = 'grayscale(1)';
      ctx.drawImage(cached, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      drewImg = true;
    }
  }
  if (!drewImg) {
    ctx.fillStyle = mvCol('--c-text', '#ECE1CB');
    ctx.font = `700 ${Math.max(9, r * 0.72)}px ${MV_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mvInitials(t.name), cx, cy + r * 0.04);
  }

  // Coloured ring: solid, or dashed when the token is hidden from players
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = down ? mvCol('--c-faint', '#7E705C') : ring;
  ctx.lineWidth = lw;
  ctx.setLineDash(t.hidden ? [Math.max(4, r * 0.35), Math.max(3, r * 0.25)] : []);
  ctx.stroke();
  ctx.setLineDash([]);

  // Name under the token you point at (or drag); initials are enough otherwise
  if (mv.hoverTok === t.id || mapState.dragging === t) {
    ctx.globalAlpha = t.hidden ? 0.6 : 1;
    ctx.font = `600 14px ${MV_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = (t.name || '') + (t.hidden ? ' (hidden)' : '');
    const w = ctx.measureText(label).width + 12, y = cy + r + lw / 2 + 11;
    ctx.fillStyle = 'rgba(8,6,5,0.72)';
    ctx.beginPath(); mvRoundRect(cx - w / 2, y - 9, w, 18, 9); ctx.fill();
    ctx.fillStyle = mvCol('--c-text', '#ECE1CB');
    ctx.fillText(label, cx, y + 1);
  }
  ctx.restore();
}

const tokenImgCache = {};

// prefer(t): when tokens overlap, return the first one that passes (e.g. one you can move)
function getTokenAt(x, y, prefer) {
  const gs = gridPx();
  const dm = mvIsDM();
  const fog = dm ? [] : mvFogOps();
  const rect = mapRect();
  let first = null;
  for (let i = mapState.tokens.length - 1; i >= 0; i--) {
    const t = mapState.tokens[i];
    if (t.hidden && !dm) continue;
    // Players can't find foes under the fog by hovering
    if (!dm && fog.length && !(t.type === 'player' || t.charId) && mvFogged(t, fog, rect)) continue;
    const sz = t.size || 1;
    const r = sz === 1 ? gs * 0.42 : (sz * gs) / 2 - gs * 0.08;
    const dx = x - tokX(t), dy = y - tokY(t);
    if (dx * dx + dy * dy <= r * r) { if (!prefer || prefer(t)) return t; first = first || t; }
  }
  return first;
}

function canMoveToken(t) {
  if (state.currentUser?.isDM) return true;
  return !!t.charId && mvIsMine(t.charId);
}

// Pointer: drag a token you can move; drag empty space to pan (right or middle drag pans with any tool);
// wheel to zoom (zoom and pan are this device's own view)
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function onMapMouseDown(e) {
  if (e.target !== canvas) return;
  const { x, y } = canvasPoint(e);
  if (x < 0 || y < 0 || x > VW || y > VH) return;
  const dm = mvIsDM();
  mv.hover = { x, y };
  mvCloseAreaPop();
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }

  if (mv.setup) {
    if (e.button === 0) {
      const s = mv.setup; mv.setup = null;
      const ids = mvDropSetup(s.specs, pxToFrac(x, y), s.opts && s.opts.replace);
      s.resolve && s.resolve(ids);
      mvFlash(`Placed ${ids.length} token${ids.length === 1 ? '' : 's'}${s.specs.every(z => z.hidden) ? ', hidden from players' : ''}.`);
      canvas.style.cursor = mvCursor();
    } else mvCancelPlacement();
    return;
  }
  if (mv.align && dm) {
    if (e.button === 0) { mv.drag = { kind: 'gridbox', a: { x, y }, b: null }; return; }
    mvStopGridAlign(); return;
  }
  if (e.button === 0 && (e.altKey || (mv.tool === 'ping' && dm))) { mvSendPing(x, y); return; }
  // An area's x, or right-click inside an area, removes it
  const xHit = mv.areaHits.find(h => h.xBtn && (x - h.xBtn.cx) ** 2 + (y - h.xBtn.cy) ** 2 <= (h.xBtn.r + 3) ** 2);
  if (e.button === 0 && xHit) { mvRemoveArea(xHit.id); return; }
  if (e.button === 2) {
    if (mv.area) { mvCancelPlacement(); return; }
    const inA = mv.areaHits.slice().reverse().find(h => h.removable && mvInGeom(h.g, x, y));
    if (inA) { mvRemoveArea(inA.id); return; }
  }
  if (e.button === 1 || e.button === 2) { mvStartPan(x, y); return; }
  if (e.button !== 0) return;

  if (mv.tool === 'area') { if (mv.area) mvClickArea(x, y); else mvOpenAreaPop(); return; }
  if (mv.tool === 'ruler') {
    const a = mvSnapCentre(pxToFrac(x, y));
    clearTimeout(mv.rulerTimer);
    mv.drag = { kind: 'ruler' };
    mv.ruler = { a, b: a, label: '0 ft' };
    mvDraw(); return;
  }
  if (dm && mv.tool === 'brush') {
    mv.drag = { kind: 'brush', last: null };
    mvBrushAt(x, y);
    return;
  }
  if (dm && (mv.tool === 'box' || mv.tool === 'cover')) {
    const a = pxToFrac(x, y);
    mv.drag = { kind: mv.tool, a, b: null };
    return;
  }
  // Move tool
  const t = getTokenAt(x, y, canMoveToken);
  if (t && canMoveToken(t)) {
    mapState.dragging = t;
    mapState.offsetX = x - tokX(t);
    mapState.offsetY = y - tokY(t);
    mv.drag = { kind: 'tok', t, x0: t.x, y0: t.y, sx: x, sy: y, moved: false };
    hideTokenPopup();
    canvas.style.cursor = 'grabbing';
  } else {
    hideTokenPopup();
    mvStartPan(x, y, t);
  }
}
function mvStartPan(x, y, tok) {
  mapState.panning = { x, y, panX: mapView.panX, panY: mapView.panY };
  mv.drag = { kind: 'pan', sx: x, sy: y, tok: tok || null, moved: false };
  canvas.style.cursor = 'grabbing';
}
function mvBrushAt(x, y) {
  const gs = gridPx(), rect = mapRect();
  const rPx = mv.brushR * gs;
  const d = mv.drag, last = d.last;
  const dist = last ? Math.hypot(x - last.x, y - last.y) : 0;
  if (last && dist < rPx * 0.5) return;
  // Fill gaps when the pointer moves fast; circles 3/4 of a radius apart still leave no gaps
  const steps = last ? Math.max(1, Math.ceil(dist / (rPx * 0.75))) : 1;
  d.circles = d.circles || [];
  let added = false;
  for (let i = 1; i <= steps; i++) {
    const px = last ? last.x + (x - last.x) * i / steps : x, py = last ? last.y + (y - last.y) * i / steps : y;
    const f = pxToFrac(px, py);
    // Painting back over this stroke adds nothing: skip circles within a third of a radius of one already made
    if (d.circles.some(c => Math.hypot((f.x - c.x) * rect.w, (f.y - c.y) * rect.h) < rPx / 3)) continue;
    d.circles.push(f);
    mvPushFog({ t: 'reveal', kind: 'circle', x: mvRound(f.x), y: mvRound(f.y), r: mvRound(rPx / rect.w) });
    added = true;
  }
  d.last = { x, y };
  if (added) mvDraw();
}

function onMapMouseMove(e) {
  if (!canvas) return;
  const { x, y } = canvasPoint(e);
  mv.hover = { x, y };
  const d = mv.drag;
  if (!d) {
    if (mv.tool === 'move' && !mv.setup && !mv.area) {
      const t = getTokenAt(x, y, canMoveToken);
      canvas.style.cursor = t && canMoveToken(t) ? 'grab' : '';
      const id = t ? t.id : null;
      if (id !== mv.hoverTok) { mv.hoverTok = id; mvDraw(); }
    }
    if (mv.setup || mv.area || mv.tool === 'brush') mvDraw();
    return;
  }
  if (d.kind === 'tok') {
    const gs = gridPx();
    const rect = mapRect();
    const sz = d.t.size || 1;
    if (Math.hypot(x - d.sx, y - d.sy) > 3) d.moved = true;
    // Snap to the grid (measured from the map's corner), then store as fractions of the map
    const g = gridOrigin();
    const cellX = Math.round((x - mapState.offsetX - g.x) / gs - sz / 2);
    const cellY = Math.round((y - mapState.offsetY - g.y) / gs - sz / 2);
    const snapX = g.x + cellX * gs + (sz * gs) / 2;
    const snapY = g.y + cellY * gs + (sz * gs) / 2;
    d.t.x = Math.min(1, Math.max(0, (snapX - rect.x) / rect.w));
    d.t.y = Math.min(1, Math.max(0, (snapY - rect.y) / rect.h));
    mvDraw();
  } else if (d.kind === 'pan') {
    if (Math.hypot(x - d.sx, y - d.sy) > 3) d.moved = true;
    mapView.panX = mapState.panning.panX + (x - mapState.panning.x);
    mapView.panY = mapState.panning.panY + (y - mapState.panning.y);
    mvDraw();
  } else if (d.kind === 'ruler') {
    mv.ruler.b = mvSnapCentre(pxToFrac(x, y));
    mv.ruler.label = mvFeetBetween(mv.ruler.a, mv.ruler.b, 1) + ' ft';
    mvDraw();
  } else if (d.kind === 'brush') {
    mvBrushAt(x, y);
  } else if (d.kind === 'box' || d.kind === 'cover') {
    d.b = pxToFrac(x, y);
    mvDraw();
  } else if (d.kind === 'gridbox') {
    d.b = { x, y };
    mvDraw();
  }
}

function onMapMouseUp(e) {
  const d = mv.drag;
  mv.drag = null;
  mapState.panning = null;
  if (canvas) { try { e && e.pointerId !== undefined && canvas.releasePointerCapture(e.pointerId); } catch (err) { /* not captured */ } }
  if (!d) { mapState.dragging = null; return; }
  if (d.kind === 'tok') {
    const t = d.t;
    mapState.dragging = null;
    const ft = mvFeetBetween({ x: d.x0, y: d.y0 }, t, t.size);
    if (!d.moved || (t.x === d.x0 && t.y === d.y0)) {
      t.x = d.x0; t.y = d.y0;
      showTokenPopup(t, tokX(t), tokY(t));
    } else if (state.currentUser?.isDM) {
      save();
      mvFlash(`Moved ${t.name} ${ft} ft.`);
    } else {
      // Players write only their token's position; the DM's screen folds it into the map
      if (window.fbSaveTokenPos && state.campaignId && state.viewMapId) {
        window.fbSaveTokenPos(state.campaignId, state.viewMapId, t.id, t.x, t.y);
      }
      const m = viewedMap();
      if (m) m.tokens = mapState.tokens;
      cacheLocally();
      // During combat the move counts against this turn's movement
      if (t.charId && window.Session && Session.combat().on && ft > 0) {
        const used = Session.used(t.charId);
        Session.setUsed(t.charId, { moved: (+used.moved || 0) + ft });
      }
      mvFlash(`Moved ${ft} ft. Everyone sees the move straight away.`);
    }
    canvas.style.cursor = mvCursor();
    redrawMap();
  } else if (d.kind === 'pan') {
    if (!d.moved && d.tok) showTokenPopup(d.tok, tokX(d.tok), tokY(d.tok));
    canvas.style.cursor = mvCursor();
  } else if (d.kind === 'ruler') {
    clearTimeout(mv.rulerTimer);
    mv.rulerTimer = setTimeout(() => { mv.ruler = null; mvDraw(); }, 1600);
  } else if (d.kind === 'gridbox') {
    mvFinishGridBox(d);
  } else if (d.kind === 'brush') {
    mvCommitFog();
  } else if ((d.kind === 'box' || d.kind === 'cover') && d.b) {
    const x = Math.max(0, Math.min(d.a.x, d.b.x)), y = Math.max(0, Math.min(d.a.y, d.b.y));
    const x1 = Math.min(1, Math.max(d.a.x, d.b.x)), y1 = Math.min(1, Math.max(d.a.y, d.b.y));
    if (x1 - x > 0.002 && y1 - y > 0.002) {
      mvPushFog({ t: d.kind === 'cover' ? 'cover' : 'reveal', kind: 'rect', x: mvRound(x), y: mvRound(y), w: mvRound(x1 - x), h: mvRound(y1 - y) });
      mvCommitFog();
      mvFlash(d.kind === 'cover' ? 'Covered again. Players no longer see that area.' : 'Revealed. Players now see that area.');
    }
    mvDraw();
  }
}

// Kept for older callers: touch now goes through pointer events
function onTouchStart(e) { onMapMouseDown(e); }
function onTouchMove(e) { onMapMouseMove(e); }
function onTouchEnd(e) { onMapMouseUp(e); }

function mvKey(e) {
  if (!mv.stage || !mv.stage.offsetParent) return; // the map isn't showing
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
  if (e.key === 'Escape') {
    if (mv.align) { mvStopGridAlign(); e.preventDefault(); return; }
    if (mv.setup || mv.area) { mvCancelPlacement(); mvSetTool('move'); e.preventDefault(); return; }
    if (mv.pop && !mv.pop.hidden) { mvCloseAreaPop(); if (mv.tool === 'area') mvSetTool('move'); e.preventDefault(); return; }
    hideTokenPopup();
    return;
  }
  if (typing) return;
  if (mv.tool === 'brush' && (e.key === '[' || e.key === ']')) {
    mv.brushR = Math.max(0.5, Math.min(6, mv.brushR + (e.key === ']' ? 0.5 : -0.5)));
    mvFlash(`Brush: ${Math.round(mv.brushR * 2 * 5)} ft across.`);
    mvDraw();
  }
}

// Session events re-draw the map; showing the old Battle Map panel takes the map back home
let _mvDrawQueued = false;
function mvQueueDraw() {
  if (_mvDrawQueued) return;
  _mvDrawQueued = true;
  requestAnimationFrame(() => { _mvDrawQueued = false; if (mvDraw()) mvAnimate(); });
}
function mvHookSession() {
  if (!window.Session || mv.hooked) return;
  mv.hooked = true;
  Session.on('fog', () => {
    if (!mv.drag || mv.drag.kind !== 'brush') mv.fogLocal = null;
    mv.fogVer++;
    if (mvIsDM() && mvFogOn() !== mv._fogOnShown) mvRenderTools();
    mvQueueDraw();
  });
  ['areas', 'combat', 'chars', 'world', 'me', 'used'].forEach(k => Session.on(k, mvQueueDraw));
  Session.on('pings', mvOnPings);
  Session.on('launch', () => { mvRenderTools(); mvHint(); for (const k in MV_COL) delete MV_COL[k]; mvQueueDraw(); });
  Session.on('panel', id => {
    if (id === 'map') { mvMount(null); return; }
    // Coming back to a screen that had the map mounted: put it back there
    const el = mv.mountEl;
    if (el && document.body.contains(el) && el.closest('.panel')?.id === 'panel-' + id && mv.stage.parentNode !== el) mvMount(el);
  });
}

function showTokenPopup(t, x, y) {
  const popup = document.getElementById('token-popup');
  if (!popup) return;
  const c = t.charId ? state.characters.find(ch => ch.id === t.charId) : null;
  const hpPct = c ? Math.max(0, Math.round(c.currentHp / c.maxHp * 100)) : 0;
  const kind = c ? `${getClass(c.class)} ${c.level}` : t.type === 'npc' ? 'NPC' : t.type === 'player' ? 'Player' : 'Foe';
  popup.innerHTML = `<div class="token-popup-name">${esc(t.name)}</div>
    <div class="token-popup-meta">${esc(kind)}${t.hidden ? ' · hidden from players' : ''}</div>
    ${c ? `<div class="token-popup-hp">
      <div>${c.currentHp} / ${c.maxHp} HP</div>
      <div class="token-popup-bar"><div class="token-popup-fill" style="width:${hpPct}%"></div></div>
    </div>` : ''}`;
  popup.style.left = Math.max(4, Math.min(x + 14, VW - 210)) + 'px';
  popup.style.top = Math.max(4, Math.min(y + 14, VH - 110)) + 'px';
  popup.classList.remove('hidden');
  clearTimeout(showTokenPopup._t);
  showTokenPopup._t = setTimeout(hideTokenPopup, 3000);
}

function hideTokenPopup() {
  document.getElementById('token-popup')?.classList.add('hidden');
}

function renderTokenList() {
  const list = document.getElementById('token-list');
  if (!list) return;
  const isDM = state.currentUser?.isDM;
  const visible = isDM ? mapState.tokens : mapState.tokens.filter(t => !t.hidden);
  if (!visible.length) {
    list.innerHTML = '<div class="ms-empty">Nothing on this map yet.</div>';
    return;
  }
  list.innerHTML = visible.map(t => {
    return `<div class="token-item ${t.hidden ? 'hidden-token' : ''}">
      <div class="token-thumb">${t.img ? `<img src="${t.img}">` : esc(t.name.charAt(0))}</div>
      <div class="token-info">
        <div class="token-name">${esc(t.name)}</div>
        <div class="token-type">${({ player: 'Party', enemy: 'Foe', monster: 'Foe', npc: 'NPC' })[t.type] || t.type}${t.size > 1 ? ' · ' + ['','','Large','Huge','Gargantuan'][t.size] : ''}${t.hidden ? ' · hidden' : ''}</div>
      </div>
      ${isDM ? `<div class="token-acts">
        ${t.charId ? '' : `<button type="button" class="token-act" onclick="duplicateToken('${t.id}')" title="Add another like this">+1</button>`}
        <button type="button" class="token-act" onclick="toggleTokenVisibility('${t.id}')" title="${t.hidden ? 'Players can\'t see it. Click to show it.' : 'Players can see it. Click to hide it.'}">${t.hidden ? 'Show' : 'Hide'}</button>
        <button type="button" class="token-act danger" onclick="removeToken('${t.id}')" title="Take it off the map">Remove</button></div>` : ''}
    </div>`;
  }).join('');
}

function toggleTokenVisibility(id) {
  const t = mapState.tokens.find(x => x.id === id);
  if (t) {
    t.hidden = !t.hidden;
    const activeMap = state.maps.find(m => m.id === state.viewMapId);
    if (activeMap) activeMap.tokens = mapState.tokens;
    save(); redrawMap();
  }
}

// Removes a token from whichever map holds it
function removeToken(id) {
  mapState.tokens = mapState.tokens.filter(x => x.id !== id);
  const activeMap = state.maps.find(m => m.id === state.viewMapId);
  if (activeMap) activeMap.tokens = mapState.tokens;
  state.maps.forEach(m => { if (m.id !== state.viewMapId && (m.tokens || []).some(t => t.id === id)) m.tokens = m.tokens.filter(t => t.id !== id); });
  save(); redrawMap();
}

function refreshTokenCharSelect() {
  const sel = document.getElementById('new-token-char');
  if (!sel) return;
  sel.innerHTML = '<option value="">None</option>';
  state.characters.forEach(c => {
    sel.innerHTML += `<option value="${c.id}">${esc(c.name)} (${getClass(c.class)} ${c.level})</option>`;
  });
}

// ============================================================
// window.MapView: the API other modules use (docs/rework/CONTRACT.md)
// ============================================================
window.MapView = {
  mount: el => mvMount(el || null),
  unmount: () => mvMount(null),
  redraw: () => redrawMap(),
  fit: () => resetMapView(),
  setTool: t => mvSetTool(t),
  tool: () => mv.tool,
  placeArea: spec => mvPlaceArea(spec),
  removeArea: id => mvRemoveArea(id),
  clearAreas: all => mvClearAreas(!!all),
  ping: (x, y) => { // map fractions
    if (!window.Session || !state.viewMapId) return;
    const id = Session.newId('ping');
    Session.set('pings/' + id, { mapId: state.viewMapId, x, y, color: mvMyColor(), by: Session.clientId, t: Date.now() });
    setTimeout(() => Session.set('pings/' + id, null), 4000);
  },
  placeSetup: (creatures, opts) => mvPlaceSetup(creatures, opts),
  cancelPlacement: () => mvCancelPlacement(),
  reveal: ids => mvSetHidden(ids, false),
  hide: ids => mvSetHidden(ids, true),
  addToken: spec => mvAddToken(spec),
  // n tokens of one kind, clustered in the middle of this screen's view, numbered (Ghoul 1, Ghoul 2...); returns ids
  addTokens: (spec, n) => mvIsDM() ? placeTokens({ ...(spec || {}), size: mvSizeNum((spec || {}).size), type: (spec || {}).type || 'enemy' }, n).map(t => t.id) : [],
  removeToken: id => { if (mvIsDM()) removeToken(id); },
  tokens: () => mapState.tokens.slice(),
  fogOn: mapId => mvFogOn(mapId),
  setFog: on => mvSetFog(!!on),
  isFogged: (x, y) => mvFogged({ x, y }),
};
