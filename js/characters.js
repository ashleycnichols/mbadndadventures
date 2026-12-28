// ============================================================
// CHARACTERS
// ============================================================
function renderCharacters() {
  const grid = document.getElementById('characters-grid');
  const isDM = state.currentUser.isDM;
  const chars = isDM
    ? state.characters
    : state.characters.filter(isMine);

  let html = '';
  chars.forEach(c => {
    const hpPct = Math.max(0, Math.round(c.currentHp / c.maxHp * 100));
    const hpColor = hpPct > 60 ? 'var(--green-health)' : hpPct > 25 ? 'var(--amber)' : 'var(--blood)';
    const cardClick = isDM ? `editCharacter('${c.id}')` : `setActiveChar('${c.id}');showPanel('sheet',document.getElementById('sheet-tab'))`;
    html += `<div class="character-card" style="position:relative" onclick="${cardClick}">
      ${isDM ? `<button onclick="event.stopPropagation();confirmDeleteChar('${c.id}')" style="position:absolute;top:0.5rem;right:0.5rem;background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1.1rem;line-height:1;padding:0.2rem 0.4rem;border-radius:2px;transition:color 0.15s" onmouseover="this.style.color='var(--blood)'" onmouseout="this.style.color='var(--text-muted)'" title="Delete character">\u2715</button>` : ''}
      <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:0.3rem">
        ${c.portrait ? `<img src="${c.portrait}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1px solid var(--gold);flex-shrink:0">` : `<div style="width:36px;height:36px;border-radius:50%;background:var(--parchment-dark);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0">🧙</div>`}
        <div style="min-width:0">
          <div class="char-name" style="padding-right:${isDM ? '1.5rem' : '0'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name) || 'Unnamed'}</div>
          <div class="char-meta">${esc(c.player)} \u00b7 ${esc(getRace(c.race))} ${esc(getClass(c.class))} ${c.level}</div>
        </div>
      </div>
      <div class="char-hp-bar"><div class="char-hp-fill" style="width:${hpPct}%;background:${hpColor}"></div></div>
      <div class="char-hp-text">HP: ${c.currentHp} / ${c.maxHp}</div>
    </div>`;
  });

  html += `<div class="add-char-card" onclick="openCreator()"><div class="plus">+</div><div>Create New Character</div></div>`;
  grid.innerHTML = html;

  document.getElementById('char-count-label').textContent = chars.length + ' adventurer' + (chars.length !== 1 ? 's' : '');
  refreshTokenCharSelect();
}

function confirmDeleteChar(id) {
  const c = state.characters.find(x => x.id === id);
  if (!c) return;
  // Show inline confirm overlay
  const existing = document.getElementById('delete-confirm-overlay');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.id = 'delete-confirm-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:4000;display:flex;align-items:center;justify-content:center;padding:1rem';
  overlay.innerHTML = `<div style="background:var(--parchment);border:2px solid var(--blood);border-radius:2px;padding:1.5rem 2rem;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.5)">
    <div style="font-family:var(--font-display);font-size:1rem;color:var(--blood);margin-bottom:0.75rem">Delete Character?</div>
    <div style="font-family:var(--font-heading);font-size:1.1rem;color:var(--text-main);margin-bottom:0.5rem">${esc(c.name) || 'Unnamed'}</div>
    <div style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1.25rem">${esc(getRace(c.race))} ${esc(getClass(c.class))} · Level ${c.level}<br><em>This cannot be undone.</em></div>
    <div style="display:flex;gap:0.75rem;justify-content:center">
      <button class="btn-secondary btn-sm" onclick="document.getElementById('delete-confirm-overlay').remove()">Cancel</button>
      <button class="btn-primary btn-gold btn-sm" style="background:var(--blood);border-color:var(--blood)" onclick="deleteCharacter('${id}')">Delete Forever</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

function deleteCharacter(id) {
  state.characters = state.characters.filter(x => x.id !== id);
  _deletedIds.add(id);
  delete _charSnap[id];
  cacheLocally();
  document.getElementById('delete-confirm-overlay')?.remove();
  renderCharacters();
  if (state.syncEnabled && state.campaignId && window.fbDeleteCharacter) {
    window.fbDeleteCharacter(state.campaignId, id);
    if (state.dmNotes?.[id]) saveDMNote(id, '');
  }
}

function getRace(id) { return RACES.find(r => r.id === id)?.name || id || '?'; }

// ============================================================
// RULES HELPERS (2014 rules), shared by every view
// ============================================================
// The score in use: magic items (js/items.js) can raise it, e.g. Gauntlets of Ogre Power set STR to 19
function abilityScore(ch, ab) { const v = ch?.stats?.[ab] || 10; return window.Items ? Items.score(ch, ab, v) : v; }
function abilityMod(ch, ab) { return Math.floor((abilityScore(ch, ab) - 10) / 2); }
function proficiencyBonus(ch) { return Math.ceil((ch?.level || 1) / 4) + 1; }
function fmtMod(n) { return (n >= 0 ? '+' : '') + n; }

// AC: set by hand (acOverride), else worked out from gear (acBreakdown), else a guess from the class's starting armour
function classDefaultAC(ch) {
  const dex = abilityMod(ch, 'dex'), con = abilityMod(ch, 'con'), wis = abilityMod(ch, 'wis');
  switch (ch?.class) {
    case 'barbarian': return 10 + dex + con;            // Unarmored Defense
    case 'monk':      return 10 + dex + wis;            // Unarmored Defense
    case 'fighter':
    case 'paladin':   return 16;                        // Chain mail
    case 'cleric':
    case 'ranger':    return 14 + Math.min(dex, 2);     // Scale mail
    case 'bard': case 'rogue': case 'warlock':
    case 'artificer': case 'druid': return 11 + dex;    // Leather
    default:          return 10 + dex;                  // No armour
  }
}
// ---- Gear (optional fields; older characters simply don't have them) ----
//   armor: undefined = not set (class guess) | 'none' | an ARMOR id
//   shield: bool · armorBonus / shieldBonus: magic +N · acBonus + acBonusNote: other items (Ring of Protection)
//   weaponBonus: { <weaponId>: N } magic +N to hit and damage · fightingStyles: [FIGHTING_STYLES ids]
const _gearN = v => (Number.isFinite(+v) ? Math.trunc(+v) : 0);
function armorOf(ch) { return ch?.armor && ch.armor !== 'none' ? (ARMOR.find(a => a.id === ch.armor) || null) : null; }
function fightingStylesOf(ch) {
  const s = ch?.fightingStyles;
  return Array.isArray(s) ? s.filter(Boolean) : s && typeof s === 'object' ? Object.values(s).filter(Boolean) : [];
}
function hasFightingStyle(ch, id) { return fightingStylesOf(ch).includes(id); }
// How many fighting styles this character gets (Champion: a second one at 10)
function fightingStyleCount(ch) {
  const fs = FIGHTING_STYLE_CLASSES[ch?.class];
  if (!fs || (ch.level || 1) < fs.level) return 0;
  return 1 + (ch.class === 'fighter' && ch.subclass === 'Champion' && ch.level >= 10 ? 1 : 0);
}
function fightingStyleOptions(ch) { return (FIGHTING_STYLE_CLASSES[ch?.class]?.styles || []).map(id => FIGHTING_STYLES.find(s => s.id === id)).filter(Boolean); }
function weaponMagicBonus(ch, w) { return _gearN(ch?.weaponBonus?.[w?.id]); }

// AC with the sum shown as parts, so the sheet can explain it: { total, parts:[[label, n]], armoured, source }
function acBreakdown(ch) {
  const dex = abilityMod(ch, 'dex'), con = abilityMod(ch, 'con'), wis = abilityMod(ch, 'wis');
  const parts = [], s = typeof activeSub === 'function' ? activeSub(ch) : null;
  const add = (label, n) => { if (n) parts.push([label, n]); };
  const a = armorOf(ch), shield = !!ch.shield;
  let armoured = false, source;
  if (ch.race === 'tortle') {                       // Natural Armor: 17, can't wear armour
    add('Tortle shell', 17); source = 'gear';
  } else if (a) {
    armoured = true; source = 'gear';
    add(a.name, a.ac);
    const d = a.dexCap === 0 ? 0 : a.dexCap ? Math.min(dex, a.dexCap) : dex;
    add('DEX', d);
    add('Magic armour', _gearN(ch.armorBonus));
  } else if (ch.armor === 'none') {
    source = 'gear';
    let base = 10 + dex, label = 'No armour (10 + DEX)';
    if (ch.class === 'barbarian' && 10 + dex + con > base) { base = 10 + dex + con; label = 'Unarmored Defense (10 + DEX + CON)'; }
    if (ch.class === 'monk' && !shield && 10 + dex + wis > base) { base = 10 + dex + wis; label = 'Unarmored Defense (10 + DEX + WIS)'; }
    if (s?.acBase && s.acBase + dex > base) { base = s.acBase + dex; label = 'Draconic Resilience (' + s.acBase + ' + DEX)'; }
    if (RACE_NATURAL_AC[ch.race] && RACE_NATURAL_AC[ch.race] + dex > base) { base = RACE_NATURAL_AC[ch.race] + dex; label = 'Natural armour'; }
    add(label, base);
    if (ch.bladesong && s?.bladesong && !shield) add('Bladesong', Math.max(0, abilityMod(ch, 'int')));
  } else {
    // nothing chosen: today's guess from the class's starting armour
    source = 'guess';
    let g = subArmorGuess(ch, classDefaultAC(ch));
    if (RACE_NATURAL_AC[ch.race]) g = Math.max(g, RACE_NATURAL_AC[ch.race] + abilityMod(ch, 'dex'));
    armoured = ['fighter', 'paladin', 'cleric', 'ranger', 'bard', 'rogue', 'warlock', 'artificer', 'druid'].includes(ch.class) || s?.armor === 'heavy' || s?.armor === 'medium';
    add('Class guess', g);
  }
  if (shield) { add('Shield', 2); add('Magic shield', _gearN(ch.shieldBonus)); }
  if (armoured && hasFightingStyle(ch, 'defense')) add('Defense style', 1);
  add(ch.race === 'warforged' ? 'Integrated Protection' : 'Race', RACE_AC_BONUS[ch.race] || 0);
  add(String(ch.acBonusNote || '').trim() || 'Other items', _gearN(ch.acBonus));
  if (window.Items) Items.acParts(ch, { armoured, shield, parts }).forEach(([l, n]) => add(l, n));   // Ring of Protection, Bracers...
  return { total: parts.reduce((t, p) => t + p[1], 0), parts, armoured, source };
}
function calcAC(ch) {
  if (!ch?.stats) return 10;
  if (Number.isFinite(+ch.acOverride) && ch.acOverride !== '' && ch.acOverride !== null) return +ch.acOverride;
  return acBreakdown(ch).total;
}
function acExplain(ch) {
  return acBreakdown(ch).parts.map(([l, n], i) => (i ? (n < 0 ? ' − ' : ' + ') : '') + l + ' ' + Math.abs(n)).join('');
}
function editAC(id) {
  const c = state.characters.find(x => x.id === id);
  if (!c) return;
  const v = prompt(`Armour Class for ${c.name || 'this character'}.\nLeave blank to work it out from the Gear block (${acBreakdown(c).total}).`, c.acOverride ?? '');
  if (v === null) return;
  const n = parseInt(v, 10);
  if (v.trim() === '' || isNaN(n)) delete c.acOverride; else c.acOverride = n;
  save(); refreshSheets();
}

function raceSpeed(ch) { return RACES.find(r => r.id === ch?.race)?.speed || 30; }
function raceSpeedText(ch) {
  const r = RACES.find(x => x.id === ch?.race);
  const walk = walkSpeed(ch), itemFly = !r?.fly && window.Items && Items.fly(ch);
  return walk + ' ft' + (r?.fly ? `, fly ${r.fly}` : itemFly ? `, fly ${walk} ft` : '') + (r?.swim ? `, swim ${r.swim}` : '');
}
// Walking speed: race + class, then magic items (Boots of Striding and Springing...)
function walkSpeed(ch) { const s = raceSpeed(ch) + classSpeedBonus(ch); return window.Items ? Items.walkSpeed(ch, s) : s; }
// Initiative: DEX modifier, plus proficiency for some races (Harengon: Hare-Trigger)
function initiativeBonus(ch) {
  const prof = RACE_INIT_PROF.includes(ch?.race) ? proficiencyBonus(ch)
    : halfProfOn(ch, 'dex') ? Math.floor(proficiencyBonus(ch) / 2) : 0;   // Jack of All Trades / Remarkable Athlete
  return abilityMod(ch, 'dex') + prof + subInitBonus(ch);
}

function isSaveProficient(ch, ab) { return (CLASSES.find(c => c.id === ch?.class)?.saves || []).includes(ab) || extraSaveProf(ch, ab); }
function saveBonus(ch, ab) { return abilityMod(ch, ab) + (isSaveProficient(ch, ab) ? proficiencyBonus(ch) : 0) + auraBonus(ch) + (window.Items ? Items.saveBonus(ch, ab) : 0); }

function backgroundSkills(ch) {
  const bg = BACKGROUNDS.find(b => b.id === ch?.background);
  return bg ? bg.desc.split(',').map(x => x.trim()) : [];
}
function raceSkills(ch) { return RACE_SKILLS[ch?.race] || []; }
function fixedSkills(ch) { return [...backgroundSkills(ch), ...raceSkills(ch), ...subSkills(ch)]; }
function isSkillProficient(ch, skill) { return fixedSkills(ch).includes(skill) || (ch?.skillProfs || []).includes(skill); }
function hasExpertise(ch, skill) { return isSkillProficient(ch, skill) && (ch?.expertise || []).includes(skill); }
function skillBonus(ch, skill) {
  const sk = SKILL_LIST.find(s => s.name === skill);
  const pb = proficiencyBonus(ch);
  const prof = hasExpertise(ch, skill) ? 2 * pb : isSkillProficient(ch, skill) ? pb : halfProfOn(ch, sk?.ab) ? Math.floor(pb / 2) : 0;
  return abilityMod(ch, sk?.ab) + prof;
}
function passivePerception(ch) { return 10 + skillBonus(ch, 'Perception'); }
function toggleSkillProf(id, skill) {
  const c = state.characters.find(x => x.id === id);
  if (!c) return;
  c.skillProfs = c.skillProfs || [];
  c.expertise = c.expertise || [];
  const fixed = fixedSkills(c).includes(skill);   // background, race and specialty skills are always on
  // Classes with Expertise cycle: not proficient → proficient → expertise → not proficient
  if (canExpertise(c) && isSkillProficient(c, skill) && !c.expertise.includes(skill)) {
    c.expertise.push(skill);
  } else if (c.expertise.includes(skill)) {
    c.expertise = c.expertise.filter(s => s !== skill);
    if (!fixed) c.skillProfs = c.skillProfs.filter(s => s !== skill);
  } else if (!fixed) {
    c.skillProfs = c.skillProfs.includes(skill) ? c.skillProfs.filter(s => s !== skill) : [...c.skillProfs, skill];
  } else return;
  save(); refreshSheets();
}

function spellcastingMod(ch) {
  const cls = casterClass(ch);
  return cls?.spellcaster ? abilityMod(ch, cls.statHp) : 0;
}

// Attack bonus and damage for a weapon: finesse uses the better of STR and DEX,
// ranged uses DEX, otherwise STR. Proficiency only if the class has it.
function weaponAttack(ch, w) {
  if (window.Items) w = Items.weaponView(ch, w);   // Sun Blade: finesse, radiant
  const str = abilityMod(ch, 'str'), dex = abilityMod(ch, 'dex');
  let mod = (w.finesse || isMonkWeapon(ch, w)) ? Math.max(str, dex) : w.range === 'Ranged' ? dex : str;   // Martial Arts uses DEX too
  const proficient = classCanUseWeapon(ch.class, w) || (RACE_WEAPONS[ch.race] || []).includes(w.id) || subWeaponProf(ch, w)
    || (typeof pactBoon === 'function' && pactBoon(ch) === 'blade' && w.range !== 'Ranged');   // Pact of the Blade: proficient with the pact weapon
  if (proficient && activeSub(ch)?.attackStat && w.range !== 'Ranged') mod = Math.max(mod, abilityMod(ch, activeSub(ch).attackStat)); // Hex Warrior
  let dice = w.dmg;
  if (isMonkWeapon(ch, w)) {
    const md = _md(ch);   // martial arts die replaces a smaller weapon die
    const size = d => +(String(d).match(/d(\d+)/)?.[1] || 0);
    if (size(md) > size(dice)) dice = '1' + md;
  }
  const magic = weaponMagicBonus(ch, w);                                           // +N weapon: to hit and damage
  const archery = w.range === 'Ranged' && hasFightingStyle(ch, 'archery') ? 2 : 0;  // Archery: ranged to-hit only
  const atk = mod + (proficient ? proficiencyBonus(ch) : 0) + magic + archery;
  const flat = mod + magic;
  const dmg = dice + (flat ? (flat > 0 ? '+' : '−') + Math.abs(flat) : '');
  // dice / mod / magic let the hand rebuild the damage with situational extras (Dueling, Rage, off-hand)
  const ix = window.Items ? Items.weaponExtra(ch, w) : null;                      // Frost Brand: + 1d6 cold on every hit
  return { atk, dmg, proficient, crit: critRange(ch), dice, mod, magic, archery, extra: ix ? ix.text : '', extraFrom: ix ? ix.from : '' };
}
// Spell attack bonus and save DC, with magic items (Wand of the War Mage, Rod of the Pact Keeper...). null if no spellcasting
function spellAttackBonus(ch) { const cls = casterClass(ch); return cls?.spellcaster ? proficiencyBonus(ch) + abilityMod(ch, cls.statHp) + (window.Items ? Items.spellBonus(ch, 'attack') : 0) : null; }
function spellSaveDC(ch) { const cls = casterClass(ch); return cls?.spellcaster ? 8 + proficiencyBonus(ch) + abilityMod(ch, cls.statHp) + (window.Items ? Items.spellBonus(ch, 'dc') : 0) : null; }

// Racial ability bonuses
function racialBonus(raceId) { return RACES.find(r => r.id === raceId)?.stats || {}; }
function addRacialBonus(stats, raceId, sign = 1) {
  const out = { ...stats };
  Object.entries(racialBonus(raceId)).forEach(([ab, n]) => { out[ab] = (out[ab] || 10) + sign * n; });
  return out;
}

// One-time update (DM's screen): give existing characters their racial bonuses.
// The racialApplied flag makes sure it is never added twice.
// Races restored in November 2026: earlier passes marked their characters as done
// without applying anything, because the app didn't know these races then.
const RESTORED_RACES = ['kobold', 'tortle', 'fairy', 'aarakocra'];
function applyRacialBonusesToExisting() {
  if (!state.currentUser?.isDM || !_charsLoaded) return;
  let changed = false;
  state.characters.forEach(c => {
    if (!c.race) return;
    const missed = c.racialApplied && !c.racialRace && RESTORED_RACES.includes(c.race);
    if (c.racialApplied && !missed) {
      if (!c.racialRace) { c.racialRace = c.race; changed = true; } // record which race's bonus is in the scores
      return;
    }
    const conBefore = abilityMod(c, 'con');
    c.stats = addRacialBonus(c.stats, c.race);
    const conDiff = abilityMod(c, 'con') - conBefore;
    if (conDiff) { c.maxHp += conDiff * c.level; c.currentHp = Math.max(0, c.currentHp + conDiff * c.level); }
    c.racialApplied = true;
    c.racialRace = c.race;
    changed = true;
  });
  if (changed) save();
}

function uploadPortrait(charId, input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    compressImage(e.target.result, 256, 0.85, portrait => {
      const ch = state.characters.find(x => x.id === charId);
      if (!ch) return;
      ch.portrait = portrait;
      // Only the DM changes the map. A player's new portrait reaches the
      // token library and their tokens when the DM's screen receives it.
      if (state.currentUser?.isDM) {
        const active = state.maps.find(m => m.id === state.viewMapId);
        if (active && !mapState.tokens.some(t => t.charId === charId)) {
          mapState.tokens.push({ id: 'tok_' + Date.now(), name: ch.name, type: 'player', charId,
            x: 0.5, y: 0.5, img: portrait, hidden: false, size: 1 });
          active.tokens = mapState.tokens;
        }
        syncPortraitsToWorld();
      }
      save();
      refreshSheets();
      renderCharacters();
      renderTokenLibrary();
      redrawMap();
    });
  };
  reader.readAsDataURL(file);
}
function getClass(id) { return CLASSES.find(c => c.id === id)?.name || id || '?'; }

