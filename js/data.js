// ============================================================
// DATA
// ============================================================

const RACES = [
  { id:'human', speed:30, name:'Human', icon:'👤', desc:'Versatile, +1 all stats', stats:{str:1,dex:1,con:1,int:1,wis:1,cha:1} },
  { id:'elf', legacy:true, speed:30, name:'Elf', icon:'🧝', desc:'Darkvision, Trance, +2 DEX', stats:{dex:2} },
  { id:'drow', speed:30, name:'Drow (Dark Elf)', icon:'🕷️', desc:'Superior Darkvision, Drow Magic, +2 DEX, +1 CHA', stats:{dex:2,cha:1} },
  { id:'dwarf', legacy:true, speed:25, name:'Dwarf', icon:'⛏', desc:'Darkvision, Resilience, +2 CON', stats:{con:2} },
  { id:'halfling', legacy:true, speed:25, name:'Halfling', icon:'🌿', desc:'Lucky, Brave, +2 DEX', stats:{dex:2} },
  { id:'gnome', legacy:true, speed:25, name:'Gnome', icon:'🔬', desc:'Gnome Cunning, +2 INT', stats:{int:2} },
  { id:'half-orc', speed:30, name:'Half-Orc', icon:'🪓', desc:'Relentless, +2 STR, +1 CON', stats:{str:2,con:1} },
  { id:'tiefling', speed:30, name:'Tiefling', icon:'😈', desc:'Hellish Resistance, +2 CHA, +1 INT', stats:{cha:2,int:1} },
  { id:'dragonborn', speed:30, name:'Dragonborn', icon:'🐉', desc:'Breath Weapon, +2 STR, +1 CHA', stats:{str:2,cha:1} },
  { id:'half-elf', speed:30, name:'Half-Elf', icon:'✨', desc:'Fey Ancestry, +2 CHA', stats:{cha:2} },
  { id:'aasimar', legacy:true, speed:30, name:'Aasimar', icon:'👼', desc:'Celestial Resistance, Healing Hands', stats:{cha:2} },
  { id:'tabaxi', speed:30, name:'Tabaxi', icon:'🐱', desc:'Feline Agility, +2 DEX, +1 CHA', stats:{dex:2,cha:1} },
  // Subraces (2014 PHB; Aasimar from Volo's Guide). Stats are the full racial bonus.
  { id:'high-elf', speed:30, name:'High Elf', icon:'🧝', desc:'Wizard cantrip, elf weapons, +2 DEX, +1 INT', stats:{dex:2,int:1} },
  { id:'wood-elf', speed:35, name:'Wood Elf', icon:'🌲', desc:'Fleet of foot (35 ft), Mask of the Wild, +2 DEX, +1 WIS', stats:{dex:2,wis:1} },
  { id:'hill-dwarf', speed:25, name:'Hill Dwarf', icon:'⛰️', desc:'Dwarven Toughness (+1 HP/level), +2 CON, +1 WIS', stats:{con:2,wis:1} },
  { id:'mountain-dwarf', speed:25, name:'Mountain Dwarf', icon:'🏔️', desc:'Armour training, +2 CON, +2 STR', stats:{con:2,str:2} },
  { id:'lightfoot-halfling', speed:25, name:'Lightfoot Halfling', icon:'🍀', desc:'Naturally Stealthy, Lucky, +2 DEX, +1 CHA', stats:{dex:2,cha:1} },
  { id:'stout-halfling', speed:25, name:'Stout Halfling', icon:'🧆', desc:'Poison resilience, Lucky, +2 DEX, +1 CON', stats:{dex:2,con:1} },
  { id:'forest-gnome', speed:25, name:'Forest Gnome', icon:'🍄', desc:'Minor Illusion, speak with small beasts, +2 INT, +1 DEX', stats:{int:2,dex:1} },
  { id:'rock-gnome', speed:25, name:'Rock Gnome', icon:'⚙️', desc:'Tinker, Artificer\'s Lore, +2 INT, +1 CON', stats:{int:2,con:1} },
  { id:'protector-aasimar', speed:30, name:'Protector Aasimar', icon:'🕊️', desc:'Radiant Soul (wings), +2 CHA, +1 WIS', stats:{cha:2,wis:1} },
  { id:'scourge-aasimar', speed:30, name:'Scourge Aasimar', icon:'☀️', desc:'Radiant Consumption, +2 CHA, +1 CON', stats:{cha:2,con:1} },
  { id:'fallen-aasimar', speed:30, name:'Fallen Aasimar', icon:'🌑', desc:'Necrotic Shroud, +2 CHA, +1 STR', stats:{cha:2,str:1} },
  // Big and tough
  { id:'goliath', speed:30, name:'Goliath', icon:'🗿', desc:'Stone\'s Endurance, Athletics, +2 STR, +1 CON', stats:{str:2,con:1} },
  { id:'firbolg', speed:30, name:'Firbolg', icon:'🌳', desc:'Hidden Step, Firbolg Magic, +2 WIS, +1 STR', stats:{wis:2,str:1} },
  { id:'bugbear', speed:30, name:'Bugbear', icon:'🐻', desc:'Long-Limbed, Surprise Attack, +2 STR, +1 DEX', stats:{str:2,dex:1} },
  { id:'minotaur', speed:30, name:'Minotaur', icon:'🐂', desc:'Horns, Goring Rush, +2 STR, +1 CON', stats:{str:2,con:1} },
  // Elemental and planar
  { id:'air-genasi', speed:30, name:'Air Genasi', icon:'🌪️', desc:'Unending Breath, Levitate, +2 CON, +1 DEX', stats:{con:2,dex:1} },
  { id:'earth-genasi', speed:30, name:'Earth Genasi', icon:'🪨', desc:'Earth Walk, Pass without Trace, +2 CON, +1 STR', stats:{con:2,str:1} },
  { id:'fire-genasi', speed:30, name:'Fire Genasi', icon:'🔥', desc:'Fire resistance, Produce Flame, +2 CON, +1 INT', stats:{con:2,int:1} },
  { id:'water-genasi', speed:30, swim:30, name:'Water Genasi', icon:'🌊', desc:'Amphibious, swim 30 ft, +2 CON, +1 WIS', stats:{con:2,wis:1} },
  { id:'triton', speed:30, swim:30, name:'Triton', icon:'🔱', desc:'Amphibious, sea magic, +1 STR, +1 CON, +1 CHA', stats:{str:1,con:1,cha:1} },
  { id:'githyanki', speed:30, name:'Githyanki', icon:'⚔️', desc:'Martial Prodigy, Misty Step, +2 STR, +1 INT', stats:{str:2,int:1} },
  { id:'githzerai', speed:30, name:'Githzerai', icon:'🧘', desc:'Mental Discipline, Shield, +2 WIS, +1 INT', stats:{wis:2,int:1} },
  // Small and unusual
  { id:'goblin', speed:30, name:'Goblin', icon:'👺', desc:'Nimble Escape, Fury of the Small, +2 DEX, +1 CON', stats:{dex:2,con:1} },
  { id:'kenku', speed:30, name:'Kenku', icon:'🐦‍⬛', desc:'Mimicry, Expert Forgery, +2 DEX, +1 WIS', stats:{dex:2,wis:1} },
  { id:'harengon', speed:30, name:'Harengon', icon:'🐇', desc:'Hare-Trigger, Rabbit Hop, +2 DEX, +1 WIS', stats:{dex:2,wis:1} },
  { id:'owlin', speed:30, fly:30, name:'Owlin', icon:'🦉', desc:'Flight, Darkvision 120 ft, +2 DEX, +1 WIS', stats:{dex:2,wis:1} },
  { id:'lizardfolk', speed:30, swim:30, name:'Lizardfolk', icon:'🦎', desc:'Natural Armor, Bite, Hunter\'s Lore, +2 CON, +1 WIS', stats:{con:2,wis:1} },
  // Restored: added in March 2026, lost in a later paste
  { id:'kobold', speed:30, name:'Kobold', icon:'🦎', desc:'Pack Tactics, Darkvision, +2 DEX, -2 STR', stats:{dex:2,str:-2} },
  { id:'tortle', speed:30, name:'Tortle', icon:'🐢', desc:'Natural Armor (AC 17), Hold Breath, +2 STR, +1 WIS', stats:{str:2,wis:1} },
  { id:'fairy', speed:30, fly:30, name:'Fairy', icon:'🧚', desc:'Fairy Magic, Flight (speed 30ft), Small, +2 CHA, +1 CON', stats:{cha:2,con:1} },
  { id:'aarakocra', speed:25, fly:50, name:'Aarakocra', icon:'🦅', desc:'Flight (speed 50ft), Talons, +2 DEX, +1 WIS', stats:{dex:2,wis:1} },
  { id:'warforged', speed:30, name:'Warforged', icon:'🤖', desc:'Constructed Resilience, +2 CON', stats:{con:2} },
];

// Racial traits (2014 rules), summarised. "auto" marks what the sheet already
// includes in its numbers; "choose" marks choices the player adds with Edit.
const RACE_TRAITS = {
  human: [
    { name: 'Ability Score Increase', text: '+1 to every ability score.', auto: 'ability scores' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Languages', text: 'Common and one extra language of your choice.' },
  ],
  elf: [
    { name: 'Ability Score Increase', text: '+2 Dexterity. Your subrace adds another increase.', auto: 'ability scores', choose: 'subrace (High or Wood Elf) with Edit' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Darkvision', text: 'See in dim light within 60 ft as if bright, and in darkness as if dim (no colour).' },
    { name: 'Keen Senses', text: 'Proficiency in Perception.', auto: 'skills' },
    { name: 'Fey Ancestry', text: 'Advantage on saves against being charmed; magic can\'t put you to sleep.' },
    { name: 'Trance', text: 'Meditate for 4 hours instead of sleeping 8 to get the benefit of a long rest.' },
  ],
  dwarf: [
    { name: 'Ability Score Increase', text: '+2 Constitution. Your subrace adds another increase.', auto: 'ability scores and HP', choose: 'subrace (Hill or Mountain Dwarf) with Edit' },
    { name: 'Speed', text: '25 ft, not reduced by heavy armour.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Dwarven Resilience', text: 'Advantage on saves against poison; resistance to poison damage.' },
    { name: 'Dwarven Combat Training', text: 'Proficient with battleaxe, handaxe, light hammer and warhammer.', auto: 'weapon attacks' },
    { name: 'Stonecunning', text: 'Double proficiency on History checks about stonework.' },
  ],
  halfling: [
    { name: 'Ability Score Increase', text: '+2 Dexterity. Your subrace adds another increase.', auto: 'ability scores', choose: 'subrace (Lightfoot or Stout) with Edit' },
    { name: 'Speed', text: '25 ft.', auto: 'speed' },
    { name: 'Lucky', text: 'Reroll a 1 on an attack roll, ability check or saving throw; use the new roll.' },
    { name: 'Brave', text: 'Advantage on saves against being frightened.' },
    { name: 'Halfling Nimbleness', text: 'Move through the space of any creature larger than you.' },
  ],
  gnome: [
    { name: 'Ability Score Increase', text: '+2 Intelligence. Your subrace adds another increase.', auto: 'ability scores', choose: 'subrace (Forest or Rock Gnome) with Edit' },
    { name: 'Speed', text: '25 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Gnome Cunning', text: 'Advantage on Intelligence, Wisdom and Charisma saves against magic.' },
  ],
  'half-orc': [
    { name: 'Ability Score Increase', text: '+2 Strength, +1 Constitution.', auto: 'ability scores and HP' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Menacing', text: 'Proficiency in Intimidation.', auto: 'skills' },
    { name: 'Relentless Endurance', text: 'Once per long rest, drop to 1 HP instead of 0 (unless killed outright).' },
    { name: 'Savage Attacks', text: 'On a melee weapon critical hit, roll one extra weapon damage die.' },
  ],
  tiefling: [
    { name: 'Ability Score Increase', text: '+2 Charisma, +1 Intelligence.', auto: 'ability scores' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Hellish Resistance', text: 'Resistance to fire damage.' },
    { name: 'Infernal Legacy', text: 'Thaumaturgy cantrip. At level 3, Hellish Rebuke once per long rest; at level 5, Darkness once per long rest. Charisma is the casting ability.' },
  ],
  dragonborn: [
    { name: 'Ability Score Increase', text: '+2 Strength, +1 Charisma.', auto: 'ability scores' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Draconic Ancestry', text: 'Your dragon type sets your breath weapon\'s damage type and shape.' },
    { name: 'Breath Weapon', text: 'Action: 2d6 damage in your ancestry\'s area (3d6 at 6, 4d6 at 11, 5d6 at 16). Save DC 8 + CON modifier + proficiency. Once per short or long rest.' },
    { name: 'Damage Resistance', text: 'Resistance to your ancestry\'s damage type.' },
  ],
  'half-elf': [
    { name: 'Ability Score Increase', text: '+2 Charisma, plus +1 to two other abilities of your choice.', auto: 'ability scores (+2 CHA only)', choose: 'the two +1 increases' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Fey Ancestry', text: 'Advantage on saves against being charmed; magic can\'t put you to sleep.' },
    { name: 'Skill Versatility', text: 'Proficiency in two skills of your choice.', choose: 'two skills (mark them in Skills)' },
  ],
  aasimar: [
    { name: 'Ability Score Increase', text: '+2 Charisma. Your subrace adds another increase.', auto: 'ability scores (+2 CHA only)', choose: 'subrace (Protector, Scourge or Fallen) with Edit' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Celestial Resistance', text: 'Resistance to necrotic and radiant damage.' },
    { name: 'Healing Hands', text: 'Action: touch a creature to restore HP equal to your level. Once per long rest.' },
    { name: 'Light Bearer', text: 'Light cantrip (Charisma).' },
  ],
  tabaxi: [
    { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Charisma.', auto: 'ability scores' },
    { name: 'Speed', text: '30 ft, climbing 20 ft.', auto: 'speed' },
    { name: 'Darkvision', text: '60 ft.' },
    { name: 'Feline Agility', text: 'Double your speed until the end of the turn; recharge by moving 0 ft on a turn.' },
    { name: 'Cat\'s Claws', text: 'Unarmed strikes deal 1d4 slashing damage.' },
    { name: 'Cat\'s Talent', text: 'Proficiency in Perception and Stealth.', auto: 'skills' },
  ],
  warforged: [
    { name: 'Ability Score Increase', text: '+2 Constitution, plus +1 to one other ability of your choice.', auto: 'ability scores and HP (+2 CON only)', choose: 'the +1 increase' },
    { name: 'Speed', text: '30 ft.', auto: 'speed' },
    { name: 'Constructed Resilience', text: 'Advantage on saves against poison, resistance to poison damage; no need to eat, drink or breathe; immune to disease; magic can\'t put you to sleep.' },
    { name: 'Sentry\'s Rest', text: 'A long rest is 6 hours of inactive but conscious rest.' },
    { name: 'Integrated Protection', text: '+1 to AC.', auto: 'AC' },
    { name: 'Specialized Design', text: 'Proficiency in one skill and one tool of your choice.', choose: 'one skill (mark it in Skills)' },
  ],
};
RACE_TRAITS.kobold = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, −2 Strength.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Darkvision', text: '60 ft.' },
  { name: 'Grovel, Cower, and Beg', text: 'Action: cower pathetically. Until the end of your next turn, allies have advantage on attacks against enemies within 10 ft of you that can see you. Once per short or long rest.' },
  { name: 'Pack Tactics', text: 'Advantage on an attack roll when an ally (not incapacitated) is within 5 ft of the target.' },
  { name: 'Sunlight Sensitivity', text: 'Disadvantage on attack rolls and sight-based Perception checks when you, the target or what you\'re looking at is in direct sunlight.' },
];
RACE_TRAITS.tortle = [
  { name: 'Ability Score Increase', text: '+2 Strength, +1 Wisdom.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Natural Armor', text: 'Your shell gives you AC 17 (Dexterity doesn\'t count). You can\'t wear armour, but a shield still adds its bonus.', auto: 'AC' },
  { name: 'Claws', text: 'Unarmed strikes deal 1d4 slashing damage.' },
  { name: 'Hold Breath', text: 'Hold your breath for up to 1 hour.' },
  { name: 'Shell Defense', text: 'Action: withdraw into your shell. +4 AC, advantage on Strength and Constitution saves; you are prone, speed 0, disadvantage on Dexterity saves, no reactions. Bonus action to come out.' },
  { name: 'Survival Instinct', text: 'Proficiency in Survival.', auto: 'skills' },
];
RACE_TRAITS.fairy = [
  { name: 'Ability Score Increase', text: '+2 Charisma, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft, and flying 30 ft (not while wearing medium or heavy armour).', auto: 'speed' },
  { name: 'Size', text: 'Small.' },
  { name: 'Fey', text: 'Your creature type is fey, not humanoid.' },
  { name: 'Fairy Magic', text: 'Druidcraft cantrip. At level 3, Faerie Fire once per long rest; at level 5, Enlarge/Reduce once per long rest. Casting ability: Intelligence, Wisdom or Charisma (your choice).', choose: 'casting ability' },
];
RACE_TRAITS.aarakocra = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Wisdom.', auto: 'ability scores' },
  { name: 'Speed', text: '25 ft walking, flying 50 ft (not while wearing medium or heavy armour).', auto: 'speed' },
  { name: 'Talons', text: 'Unarmed strikes deal 1d4 slashing damage.' },
  { name: 'Languages', text: 'Common, Aarakocra and Auran.' },
];

// Racial effects the sheet applies automatically
RACE_TRAITS.drow = [
  { name: 'Ability Score Increase', text: '+2 Dexterity (elf), +1 Charisma (drow).', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Superior Darkvision', text: 'See in dim light within 120 ft as if bright, and in darkness as if dim (no colour).' },
  { name: 'Keen Senses', text: 'Proficiency in Perception.', auto: 'skills' },
  { name: 'Fey Ancestry', text: 'Advantage on saves against being charmed; magic can\'t put you to sleep.' },
  { name: 'Trance', text: 'Meditate for 4 hours instead of sleeping 8 to get the benefit of a long rest.' },
  { name: 'Sunlight Sensitivity', text: 'Disadvantage on attack rolls and sight-based Perception checks when you, the target or what you\'re looking at is in direct sunlight.' },
  { name: 'Drow Magic', text: 'Dancing Lights cantrip. At level 3, Faerie Fire once per long rest; at level 5, Darkness once per long rest. Charisma is the casting ability.' },
  { name: 'Drow Weapon Training', text: 'Proficient with rapiers, shortswords and hand crossbows.', auto: 'weapon attacks' },
];

// ---- Subraces and the added races ----
// A subrace shows its parent race's traits (minus the parent's bonus and speed lines) plus its own
function inheritTraits(parent) {
  return (RACE_TRAITS[parent] || []).filter(t => t.name !== 'Ability Score Increase' && t.name !== 'Speed');
}
const ELF_WEAPONS_TEXT = 'Proficient with longswords, shortswords, shortbows and longbows.';
RACE_TRAITS['high-elf'] = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Intelligence.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  ...inheritTraits('elf'),
  { name: 'Elf Weapon Training', text: ELF_WEAPONS_TEXT, auto: 'weapon attacks' },
  { name: 'Cantrip', text: 'One wizard cantrip of your choice; Intelligence is the casting ability.', choose: 'the cantrip (add it under Spells)' },
  { name: 'Extra Language', text: 'One extra language of your choice.' },
];
RACE_TRAITS['wood-elf'] = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Wisdom.', auto: 'ability scores' },
  { name: 'Speed', text: '35 ft (Fleet of Foot).', auto: 'speed' },
  ...inheritTraits('elf'),
  { name: 'Elf Weapon Training', text: ELF_WEAPONS_TEXT, auto: 'weapon attacks' },
  { name: 'Mask of the Wild', text: 'You can try to hide when only lightly obscured by foliage, heavy rain, falling snow, mist or similar.' },
];
RACE_TRAITS['hill-dwarf'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Wisdom.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '25 ft, not reduced by heavy armour.', auto: 'speed' },
  ...inheritTraits('dwarf'),
  { name: 'Dwarven Toughness', text: '+1 maximum HP per level.', auto: 'HP' },
];
RACE_TRAITS['mountain-dwarf'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +2 Strength.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '25 ft, not reduced by heavy armour.', auto: 'speed' },
  ...inheritTraits('dwarf'),
  { name: 'Dwarven Armor Training', text: 'Proficient with light and medium armour. If you wear armour, set your AC by clicking the AC box.' },
];
RACE_TRAITS['lightfoot-halfling'] = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Charisma.', auto: 'ability scores' },
  { name: 'Speed', text: '25 ft.', auto: 'speed' },
  ...inheritTraits('halfling'),
  { name: 'Naturally Stealthy', text: 'You can try to hide when obscured only by a creature at least one size larger than you.' },
];
RACE_TRAITS['stout-halfling'] = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '25 ft.', auto: 'speed' },
  ...inheritTraits('halfling'),
  { name: 'Stout Resilience', text: 'Advantage on saves against poison; resistance to poison damage.' },
];
RACE_TRAITS['forest-gnome'] = [
  { name: 'Ability Score Increase', text: '+2 Intelligence, +1 Dexterity.', auto: 'ability scores' },
  { name: 'Speed', text: '25 ft.', auto: 'speed' },
  ...inheritTraits('gnome'),
  { name: 'Natural Illusionist', text: 'Minor Illusion cantrip; Intelligence is the casting ability.' },
  { name: 'Speak with Small Beasts', text: 'Communicate simple ideas with Small or smaller beasts.' },
];
RACE_TRAITS['rock-gnome'] = [
  { name: 'Ability Score Increase', text: '+2 Intelligence, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '25 ft.', auto: 'speed' },
  ...inheritTraits('gnome'),
  { name: 'Artificer\'s Lore', text: 'Double your proficiency bonus on History checks about magic items, alchemical objects or technological devices.' },
  { name: 'Tinker', text: 'Proficient with tinker\'s tools; build tiny clockwork devices (toy, fire starter, music box).' },
];
const AASIMAR_BASE = () => inheritTraits('aasimar');
RACE_TRAITS['protector-aasimar'] = [
  { name: 'Ability Score Increase', text: '+2 Charisma, +1 Wisdom.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  ...AASIMAR_BASE(),
  { name: 'Radiant Soul', text: 'From level 3, action: transform for 1 minute. Spectral wings give a flying speed of 30 ft, and once per turn one attack or spell deals extra radiant damage equal to your level. Once per long rest.' },
];
RACE_TRAITS['scourge-aasimar'] = [
  { name: 'Ability Score Increase', text: '+2 Charisma, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  ...AASIMAR_BASE(),
  { name: 'Radiant Consumption', text: 'From level 3, action: blaze with light for 1 minute. You and creatures within 10 ft take radiant damage equal to half your level each turn, and once per turn one attack or spell deals extra radiant damage equal to your level. Once per long rest.' },
];
RACE_TRAITS['fallen-aasimar'] = [
  { name: 'Ability Score Increase', text: '+2 Charisma, +1 Strength.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  ...AASIMAR_BASE(),
  { name: 'Necrotic Shroud', text: 'From level 3, action: transform for 1 minute. Creatures within 10 ft must make a Charisma save (DC 8 + proficiency + CHA modifier) or be frightened of you, and once per turn one attack or spell deals extra necrotic damage equal to your level. Once per long rest.' },
];
RACE_TRAITS.goliath = [
  { name: 'Ability Score Increase', text: '+2 Strength, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Natural Athlete', text: 'Proficiency in Athletics.', auto: 'skills' },
  { name: 'Stone\'s Endurance', text: 'Reaction when you take damage: reduce it by 1d12 + your CON modifier. Once per short or long rest.' },
  { name: 'Powerful Build', text: 'Count as one size larger for carrying capacity and what you can push, drag or lift.' },
  { name: 'Mountain Born', text: 'Resistance to cold damage; acclimated to high altitude.' },
];
RACE_TRAITS.firbolg = [
  { name: 'Ability Score Increase', text: '+2 Wisdom, +1 Strength.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Firbolg Magic', text: 'Cast Detect Magic and Disguise Self (can appear up to 3 ft shorter) once each per short or long rest; Wisdom is the casting ability.' },
  { name: 'Hidden Step', text: 'Bonus action: turn invisible until the start of your next turn or until you attack, deal damage or force a save. Once per short or long rest.' },
  { name: 'Powerful Build', text: 'Count as one size larger for carrying capacity and what you can push, drag or lift.' },
  { name: 'Speech of Beast and Leaf', text: 'Beasts and plants understand the meaning of your words; advantage on Charisma checks to influence them.' },
];
RACE_TRAITS.bugbear = [
  { name: 'Ability Score Increase', text: '+2 Strength, +1 Dexterity.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Darkvision', text: '60 ft.' },
  { name: 'Long-Limbed', text: 'On your turn, your melee reach is 5 ft longer.' },
  { name: 'Powerful Build', text: 'Count as one size larger for carrying capacity and what you can push, drag or lift.' },
  { name: 'Sneaky', text: 'Proficiency in Stealth.', auto: 'skills' },
  { name: 'Surprise Attack', text: 'In the first round of combat, hitting a surprised creature deals an extra 2d6 damage (once per combat).' },
];
RACE_TRAITS.minotaur = [
  { name: 'Ability Score Increase', text: '+2 Strength, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Horns', text: 'Your horns are a natural weapon: unarmed strikes deal 1d6 piercing damage.' },
  { name: 'Goring Rush', text: 'After you Dash and move at least 20 ft, you can make a horn attack as a bonus action.' },
  { name: 'Hammering Horns', text: 'After a melee attack on your turn, bonus action: try to shove the target with your horns.' },
  { name: 'Imposing Presence', text: 'Proficiency in Intimidation or Persuasion (your choice).', choose: 'Intimidation or Persuasion (mark it in Skills)' },
];
RACE_TRAITS['air-genasi'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Dexterity.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Unending Breath', text: 'You can hold your breath indefinitely while not incapacitated.' },
  { name: 'Mingle with the Wind', text: 'Cast Levitate once per long rest, without material components; Constitution is the casting ability.' },
];
RACE_TRAITS['earth-genasi'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Strength.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Earth Walk', text: 'Ignore difficult terrain made of earth or stone.' },
  { name: 'Merge with Stone', text: 'Cast Pass without Trace once per long rest, without material components; Constitution is the casting ability.' },
];
RACE_TRAITS['fire-genasi'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Intelligence.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Darkvision', text: '60 ft (your vision in darkness is in shades of red).' },
  { name: 'Fire Resistance', text: 'Resistance to fire damage.' },
  { name: 'Reach to the Blaze', text: 'Produce Flame cantrip. At level 3, Burning Hands once per long rest (as a 1st-level spell). Constitution is the casting ability.' },
];
RACE_TRAITS['water-genasi'] = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Wisdom.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft, swimming 30 ft.', auto: 'speed' },
  { name: 'Acid Resistance', text: 'Resistance to acid damage.' },
  { name: 'Amphibious', text: 'Breathe air and water.' },
  { name: 'Call to the Wave', text: 'Shape Water cantrip. At level 3, Create or Destroy Water once per long rest (as a 2nd-level spell). Constitution is the casting ability.' },
];
RACE_TRAITS.triton = [
  { name: 'Ability Score Increase', text: '+1 Strength, +1 Constitution, +1 Charisma.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft, swimming 30 ft.', auto: 'speed' },
  { name: 'Amphibious', text: 'Breathe air and water.' },
  { name: 'Control Air and Water', text: 'Fog Cloud once per long rest. At level 3, Gust of Wind; at level 5, Wall of Water; each once per long rest. Charisma is the casting ability.' },
  { name: 'Emissary of the Sea', text: 'Communicate simple ideas with beasts that breathe water.' },
  { name: 'Guardians of the Depths', text: 'Resistance to cold damage; ignore drawbacks of deep, underwater environments.' },
];
RACE_TRAITS.githyanki = [
  { name: 'Ability Score Increase', text: '+2 Strength, +1 Intelligence.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Decadent Mastery', text: 'One language, and proficiency in one skill or tool, of your choice.', choose: 'a skill or tool (mark a skill in Skills)' },
  { name: 'Martial Prodigy', text: 'Proficient with light and medium armour, shortswords, longswords and greatswords.', auto: 'weapon attacks' },
  { name: 'Githyanki Psionics', text: 'Mage Hand cantrip (the hand is invisible). At level 3, Jump once per long rest; at level 5, Misty Step once per long rest. Intelligence is the casting ability.' },
];
RACE_TRAITS.githzerai = [
  { name: 'Ability Score Increase', text: '+2 Wisdom, +1 Intelligence.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Mental Discipline', text: 'Advantage on saves against being charmed or frightened.' },
  { name: 'Githzerai Psionics', text: 'Mage Hand cantrip (the hand is invisible). At level 3, Shield once per long rest; at level 5, Detect Thoughts once per long rest. Wisdom is the casting ability.' },
];
RACE_TRAITS.goblin = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Constitution.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Darkvision', text: '60 ft.' },
  { name: 'Fury of the Small', text: 'When you damage a creature larger than you, add damage equal to your level. Once per short or long rest.' },
  { name: 'Nimble Escape', text: 'Disengage or Hide as a bonus action on each of your turns.' },
];
RACE_TRAITS.kenku = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Wisdom.', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Expert Forgery', text: 'Advantage on checks to produce forgeries or copies of objects you\'ve seen.' },
  { name: 'Kenku Training', text: 'Proficiency in two of Acrobatics, Deception, Stealth and Sleight of Hand.', choose: 'two skills (mark them in Skills)' },
  { name: 'Mimicry', text: 'Mimic sounds and voices you have heard; a listener needs a Wisdom (Insight) check against your Charisma (Deception) to tell.' },
];
RACE_TRAITS.harengon = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Wisdom. (The book lets you put these anywhere; change them with Edit if you prefer.)', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft.', auto: 'speed' },
  { name: 'Hare-Trigger', text: 'Add your proficiency bonus to initiative.', auto: 'initiative' },
  { name: 'Leporine Senses', text: 'Proficiency in Perception.', auto: 'skills' },
  { name: 'Lucky Footwork', text: 'Reaction when you fail a Dexterity save: add 1d4, possibly turning it into a success.' },
  { name: 'Rabbit Hop', text: 'Bonus action: jump 5 ft × your proficiency bonus without provoking opportunity attacks. Uses equal to your proficiency bonus per long rest.' },
];
RACE_TRAITS.owlin = [
  { name: 'Ability Score Increase', text: '+2 Dexterity, +1 Wisdom. (The book lets you put these anywhere; change them with Edit if you prefer.)', auto: 'ability scores' },
  { name: 'Speed', text: '30 ft, flying 30 ft (not while wearing medium or heavy armour).', auto: 'speed' },
  { name: 'Darkvision', text: '120 ft.' },
  { name: 'Flight', text: 'Flying speed equal to your walking speed, if you aren\'t wearing medium or heavy armour.' },
  { name: 'Silent Feathers', text: 'Proficiency in Stealth.', auto: 'skills' },
];
RACE_TRAITS.lizardfolk = [
  { name: 'Ability Score Increase', text: '+2 Constitution, +1 Wisdom.', auto: 'ability scores and HP' },
  { name: 'Speed', text: '30 ft, swimming 30 ft.', auto: 'speed' },
  { name: 'Natural Armor', text: 'Without armour, your AC is 13 + your DEX modifier (a shield still adds its bonus).', auto: 'AC' },
  { name: 'Bite', text: 'Your fanged maw is a natural weapon: unarmed strikes deal 1d6 piercing damage.' },
  { name: 'Hungry Jaws', text: 'Bonus action: a special bite attack; on a hit you gain temporary HP equal to your CON modifier. Once per short or long rest.' },
  { name: 'Hold Breath', text: 'Hold your breath for up to 15 minutes.' },
  { name: 'Hunter\'s Lore', text: 'Proficiency in two of Animal Handling, Nature, Perception, Stealth and Survival.', choose: 'two skills (mark them in Skills)' },
  { name: 'Cunning Artisan', text: 'During a short rest, craft a simple weapon, shield or tool from a slain creature\'s bones and hide.' },
];

const RACE_SKILLS = { elf: ['Perception'], drow: ['Perception'], 'half-orc': ['Intimidation'], tabaxi: ['Perception', 'Stealth'], tortle: ['Survival'],
  'high-elf': ['Perception'], 'wood-elf': ['Perception'], goliath: ['Athletics'], bugbear: ['Stealth'],
  harengon: ['Perception'], owlin: ['Stealth'] };
const RACE_WEAPONS = { dwarf: ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'], drow: ['rapier', 'shortsword', 'hand-crossbow'],
  'high-elf': ['longsword', 'shortsword', 'shortbow', 'longbow'], 'wood-elf': ['longsword', 'shortsword', 'shortbow', 'longbow'],
  'hill-dwarf': ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'], 'mountain-dwarf': ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'],
  githyanki: ['shortsword', 'longsword', 'greatsword'] };
const RACE_HP_PER_LEVEL = { 'hill-dwarf': 1 };   // Dwarven Toughness
const RACE_INIT_PROF = ['harengon'];             // Hare-Trigger
const RACE_NATURAL_AC = { lizardfolk: 13 };      // 13 + DEX without armour
const RACE_AC_BONUS = { warforged: 1 };

// Full casters' spell slots by level (2014 PHB). Corrected Nov 2026: levels 12 to 20 were shifted.
const FULL_CASTER_SLOTS = [[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];

const CLASSES = [
  { id:'barbarian', saves:['str','con'], name:'Barbarian', icon:'⚔️', desc:'Rage, Unarmored Defense', hd:12, spellcaster:false,
    weaponProf:'all', statHp:'con', weaponLimit:4,
    spellSlots:null },
  { id:'bard', saves:['dex','cha'], name:'Bard', icon:'🎵', desc:'Bardic Inspiration, Spellcasting', hd:8, spellcaster:true,
    weaponProf:'simple,hand-crossbow,longsword,rapier,shortsword', statHp:'cha', weaponLimit:3,
    cantripsKnown:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],
    spellsKnown:  [4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],
    spellSlots:FULL_CASTER_SLOTS },
  { id:'cleric', saves:['wis','cha'], name:'Cleric', icon:'✝️', desc:'Divine Domain, Spellcasting', hd:8, spellcaster:true,
    weaponProf:'simple', statHp:'wis', weaponLimit:2,
    cantripsKnown:[3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5],
    spellSlots:FULL_CASTER_SLOTS },
  { id:'druid', saves:['int','wis'], name:'Druid', icon:'🌿', desc:'Wild Shape, Spellcasting', hd:8, spellcaster:true,
    weaponProf:'club,dagger,dart,javelin,mace,quarterstaff,scimitar,sickle,sling,spear', statHp:'wis', weaponLimit:2,
    cantripsKnown:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],
    spellSlots:FULL_CASTER_SLOTS },
  { id:'fighter', saves:['str','con'], name:'Fighter', icon:'🛡', desc:'Action Surge, Fighting Style', hd:10, spellcaster:false,
    weaponProf:'all', statHp:'con', weaponLimit:4,
    spellSlots:null },
  { id:'monk', saves:['str','dex'], name:'Monk', icon:'👊', desc:'Ki, Unarmored Movement', hd:8, spellcaster:false,
    weaponProf:'simple,shortsword', statHp:'dex', weaponLimit:2,
    spellSlots:null },
  { id:'paladin', saves:['wis','cha'], name:'Paladin', icon:'🌟', desc:'Divine Smite, Lay on Hands', hd:10, spellcaster:true,
    weaponProf:'all', statHp:'cha', weaponLimit:3,
    cantripsKnown:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    spellSlots:[[],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]] },
  { id:'ranger', saves:['str','dex'], name:'Ranger', icon:'🏹', desc:"Hunter's Mark, Natural Explorer", hd:10, spellcaster:true,
    weaponProf:'all', statHp:'wis', weaponLimit:3,
    cantripsKnown:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    spellsKnown:  [0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],
    spellSlots:[[],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]] },
  { id:'rogue', saves:['dex','int'], name:'Rogue', icon:'🗡', desc:"Sneak Attack, Thieves' Cant", hd:8, spellcaster:false,
    weaponProf:'simple,hand-crossbow,longsword,rapier,shortsword', statHp:'dex', weaponLimit:3,
    spellSlots:null },
  { id:'sorcerer', saves:['con','cha'], name:'Sorcerer', icon:'💫', desc:'Sorcerous Origin, Metamagic', hd:6, spellcaster:true,
    weaponProf:'dagger,dart,quarterstaff,light-crossbow', statHp:'cha', weaponLimit:2,
    cantripsKnown:[4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6],
    spellsKnown:  [2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],
    spellSlots:FULL_CASTER_SLOTS },
  { id:'warlock', saves:['wis','cha'], name:'Warlock', icon:'👁', desc:'Eldritch Invocations, Pact Magic', hd:8, spellcaster:true,
    weaponProf:'simple', statHp:'cha', weaponLimit:2,
    cantripsKnown:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],
    spellsKnown:  [2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15],
    spellSlots:[[1],[2],[0,2],[0,2],[0,0,2],[0,0,2],[0,0,0,2],[0,0,0,2],[0,0,0,0,2],[0,0,0,0,2],[0,0,0,0,3],[0,0,0,0,3],[0,0,0,0,3],[0,0,0,0,3],[0,0,0,0,3],[0,0,0,0,3],[0,0,0,0,4],[0,0,0,0,4],[0,0,0,0,4],[0,0,0,0,4]] },
  { id:'wizard', saves:['int','wis'], name:'Wizard', icon:'🧙', desc:'Arcane Recovery, Spellbook', hd:6, spellcaster:true,
    weaponProf:'dagger,dart,quarterstaff,light-crossbow', statHp:'int', weaponLimit:2, spellbookPerLevel:2,
    cantripsKnown:[3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5],
    spellSlots:FULL_CASTER_SLOTS },
  { id:'artificer', saves:['con','int'], name:'Artificer', icon:'⚙️', desc:'Magical Tinkering, Infusions', hd:8, spellcaster:true,
    weaponProf:'simple,hand-crossbow,heavy-crossbow', statHp:'int', weaponLimit:3,
    cantripsKnown:[2,2,2,2,2,2,2,2,2,3,3,3,3,4,4,4,4,4,4,4],
    spellSlots:[[2],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]] },
  { id:'blood-hunter', saves:['dex','int'], name:'Blood Hunter', icon:'🩸', desc:'Blood Maledict, Crimson Rite', hd:10, spellcaster:false,
    weaponProf:'all', statHp:'str', weaponLimit:3,
    spellSlots:null },
];

// ============================================================
// SUBCLASSES
// ============================================================
const SUBCLASS_LEVEL = { barbarian:3, bard:3, cleric:1, druid:2, fighter:3, monk:3, paladin:3, ranger:3, rogue:3, sorcerer:1, warlock:1, wizard:2, artificer:3, 'blood-hunter':3 };
const SUBCLASS_LABEL = { barbarian:'Primal Path', bard:'Bard College', cleric:'Divine Domain', druid:'Druid Circle', fighter:'Martial Archetype', monk:'Monastic Tradition', paladin:'Sacred Oath', ranger:'Ranger Archetype', rogue:'Roguish Archetype', sorcerer:'Sorcerous Origin', warlock:'Otherworldly Patron', wizard:'Arcane Tradition', artificer:'Artificer Specialty', 'blood-hunter':'Blood Hunter Order' };
const SUBCLASSES = {
  barbarian:['Path of the Berserker','Path of the Totem Warrior','Path of the Zealot','Path of Wild Magic'],
  bard:['College of Lore','College of Valor','College of Glamour','College of Eloquence'],
  cleric:['Life Domain','Light Domain','Trickery Domain','War Domain','Tempest Domain','Knowledge Domain'],
  druid:['Circle of the Land','Circle of the Moon','Circle of Spores','Circle of Stars'],
  fighter:['Champion','Battle Master','Eldritch Knight','Rune Knight'],
  monk:['Way of the Open Hand','Way of Shadow','Way of the Four Elements','Way of Mercy'],
  paladin:['Oath of Devotion','Oath of the Ancients','Oath of Vengeance','Oath of Conquest'],
  ranger:['Hunter','Beast Master','Gloom Stalker','Fey Wanderer'],
  rogue:['Thief','Assassin','Arcane Trickster','Swashbuckler','Soulknife'],
  sorcerer:['Draconic Bloodline','Wild Magic','Divine Soul','Aberrant Mind','Clockwork Soul'],
  warlock:['The Archfey','The Fiend','The Great Old One','The Celestial','The Hexblade','The Undead'],
  wizard:['School of Abjuration','School of Conjuration','School of Divination','School of Enchantment','School of Evocation','School of Illusion','School of Necromancy','School of Transmutation','Bladesinging'],
  artificer:['Alchemist','Artillerist','Battle Smith','Armorer'],
  'blood-hunter':['Order of the Ghostslayer','Order of the Profane Soul','Order of the Mutant','Order of the Lycan'],
};


// Weapon proficiency checker: returns true if class can use weapon
function classCanUseWeapon(classId, weapon) {
  const cls = CLASSES.find(c => c.id === classId);
  if (!cls) return false;
  if (cls.weaponProf === 'all') return true;
  const profs = cls.weaponProf.split(',').map(s => s.trim());
  if (profs.includes('simple') && weapon.weight === 'Simple') return true;
  if (profs.includes('martial') && weapon.weight === 'Martial') return true;
  if (profs.includes(weapon.id)) return true;
  return false;
}

// Spell slot limits by class and level
function getSpellAllowances(classId, charLevel) {
  const cls = CLASSES.find(c => c.id === classId);
  if (!cls || !cls.spellcaster || !cls.spellSlots) return null;
  const lvlIdx = Math.min(charLevel - 1, 19);
  const slots = cls.spellSlots[lvlIdx];
  const cantrips = cls.cantripsKnown ? cls.cantripsKnown[lvlIdx] : 0;
  const spellsKnown = cls.spellsKnown ? cls.spellsKnown[lvlIdx] : null; // null = prepared caster (all)
  return { slots, cantrips, spellsKnown };
}

// Returns how many spells of each level a caster can know/prepare
function getSpellLimits(classId, charLevel, stats) {
  const cls = CLASSES.find(c => c.id === classId);
  if (!cls || !cls.spellcaster) return null;
  const allowances = getSpellAllowances(classId, charLevel);
  if (!allowances) return null;
  
  const result = { cantrips: allowances.cantrips, byLevel: {} };
  
  if (allowances.spellsKnown !== null) {
    // Known caster (bard, sorcerer, warlock, ranger, paladin) - limited total known spells
    result.totalKnown = allowances.spellsKnown;
    result.isPrepared = false;
  } else {
    // Prepared caster: cleric, druid, wizard = level + modifier;
    // paladin, artificer (half casters) = half level + modifier (2014 rules)
    const modStat = cls.statHp; // spellcasting ability
    const spellMod = stats ? Math.floor(((stats[modStat] || 10) - 10) / 2) : 0;
    const casterLevel = ['paladin','artificer'].includes(classId) ? Math.floor(charLevel / 2) : charLevel;
    result.totalKnown = Math.max(1, casterLevel + spellMod);
    result.isPrepared = true;
  }
  
  return result;
}

const SKILL_LIST = [
  {name:'Acrobatics',ab:'dex'},{name:'Animal Handling',ab:'wis'},{name:'Arcana',ab:'int'},
  {name:'Athletics',ab:'str'},{name:'Deception',ab:'cha'},{name:'History',ab:'int'},
  {name:'Insight',ab:'wis'},{name:'Intimidation',ab:'cha'},{name:'Investigation',ab:'int'},
  {name:'Medicine',ab:'wis'},{name:'Nature',ab:'int'},{name:'Perception',ab:'wis'},
  {name:'Performance',ab:'cha'},{name:'Persuasion',ab:'cha'},{name:'Religion',ab:'int'},
  {name:'Sleight of Hand',ab:'dex'},{name:'Stealth',ab:'dex'},{name:'Survival',ab:'wis'},
];

const BACKGROUNDS = [
  { id:'acolyte', name:'Acolyte', icon:'🕯', desc:'Insight, Religion' },
  { id:'charlatan', name:'Charlatan', icon:'🎭', desc:'Deception, Sleight of Hand' },
  { id:'criminal', name:'Criminal', icon:'🗝', desc:'Deception, Stealth' },
  { id:'entertainer', name:'Entertainer', icon:'🎪', desc:'Acrobatics, Performance' },
  { id:'folk-hero', name:'Folk Hero', icon:'🌾', desc:'Animal Handling, Survival' },
  { id:'guild-artisan', name:'Guild Artisan', icon:'⚒', desc:'Insight, Persuasion' },
  { id:'hermit', name:'Hermit', icon:'🏔', desc:'Medicine, Religion' },
  { id:'noble', name:'Noble', icon:'👑', desc:'History, Persuasion' },
  { id:'outlander', name:'Outlander', icon:'🌲', desc:'Athletics, Survival' },
  { id:'sage', name:'Sage', icon:'📚', desc:'Arcana, History' },
  { id:'sailor', name:'Sailor', icon:'⚓', desc:'Athletics, Perception' },
  { id:'soldier', name:'Soldier', icon:'🎖', desc:'Athletics, Intimidation' },
  { id:'urchin', name:'Urchin', icon:'🐀', desc:'Sleight of Hand, Stealth' },
  { id:'far-traveler', name:'Far Traveler', icon:'🌍', desc:'Insight, Perception' },
];

const SPELLS = [
  // ── CANTRIPS ──────────────────────────────────────────────────────────────
  // Artificer
  { id:'guidance', name:'Guidance', level:0, school:'Divination', classes:['cleric','druid','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 minute', desc:'You touch a willing creature and grant divine guidance.', detail:'Once before the spell ends, the target can roll a d4 and add the number to one ability check of its choice. The spell then ends.' },
  { id:'mage-hand', name:'Mage Hand', level:0, school:'Conjuration', classes:['bard','wizard','sorcerer','warlock','artificer'], cast:'1 action', range:'30 ft', duration:'1 minute', desc:'A spectral, floating hand appears at a point you choose.', detail:'The hand can manipulate objects, open containers, retrieve items, and pour out containers. It cannot attack, activate magic items, or carry more than 10 pounds. Move the hand up to 30 ft per action.' },
  { id:'prestidigitation', name:'Prestidigitation', level:0, school:'Transmutation', classes:['bard','sorcerer','warlock','wizard','artificer'], cast:'1 action', range:'10 ft', duration:'Up to 1 hour', desc:'A minor magical trick that novice spellcasters use for practice.', detail:'Create a small sensory effect, light or snuff a small fire, clean or soil an object, chill/warm/flavor up to 1 cubic foot of material, make a color or mark appear on an object for 1 hour, or create a small illusory image that fits in your hand.' },
  { id:'firebolt', name:'Fire Bolt', level:0, school:'Evocation', classes:['wizard','sorcerer','artificer'], cast:'1 action', range:'120 ft', duration:'Instantaneous', desc:'Hurl a mote of fire at a creature or object.', detail:'Make a ranged spell attack. On a hit, deal 1d10 fire damage (2d10 at 5th, 3d10 at 11th, 4d10 at 17th). Flammable objects that are not worn or carried also ignite.' },
  { id:'thorn-whip', name:'Thorn Whip', level:0, school:'Transmutation', classes:['druid','artificer'], cast:'1 action', range:'30 ft', duration:'Instantaneous', desc:'Strike with a long, vine-like whip covered in thorns.', detail:'Make a melee spell attack. On a hit: 1d6 piercing damage and the target is pulled up to 10 feet toward you. Damage increases at 5th (2d6), 11th (3d6), 17th (4d6).' },
  { id:'resistance', name:'Resistance', level:0, school:'Abjuration', classes:['cleric','druid','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 minute', desc:'You touch one willing creature and grant it resistance.', detail:'Once before the spell ends, the target can roll a d4 and add the number to one saving throw. The spell then ends.' },
  { id:'spare-the-dying', name:'Spare the Dying', level:0, school:'Necromancy', classes:['cleric','artificer'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Stabilize a dying creature.', detail:'You touch a living creature that has 0 hit points. The creature becomes stable. This spell has no effect on undead or constructs.' },
  // Bard
  { id:'vicious-mockery', name:'Vicious Mockery', level:0, school:'Enchantment', classes:['bard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'Unleash a string of insults laced with subtle enchantments.', detail:'Target must succeed on a Wisdom save or take 1d4 psychic damage and have disadvantage on the next attack roll before the end of its next turn. Damage increases at 5th, 11th, and 17th level.' },
  { id:'thunderclap', name:'Thunderclap', level:0, school:'Evocation', classes:['bard','druid','sorcerer','warlock','wizard'], cast:'1 action', range:'Self (5-ft radius)', duration:'Instantaneous', desc:'Create a burst of thunderous sound.', detail:'Each creature within 5 feet must succeed on a Constitution save or take 1d6 thunder damage. The sound can be heard 100 feet away.' },
  { id:'blade-ward', name:'Blade Ward', level:0, school:'Abjuration', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'Self', duration:'1 round', desc:'Extend your hand and trace a sigil of warding in the air.', detail:'Until the end of your next turn, you have resistance against bludgeoning, piercing, and slashing damage dealt by weapon attacks.' },
  { id:'friends', name:'Friends', level:0, school:'Enchantment', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Gain advantage on Charisma checks against one creature.', detail:'For the duration, you have advantage on all Charisma checks directed at one creature of your choice that is not hostile to you. When the spell ends, the creature realizes you used magic on it.' },
  { id:'true-strike', name:'True Strike', level:0, school:'Divination', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 round', desc:'Gain a brief insight into a target\'s defenses.', detail:'Your next attack roll against the target before the end of your next turn has advantage.' },
  { id:'message', name:'Message', level:0, school:'Transmutation', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'1 round', desc:'Whisper a message to a creature and hear a whispered reply.', detail:'Point your finger toward a creature within range and whisper a message. The target hears the message and can reply in a whisper only you can hear. Walls don\'t prevent the spell, but magical silence does.' },
  // Cleric
  { id:'sacred-flame', name:'Sacred Flame', level:0, school:'Evocation', classes:['cleric'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'Flame-like radiance descends on a creature you can see.', detail:'Target must succeed on a Dexterity saving throw or take 1d8 radiant damage. The target gains no benefit from cover. Damage increases by 1d8 at 5th, 11th, and 17th level.' },
  { id:'toll-dead', name:'Toll the Dead', level:0, school:'Necromancy', classes:['cleric','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'You point at one creature you can see and the sound of a dolorous bell fills the air.', detail:'Target must succeed on a Wisdom save or take 1d8 necrotic damage. If the target is missing any hit points, the damage increases to 1d12. Increases at 5th, 11th, and 17th level.' },
  { id:'word-of-radiance', name:'Word of Radiance', level:0, school:'Evocation', classes:['cleric'], cast:'1 action', range:'5 ft', duration:'Instantaneous', desc:'Speak a divine word and sear nearby enemies with radiance.', detail:'Each creature of your choice within 5 feet must make a Constitution save or take 1d6 radiant damage. Damage increases at 5th (2d6), 11th (3d6), 17th (4d6).' },
  { id:'light', name:'Light', level:0, school:'Evocation', classes:['bard','cleric','sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'1 hour', desc:'An object you touch begins to shed bright light.', detail:'A touched object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be colored as desired. Completely covering the object blocks the light. The spell ends if you cast it again or dismiss it.' },
  { id:'thaumaturgy', name:'Thaumaturgy', level:0, school:'Transmutation', classes:['cleric'], cast:'1 action', range:'30 ft', duration:'Up to 1 minute', desc:'Manifest a minor wonder, a sign of supernatural power.', detail:'Create one of the following effects: voice booms, flames flare, tremors shake ground, eyes turn black, door slams, or ominous sounds fill the air. Each effect lasts 1 minute. You can have up to three effects active at once.' },
  // Druid
  { id:'shillelagh', name:'Shillelagh', level:0, school:'Transmutation', classes:['druid'], cast:'1 bonus action', range:'Touch', duration:'1 minute', desc:'The wood of a club or quarterstaff you are holding is imbued with nature power.', detail:'For the duration, you can use your spellcasting ability instead of Strength for attack and damage rolls, and the weapon deals 1d8 bludgeoning damage. The weapon also becomes magical if it was not already.' },
  { id:'druidcraft', name:'Druidcraft', level:0, school:'Transmutation', classes:['druid'], cast:'1 action', range:'30 ft', duration:'Instantaneous', desc:'A minor nature trick signaling your connection to the wild.', detail:'Create one small effect: predict weather, cause a flower to bloom, create a tiny sensory effect like a rustling of leaves, or light/snuff a small flame.' },
  { id:'poison-spray', name:'Poison Spray', level:0, school:'Conjuration', classes:['druid','sorcerer','warlock','wizard'], cast:'1 action', range:'10 ft', duration:'Instantaneous', desc:'Extend your hand and project a puff of noxious gas.', detail:'The target must succeed on a Constitution save or take 1d12 poison damage. Damage increases at 5th (2d12), 11th (3d12), 17th (4d12).' },
  { id:'produce-flame', name:'Produce Flame', level:0, school:'Conjuration', classes:['druid'], cast:'1 action', range:'Self', duration:'10 minutes', desc:'A flickering flame appears in your hand.', detail:'A nonmagical flame appears in your hand, shedding bright light in a 10-foot radius. You can also hurl the flame as an attack (ranged spell attack, 1d8 fire, 30 ft range). Damage increases at 5th, 11th, and 17th level.' },
  // Ranger (PHB cantrips not available, but none needed — ranger has no cantrips by default)
  // Sorcerer
  { id:'ray-of-frost', name:'Ray of Frost', level:0, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'A frigid beam of blue-white light streaks toward a creature.', detail:'Make a ranged spell attack. On a hit: 1d8 cold damage and the target\'s speed is reduced by 10 feet until the start of your next turn. Damage increases at 5th (2d8), 11th (3d8), 17th (4d8).' },
  { id:'chill-touch', name:'Chill Touch', level:0, school:'Necromancy', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'120 ft', duration:'1 round', desc:'Create a ghostly skeletal hand to attack a creature.', detail:'Make a ranged spell attack. On a hit: 1d8 necrotic damage and the target cannot regain HP until start of your next turn. Undead targets also have disadvantage on attacks against you. Damage increases at 5th, 11th, 17th level.' },
  { id:'acid-splash', name:'Acid Splash', level:0, school:'Conjuration', classes:['sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'Hurl a bubble of acid at one or two creatures.', detail:'Target one creature, or two creatures within 5 feet of each other. Each must succeed on a Dexterity save or take 1d6 acid damage. Damage increases at 5th (2d6), 11th (3d6), 17th (4d6).' },
  { id:'shocking-grasp', name:'Shocking Grasp', level:0, school:'Evocation', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Lightning springs from your hand to shock a creature you try to touch.', detail:'Make a melee spell attack (advantage against creatures wearing metal armor). On a hit: 1d8 lightning damage and the target cannot take reactions until start of its next turn. Damage increases at 5th, 11th, 17th level.' },
  { id:'dancing-lights', name:'Dancing Lights', level:0, school:'Evocation', classes:['bard','sorcerer','wizard','artificer'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Create up to four torch-sized lights within range.', detail:'Create up to four torch-sized lights that can be arranged in any shape. As a bonus action, move the lights up to 60 feet. You can also combine them into one vaguely humanoid shape of Medium size.' },
  // Warlock
  { id:'eldritch-blast', name:'Eldritch Blast', level:0, school:'Evocation', classes:['warlock'], cast:'1 action', range:'120 ft', duration:'Instantaneous', desc:'A beam of crackling energy streaks toward a creature.', detail:'Make a ranged spell attack against the target. On a hit, deal 1d10 force damage. At higher levels: 2 beams at 5th, 3 at 11th, 4 at 17th. Each beam can target the same or different creatures.' },
  { id:'minor-illusion', name:'Minor Illusion', level:0, school:'Illusion', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'30 ft', duration:'1 minute', desc:'Create a sound or image of an object within range.', detail:'Create a sound (volume from whisper to scream) or a visual image of an object no larger than a 5-foot cube. A creature that physically interacts with the image can identify it as illusory with a successful Investigation check.' },
  // Wizard
  { id:'mage-armor-cantrip', name:'Mending', level:0, school:'Transmutation', classes:['bard','cleric','druid','sorcerer','wizard','artificer'], cast:'1 minute', range:'Touch', duration:'Instantaneous', desc:'Repair a single break or tear in an object you touch.', detail:'As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage. This spell can physically repair a magic item or construct, but the spell can\'t restore magic to such an object.' },
  { id:'shape-water', name:'Shape Water', level:0, school:'Transmutation', classes:['druid','sorcerer','wizard'], cast:'1 action', range:'30 ft', duration:'Instantaneous or 1 hour', desc:'Choose an area of water that fits within a 5-foot cube.', detail:'Instantly move or alter the water in one of several ways: move it, shape it, change its flow, freeze it (not if a creature is in it), or change its color and opacity. Effects that aren\'t instantaneous last 1 hour.' },
  { id:'control-flames', name:'Control Flames', level:0, school:'Transmutation', classes:['druid','sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous or 1 hour', desc:'Exert control over a nonmagical flame within range.', detail:'Expand the flame up to 5 feet in one direction, extinguish it, double or halve its bright/dim light radius, cause it to flicker or form shapes. Instantaneous changes are permanent; other effects last 1 hour.' },
  // ── 1ST LEVEL ─────────────────────────────────────────────────────────────
  // Artificer (level 1)
  { id:'alarm', name:'Alarm', level:1, school:'Abjuration', classes:['ranger','wizard','artificer'], cast:'1 minute (ritual)', range:'30 ft', duration:'8 hours', desc:'Set an alarm against unwanted intrusion.', detail:'Set an alarm at a door, window, or area no larger than 20-foot cube. When a Tiny or larger creature enters, you are mentally or audibly alerted (your choice). You can designate creatures to not trigger the alarm.' },
  { id:'expeditious-retreat', name:'Expeditious Retreat', level:1, school:'Transmutation', classes:['sorcerer','warlock','wizard','artificer'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 10 minutes', desc:'Your movement speed increases dramatically.', detail:'You can take the Dash action as a bonus action on each of your turns until the spell ends.' },
  { id:'faerie-fire', name:'Faerie Fire', level:1, school:'Evocation', classes:['bard','druid','artificer'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Each object in a 20-ft cube is outlined in blue, green, or violet light.', detail:'Any creature in the area when the spell is cast is also outlined if it fails a Dexterity save. Outlined objects and affected creatures shed dim light. Attack rolls against affected creatures have advantage, and they can\'t benefit from invisibility.' },
  { id:'false-life', name:'False Life', level:1, school:'Necromancy', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'Self', duration:'1 hour', desc:'Bolstering yourself with a necromantic facsimile of life.', detail:'You gain 1d4+4 temporary hit points. At higher levels: additional 5 temporary hit points per slot above 1st.' },
  { id:'grease', name:'Grease', level:1, school:'Conjuration', classes:['wizard','artificer'], cast:'1 action', range:'60 ft', duration:'1 minute', desc:'Slick grease covers the ground in a 10-foot square.', detail:'The area becomes difficult terrain. Any creature entering or starting its turn in the area must succeed on a Dexterity save or fall prone. A creature that stands up in the area must also save.' },
  { id:'identify', name:'Identify', level:1, school:'Divination', classes:['bard','wizard','artificer'], cast:'1 minute (ritual)', range:'Touch', duration:'Instantaneous', desc:'Discern the properties of a magic item or object.', detail:'Learn what spells are affecting a creature or the properties of a magic item (including attunement requirements and how to use it). Also reveals whether an item is cursed.' },
  { id:'longstrider', name:'Longstrider', level:1, school:'Transmutation', classes:['bard','druid','ranger','wizard','artificer'], cast:'1 action', range:'Touch', duration:'1 hour', desc:'You touch a creature. Its speed increases by 10 feet.', detail:'You touch a creature whose speed increases by 10 feet until the spell ends. At higher levels: one additional creature per slot above 1st.' },
  { id:'purify-food-drink', name:'Purify Food and Drink', level:1, school:'Transmutation', classes:['cleric','druid','paladin','artificer'], cast:'1 action (ritual)', range:'10 ft', duration:'Instantaneous', desc:'Purify food and drink within a 5-foot radius sphere.', detail:'All nonmagical food and drink within a 5-foot radius sphere becomes purified, removing any poison, disease, or other contamination.' },
  { id:'sanctuary', name:'Sanctuary', level:1, school:'Abjuration', classes:['cleric','artificer'], cast:'1 bonus action', range:'30 ft', duration:'1 minute', desc:'Ward a creature against attack.', detail:'Until the spell ends, any creature who targets the warded creature with an attack or harmful spell must first make a Wisdom save. On a failed save, the creature must choose a new target or lose the attack or spell. The ward ends if the warded creature makes an attack, casts a harmful spell, or deals damage.' },
  // Bard (level 1)
  { id:'healing-word', name:'Healing Word', level:1, school:'Evocation', classes:['bard','cleric','druid'], cast:'1 bonus action', range:'60 ft', duration:'Instantaneous', desc:'A creature of your choice regains hit points.', detail:'A creature you can see within range regains 1d4 + your spellcasting ability modifier hit points. No effect on undead or constructs. At higher levels: +1d4 per slot level above 1st.' },
  { id:'cure-wounds', name:'Cure Wounds', level:1, school:'Evocation', classes:['bard','cleric','druid','paladin','ranger','artificer'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'A creature you touch regains hit points.', detail:'A creature you touch regains 1d8 + your spellcasting ability modifier hit points. No effect on undead or constructs. At higher levels: +1d8 per slot level above 1st.' },
  { id:'charm-person', name:'Charm Person', level:1, school:'Enchantment', classes:['bard','druid','sorcerer','warlock','wizard'], cast:'1 action', range:'30 ft', duration:'1 hour', desc:'You attempt to charm a humanoid you can see.', detail:'Target makes a Wisdom save (advantage if in combat). If it fails, it is charmed by you until the spell ends or you harm it. Regards you as a friendly acquaintance. On spell end, knows it was charmed. At higher levels: one additional target per slot above 1st.' },
  { id:'sleep', name:'Sleep', level:1, school:'Enchantment', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'90 ft', duration:'1 minute', desc:'Send creatures into a magical slumber.', detail:'Roll 5d8; creatures with the lowest HP are put to sleep first until the total is spent. Creatures wake when they take damage or are shaken awake. At higher levels: +2d8 per slot above 1st.' },
  { id:'thunderwave', name:'Thunderwave', level:1, school:'Evocation', classes:['bard','druid','sorcerer','wizard'], cast:'1 action', range:'Self (15-ft cube)', duration:'Instantaneous', desc:'A wave of thunderous force sweeps out from you.', detail:'Each creature in a 15-foot cube must make a Constitution save. On fail: 2d8 thunder damage and pushed 10 feet. On success: half damage, not pushed. Thunder is audible 300 feet away. At higher levels: +1d8 per slot above 1st.' },
  { id:'dissonant-whispers', name:'Dissonant Whispers', level:1, school:'Enchantment', classes:['bard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'Whisper a discordant melody that only one creature can hear.', detail:'Target must make a Wisdom save. On fail: 3d6 psychic damage and must use its reaction to move away from you as far as possible. On success: half damage and no movement. At higher levels: +1d6 per slot above 1st.' },
  { id:'heroism', name:'Heroism', level:1, school:'Enchantment', classes:['bard','paladin'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 minute', desc:'Imbue a willing creature with bravery.', detail:'The creature is immune to being frightened and gains temporary hit points equal to your spellcasting modifier at the start of each of its turns. At higher levels: one additional creature per slot above 1st.' },
  { id:'tasha-hideous-laughter', name:"Tasha's Hideous Laughter", level:1, school:'Enchantment', classes:['bard','wizard'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 minute', desc:'A creature of your choice perceives everything as hilariously funny.', detail:'The target must succeed on a Wisdom save or fall prone and become incapacitated, unable to stand up, for the duration. The target can repeat the save at the end of each turn (advantage if it took damage). Intelligence 4 or lower are unaffected.' },
  { id:'comprehend-languages', name:'Comprehend Languages', level:1, school:'Divination', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action (ritual)', range:'Self', duration:'1 hour', desc:'Understand any spoken or written language you encounter.', detail:'You understand the literal meaning of any spoken language you hear, and can read any written language. You must touch the surface to read. Takes 1 minute per page to decipher magical script.' },
  { id:'unseen-servant', name:'Unseen Servant', level:1, school:'Conjuration', classes:['bard','warlock','wizard'], cast:'1 action (ritual)', range:'60 ft', duration:'1 hour', desc:'Create an invisible, mindless force to perform simple tasks.', detail:'The servant can perform simple tasks: fetch, clean, mend, fold, sort, deliver, or hold. It cannot attack or carry more than 10 pounds. It has AC 10, HP 1, Strength 2, and a 15-foot speed.' },
  { id:'silent-image', name:'Silent Image', level:1, school:'Illusion', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 10 minutes', desc:'Create the image of an object, creature, or other visible phenomenon.', detail:'Create a silent visual illusion no larger than 15-foot cube. The image has no sound, smell, or tactile sensation. Physical interaction reveals it as an illusion (Dexterity save or Investigation check).' },
  // Cleric (level 1)
  { id:'bless', name:'Bless', level:1, school:'Enchantment', classes:['cleric','paladin'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 minute', desc:'Bless up to three creatures with divine favor.', detail:'Up to three creatures of your choice within range add a d4 to all attack rolls and saving throws for the duration. At higher levels: one additional creature per slot above 1st.' },
  { id:'command', name:'Command', level:1, school:'Enchantment', classes:['cleric','paladin'], cast:'1 action', range:'60 ft', duration:'1 round', desc:'Speak a one-word command to a creature.', detail:'The target must succeed on a Wisdom save or follow the command on its next turn. Options: Approach, Drop, Flee, Grovel, Halt. At higher levels: one additional target per slot above 1st. Undead and creatures that don\'t understand you are unaffected.' },
  { id:'guiding-bolt', name:'Guiding Bolt', level:1, school:'Evocation', classes:['cleric'], cast:'1 action', range:'120 ft', duration:'1 round', desc:'A flash of light streaks toward a creature of your choice.', detail:'Make a ranged spell attack. On a hit: 4d6 radiant damage and the next attack roll against the target before the end of your next turn has advantage. At higher levels: +1d6 per slot above 1st.' },
  { id:'inflict-wounds', name:'Inflict Wounds', level:1, school:'Necromancy', classes:['cleric'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Make a melee spell attack against a creature you can reach.', detail:'On a hit, the target takes 3d10 necrotic damage. At higher levels: +1d10 per slot above 1st.' },
  { id:'shield-of-faith', name:'Shield of Faith', level:1, school:'Abjuration', classes:['cleric','paladin'], cast:'1 bonus action', range:'60 ft', duration:'Concentration, up to 10 minutes', desc:'A shimmering field appears and surrounds a creature of your choice.', detail:'The target gains a +2 bonus to AC for the duration.' },
  { id:'protection-from-evil', name:'Protection from Evil and Good', level:1, school:'Abjuration', classes:['cleric','druid','paladin','warlock','wizard'], cast:'1 action', range:'Touch', duration:'Concentration, up to 10 minutes', desc:'Protect a creature from aberrations, celestials, elementals, fey, fiends, and undead.', detail:'The target is protected: such creatures have disadvantage on attacks against it, the target cannot be charmed, frightened, or possessed by them, and existing such effects are suppressed. Requires a component used throughout.' },
  // Druid (level 1)
  { id:'entangle', name:'Entangle', level:1, school:'Conjuration', classes:['druid'], cast:'1 action', range:'90 ft', duration:'Concentration, up to 1 minute', desc:'Grasping weeds and vines sprout from the ground.', detail:'Creatures in a 20-foot square must succeed on a Strength save or be restrained. The area becomes difficult terrain. A restrained creature can use its action to repeat the save, freeing itself on success. Plants wither when the spell ends.' },
  { id:'speak-with-animals', name:'Speak with Animals', level:1, school:'Divination', classes:['bard','druid','ranger'], cast:'1 action (ritual)', range:'Self', duration:'10 minutes', desc:'Gain the ability to comprehend and verbally communicate with beasts.', detail:'Beasts can understand your speech and you can understand their communication. Most beasts lack intelligence, so they can tell you about nearby locations, monsters, or prey in simple terms but not complex history.' },
  { id:'animal-friendship', name:'Animal Friendship', level:1, school:'Enchantment', classes:['bard','druid','ranger'], cast:'1 action', range:'30 ft', duration:'24 hours', desc:'Convince a beast that you mean it no harm.', detail:'The target beast must succeed on a Wisdom save or be charmed by you for 24 hours. Creatures with Intelligence of 4 or more are unaffected. At higher levels: one additional beast per slot above 1st.' },
  { id:'fog-cloud', name:'Fog Cloud', level:1, school:'Conjuration', classes:['druid','ranger','sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 hour', desc:'Create a 20-foot-radius sphere of fog centered on a point.', detail:'The sphere spreads around corners and its area is heavily obscured. A moderate or strong wind disperses the fog. At higher levels: radius increases by 20 feet per slot above 1st.' },
  { id:'goodberry', name:'Goodberry', level:1, school:'Transmutation', classes:['druid','ranger'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Up to ten berries appear in your hand, infused with magic.', detail:'A creature can use its action to eat one berry, regaining 1 hit point. The berry provides enough nourishment for one day. Berries lose their potency after 24 hours.' },
  { id:'jump', name:'Jump', level:1, school:'Transmutation', classes:['druid','ranger','sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'1 minute', desc:'You touch a creature. The creature\'s jump distance is tripled.', detail:'Until the spell ends, the creature\'s jump distance is tripled. At higher levels: one additional creature per slot above 1st.' },
  // Paladin (level 1)
  { id:'divine-smite', name:'Divine Smite', level:1, school:'Evocation', classes:['paladin'], cast:'1 bonus action', range:'Self', duration:'Instantaneous', desc:'Channel divine energy into your weapon strike.', detail:'When you hit a creature with a melee weapon attack, expend one spell slot to deal 2d8 radiant damage (plus 1d8 per slot level above 1st, max 5d8). Deals +1d8 against undead or fiends.' },
  { id:'wrathful-smite', name:'Wrathful Smite', level:1, school:'Evocation', classes:['paladin'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Your weapon crackles with psychic energy.', detail:'Next melee hit deals an extra 1d6 psychic damage and the target must make a Wisdom save or be frightened of you until the spell ends. As an action the frightened target can repeat the save to end the effect.' },
  { id:'thunderous-smite', name:'Thunderous Smite', level:1, school:'Evocation', classes:['paladin'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Wreath your weapon in booming thunder.', detail:'Next melee hit deals an extra 2d6 thunder damage and the target must make a Strength save or be pushed 10 feet away from you and knocked prone. Audible 300 feet away.' },
  { id:'searing-smite', name:'Searing Smite', level:1, school:'Evocation', classes:['paladin'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Your weapon blazes with white-hot intensity.', detail:'Next melee hit deals an extra 1d6 fire damage and ignites the target. At the start of each of its turns the target takes 1d6 fire damage until it or another creature uses an action to extinguish the fire. At higher levels: initial damage +1d6 per slot.' },
  // Ranger (level 1)
  { id:'hunters-mark', name:"Hunter's Mark", level:1, school:'Divination', classes:['ranger'], cast:'1 bonus action', range:'90 ft', duration:'Concentration, up to 1 hour', desc:'Mark a creature as your quarry.', detail:'You deal an extra 1d6 damage to the target when you hit it with a weapon attack, and have advantage on Perception and Survival checks to find it. If target dies, you can move the mark as a bonus action. At higher levels: 8 hours (3rd), 24 hours (5th).' },
  { id:'ensnaring-strike', name:'Ensnaring Strike', level:1, school:'Conjuration', classes:['ranger'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'A writhing mass of thorny vines erupts from your weapon strike.', detail:'Next melee hit: the target must make a Strength save or be restrained. While restrained, the target takes 1d6 piercing damage at the start of each turn. The target or another creature can use its action to make a Strength check against your spell save DC. At higher levels: +1d6 per slot.' },
  { id:'hail-of-thorns', name:'Hail of Thorns', level:1, school:'Conjuration', classes:['ranger'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'The next time you hit a creature with a ranged weapon attack, your ammo explodes.', detail:'The target and each creature within 5 feet must succeed on a Dexterity save or take 1d10 piercing damage. At higher levels: +1d10 per slot above 1st.' },
  { id:'zephyr-strike', name:'Zephyr Strike', level:1, school:'Transmutation', classes:['ranger'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Move like the wind. One attack has advantage and deals extra force damage.', detail:'Until the spell ends, your movement doesn\'t provoke opportunity attacks. Once before the spell ends, you can give yourself advantage on one weapon attack. That attack deals an extra 1d8 force damage on a hit and your speed is not reduced by difficult terrain for that move.' },
  // Sorcerer / Wizard (level 1)
  { id:'magic-missile', name:'Magic Missile', level:1, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'Instantaneous', desc:'Darts of magical force that always hit.', detail:'Create three glowing darts of magical force. Each dart hits a creature of your choice automatically, dealing 1d4+1 force damage. At higher levels: one additional dart per slot level above 1st.' },
  { id:'mage-armor', name:'Mage Armor', level:1, school:'Abjuration', classes:['sorcerer','wizard'], cast:'1 action', range:'Touch', duration:'8 hours', desc:'Surround a willing creature with a magical field.', detail:'The target\'s base AC becomes 13 + their Dexterity modifier. The spell ends if the target puts on armor or if you dismiss it.' },
  { id:'burning-hands', name:'Burning Hands', level:1, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'Self (15-ft cone)', duration:'Instantaneous', desc:'A thin sheet of flames shoots forth from your outstretched fingertips.', detail:'Each creature in a 15-foot cone must make a Dexterity save. On fail: 3d6 fire damage. On success: half damage. Flammable objects ignite. At higher levels: +1d6 per slot above 1st.' },
  { id:'feather-fall', name:'Feather Fall', level:1, school:'Transmutation', classes:['bard','sorcerer','wizard','artificer'], cast:'1 reaction', range:'60 ft', duration:'1 minute', desc:'Slow the descent of up to five falling creatures.', detail:'The falling rate slows to 60 feet per round. Landing creatures take no damage from the fall. At higher levels: one additional creature per slot above 1st.' },
  { id:'shield', name:'Shield', level:1, school:'Abjuration', classes:['sorcerer','wizard'], cast:'1 reaction', range:'Self', duration:'1 round', desc:'Create an invisible barrier of magical force.', detail:'When you are hit by an attack or targeted by Magic Missile, you gain a +5 bonus to AC until the start of your next turn (including against the triggering attack). Also negates Magic Missile.' },
  { id:'witch-bolt', name:'Witch Bolt', level:1, school:'Evocation', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 minute', desc:'A beam of crackling lightning connects you to a target.', detail:'Make a ranged spell attack. On a hit: 1d12 lightning damage, and on each subsequent turn you can use your action to deal another 1d12. The spell ends if the target is ever outside range or if you lose concentration. At higher levels: +1d12 per slot.' },
  { id:'chromatic-orb', name:'Chromatic Orb', level:1, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'90 ft', duration:'Instantaneous', desc:'Hurl a 4-inch diameter orb of energy at a creature you can see.', detail:'Choose acid, cold, fire, lightning, poison, or thunder. Make a ranged spell attack. On a hit: 3d8 of the chosen damage type. At higher levels: +1d8 per slot above 1st.' },
  { id:'color-spray', name:'Color Spray', level:1, school:'Illusion', classes:['sorcerer','wizard'], cast:'1 action', range:'Self (15-ft cone)', duration:'1 round', desc:'A dazzling array of flashing, colored light springs from your hand.', detail:'Roll 6d10; creatures in the cone with the lowest HP are blinded starting from the lowest. Each blinded creature is unaffected by the spell on subsequent turns. At higher levels: +2d10 per slot above 1st.' },
  { id:'disguise-self', name:'Disguise Self', level:1, school:'Illusion', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'Self', duration:'1 hour', desc:'Make yourself appear different.', detail:'You make yourself look different including your clothing, armor, and equipment. Changes can be up to 1 foot shorter or taller. Doesn\'t withstand physical inspection (Investigation check).' },
  { id:'find-familiar', name:'Find Familiar', level:1, school:'Conjuration', classes:['wizard'], cast:'1 hour (ritual)', range:'10 ft', duration:'Instantaneous', desc:'Gain the service of a familiar.', detail:'A familiar appears in an unoccupied space within range. Choose the form: bat, cat, crab, frog, hawk, lizard, octopus, owl, poisonous snake, fish, rat, raven, sea horse, spider, or weasel. You can communicate telepathically and see through its senses.' },
  { id:'illusory-script', name:'Illusory Script', level:1, school:'Illusion', classes:['bard','warlock','wizard'], cast:'1 minute (ritual)', range:'Touch', duration:'10 days', desc:'Write on paper or another surface with invisible ink.', detail:'You and any creature you designate can read the writing normally. Unauthorized creatures see only indecipherable scrawl, or can be made to see a different message entirely.' },
  // Warlock (level 1)
  { id:'hex', name:'Hex', level:1, school:'Enchantment', classes:['warlock'], cast:'1 bonus action', range:'90 ft', duration:'Concentration, up to 1 hour', desc:'Place a curse on a creature.', detail:'You deal an extra 1d6 necrotic damage to the target whenever you hit it with an attack. Choose one ability: the target has disadvantage on checks with that ability. If target drops to 0 HP, use a bonus action to move the hex. At higher levels: 8 hours (3rd), 24 hours (5th).' },
  { id:'arms-of-hadar', name:'Arms of Hadar', level:1, school:'Conjuration', classes:['warlock'], cast:'1 action', range:'Self (10-ft radius)', duration:'Instantaneous', desc:'Invoke the power of Hadar, the Dark Hunger.', detail:'Each creature in range must make a Strength save. On fail: 2d6 necrotic damage and can\'t take reactions until its next turn. On success: half damage. At higher levels: +1d6 per slot above 1st.' },
  { id:'hellish-rebuke', name:'Hellish Rebuke', level:1, school:'Evocation', classes:['warlock'], cast:'1 reaction', range:'60 ft', duration:'Instantaneous', desc:'Point your finger and the creature that damaged you is momentarily surrounded by hellish flames.', detail:'When you take damage from a creature within 60 feet, you can use your reaction. The creature must make a Dexterity save. On fail: 2d10 fire damage. On success: half. At higher levels: +1d10 per slot above 1st.' },
  // All spellcasters (level 1)
  { id:'detect-magic', name:'Detect Magic', level:1, school:'Divination', classes:['bard','cleric','druid','paladin','ranger','sorcerer','wizard','artificer'], cast:'1 action (ritual)', range:'Self', duration:'Concentration, up to 10 minutes', desc:'Sense the presence of magic within 30 feet.', detail:'For the duration, you sense the presence of magic within 30 feet. You can use your action to see a faint aura around any visible creature or object bearing magic, and learn its school. Blocked by 1 foot of stone, 1 inch of metal, or 3 feet of wood.' },
  { id:'absorb-elements', name:'Absorb Elements', level:1, school:'Abjuration', classes:['druid','ranger','sorcerer','wizard','artificer'], cast:'1 reaction', range:'Self', duration:'1 round', desc:'Capture incoming elemental energy and turn it into a retaliatory strike.', detail:'When you take acid, cold, fire, lightning, or thunder damage, use your reaction to gain resistance to that damage type until the start of your next turn. Also, the first time you hit with a melee attack on your next turn, you deal an extra 1d6 of that damage type.' },
  // ── 2ND LEVEL ─────────────────────────────────────────────────────────────
  // Artificer (level 2)
  { id:'aid', name:'Aid', level:2, school:'Abjuration', classes:['cleric','paladin','artificer'], cast:'1 action', range:'30 ft', duration:'8 hours', desc:'Bolster your allies with toughness and resolve.', detail:'Up to three creatures of your choice each gain 5 additional maximum hit points for the duration. At higher levels: +5 HP per slot above 2nd.' },
  { id:'blur', name:'Blur', level:2, school:'Illusion', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Your body becomes blurred, shifting and wavering.', detail:'Any creature attacking you has disadvantage unless it doesn\'t rely on sight or can see through illusions.' },
  { id:'continual-flame', name:'Continual Flame', level:2, school:'Evocation', classes:['cleric','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Until dispelled', desc:'A permanent flame equivalent to a torch springs from an object.', detail:'The flame can be covered or hidden, but not smothered or quenched. It produces no heat and doesn\'t use oxygen.' },
  { id:'darkvision', name:'Darkvision', level:2, school:'Transmutation', classes:['druid','ranger','sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'8 hours', desc:'Grant a creature the ability to see in the dark.', detail:'You touch a willing creature. For the duration, that creature has darkvision to a range of 60 feet.' },
  { id:'enhance-ability', name:'Enhance Ability', level:2, school:'Transmutation', classes:['bard','cleric','druid','sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'You touch a creature and grant it supernatural ability.', detail:'Choose one: Bear\'s Endurance (advantage on CON checks, 2d6 temp HP), Bull\'s Strength (advantage on STR checks, double carry), Cat\'s Grace (advantage on DEX checks, no falling damage up to 20 ft), Eagle\'s Splendor (advantage on CHA checks), Fox\'s Cunning (advantage on INT checks), Owl\'s Wisdom (advantage on WIS checks). At higher levels: one additional creature per slot above 2nd.' },
  { id:'heat-metal', name:'Heat Metal', level:2, school:'Transmutation', classes:['bard','druid','artificer'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Choose a manufactured metal object you can see.', detail:'The object glows red-hot. Any creature in physical contact with it takes 2d8 fire damage when you cast and again at the start of each of your turns. You can use a bonus action to cause the damage again. At higher levels: +1d8 per slot above 2nd.' },
  { id:'invisibility', name:'Invisibility', level:2, school:'Illusion', classes:['bard','sorcerer','warlock','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'A creature you touch becomes invisible until the spell ends.', detail:'Anything the target is wearing or carrying is invisible as long as it is on the target\'s person. The spell ends for a target that attacks or casts a spell. At higher levels: one additional creature per slot above 2nd.' },
  { id:'lesser-restoration', name:'Lesser Restoration', level:2, school:'Abjuration', classes:['bard','cleric','druid','paladin','ranger','artificer'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Touch a creature and end one disease or condition.', detail:'End one disease or one of the following: blinded, deafened, paralyzed, or poisoned.' },
  { id:'levitate', name:'Levitate', level:2, school:'Transmutation', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 10 minutes', desc:'Cause a creature or object to rise vertically up to 20 feet.', detail:'The target can move up to 20 feet up or down on each of your turns. An unwilling creature that succeeds on a Constitution save is unaffected. The spell ends if the target moves out of range.' },
  { id:'magic-weapon', name:'Magic Weapon', level:2, school:'Transmutation', classes:['paladin','wizard','artificer'], cast:'1 bonus action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'You touch a nonmagical weapon and it becomes magic.', detail:'The weapon gains a +1 bonus to attack and damage rolls. At higher levels: +2 (4th), +3 (6th).' },
  { id:'protection-from-poison', name:'Protection from Poison', level:2, school:'Abjuration', classes:['cleric','druid','paladin','ranger','artificer'], cast:'1 action', range:'Touch', duration:'1 hour', desc:'Neutralize poison and protect against future poisoning.', detail:'You touch a creature. If it is poisoned, you neutralize the poison. For the duration, the target has advantage on saves against being poisoned and resistance to poison damage.' },
  { id:'rope-trick', name:'Rope Trick', level:2, school:'Transmutation', classes:['wizard','artificer'], cast:'1 action', range:'Touch', duration:'1 hour', desc:'A magical extradimensional space opens at the top of a rope.', detail:'Hold one end of a 60-foot rope and it rises into the air. At the top, an invisible extradimensional space can hold up to eight creatures. The rope can be pulled up from inside.' },
  // Bard (level 2)
  { id:'misty-step', name:'Misty Step', level:2, school:'Conjuration', classes:['sorcerer','warlock','wizard','paladin'], cast:'1 bonus action', range:'Self', duration:'Instantaneous', desc:'Teleport up to 30 feet to an unoccupied space you can see.', detail:'Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space you can see. Only requires a bonus action, making it powerful for repositioning in combat.' },
  { id:'calm-emotions', name:'Calm Emotions', level:2, school:'Enchantment', classes:['bard','cleric'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Attempt to suppress strong emotions in a group.', detail:'Each humanoid in a 20-foot radius sphere must succeed on a Charisma save or be affected. You can suppress the charmed or frightened condition, or make each target indifferent about creatures it is hostile toward.' },
  { id:'enthrall', name:'Enthrall', level:2, school:'Enchantment', classes:['bard','warlock'], cast:'1 action', range:'60 ft', duration:'1 minute', desc:'Weave a distracting string of words that compel those nearby.', detail:'Each creature of your choice within range that can hear you must succeed on a Wisdom save or have disadvantage on Wisdom (Perception) checks made to perceive any creature other than you until the spell ends.' },
  { id:'suggestion', name:'Suggestion', level:2, school:'Enchantment', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 8 hours', desc:'Suggest a course of activity to a creature that can hear and understand you.', detail:'The target must succeed on a Wisdom save or pursue the course of action (which must be worded so as to sound reasonable). The spell ends if the creature completes the suggestion or takes damage from you or your companions.' },
  { id:'phantasmal-force', name:'Phantasmal Force', level:2, school:'Illusion', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Craft an illusion that takes root in the mind of a creature.', detail:'Target must succeed on an Intelligence save or believe the illusion. The target takes 1d6 psychic damage each round as it interacts with it. Other creatures can\'t see the illusion.' },
  { id:'see-invisibility', name:'See Invisibility', level:2, school:'Divination', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'Self', duration:'1 hour', desc:'See invisible creatures and objects as if they were visible.', detail:'You can also see into the Ethereal Plane out to 60 feet.' },
  { id:'mind-spike', name:'Mind Spike', level:2, school:'Divination', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 hour', desc:'A spike of psychic energy reaches into a creature\'s mind, damaging it and marking its location.', detail:'The target makes a Wisdom saving throw, taking 3d8 psychic damage on a failed save, or half as much on a success. On a failed save, you always know the target\'s location until the spell ends, but only while you\'re both on the same plane of existence. While you have this knowledge, the target can\'t become hidden from you, and if it\'s invisible, it gains no benefit from that condition against you. At Higher Levels: the damage increases by 1d8 for each slot level above 2nd.' },
  // Cleric (level 2)
  { id:'augury', name:'Augury', level:2, school:'Divination', classes:['cleric'], cast:'1 minute (ritual)', range:'Self', duration:'Instantaneous', desc:'Receive an omen about the results of a specific course of action.', detail:'The DM gives an omen: Weal (good results), Woe (bad results), Weal and Woe (both good and bad), or Nothing (neither significantly). The spell doesn\'t account for circumstances that arise in the interim.' },
  { id:'silence', name:'Silence', level:2, school:'Illusion', classes:['bard','cleric','ranger'], cast:'1 action (ritual)', range:'120 ft', duration:'Concentration, up to 10 minutes', desc:'Create a 20-foot radius sphere of magical silence.', detail:'No sound can be created within or pass through the sphere. Creatures inside are immune to thunder damage and deafened. Spells with verbal components cannot be cast inside.' },
  { id:'prayer-of-healing', name:'Prayer of Healing', level:2, school:'Evocation', classes:['cleric'], cast:'10 minutes', range:'30 ft', duration:'Instantaneous', desc:'A fervent prayer heals up to six creatures.', detail:'Up to six creatures of your choice each regain hit points equal to 2d8 + your spellcasting modifier. Has no effect on undead or constructs. At higher levels: +1d8 per slot above 2nd.' },
  { id:'blindness-deafness', name:'Blindness/Deafness', level:2, school:'Necromancy', classes:['bard','cleric','sorcerer','wizard'], cast:'1 action', range:'30 ft', duration:'1 minute', desc:'Blind or deafen a foe.', detail:'One creature must make a Constitution save or be blinded or deafened (your choice). The target can make a new save at end of each turn to end the effect. At higher levels: one additional target per slot above 2nd.' },
  // Druid (level 2)
  { id:'barkskin', name:'Barkskin', level:2, school:'Transmutation', classes:['druid','ranger'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:"The target's skin is rough and bark-like.", detail:"The target's AC can't be less than 16, regardless of what kind of armor it is wearing." },
  { id:'flaming-sphere', name:'Flaming Sphere', level:2, school:'Conjuration', classes:['druid','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'A 5-foot-diameter sphere of fire appears in an unoccupied space.', detail:'Any creature that ends its turn within 5 feet of the sphere must make a Dexterity save or take 2d6 fire damage (half on success). As a bonus action, move the sphere up to 30 feet. At higher levels: +1d6 per slot above 2nd.' },
  { id:'moonbeam', name:'Moonbeam', level:2, school:'Evocation', classes:['druid'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'A silvery beam of pale light shines down in a 5-foot radius cylinder.', detail:'Creatures that enter or start their turn in the beam must make a Constitution save or take 2d10 radiant damage (half on success). Shapechangers have disadvantage. As a bonus action, move the beam 60 feet. At higher levels: +1d10 per slot above 2nd.' },
  { id:'pass-without-trace', name:'Pass Without Trace', level:2, school:'Abjuration', classes:['druid','ranger'], cast:'1 action', range:'Self', duration:'Concentration, up to 1 hour', desc:'A veil of shadows and silence radiates from you.', detail:'You and up to 10 willing creatures within 30 feet each gain a +10 bonus to Stealth checks and can\'t be tracked except by magical means. Each creature must remain within 30 feet of you to gain the benefit.' },
  { id:'spike-growth', name:'Spike Growth', level:2, school:'Transmutation', classes:['druid','ranger'], cast:'1 action', range:'150 ft', duration:'Concentration, up to 10 minutes', desc:'Spikes and thorns sprout from the ground in a 20-foot radius sphere.', detail:'The area becomes difficult terrain. Any creature moving through the area takes 2d4 piercing damage for every 5 feet it travels. The transformation is camouflaged — a DC 15 Perception check to notice before entering.' },
  // Paladin (level 2)
  { id:'find-steed', name:'Find Steed', level:2, school:'Conjuration', classes:['paladin'], cast:'10 minutes', range:'30 ft', duration:'Instantaneous', desc:'Summon a spirit that assumes the form of an unusually intelligent, strong, and loyal steed.', detail:'Choose a warhorse, pony, camel, elk, or mastiff. The steed shares your alignment, has an Intelligence of at least 6, and gains the ability to communicate with you telepathically. You can\'t have more than one steed at a time.' },
  { id:'zone-of-truth', name:'Zone of Truth', level:2, school:'Enchantment', classes:['cleric','paladin'], cast:'1 action', range:'60 ft', duration:'10 minutes', desc:'Create a magical zone that guards against deception.', detail:'Each creature that enters the 15-foot radius sphere must succeed on a Charisma save or be unable to speak deliberate lies while in the zone. You know whether each creature has succeeded or failed.' },
  // Ranger (level 2)
  { id:'cordon-of-arrows', name:'Cordon of Arrows', level:2, school:'Transmutation', classes:['ranger'], cast:'1 action', range:'5 ft', duration:'8 hours', desc:'Plant four pieces of nonmagical ammunition in the ground.', detail:'Each piece guards a 30-foot radius. When a creature other than you enters that area, one piece fires (your attack bonus, 1d6 piercing damage, Constitution save or speed halved until end of its next turn). At higher levels: +2 pieces per slot above 2nd.' },
  { id:'misty-step-ranger', name:'Misty Step', level:2, school:'Conjuration', classes:['ranger'], cast:'1 bonus action', range:'Self', duration:'Instantaneous', desc:'Teleport up to 30 feet to an unoccupied space you can see.', detail:'Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space you can see.' },
  // Sorcerer (level 2)
  { id:'mirror-image', name:'Mirror Image', level:2, school:'Illusion', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'Self', duration:'1 minute', desc:'Three illusory duplicates appear around you.', detail:'Three duplicates of yourself appear. Each time a creature targets you with an attack, roll a d20 to determine if it hits you or a duplicate. A duplicate has AC 10 + your Dexterity modifier. Does not require concentration.' },
  { id:'scorching-ray', name:'Scorching Ray', level:2, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'Instantaneous', desc:'Create three rays of fire and hurl them at targets.', detail:'Make a ranged spell attack for each of three rays. On a hit, each ray deals 2d6 fire damage. Rays can target one creature or several. At higher levels: one additional ray per slot above 2nd.' },
  // Warlock (level 2)
  { id:'hold-person', name:'Hold Person', level:2, school:'Enchantment', classes:['bard','cleric','druid','sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Choose a humanoid you can see to paralyze.', detail:'Target must make a Wisdom save each turn or be paralyzed. Paralyzed creatures are incapacitated, auto-fail Str/Dex saves, and melee hits against them are critical hits. At higher levels: one additional target per slot above 2nd.' },
  { id:'shatter', name:'Shatter', level:2, school:'Evocation', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'A sudden loud ringing noise, painfully intense.', detail:'Each creature in a 10-foot radius sphere must make a Constitution save. On fail: 3d8 thunder damage. On success: half damage. Creatures made of inorganic material have disadvantage. Nonmagical objects in area take damage automatically. At higher levels: +1d8 per slot above 2nd.' },
  { id:'cloud-of-daggers', name:'Cloud of Daggers', level:2, school:'Conjuration', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Fill the air with spinning daggers in a 5-foot cube.', detail:'Any creature that enters the cube or starts its turn there takes 4d4 slashing damage. At higher levels: +2d4 per slot above 2nd.' },
  { id:'misty-step-warlock', name:'Misty Step', level:2, school:'Conjuration', classes:['warlock'], cast:'1 bonus action', range:'Self', duration:'Instantaneous', desc:'Teleport up to 30 feet to an unoccupied space you can see.', detail:'Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space you can see.' },
  // Wizard (level 2)
  { id:'web', name:'Web', level:2, school:'Conjuration', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 hour', desc:'Conjure a mass of thick, sticky webbing.', detail:'Fill a 20-foot cube with webs. Difficult terrain; creatures must make a Dexterity save or become restrained. Creatures can break free with a Strength check vs. your spell save DC. Flammable — burns away in 1 round if lit.' },
  { id:'arcane-lock', name:'Arcane Lock', level:2, school:'Abjuration', classes:['wizard','artificer'], cast:'1 action', range:'Touch', duration:'Until dispelled', desc:'Touch a closed door, window, gate, chest, or other entryway and it becomes locked.', detail:'A key or password you set bypasses it. The DC to break or pick the lock is increased by 10. Knock suppresses the lock for 10 minutes. Creatures with a master password can open the portal normally.' },
  { id:'gentle-repose', name:'Gentle Repose', level:2, school:'Necromancy', classes:['cleric','wizard'], cast:'1 action (ritual)', range:'Touch', duration:'10 days', desc:'Touch a corpse or other remains to protect it from decay.', detail:'The spell also prevents undead from being created from the corpse. The time limit on raising the creature is extended by the duration.' },
  { id:'knock', name:'Knock', level:2, school:'Transmutation', classes:['sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'Choose an object you can see that is locked, stuck, or barred.', detail:'A lock, stuck, or barred door, chest, or similar object opens. Arcane Lock is suppressed for 10 minutes. Each application opens only one lock, but you can cast multiple times for multiple locks. Loud knock audible 300 feet away.' },
  { id:'magic-mouth', name:'Magic Mouth', level:2, school:'Illusion', classes:['bard','wizard'], cast:'1 minute (ritual)', range:'30 ft', duration:'Until dispelled', desc:'Implant a message within an object.', detail:'You implant a spoken message of up to 25 words. It is spoken aloud when a trigger condition you set occurs. The mouth can only deliver the message in the circumstances you designate.' },
  { id:'nystul-magic-aura', name:"Nystul's Magic Aura", level:2, school:'Illusion', classes:['wizard'], cast:'1 action', range:'Touch', duration:'24 hours', desc:'Place an illusion on a creature or object, making it appear differently to spells that detect magic.', detail:'Choose one or both: mask its magical aura or make a nonmagical object appear magical. You can also disguise what school of magic an aura belongs to.' },
  { id:'spiritual-weapon', name:'Spiritual Weapon', level:2, school:'Evocation', classes:['cleric'], cast:'1 bonus action', range:'60 ft', duration:'1 minute', desc:'A floating, spectral weapon appears and fights for you.', detail:'Create a weapon of force. As a bonus action, move it up to 20 feet and make a melee spell attack against a creature within 5 feet. On hit: 1d8 + spellcasting modifier force damage. Does not require concentration. At higher levels: +1d8 per 2 slot levels above 2nd.' },
  // ── 3RD LEVEL ─────────────────────────────────────────────────────────────
  // Artificer (level 3)
  { id:'blink', name:'Blink', level:3, school:'Transmutation', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'Self', duration:'1 minute', desc:'Roll a d20 at the end of each of your turns to vanish to the Ethereal Plane.', detail:'On an 11+, you disappear and reappear at the start of your next turn in an unoccupied space within 10 feet of where you vanished. While ethereal, you are invisible, can see into the material plane 60 feet, and are unaffected by it.' },
  { id:'dispel-magic', name:'Dispel Magic', level:3, school:'Abjuration', classes:['bard','cleric','druid','paladin','sorcerer','warlock','wizard','artificer'], cast:'1 action', range:'120 ft', duration:'Instantaneous', desc:'End spells on a creature, object, or magical effect.', detail:'Spells of 3rd level or lower end automatically. For higher-level spells, make a spellcasting ability check (DC 10 + spell level). At higher levels: automatically dispel spells of that level or lower.' },
  { id:'elemental-weapon', name:'Elemental Weapon', level:3, school:'Transmutation', classes:['paladin','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'A nonmagical weapon becomes a magic weapon.', detail:'Choose one type: acid, cold, fire, lightning, or thunder. The weapon gains a +1 to attack/damage and deals an extra 1d4 of the chosen damage. At higher levels: +2/2d4 (5th), +3/3d4 (7th).' },
  { id:'fly', name:'Fly', level:3, school:'Transmutation', classes:['sorcerer','warlock','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 10 minutes', desc:'You touch a willing creature. The target gains a flying speed of 60 feet.', detail:'When the spell ends, the target falls if it is still aloft, unless it can stop the fall. At higher levels: two additional creatures per slot above 3rd.' },
  { id:'haste', name:'Haste', level:3, school:'Transmutation', classes:['sorcerer','wizard','artificer'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 minute', desc:'Choose a willing creature. Its speed doubles and it gains +2 to AC.', detail:'Target also has advantage on Dexterity saves and gains an additional action each turn (only for Attack, Dash, Disengage, Hide, or Use an Object). When the spell ends, the target is incapacitated until the end of its next turn.' },
  { id:'protection-from-energy', name:'Protection from Energy', level:3, school:'Abjuration', classes:['cleric','druid','ranger','sorcerer','wizard','artificer'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'Grant a willing creature resistance to one type of damage.', detail:'For the duration, the target has resistance to one damage type of your choice: acid, cold, fire, lightning, or thunder.' },
  { id:'revivify', name:'Revivify', level:3, school:'Necromancy', classes:['cleric','paladin','artificer'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Touch a creature that has died within the last minute.', detail:'That creature returns to life with 1 hit point. This spell can\'t return to life a creature that has died of old age, nor can it restore a missing body part.' },
  { id:'tiny-servant', name:'Tiny Servant', level:3, school:'Transmutation', classes:['wizard','artificer'], cast:'1 minute', range:'Touch', duration:'8 hours', desc:'Touch one Tiny, nonmagical object and animate it.', detail:'The servant has AC 10, HP 10, STR 4, DEX 16. It can take actions and move 30 ft per turn. It can attack (1d4+3 bludgeoning) and can use the Object to interact as a bonus action. Can carry up to 2 lbs.' },
  // Bard (level 3)
  { id:'fireball', name:'Fireball', level:3, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'150 ft', duration:'Instantaneous', desc:'A bright streak explodes into a 20-foot radius ball of fire.', detail:'Each creature in a 20-foot radius sphere must make a Dexterity save. On fail: 8d6 fire damage. On success: half damage. Spreads around corners and ignites flammable objects. At higher levels: +1d6 per slot above 3rd.' },
  { id:'lightning-bolt', name:'Lightning Bolt', level:3, school:'Evocation', classes:['sorcerer','wizard'], cast:'1 action', range:'Self (100-ft line)', duration:'Instantaneous', desc:'A stroke of lightning forming a line of 100 feet.', detail:'Each creature in a 100-foot long, 5-foot wide line must make a Dexterity save. On fail: 8d6 lightning damage. On success: half damage. Lightning ignites flammable objects. At higher levels: +1d6 per slot above 3rd.' },
  { id:'fear', name:'Fear', level:3, school:'Illusion', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'Self (30-ft cone)', duration:'Concentration, up to 1 minute', desc:'Project a phantasmal image of a creature\'s worst fears.', detail:'Each creature in a 30-foot cone must succeed on a Wisdom save or drop any held items and become frightened for the duration. A frightened creature must take the Dash action each turn away from you. It can repeat the save at the end of each turn.' },
  { id:'speak-with-dead', name:'Speak with Dead', level:3, school:'Necromancy', classes:['bard','cleric'], cast:'1 action', range:'10 ft', duration:'10 minutes', desc:'Grant the semblance of life to a corpse.', detail:'A corpse with a mouth can answer up to 5 questions. The corpse knows only what it knew in life and speaks in its native language. It has no obligation to answer fully and cannot lie. Doesn\'t work on undead.' },
  { id:'nondetection', name:'Nondetection', level:3, school:'Abjuration', classes:['bard','ranger','wizard'], cast:'1 action', range:'Touch', duration:'8 hours', desc:'Hide a target from divination magic.', detail:'The target can\'t be targeted by any divination magic or perceived through magical scrying sensors.' },
  { id:'tongues', name:'Tongues', level:3, school:'Divination', classes:['bard','cleric','sorcerer','warlock','wizard'], cast:'1 action', range:'Touch', duration:'1 hour', desc:'Grant the ability to understand any spoken language.', detail:'The target magically understands any language it hears. Also, when it speaks, any creature that knows at least one language can understand it.' },
  { id:'hypnotic-pattern', name:'Hypnotic Pattern', level:3, school:'Illusion', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Create a twisting pattern of colors that weaves through the air.', detail:'Each creature in a 30-foot cube that can see the pattern must make a Wisdom save. On fail: incapacitated and speed 0. Ends if the creature takes damage or someone uses an action to shake it free.' },
  { id:'major-image', name:'Major Image', level:3, school:'Illusion', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 10 minutes', desc:'Create an illusion of an object, creature, or phenomenon.', detail:'Create an image up to 20-foot cube with sound, smell, and temperature. Physical interaction reveals it (Investigation check). You can move it and animate it as a bonus action. At higher levels: cast at 6th or higher to become permanent without concentration.' },
  { id:'mass-healing-word', name:'Mass Healing Word', level:3, school:'Evocation', classes:['bard','cleric'], cast:'1 bonus action', range:'60 ft', duration:'Instantaneous', desc:'Speak words of restoration to up to six creatures.', detail:'Up to six creatures of your choice that you can see regain HP equal to 1d4 + your spellcasting modifier. At higher levels: +1d4 per slot above 3rd.' },
  // Cleric (level 3)
  { id:'spirit-guardians', name:'Spirit Guardians', level:3, school:'Conjuration', classes:['cleric'], cast:'1 action', range:'Self (15-ft radius)', duration:'Concentration, up to 10 minutes', desc:'Call forth spirits to protect you.', detail:'Creatures of your choice in a 15-foot radius have their speed halved and must make a Wisdom save when they enter the area or start their turn there. On fail: 3d8 radiant/necrotic damage. On success: half. At higher levels: +1d8 per slot above 3rd.' },
  { id:'remove-curse', name:'Remove Curse', level:3, school:'Abjuration', classes:['cleric','paladin','warlock','wizard'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'At your touch, all curses affecting one creature or object end.', detail:'If the object is a cursed magic item, its curse remains, but the spell breaks its owner\'s attunement so the item can be removed or discarded.' },
  { id:'beacon-of-hope', name:'Beacon of Hope', level:3, school:'Abjuration', classes:['cleric'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 minute', desc:'Bestow hope and vitality.', detail:'Up to three creatures of your choice have advantage on Wisdom saves and death saving throws. Additionally, they regain the maximum number of hit points possible from any healing.' },
  // Druid (level 3)
  { id:'call-lightning', name:'Call Lightning', level:3, school:'Conjuration', classes:['druid'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 10 minutes', desc:'A storm cloud appears in a 10-foot radius.', detail:'As an action each turn, you can call down a bolt of lightning to a point you can see under the cloud. Each creature within 5 feet must make a Dexterity save or take 3d10 lightning damage (half on success). More damage in a storm. At higher levels: +1d10 per slot above 3rd.' },
  { id:'conjure-animals', name:'Conjure Animals', level:3, school:'Conjuration', classes:['druid','ranger'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 hour', desc:'Conjure fey spirits that take the form of beasts.', detail:'Choose one of: one beast of CR 2 or lower; two beasts of CR 1 or lower; four beasts of CR 1/2 or lower; eight beasts of CR 1/4 or lower. The beasts obey your verbal commands. At higher levels: twice the number of beasts per 2 slots above 3rd.' },
  { id:'plant-growth', name:'Plant Growth', level:3, school:'Transmutation', classes:['bard','druid','ranger'], cast:'1 action or 8 hours', range:'150 ft', duration:'Instantaneous', desc:'Channel vitality into plants in the area.', detail:'As an action: weeds and vines sprout in a 100-foot radius, making it difficult terrain (each 10 feet costs 4 feet of speed). Over 8 hours: enrich the land within 1/2 mile for 1 year, yielding twice the normal food.' },
  { id:'sleet-storm', name:'Sleet Storm', level:3, school:'Conjuration', classes:['druid','sorcerer','wizard'], cast:'1 action', range:'150 ft', duration:'Concentration, up to 1 minute', desc:'Rain, sleet, and hail fill a 20-foot-tall, 40-foot-radius cylinder.', detail:'The area is heavily obscured. It is difficult terrain. When a creature moves into or within the area, it must make a Dexterity save or fall prone. Concentration checks in the area have a DC of 10.' },
  { id:'wind-wall', name:'Wind Wall', level:3, school:'Evocation', classes:['druid','ranger'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'A wall of strong wind rises from the ground.', detail:'The wall is 50 feet long, 15 feet high, 1 foot thick. Small or smaller flying creatures can\'t pass through. Creatures can pass through but each must make a Strength save or take 3d8 bludgeoning damage and be flung up to 20 feet. Ranged attacks through the wall are impossible.' },
  // Paladin (level 3)
  { id:'aura-of-vitality', name:'Aura of Vitality', level:3, school:'Evocation', classes:['paladin'], cast:'1 action', range:'Self (30-ft radius)', duration:'Concentration, up to 1 minute', desc:'Healing energy radiates from you.', detail:'As a bonus action, grant a creature within range (including yourself) 2d6 hit points.' },
  { id:'blinding-smite', name:'Blinding Smite', level:3, school:'Evocation', classes:['paladin'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Your next hit blinds your foe with divine radiance.', detail:'Next melee hit deals an extra 3d8 radiant damage and the target must make a Constitution save or be blinded for the duration. A blinded creature repeats the save at end of each of its turns.' },
  { id:'crusaders-mantle', name:"Crusader's Mantle", level:3, school:'Evocation', classes:['paladin'], cast:'1 action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Holy power radiates from you in a 30-foot radius.', detail:'Until the spell ends, the aura moves with you. Each nonhostile creature within range (including yourself) deals an extra 1d4 radiant damage with weapon attacks.' },
  // Ranger (level 3)
  { id:'conjure-barrage', name:'Conjure Barrage', level:3, school:'Conjuration', classes:['ranger'], cast:'1 action', range:'Self (60-ft cone)', duration:'Instantaneous', desc:'Throw a nonmagical weapon or fire a nonmagical piece of ammunition.', detail:'Each creature in a 60-foot cone must succeed on a Dexterity save or take 3d8 damage of the weapon\'s type (half on success).' },
  { id:'lightning-arrow', name:'Lightning Arrow', level:3, school:'Transmutation', classes:['ranger'], cast:'1 bonus action', range:'Self', duration:'Concentration, up to 1 minute', desc:'The next time you make a ranged weapon attack during the spell, the arrow transforms into lightning.', detail:'Instead of normal damage, the target takes 4d8 lightning damage on a hit or 2d8 on a miss. All creatures within 10 feet of the target take 2d8 lightning damage (Dexterity save for half). At higher levels: +1d8 (hit) and +1d8 (miss) per slot above 3rd.' },
  { id:'water-breathing', name:'Water Breathing', level:3, school:'Transmutation', classes:['druid','ranger','sorcerer','wizard','artificer'], cast:'1 action (ritual)', range:'30 ft', duration:'24 hours', desc:'Grant up to 10 willing creatures the ability to breathe underwater.', detail:'Affected creatures can breathe underwater for the duration. The spell also allows normal breathing in air.' },
  // Sorcerer (level 3)
  { id:'counterspell', name:'Counterspell', level:3, school:'Abjuration', classes:['sorcerer','warlock','wizard'], cast:'1 reaction', range:'60 ft', duration:'Instantaneous', desc:'Interrupt a creature in the process of casting a spell.', detail:'If the creature is casting a spell of 3rd level or lower, it fails with no effect. For higher-level spells, make a spellcasting ability check (DC 10 + spell level). At higher levels: automatically counter spells of that level or lower.' },
  { id:'slow', name:'Slow', level:3, school:'Transmutation', classes:['sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Alter time for up to six creatures of your choice in a 40-foot cube.', detail:'Each target must make a Wisdom save or be affected: speed halved, -2 to AC and DEX saves, can\'t use reactions. On its turn it can cast a spell or take an action (not both). At end of each turn, it can repeat the save.' },
  { id:'stinking-cloud', name:'Stinking Cloud', level:3, school:'Conjuration', classes:['bard','sorcerer','wizard'], cast:'1 action', range:'90 ft', duration:'Concentration, up to 1 minute', desc:'Create a 20-foot-radius sphere of yellow, nauseating gas.', detail:'The area is heavily obscured. Creatures that enter or start their turn there must make a Constitution save or be incapacitated (wasting their action on the vomiting). The cloud disperses in a strong wind.' },
  { id:'gaseous-form', name:'Gaseous Form', level:3, school:'Transmutation', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'Touch', duration:'Concentration, up to 1 hour', desc:'Transform a willing creature into a misty cloud.', detail:'The target becomes a cloud of mist with resistance to nonmagical damage, immunity to prone, and a 10-foot fly speed (hover). It can\'t attack, cast spells, or speak. It can fit through a tiny crack.' },
  // Warlock (level 3)
  { id:'hunger-of-hadar', name:'Hunger of Hadar', level:3, school:'Conjuration', classes:['warlock'], cast:'1 action', range:'150 ft', duration:'Concentration, up to 1 minute', desc:'Open a gateway to the Far Realm, a region infested with unknown horrors.', detail:'Create a 20-foot radius sphere of darkness. The area is heavily obscured and difficult terrain. Creatures that start their turn in the area take 2d6 cold damage. Creatures that end their turn there must make a Dexterity save or take 2d6 acid damage.' },
  { id:'summon-shadowspawn', name:'Vampiric Touch', level:3, school:'Necromancy', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'Self', duration:'Concentration, up to 1 minute', desc:'Your touch can siphon life energy.', detail:'Make a melee spell attack. On a hit: 3d6 necrotic damage and you regain HP equal to half the damage dealt. You can use the attack on each of your turns until the spell ends. At higher levels: +1d6 per slot above 3rd.' },
  { id:'enemies-abound', name:'Enemies Abound', level:3, school:'Enchantment', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Reach into the mind of one creature and force it to fear all others.', detail:'The target must make an Intelligence save or lose the ability to distinguish friend from foe until the spell ends, treating all creatures it can see as enemies. Affected creatures randomly target any creature on each turn.' },
  // Wizard (level 3)
  { id:'animate-dead', name:'Animate Dead', level:3, school:'Necromancy', classes:['cleric','wizard'], cast:'1 minute', range:'10 ft', duration:'Instantaneous', desc:'Raise an undead servant from a corpse or pile of bones.', detail:'Create a skeleton or zombie that obeys your verbal commands. Each day at dawn you must use a bonus action to reassert control or it becomes hostile. At higher levels: two additional undead per slot above 3rd.' },
  { id:'intellect-fortress', name:'Intellect Fortress', level:3, school:'Abjuration', classes:['sorcerer','warlock','wizard','artificer'], cast:'1 action', range:'30 ft', duration:'Concentration, up to 1 hour', desc:'Protect a creature\'s mind with an arcane barrier.', detail:'The target has resistance to psychic damage and advantage on Intelligence, Wisdom, and Charisma saving throws. At higher levels: one additional creature per slot above 3rd.' },
  { id:'magic-circle', name:'Magic Circle', level:3, school:'Abjuration', classes:['cleric','paladin','warlock','wizard'], cast:'1 minute', range:'10 ft', duration:'1 hour', desc:'Create a 10-foot-radius, 20-foot-tall cylinder of magical energy.', detail:'Choose celestials, elementals, fey, fiends, or undead. Affected creatures can\'t enter the cylinder, can\'t charm or possess creatures in it. At higher levels: +1 hour per slot above 3rd.' },
  { id:'sending', name:'Sending', level:3, school:'Evocation', classes:['bard','cleric','wizard'], cast:'1 action', range:'Unlimited', duration:'1 round', desc:'Send a short message of 25 words or fewer to a creature you know.', detail:'The creature hears the message and recognizes you as the sender if it knows you. It can reply in a message of the same length. Sending to a creature across planes has a 5% chance of failure.' },
  { id:'thunder-step', name:'Thunder Step', level:3, school:'Conjuration', classes:['sorcerer','warlock','wizard'], cast:'1 action', range:'90 ft', duration:'Instantaneous', desc:'Teleport to an unoccupied space you can see, leaving a thunderclap behind.', detail:'Each creature within 10 feet of your origin must make a Constitution save or take 3d10 thunder damage (half on success). At higher levels: +1d10 per slot above 3rd.' },
  // 4th+
  { id:'banishment', name:'Banishment', level:4, school:'Abjuration', classes:['cleric','paladin','sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 minute', desc:'Attempt to send one creature to another plane of existence.', detail:'Target makes a Charisma save. On fail: banished to a harmless demiplane. If you concentrate for 1 minute, the creature is permanently banished (extraplanar) or reappears in its nearest open space. At higher levels: one additional creature per slot above 4th.' },
  { id:'polymorph', name:'Polymorph', level:4, school:'Transmutation', classes:['bard','druid','sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Concentration, up to 1 hour', desc:'Transform a creature you can see into a new form.', detail:'An unwilling creature makes a Wisdom save. On fail (or willing): transformed into a beast with CR no higher than the target level. Uses the beast stats. Dropping to 0 HP reverts to true form.' },
  { id:'wall-of-fire', name:'Wall of Fire', level:4, school:'Evocation', classes:['druid','sorcerer','wizard'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Create a wall of fire on a solid surface.', detail:'Create a wall of fire up to 60 feet long, 20 feet high, and 1 foot thick, or a ringed wall up to 20 feet in diameter. One side deals 5d8 fire damage to each creature that enters it or ends its turn within 10 feet. At higher levels: +1d8 per slot above 4th.' },
  { id:'hold-monster', name:'Hold Monster', level:5, school:'Enchantment', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'90 ft', duration:'Concentration, up to 1 minute', desc:'Paralyze any creature (not just humanoids).', detail:'Target makes a Wisdom save each turn or is paralyzed. Unlike Hold Person, this works on any creature type. Melee hits against the target are critical hits. At higher levels: one additional target per slot above 5th.' },
  { id:'animate-objects', name:'Animate Objects', level:5, school:'Transmutation', classes:['bard','sorcerer','wizard','artificer'], cast:'1 action', range:'120 ft', duration:'Concentration, up to 1 minute', desc:'Objects come to life at your command.', detail:'Animate up to 10 nonmagical objects you can see within range. Each animated object uses statistics based on its size and attacks on your turn. At higher levels: two additional objects per slot above 5th.' },
  { id:'mass-cure-wounds', name:'Mass Cure Wounds', level:5, school:'Evocation', classes:['bard','cleric','druid'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'A wave of healing energy washes out from a point you choose.', detail:'Up to six creatures of your choice within a 30-foot-radius sphere regain 3d8 + your spellcasting modifier hit points. Has no effect on undead or constructs. At higher levels: +1d8 per slot above 5th.' },
  { id:'disintegrate', name:'Disintegrate', level:6, school:'Transmutation', classes:['sorcerer','wizard'], cast:'1 action', range:'60 ft', duration:'Instantaneous', desc:'A thin green ray springs from your pointing finger.', detail:'Target makes a Dexterity save. On fail: 10d6+40 force damage. If this reduces a creature to 0 HP, it is disintegrated (only magical items survive). On success: 5d6+20 damage. At higher levels: +3d6+10 per slot above 6th.' },
  { id:'globe-invulnerability', name:'Globe of Invulnerability', level:6, school:'Abjuration', classes:['sorcerer','wizard'], cast:'1 action', range:'Self (10-ft radius)', duration:'Concentration, up to 1 minute', desc:'An immobile faintly shimmering barrier springs into existence.', detail:'Spells of 5th level or lower cast from outside the barrier cannot affect creatures or objects within it. Such spells can still target creatures outside the barrier normally. At higher levels: blocks spells of one level higher per slot above 6th.' },
  { id:'plane-shift', name:'Plane Shift', level:7, school:'Conjuration', classes:['cleric','druid','sorcerer','warlock','wizard'], cast:'1 action', range:'Touch', duration:'Instantaneous', desc:'Transport yourself and up to 8 allies to another plane.', detail:'You and up to 8 willing creatures who link hands in a circle are transported to a different plane. Alternatively, make a melee spell attack against an unwilling creature: on hit, it makes a Charisma save or is transported to a random location on a plane you specify.' },
  { id:'power-word-stun', name:'Power Word Stun', level:8, school:'Enchantment', classes:['bard','sorcerer','warlock','wizard'], cast:'1 action', range:'60 ft', duration:'Until target succeeds', desc:'Overwhelm a creature mind, leaving it dumbfounded.', detail:'If the target has 150 HP or fewer, it is stunned. At the end of each of its turns, the stunned target makes a Constitution save. On success, the stunning effect ends. No effect on creatures above 150 HP.' },
  { id:'wish', name:'Wish', level:9, school:'Conjuration', classes:['sorcerer','wizard'], cast:'1 action', range:'Self', duration:'Instantaneous', desc:'The most powerful spell a mortal can cast.', detail:'Duplicate any spell of 8th level or lower without requiring components. Or describe any effect and the DM determines how it occurs. Using it for anything other than duplicating a spell causes stress: necrotic damage and 33% chance of being unable to cast Wish again.' },
  { id:'foresight', name:'Foresight', level:9, school:'Divination', classes:['bard','druid','warlock','wizard'], cast:'1 minute', range:'Touch', duration:'8 hours', desc:'Touch a willing creature and bestow a limited ability to see the future.', detail:'For the duration, the target cannot be surprised and has advantage on attack rolls, ability checks, and saving throws. Other creatures have disadvantage on attack rolls against the target. Does not require concentration.' },
  // Spells of levels 4 to 9 added so every caster has choices for every slot level they get (2014 PHB)
  {"id": "dimension-door", "name": "Dimension Door", "level": 4, "school": "Conjuration", "classes": ["bard", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "500 ft", "duration": "Instantaneous", "desc": "Teleport yourself (and one willing creature) up to 500 ft.", "detail": "You appear in a spot you can see or describe within range, and can bring one willing creature of your size or smaller that you touch. If the spot is occupied, you each take 4d6 force damage and the spell fails."},
  {"id": "greater-invisibility", "name": "Greater Invisibility", "level": 4, "school": "Illusion", "classes": ["bard", "sorcerer", "wizard"], "cast": "1 action", "range": "Touch", "duration": "Concentration, up to 1 minute", "desc": "A creature stays invisible even while attacking or casting.", "detail": "The target is invisible until the spell ends, and attacking or casting doesn't end it."},
  {"id": "guardian-of-faith", "name": "Guardian of Faith", "level": 4, "school": "Conjuration", "classes": ["cleric"], "cast": "1 action", "range": "30 ft", "duration": "8 hours", "desc": "A spectral guardian damages enemies that come near.", "detail": "A Large guardian appears. Any enemy that moves within 10 ft of it for the first time on a turn makes a Dexterity save, taking 20 radiant damage (half on a success). It vanishes after dealing 60 damage."},
  {"id": "death-ward", "name": "Death Ward", "level": 4, "school": "Abjuration", "classes": ["cleric", "paladin"], "cast": "1 action", "range": "Touch", "duration": "8 hours", "desc": "The first time the target would drop to 0 HP, it drops to 1 instead.", "detail": "The ward also negates one effect that would kill the target outright without dealing damage. The spell then ends."},
  {"id": "freedom-of-movement", "name": "Freedom of Movement", "level": 4, "school": "Abjuration", "classes": ["bard", "cleric", "druid", "ranger", "artificer"], "cast": "1 action", "range": "Touch", "duration": "1 hour", "desc": "Difficult terrain, slowing spells and restraints don't hinder the target.", "detail": "The target can spend 5 ft of movement to escape nonmagical restraints such as manacles or a grapple, and moving underwater imposes no penalties on its movement or attacks."},
  {"id": "stoneskin", "name": "Stoneskin", "level": 4, "school": "Abjuration", "classes": ["druid", "ranger", "sorcerer", "wizard", "artificer"], "cast": "1 action", "range": "Touch", "duration": "Concentration, up to 1 hour", "desc": "Resistance to nonmagical bludgeoning, piercing and slashing damage.", "detail": "Material component: diamond dust worth 100 gp, consumed."},
  {"id": "locate-creature", "name": "Locate Creature", "level": 4, "school": "Divination", "classes": ["bard", "cleric", "druid", "paladin", "ranger", "wizard"], "cast": "1 action", "range": "Self", "duration": "Concentration, up to 1 hour", "desc": "Sense the direction of a creature you know, within 1,000 ft.", "detail": "You can name a specific creature you have seen, or the nearest of a kind. Running water at least 10 ft wide blocks the spell."},
  {"id": "conjure-woodland-beings", "name": "Conjure Woodland Beings", "level": 4, "school": "Conjuration", "classes": ["druid", "ranger"], "cast": "1 action", "range": "60 ft", "duration": "Concentration, up to 1 hour", "desc": "Summon fey creatures that fight for you.", "detail": "Choose one fey of CR 2 or lower, two of CR 1, four of CR 1/2 or eight of CR 1/4 or lower. They are friendly and obey your commands. Higher slots summon more."},
  {"id": "grasping-vine", "name": "Grasping Vine", "level": 4, "school": "Conjuration", "classes": ["druid", "ranger"], "cast": "Bonus action", "range": "30 ft", "duration": "Concentration, up to 1 minute", "desc": "A vine sprouts and pulls creatures toward it.", "detail": "As a bonus action on each turn, the vine lashes at a creature within 30 ft: it makes a Dexterity save or is pulled 20 ft toward the vine."},
  {"id": "ice-storm", "name": "Ice Storm", "level": 4, "school": "Evocation", "classes": ["druid", "sorcerer", "wizard"], "cast": "1 action", "range": "300 ft", "duration": "Instantaneous", "desc": "Hail pounds a 20-ft-radius, 40-ft-high cylinder.", "detail": "Creatures make a Dexterity save, taking 2d8 bludgeoning plus 4d6 cold damage (half on a success). The area becomes difficult terrain until the end of your next turn."},
  {"id": "aura-of-purity", "name": "Aura of Purity", "level": 4, "school": "Abjuration", "classes": ["paladin"], "cast": "1 action", "range": "Self (30-ft radius)", "duration": "Concentration, up to 10 minutes", "desc": "Allies near you resist poison and resist many conditions.", "detail": "Nonhostile creatures in the aura can't become diseased, have resistance to poison damage, and have advantage on saves against being blinded, charmed, deafened, frightened, paralyzed, poisoned and stunned."},
  {"id": "cone-of-cold", "name": "Cone of Cold", "level": 5, "school": "Evocation", "classes": ["sorcerer", "wizard"], "cast": "1 action", "range": "Self (60-ft cone)", "duration": "Instantaneous", "desc": "A blast of freezing air: 8d8 cold damage.", "detail": "Creatures in the cone make a Constitution save, taking 8d8 cold damage (half on a success). +1d8 per slot level above 5th."},
  {"id": "flame-strike", "name": "Flame Strike", "level": 5, "school": "Evocation", "classes": ["cleric"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "A column of divine fire: 4d6 fire plus 4d6 radiant damage.", "detail": "Creatures in a 10-ft-radius, 40-ft-high cylinder make a Dexterity save (half on a success). +1d6 fire or radiant per slot level above 5th."},
  {"id": "raise-dead", "name": "Raise Dead", "level": 5, "school": "Necromancy", "classes": ["bard", "cleric", "paladin"], "cast": "1 hour", "range": "Touch", "duration": "Instantaneous", "desc": "Return a creature dead for up to 10 days to life.", "detail": "Material component: a diamond worth 500 gp, consumed. The creature returns with 1 HP and a −4 penalty to attacks, saves and checks that eases by 1 each long rest."},
  {"id": "greater-restoration", "name": "Greater Restoration", "level": 5, "school": "Abjuration", "classes": ["bard", "cleric", "druid", "artificer"], "cast": "1 action", "range": "Touch", "duration": "Instantaneous", "desc": "Remove a curse, charm, petrification, exhaustion level or similar.", "detail": "Ends one of: one level of exhaustion, a charm or petrification, a curse, a reduction to an ability score, or a reduction to maximum HP. Material component: diamond dust worth 100 gp, consumed."},
  {"id": "destructive-wave", "name": "Destructive Wave", "level": 5, "school": "Evocation", "classes": ["paladin"], "cast": "1 action", "range": "Self (30-ft radius)", "duration": "Instantaneous", "desc": "Strike the ground: 5d6 thunder plus 5d6 radiant or necrotic damage.", "detail": "Creatures you choose within 30 ft make a Constitution save: on a failure they take the damage and are knocked prone; on a success, half damage."},
  {"id": "banishing-smite", "name": "Banishing Smite", "level": 5, "school": "Abjuration", "classes": ["paladin"], "cast": "Bonus action", "range": "Self", "duration": "Concentration, up to 1 minute", "desc": "Your next weapon hit deals 5d10 force damage and may banish the target.", "detail": "If the hit leaves the target at 50 HP or fewer, it is banished to a harmless demiplane (or its home plane) until the spell ends."},
  {"id": "circle-of-power", "name": "Circle of Power", "level": 5, "school": "Abjuration", "classes": ["paladin"], "cast": "1 action", "range": "Self (30-ft radius)", "duration": "Concentration, up to 10 minutes", "desc": "Allies have advantage on saves against spells and magical effects.", "detail": "When an ally in the aura succeeds on a save that would deal half damage, it takes no damage instead."},
  {"id": "swift-quiver", "name": "Swift Quiver", "level": 5, "school": "Transmutation", "classes": ["ranger"], "cast": "Bonus action", "range": "Touch", "duration": "Concentration, up to 1 minute", "desc": "Your quiver never runs out; make two extra ranged attacks each turn.", "detail": "As a bonus action on each of your turns, you can make two attacks with a weapon that fires ammunition from the quiver."},
  {"id": "commune-with-nature", "name": "Commune with Nature", "level": 5, "school": "Divination", "classes": ["druid", "ranger"], "cast": "1 minute (ritual)", "range": "Self", "duration": "Instantaneous", "desc": "Learn about the land around you for 3 miles.", "detail": "You learn up to three facts about terrain, water, plants, animals, powerful celestials, fey, fiends, elementals or undead, or settlements within 3 miles (300 ft underground)."},
  {"id": "tree-stride", "name": "Tree Stride", "level": 5, "school": "Conjuration", "classes": ["druid", "ranger"], "cast": "1 action", "range": "Self", "duration": "Concentration, up to 1 minute", "desc": "Step into one tree and out of another within 500 ft.", "detail": "Once per turn, you can use 5 ft of movement to enter a living tree and exit from another tree of the same kind within 500 ft."},
  {"id": "scrying", "name": "Scrying", "level": 5, "school": "Divination", "classes": ["bard", "cleric", "druid", "warlock", "wizard"], "cast": "10 minutes", "range": "Self", "duration": "Concentration, up to 10 minutes", "desc": "See and hear a creature on the same plane.", "detail": "The target makes a Wisdom save, modified by how well you know it. On a failure, an invisible sensor appears near it. Material component: a focus worth 1,000 gp."},
  {"id": "wall-of-stone", "name": "Wall of Stone", "level": 5, "school": "Evocation", "classes": ["druid", "sorcerer", "wizard", "artificer"], "cast": "1 action", "range": "120 ft", "duration": "Concentration, up to 10 minutes", "desc": "Raise a wall of solid stone.", "detail": "Ten 10-ft-by-10-ft panels, 6 inches thick. If you concentrate the full duration, the wall becomes permanent."},
  {"id": "insect-plague", "name": "Insect Plague", "level": 5, "school": "Conjuration", "classes": ["cleric", "druid", "sorcerer"], "cast": "1 action", "range": "300 ft", "duration": "Concentration, up to 10 minutes", "desc": "A 20-ft-radius swarm of locusts: 4d10 piercing damage.", "detail": "Creatures entering or starting their turn in the swarm make a Constitution save (half on a success). The area is lightly obscured and difficult terrain."},
  {"id": "heal", "name": "Heal", "level": 6, "school": "Evocation", "classes": ["cleric", "druid"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "Restore 70 HP and end blindness, deafness and diseases.", "detail": "+10 HP per slot level above 6th. Has no effect on constructs or undead."},
  {"id": "harm", "name": "Harm", "level": 6, "school": "Necromancy", "classes": ["cleric"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "14d6 necrotic damage and reduced maximum HP.", "detail": "The target makes a Constitution save, taking half on a success. On a failure its maximum HP is also reduced by the damage for 1 hour (it can't drop below 1)."},
  {"id": "heroes-feast", "name": "Heroes' Feast", "level": 6, "school": "Conjuration", "classes": ["cleric", "druid"], "cast": "10 minutes", "range": "30 ft", "duration": "Instantaneous", "desc": "A feast that protects and toughens up to 12 creatures for 24 hours.", "detail": "Eaters are cured of disease and poison, immune to poison and being frightened, have advantage on Wisdom saves, and gain 2d10 to maximum and current HP for 24 hours. Material component: a bowl worth 1,000 gp, consumed."},
  {"id": "mass-suggestion", "name": "Mass Suggestion", "level": 6, "school": "Enchantment", "classes": ["bard", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "24 hours", "desc": "Suggest a course of action to up to 12 creatures.", "detail": "Each target makes a Wisdom save or follows the reasonable-sounding suggestion. Higher slots extend the duration."},
  {"id": "ottos-irresistible-dance", "name": "Otto's Irresistible Dance", "level": 6, "school": "Enchantment", "classes": ["bard", "wizard"], "cast": "1 action", "range": "30 ft", "duration": "Concentration, up to 1 minute", "desc": "Force a creature to dance comically.", "detail": "The target spends its movement dancing, has disadvantage on Dexterity saves and attacks, and others have advantage attacking it. It can repeat a Wisdom save each turn to end the effect."},
  {"id": "chain-lightning", "name": "Chain Lightning", "level": 6, "school": "Evocation", "classes": ["sorcerer", "wizard"], "cast": "1 action", "range": "150 ft", "duration": "Instantaneous", "desc": "Lightning arcs to up to four targets: 10d8 each.", "detail": "Each target makes a Dexterity save, taking 10d8 lightning damage (half on a success). One extra bolt per slot level above 6th."},
  {"id": "sunbeam", "name": "Sunbeam", "level": 6, "school": "Evocation", "classes": ["druid", "sorcerer", "wizard"], "cast": "1 action", "range": "Self (60-ft line)", "duration": "Concentration, up to 1 minute", "desc": "A beam of sunlight: 6d8 radiant damage and blindness.", "detail": "Creatures in the 5-ft-wide line make a Constitution save or take 6d8 radiant damage and are blinded until your next turn (half and not blinded on a success). You can repeat the beam as an action each turn."},
  {"id": "true-seeing", "name": "True Seeing", "level": 6, "school": "Divination", "classes": ["bard", "cleric", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "Touch", "duration": "1 hour", "desc": "See through illusions, invisibility and shapechanges out to 120 ft.", "detail": "The target also sees into the Ethereal Plane and finds secret doors hidden by magic. Material component: an ointment worth 25 gp, consumed."},
  {"id": "blade-barrier", "name": "Blade Barrier", "level": 6, "school": "Evocation", "classes": ["cleric"], "cast": "1 action", "range": "90 ft", "duration": "Concentration, up to 10 minutes", "desc": "A wall of whirling blades: 6d10 slashing damage.", "detail": "Creatures entering the wall or starting their turn in it make a Dexterity save (half on a success). The wall gives three-quarters cover."},
  {"id": "wall-of-thorns", "name": "Wall of Thorns", "level": 6, "school": "Conjuration", "classes": ["druid"], "cast": "1 action", "range": "120 ft", "duration": "Concentration, up to 10 minutes", "desc": "A wall of tangled brush: 7d8 piercing damage.", "detail": "Creatures make a Dexterity save when the wall appears (half on a success). Moving through it costs 4 ft per foot and deals 7d8 slashing damage unless a Dexterity save succeeds."},
  {"id": "eyebite", "name": "Eyebite", "level": 6, "school": "Necromancy", "classes": ["bard", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "Self", "duration": "Concentration, up to 1 minute", "desc": "Your gaze puts a creature to sleep, panics it or sickens it.", "detail": "Each turn, target a creature within 60 ft that can see you. On a failed Wisdom save it falls asleep, flees in panic, or is sickened (disadvantage on attacks and checks)."},
  {"id": "resurrection", "name": "Resurrection", "level": 7, "school": "Necromancy", "classes": ["bard", "cleric"], "cast": "1 hour", "range": "Touch", "duration": "Instantaneous", "desc": "Return a creature dead for up to a century to life.", "detail": "Restores the body fully, including missing parts. Material component: a diamond worth 1,000 gp, consumed."},
  {"id": "regenerate", "name": "Regenerate", "level": 7, "school": "Transmutation", "classes": ["bard", "cleric", "druid"], "cast": "1 minute", "range": "Touch", "duration": "1 hour", "desc": "Restore 4d8 + 15 HP and 1 HP each turn; regrow lost limbs.", "detail": "Severed body parts regrow after 2 minutes."},
  {"id": "fire-storm", "name": "Fire Storm", "level": 7, "school": "Evocation", "classes": ["cleric", "druid", "sorcerer"], "cast": "1 action", "range": "150 ft", "duration": "Instantaneous", "desc": "Up to ten 10-ft cubes of fire: 7d10 fire damage.", "detail": "Creatures in the area make a Dexterity save (half on a success). You can choose to spare plants."},
  {"id": "finger-of-death", "name": "Finger of Death", "level": 7, "school": "Necromancy", "classes": ["sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "7d8 + 30 necrotic damage; a humanoid killed rises as your zombie.", "detail": "The target makes a Constitution save, taking half on a success."},
  {"id": "teleport", "name": "Teleport", "level": 7, "school": "Conjuration", "classes": ["bard", "sorcerer", "wizard"], "cast": "1 action", "range": "10 ft", "duration": "Instantaneous", "desc": "Teleport yourself and up to eight others anywhere on the same plane.", "detail": "How well you know the destination decides the chance of arriving off target or somewhere similar."},
  {"id": "etherealness", "name": "Etherealness", "level": 7, "school": "Transmutation", "classes": ["bard", "cleric", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "Self", "duration": "Up to 8 hours", "desc": "Step into the Ethereal Plane.", "detail": "You can see and hear the material world dimly, move in any direction, and pass through objects. Higher slots bring willing creatures along."},
  {"id": "divine-word", "name": "Divine Word", "level": 7, "school": "Evocation", "classes": ["cleric"], "cast": "Bonus action", "range": "30 ft", "duration": "Instantaneous", "desc": "A word of power that deafens, blinds, stuns or kills by remaining HP.", "detail": "Each chosen creature makes a Charisma save. On a failure the effect depends on its current HP: 50 or less deafened, 40 or less also blinded, 30 or less also stunned, 20 or less killed. Celestials, elementals, fey and fiends are sent home."},
  {"id": "mordenkainens-sword", "name": "Mordenkainen's Sword", "level": 7, "school": "Evocation", "classes": ["bard", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "Concentration, up to 1 minute", "desc": "A floating sword of force attacks for 3d10 force damage.", "detail": "Make a melee spell attack when it appears and as a bonus action each turn after. You can move it up to 20 ft. Material component: a miniature sword worth 250 gp."},
  {"id": "holy-aura", "name": "Holy Aura", "level": 8, "school": "Abjuration", "classes": ["cleric"], "cast": "1 action", "range": "Self (30-ft radius)", "duration": "Concentration, up to 1 minute", "desc": "Allies have advantage on saves; enemies have disadvantage attacking them.", "detail": "A fiend or undead that hits an affected creature in melee makes a Constitution save or is blinded. Material component: a reliquary worth 1,000 gp."},
  {"id": "earthquake", "name": "Earthquake", "level": 8, "school": "Evocation", "classes": ["cleric", "druid", "sorcerer"], "cast": "1 action", "range": "500 ft", "duration": "Concentration, up to 1 minute", "desc": "Shake a 100-ft-radius area: fissures, collapsing structures, prone creatures.", "detail": "Creatures on the ground make a Dexterity save or are knocked prone; concentration checks are needed to keep casting. Structures take 50 bludgeoning damage each turn."},
  {"id": "sunburst", "name": "Sunburst", "level": 8, "school": "Evocation", "classes": ["druid", "sorcerer", "wizard"], "cast": "1 action", "range": "150 ft", "duration": "Instantaneous", "desc": "A 60-ft-radius burst of sunlight: 12d6 radiant damage and blindness.", "detail": "Creatures make a Constitution save: on a failure they take full damage and are blinded for 1 minute (repeat save each turn); on a success, half damage."},
  {"id": "feeblemind", "name": "Feeblemind", "level": 8, "school": "Enchantment", "classes": ["bard", "druid", "warlock", "wizard"], "cast": "1 action", "range": "150 ft", "duration": "Instantaneous", "desc": "4d6 psychic damage and the target's mind is shattered.", "detail": "On a failed Intelligence save the target's Intelligence and Charisma become 1: it can't cast spells or understand language. It repeats the save every 30 days."},
  {"id": "dominate-monster", "name": "Dominate Monster", "level": 8, "school": "Enchantment", "classes": ["bard", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "Concentration, up to 1 hour", "desc": "Take control of any creature.", "detail": "The target makes a Wisdom save (with advantage if you're fighting it) or is charmed and follows your commands. It repeats the save each time it takes damage."},
  {"id": "animal-shapes", "name": "Animal Shapes", "level": 8, "school": "Transmutation", "classes": ["druid"], "cast": "1 action", "range": "30 ft", "duration": "Concentration, up to 24 hours", "desc": "Turn willing creatures into beasts of CR 4 or lower.", "detail": "Each target takes the beast's statistics but keeps its alignment and personality. You can change their forms again as an action."},
  {"id": "mass-heal", "name": "Mass Heal", "level": 9, "school": "Evocation", "classes": ["cleric"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "Restore up to 700 HP divided among creatures you choose.", "detail": "Healed creatures are also cured of diseases, blindness and deafness. No effect on constructs or undead."},
  {"id": "true-resurrection", "name": "True Resurrection", "level": 9, "school": "Necromancy", "classes": ["cleric", "druid"], "cast": "1 hour", "range": "Touch", "duration": "Instantaneous", "desc": "Return a creature dead for up to 200 years to life, even without a body.", "detail": "Restores all HP and cures everything. Material component: diamonds worth 25,000 gp, consumed."},
  {"id": "gate", "name": "Gate", "level": 9, "school": "Conjuration", "classes": ["cleric", "sorcerer", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "Concentration, up to 1 minute", "desc": "Open a portal to another plane, or pull a named creature through.", "detail": "Speaking a specific creature's name can draw it through the gate. Material component: a diamond worth 5,000 gp."},
  {"id": "power-word-kill", "name": "Power Word Kill", "level": 9, "school": "Enchantment", "classes": ["bard", "sorcerer", "warlock", "wizard"], "cast": "1 action", "range": "60 ft", "duration": "Instantaneous", "desc": "A creature with 100 HP or fewer dies instantly.", "detail": "No save. A creature with more than 100 HP is unaffected."},
  {"id": "time-stop", "name": "Time Stop", "level": 9, "school": "Transmutation", "classes": ["sorcerer", "wizard"], "cast": "1 action", "range": "Self", "duration": "Instantaneous", "desc": "Take 1d4 + 1 turns in a row while time stands still.", "detail": "The spell ends early if anything you do affects another creature or an object it is wearing or carrying, or if you move more than 1,000 ft."},
  {"id": "meteor-swarm", "name": "Meteor Swarm", "level": 9, "school": "Evocation", "classes": ["sorcerer", "wizard"], "cast": "1 action", "range": "1 mile", "duration": "Instantaneous", "desc": "Four meteors: 20d6 fire plus 20d6 bludgeoning damage each.", "detail": "Each meteor hits a 40-ft-radius sphere; creatures make a Dexterity save (half on a success). A creature in overlapping areas is affected only once."},
  {"id": "shapechange", "name": "Shapechange", "level": 9, "school": "Transmutation", "classes": ["druid", "wizard"], "cast": "1 action", "range": "Self", "duration": "Concentration, up to 1 hour", "desc": "Transform into any creature with a CR up to your level.", "detail": "You gain its statistics and abilities but keep your mind, proficiencies and spellcasting. Material component: a circlet worth 1,500 gp."},
  {"id": "storm-of-vengeance", "name": "Storm of Vengeance", "level": 9, "school": "Conjuration", "classes": ["druid"], "cast": "1 action", "range": "Sight", "duration": "Concentration, up to 1 minute", "desc": "A 360-ft storm cloud: thunder, acid rain, lightning, hail and wind.", "detail": "Each round brings a new effect: deafening thunder, acid rain, lightning bolts, hail, then freezing wind and rain."},
  // Spells used by class specialties (domain, oath, patron and circle lists)
  {"id":"daylight","name":"Daylight","level":3,"school":"Evocation","classes":["cleric","druid","paladin","ranger","sorcerer"],"cast":"1 action","range":"60 ft","duration":"1 hour","desc":"A 60-ft sphere of bright light.","detail":"Bright light fills a 60-foot radius sphere, with dim light 60 feet beyond. You can centre it on a point or an object you hold. It dispels magical darkness of level 3 or lower that it overlaps."},
  {"id":"dominate-person","name":"Dominate Person","level":5,"school":"Enchantment","classes":["bard","sorcerer","wizard"],"cast":"1 action","range":"60 ft","duration":"Concentration, up to 1 minute","desc":"Take control of a humanoid.","detail":"A humanoid makes a WIS save (advantage if you are fighting it) or is charmed and follows your telepathic commands. It repeats the save each time it takes damage. Higher slots last longer."},
  {"id":"modify-memory","name":"Modify Memory","level":5,"school":"Enchantment","classes":["bard","wizard"],"cast":"1 action","range":"30 ft","duration":"Concentration, up to 1 minute","desc":"Reshape a creature's memory of a recent event.","detail":"The target makes a WIS save (advantage if fighting you) or is charmed while you erase or rewrite its memory of an event from the last 24 hours. Higher slots reach further back."},
  {"id":"divine-favor","name":"Divine Favor","level":1,"school":"Evocation","classes":["paladin"],"cast":"1 bonus action","range":"Self","duration":"Concentration, up to 1 minute","desc":"Your weapon attacks deal +1d4 radiant.","detail":"Until the spell ends, your weapon attacks deal an extra 1d4 radiant damage on a hit."},
  {"id":"gust-of-wind","name":"Gust of Wind","level":2,"school":"Evocation","classes":["druid","sorcerer","wizard"],"cast":"1 action","range":"Self (60-ft line)","duration":"Concentration, up to 1 minute","desc":"A strong wind pushes creatures away.","detail":"A 60-foot long, 10-foot wide line of wind. Creatures starting their turn in it make a STR save or are pushed 15 feet. Moving against it costs double. It disperses gas and puts out unprotected flames."},
  {"id":"control-water","name":"Control Water","level":4,"school":"Transmutation","classes":["cleric","druid","wizard"],"cast":"1 action","range":"300 ft","duration":"Concentration, up to 10 minutes","desc":"Part, flood, redirect or whirl a body of water.","detail":"Choose a cube of water up to 100 feet a side and flood it, part it, redirect its flow or form a whirlpool. You can change the effect each turn as an action."},
  {"id":"arcane-eye","name":"Arcane Eye","level":4,"school":"Divination","classes":["wizard","artificer"],"cast":"1 action","range":"30 ft","duration":"Concentration, up to 1 hour","desc":"An invisible floating eye scouts for you.","detail":"You create an invisible eye with darkvision that you can move 30 feet each turn and see through. It can pass through openings an inch wide."},
  {"id":"confusion","name":"Confusion","level":4,"school":"Enchantment","classes":["bard","druid","sorcerer","wizard"],"cast":"1 action","range":"90 ft","duration":"Concentration, up to 1 minute","desc":"Creatures in a 10-ft sphere act at random.","detail":"Creatures in a 10-foot radius make a WIS save or act randomly each turn (roll a d10), repeating the save at the end of each turn. Higher slots widen the sphere."},
  {"id":"legend-lore","name":"Legend Lore","level":5,"school":"Divination","classes":["bard","cleric","wizard"],"cast":"10 minutes","range":"Self","duration":"Instantaneous","desc":"Learn the legends about a person, place or object.","detail":"Name or describe something of legendary importance and learn significant lore about it, if any exists. The more you already know, the clearer the answer."},
  {"id":"blight","name":"Blight","level":4,"school":"Necromancy","classes":["druid","sorcerer","warlock","wizard"],"cast":"1 action","range":"30 ft","duration":"Instantaneous","desc":"Drain life: 8d8 necrotic.","detail":"A creature makes a CON save, taking 8d8 necrotic damage on a failure or half on a success. Plants fail automatically and take maximum damage. +1d8 per slot level above 4th."},
  {"id":"cloudkill","name":"Cloudkill","level":5,"school":"Conjuration","classes":["sorcerer","wizard"],"cast":"1 action","range":"120 ft","duration":"Concentration, up to 10 minutes","desc":"A drifting poison cloud: 5d8 poison.","detail":"A 20-foot radius fog of poison that drifts 10 feet away from you each turn. Creatures entering or starting there make a CON save, taking 5d8 poison or half. +1d8 per slot level above 5th."},
  {"id":"contagion","name":"Contagion","level":5,"school":"Necromancy","classes":["cleric","druid"],"cast":"1 action","range":"Touch","duration":"7 days","desc":"Afflict a creature with a magical disease.","detail":"Make a melee spell attack. On a hit the target is poisoned and must make CON saves each turn; three failures inflict a disease of your choice, three successes end it."},
  {"id":"water-walk","name":"Water Walk","level":3,"school":"Transmutation","classes":["cleric","druid","ranger","sorcerer","artificer"],"cast":"1 action","range":"30 ft","duration":"1 hour","desc":"Up to ten creatures walk on liquid.","detail":"Up to ten willing creatures can move across any liquid surface as if it were solid ground. Can be cast as a ritual."},
  {"id":"conjure-elemental","name":"Conjure Elemental","level":5,"school":"Conjuration","classes":["druid","wizard"],"cast":"1 minute","range":"90 ft","duration":"Concentration, up to 1 hour","desc":"Summon an elemental of CR 5 or lower.","detail":"Summon an elemental from a matching source (fire, water, earth or air) that obeys you. If concentration breaks it turns hostile. Higher slots allow a higher CR."},
  {"id":"create-food-and-water","name":"Create Food and Water","level":3,"school":"Conjuration","classes":["cleric","paladin","artificer"],"cast":"1 action","range":"30 ft","duration":"Instantaneous","desc":"Food and water for 15 people for a day.","detail":"You create 45 pounds of bland food and 30 gallons of water, enough for fifteen humanoids or five steeds for 24 hours."},
  {"id":"hallucinatory-terrain","name":"Hallucinatory Terrain","level":4,"school":"Illusion","classes":["bard","druid","warlock","wizard"],"cast":"10 minutes","range":"300 ft","duration":"24 hours","desc":"Make natural terrain look like another kind.","detail":"A 150-foot cube of natural terrain looks, sounds and smells like a different terrain of your choice. Structures and creatures are not changed."},
  {"id":"spider-climb","name":"Spider Climb","level":2,"school":"Transmutation","classes":["sorcerer","warlock","wizard","artificer"],"cast":"1 action","range":"Touch","duration":"Concentration, up to 1 hour","desc":"Climb walls and ceilings hands-free.","detail":"A willing creature can move along walls and upside down on ceilings with its hands free, and gains a climbing speed equal to its walking speed."},
  {"id":"divination","name":"Divination","level":4,"school":"Divination","classes":["cleric"],"cast":"1 action","range":"Self","duration":"Instantaneous","desc":"Ask your god one question about the coming week.","detail":"Ask one question about a goal, event or activity within the next 7 days and receive a truthful reply, often a short phrase or riddle."},
  {"id":"dream","name":"Dream","level":5,"school":"Illusion","classes":["bard","warlock","wizard"],"cast":"1 minute","range":"Special","duration":"8 hours","desc":"Speak to someone through their dreams.","detail":"Shape a creature's dreams on the same plane to send a message, or make it a nightmare that deals 3d6 psychic damage and prevents rest on a failed WIS save."},
  {"id":"meld-into-stone","name":"Meld into Stone","level":3,"school":"Transmutation","classes":["cleric","druid"],"cast":"1 action","range":"Touch","duration":"8 hours","desc":"Step into a stone surface and hide.","detail":"You and your gear merge into a stone object or surface large enough to hold you. You can hear outside and cast spells on yourself. Damage to the stone can force you out."},
  {"id":"stone-shape","name":"Stone Shape","level":4,"school":"Transmutation","classes":["cleric","druid","wizard","artificer"],"cast":"1 action","range":"Touch","duration":"Instantaneous","desc":"Reshape a block of stone.","detail":"Shape a piece of stone of Medium size or smaller, or a 5-foot section, into any form: a weapon, a door, a passage, a coffer."},
  {"id":"passwall","name":"Passwall","level":5,"school":"Transmutation","classes":["wizard"],"cast":"1 action","range":"30 ft","duration":"1 hour","desc":"Open a passage through a wall.","detail":"A passage up to 5 feet wide, 8 feet tall and 20 feet deep appears in wood, plaster or stone. When it ends, anything inside is safely pushed out."},
  {"id":"darkness","name":"Darkness","level":2,"school":"Evocation","classes":["sorcerer","warlock","wizard"],"cast":"1 action","range":"60 ft","duration":"Concentration, up to 10 minutes","desc":"A 15-ft sphere of magical darkness.","detail":"Magical darkness fills a 15-foot radius sphere. Darkvision cannot see through it and nonmagical light cannot light it. It dispels light spells of 2nd level or lower."},
  {"id":"melfs-acid-arrow","name":"Melf's Acid Arrow","level":2,"school":"Evocation","classes":["wizard"],"cast":"1 action","range":"90 ft","duration":"Instantaneous","desc":"4d4 acid now and 2d4 next turn.","detail":"Make a ranged spell attack. On a hit, 4d4 acid damage immediately and 2d4 at the end of its next turn. On a miss, half the initial damage. +1d4 per slot level above 2nd."},
  {"id":"commune","name":"Commune","level":5,"school":"Divination","classes":["cleric"],"cast":"1 minute","range":"Self","duration":"1 minute","desc":"Ask your deity up to three yes or no questions.","detail":"You contact your deity or a divine proxy and ask up to three questions answerable with yes or no. Casting it more than once per long rest risks no answer."},
  {"id":"bane","name":"Bane","level":1,"school":"Enchantment","classes":["bard","cleric"],"cast":"1 action","range":"30 ft","duration":"Concentration, up to 1 minute","desc":"Up to three creatures subtract 1d4 from attacks and saves.","detail":"Up to three creatures make a CHA save or subtract 1d4 from attack rolls and saving throws. One more target per slot level above 1st."},
  {"id":"armor-of-agathys","name":"Armor of Agathys","level":1,"school":"Abjuration","classes":["warlock"],"cast":"1 action","range":"Self","duration":"1 hour","desc":"5 temp HP; melee attackers take 5 cold.","detail":"You gain 5 temporary hit points. While you have them, a creature that hits you in melee takes 5 cold damage. +5 to both per slot level above 1st."},
  {"id":"bestow-curse","name":"Bestow Curse","level":3,"school":"Necromancy","classes":["bard","cleric","wizard"],"cast":"1 action","range":"Touch","duration":"Concentration, up to 1 minute","desc":"Curse a creature with a lasting weakness.","detail":"On a failed WIS save, choose a curse: disadvantage on one ability, disadvantage on attacks against you, lose actions on a failed save each turn, or +1d8 necrotic from your hits. Higher slots last longer."},
  {"id":"dominate-beast","name":"Dominate Beast","level":4,"school":"Enchantment","classes":["druid","sorcerer"],"cast":"1 action","range":"60 ft","duration":"Concentration, up to 1 minute","desc":"Take control of a beast.","detail":"A beast makes a WIS save (advantage if fighting you) or is charmed and obeys your telepathic commands. It repeats the save when it takes damage. Higher slots last longer."},
  {"id":"seeming","name":"Seeming","level":5,"school":"Illusion","classes":["bard","sorcerer","wizard"],"cast":"1 action","range":"30 ft","duration":"8 hours","desc":"Disguise any number of creatures.","detail":"Change the appearance of any number of creatures you can see, including clothes and gear. Unwilling creatures can make a CHA save. Physical inspection can reveal it."},
  {"id":"fire-shield","name":"Fire Shield","level":4,"school":"Evocation","classes":["wizard"],"cast":"1 action","range":"Self","duration":"10 minutes","desc":"Resist fire or cold; melee attackers take 2d8.","detail":"Choose warm (resist cold) or chill (resist fire) flames. A creature within 5 feet that hits you with a melee attack takes 2d8 fire or cold damage."},
  {"id":"hallow","name":"Hallow","level":5,"school":"Evocation","classes":["cleric"],"cast":"24 hours","range":"Touch","duration":"Until dispelled","desc":"Make an area holy (or unholy) ground.","detail":"Up to a 60-foot radius is warded against celestials, elementals, fey, fiends and undead, and you bind an extra effect such as courage, darkness or energy vulnerability."},
  {"id":"detect-thoughts","name":"Detect Thoughts","level":2,"school":"Divination","classes":["bard","sorcerer","wizard"],"cast":"1 action","range":"Self","duration":"Concentration, up to 1 minute","desc":"Read surface thoughts nearby.","detail":"Focus on a creature within 30 feet to read its surface thoughts. You can probe deeper (WIS save) or sense thinking creatures you cannot see."},
  {"id":"clairvoyance","name":"Clairvoyance","level":3,"school":"Divination","classes":["bard","cleric","sorcerer","wizard"],"cast":"10 minutes","range":"1 mile","duration":"Concentration, up to 10 minutes","desc":"See or hear a familiar distant place.","detail":"Create an invisible sensor at a place within a mile that you know. You can see or hear through it, switching as an action."},
  {"id":"evards-black-tentacles","name":"Evard's Black Tentacles","level":4,"school":"Conjuration","classes":["wizard"],"cast":"1 action","range":"90 ft","duration":"Concentration, up to 1 minute","desc":"Tentacles grab and crush: 3d6 bludgeoning.","detail":"A 20-foot square fills with tentacles. Creatures entering or starting there make a DEX save or take 3d6 bludgeoning and are restrained. Restrained creatures take 3d6 each turn."},
  {"id":"telekinesis","name":"Telekinesis","level":5,"school":"Transmutation","classes":["sorcerer","wizard"],"cast":"1 action","range":"60 ft","duration":"Concentration, up to 10 minutes","desc":"Move creatures or objects with your mind.","detail":"Each turn you can move a creature (contested check) or an object up to 1,000 pounds up to 30 feet, and hold it there."},
  {"id":"branding-smite","name":"Branding Smite","level":2,"school":"Evocation","classes":["paladin"],"cast":"1 bonus action","range":"Self","duration":"Concentration, up to 1 minute","desc":"Next hit: +2d6 radiant, target glows.","detail":"Your next weapon hit deals an extra 2d6 radiant damage and the target sheds light and cannot be invisible. +1d6 per slot level above 2nd."},
  {"id":"phantasmal-killer","name":"Phantasmal Killer","level":4,"school":"Illusion","classes":["wizard"],"cast":"1 action","range":"120 ft","duration":"Concentration, up to 1 minute","desc":"A nightmare only the target sees: 4d10 psychic.","detail":"The target makes a WIS save or is frightened, then repeats the save each turn, taking 4d10 psychic damage on each failure. +1d10 per slot level above 4th."},
  {"id":"staggering-smite","name":"Staggering Smite","level":4,"school":"Evocation","classes":["paladin"],"cast":"1 bonus action","range":"Self","duration":"Concentration, up to 1 minute","desc":"Next hit: +4d6 psychic and the target staggers.","detail":"Your next melee weapon hit deals an extra 4d6 psychic damage. On a failed WIS save the target has disadvantage on attacks and checks and cannot take reactions until its next turn ends."},
  {"id":"phantom-steed","name":"Phantom Steed","level":3,"school":"Illusion","classes":["wizard"],"cast":"1 minute","range":"30 ft","duration":"1 hour","desc":"A quasi-real horse with 100 ft speed.","detail":"A Large horse-like creature appears for a rider of your choice. It moves 100 feet and can travel 10 miles an hour. Can be cast as a ritual."},
  {"id":"antilife-shell","name":"Antilife Shell","level":5,"school":"Abjuration","classes":["druid"],"cast":"1 action","range":"Self (10-ft radius)","duration":"Concentration, up to 1 hour","desc":"Living creatures cannot pass the barrier.","detail":"A 10-foot barrier around you keeps out creatures other than undead and constructs. They can still use ranged attacks or reach weapons through it."},
  {"id":"mind-sliver","name":"Mind Sliver","level":0,"school":"Enchantment","classes":["sorcerer","warlock","wizard"],"cast":"1 action","range":"60 ft","duration":"1 round","desc":"1d6 psychic; target's next save is worse.","detail":"A creature makes an INT save or takes 1d6 psychic damage and subtracts 1d4 from its next saving throw before your next turn ends. Damage grows at levels 5, 11 and 17."},
  {"id":"summon-aberration","name":"Summon Aberration","level":4,"school":"Conjuration","classes":["warlock","wizard"],"cast":"1 action","range":"90 ft","duration":"Concentration, up to 1 hour","desc":"Summon a beholderkin, slaad or star spawn spirit.","detail":"An aberrant spirit appears and acts after you on your turn, obeying your commands. Its stats scale with the slot level used."},
  {"id":"rarys-telepathic-bond","name":"Rary's Telepathic Bond","level":5,"school":"Divination","classes":["wizard"],"cast":"1 action","range":"30 ft","duration":"1 hour","desc":"Link up to eight minds telepathically.","detail":"Up to eight willing creatures can communicate telepathically at any distance on the same plane. Can be cast as a ritual."},
  {"id":"summon-construct","name":"Summon Construct","level":4,"school":"Conjuration","classes":["artificer","wizard"],"cast":"1 action","range":"90 ft","duration":"Concentration, up to 1 hour","desc":"Summon a clay, metal or stone construct spirit.","detail":"A construct spirit appears and acts after you on your turn, obeying your commands. Its stats scale with the slot level used."},
  {"id":"wall-of-force","name":"Wall of Force","level":5,"school":"Evocation","classes":["wizard"],"cast":"1 action","range":"120 ft","duration":"Concentration, up to 10 minutes","desc":"An invisible, indestructible wall.","detail":"Create an invisible wall or dome of force that nothing physical can pass. It cannot be damaged and is immune to dispel magic."},
  {"id":"mislead","name":"Mislead","level":5,"school":"Illusion","classes":["bard","wizard"],"cast":"1 action","range":"Self","duration":"Concentration, up to 1 hour","desc":"Turn invisible and send out an illusory double.","detail":"You become invisible while an illusory double appears where you stand. You can move the double and see and hear through it."},
  {"id":"ray-of-sickness","name":"Ray of Sickness","level":1,"school":"Necromancy","classes":["sorcerer","wizard"],"cast":"1 action","range":"60 ft","duration":"Instantaneous","desc":"2d8 poison and possibly poisoned.","detail":"Make a ranged spell attack for 2d8 poison damage; the target makes a CON save or is poisoned until your next turn ends. +1d8 per slot level above 1st."},
  {"id":"warding-bond","name":"Warding Bond","level":2,"school":"Abjuration","classes":["cleric"],"cast":"1 action","range":"Touch","duration":"1 hour","desc":"Protect an ally by sharing its damage.","detail":"The target gets +1 AC, +1 to saves and resistance to all damage. Each time it takes damage, you take the same amount."},
];

const WEAPONS = [
  // Simple
  { id:'club', name:'Club', dmg:'1d4', type:'Bludgeoning', weight:'Simple', range:'Melee' },
  { id:'dagger', name:'Dagger', dmg:'1d4', type:'Piercing', weight:'Simple', range:'Melee/Thrown', finesse:true },
  { id:'greatclub', name:'Greatclub', dmg:'1d8', type:'Bludgeoning', weight:'Simple', range:'Melee' },
  { id:'handaxe', name:'Handaxe', dmg:'1d6', type:'Slashing', weight:'Simple', range:'Melee/Thrown' },
  { id:'javelin', name:'Javelin', dmg:'1d6', type:'Piercing', weight:'Simple', range:'Melee/Thrown' },
  { id:'light-hammer', name:'Light Hammer', dmg:'1d4', type:'Bludgeoning', weight:'Simple', range:'Melee/Thrown' },
  { id:'mace', name:'Mace', dmg:'1d6', type:'Bludgeoning', weight:'Simple', range:'Melee' },
  { id:'quarterstaff', name:'Quarterstaff', dmg:'1d6', type:'Bludgeoning', weight:'Simple', range:'Melee' },
  { id:'sickle', name:'Sickle', dmg:'1d4', type:'Slashing', weight:'Simple', range:'Melee' },
  { id:'spear', name:'Spear', dmg:'1d6', type:'Piercing', weight:'Simple', range:'Melee/Thrown' },
  { id:'light-crossbow', name:'Light Crossbow', dmg:'1d8', type:'Piercing', weight:'Simple', range:'Ranged' },
  { id:'dart', name:'Dart', dmg:'1d4', type:'Piercing', weight:'Simple', range:'Ranged', finesse:true },
  { id:'shortbow', name:'Shortbow', dmg:'1d6', type:'Piercing', weight:'Simple', range:'Ranged' },
  { id:'sling', name:'Sling', dmg:'1d4', type:'Bludgeoning', weight:'Simple', range:'Ranged' },
  // Martial
  { id:'battleaxe', name:'Battleaxe', dmg:'1d8', type:'Slashing', weight:'Martial', range:'Melee' },
  { id:'flail', name:'Flail', dmg:'1d8', type:'Bludgeoning', weight:'Martial', range:'Melee' },
  { id:'glaive', name:'Glaive', dmg:'1d10', type:'Slashing', weight:'Martial', range:'Melee (reach)' },
  { id:'greataxe', name:'Greataxe', dmg:'1d12', type:'Slashing', weight:'Martial', range:'Melee' },
  { id:'greatsword', name:'Greatsword', dmg:'2d6', type:'Slashing', weight:'Martial', range:'Melee' },
  { id:'halberd', name:'Halberd', dmg:'1d10', type:'Slashing', weight:'Martial', range:'Melee (reach)' },
  { id:'lance', name:'Lance', dmg:'1d12', type:'Piercing', weight:'Martial', range:'Melee (reach)' },
  { id:'longsword', name:'Longsword', dmg:'1d8', type:'Slashing', weight:'Martial', range:'Melee' },
  { id:'maul', name:'Maul', dmg:'2d6', type:'Bludgeoning', weight:'Martial', range:'Melee' },
  { id:'morningstar', name:'Morningstar', dmg:'1d8', type:'Piercing', weight:'Martial', range:'Melee' },
  { id:'pike', name:'Pike', dmg:'1d10', type:'Piercing', weight:'Martial', range:'Melee (reach)' },
  { id:'rapier', name:'Rapier', dmg:'1d8', type:'Piercing', weight:'Martial', range:'Melee', finesse:true },
  { id:'scimitar', name:'Scimitar', dmg:'1d6', type:'Slashing', weight:'Martial', range:'Melee', finesse:true },
  { id:'shortsword', name:'Shortsword', dmg:'1d6', type:'Piercing', weight:'Martial', range:'Melee', finesse:true },
  { id:'trident', name:'Trident', dmg:'1d6', type:'Piercing', weight:'Martial', range:'Melee/Thrown' },
  { id:'war-pick', name:'War Pick', dmg:'1d8', type:'Piercing', weight:'Martial', range:'Melee' },
  { id:'warhammer', name:'Warhammer', dmg:'1d8', type:'Bludgeoning', weight:'Martial', range:'Melee' },
  { id:'whip', name:'Whip', dmg:'1d4', type:'Slashing', weight:'Martial', range:'Melee (reach)', finesse:true },
  { id:'blowgun', name:'Blowgun', dmg:'1', type:'Piercing', weight:'Martial', range:'Ranged' },
  { id:'hand-crossbow', name:'Hand Crossbow', dmg:'1d6', type:'Piercing', weight:'Martial', range:'Ranged' },
  { id:'heavy-crossbow', name:'Heavy Crossbow', dmg:'1d10', type:'Piercing', weight:'Martial', range:'Ranged' },
  { id:'longbow', name:'Longbow', dmg:'1d8', type:'Piercing', weight:'Martial', range:'Ranged' },
];


// Body armour (PHB). type light: + full DEX; medium: + DEX up to 2; heavy: no DEX.
// str: heavy armour below this Strength costs 10 ft of speed. stealth: disadvantage on Stealth.
const ARMOR = [
  { id:'padded', name:'Padded', type:'light', ac:11, stealth:true },
  { id:'leather', name:'Leather', type:'light', ac:11 },
  { id:'studded-leather', name:'Studded leather', type:'light', ac:12 },
  { id:'hide', name:'Hide', type:'medium', ac:12 },
  { id:'chain-shirt', name:'Chain shirt', type:'medium', ac:13 },
  { id:'scale-mail', name:'Scale mail', type:'medium', ac:14, stealth:true },
  { id:'breastplate', name:'Breastplate', type:'medium', ac:14 },
  { id:'half-plate', name:'Half plate', type:'medium', ac:15, stealth:true },
  { id:'ring-mail', name:'Ring mail', type:'heavy', ac:14, stealth:true },
  { id:'chain-mail', name:'Chain mail', type:'heavy', ac:16, str:13, stealth:true },
  { id:'splint', name:'Splint', type:'heavy', ac:17, str:15, stealth:true },
  { id:'plate', name:'Plate', type:'heavy', ac:18, str:15, stealth:true },
];
ARMOR.forEach(a => { a.dexCap = a.type === 'light' ? null : a.type === 'medium' ? 2 : 0; });

// Fighting styles (PHB). auto: the app adds it to the numbers by itself.
// Situational ones show up as chips on the combat cards instead.
const FIGHTING_STYLES = [
  { id:'archery', name:'Archery', auto:true, text:'+2 to attack rolls with ranged weapons. Added for you.' },
  { id:'defense', name:'Defense', auto:true, text:'+1 AC while you wear armour. Added for you.' },
  { id:'dueling', name:'Dueling', text:'+2 damage with a one-handed melee weapon when you hold no other weapon. Tap it on the card when it applies.' },
  { id:'great-weapon', name:'Great Weapon Fighting', text:'Reroll 1s and 2s on the damage dice of a two-handed (or two-handed versatile) melee weapon. Shown on the card.' },
  { id:'protection', name:'Protection', text:'With a shield: use your reaction to give an attack against an ally within 5 ft disadvantage. A card in battle.' },
  { id:'two-weapon', name:'Two-Weapon Fighting', auto:true, text:'Add your ability modifier to the damage of the off-hand attack. Added for you.' },
];
// Who gets a style, from what level, and which ones they may pick
const FIGHTING_STYLE_CLASSES = {
  fighter: { level:1, styles:['archery','defense','dueling','great-weapon','protection','two-weapon'] },
  paladin: { level:2, styles:['defense','dueling','great-weapon','protection'] },
  ranger: { level:2, styles:['archery','defense','dueling','two-weapon'] },
  'blood-hunter': { level:2, styles:['archery','dueling','great-weapon','two-weapon'] },
};
