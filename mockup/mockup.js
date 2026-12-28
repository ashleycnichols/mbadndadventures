// The Chronicler session mockup. Made-up data; nothing here talks to Firebase.
(function () {
  const CELL = 40;            // map pixels per 5 ft square
  const W = 1000, H = 640;    // map image size

  // ---------- icons (one stroke family) ----------
  const P = {
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    sheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    cursor: '<path d="M5 3l14 7-6 2-2 6z"/>',
    brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
    box: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2"/>',
    cover: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 22 12a14 14 0 0 1-3 3.6M6.3 6.3A14 14 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.3-1"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    area: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/>',
    cone: '<path d="M4 12l16-7v14z"/>',
    ping: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    cards: '<rect x="3" y="6" width="11" height="15" rx="1.5"/><path d="M8 3h11.5A1.5 1.5 0 0 1 21 4.5V18"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4v16M17 4v16"/>',
    vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
    next: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    prev: '<path d="M19 4L9 12l10 8z"/><path d="M5 5v14"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    list: '<path d="M4 6h11M4 11h11M4 16h7"/><path d="M17 13v7"/><circle cx="15" cy="20" r="2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  };
  const ic = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  // ---------- made-up campaign data ----------
  const people = {
    dm:  { name: 'DM', color: 'var(--dm)', hex: '#BFB6A6' },
    ade: { name: 'Adelaide', cls: 'Sorcerer 3', hp: 9, max: 14, ac: 12, pp: 11, color: 'var(--ade)', hex: '#D98AD6' },
    sza: { name: 'Szardrin', cls: 'Rogue 3', hp: 15, max: 15, ac: 14, pp: 14, color: 'var(--sza)', hex: '#7FCB8C' },
    hex: { name: 'Hexxus', cls: 'Monk 3', hp: 0, max: 17, ac: 16, pp: 13, color: 'var(--hex)', hex: '#6FA8E8', down: true, saves: '1 success, 1 fail' },
  };
  const tracker = [
    { id: 'sza', init: 25, pc: true },
    { id: 'ade', init: 18, pc: true },
    { id: 'g2', name: 'Ghoul 2', init: 14, ac: 12, max: 22, dmg: 7 },
    { id: 'g1', name: 'Ghoul 1', init: 13, ac: 12, max: 22, dmg: 0, cond: ['Prone'] },
    { id: 'hex', init: 9, pc: true },
    { id: 'g3', name: 'Ghoul 3', init: null, ac: 12, max: 22, dmg: 0, spare: true },
    { id: 'g4', name: 'Ghoul 4', init: null, ac: 12, max: 22, dmg: 0, spare: true },
  ];
  const S = {
    screen: 'player-combat',
    combat: true,
    round: 2,
    turn: 1, // index into active tracker rows
    usedBy: { // kept per character, so two people on one laptop never share a turn's economy
      ade: { action: false, bonus: true, reaction: false, free: false },
      sza: { action: false, bonus: false, reaction: false, free: false },
    },
    movedBy: { ade: 15, sza: 0 },
    handFor: 'ade',      // shared laptop: whose hand is showing
    lastTurnId: null,    // so the shared hand only auto-switches when the turn changes
    sharedSeen: false,
    map: 'dh-d1',        // the map the players see
    preparedMap: null,   // a map only the DM sees, waiting to be shown
    mapDrawer: false,
    mapPick: null,
    encSel: null,
    track: { id: 'dh-amb', n: 3, t: '1:42', p: 38 },
    addLink: false,
    dice: { expr: '', adv: null, label: '', last: null, hist: [] },
    focus: null,
    tool: 'move',
    shape: 'circle',
    handoutSeen: false,
    selected: 'g2',
    playing: true,
    tokens: [
      { id: 'ade', label: 'Ad', c: 10, r: 6, color: '#D98AD6', pc: true },
      { id: 'sza', label: 'Sz', c: 14, r: 6, color: '#7FCB8C', pc: true },
      { id: 'hex', label: 'Hx', c: 11, r: 8, color: '#6FA8E8', pc: true, down: true },
      { id: 'g1', label: 'G1', c: 13, r: 7, color: '#D0645A' },
      { id: 'g2', label: 'G2', c: 11, r: 10, color: '#D0645A' },
      { id: 'g3', label: 'G3', c: 12, r: 13, color: '#D0645A', hidden: true },
    ],
    fog: [ // applied in order: reveal cuts fog away, cover puts it back
      { t: 'reveal', x: 240, y: 240, w: 560, h: 80 },
      { t: 'reveal', x: 440, y: 120, w: 80, h: 360 },
    ],
    areas: [],
  };
  const cards = [
    { id: 'firebolt', cost: 'action', costText: 'Action', name: 'Fire Bolt', roll: '+5 to hit · 1d10 fire', foot: '120 ft · one target',
      add: 'Roll a d20 and add <b>+5</b>. If you hit, roll <b>1d10</b> fire damage.', what: 'Hurl a mote of fire at a creature or object you can see. Flammable objects it hits catch fire.' },
    { id: 'missile', cost: 'action', costText: 'Action · 1st', name: 'Magic Missile', roll: '3 darts · 1d4+1 force', foot: 'Never misses · 3 of 4 slots', slot: true,
      add: 'No attack roll. Each dart deals <b>1d4+1</b> force. Split darts between targets as you like.', what: 'Three glowing darts strike creatures you can see within 120 ft. Uses one 1st-level slot.' },
    { id: 'burning', cost: 'action', costText: 'Action · 1st', name: 'Burning Hands', roll: '15 ft cone · DC 13 Dex', foot: '3d6 fire · half on a save', slot: true, cone: true,
      add: 'Creatures in the cone make a Dex save against <b>DC 13</b>. They take <b>3d6</b> fire, half if they pass.', what: 'A thin sheet of flame shoots from your hands. Uses one 1st-level slot.' },
    { id: 'quick', cost: 'bonus', costText: 'Bonus', name: 'Quickened Spell', roll: '2 sorcery points', foot: 'Cast a 1-action spell as a bonus',
      add: 'Spend <b>2 sorcery points</b>. The spell you cast this way takes your bonus action instead of your action.', what: 'Metamagic: cast faster. You still only cast one levelled spell per turn.' },
    { id: 'shield', cost: 'reaction', costText: 'Reaction · 1st', name: 'Shield', roll: '+5 AC until your turn', foot: 'When an attack hits you', slot: true,
      add: 'Use it when you are hit. Your AC becomes <b>17</b> until the start of your next turn, which may turn the hit into a miss.', what: 'An invisible barrier of magic. Uses one 1st-level slot and your reaction.' },
    { id: 'more', cost: 'action', costText: 'Action', name: 'Dagger & everyday', roll: 'Dagger +4 · 1d4+2', foot: 'Dash, Dodge, Hide, Help',
      add: 'Dagger: roll a d20 and add <b>+4</b>, then <b>1d4+2</b> piercing. Thrown 20/60 ft.', what: 'Dash doubles your move. Dodge makes attacks against you harder. Disengage lets you leave without being hit. Hide, Help and Ready are here too.' },
  ];
  const help = {
    action: 'An action is your main thing this turn. You get one.',
    bonus: 'A bonus action is a quick extra, only if something gives you one. You get one.',
    reaction: 'A reaction happens outside your turn, when something triggers it. You get one per round.',
    free: 'Sneak Attack costs nothing. It adds damage to one hit, once each turn.',
  };
  const szaCards = [
    { id: 'shortsword', cost: 'action', costText: 'Action', name: 'Shortsword', roll: '+5 to hit · 1d6+3', foot: 'Melee · 5 ft · finesse',
      add: 'Roll a d20 and add <b>+5</b>. If you hit, roll <b>1d6+3</b> piercing.', what: 'A light, quick blade. Good with Sneak Attack.' },
    { id: 'shortbow', cost: 'action', costText: 'Action', name: 'Shortbow', roll: '+5 · 1d6+3', foot: '80/320 ft',
      add: 'Roll a d20 and add <b>+5</b>. If you hit, roll <b>1d6+3</b> piercing. Past 80 ft you roll with disadvantage.', what: 'Shoot from range. Attacking while hidden gives advantage, which turns on Sneak Attack.' },
    { id: 'sneak', cost: 'free', costText: 'No cost', name: 'Sneak Attack', roll: '+2d6 once per turn', foot: 'Needs advantage or an ally next to the target',
      add: 'When you hit with a finesse or ranged weapon, add <b>2d6</b> to the damage. Once per turn.', what: 'You need advantage on the attack, or an ally standing next to the target (and no disadvantage).' },
    { id: 'cunning', cost: 'bonus', costText: 'Bonus', name: 'Cunning Action', roll: 'Dash, Disengage or Hide', foot: 'Hit, then slip away',
      add: 'Use your bonus action to <b>Dash</b>, <b>Disengage</b> or <b>Hide</b>.', what: 'Rogues move fast. Attack, then Disengage and walk off without being hit.' },
    { id: 'everyday', cost: 'action', costText: 'Action', name: 'Dagger & everyday', roll: 'Dagger +5 · 1d4+3', foot: 'Dash, Dodge, Help, Ready',
      add: 'Dagger: roll a d20 and add <b>+5</b>, then <b>1d4+3</b> piercing. Thrown 20/60 ft.', what: 'Dodge makes attacks against you harder. Help gives an ally advantage. Ready, Search and Use an Object are here too.' },
    { id: 'opp', cost: 'reaction', costText: 'Reaction', name: 'Opportunity attack', roll: '+5 · 1d6+3', foot: 'When a foe leaves your reach',
      add: 'When a creature you can see leaves your reach, make one melee attack: <b>+5</b> to hit, <b>1d6+3</b>.', what: 'If you have not used Sneak Attack this turn, it can apply to this hit too.' },
  ];
  const handCards = who => who === 'sza' ? szaCards : cards;
  const freshUsed = () => ({ action: false, bonus: false, reaction: false, free: false });

  // maps the DM can put in front of the players (thumbnails are placeholders)
  const mapGroups = [
    { group: 'Death House', items: [
      { id: 'dh-g', name: 'Ground floor', tint: '#5A4A3B' },
      { id: 'dh-u', name: 'Upper floor', tint: '#54463A' },
      { id: 'dh-a', name: 'Attic', tint: '#4A3F36' },
      { id: 'dh-d1', name: 'Dungeon level 1', sub: '29 · The four-way crossroads', tint: '#3E3329' },
      { id: 'dh-d2', name: 'Dungeon level 2', sub: '38 · Ritual chamber', tint: '#33291F' },
    ] },
    { group: 'Village of Barovia', items: [
      { id: 'vb-sq', name: 'Village square', tint: '#3B4436' },
      { id: 'vb-bm', name: 'Burgomaster\'s mansion', tint: '#454033' },
      { id: 'vb-ch', name: 'Church and graveyard', tint: '#383A3E' },
    ] },
    { group: 'Uploaded', items: [
      { id: 'up-tser', name: 'Tser Pool camp', sub: 'Uploaded by you', tint: '#2F3E44' },
    ] },
  ];
  const allMaps = mapGroups.flatMap(g => g.items.map(m => ({ ...m, place: g.group })));
  const mapById = id => allMaps.find(m => m.id === id);
  const mapTop = m => (m.place === 'Uploaded' ? 'Uploaded' : m.place) + ' · <b>' + (m.sub && m.place !== 'Uploaded' ? m.sub : m.name) + '</b>';
  const mapLabel = m => m.name + (m.sub && m.place !== 'Uploaded' ? ' · ' + m.sub : '');
  const encMap = { 11: 'dh-u', 14: 'dh-u', 15: 'dh-a', 20: 'dh-a', 23: 'dh-d1', 28: 'dh-d1', 29: 'dh-d1', 31: 'dh-d1', 33: 'dh-d1', 34: 'dh-d1', 38: 'dh-d2' };

  // the DM's saved music: YouTube playlists and single videos
  const library = [
    { id: 'dh-amb', name: 'Death House ambience', kind: 'Playlist', tracks: 24, len: '4:30', tag: 'Death House' },
    { id: 'ghoul', name: 'Ghoul fight', kind: 'Video', len: '5:12', tag: 'Combat' },
    { id: 'village', name: 'Barovia village', kind: 'Playlist', tracks: 12, len: '3:50', tag: 'Barovia' },
    { id: 'strahd', name: 'Strahd\'s theme', kind: 'Video', len: '6:05', tag: 'Strahd' },
    { id: 'tavern', name: 'Tavern chatter', kind: 'Playlist', tracks: 9, len: '8:00', tag: 'Tavern' },
  ];
  const libById = id => library.find(l => l.id === id);
  const encounters = [
    ['11', 'Armor', 'Balcony · Animated Armor', true], ['14', 'Broom', 'Storage room · Broom', true],
    ['15', 'Nursemaid', 'Nursemaid suite · Specter', true], ['20', 'Rose & Thorn', 'Children\'s room · 2 Ghosts', true],
    ['23', 'Swarm', 'Family crypts · Insects', true], ['28', 'Grick', 'Larder · Grick', true],
    ['29', 'Ghouls', 'Crossroads · 2 of 4 Ghouls', false, true], ['31', 'Shadows', 'Shrine · 3 of 5 Shadows', false],
    ['33', 'Mimic', 'Cult den · Mimic door', false], ['34', 'Ghast', 'Cult quarters · Ghast', false], ['38', 'Lorghoth', 'Ritual chamber · Shambling mound', false],
  ];

  // ---------- helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isDM = () => S.screen.startsWith('dm');
  const isShared = () => S.screen === 'player-shared';
  const meIds = () => isShared() ? ['ade', 'sza'] : isDM() ? [] : ['ade']; // characters at this laptop
  const handChar = () => isShared() ? S.handFor : 'ade';
  const curId = () => S.combat ? active()[S.turn].id : null;
  const active = () => tracker.filter(t => !t.spare);
  const nameOf = t => t.pc ? people[t.id].name : t.name;
  const colorOf = t => t.pc ? people[t.id].color : 'var(--foe)';
  const hpOf = t => t.pc ? people[t.id].hp : Math.max(0, t.max - t.dmg);
  const maxOf = t => t.pc ? people[t.id].max : t.max;

  function hint(text) { $('#mock-hint').textContent = text; }

  // ---------- pieces ----------
  function topbar() {
    const place = `<span class="place">${mapTop(mapById(S.map))}</span>`;
    const mapBtn = `<button class="btn mapbtn" id="btn-map" aria-expanded="${S.mapDrawer}" aria-haspopup="dialog" title="Change the map players see">${ic('map')}<span class="place">Map: ${mapTop(mapById(S.map))}</span>${ic('chev')}</button>`;
    if (S.screen === 'dm-desk') {
      return `<div class="topbar"><span class="brand">The Chronicler</span><span class="place">DM desk · second screen</span>${mapBtn}<span class="grow"></span>
        <label class="switch"><input type="checkbox" id="combat-switch" ${S.combat ? 'checked' : ''}> Combat</label>
        <button class="btn" data-go="dm-table">${ic('monitor')}Table screen</button></div>`;
    }
    if (isShared()) {
      return `<div class="topbar"><span class="brand">The Chronicler</span>${place}<span class="grow"></span>
        <button class="btn" id="btn-seats">${ic('laptop')}At this laptop: <span class="dot" style="color:var(--ade)"></span>Adelaide, <span class="dot" style="color:var(--sza)"></span>Szardrin</button>
        <button class="btn" id="btn-music">${ic('music')}Music 60%</button>
        <button class="btn" id="btn-handouts">${ic('image')}Handouts</button>
        <button class="btn" data-mock="Opens Adelaide's or Szardrin's sheet beside the map.">${ic('sheet')}Sheets</button>
        <button class="btn" aria-label="Settings" data-mock="Settings: camera, microphone, light or dark.">${ic('gear')}</button></div>`;
    }
    if (isDM()) {
      return `<div class="topbar"><span class="brand">The Chronicler</span>${mapBtn}<span class="grow"></span>
        <label class="switch"><input type="checkbox" id="combat-switch" ${S.combat ? 'checked' : ''}> Combat</label>
        <button class="btn" id="btn-handouts">${ic('image')}Handouts</button>
        <button class="btn" id="btn-tarokka">${ic('cards')}Tarokka</button>
        <button class="btn" data-go="dm-desk">${ic('monitor')}Open desk window</button>
        <button class="btn" aria-label="Settings" data-mock="Settings: camera, microphone, campaign.">${ic('gear')}</button></div>`;
    }
    return `<div class="topbar"><span class="brand">The Chronicler</span>${place}<span class="grow"></span>
      <button class="btn" id="btn-music">${ic('music')}Music 60%</button>
      <button class="btn ${S.screen === 'player-explore' && !S.handoutSeen ? 'lit' : ''}" id="btn-handouts">${ic('image')}Handouts</button>
      <button class="btn" data-mock="Opens your full character sheet beside the map.">${ic('sheet')}My sheet</button>
      <button class="btn" aria-label="Settings" data-mock="Settings: camera, microphone, light or dark.">${ic('gear')}</button></div>`;
  }

  function deal() {
    if (!S.combat) return '<div class="deal-empty"></div>';
    const rows = active();
    return `<div class="deal" aria-label="Turn order"><div class="round">Round ${S.round}<small>${nameOf(rows[S.turn])}'s turn</small></div>
      ${rows.map((t, i) => {
        const down = t.pc ? people[t.id].down : (isDM() ? hpOf(t) === 0 : !!t.out);
        const label = t.pc ? people[t.id].name.slice(0, 2) : 'G' + t.name.slice(-1);
        return `<div class="tc ${i === S.turn ? 'now' : ''} ${down ? 'down' : ''}" title="${nameOf(t)}">
          ${isDM() ? `<span class="init">${t.init}</span>` : ''}
          <div class="por" style="border-color:${colorOf(t)}">${label}</div>${nameOf(t)}</div>`;
      }).join('')}</div>`;
  }

  function seat(id, me) {
    const p = people[id];
    const cur = S.combat && active()[S.turn].id === id;
    const hp = p.max ? `<span class="hp" style="${p.down ? 'color:var(--bad)' : ''}">${p.down ? 'Down' : p.hp + ' / ' + p.max}</span>` : '';
    const sub = p.max ? `<div class="sub">${p.cls} · AC ${p.ac}${p.down ? ' · saves ' + p.saves : ''}</div>` : '<div class="sub">Dungeon Master</div>';
    const bar = p.max ? `<div class="bar"><i style="width:${Math.round(p.hp / p.max * 100)}%;background:${p.color}"></i></div>` : '';
    return `<div class="seat ${cur ? 'now' : ''}" style="border-color:${p.color}">
      ${cur ? `<span class="tag">${me ? 'Your turn' : 'Their turn'}</span>` : ''}
      <span class="mic">${ic('mic')}</span><div class="face"></div>
      <div class="plate"><div class="row"><b>${p.name}${me ? ' (you)' : ''}</b>${hp}</div>${sub}${bar}</div></div>`;
  }

  // one camera, two characters: a single tile with a plate for each
  function pairSeat() {
    const cur = curId();
    const ours = cur === 'ade' || cur === 'sza';
    const mini = id => { const p = people[id]; return `<div class="mini" style="border-color:${p.color}"><div class="row"><span style="color:${p.color}">${p.name}</span><span class="hp">${p.hp} / ${p.max}</span></div>
      <div class="sub">${p.cls} · AC ${p.ac}</div><div class="bar"><i style="width:${Math.round(p.hp / p.max * 100)}%;background:${p.color}"></i></div></div>`; };
    return `<div class="seat pair ${ours ? 'now' : ''}" style="border-color:var(--ade) var(--sza) var(--sza) var(--ade)">
      ${ours ? `<span class="tag">${people[cur].name}'s turn</span>` : ''}
      <span class="mic">${ic('mic')}</span><div class="face"></div><div class="face b"></div>
      <div class="plate"><div class="row"><b>Adelaide &amp; Szardrin (you)</b></div>${mini('ade')}${mini('sza')}</div></div>`;
  }

  function tableHTML() {
    const left = isDM() ? ['ade', 'sza'] : isShared() ? ['pair'] : ['dm', 'ade'];
    const right = isDM() ? ['hex', 'dm'] : isShared() ? ['dm', 'hex'] : ['sza', 'hex'];
    const seatOf = id => id === 'pair' ? pairSeat() : seat(id, id === 'ade' && !isDM());
    const tools = isDM()
      ? `<div class="dmtools" role="toolbar" aria-label="Map tools">
          ${[['move', 'cursor', 'Move'], ['brush', 'brush', 'Reveal brush'], ['box', 'box', 'Reveal box'], ['cover', 'cover', 'Cover again'], ['ruler', 'ruler', 'Measure'], ['area', 'area', 'Spell area'], ['ping', 'ping', 'Ping']]
            .map(([k, i, l]) => `<button class="mt" data-tool="${k}" aria-pressed="${S.tool === k}">${ic(i)}${l}</button>`).join('')}
        </div>`
      : `<div class="maptools" role="toolbar" aria-label="Map tools">
          ${[['move', 'cursor', 'Move'], ['ruler', 'ruler', 'Measure'], ['area', 'area', 'Spell area']]
            .map(([k, i, l]) => `<button class="mt" data-tool="${k}" aria-pressed="${S.tool === k}" title="${l}">${ic(i)}${l}</button>`).join('')}
        </div>`;
    const note = isDM() ? 'You see through fog. Hidden tokens have a dashed ring.' : isShared() ? 'Drag Ad or Sz to move · Alt+click to ping' : 'Drag your token to move · Alt+click to ping';
    let toast = S.screen === 'player-explore' && !S.handoutSeen
      ? `<div class="toast" role="status">The DM showed you a handout: <b>A sealed letter</b><button class="btn small primary" id="open-handout">Open</button></div>` : '';
    if (isDM() && S.preparedMap) {
      const pm = mapById(S.preparedMap);
      toast = `<div class="toast" role="status">${ic('eye')}<span>Preparing <b>${pm.name}</b> · only you see it</span><button class="btn small primary" data-show="${pm.id}">Show to players</button><button class="btn small" id="unprep">Discard</button></div>`;
    }
    return `<div class="table">
      <div class="side">${left.map(seatOf).join('')}</div>
      <div class="mapwrap" id="mapwrap">${tools}${toast}${S.areas.length ? '<button class="btn small mapclear" id="clear-area">' + ic('x') + 'Clear area</button>' : ''}<svg id="map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Battle map"></svg><div class="mapnote">${note}</div></div>
      <div class="side">${right.map(seatOf).join('')}</div>
    </div>`;
  }

  function handHTML() {
    const shared = isShared();
    const who = handChar(), p = people[who], u = S.usedBy[who];
    const cur = active()[S.turn];
    const mine = S.combat && cur.id === who;
    const pill = (k, label) => {
      const off = u[k] || (!mine && k !== 'reaction');
      return `<div class="pill ${off ? 'used' : ''}" title="${help[k]}"><span class="k"><i></i>${label}</span><small>${u[k] ? 'used' : off ? (shared ? 'not yet' : 'on your turn') : 'ready'}</small></div>`;
    };
    const set = handCards(who);
    const lift = mine ? set.find(c => c.cost === 'action' && !u.action) : null;
    const heading = mine ? (shared ? p.name + '\'s turn' : 'Your turn') : 'Waiting · ' + nameOf(cur) + '\'s turn';
    const after = mine ? (30 - S.movedBy[who]) + ' of 30 ft of movement left'
      : u.reaction ? 'Reaction used this round.' : (shared ? p.name + '\'s' : 'Your') + ' reaction is still ready.';
    const tabs = shared ? `<div class="whotabs" role="tablist" aria-label="Whose hand">${['ade', 'sza'].map(id =>
      `<button role="tab" data-hand="${id}" aria-selected="${id === who}"><i style="background:${people[id].color}"></i>${people[id].name}</button>`).join('')}</div>` : '';
    const stats = who === 'sza'
      ? `<b>Szardrin</b><br>Rogue 3 · AC 14 · Speed 30 ft<br>Sneak Attack 2d6, once a turn<br>No spell slots · Thieves' tools +7`
      : `<b>Adelaide</b><br>Sorcerer 3 · AC 12 · Spell DC 13<br>
        <span class="slots">1st <i class="f"></i><i class="f"></i><i class="f"></i><i></i></span>
        <span class="slots">2nd <i class="f"></i><i class="f"></i></span>Sorcery points 1 of 3`;
    return `<div class="hand ${shared ? 'shared' : ''} for-${who}">
      <div class="econ">${tabs}<h2 class="${mine ? 'mine-turn' : ''}">${heading}</h2>${pill('action', 'Action')}${pill('bonus', 'Bonus')}${pill('reaction', 'Reaction')}<p>${after}</p></div>
      <div class="handcol">
        <div class="cards">${set.map(c => {
          const spent = u[c.cost];
          const wait = !spent && !mine && c.cost !== 'reaction';
          return `<button class="card ${spent ? 'spent' : ''} ${wait ? 'wait' : ''} ${lift && lift.id === c.id ? 'lift' : ''}" data-card="${c.id}" aria-label="${c.name}, ${c.costText}${spent ? ', used' : ''}">
            <span class="cost ${c.cost}">${c.costText}</span><span class="nm">${c.name}</span><span class="roll">${c.roll}</span>${spent ? '<span class="foot stamp">Used</span>' : `<span class="foot">${c.foot}</span>`}</button>`;
        }).join('')}</div>
      </div>
      <div class="mine">${stats}${shared && mine ? `<button class="btn small primary endturn" id="end-turn">${ic('next')}End ${p.name}'s turn</button>` : ''}</div>
    </div>`;
  }

  function shelfHTML() {
    const ab = [['STR', 8, -1], ['DEX', 14, 2], ['CON', 14, 2], ['INT', 10, 0], ['WIS', 12, 1], ['CHA', 17, 3]];
    return `<div class="shelf">
      <div class="sheetstrip">
        <div class="abil">${ab.map(([k, v, m]) => `<div class="ab"><small>${k}</small><b>${m >= 0 ? '+' + m : m}</b><span>${v}</span></div>`).join('')}</div>
        <div class="skills"><span><b>Arcana</b> +2</span><span><b>Deception</b> +5</span><span><b>Insight</b> +3</span><span><b>Persuasion</b> +5</span><span><b>Perception</b> +1</span><span>Saves: <b>Con</b> +4 · <b>Cha</b> +5</span><span class="spells">Spells: Fire Bolt, Mage Hand, Prestidigitation, Shocking Grasp, Magic Missile, Burning Hands, Shield, Misty Step</span></div>
        <div class="quick"><b>9 / 14 HP</b><span>AC 12 · Speed 30 ft</span><span>Passive Perception 11</span></div>
      </div></div>`;
  }

  function trayHTML() {
    const cre = (t, st, cls) => `<div class="cre ${cls || ''}"><span class="r">${t}</span>${st}</div>`;
    return `<div class="tray">
      <div class="traybox"><header><h3>${S.combat ? 'Combat on' : 'Exploring'}</h3></header><span class="hint">${S.combat ? 'Players see the turn order and their hand.' : 'Players see the map and their sheet.'}</span></div>
      <div class="traybox"><header><h3>29 · book setup</h3><span class="hint">Book has 4 ghouls, you're running 3</span><span class="grow"></span>
        <button class="btn small" data-mock="Reveals every creature in this setup to the players.">${ic('eye')}Reveal all</button><button class="btn small" data-mock="Puts this map's creatures back where the book places them, hidden.">${ic('reset')}Reset to book setup</button><button class="btn small" data-mock="Opens the monster workshop to add a creature you made.">${ic('plus')}Add from workshop</button></header>
        <div class="creatures">${cre('G1', 'Ghoul 1 <span class="st">· on map</span>')}${cre('G2', 'Ghoul 2 <span class="st">· on map</span>')}${cre('G3', 'Ghoul 3 <span class="st">· hidden</span>', 'hidden')}${cre('G4', 'Ghoul 4 <span class="st">· spare</span>', 'spare')}</div></div>
      <div class="traybox"><header><h3>Handouts</h3></header><span class="hint">A sealed letter · shown<br>Tarokka reading · ready</span></div>
    </div>`;
  }

  function deskHTML() {
    const rows = tracker.map((t, i) => {
      const actIdx = active().indexOf(t);
      const now = S.combat && actIdx === S.turn;
      const hp = hpOf(t), max = maxOf(t);
      const down = t.pc ? people[t.id].down : hp === 0;
      const hpCls = hp === 0 ? 'zero' : hp <= max / 2 ? 'bloodied' : '';
      const ac = t.pc ? people[t.id].ac : t.ac;
      const dmgCell = t.pc ? `<span style="color:var(--muted)">Player tracks</span>`
        : t.spare ? `<button class="btn small" data-bring="${t.id}">${ic('plus')}Bring in</button>`
        : `<input class="dmg" data-dmg="${t.id}" value="${t.dmgText || (t.dmg || '')}" placeholder="e.g. 7+5" aria-label="Damage taken by ${t.name}">`;
      const cond = (t.cond || []).map(c => `<span class="cond">${c}</span>`).join('') + (t.pc && people[t.id].down ? '<span class="cond">Unconscious</span>' : '');
      return `<tr class="${now ? 'now' : ''} ${t.spare ? 'spare' : ''} ${down ? 'down' : ''} ${S.selected === t.id ? 'sel' : ''}" data-row="${t.id}" tabindex="0">
        <td>${now ? `<span style="color:var(--gilt)">${ic('play')}</span>` : ''}</td>
        <td><span class="nmc"><i style="background:${colorOf(t)}"></i>${nameOf(t)}</span></td>
        <td>${t.init ?? '–'}</td><td>${ac}</td>
        <td class="hpc ${hpCls}">${hp} / ${max}</td><td>${dmgCell}</td><td>${cond || '<span style="color:var(--muted)">–</span>'}</td></tr>`;
    }).join('');
    const cur = active()[S.turn];
    const sel = tracker.find(t => t.id === S.selected);
    const rl = (expr, label, text) => `<button class="rl" data-roll="${expr}" data-label="${label}" title="Roll ${expr}">${text}</button>`;
    const stat = sel && !sel.pc ? `<div class="statblock">
        <div><h3>Ghoul</h3><div class="ty">Medium undead, chaotic evil · CR 1 (200 XP)</div></div>
        <div class="kv"><b>AC</b><span>12</span><b>HP</b><span>22 (5d8) · ${sel.name} has ${hpOf(sel)}</span><b>Speed</b><span>30 ft</span><b>Senses</b><span>Darkvision 60 ft, passive Perception 10</span><b>Immune</b><span>Poison; charmed, exhaustion, poisoned</span></div>
        <div class="abil6"><div><small>STR</small>13 (+1)</div><div><small>DEX</small>15 (+2)</div><div><small>CON</small>10 (+0)</div><div><small>INT</small>7 (−2)</div><div><small>WIS</small>10 (+0)</div><div><small>CHA</small>6 (−2)</div></div>
        <div class="act"><b>Bite.</b> ${rl('d20+2', sel.name + ' · Bite', '+2 to hit')}, reach 5 ft. ${rl('2d6+2', sel.name + ' · Bite damage', '9 (2d6+2)')} piercing.</div>
        <div class="act"><b>Claws.</b> ${rl('d20+4', sel.name + ' · Claws', '+4 to hit')}, reach 5 ft. ${rl('2d4+2', sel.name + ' · Claws damage', '7 (2d4+2)')} slashing. Unless the target is an elf or undead, DC 10 Con save or paralysed for 1 minute (repeats the save at the end of each of its turns).</div>
        <div class="note"><h4>Tactics</h4>Surround and claw for paralysis, then bite paralysed targets.</div>
        <div class="note"><h4>This party</h4>Paralysis is the real danger. Melee hits on a paralysed target are automatic crits.</div>
      </div>` : `<div class="empty">Click a monster in the tracker to see its stat block here.</div>`;
    const encActs = n => {
      const m = mapById(encMap[n]);
      if (m.id === S.map) return `<div class="encacts"><span class="em">${ic('map')}Players are on this map: ${m.name}</span></div>`;
      const prepped = S.preparedMap === m.id;
      return `<div class="encacts"><span class="em">${ic('map')}${mapLabel(m)}</span>
        <button class="btn small" data-prep="${m.id}" aria-pressed="${prepped}">${prepped ? 'Prepared' : 'Prepare map'}</button>
        <button class="btn small primary" data-show="${m.id}">Show to players</button>
        <span class="encnote">Players stay on the current map until you show them the new one.</span></div>`;
    };
    const pm = S.preparedMap && mapById(S.preparedMap);
    const prepbar = pm ? `<div class="prepbar">${ic('eye')}<span>Prepared: <b>${pm.name}</b><br><small>Only you see it</small></span><button class="btn small primary" data-show="${pm.id}">Show to players</button></div>` : '';
    return `<div class="desk">
      <div class="rightcol">
        <section class="panel"><header><h2>Death House encounters</h2></header><div class="body">${prepbar}
          ${encounters.map(([n, t, w, done, cur], i) => `<div class="enc ${cur ? 'cur' : ''} ${done ? 'done' : ''} ${S.encSel === n ? 'sel' : ''}" tabindex="0" data-enc="${n}" aria-expanded="${S.encSel === n}"><span class="num">${n}</span><span class="t">${t}</span><input type="checkbox" data-done="${i}" ${done ? 'checked' : ''} aria-label="Done"><span class="w">${w}</span>${S.encSel === n ? encActs(n) : ''}</div>`).join('')}
        </div></section>
        <section class="panel" style="flex:none"><header><h2>Notes</h2></header><div class="body"><textarea style="width:100%;height:72px;background:var(--velvet);border:1px solid var(--line);border-radius:8px;padding:8px;resize:none" aria-label="DM notes">Hexxus failed one death save. Szardrin owes the burgomaster a favour.</textarea></div></section>
      </div>
      <div class="midcol">
      <section class="panel trkpanel"><header><h2>Combat tracker</h2><span class="place">Round ${S.round}</span><span class="grow"></span><button class="btn small" id="roll-init">${ic('dice')}Roll monster initiative</button></header>
        <div class="body"><table class="trk"><thead><tr><th></th><th>Combatant</th><th>Init</th><th>AC</th><th>HP</th><th>Damage taken</th><th>Conditions</th></tr></thead><tbody>${rows}</tbody></table>
        <p style="font-size:13px;color:var(--muted);margin-top:10px">Type damage as a running total, like 7+5. Orange HP is bloodied, red is down. Players never see monster HP.</p></div>
        <div class="turnbar" ${S.combat ? '' : 'hidden'}><span class="now-name">Now: <b>${nameOf(cur)}</b> · next ${nameOf(active()[(S.turn + 1) % active().length])}</span><span class="grow"></span><button class="btn primary" id="next-turn">${ic('next')}Next turn</button></div>
      </section>
      ${diceHTML()}
      </div>
      <div class="rightcol">
        <section class="panel statpanel"><header><h2>Stat block</h2></header><div class="body">${stat}</div></section>
        ${musicHTML()}
      </div>
    </div>`;
  }

  function musicHTML() {
    const tr = libById(S.track.id), pl = tr.kind === 'Playlist';
    const meta = l => l.kind === 'Playlist' ? `Playlist · ${l.tracks} tracks` : 'Video';
    const sug = libById('ghoul');
    return `<section class="panel musicpanel"><header><h2>Music</h2><span class="grow"></span><span class="vol">${ic('vol')}Your volume<input type="range" min="0" max="100" value="45" aria-label="Your volume"></span></header><div class="body music">
      ${S.track.id !== sug.id ? `<div class="suggest">${ic('music')}<span>Suggested for this fight: <b>${sug.name}</b></span><button class="btn small" data-play="${sug.id}">${ic('play')}Play</button></div>` : ''}
      <div class="np"><div class="ctl">
          ${pl ? `<button class="btn small icon-only" id="prev-track" aria-label="Previous track" title="Previous track" ${S.track.n === 1 ? 'disabled' : ''}>${ic('prev')}</button>` : ''}
          <button class="btn small" id="play">${ic(S.playing ? 'pause' : 'play')}${S.playing ? 'Pause' : 'Play'}</button>
          ${pl ? `<button class="btn small icon-only" id="next-track" aria-label="Next track" title="Next track" ${S.track.n === tr.tracks ? 'disabled' : ''}>${ic('next')}</button>` : ''}
        </div><div class="nptxt"><b>${tr.name}</b><br><span>${pl ? `Track ${S.track.n} of ${tr.tracks} · ` : 'Video · '}${S.track.t} of ${tr.len}</span></div></div>
      <div class="prog"><i style="width:${S.track.p}%"></i></div>
      <div class="libhead"><h3>Library</h3><span class="hint">One click plays it for everyone</span><span class="grow"></span><button class="btn small" id="add-link" aria-expanded="${S.addLink}">${ic('plus')}Add link</button></div>
      ${S.addLink ? `<div class="addlink"><input type="text" id="al-url" placeholder="Paste a YouTube video or playlist link" aria-label="YouTube link">
        <input type="text" id="al-name" placeholder="Name it, e.g. Wolves at night" aria-label="Name">
        <div class="acts"><button class="btn small primary" id="al-save">Save to library</button><button class="btn small" id="al-cancel">Cancel</button></div></div>` : ''}
      <div class="lib" role="list">${library.map(l => `<button class="libitem ${l.id === S.track.id ? 'on' : ''}" role="listitem" data-play="${l.id}">
          <span class="k">${ic(l.kind === 'Playlist' ? 'list' : 'play')}</span><b>${l.name}</b><span class="tg">${l.tag}</span>
          <small>${meta(l)}${l.id === S.track.id ? ' · playing now' : ''}</small></button>`).join('')}</div>
    </div></section>`;
  }

  // ---------- dice (private to the DM) ----------
  const DIE = [4, 6, 8, 10, 12, 20];
  function parseDice(expr) { // "2d6 + 1d20 - 1" -> { dice: [[2,6],[1,20]], mod: -1 } or null
    const s = (expr || '').replace(/\s+/g, '').toLowerCase();
    if (!s) return { dice: [], mod: 0 };
    const terms = s.match(/[+-]?[^+-]+/g); if (!terms || terms.join('') !== s) return null;
    const dice = []; let mod = 0;
    for (const t of terms) {
      const sign = t[0] === '-' ? -1 : 1, body = t.replace(/^[+-]/, '');
      const m = body.match(/^(\d*)d(\d+)$/);
      if (m) { const n = parseInt(m[1] || '1', 10), d = parseInt(m[2], 10); if (!n || !d || n > 50 || sign < 0) return null; const f = dice.find(x => x[1] === d); f ? f[0] += n : dice.push([n, d]); }
      else if (/^\d+$/.test(body)) mod += sign * parseInt(body, 10);
      else return null;
    }
    return { dice, mod };
  }
  const diceText = ({ dice, mod }) => dice.map(([n, d]) => n + 'd' + d).join(' + ') + (mod ? (dice.length ? (mod > 0 ? ' + ' : ' - ') + Math.abs(mod) : String(mod)) : '');
  const d = n => 1 + Math.floor(Math.random() * n);
  function rollDice() {
    const p = parseDice(S.dice.expr);
    if (!p) { hint('Could not read that. Try something like 2d6+2 or d20+4.'); return; }
    if (!p.dice.length) { hint('Add a die first, or type something like 2d6+2.'); return; }
    const single20 = p.dice.length >= 1 && p.dice.some(([n, s]) => s === 20 && n === 1);
    let total = p.mod, nat = null;
    const parts = p.dice.map(([n, s]) => {
      if (s === 20 && n === 1 && S.dice.adv) {
        const a = d(20), b = d(20), keep = S.dice.adv === 'adv' ? Math.max(a, b) : Math.min(a, b);
        total += keep; nat = keep;
        const drop = keep === a ? b : a;
        return `[<b>${keep}</b>, <s>${drop}</s>]`;
      }
      const r = Array.from({ length: n }, () => d(s)); total += r.reduce((x, y) => x + y, 0);
      if (s === 20 && n === 1) nat = r[0];
      return '[' + r.join(', ') + ']';
    });
    const sum = parts.join(' + ') + (p.mod ? (p.mod > 0 ? ' + ' : ' - ') + Math.abs(p.mod) : '') + ' = ' + total;
    const advNote = S.dice.adv && single20 ? (S.dice.adv === 'adv' ? 'advantage' : 'disadvantage') : '';
    const label = S.dice.label || diceText(p);
    S.dice.last = { label, sum, total, nat, adv: advNote };
    S.dice.hist.unshift({ label, total, expr: diceText(p) + (advNote ? ' · ' + advNote : '') });
    S.dice.hist = S.dice.hist.slice(0, 5);
    if (S.dice.adv && !single20) hint('Advantage and disadvantage only apply to a single d20, so this roll was normal.');
  }
  function diceHTML() {
    const D = S.dice, p = parseDice(D.expr) || { dice: [], mod: 0 }, L = D.last;
    return `<section class="panel dicepanel"><header><h2>Dice</h2><span class="hint">Only you see these rolls.</span></header>
      <div class="body dice">
        <div class="dleft">
          <div class="dierow">${DIE.map(n => { const c = (p.dice.find(x => x[1] === n) || [0])[0]; return `<button class="die" data-die="${n}" aria-label="Add a d${n}${c ? ', ' + c + ' added' : ''}">d${n}${c ? `<i class="cnt">×${c}</i>` : ''}</button>`; }).join('')}</div>
          <div class="dtray" aria-label="Dice to roll">${p.dice.length || p.mod ? p.dice.flatMap(([n, d]) => Array.from({ length: n }, () => `<button class="chipd" data-unroll="${d}" title="Remove this die">d${d}</button>`)).join('') + (p.mod ? `<span class="modchip">${p.mod > 0 ? '+' : '−'}${Math.abs(p.mod)}</span>` : '') : '<span class="empty">Click a die to add it. Click it again to add another.</span>'}</div>
          <div class="drow"><input type="text" id="dice-expr" value="${D.expr}" placeholder="…or type 2d6+2" aria-label="Dice to roll, Enter rolls">
            <div class="step" role="group" aria-label="Flat bonus"><span class="lbl">Bonus</span><button class="btn small" data-mod="-1" aria-label="Bonus minus one">−</button><span>${p.mod > 0 ? '+' + p.mod : p.mod}</span><button class="btn small" data-mod="1" aria-label="Bonus plus one">+</button></div></div>
          <div class="drow"><button class="btn small" data-adv="adv" aria-pressed="${D.adv === 'adv'}">Advantage</button><button class="btn small" data-adv="dis" aria-pressed="${D.adv === 'dis'}">Disadvantage</button><span class="grow"></span>
            <button class="btn small" id="dice-clear">Clear</button><button class="btn small primary" id="dice-roll">${ic('dice')}Roll</button></div>
        </div>
        <div class="dright" aria-live="polite">
          ${L ? `<small class="dlabel">${L.label}${L.adv ? ' · ' + L.adv : ''}</small><div class="dtotal">${L.total}${L.nat === 20 ? '<em>Natural 20</em>' : L.nat === 1 ? '<em>Natural 1</em>' : ''}</div><div class="dsum">${L.sum}</div>` : '<div class="dsum">No rolls yet. Click a stat block attack to roll it here.</div>'}
          ${D.hist.length > 1 ? `<ol class="dhist">${D.hist.slice(1).map(h => `<li><span>${h.label}</span><b>${h.total}</b></li>`).join('')}</ol>` : ''}
        </div>
      </div></section>`;
  }

  // ---------- changing the map (DM) ----------
  function drawerHTML() {
    const row = m => {
      const cur = m.id === S.map, prep = m.id === S.preparedMap, pick = m.id === S.mapPick && !cur;
      return `<button class="maprow ${cur ? 'cur' : ''} ${pick ? 'pick' : ''}" data-map="${m.id}" aria-expanded="${pick}">
          <span class="thumb" style="--t:${m.tint}"></span><span class="mn"><b>${m.name}</b>${m.sub ? `<small>${m.sub}</small>` : ''}</span>
          ${cur ? '<span class="mtag">Players here</span>' : prep ? '<span class="mtag">Prepared</span>' : ''}</button>
        ${pick ? `<div class="mapstep"><span>Players stay on the current map until you show them the new one.</span>
          <div class="acts"><button class="btn small" data-prep="${m.id}">${ic('eye')}Prepare (only you see it)</button><button class="btn small primary" data-show="${m.id}">Show to players now</button></div></div>` : ''}`;
    };
    return `<div class="drawer" role="dialog" aria-label="Maps">
      <header><h3>${ic('map')}Maps</h3><span class="hint">Players see ${mapById(S.map).name}</span><span class="grow"></span><button class="btn small" id="close-drawer" aria-label="Close maps">${ic('x')}</button></header>
      <div class="dbody">${mapGroups.map(g => `<h4>${g.group}</h4>${g.items.map(i => row(allMaps.find(m => m.id === i.id))).join('')}`).join('')}</div>
      <footer><button class="btn small" id="upload-map">${ic('upload')}Upload a map</button><span class="hint">An image or a battle map export</span></footer></div>`;
  }
  function showMap(id) {
    const m = mapById(id);
    S.map = id; if (S.preparedMap === id) S.preparedMap = null;
    S.mapDrawer = false; S.mapPick = null; render();
    hint(`Everyone moved to ${mapLabel(m)}. Tokens from the book setup are placed hidden.`);
  }
  function prepMap(id) {
    S.preparedMap = id; S.mapDrawer = false; S.mapPick = null; render();
    hint(`${mapLabel(mapById(id))} is prepared. Only you see it until you press Show to players.`);
  }

  // ---------- map drawing ----------
  function drawMap() {
    const svg = $('#map'); if (!svg) return;
    const dm = isDM();
    let s = `<defs>
      <pattern id="grid" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><path d="M ${CELL} 0 L 0 0 0 ${CELL}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="1"/></pattern>
      <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(5,3,7,.55)"/><path d="M0 0v10" stroke="rgba(233,223,200,.14)" stroke-width="2"/></pattern>
      <mask id="fogmask"><rect width="${W}" height="${H}" fill="white"/>${S.fog.map(f => f.c
        ? `<circle cx="${f.x}" cy="${f.y}" r="${f.c}" fill="${f.t === 'reveal' ? 'black' : 'white'}"/>`
        : `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${f.t === 'reveal' ? 'black' : 'white'}"/>`).join('')}</mask>
    </defs>
    <rect width="${W}" height="${H}" fill="#1B1611"/>
    <g fill="#5A4A3B" stroke="#2A221C" stroke-width="4">
      <rect x="40" y="240" width="920" height="80"/><rect x="440" y="0" width="80" height="640"/>
      <rect x="120" y="60" width="240" height="140"/><rect x="600" y="400" width="280" height="200"/><rect x="560" y="40" width="200" height="120"/>
    </g>
    <rect width="${W}" height="${H}" fill="url(#grid)"/>
    <g fill="#3E3329"><circle cx="230" cy="130" r="22"/><rect x="640" y="440" width="60" height="40"/><rect x="800" y="520" width="40" height="60"/></g>`;
    // spell areas
    S.areas.forEach(a => { s += areaShape(a, false); });
    // tokens
    S.tokens.forEach(t => {
      if (t.hidden && !dm) return;
      const x = t.c * CELL + 20, y = t.r * CELL + 20;
      s += `<g class="token" data-tok="${t.id}" opacity="${t.hidden ? .6 : t.down ? .55 : 1}">
        <circle cx="${x}" cy="${y}" r="17" fill="${t.pc ? '#6A5546' : '#4D3A33'}" stroke="${t.color}" stroke-width="4" ${t.hidden ? 'stroke-dasharray="5 4"' : ''}/>
        <text x="${x}" y="${y + 4.5}" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="13" fill="#fff">${t.label}</text></g>`;
    });
    // fog on top
    s += `<rect width="${W}" height="${H}" fill="${dm ? 'url(#hatch)' : '#050307'}" mask="url(#fogmask)" pointer-events="none"/>`;
    s += '<g id="overlay" pointer-events="none"></g>';
    svg.innerHTML = s;
  }

  function areaShape(a, preview) {
    const st = `fill="rgba(127,227,240,${preview ? .14 : .2})" stroke="#7FE3F0" stroke-width="2.5" ${preview ? 'stroke-dasharray="6 5"' : ''}`;
    if (a.shape === 'cone') {
      const len = a.ft / 5 * CELL, ang = a.ang;
      const ex = a.x + Math.cos(ang) * len, ey = a.y + Math.sin(ang) * len;
      const px = -Math.sin(ang) * len / 2, py = Math.cos(ang) * len / 2;
      return `<polygon points="${a.x},${a.y} ${ex + px},${ey + py} ${ex - px},${ey - py}" ${st}/>
        <text x="${ex}" y="${ey - 10}" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="14" fill="#7FE3F0">${a.ft} ft cone</text>`;
    }
    const r = a.ft / 5 * CELL;
    return `<circle cx="${a.x}" cy="${a.y}" r="${r}" ${st}/><text x="${a.x}" y="${a.y - r - 8}" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="14" fill="#7FE3F0">${a.ft} ft radius</text>`;
  }

  function svgPoint(e) {
    const svg = $('#map'); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const feet = (c1, r1, c2, r2) => Math.max(Math.abs(c2 - c1), Math.abs(r2 - r1)) * 5;
  function line(x1, y1, x2, y2, label) {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7FE3F0" stroke-width="3.5" stroke-dasharray="9 6" stroke-linecap="round"/>
      <g transform="translate(${(x1 + x2) / 2},${(y1 + y2) / 2 - 18})"><rect x="-30" y="-13" width="60" height="24" rx="5" fill="#7FE3F0"/><text y="4" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="14" fill="#06232A">${label}</text></g>`;
  }
  function ping(x, y, color) {
    const ov = $('#overlay'); if (!ov) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${color}" stroke-width="4"><animate attributeName="r" from="8" to="60" dur="1.2s" repeatCount="2"/><animate attributeName="opacity" from="1" to="0" dur="1.2s" repeatCount="2"/></circle><circle cx="${x}" cy="${y}" r="6" fill="${color}"/>`;
    ov.appendChild(g); setTimeout(() => g.remove(), 2500);
  }

  function wireMap() {
    const svg = $('#map'); if (!svg) return;
    const dm = isDM();
    let drag = null;
    svg.addEventListener('pointerdown', e => {
      const p = svgPoint(e);
      if (e.altKey || S.tool === 'ping') { ping(p.x, p.y, dm ? '#C9A24A' : people[handChar()].hex); return; }
      if (S.tool === 'area') {
        const shape = S.shape;
        if (shape === 'cone') { const t = S.tokens.find(t => t.id === handChar()); const ox = t.c * CELL + 20, oy = t.r * CELL + 20; S.areas = [{ shape: 'cone', ft: 15, x: ox, y: oy, ang: Math.atan2(p.y - oy, p.x - ox) }]; }
        else S.areas = [{ shape: 'circle', ft: 20, x: p.x, y: p.y }];
        drawMap(); hint('Area placed. Everyone sees it. Pick Move to carry on.'); return;
      }
      if (S.tool === 'move') {
        const g = e.target.closest('[data-tok]'); if (!g) return;
        const t = S.tokens.find(t => t.id === g.dataset.tok);
        if (!dm && !meIds().includes(t.id)) { hint(isShared() ? 'From this laptop you can move Ad and Sz.' : 'You can only move your own token.'); return; }
        drag = { kind: 'tok', t, c0: t.c, r0: t.r }; svg.setPointerCapture(e.pointerId); return;
      }
      drag = { kind: S.tool, x0: p.x, y0: p.y }; svg.setPointerCapture(e.pointerId);
      if (S.tool === 'brush' || S.tool === 'cover') { S.fog.push({ t: S.tool === 'cover' ? 'cover' : 'reveal', x: p.x, y: p.y, c: 34 }); drawMap(); }
    });
    svg.addEventListener('pointermove', e => {
      const p = svgPoint(e);
      if (S.tool === 'area' && !drag) {
        const ov = $('#overlay'); if (!ov) return;
        if (S.shape === 'cone') { const t = S.tokens.find(t => t.id === handChar()); const ox = t.c * CELL + 20, oy = t.r * CELL + 20; ov.innerHTML = areaShape({ shape: 'cone', ft: 15, x: ox, y: oy, ang: Math.atan2(p.y - oy, p.x - ox) }, true); }
        else ov.innerHTML = areaShape({ shape: 'circle', ft: 20, x: p.x, y: p.y }, true);
        return;
      }
      if (!drag) return;
      const ov = $('#overlay');
      if (drag.kind === 'tok') {
        const c = Math.max(0, Math.min(24, Math.floor(p.x / CELL))), r = Math.max(0, Math.min(15, Math.floor(p.y / CELL)));
        drag.t.c = c; drag.t.r = r; drawMap();
        $('#overlay').innerHTML = line(drag.c0 * CELL + 20, drag.r0 * CELL + 20, c * CELL + 20, r * CELL + 20, feet(drag.c0, drag.r0, c, r) + ' ft');
      } else if (drag.kind === 'ruler') {
        const c0 = Math.floor(drag.x0 / CELL), r0 = Math.floor(drag.y0 / CELL), c = Math.floor(p.x / CELL), r = Math.floor(p.y / CELL);
        ov.innerHTML = line(c0 * CELL + 20, r0 * CELL + 20, c * CELL + 20, r * CELL + 20, feet(c0, r0, c, r) + ' ft');
      } else if (drag.kind === 'brush' || drag.kind === 'cover') {
        S.fog.push({ t: drag.kind === 'cover' ? 'cover' : 'reveal', x: p.x, y: p.y, c: 34 }); drawMap();
      } else if (drag.kind === 'box') {
        const x = Math.min(drag.x0, p.x), y = Math.min(drag.y0, p.y), w = Math.abs(p.x - drag.x0), h = Math.abs(p.y - drag.y0);
        ov.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(127,227,240,.12)" stroke="#7FE3F0" stroke-width="2" stroke-dasharray="6 5"/>`;
        drag.box = { x, y, w, h };
      }
    });
    svg.addEventListener('pointerup', () => {
      if (!drag) return;
      if (drag.kind === 'tok') { const id = drag.t.id; if (id in S.movedBy) { S.movedBy[id] = Math.min(30, S.movedBy[id] + feet(drag.c0, drag.r0, drag.t.c, drag.t.r)); render(); } else drawMap(); hint(`Moved ${feet(drag.c0, drag.r0, drag.t.c, drag.t.r)} ft. Everyone sees the move straight away.`); }
      if (drag.kind === 'box' && drag.box) { S.fog.push({ t: 'reveal', ...drag.box }); drawMap(); hint('Revealed. Players now see that area.'); }
      if (drag.kind === 'ruler') setTimeout(() => { const ov = $('#overlay'); if (ov) ov.innerHTML = ''; }, 1500);
      drag = null;
    });
    svg.addEventListener('pointerleave', () => { if (S.tool === 'area') { const ov = $('#overlay'); if (ov) ov.innerHTML = ''; } });
  }

  // ---------- popover, handout, tarokka ----------
  function openCard(id, el) {
    const who = handChar(), u = S.usedBy[who];
    const c = handCards(who).find(c => c.id === id); const pop = $('#popover');
    $$('.card').forEach(x => x.classList.toggle('open', x === el));
    pop.innerHTML = `<h3>${c.name}</h3><div class="meta">${isShared() ? people[who].name + ' · ' : ''}${c.costText}${c.slot ? ' · uses a spell slot' : ''}</div>
      <div class="add">${c.add}</div><p>${c.what}</p><div class="help">${help[c.cost]}</div>
      <div class="acts">${c.cone ? `<button class="btn small" id="place-cone">${ic('cone')}Place the cone</button>` : ''}
        <button class="btn small primary" id="mark-used">${u[c.cost] ? 'Undo used' : c.cost === 'free' ? 'Mark used this turn' : 'Mark ' + c.cost + ' used'}</button>
        <button class="btn small" id="close-pop">Close</button></div>`;
    pop.hidden = false; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', c.name);
    const r = el.getBoundingClientRect(), m = $('#mapwrap').getBoundingClientRect();
    pop.style.left = Math.min(m.right - 336, Math.max(m.left + 16, r.left + r.width / 2 - 160)) + 'px';
    pop.style.top = (m.bottom - pop.offsetHeight - 16) + 'px';
    $('#mark-used').focus();
    $('#mark-used').onclick = () => { u[c.cost] = !u[c.cost]; S.focus = `[data-card="${c.id}"]`; closePop(); render(); };
    $('#close-pop').onclick = closePop;
    const pc = $('#place-cone'); if (pc) pc.onclick = () => { closePop(); S.tool = 'area'; S.shape = 'cone'; render(); hint('Point where the cone goes, then click to place it.'); };
  }
  function closePop() { $('#popover').hidden = true; $$('.card').forEach(x => x.classList.remove('open')); }

  function openHandout() {
    S.handoutSeen = true;
    const h = $('#handout');
    h.innerHTML = `<div class="sheet"><h3>A sealed letter</h3>
      <p><i>Made-up stand-in. The real handout would be the image the DM pushed.</i></p>
      <div class="ph"></div><div class="ph" style="width:92%"></div><div class="ph" style="width:85%"></div><div class="ph" style="width:60%"></div>
      <div class="bar2"><span>Shown by the DM · stays in your Handouts drawer</span><button class="btn small" id="close-handout">Close</button></div></div>`;
    h.hidden = false; h.setAttribute('role', 'dialog'); $('#close-handout').focus();
    $('#close-handout').onclick = () => { h.hidden = true; render(); };
  }

  function openTarokka() {
    const h = $('#handout');
    const pos = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
    h.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:18px">
      <div style="display:grid;grid-template-columns:repeat(3,130px);grid-template-rows:repeat(3,190px);gap:16px">
        ${pos.map(([x, y], i) => `<button class="card tk" data-i="${i}" style="grid-column:${x + 1};grid-row:${y + 1};width:130px;height:190px;background:linear-gradient(165deg,#2B2030,#150F18);border-color:var(--gilt);color:var(--gilt);align-items:center;justify-content:center;font-family:var(--font-name);font-size:15px">Card ${i + 1}</button>`).join('')}
      </div>
      <div style="display:flex;gap:10px;align-items:center;color:var(--muted);font-size:14px">Players see the cards face down. Click one to turn it over for everyone. Meanings stay on your desk.<button class="btn small" id="close-handout">Close</button></div></div>`;
    h.hidden = false;
    $$('.tk', h).forEach(b => b.onclick = () => { b.style.background = 'linear-gradient(170deg,#EFE6D1,#D8CBAE)'; b.style.color = 'var(--ink)'; b.innerHTML = 'Card name<br><small style="font-family:var(--font-ui);font-size:12px">turned over</small>'; });
    $('#close-handout').onclick = () => { h.hidden = true; };
  }

  // ---------- render ----------
  function advanceTurn() {
    S.turn = (S.turn + 1) % active().length; if (S.turn === 0) S.round++;
    const id = active()[S.turn].id;
    if (S.usedBy[id]) { S.usedBy[id] = freshUsed(); S.movedBy[id] = 0; }
  }

  function render() {
    const app = $('#app');
    // the shared laptop's hand follows the turn, but only when the turn changes, so the tabs still work
    const now = curId();
    if (now !== S.lastTurnId) { S.lastTurnId = now; if (now === 'ade' || now === 'sza') S.handFor = now; }
    let body = topbar();
    if (S.screen === 'dm-desk') body += deskHTML();
    else {
      body += deal() + tableHTML();
      if (S.screen === 'player-combat' || isShared()) body += S.combat ? handHTML() : shelfHTML();
      else if (S.screen === 'player-explore') body += shelfHTML();
      else body += trayHTML();
    }
    if (isDM() && S.mapDrawer) body += drawerHTML();
    app.innerHTML = body;
    const dr = $('.drawer'), mb = $('#btn-map');
    if (dr && mb) dr.style.left = Math.max(12, mb.getBoundingClientRect().left) + 'px';
    drawMap(); wireMap(); wire();
    if (S.focus) { const f = $(S.focus); if (f) f.focus(); S.focus = null; }
    $$('#screen-tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.screen === S.screen));
  }

  function wire() {
    $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    $$('[data-tool]').forEach(b => b.onclick = () => {
      S.tool = b.dataset.tool;
      if (S.tool === 'area') S.shape = 'circle';
      render();
      hint({ move: 'Drag a token to move it.', ruler: 'Drag anywhere to measure. 5 ft a square, diagonals too.', area: 'Point to place a 20 ft circle. Click to drop it.', brush: 'Paint to reveal.', box: 'Drag a box to reveal a room.', cover: 'Paint to put fog back.', ping: 'Click to ping everyone.' }[S.tool]);
    });
    $$('[data-mock]').forEach(b => b.onclick = () => hint(b.dataset.mock));
    const ca = $('#clear-area'); if (ca) ca.onclick = () => { S.areas = []; render(); };
    const ri = $('#roll-init'); if (ri) ri.onclick = () => { tracker.filter(t => !t.pc && !t.spare).forEach(t => t.init = 1 + Math.floor(Math.random() * 20) + 2); tracker.sort((a, b) => (a.spare - b.spare) || ((b.init ?? -99) - (a.init ?? -99))); render(); hint('Rolled privately. Only the order reaches the players.'); };
    $$('[data-card]').forEach(b => b.onclick = e => { e.stopPropagation(); openCard(b.dataset.card, b); });
    const cs = $('#combat-switch'); if (cs) cs.onchange = () => { S.combat = cs.checked; render(); hint(S.combat ? 'Combat on: players get the turn order and their hand.' : 'Combat off: players get a bigger map and their sheet.'); };
    const oh = $('#open-handout'); if (oh) oh.onclick = openHandout;
    const bh = $('#btn-handouts'); if (bh) bh.onclick = isDM() ? () => hint('Your handout library would open here: pick one and press Show to everyone.') : openHandout;
    const bt = $('#btn-tarokka'); if (bt) bt.onclick = openTarokka;
    const nt = $('#next-turn'); if (nt) nt.onclick = () => { advanceTurn(); S.focus = '#next-turn'; render(); };
    $$('[data-dmg]').forEach(inp => inp.onchange = () => {
      const t = tracker.find(t => t.id === inp.dataset.dmg);
      const total = inp.value.split('+').map(v => parseInt(v.replace(/[^0-9-]/g, ''), 10) || 0).reduce((a, b) => a + b, 0);
      t.dmg = total; t.dmgText = inp.value; S.focus = `[data-dmg="${t.id}"]`; render();
    });
    $$('[data-row]').forEach(r => {
      r.onclick = e => { if (e.target.closest('input,button')) return; S.selected = r.dataset.row; S.focus = `[data-row="${r.dataset.row}"]`; render(); };
      r.onkeydown = e => { if (e.key === 'Enter' && e.target === r) r.onclick(e); };
    });
    $$('[data-bring]').forEach(b => b.onclick = () => { const t = tracker.find(t => t.id === b.dataset.bring); t.spare = false; t.init = 11; tracker.sort((a, b) => (a.spare - b.spare) || ((b.init ?? -99) - (a.init ?? -99))); render(); });
    const bm = $('#btn-music'); if (bm) bm.onclick = () => hint('Music: the DM picks the track. This slider only changes your volume.');

    // shared laptop
    $$('[data-hand]').forEach(b => b.onclick = () => { S.handFor = b.dataset.hand; closePop(); S.focus = `[data-hand="${b.dataset.hand}"]`; render();
      const cur = curId(); hint(cur === S.handFor ? `${people[S.handFor].name}'s turn: this is the hand to play.` : `Looking at ${people[S.handFor].name}'s hand. It switches back when it is one of your turns.`); });
    const et = $('#end-turn'); if (et) et.onclick = () => { const was = people[handChar()].name; advanceTurn(); render(); const n = curId();
      hint(n === 'ade' || n === 'sza' ? `${was} is done. ${people[n].name}'s turn now, so the hand switched to ${people[n].name}.` : `${was} is done. Waiting for ${nameOf(active()[S.turn])}. The DM moves the turn on from the desk.`); };
    const bs = $('#btn-seats'); if (bs) bs.onclick = () => hint('On joining, each laptop picks one or two characters.');

    // map changes (DM)
    const bmap = $('#btn-map'); if (bmap) bmap.onclick = e => { e.stopPropagation(); S.mapDrawer = !S.mapDrawer; S.mapPick = null; if (S.mapDrawer) S.focus = '.maprow.cur'; render(); if (S.mapDrawer) hint('Pick a map, then prepare it privately or show it to everyone.'); };
    const cd = $('#close-drawer'); if (cd) cd.onclick = () => { S.mapDrawer = false; S.mapPick = null; S.focus = '#btn-map'; render(); };
    $$('[data-map]').forEach(b => b.onclick = () => {
      const id = b.dataset.map;
      if (id === S.map) { S.mapPick = null; render(); hint('Players are already on this map.'); return; }
      S.mapPick = S.mapPick === id ? null : id; S.focus = `[data-map="${id}"]`; render();
    });
    $$('[data-show]').forEach(b => b.onclick = () => showMap(b.dataset.show));
    $$('[data-prep]').forEach(b => b.onclick = () => prepMap(b.dataset.prep));
    const up = $('#unprep'); if (up) up.onclick = () => { S.preparedMap = null; render(); hint('Discarded. Nothing changed for the players.'); };
    const um = $('#upload-map'); if (um) um.onclick = () => hint('Pick an image file. It lands under Uploaded, ready to prepare or show.');
    $$('[data-enc]').forEach(r => {
      r.onclick = e => { if (e.target.closest('input,button')) return; const n = r.dataset.enc; S.encSel = S.encSel === n ? null : n; S.focus = `[data-enc="${n}"]`; render(); };
      r.onkeydown = e => { if (e.key === 'Enter' && e.target === r) r.onclick(e); };
    });
    $$('[data-done]').forEach(cb => cb.onchange = () => { encounters[+cb.dataset.done][3] = cb.checked; render(); });

    // music
    const pl = $('#play'); if (pl) pl.onclick = () => { S.playing = !S.playing; render(); };
    $$('[data-play]').forEach(b => b.onclick = () => {
      const l = libById(b.dataset.play);
      if (l.id === S.track.id) { hint(`${l.name} is already playing.`); return; }
      S.track = { id: l.id, n: 1, t: '0:00', p: 1 }; S.playing = true; render();
      hint(`Playing ${l.name} for everyone${l.kind === 'Playlist' ? ', from track 1' : ''}.`);
    });
    const step = dir => { const l = libById(S.track.id); S.track = { ...S.track, n: Math.max(1, Math.min(l.tracks, S.track.n + dir)), t: '0:00', p: 1 }; render(); hint(`Track ${S.track.n} of ${l.tracks}. Everyone hears the change.`); };
    const pv = $('#prev-track'); if (pv) pv.onclick = () => step(-1);
    const nx = $('#next-track'); if (nx) nx.onclick = () => step(1);
    const al = $('#add-link'); if (al) al.onclick = () => { S.addLink = !S.addLink; S.focus = S.addLink ? '#al-url' : '#add-link'; render(); };
    const ac = $('#al-cancel'); if (ac) ac.onclick = () => { S.addLink = false; render(); };
    const as = $('#al-save'); if (as) as.onclick = () => {
      const url = $('#al-url').value.trim(), name = $('#al-name').value.trim() || 'New track';
      const pl2 = /[?&]list=/.test(url);
      library.unshift({ id: 'u' + Date.now(), name, kind: pl2 ? 'Playlist' : 'Video', tracks: pl2 ? 10 : undefined, len: '3:30', tag: 'New' });
      S.addLink = false; render();
      hint(`Saved ${name} as a ${pl2 ? 'playlist' : 'video'} (links with list= are playlists). One click plays it.`);
    };

    // dice
    const de = $('#dice-expr');
    if (de) {
      de.oninput = () => { S.dice.expr = de.value; S.dice.label = ''; };
      de.onkeydown = e => { if (e.key === 'Enter') { S.dice.expr = de.value; rollDice(); S.focus = '#dice-expr'; render(); } };
    }
    const editPool = f => { const p = parseDice(S.dice.expr) || { dice: [], mod: 0 }; f(p); S.dice.expr = diceText(p); S.dice.label = ''; };
    $$('[data-die]').forEach(b => b.onclick = () => { const n = +b.dataset.die; editPool(p => { const f = p.dice.find(x => x[1] === n); f ? f[0]++ : p.dice.push([1, n]); }); S.focus = `[data-die="${n}"]`; render(); });
    $$('[data-unroll]').forEach(b => b.onclick = () => { const n = +b.dataset.unroll; editPool(p => { const f = p.dice.find(x => x[1] === n); if (f) { f[0]--; if (!f[0]) p.dice.splice(p.dice.indexOf(f), 1); } }); S.focus = `[data-die="${n}"]`; render(); });
    $$('[data-mod]').forEach(b => b.onclick = () => { editPool(p => { p.mod += +b.dataset.mod; }); S.focus = `[data-mod="${b.dataset.mod}"]`; render(); });
    $$('[data-adv]').forEach(b => b.onclick = () => { S.dice.adv = S.dice.adv === b.dataset.adv ? null : b.dataset.adv; S.focus = `[data-adv="${b.dataset.adv}"]`; render(); });
    const dr = $('#dice-roll'); if (dr) dr.onclick = () => { rollDice(); S.focus = '#dice-roll'; render(); };
    const dc = $('#dice-clear'); if (dc) dc.onclick = () => { S.dice.expr = ''; S.dice.label = ''; S.dice.last = null; S.dice.adv = null; S.focus = '#dice-expr'; render(); };
    $$('[data-roll]').forEach(b => b.onclick = () => { S.dice.expr = b.dataset.roll; S.dice.label = b.dataset.label; rollDice(); S.focus = `[data-roll="${b.dataset.roll}"]`; render(); });
  }

  function go(screen) {
    S.screen = screen; S.tool = 'move'; closePop(); $('#handout').hidden = true; S.mapDrawer = false; S.mapPick = null;
    if (screen === 'player-explore') S.combat = false;
    if (screen === 'player-combat' || screen === 'player-shared') S.combat = true;
    if (screen === 'player-shared' && !S.sharedSeen) { // first visit: start on Szardrin's turn to show the hand following the turn
      S.sharedSeen = true; const i = active().findIndex(t => t.id === 'sza');
      if (i >= 0 && S.turn !== i) { S.turn = i; S.usedBy.sza = freshUsed(); S.movedBy.sza = 0; }
    }
    render();
    hint({ 'player-combat': 'Click a card to read it. Drag the Ad token. Alt+click to ping.', 'player-explore': 'Combat is off: no hand, sheet underneath. Open the handout.',
      'player-shared': 'Two players, one laptop: the hand follows whoever\'s turn it is. Use the tabs to look at the other.',
      'dm-table': 'Click Map in the top bar to change what players see. Fog tools sit left of the map.',
      'dm-desk': 'Click a fight to prepare or show its map. Click an attack in the stat block to roll it.' }[screen]);
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); if (S.mapDrawer) { S.mapDrawer = false; S.mapPick = null; S.focus = '#btn-map'; render(); } const h = $('#handout'); if (!h.hidden) { h.hidden = true; render(); } } });
  document.addEventListener('click', e => {
    if (!e.target.closest('#popover') && !e.target.closest('[data-card]')) closePop();
    if (S.mapDrawer && e.target.isConnected && !e.target.closest('.drawer,#btn-map')) { S.mapDrawer = false; S.mapPick = null; render(); }
  });
  $$('#screen-tabs button').forEach(b => b.onclick = () => go(b.dataset.screen));
  go('player-combat');
})();
