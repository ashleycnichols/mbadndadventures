// ============================================================
// LEVEL-BASED CHOICES: the data (engine in js/choices.js)
// Every class or race feature that asks the player to PICK something.
// One entry per choice:
//   id, label, help                 what it is (one line)
//   classes / races / sub           who gets it (sub = subclass name, active from its level)
//   countByLevel: [20 numbers]      how many picks in total at each level (index = level - 1)
//   level + count                   shorthand: `count` picks from `level` on (races: level 1)
//   countFn(c)                      or work the total out from the character
//   options: [{id, name, text, prereq?}]  or optionsFn(c) for lists built from SPELLS/SKILL_LIST
//   single: true                    one pick, stored as a string (pactBoon: 'blade')
//   store: 'fightingStyles' | 'expertise'   kept in those existing fields instead of c.choices
//   when(c)                         extra condition (Tome cantrips only with Pact of the Tome)
//   apply(c, added, removed)        side effects (Knowledge Domain expertise)
//   statChoice: true                each pick is +1 to that ability (applied to c.stats)
//   skillChoice: true               each pick is a skill proficiency (shown as fixed on the sheet)
//   optional: true                  never "owed" (feats taken earlier, recorded for the sheet)
// prereq: { level, pact, spell (id or [ids]), sub, cls, stat:{dex:13}, statAny:{int:13,wis:13},
//           caster:true, invocation, any:true (spell OR sub is enough), test(c) }
// Texts are short reminders in our own words, not the rules text.
// Options whose text starts with "Action:", "Bonus action:" or "Reaction:" become battle cards.
// ============================================================
(function () {
  // [[level, total], ...] → 20 numbers
  const steps = pairs => Array.from({ length: 20 }, (_, i) => pairs.reduce((n, [lv, t]) => (i + 1 >= lv ? t : n), 0));
  const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const statOpts = except => Object.keys(ABN).filter(a => !(except || []).includes(a)).map(a => ({ id: a, name: ABN[a], text: '+1 ' + ABN[a] + '.' }));
  const skillOpts = names => names.map(n => ({ id: n, name: n, text: 'Proficiency in ' + n + '.' }));
  const allSkills = () => (typeof SKILL_LIST !== 'undefined' ? SKILL_LIST : []).map(s => s.name);
  const spellOpt = sp => ({ id: sp.id, name: sp.name, text: (sp.level ? 'Level ' + sp.level + ' ' : 'Cantrip, ') + (sp.school || '') + '. ' + (sp.desc || '') });
  const SP = () => (typeof SPELLS !== 'undefined' ? SPELLS : []);
  const proficient = (c, n) => typeof isSkillProficient === 'function' && isSkillProficient(c, n);

  // ---------------- WARLOCK ----------------
  const EB = { spell: 'eldritch-blast' };
  window.INVOCATIONS = [
    { id: 'agonizing-blast', name: 'Agonizing Blast', text: 'Add your CHA modifier to the damage of each Eldritch Blast beam (added on the card).', prereq: EB },
    { id: 'armor-of-shadows', name: 'Armor of Shadows', text: 'Cast mage armor on yourself whenever you like, no slot needed.' },
    { id: 'ascendant-step', name: 'Ascendant Step', text: 'Cast levitate on yourself at will, no slot needed.', prereq: { level: 9 } },
    { id: 'beast-speech', name: 'Beast Speech', text: 'Cast speak with animals at will, no slot needed.' },
    { id: 'beguiling-influence', name: 'Beguiling Influence', text: 'Proficiency in Deception and Persuasion (added to your skills).' },
    { id: 'bewitching-whispers', name: 'Bewitching Whispers', text: 'Action: cast compulsion with a warlock slot, once per long rest.', prereq: { level: 7 } },
    { id: 'book-of-ancient-secrets', name: 'Book of Ancient Secrets', text: 'Your Book of Shadows holds two 1st-level rituals from any class; copy more rituals you find.', prereq: { pact: 'tome' } },
    { id: 'chains-of-carceri', name: 'Chains of Carceri', text: 'Action: cast hold monster at will on a celestial, fiend or elemental (once per creature per long rest).', prereq: { level: 15, pact: 'chain' } },
    { id: 'devils-sight', name: "Devil's Sight", text: 'See normally in darkness, magical darkness too, out to 120 ft.' },
    { id: 'dreadful-word', name: 'Dreadful Word', text: 'Action: cast confusion with a warlock slot, once per long rest.', prereq: { level: 7 } },
    { id: 'eldritch-sight', name: 'Eldritch Sight', text: 'Cast detect magic at will, no slot needed.' },
    { id: 'eldritch-spear', name: 'Eldritch Spear', text: 'Eldritch Blast reaches 300 ft.', prereq: EB },
    { id: 'eyes-of-the-rune-keeper', name: 'Eyes of the Rune Keeper', text: 'You can read any writing.' },
    { id: 'fiendish-vigor', name: 'Fiendish Vigor', text: 'Cast false life on yourself at will as a 1st-level spell, no slot needed.' },
    { id: 'gaze-of-two-minds', name: 'Gaze of Two Minds', text: 'Touch a willing humanoid to see and hear through its senses until your next turn ends.' },
    { id: 'lifedrinker', name: 'Lifedrinker', text: 'Hits with your pact weapon deal extra necrotic damage equal to your CHA modifier.', prereq: { level: 12, pact: 'blade' } },
    { id: 'mask-of-many-faces', name: 'Mask of Many Faces', text: 'Cast disguise self at will, no slot needed.' },
    { id: 'master-of-myriad-forms', name: 'Master of Myriad Forms', text: 'Cast alter self at will, no slot needed.', prereq: { level: 15 } },
    { id: 'minions-of-chaos', name: 'Minions of Chaos', text: 'Action: cast conjure elemental with a warlock slot, once per long rest.', prereq: { level: 9 } },
    { id: 'mire-the-mind', name: 'Mire the Mind', text: 'Action: cast slow with a warlock slot, once per long rest.', prereq: { level: 5 } },
    { id: 'misty-visions', name: 'Misty Visions', text: 'Action: cast silent image at will, no slot needed.' },
    { id: 'one-with-shadows', name: 'One with Shadows', text: 'Action: in dim light or darkness, become invisible until you move or act.', prereq: { level: 5 } },
    { id: 'otherworldly-leap', name: 'Otherworldly Leap', text: 'Cast jump on yourself at will, no slot needed.', prereq: { level: 9 } },
    { id: 'repelling-blast', name: 'Repelling Blast', text: 'Each Eldritch Blast beam that hits can push the target 10 ft away from you.', prereq: EB },
    { id: 'sculptor-of-flesh', name: 'Sculptor of Flesh', text: 'Action: cast polymorph with a warlock slot, once per long rest.', prereq: { level: 7 } },
    { id: 'sign-of-ill-omen', name: 'Sign of Ill Omen', text: 'Action: cast bestow curse with a warlock slot, once per long rest.', prereq: { level: 5 } },
    { id: 'thief-of-five-fates', name: 'Thief of Five Fates', text: 'Action: cast bane with a warlock slot, once per long rest.' },
    { id: 'thirsting-blade', name: 'Thirsting Blade', text: 'Attack twice with your pact weapon when you take the Attack action.', prereq: { level: 5, pact: 'blade' } },
    { id: 'visions-of-distant-realms', name: 'Visions of Distant Realms', text: 'Cast arcane eye at will, no slot needed.', prereq: { level: 15 } },
    { id: 'voice-of-the-chain-master', name: 'Voice of the Chain Master', text: 'Talk to your familiar telepathically and use its senses at any distance on the same plane.', prereq: { pact: 'chain' } },
    { id: 'whispers-of-the-grave', name: 'Whispers of the Grave', text: 'Cast speak with dead at will, no slot needed.', prereq: { level: 9 } },
    { id: 'witch-sight', name: 'Witch Sight', text: 'See the true form of shapechangers and creatures hidden by illusion within 30 ft.', prereq: { level: 15 } },
    // Xanathar's Guide (common at many tables; check with your DM)
    { id: 'aspect-of-the-moon', name: 'Aspect of the Moon (XGtE)', text: 'You no longer need sleep; light activity counts as rest.', prereq: { pact: 'tome' } },
    { id: 'cloak-of-flies', name: 'Cloak of Flies (XGtE)', text: 'Bonus action: a 5-ft aura of flies gives advantage on Intimidation and poisons creatures that end their turn in it. Once per short rest.', prereq: { level: 5 } },
    { id: 'eldritch-smite', name: 'Eldritch Smite (XGtE)', text: 'When your pact weapon hits, spend a warlock slot: +1d8 force plus 1d8 per slot level, and you can knock the target prone.', prereq: { level: 5, pact: 'blade' } },
    { id: 'ghostly-gaze', name: 'Ghostly Gaze (XGtE)', text: 'Action: see through solid objects within 30 ft for 1 minute (concentration). Once per short rest.', prereq: { level: 7 } },
    { id: 'gift-of-the-depths', name: 'Gift of the Depths (XGtE)', text: 'Breathe underwater and swim at your walking speed; cast water breathing once per long rest.', prereq: { level: 5 } },
    { id: 'gift-of-the-ever-living-ones', name: 'Gift of the Ever-Living Ones (XGtE)', text: 'While your familiar is within 100 ft, healing dice you roll count as their maximum.', prereq: { pact: 'chain' } },
    { id: 'grasp-of-hadar', name: 'Grasp of Hadar (XGtE)', text: 'Once per turn, when an Eldritch Blast beam hits, pull the target 10 ft toward you.', prereq: EB },
    { id: 'improved-pact-weapon', name: 'Improved Pact Weapon (XGtE)', text: 'Your pact weapon is a spellcasting focus and gets +1 to attack and damage (unless already magic); it can be a bow or crossbow.', prereq: { pact: 'blade' } },
    { id: 'lance-of-lethargy', name: 'Lance of Lethargy (XGtE)', text: 'Once per turn, when an Eldritch Blast beam hits, cut the target\'s speed by 10 ft until your next turn ends.', prereq: EB },
    { id: 'maddening-hex', name: 'Maddening Hex (XGtE)', text: 'Bonus action: creatures of your choice within 5 ft of your hexed or cursed target take psychic damage equal to your CHA modifier.', prereq: { level: 5, spell: 'hex', sub: 'The Hexblade', any: true } },
    { id: 'relentless-hex', name: 'Relentless Hex (XGtE)', text: 'Bonus action: teleport up to 30 ft to a space next to your hexed or cursed target.', prereq: { level: 7, spell: 'hex', sub: 'The Hexblade', any: true } },
    { id: 'shroud-of-shadow', name: 'Shroud of Shadow (XGtE)', text: 'Cast invisibility at will, no slot needed.', prereq: { level: 15 } },
    { id: 'tomb-of-levistus', name: 'Tomb of Levistus (XGtE)', text: 'Reaction: when you take damage, encase yourself in ice for 10 temporary HP per warlock level; you are slowed and weak to fire. Once per short rest.', prereq: { level: 5 } },
    { id: 'tricksters-escape', name: "Trickster's Escape (XGtE)", text: 'Cast freedom of movement on yourself once per long rest, no slot needed.', prereq: { level: 7 } },
  ];
  window.PACT_BOONS = [
    { id: 'chain', name: 'Pact of the Chain', text: 'Learn find familiar (cast it as a ritual). Your familiar can be an imp, pseudodragon, quasit or sprite, and attacks with its reaction when you give up one of your attacks.' },
    { id: 'blade', name: 'Pact of the Blade', text: 'Summon a melee pact weapon of your choice in your hand as an action. You are proficient with it and it counts as magical.' },
    { id: 'tome', name: 'Pact of the Tome', text: 'A Book of Shadows with three cantrips from any class list, always known (pick them too).' },
  ];

  // ---------------- SORCERER ----------------
  window.METAMAGIC = [
    { id: 'careful', name: 'Careful Spell', text: '1 sorcery point: up to CHA-modifier creatures automatically succeed on your spell\'s saving throw.' },
    { id: 'distant', name: 'Distant Spell', text: '1 sorcery point: double the spell\'s range, or make a touch spell reach 30 ft.' },
    { id: 'empowered', name: 'Empowered Spell', text: '1 sorcery point: reroll up to CHA-modifier damage dice and keep the new rolls.' },
    { id: 'extended', name: 'Extended Spell', text: '1 sorcery point: double a spell\'s duration, up to 24 hours.' },
    { id: 'heightened', name: 'Heightened Spell', text: '3 sorcery points: one target has disadvantage on its first save against the spell.' },
    { id: 'quickened', name: 'Quickened Spell', text: '2 sorcery points: a spell that takes an action takes a bonus action instead.' },
    { id: 'subtle', name: 'Subtle Spell', text: '1 sorcery point: cast without speaking or gesturing, so nobody can tell (or counter it).' },
    { id: 'twinned', name: 'Twinned Spell', text: 'Sorcery points equal to the spell\'s level (1 for a cantrip): a one-target spell hits a second creature too.' },
    { id: 'seeking', name: 'Seeking Spell (Tasha\'s)', text: '2 sorcery points: reroll a missed spell attack roll.' },
    { id: 'transmuted', name: 'Transmuted Spell (Tasha\'s)', text: '1 sorcery point: change the damage type among acid, cold, fire, lightning, poison and thunder.' },
  ];

  // ---------------- FIGHTER: Battle Master ----------------
  window.MANEUVERS = [
    { id: 'commanders-strike', name: "Commander's Strike", text: 'Give up one attack and your bonus action: an ally uses its reaction to attack and adds the superiority die to damage.' },
    { id: 'disarming-attack', name: 'Disarming Attack', text: 'On a hit, add the die to damage; the target makes a STR save or drops what it holds.' },
    { id: 'distracting-strike', name: 'Distracting Strike', text: 'On a hit, add the die to damage; the next ally attack on that target has advantage.' },
    { id: 'evasive-footwork', name: 'Evasive Footwork', text: 'When you move, add the die to your AC until you stop.' },
    { id: 'feinting-attack', name: 'Feinting Attack', text: 'Bonus action: spend a die for advantage on your next attack against a creature within 5 ft; add the die to its damage.' },
    { id: 'goading-attack', name: 'Goading Attack', text: 'On a hit, add the die to damage; the target makes a WIS save or has disadvantage attacking anyone but you.' },
    { id: 'lunging-attack', name: 'Lunging Attack', text: 'Reach 5 ft further for one melee attack; on a hit add the die to damage.' },
    { id: 'maneuvering-attack', name: 'Maneuvering Attack', text: 'On a hit, add the die to damage; an ally can move half its speed without opportunity attacks from the target.' },
    { id: 'menacing-attack', name: 'Menacing Attack', text: 'On a hit, add the die to damage; the target makes a WIS save or is frightened until your next turn ends.' },
    { id: 'parry', name: 'Parry', text: 'Reaction: when a melee attack hits you, reduce the damage by the die + your DEX modifier.' },
    { id: 'precision-attack', name: 'Precision Attack', text: 'Add the die to an attack roll, before or after rolling (before the DM says hit or miss).' },
    { id: 'pushing-attack', name: 'Pushing Attack', text: 'On a hit, add the die to damage; a Large or smaller target makes a STR save or is pushed 15 ft.' },
    { id: 'rally', name: 'Rally', text: 'Bonus action: an ally who can hear you gains temporary HP equal to the die + your CHA modifier.' },
    { id: 'riposte', name: 'Riposte', text: 'Reaction: when a creature misses you with a melee attack, attack it back and add the die to damage.' },
    { id: 'sweeping-attack', name: 'Sweeping Attack', text: 'On a melee hit, another creature next to you and the target takes the die in damage if your roll would hit it.' },
    { id: 'trip-attack', name: 'Trip Attack', text: 'On a hit, add the die to damage; a Large or smaller target makes a STR save or falls prone.' },
  ];

  // ---------------- FEATS (PHB) ----------------
  // plus1: abilities the feat can raise by 1 (pick one when you take it)
  window.FEATS = [
    { id: 'alert', name: 'Alert', text: '+5 initiative (added for you); you cannot be surprised while conscious; hidden attackers get no advantage on you.' },
    { id: 'athlete', name: 'Athlete', plus1: ['str', 'dex'], text: '+1 STR or DEX. Stand up for 5 ft of movement, climb at full speed, jump after a 5-ft run-up.' },
    { id: 'actor', name: 'Actor', plus1: ['cha'], text: '+1 CHA. Advantage on Deception and Performance when passing as someone else; mimic voices.' },
    { id: 'charger', name: 'Charger', text: 'After you Dash, bonus action: one melee attack with +5 damage, or shove 10 ft.' },
    { id: 'crossbow-expert', name: 'Crossbow Expert', text: 'Ignore loading on crossbows, no disadvantage shooting at close range; bonus-action hand crossbow shot after attacking.' },
    { id: 'defensive-duelist', name: 'Defensive Duelist', prereq: { stat: { dex: 13 } }, text: 'Reaction: holding a finesse weapon, add your proficiency bonus to AC against one melee attack.' },
    { id: 'dual-wielder', name: 'Dual Wielder', text: '+1 AC while holding two weapons; fight with two non-light one-handed weapons; draw two at once.' },
    { id: 'dungeon-delver', name: 'Dungeon Delver', text: 'Advantage to spot secret doors and on saves against traps; resistance to trap damage.' },
    { id: 'durable', name: 'Durable', plus1: ['con'], text: '+1 CON. When you spend a hit die, regain at least twice your CON modifier.' },
    { id: 'elemental-adept', name: 'Elemental Adept', prereq: { caster: true }, text: 'Pick acid, cold, fire, lightning or thunder: your spells ignore resistance to it and treat 1s on damage dice as 2s.' },
    { id: 'grappler', name: 'Grappler', prereq: { stat: { str: 13 } }, text: 'Advantage on attacks against a creature you are grappling; you can try to pin it.' },
    { id: 'great-weapon-master', name: 'Great Weapon Master', text: 'Bonus-action attack after a crit or a kill; with a heavy weapon, take -5 to hit for +10 damage.' },
    { id: 'healer', name: 'Healer', text: 'A healer\'s kit stabilises at 1 HP, or heals 1d6 + 4 + the target\'s hit dice once per rest.' },
    { id: 'heavily-armored', name: 'Heavily Armored', plus1: ['str'], text: '+1 STR. Proficiency with heavy armour (needs medium armour proficiency).' },
    { id: 'heavy-armor-master', name: 'Heavy Armor Master', plus1: ['str'], text: '+1 STR. In heavy armour, nonmagical bludgeoning, piercing and slashing damage to you drops by 3.' },
    { id: 'inspiring-leader', name: 'Inspiring Leader', prereq: { stat: { cha: 13 } }, text: '10-minute speech: up to six allies gain temporary HP equal to your level + CHA modifier.' },
    { id: 'keen-mind', name: 'Keen Mind', plus1: ['int'], text: '+1 INT. Always know north and the hour; recall anything from the last month.' },
    { id: 'lightly-armored', name: 'Lightly Armored', plus1: ['str', 'dex'], text: '+1 STR or DEX. Proficiency with light armour.' },
    { id: 'linguist', name: 'Linguist', plus1: ['int'], text: '+1 INT. Learn three languages; write ciphers.' },
    { id: 'lucky', name: 'Lucky', text: 'Three luck points per long rest: roll an extra d20 on an attack, check or save, or on an attack against you.' },
    { id: 'mage-slayer', name: 'Mage Slayer', text: 'Reaction attack when a creature next to you casts; its concentration saves against you have disadvantage.' },
    { id: 'magic-initiate', name: 'Magic Initiate', text: 'Two cantrips and one 1st-level spell (once per long rest) from one class. Add them under Spells.' },
    { id: 'martial-adept', name: 'Martial Adept', text: 'Learn two Battle Master maneuvers and gain one d6 superiority die per short rest.' },
    { id: 'medium-armor-master', name: 'Medium Armor Master', text: 'Medium armour no longer hurts Stealth and allows +3 DEX to AC instead of +2.' },
    { id: 'mobile', name: 'Mobile', text: '+10 ft speed (added for you); difficult terrain does not slow your Dash; no opportunity attacks from creatures you attacked.' },
    { id: 'moderately-armored', name: 'Moderately Armored', plus1: ['str', 'dex'], text: '+1 STR or DEX. Proficiency with medium armour and shields.' },
    { id: 'mounted-combatant', name: 'Mounted Combatant', text: 'While mounted: advantage against smaller unmounted foes, redirect attacks to you, and your mount evades area effects.' },
    { id: 'observant', name: 'Observant', plus1: ['int', 'wis'], text: '+1 INT or WIS. Read lips; +5 to passive Perception and Investigation.' },
    { id: 'polearm-master', name: 'Polearm Master', text: 'Bonus-action butt-end attack (1d4) with a glaive, halberd, quarterstaff or spear; opportunity attacks when foes enter your reach.' },
    { id: 'resilient', name: 'Resilient', plus1: ['str', 'dex', 'con', 'int', 'wis', 'cha'], text: '+1 to one ability and proficiency in its saving throws (added for you).' },
    { id: 'ritual-caster', name: 'Ritual Caster', prereq: { statAny: { int: 13, wis: 13 } }, text: 'A ritual book with two 1st-level rituals from one class; copy more you find.' },
    { id: 'savage-attacker', name: 'Savage Attacker', text: 'Once per turn, reroll a melee weapon\'s damage dice and use either total.' },
    { id: 'sentinel', name: 'Sentinel', text: 'Opportunity attacks stop a creature\'s movement; reaction attack when a nearby foe attacks someone else.' },
    { id: 'sharpshooter', name: 'Sharpshooter', text: 'No long-range disadvantage, ignore half and three-quarters cover; take -5 to hit for +10 ranged damage.' },
    { id: 'shield-master', name: 'Shield Master', text: 'Bonus-action shove after attacking; add your shield to DEX saves; take no damage on a successful DEX save.' },
    { id: 'skilled', name: 'Skilled', text: 'Proficiency in any three skills or tools. Mark the skills on the sheet.' },
    { id: 'skulker', name: 'Skulker', prereq: { stat: { dex: 13 } }, text: 'Hide when only lightly obscured; a missed ranged attack does not give you away; dim light does not hurt your Perception.' },
    { id: 'spell-sniper', name: 'Spell Sniper', prereq: { caster: true }, text: 'Double the range of attack spells, ignore some cover, and learn one attack cantrip.' },
    { id: 'tavern-brawler', name: 'Tavern Brawler', plus1: ['str', 'con'], text: '+1 STR or CON. Proficient with improvised weapons, d4 unarmed strikes, bonus-action grapple after a hit.' },
    { id: 'tough', name: 'Tough', text: '+2 hit points per level, now and every level after (added for you when you take it while levelling).' },
    { id: 'war-caster', name: 'War Caster', prereq: { caster: true }, text: 'Advantage on concentration saves; cast with full hands; cast a spell as an opportunity attack.' },
    { id: 'weapon-master', name: 'Weapon Master', plus1: ['str', 'dex'], text: '+1 STR or DEX. Proficiency with four weapons of your choice.' },
  ];

  const FAVORED_ENEMIES = [
    ['aberrations', 'Aberrations'], ['beasts', 'Beasts'], ['celestials', 'Celestials'], ['constructs', 'Constructs'], ['dragons', 'Dragons'],
    ['elementals', 'Elementals'], ['fey', 'Fey'], ['fiends', 'Fiends'], ['giants', 'Giants'], ['monstrosities', 'Monstrosities'],
    ['oozes', 'Oozes'], ['plants', 'Plants'], ['undead', 'Undead'], ['humanoids', 'Two humanoid races'],
  ].map(([id, name]) => ({ id, name, text: 'Advantage on Survival to track them and on INT checks to recall facts about them; learn one of their languages.' }));
  const TERRAINS = ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp', 'Underdark'].map(n =>
    ({ id: n.toLowerCase(), name: n, text: 'Double proficiency on INT and WIS checks about it; travel there is faster and safer, and you find more food.' }));

  const withLvl = (base, rows) => rows.map(([lv, id, name, text]) => (lv > base ? { id, name, text, prereq: { level: lv } } : { id, name, text }));
  const DISCIPLINES = withLvl(3, [
    [3, 'fangs-fire-snake', 'Fangs of the Fire Snake', '1 ki: your unarmed strikes reach 10 ft and deal fire damage this turn; 1 more ki for +1d10 fire on a hit.'],
    [3, 'fist-four-thunders', 'Fist of Four Thunders', '2 ki: cast thunderwave.'],
    [3, 'fist-unbroken-air', 'Fist of Unbroken Air', '2 ki: a blast of air (STR save) deals 3d10 bludgeoning and pushes 20 ft; +1d10 per extra ki.'],
    [3, 'rush-gale-spirits', 'Rush of the Gale Spirits', '2 ki: cast gust of wind.'],
    [3, 'shape-flowing-river', 'Shape the Flowing River', '1 ki: reshape water and ice in a 30-ft cube near you.'],
    [3, 'sweeping-cinder-strike', 'Sweeping Cinder Strike', '2 ki: cast burning hands.'],
    [3, 'water-whip', 'Water Whip', '2 ki: a whip of water (DEX save) deals 3d10 bludgeoning and pulls or knocks prone; +1d10 per extra ki.'],
    [6, 'clench-north-wind', 'Clench of the North Wind', '3 ki: cast hold person.'],
    [6, 'gong-summit', 'Gong of the Summit', '3 ki: cast shatter.'],
    [11, 'eternal-mountain-defense', 'Eternal Mountain Defense', '5 ki: cast stoneskin on yourself.'],
    [11, 'flames-phoenix', 'Flames of the Phoenix', '4 ki: cast fireball.'],
    [11, 'mist-stance', 'Mist Stance', '4 ki: cast gaseous form on yourself.'],
    [11, 'ride-the-wind', 'Ride the Wind', '4 ki: cast fly on yourself.'],
    [17, 'breath-of-winter', 'Breath of Winter', '6 ki: cast cone of cold.'],
    [17, 'river-hungry-flame', 'River of Hungry Flame', '5 ki: cast wall of fire.'],
    [17, 'wave-rolling-earth', 'Wave of Rolling Earth', '6 ki: cast wall of stone.'],
  ]);
  const RUNES = withLvl(3, [
    [3, 'cloud', 'Cloud Rune', 'Advantage on Sleight of Hand and Deception. Reaction: move an attack that hits you or an ally to another creature nearby.'],
    [3, 'fire', 'Fire Rune', 'Double proficiency with tools. On a hit, wrap the target in fiery shackles: 2d6 fire each turn and restrained (STR save).'],
    [3, 'frost', 'Frost Rune', 'Advantage on Animal Handling and Intimidation. Bonus action: +2 to STR and CON checks and saves for 10 minutes.'],
    [3, 'stone', 'Stone Rune', 'Advantage on Insight; darkvision 120 ft. Reaction: put a creature that ends its turn near you into a dreamy stupor (WIS save).'],
    [7, 'hill', 'Hill Rune', 'Advantage on saves against poison, resistance to poison. Bonus action: resist bludgeoning, piercing and slashing for 1 minute.'],
    [7, 'storm', 'Storm Rune', 'Advantage on Arcana; you cannot be surprised. Bonus action: for 1 minute, use your reaction to give a roll advantage or disadvantage.'],
  ]);
  const INFUSIONS = withLvl(2, [
    [2, 'enhanced-arcane-focus', 'Enhanced Arcane Focus', 'A rod, staff or wand gives +1 to spell attacks (+2 at 10th) and ignores half cover.'],
    [2, 'enhanced-defense', 'Enhanced Defense', 'Armour or a shield gets +1 AC (+2 at 10th).'],
    [2, 'enhanced-weapon', 'Enhanced Weapon', 'A simple or martial weapon gets +1 to attack and damage (+2 at 10th).'],
    [2, 'homunculus-servant', 'Homunculus Servant', 'A tiny construct helper that can deliver your touch spells.'],
    [2, 'mind-sharpener', 'Mind Sharpener', 'Armour or robes: reaction to turn a failed concentration save into a success (4 charges).'],
    [2, 'repeating-shot', 'Repeating Shot', 'A weapon that fires ammunition gets +1 and makes its own ammunition.'],
    [2, 'replicate-magic-item', 'Replicate Magic Item', 'Make one common or uncommon item from the artificer list (bag of holding, goggles of night and more).'],
    [2, 'returning-weapon', 'Returning Weapon', 'A thrown weapon gets +1 and flies back to your hand.'],
    [6, 'boots-winding-path', 'Boots of the Winding Path', 'Boots: bonus action to teleport back to a spot you left this turn, within 15 ft.'],
    [6, 'radiant-weapon', 'Radiant Weapon', 'A weapon gets +1, sheds light, and can blind an attacker as a reaction (4 charges).'],
    [6, 'repulsion-shield', 'Repulsion Shield', 'A shield gets +1 AC and can push an attacker 15 ft as a reaction (4 charges).'],
    [6, 'resistant-armor', 'Resistant Armor', 'Armour gives resistance to one damage type of your choice.'],
    [6, 'spell-refueling-ring', 'Spell-Refueling Ring', 'Once per day, recover a 3rd-level or lower spell slot as an action.'],
    [10, 'helm-of-awareness', 'Helm of Awareness', 'Advantage on initiative and you cannot be surprised.'],
    [14, 'arcane-propulsion-armor', 'Arcane Propulsion Armor', '+5 ft speed and force gauntlets (1d8) that return when thrown.'],
  ]);
  const BLOOD_CURSES = [
    ['anxious', 'Blood Curse of the Anxious', 'Bonus action: a creature has disadvantage on its next WIS save; amplified, its Insight and Intimidation suffer too.'],
    ['binding', 'Blood Curse of Binding', 'Bonus action: a creature\'s speed drops to 0 until your next turn (STR save); amplified, it lasts a minute.'],
    ['bloated-agony', 'Blood Curse of Bloated Agony', 'Bonus action: a creature takes necrotic damage when it attacks or casts, and has disadvantage on STR and DEX checks.'],
    ['exposure', 'Blood Curse of Exposure', 'Reaction: when a creature you can see is hit, it loses resistance to that damage until your next turn.'],
    ['eyeless', 'Blood Curse of the Eyeless', 'Reaction: when a creature attacks, roll your hemocraft die and subtract it from the attack roll.'],
    ['fallen-puppet', 'Blood Curse of the Fallen Puppet', 'Reaction: when a creature drops to 0 HP, it makes one last attack against a target you choose.'],
    ['marked', 'Blood Curse of the Marked', 'Bonus action: your crimson rite damage against a creature doubles until your turn ends.'],
    ['mutual-suffering', 'Blood Curse of Mutual Suffering', 'Bonus action: when a cursed creature damages you, it takes necrotic damage equal to half.'],
  ].map(([id, name, text]) => ({ id, name, text }));
  const RITES = withLvl(2, [
    [2, 'flame', 'Rite of the Flame', 'Your rite deals fire damage.'],
    [2, 'frozen', 'Rite of the Frozen', 'Your rite deals cold damage.'],
    [2, 'storm', 'Rite of the Storm', 'Your rite deals lightning damage.'],
    [7, 'dead', 'Rite of the Dead (esoteric)', 'Your rite deals necrotic damage.'],
    [7, 'oracle', 'Rite of the Oracle (esoteric)', 'Your rite deals psychic damage.'],
    [7, 'roar', 'Rite of the Roar (esoteric)', 'Your rite deals thunder damage.'],
  ]);
  window.DRAGON_ANCESTRIES = [
    ['black', 'Black', 'acid', 'line'], ['blue', 'Blue', 'lightning', 'line'], ['brass', 'Brass', 'fire', 'line'], ['bronze', 'Bronze', 'lightning', 'line'],
    ['copper', 'Copper', 'acid', 'line'], ['gold', 'Gold', 'fire', 'cone'], ['green', 'Green', 'poison', 'cone'], ['red', 'Red', 'fire', 'cone'],
    ['silver', 'Silver', 'cold', 'cone'], ['white', 'White', 'cold', 'cone'],
  ].map(([id, name, type, shape]) => {
    const save = ['cold', 'poison'].includes(type) ? 'con' : 'dex';
    return { id, name, type, shape, save, text: `${type[0].toUpperCase() + type.slice(1)} breath in a ${shape === 'line' ? '5 by 30 ft line' : '15 ft cone'}, ${save.toUpperCase()} save. Resistance to ${type}.` };
  });

  // ---- the definitions ----
  window.CHOICE_DEFS = [
    // WARLOCK
    { id: 'invocations', label: 'Eldritch Invocations', classes: ['warlock'], countByLevel: [0,2,2,2,3,3,4,4,5,5,5,6,6,6,7,7,7,8,8,8],
      help: 'Lasting gifts from your patron. When you gain a level you may also swap one for another.', options: window.INVOCATIONS },
    { id: 'pactBoon', label: 'Pact Boon', classes: ['warlock'], level: 3, count: 1, single: true,
      help: 'Your patron\'s special gift. Some invocations need a particular pact.', options: window.PACT_BOONS },
    { id: 'tomeCantrips', label: 'Book of Shadows cantrips', classes: ['warlock'], level: 3, count: 3, when: c => typeof choiceValue === 'function' && choiceValue(c, 'pactBoon') === 'tome',
      help: 'Three cantrips from any class. They do not use up your cantrips known.',
      optionsFn: c => SP().filter(s => s.level === 0 && !(c.spells || []).includes(s.id)).map(spellOpt) },
    ...[[11, 6], [13, 7], [15, 8], [17, 9]].map(([lv, sl]) => ({ id: 'arcanum' + sl, arcanum: sl, label: `Mystic Arcanum (${sl}th level)`, classes: ['warlock'], level: lv, count: 1, single: true,
      help: `One ${sl}th-level warlock spell you can cast once per long rest without a slot.`,
      optionsFn: c => SP().filter(s => s.level === sl && s.classes.includes('warlock')).map(spellOpt) })),
    // SORCERER
    { id: 'metamagic', label: 'Metamagic', classes: ['sorcerer'], countByLevel: [0,0,2,2,2,2,2,2,2,3,3,3,3,3,3,3,4,4,4,4],
      help: 'Ways to bend your spells, paid for with sorcery points.', options: window.METAMAGIC },
    // FIGHTING STYLE: fighter 1, paladin/ranger/blood hunter 2, Champion a second at 10. Uses c.fightingStyles
    // and the helpers in js/characters.js (fightingStyleCount, fightingStyleOptions).
    { id: 'fightingStyle', label: 'Fighting Style', classes: ['fighter', 'paladin', 'ranger', 'blood-hunter'], store: 'fightingStyles',
      help: 'Your way of fighting. The automatic ones are added to your numbers; the others show on your battle cards.',
      countFn: c => (typeof fightingStyleCount === 'function' ? fightingStyleCount(c) : 0),
      optionsFn: c => (typeof fightingStyleOptions === 'function' ? fightingStyleOptions(c) : []).map(s => ({ id: s.id, name: s.name, text: s.text })) },
    // EXPERTISE: rogue 1 and 6, bard 3 and 10. Uses c.expertise.
    { id: 'expertise', label: 'Expertise', classes: ['rogue', 'bard'], store: 'expertise',
      help: 'Double your proficiency bonus in skills you are already proficient in.',
      countFn: c => (c.class === 'rogue' ? steps([[1, 2], [6, 4]]) : steps([[3, 2], [10, 4]]))[Math.min(20, c.level || 1) - 1],
      emptyHint: 'Mark your proficient skills on the sheet first (click a skill once), then choose Expertise.',
      optionsFn: c => allSkills().filter(n => proficient(c, n)).map(n => ({ id: n, name: n, text: 'Double proficiency in ' + n + '.' })) },
    // RANGER
    { id: 'favoredEnemy', label: 'Favored Enemy', classes: ['ranger'], countByLevel: steps([[1, 1], [6, 2], [14, 3]]),
      help: 'Creatures you have studied and hunted.', options: FAVORED_ENEMIES },
    { id: 'naturalExplorer', label: 'Favored Terrain', classes: ['ranger'], countByLevel: steps([[1, 1], [6, 2], [10, 3]]),
      help: 'Natural Explorer: lands you know well.', options: TERRAINS },
    { id: 'huntersPrey', label: "Hunter's Prey", sub: 'Hunter', level: 3, count: 1, single: true, help: 'Your favourite way to bring down prey.', options: [
      { id: 'colossus-slayer', name: 'Colossus Slayer', text: 'Once per turn, +1d8 weapon damage against a target that is already hurt.' },
      { id: 'giant-killer', name: 'Giant Killer', text: 'Reaction: when a Large or bigger creature within 5 ft attacks you, attack it back.' },
      { id: 'horde-breaker', name: 'Horde Breaker', text: 'Once per turn, make another attack against a different creature within 5 ft of your target.' }] },
    { id: 'defensiveTactics', label: 'Defensive Tactics', sub: 'Hunter', level: 7, count: 1, single: true, help: 'How you stay alive.', options: [
      { id: 'escape-the-horde', name: 'Escape the Horde', text: 'Opportunity attacks against you have disadvantage.' },
      { id: 'multiattack-defense', name: 'Multiattack Defense', text: '+4 AC against further attacks from a creature that hit you this turn.' },
      { id: 'steel-will', name: 'Steel Will', text: 'Advantage on saves against being frightened.' }] },
    { id: 'hunterMultiattack', label: 'Multiattack', sub: 'Hunter', level: 11, count: 1, single: true, help: 'Fighting many foes.', options: [
      { id: 'volley', name: 'Volley', text: 'Action: one ranged attack against every creature in a 10-ft circle you can see.' },
      { id: 'whirlwind-attack', name: 'Whirlwind Attack', text: 'Action: one melee attack against every creature within 5 ft of you.' }] },
    { id: 'superiorDefense', label: "Superior Hunter's Defense", sub: 'Hunter', level: 15, count: 1, single: true, help: 'Your best defence.', options: [
      { id: 'evasion', name: 'Evasion', text: 'On a DEX save for half damage, take none on a success and half on a failure.' },
      { id: 'stand-against-the-tide', name: 'Stand Against the Tide', text: 'Reaction: when a creature misses you in melee, make it hit another creature instead.' },
      { id: 'uncanny-dodge', name: 'Uncanny Dodge', text: 'Reaction: halve the damage from an attack you can see.' }] },
    // FIGHTER subclasses
    { id: 'maneuvers', label: 'Maneuvers', sub: 'Battle Master', countByLevel: steps([[3, 3], [7, 5], [10, 7], [15, 9]]),
      help: 'Tricks fuelled by your superiority dice. You may swap one when you gain a level.', options: window.MANEUVERS },
    { id: 'runes', label: 'Runes', sub: 'Rune Knight', countByLevel: steps([[3, 2], [7, 3], [10, 4], [15, 5]]),
      help: 'Giant runes carved on your gear. Each active use is once per short rest.', options: RUNES },
    // MONK
    { id: 'disciplines', label: 'Elemental Disciplines', sub: 'Way of the Four Elements', countByLevel: steps([[3, 1], [6, 2], [11, 3], [17, 4]]),
      help: 'You also know Elemental Attunement for free. Pick the rest here.', options: DISCIPLINES },
    // BARD
    { id: 'loreSkills', label: 'Bonus Proficiencies (College of Lore)', sub: 'College of Lore', level: 3, count: 3, skillChoice: true,
      help: 'Three skills of your choice.', optionsFn: c => skillOpts(allSkills()) },
    { id: 'loreSecrets', label: 'Additional Magical Secrets', sub: 'College of Lore', level: 6, count: 2,
      help: 'Two spells from any class, of a level you can cast. They do not use up your spells known.',
      optionsFn: c => SP().filter(s => s.level > 0 && s.level <= (typeof maxSpellLevel === 'function' ? maxSpellLevel(c) : 3) && !(c.spells || []).includes(s.id)).map(spellOpt) },
    // CLERIC
    { id: 'knowledgeBlessing', label: 'Blessings of Knowledge', sub: 'Knowledge Domain', level: 1, count: 2, skillChoice: true,
      help: 'Proficiency and double proficiency (Expertise) in two of these skills.',
      options: skillOpts(['Arcana', 'History', 'Nature', 'Religion']),
      apply: (c, added, removed) => {
        const cur = Array.isArray(c.expertise) ? c.expertise : Object.values(c.expertise || {});
        c.expertise = cur.filter(s => !removed.includes(s)).concat(added.filter(s => !cur.includes(s)));
      } },
    // WIZARD
    { id: 'spellMastery1', label: 'Spell Mastery (1st level)', classes: ['wizard'], level: 18, count: 1, single: true,
      help: 'A 1st-level spell from your spellbook you can cast at its lowest level without a slot.',
      optionsFn: c => SP().filter(s => s.level === 1 && (c.spells || []).includes(s.id)).map(spellOpt) },
    { id: 'spellMastery2', label: 'Spell Mastery (2nd level)', classes: ['wizard'], level: 18, count: 1, single: true,
      help: 'A 2nd-level spell from your spellbook you can cast at its lowest level without a slot.',
      optionsFn: c => SP().filter(s => s.level === 2 && (c.spells || []).includes(s.id)).map(spellOpt) },
    { id: 'signatureSpells', label: 'Signature Spells', classes: ['wizard'], level: 20, count: 2,
      help: 'Two 3rd-level spells from your spellbook, always prepared; cast each once per short rest without a slot.',
      optionsFn: c => SP().filter(s => s.level === 3 && (c.spells || []).includes(s.id)).map(spellOpt) },
    // ARTIFICER
    { id: 'infusions', label: 'Infusions Known', classes: ['artificer'], countByLevel: steps([[2, 4], [6, 6], [10, 8], [14, 10], [18, 12]]),
      help: 'Magic you can put into items after a long rest. You may swap one when you gain a level.', options: INFUSIONS },
    { id: 'armorModel', label: 'Armor Model', sub: 'Armorer', level: 3, count: 1, single: true, help: 'You can switch model after a short or long rest.', options: [
      { id: 'guardian', name: 'Guardian', text: 'Thunder gauntlets (1d8 thunder; the target has disadvantage attacking others). Bonus action: temporary HP equal to your level.' },
      { id: 'infiltrator', name: 'Infiltrator', text: 'Lightning launcher (1d6, 90 ft, +1d6 once per turn), +5 ft speed, advantage on Stealth.' }] },
    // BLOOD HUNTER
    { id: 'bloodCurses', label: 'Blood Curses', classes: ['blood-hunter'], countByLevel: steps([[1, 1], [6, 2], [10, 3], [14, 4], [18, 5]]),
      help: 'Curses fuelled by Blood Maledict. Amplify one by taking hemocraft damage.', options: BLOOD_CURSES },
    { id: 'crimsonRites', label: 'Crimson Rites', classes: ['blood-hunter'], countByLevel: steps([[2, 1], [7, 2], [14, 3]]),
      help: 'The element your weapon burns with.', options: RITES },
    { id: 'profanePatron', label: 'Otherworldly Patron', sub: 'Order of the Profane Soul', level: 3, count: 1, single: true, help: 'The patron behind your rites.',
      options: ['The Archfey', 'The Fiend', 'The Great Old One', 'The Undying', 'The Celestial', 'The Hexblade'].map(n => ({ id: n.toLowerCase().replace(/^the /, '').replace(/\s+/g, '-'), name: n, text: 'Adds a bonus to your crimson rite and your arcana.' })) },

    // Feats: offered at each ASI level while levelling (see js/levelup.js). Here only to record
    // feats taken earlier, so it is never "owed".
    { id: 'feats', label: 'Feats', optional: true, help: 'Feats you took instead of an ability increase. Recording one here changes no scores.',
      countFn: c => (typeof asiLevelsFor === 'function' ? asiLevelsFor(c.class) : [4, 8, 12, 16, 19]).filter(l => l <= (c.level || 1)).length, options: window.FEATS },

    // ---------------- RACES (chosen at level 1) ----------------
    { id: 'dragonAncestry', label: 'Draconic Ancestry', races: ['dragonborn'], level: 1, count: 1, single: true,
      help: 'Sets your breath weapon and damage resistance.', options: window.DRAGON_ANCESTRIES },
    { id: 'halfElfStats', label: 'Half-Elf: +1 to two abilities', races: ['half-elf'], level: 1, count: 2, statChoice: true,
      help: 'Two abilities other than Charisma each go up by 1. Skip this (mark it done) if you already added them to your scores.', options: statOpts(['cha']) },
    { id: 'halfElfSkills', label: 'Half-Elf: Skill Versatility', races: ['half-elf'], level: 1, count: 2, skillChoice: true,
      help: 'Two skills of your choice.', optionsFn: c => skillOpts(allSkills()) },
    { id: 'warforgedStat', label: 'Warforged: +1 to one ability', races: ['warforged'], level: 1, count: 1, statChoice: true,
      help: 'One ability other than Constitution goes up by 1. Skip this (mark it done) if you already added it.', options: statOpts(['con']) },
    { id: 'warforgedSkill', label: 'Warforged: Specialized Design', races: ['warforged'], level: 1, count: 1, single: true, skillChoice: true,
      help: 'One skill of your choice (and one tool, noted on the sheet).', optionsFn: c => skillOpts(allSkills()) },
    { id: 'highElfCantrip', label: 'High Elf cantrip', races: ['high-elf'], level: 1, count: 1, single: true,
      help: 'One wizard cantrip, cast with Intelligence. It does not use up your class cantrips.',
      optionsFn: c => SP().filter(s => s.level === 0 && s.classes.includes('wizard') && !(c.spells || []).includes(s.id)).map(spellOpt) },
    { id: 'fairyMagicAbility', label: 'Fairy Magic: casting ability', races: ['fairy'], level: 1, count: 1, single: true,
      help: 'The ability you use for druidcraft, faerie fire and enlarge/reduce.', options: ['int', 'wis', 'cha'].map(a => ({ id: a, name: ABN[a], text: 'Cast your fairy spells with ' + ABN[a] + '.' })) },
    { id: 'minotaurSkill', label: 'Minotaur: Imposing Presence', races: ['minotaur'], level: 1, count: 1, single: true, skillChoice: true,
      help: 'Proficiency in one of these.', options: skillOpts(['Intimidation', 'Persuasion']) },
    { id: 'githyankiSkill', label: 'Githyanki: Decadent Mastery', races: ['githyanki'], level: 1, count: 1, single: true, skillChoice: true,
      help: 'One skill of your choice (took a tool instead? mark it done).', optionsFn: c => skillOpts(allSkills()) },
    { id: 'kenkuSkills', label: 'Kenku Training', races: ['kenku'], level: 1, count: 2, skillChoice: true,
      help: 'Two of these skills.', options: skillOpts(['Acrobatics', 'Deception', 'Stealth', 'Sleight of Hand']) },
    { id: 'lizardfolkSkills', label: "Lizardfolk: Hunter's Lore", races: ['lizardfolk'], level: 1, count: 2, skillChoice: true,
      help: 'Two of these skills.', options: skillOpts(['Animal Handling', 'Nature', 'Perception', 'Stealth', 'Survival']) },
  ];
})();
