'use strict';
/* ---------------------------------- Enemies ---------------------------------
 * HP and damage are multiplied by DIFFICULTY (core.js).
 * dmg: [diceCount, diceSides, flatBonus] · moves: weighted intents
 *   (attack · heavy · guard · heal · buff · stance · siphon · empower)
 * special: area attack every N of its turns (shown as an intent beforehand).
 * resist / weak: ['phys'|'magic'] → ×0.5 / ×1.5 damage.
 * traits: split · pack · enrage · flying · evasive · regen · undead · twin
 *         · shielded · shard
 * phase: at a share of HP, summons reinforcements (once).
 * lines: boss/elite speech at HP shares (1 = battle start).
 * --------------------------------------------------------------------------- */
const ENEMIES = {
  // ---- Chapter 1–2 ----
  slime: { name: 'Slime', icon: '🟢', hp: 22, ac: 8, hit: 3, dmg: [1, 6, 0], xp: 25, gold: 4, traits: ['split'], split: 'slimelet',
    desc: 'Splits into two Slimelets when defeated.' },
  slimelet: { name: 'Slimelet', icon: '💧', hp: 8, ac: 8, hit: 2, dmg: [1, 4, 0], xp: 5, gold: 1 },
  goblin: { name: 'Goblin', icon: '👺', hp: 24, ac: 12, hit: 4, dmg: [1, 6, 1], xp: 35, gold: 7,
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }] },
  goblin_shaman: { name: 'Goblin Shaman', icon: '👹', hp: 22, ac: 11, hit: 4, dmg: [1, 4, 1], xp: 45, gold: 12, weak: ['phys'],
    moves: [{ type: 'attack', w: 1 }, { type: 'heal', w: 3, dmg: [2, 4, 1] }, { type: 'buff', w: 1, amount: 1 }],
    special: { name: 'Hex Bolt', every: 3, dmg: [1, 6, 1] },
    desc: 'Heals and empowers its allies. Weak to physical. Kill it first!' },
  wolf: { name: 'Dire Wolf', icon: '🐺', hp: 34, ac: 13, hit: 5, dmg: [2, 4, 2], xp: 50, gold: 6, traits: ['pack'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    desc: 'Pack Tactics: +2 damage for each other wolf still alive.' },
  orc: { name: 'Orc Warlord Grukk', icon: '🧌', hp: 80, ac: 14, hit: 6, dmg: [1, 10, 3], xp: 160, gold: 45, elite: true, traits: ['enrage'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }],
    special: { name: 'Whirlwind Axe', every: 3, dmg: [1, 10, 3] },
    lines: [{ at: 1, text: '"GRUKK HAS MANY CHAIRS. YOU WILL NOT TAKE GRUKK\'S CHAIRS."' }, { at: 0.5, text: '"GRUKK IS… ANGRY NOW."' }],
    desc: 'Enrages at 50% HP (+4 damage).' },

  // ---- Chapter 3: Saltmere ----
  pirate: { name: 'Pirate', icon: '🏴‍☠️', hp: 34, ac: 13, hit: 6, dmg: [1, 8, 2], xp: 60, gold: 14,
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }] },
  gunner: { name: 'Powder Monkey', icon: '💣', hp: 26, ac: 12, hit: 6, dmg: [1, 6, 2], xp: 55, gold: 12, weak: ['magic'],
    moves: [{ type: 'attack', w: 1 }],
    special: { name: 'Powder Keg', every: 2, dmg: [2, 6, 1] },
    desc: 'Throws a Powder Keg at your whole party every 2 turns. Weak to magic.' },
  redfin: { name: 'Captain Redfin', icon: '🦈', hp: 130, ac: 15, hit: 7, dmg: [2, 6, 4], xp: 320, gold: 80, elite: true,
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }, { type: 'stance', w: 1 }, { type: 'buff', w: 1, amount: 2 }],
    special: { name: 'Tidal Slash', every: 3, dmg: [2, 6, 3] },
    lines: [{ at: 1, text: '"Arr! A landlubber with a cheat skill! I\'ve eaten three of you for breakfast!"' }, { at: 0.5, text: '"…Alright, maybe it was two. And one was a cake shaped like a hero."' }],
    desc: 'Rallies his crew (+damage), and sometimes takes a riposte stance.' },

  // ---- Chapter 4: Ashen Pass ----
  aden: { name: 'Aden, the Fallen Hero', icon: '🦹', hp: 150, ac: 16, hit: 7, dmg: [2, 6, 3], xp: 380, gold: 40, elite: true,
    moves: [{ type: 'attack', w: 3 }, { type: 'stance', w: 2 }, { type: 'heavy', w: 1 }],
    special: { name: 'Requiem Slash', every: 3, dmg: [2, 6, 3] },
    lines: [{ at: 0.5, text: '"You\'re good. I was good too, once. Look where it got me."' }],
    desc: 'Riposte Stance: melee attacks against him are countered and halved. Use magic, ranged attacks, or wait it out.' },
  harpy: { name: 'Harpy', icon: '🦅', hp: 30, ac: 14, hit: 6, dmg: [1, 6, 3], xp: 55, gold: 9, traits: ['flying'],
    desc: 'Flying: 30% chance to dodge melee attacks. Ranged and magic always reach it.' },
  lava_hound: { name: 'Lava Hound', icon: '🐕‍🦺', hp: 44, ac: 14, hit: 6, dmg: [2, 6, 2], xp: 70, gold: 10, traits: ['pack'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    desc: 'Pack hunter that resists magic.' },

  // ---- Chapter 5: Sunken Library ----
  specter: { name: 'Drowned Scholar', icon: '👻', hp: 40, ac: 14, hit: 7, dmg: [1, 8, 3], xp: 80, gold: 12, traits: ['undead', 'flying'], resist: ['phys'], weak: ['magic'],
    desc: 'Undead. Resists physical, weak to magic, and floats out of reach of melee.' },
  tome: { name: 'Animated Tome', icon: '📚', hp: 32, ac: 12, hit: 6, dmg: [1, 6, 2], xp: 70, gold: 14, resist: ['magic'], weak: ['phys'],
    moves: [{ type: 'attack', w: 1 }, { type: 'buff', w: 1, amount: 2 }],
    special: { name: 'Paper Storm', every: 2, dmg: [1, 8, 2] },
    desc: 'Paper Storm every 2 turns. Resists magic, weak to physical (it\'s paper).' },
  archivist: { name: 'Archivist Veyl', icon: '💀', hp: 180, ac: 15, hit: 8, dmg: [2, 8, 3], xp: 480, gold: 90, elite: true, traits: ['undead'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }, { type: 'heal', w: 1, dmg: [3, 6, 4] }],
    special: { name: 'Forbidden Word', every: 3, dmg: [3, 6, 3], drainFocus: true },
    phase: { at: 0.5, summon: ['specter', 'specter'], text: '💀 "SILENCE IN THE ARCHIVE!" Two drowned scholars rise from the ink.' },
    lines: [{ at: 1, text: '"You are overdue. Three hundred years overdue. The fine is… your life."' }, { at: 0.25, text: '"Forty-seven… I wrote down… all forty-seven…"' }],
    desc: 'Undead lich. Resists magic. Forbidden Word drains your Focus.' },

  // ---- Chapter 6: Frozen Peaks ----
  yeti: { name: 'Yeti', icon: '🦍', hp: 64, ac: 13, hit: 7, dmg: [2, 6, 3], xp: 120, gold: 15, traits: ['enrage'], weak: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }],
    desc: 'Enrages at half HP. Weak to fire… well, magic.' },
  ice_wraith: { name: 'Ice Wraith', icon: '🥶', hp: 42, ac: 15, hit: 7, dmg: [1, 8, 3], xp: 100, gold: 14, traits: ['evasive', 'undead'], resist: ['magic'],
    moves: [{ type: 'attack', w: 2 }, { type: 'siphon', w: 1 }],
    desc: 'Evasive (25% dodge). Resists magic. Siphons life.' },
  wyvern: { name: 'Storm Wyvern', icon: '🐉', hp: 160, ac: 15, hit: 8, dmg: [2, 8, 3], xp: 450, gold: 70, elite: true, resist: ['magic'], traits: ['flying'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    special: { name: 'Storm Breath', every: 3, dmg: [2, 8, 3], drainFocus: true },
    desc: 'Flying. Resists magic. Storm Breath hits everyone and drains your Focus. Spend it before then!' },

  // ---- Chapter 7: Sylvaris ----
  treant: { name: 'Blighted Treant', icon: '🌳', hp: 80, ac: 14, hit: 7, dmg: [2, 6, 3], xp: 140, gold: 16, traits: ['regen'], weak: ['magic'],
    moves: [{ type: 'attack', w: 2 }, { type: 'heavy', w: 1 }, { type: 'guard', w: 1 }],
    desc: 'Regenerates 8% HP every turn. Weak to magic. Burn and poison help.' },
  elf_assassin: { name: 'Elven Assassin', icon: '🧝‍♂️', hp: 46, ac: 16, hit: 8, dmg: [1, 8, 4], xp: 110, gold: 20, traits: ['evasive'],
    moves: [{ type: 'attack', w: 2 }, { type: 'heavy', w: 2 }],
    desc: 'Evasive (25% dodge) and hits hard.' },
  sylas: { name: 'Sylas, the Queen\'s Champion', icon: '🏹', hp: 200, ac: 16, hit: 9, dmg: [2, 8, 4], xp: 600, gold: 100, elite: true,
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }],
    special: { name: 'Moonfall Volley', every: 3, dmg: [3, 6, 3] },
    lines: [{ at: 1, text: '"The Queen will see you. Whether you\'re alive for it is up to you."' }, { at: 0.4, text: '"…You fight for them. Not for her. I see it now."' }],
    desc: 'The finest archer in Sylvaris. Moonfall Volley hits everyone.' },

  // ---- Chapter 8: Grey Wastes ----
  ghoul: { name: 'Ghoul', icon: '🧟', hp: 58, ac: 13, hit: 8, dmg: [2, 6, 3], xp: 130, gold: 14, traits: ['undead'], weak: ['magic'],
    moves: [{ type: 'attack', w: 2 }, { type: 'siphon', w: 1 }],
    desc: 'Undead. Siphons life. Weak to magic.' },
  chaos_beast: { name: 'Chaos Beast', icon: '🦠', hp: 66, ac: 14, hit: 8, dmg: [2, 8, 2], xp: 150, gold: 18, traits: ['enrage'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }] },
  morr: { name: 'General Morr, the Oathbound', icon: '☠️', hp: 240, ac: 17, hit: 9, dmg: [2, 10, 4], xp: 750, gold: 120, elite: true, traits: ['undead'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }, { type: 'buff', w: 1, amount: 2 }],
    special: { name: 'Grave Wave', every: 3, dmg: [3, 8, 3] },
    phase: { at: 0.5, summon: ['ghoul', 'ghoul'], text: '☠️ "Rise, my soldiers. One last march." The dead claw up out of the grey earth.' },
    lines: [{ at: 1, text: '"I swore an oath three hundred years ago. To protect him. I am still keeping it."' }, { at: 0.3, text: '"Are you… here to kill him? Or to save him?"' }],
    desc: 'Undead general. Summons ghouls at half HP.' },

  // ---- Chapter 9: Citadel Gates ----
  gargoyle: { name: 'Gargoyle', icon: '🗿', hp: 80, ac: 16, hit: 8, dmg: [1, 10, 4], xp: 160, gold: 20, resist: ['phys'], weak: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'guard', w: 2 }],
    desc: 'Stone skin: resists physical, weak to magic. Guards often.' },
  imp: { name: 'Imp', icon: '👿', hp: 36, ac: 14, hit: 7, dmg: [1, 8, 3], xp: 80, gold: 10, resist: ['magic'], weak: ['phys'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    desc: 'Resists magic, weak to physical.' },
  warden_sun: { name: 'Sun Warden', icon: '🌞', hp: 170, ac: 16, hit: 9, dmg: [2, 8, 4], xp: 600, gold: 80, elite: true, traits: ['twin'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    special: { name: 'Solar Flare', every: 3, dmg: [3, 6, 4] },
    lines: [{ at: 1, text: '"We are the gate. We have always been the gate."' }],
    desc: 'Twin: if the Moon Warden falls, the Sun rages (+5 damage, heals 25%). Resists magic.' },
  warden_moon: { name: 'Moon Warden', icon: '🌙', hp: 170, ac: 16, hit: 9, dmg: [2, 8, 4], xp: 600, gold: 80, elite: true, traits: ['twin'], resist: ['phys'],
    moves: [{ type: 'attack', w: 2 }, { type: 'heal', w: 1, dmg: [3, 8, 4] }],
    special: { name: 'Lunar Tide', every: 3, dmg: [2, 8, 4], drainFocus: true },
    desc: 'Twin: if the Sun Warden falls, the Moon rages. Resists physical. Heals its twin.' },

  // ---- The Sunless Sea ----
  sahuagin: { name: 'Sahuagin Raider', icon: '🧜‍♂️', hp: 40, ac: 14, hit: 7, dmg: [1, 8, 3], xp: 75, gold: 14, traits: ['pack'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    desc: 'Sea raiders that hunt in packs (+2 damage per other Sahuagin).' },
  sea_witch: { name: 'Sea Witch', icon: '🧙‍♀️', hp: 34, ac: 13, hit: 6, dmg: [1, 6, 2], xp: 85, gold: 20, weak: ['phys'],
    moves: [{ type: 'attack', w: 1 }, { type: 'heal', w: 2, dmg: [2, 6, 3] }, { type: 'buff', w: 1, amount: 2 }],
    special: { name: 'Riptide Curse', every: 3, dmg: [2, 6, 2], drainFocus: true },
    desc: 'Heals and empowers her allies. Her Riptide Curse drains your Focus.' },
  tentacle: { name: 'Kraken Tentacle', icon: '🦑', hp: 45, ac: 12, hit: 7, dmg: [1, 10, 3], xp: 40, gold: 0, traits: ['shard'],
    moves: [{ type: 'attack', w: 2 }, { type: 'empower', w: 1, dmg: [2, 6, 2] }],
    desc: 'While a tentacle lives, the Kraken takes half damage.' },
  kraken: { name: 'The Kraken of the Sunless Sea', icon: '🐙', hp: 190, ac: 15, hit: 8, dmg: [2, 8, 4], xp: 520, gold: 110, elite: true, traits: ['shielded'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }],
    special: { name: 'Ink Maelstrom', every: 3, dmg: [3, 6, 3], drainFocus: true },
    phase: { at: 0.5, summon: ['tentacle'], text: '🐙 The sea boils. Another tentacle bursts up through the deck!' },
    lines: [{ at: 1, text: '*A voice like a sinking ship echoes in your skull:* "TURN… BACK… SHE… COMMANDS… IT."' }, { at: 0.3, text: '"…free… me…"' }],
    desc: 'Shielded by its tentacles: cut them off first!' },

  // ---- Gearhold ----
  clockwork: { name: 'Clockwork Soldier', icon: '🦾', hp: 52, ac: 16, hit: 7, dmg: [1, 10, 3], xp: 95, gold: 18, traits: ['construct'], resist: ['phys'], weak: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'guard', w: 1 }],
    desc: 'Construct: immune to Poison and Burn. Resists physical, weak to magic (lightning in the gears).' },
  steam_golem: { name: 'Steam Golem', icon: '🚂', hp: 90, ac: 15, hit: 7, dmg: [2, 8, 3], xp: 150, gold: 25, traits: ['construct', 'enrage'],
    moves: [{ type: 'attack', w: 2 }, { type: 'heavy', w: 2 }],
    special: { name: 'Steam Vent', every: 3, dmg: [2, 6, 3] },
    desc: 'Construct. Vents scalding steam on everyone every 3 turns, and overheats (enrages) at half HP.' },
  chancellor: { name: 'The Iron Chancellor', icon: '🎩', hp: 220, ac: 17, hit: 9, dmg: [2, 8, 4], xp: 650, gold: 140, elite: true, traits: ['construct'], resist: ['phys'],
    moves: [{ type: 'attack', w: 3 }, { type: 'guard', w: 1 }, { type: 'buff', w: 1, amount: 3 }],
    special: { name: 'Efficiency Protocol', every: 3, dmg: [3, 8, 3] },
    phase: { at: 0.5, summon: ['clockwork', 'clockwork'], text: '🎩 "INEFFICIENT. DEPLOYING REDUNDANCIES." Two soldiers march out of the walls.' },
    lines: [{ at: 1, text: '"CITIZEN. YOUR EXISTENCE IS 34% INEFFICIENT. PLEASE HOLD STILL FOR OPTIMIZATION."' }, { at: 0.3, text: '"PROTECT… THE CITY… THAT WAS… MY ONLY… ORDER…"' }],
    desc: 'Construct. Resists physical. Calls in reinforcements at half HP.' },

  // ---- The Dragon's Spine ----
  drake: { name: 'Fire Drake', icon: '🦎', hp: 62, ac: 15, hit: 8, dmg: [2, 6, 3], xp: 130, gold: 18, resist: ['magic'], traits: ['flying'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    special: { name: 'Flame Spit', every: 3, dmg: [2, 6, 2] },
    desc: 'Flying. Resists magic.' },
  cultist: { name: 'Dragon Cultist', icon: '🧛', hp: 46, ac: 14, hit: 8, dmg: [1, 8, 3], xp: 110, gold: 22, weak: ['phys'],
    moves: [{ type: 'attack', w: 1 }, { type: 'buff', w: 2, amount: 3 }, { type: 'heal', w: 1, dmg: [2, 8, 2] }],
    desc: 'Chants to empower the dragons around it. Kill it first.' },
  vaelstrix: { name: 'Vaelstrix, the Elder Dragon', icon: '🐉', hp: 280, ac: 17, hit: 10, dmg: [2, 10, 5], xp: 800, gold: 160, elite: true, traits: ['flying'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }],
    special: { name: 'Elder Flame', every: 3, dmg: [4, 6, 4], drainFocus: true },
    lines: [{ at: 1, text: '"Little hero. I watched the first one arrive, three hundred years ago. Show me you are different."' }, { at: 0.35, text: '"…Yes. Yes, you are. Enough."' }],
    desc: 'The oldest living thing in Aerthal. Flying, resists magic. This is a test, not a grudge.' },

  // ---- The Dreaming Desert ----
  scarab: { name: 'Scarab Swarm', icon: '🪲', hp: 40, ac: 13, hit: 8, dmg: [2, 4, 3], xp: 90, gold: 14, traits: ['split', 'evasive'], split: 'scarablet',
    desc: 'Evasive. Splits into smaller swarms when defeated.' },
  scarablet: { name: 'Scarab', icon: '🐞', hp: 14, ac: 12, hit: 7, dmg: [1, 6, 2], xp: 15, gold: 3 },
  mummy: { name: 'Temple Mummy', icon: '🤕', hp: 80, ac: 14, hit: 8, dmg: [2, 6, 4], xp: 160, gold: 24, traits: ['undead', 'regen'], weak: ['magic'],
    moves: [{ type: 'attack', w: 2 }, { type: 'siphon', w: 1 }],
    desc: 'Undead. Regenerates. Weak to magic, and Holy Smite hits it twice as hard.' },
  sand_wurm: { name: 'The Sand Wurm', icon: '🪱', hp: 300, ac: 15, hit: 10, dmg: [3, 6, 5], xp: 900, gold: 170, elite: true, traits: ['enrage'],
    moves: [{ type: 'attack', w: 2 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }],
    special: { name: 'Swallow the Sky', every: 3, dmg: [3, 8, 4] },
    phase: { at: 0.5, summon: ['scarab', 'scarab'], text: '🪱 The wurm vomits up a nest of scarabs!' },
    lines: [{ at: 1, text: '*The ground opens. Then the ground keeps opening. Then it has teeth.*' }],
    desc: 'Enormous. Enrages at half HP and spits out scarabs.' },

  // ---- The Shattered Heaven ----
  sentinel: { name: 'Prayer Sentinel', icon: '😇', hp: 80, ac: 17, hit: 9, dmg: [2, 8, 3], xp: 170, gold: 26, traits: ['flying'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'guard', w: 1 }],
    desc: 'An angel made of old prayers. Flying, resists magic.' },
  choir: { name: 'Cherub Choir', icon: '🎶', hp: 55, ac: 14, hit: 8, dmg: [1, 8, 3], xp: 140, gold: 22, weak: ['phys'],
    moves: [{ type: 'heal', w: 2, dmg: [3, 6, 4] }, { type: 'buff', w: 2, amount: 3 }],
    special: { name: 'Hymn of Ruin', every: 2, dmg: [2, 6, 3] },
    desc: 'Heals and empowers the angels, and sings a damaging hymn every 2 turns. Weak to physical.' },
  seraphiel: { name: 'Seraphiel, the First Prayer', icon: '👼', hp: 320, ac: 18, hit: 11, dmg: [2, 10, 5], xp: 1100, gold: 200, elite: true, traits: ['flying'], resist: ['magic'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }, { type: 'heal', w: 1, dmg: [4, 8, 6] }],
    special: { name: 'Judgement Light', every: 3, dmg: [4, 6, 5] },
    lines: [{ at: 1, text: '"I am the first prayer ever spoken to her. I was told to stop anyone who comes too close to the truth."' }, { at: 0.3, text: '"…Then perhaps the truth deserves to be reached."' }],
    desc: 'The Goddess\'s first angel. Flying, resists magic, heals herself.' },

  // ---- Final: Anderlan ----
  chaos_spawn: { name: 'Chaos Spawn', icon: '🦠', hp: 50, ac: 13, hit: 8, dmg: [1, 8, 3], xp: 0, gold: 0,
    moves: [{ type: 'attack', w: 1 }] },
  portal_shard: { name: 'Portal Shard', icon: '🔷', hp: 70, ac: 13, hit: 0, dmg: [0, 0, 0], xp: 0, gold: 0, traits: ['shard'],
    moves: [{ type: 'empower', w: 1, dmg: [2, 6, 3] }],
    desc: 'While any shard survives, Anderlan takes half damage. Shards heal him every turn.' },
  anderlan1: { name: 'Anderlan, The Bringer of Chaos', icon: '😈', hp: 280, ac: 17, hit: 10, dmg: [2, 10, 4], xp: 0, gold: 0, boss: true, form: 1,
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 2 }, { type: 'guard', w: 1 }],
    special: { name: 'Abyssal Flame', every: 3, dmg: [3, 8, 3] },
    phase: { at: 0.5, summon: ['imp', 'imp'], text: '😈 "ENOUGH! Servants, to me!" Anderlan tears open a rift and two imps crawl out!' },
    lines: [
      { at: 0.75, text: '"Not bad. The last one cried at this point. Then again, so did I, once."' },
      { at: 0.3, text: '"Why do you fight for HER? She sent you here to die, like all the rest of us!"' },
    ] },
  anderlan2: { name: 'Anderlan, Chaos Unbound', icon: '🐲', hp: 320, ac: 16, hit: 10, dmg: [2, 8, 4], attacks: 2, xp: 0, gold: 0, boss: true, form: 2, traits: ['enrage'],
    moves: [{ type: 'attack', w: 3 }, { type: 'heavy', w: 1 }],
    special: { name: 'Chaos Roar', every: 3, dmg: [3, 8, 2], drainFocus: true },
    phase: { at: 0.5, summon: ['chaos_spawn', 'chaos_spawn'], text: '🐲 The beast vomits violet sludge. Two Chaos Spawn crawl out of it, shrieking!' },
    lines: [
      { at: 1, text: '"RRRAAAGH! TOO LONG! I\'VE WAITED TOO LONG!"' },
      { at: 0.7, text: '"I had a NAME there! A tiny apartment! A cat! What was the cat\'s name?! WHAT WAS ITS NAME?!"' },
      { at: 0.25, text: '"Make it stop… make the waiting stop…"' },
    ] },
  anderlan3: { name: 'Anderlan, Heart of the Portal', icon: '🌀', hp: 300, ac: 17, hit: 10, dmg: [2, 10, 4], xp: 0, gold: 0, boss: true, form: 3, final: true,
    traits: ['shielded'],
    moves: [{ type: 'attack', w: 3 }, { type: 'siphon', w: 2 }],
    special: { name: 'Void Collapse', every: 4, dmg: [4, 8, 6] },
    lines: [
      { at: 1, text: '"Just one more season… one more, and I can go home…"' },
      { at: 0.66, text: '"If you break me, the portal stabilizes and shrinks. One seat. Maybe two. Do you understand what you\'re choosing?"' },
      { at: 0.33, text: '"Please. I just want to go home."' },
      { at: 0.1, text: '"…Mochi. The cat\'s name was Mochi. …Thank you."' },
    ] },
};

/* Allies you made along the way help in Anderlan's first form. Each entry
 * checks one story flag; matching ones chip off boss HP before the fight. */
const BOSS_SUPPORT = [
  { flag: 'redfin', value: 'allied', preDamage: 0.06, text: '🦈 Cannon fire from the bay! Captain Redfin\'s ship opens up on the citadel: "That\'s for the blockade, ye overgrown squid!"' },
  { flag: 'queen', value: 'ally', preDamage: 0.06, text: '🌙 A thousand elven arrows darken the sky. Queen Aelindra keeps her word.' },
  { flag: 'morr', value: 'promise', preDamage: 0.06, text: '☠️ A ghostly knight steps between you and Anderlan for one heartbeat. "Master. Please. Let them help you."' },
  { flag: 'tomas', value: 'joined', preDamage: 0.04, text: '👴 Old Man Tomas bellows the war cry of a party that fell sixty years ago.' },
  { flag: 'kraken', value: 'freed', preDamage: 0.05, text: '🐙 The citadel\'s moat erupts. A familiar, enormous tentacle wraps around a tower and squeezes. "…FREE…"' },
  { flag: 'gearhold', value: 'reprogrammed', preDamage: 0.05, text: '🎩 A brass army marches through the gate. The Iron Chancellor: "PROTECTION PROTOCOL: YOU."' },
  { flag: 'vaelstrix', value: 'ally', preDamage: 0.06, text: '🐉 The roof tears away. Vaelstrix breathes fire across the throne room, then winks at you.' },
  { flag: 'seraphiel', value: 'ally', preDamage: 0.06, text: '👼 Seraphiel descends in a column of light. "The first prayer has been answered. It was you."' },
];
const BOSS_SUPPORT_CAP = 0.3; // allies can take off at most this share of Anderlan's first form
