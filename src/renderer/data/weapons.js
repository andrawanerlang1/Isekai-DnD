'use strict';
/* ---------------------------------- Weapons ---------------------------------
 * 12 weapons. stat: the stat that adds to hit and damage ('AC' = your Armor
 * Class drives it). growth: stat raised on level-up (defaults to stat).
 * Optional traits: critMult (crit dice multiplier, default 2) · pierce (basic
 * attacks also hit a second enemy for 50%) · holy (×2 vs undead) · splash
 * (basic attacks also hit one random other enemy for the base dice) · ranged.
 * Each weapon has two arts that cost Focus (⚡). art.use(B) — see game.js.
 * --------------------------------------------------------------------------- */
const WEAPONS = {
  sword: {
    id: 'sword', name: 'Sword', icon: '⚔️', stat: 'STR', dmgType: 'phys',
    dice: [1, 10], attacks: 1, hitBonus: 2, acBonus: 1, critBonus: 1, hpBonus: 8,
    blurb: 'The hero\'s classic. 1d10 + STR, +2 to hit, crits on 19–20. +1 AC, +8 max HP.',
    arts: [
      { id: 'cleave', name: 'Crescent Cleave', cost: 3, aoe: true, desc: 'A full weapon attack against EVERY enemy.',
        use(B) { B.log('🌐 Your blade sweeps through <b>ALL</b> enemies!'); B.enemies.slice().forEach((e) => B.strike(e, { label: 'Cleave' })); } },
      { id: 'riposte', name: 'Riposte Stance', cost: 2, desc: 'Until your next turn: +3 AC and you counter-attack everyone who attacks you.',
        use(B) { B.buff('riposte', 1); B.log('↩️ You settle into a counter stance.'); } },
    ],
  },
  dagger: {
    id: 'dagger', name: 'Twin Daggers', icon: '🗡️', stat: 'DEX', dmgType: 'phys',
    dice: [1, 6], attacks: 2, hitBonus: 0, acBonus: 1, critBonus: 2, hpBonus: 0,
    blurb: 'Two strikes per turn (1d6 + DEX each). Crits on 18–20. +1 AC.',
    arts: [
      { id: 'backstab', name: 'Backstab', cost: 3, desc: 'Guaranteed critical with triple dice. +50% if the target is NOT aiming at you (flanking).',
        use(B) { const t = B.target; const flank = B.flanking(t); if (flank) B.log('🗡️ Flanking!'); B.strike(t, { forceCrit: true, diceMult: 1.5, label: 'Backstab', dmgMult: flank ? 1.5 : 1 }); } },
      { id: 'toxic', name: 'Toxic Blade', cost: 2, desc: 'A strike that applies 4 Poison (+1 per 3 levels).',
        use(B) { const t = B.target; if (B.strike(t, { label: 'Toxic Blade' })) B.poison(t, 4 + Math.floor(B.player.level / 3)); } },
    ],
  },
  staff: {
    id: 'staff', name: 'Staff', icon: '🪄', stat: 'INT', dmgType: 'magic', ranged: true,
    dice: [1, 8], attacks: 1, hitBonus: 2, acBonus: 0, critBonus: 0, hpBonus: 0,
    blurb: 'Ranged magic bolts: 1d8 + INT, +2 to hit. Never triggers counters.',
    arts: [
      { id: 'fireball', name: 'Fireball', cost: 4, aoe: true, desc: '2d6 + INT magic to ALL enemies (+1d6 per 3 levels) and Burn for 2 turns.',
        use(B) { const ts = B.enemies; B.hitAll(() => B.roll(2 + Math.floor(B.player.level / 3), 6) + Math.max(0, B.mod('INT')), 'Fireball', { type: 'magic' }); ts.forEach((e) => B.burn(e, 2, [1, 6])); } },
      { id: 'frost', name: 'Frost Lance', cost: 2, desc: '2d8 + INT magic. Freezes a normal enemy. Elites and bosses become Vulnerable instead.',
        use(B) { const t = B.target; B.hit(t, B.roll(2, 8) + Math.max(0, B.mod('INT')) + B.lvBonus, 'Frost Lance', { type: 'magic' }); if (t.hp > 0) { if (t.boss || t.elite) B.vuln(t, 2); else B.freeze(t, 1); } } },
    ],
  },
  shield: {
    id: 'shield', name: 'Sword & Shield', icon: '🛡️', stat: 'STR', dmgType: 'phys',
    dice: [1, 8], attacks: 1, hitBonus: 0, acBonus: 4, critBonus: 0, hpBonus: 15,
    blurb: 'A walking fortress: +4 AC, +15 max HP. Strike for 1d8 + STR.',
    arts: [
      { id: 'bash', name: 'Shield Bash', cost: 3, desc: '2d6 + STR and Stun. Bosses resist stuns for a while afterwards.',
        use(B) { const t = B.target; B.hit(t, B.roll(2, 6) + Math.max(0, B.mod('STR')) + B.lvBonus, 'Shield Bash', { type: 'phys' }); if (t.hp > 0) B.stun(t, 1); } },
      { id: 'bulwark', name: 'Bulwark', cost: 2, desc: 'Until your next turn: every single-target enemy attack is redirected to you, and you take 30% less damage.',
        use(B) { B.buff('bulwark', 1); B.log('🛡 You plant your shield. Every single-target attack this round comes to you.'); } },
    ],
  },
  greataxe: {
    id: 'greataxe', name: 'Greataxe', icon: '🪓', stat: 'STR', dmgType: 'phys', critMult: 3,
    dice: [2, 6], attacks: 1, hitBonus: -1, acBonus: 0, critBonus: 0, hpBonus: 10,
    blurb: 'Huge and slow: 2d6 + STR, −1 to hit, but crits deal TRIPLE dice. +10 max HP.',
    arts: [
      { id: 'rampage', name: 'Rampage', cost: 3, aoe: true, desc: 'Swing at EVERY enemy (80% damage) and make them all Bleed (3 Poison).',
        use(B) { B.log('🌐 You spin like a blender with anger issues!'); B.enemies.slice().forEach((e) => { if (B.strike(e, { label: 'Rampage', dmgMult: 0.8 })) B.poison(e, 3); }); } },
      { id: 'headsman', name: 'Headsman\'s Chop', cost: 3, desc: 'A ×1.5 strike. A normal or elite enemy left below 25% HP is beheaded on the spot.',
        use(B) { const t = B.target; B.strike(t, { label: 'Headsman\'s Chop', dmgMult: 1.5 }); if (t.hp > 0 && !t.boss && t.hp <= t.maxHp * 0.25) B.hit(t, t.hp, 'Beheaded', { raw: true }); } },
    ],
  },
  spear: {
    id: 'spear', name: 'Dragon Spear', icon: '🔱', stat: 'DEX', dmgType: 'phys', pierce: true,
    dice: [1, 10], attacks: 1, hitBonus: 1, acBonus: 1, critBonus: 0, hpBonus: 5,
    blurb: 'Long reach: 1d10 + DEX, and every attack pierces into a second enemy for 50%. +1 AC.',
    arts: [
      { id: 'impale', name: 'Impale', cost: 3, desc: 'A ×1.4 strike that pins the target: Vulnerable for 3 turns.',
        use(B) { const t = B.target; if (B.strike(t, { label: 'Impale', dmgMult: 1.4 })) B.vuln(t, 3); } },
      { id: 'phalanx', name: 'Phalanx', cost: 2, desc: 'Plant the spear: your whole party gets +4 AC for one round, and you counter anyone who attacks you.',
        use(B) { B.buff('fortress', 1); B.buff('riposte', 1); B.log('🔱 You plant your spear. Nothing gets past without paying.'); } },
    ],
  },
  bow: {
    id: 'bow', name: 'Longbow', icon: '🏹', stat: 'DEX', dmgType: 'phys', ranged: true,
    dice: [1, 8], attacks: 1, hitBonus: 3, acBonus: 0, critBonus: 1, hpBonus: 0,
    blurb: 'Ranged: 1d8 + DEX, +3 to hit, crits on 19–20. Never triggers counters, never dodged by flyers.',
    arts: [
      { id: 'volley', name: 'Arrow Volley', cost: 3, aoe: true, desc: 'Rain arrows on EVERY enemy (70% damage each).',
        use(B) { B.log('🌐 Arrows blot out the sky!'); B.enemies.slice().forEach((e) => B.strike(e, { label: 'Volley', dmgMult: 0.7 })); } },
      { id: 'snipe', name: 'Snipe', cost: 2, desc: 'An aimed shot that never misses and deals ×1.8 damage.',
        use(B) { B.strike(B.target, { label: 'Snipe', autoHit: true, dmgMult: 1.8 }); } },
    ],
  },
  grimoire: {
    id: 'grimoire', name: 'Grimoire', icon: '📖', stat: 'INT', dmgType: 'magic', ranged: true, splash: true,
    dice: [1, 6], attacks: 1, hitBonus: 2, acBonus: 0, critBonus: 0, hpBonus: 0,
    blurb: 'Ranged magic: 1d6 + INT, and every attack also zaps a random other enemy.',
    arts: [
      { id: 'missiles', name: 'Arcane Missiles', cost: 3, desc: '5 missiles that never miss, each 1d8 + half INT to a random enemy.',
        use(B) { for (let i = 0; i < 5; i++) { const es = B.enemies; if (!es.length) break; B.hit(es[Math.floor(Math.random() * es.length)], B.roll(1, 8) + Math.max(0, Math.floor(B.mod('INT') / 2)), 'Arcane Missile', { type: 'magic' }); } } },
      { id: 'curse', name: 'Black Curse', cost: 2, desc: '2d6 magic, and the target is Weakened and Vulnerable for 3 turns.',
        use(B) { const t = B.target; B.hit(t, B.roll(2, 6), 'Black Curse', { type: 'magic' }); B.weaken(t, 3); B.vuln(t, 3); } },
    ],
  },
  mace: {
    id: 'mace', name: 'Holy Mace', icon: '🔨', stat: 'CON', dmgType: 'magic', holy: true,
    dice: [1, 8], attacks: 1, hitBonus: 1, acBonus: 1, critBonus: 0, hpBonus: 12,
    blurb: 'A cleric\'s weapon that scales with CON. 1d8 + CON holy damage, ×2 vs undead. +12 max HP.',
    arts: [
      { id: 'smite', name: 'Smite', cost: 3, desc: 'A ×1.6 holy strike. Undead are also Stunned.',
        use(B) { const t = B.target; if (B.strike(t, { label: 'Smite', dmgMult: 1.6 }) && t.hp > 0 && (t.traits || []).includes('undead')) B.stun(t, 1); } },
      { id: 'bless', name: 'Blessing', cost: 2, desc: 'Heal ALL allies for 2d6 + CON + level.',
        use(B) { B.healAll(B.roll(2, 6) + Math.max(0, B.mod('CON')) + B.player.level, 'Blessing'); } },
    ],
  },
  fists: {
    id: 'fists', name: 'Iron Fists', icon: '👊', stat: 'CON', dmgType: 'phys',
    dice: [1, 4], attacks: 3, hitBonus: 1, acBonus: 2, critBonus: 1, hpBonus: 18,
    blurb: 'Punch three times per turn (1d4 + CON each). Your body is the weapon: +2 AC, +18 max HP.',
    arts: [
      { id: 'hundred', name: 'Hundred-Fist Rush', cost: 3, desc: '6 punches at 60% damage. Each one builds combos.',
        use(B) { for (let i = 0; i < 6; i++) B.strike(B.target, { label: `Rush ${i + 1}`, dmgMult: 0.6 }); } },
      { id: 'ironbody', name: 'Iron Body', cost: 2, desc: 'Until your next turn you take half damage. Gain 2 Focus.',
        use(B) { B.buff('ironbody', 1); B.focus(2); B.log('👊 Your skin hardens like iron.'); } },
    ],
  },
  aegis: {
    id: 'aegis', name: 'Aegis Hammer', icon: '🔰', stat: 'AC', growth: 'CON', dmgType: 'phys',
    dice: [1, 8], attacks: 1, hitBonus: 0, acBonus: 3, critBonus: 0, hpBonus: 12,
    blurb: 'Your Armor Class IS your power: 1d8 + (AC−10)/2. +3 AC, +12 max HP. Levels raise CON.',
    arts: [
      { id: 'slam', name: 'Aegis Slam', cost: 3, desc: 'Deal 2d6 + your full AC as damage. Stuns normal enemies.',
        use(B) { const t = B.target; B.hit(t, B.roll(2, 6) + B.ac, 'Aegis Slam', { type: 'phys' }); if (t.hp > 0 && !t.boss && !t.elite) B.stun(t, 1); } },
      { id: 'fortress', name: 'Living Fortress', cost: 2, desc: 'Your whole party gets +4 AC for the next 2 enemy rounds.',
        use(B) { B.buff('fortress', 2); B.log('🔰 A wall of golden light rises in front of your party.'); } },
    ],
  },
  dice: {
    id: 'dice', name: 'Gambler\'s Dice', icon: '🎲', stat: 'LUK', dmgType: 'magic', ranged: true,
    dice: [1, 20], attacks: 1, hitBonus: 0, acBonus: 0, critBonus: 2, hpBonus: 0,
    blurb: 'Fate as a weapon: 1d20 + LUK magic damage, crits on 18–20. Wildly swingy. Ranged.',
    arts: [
      { id: 'jackpot', name: 'Jackpot', cost: 3, desc: 'Roll a d20. 1–5: a sad 1 damage. 6–15: ×2 strike. 16–19: ×2.5 strike on EVERY enemy. 20: a ×5 critical.',
        use(B) {
          const r = B.roll(1, 20); B.log(`🎲 The dice show <b>${r}</b>!`);
          if (r <= 5) B.hit(B.target, 1, 'Jackpot (bust)', { raw: true });
          else if (r <= 15) B.strike(B.target, { label: 'Jackpot', autoHit: true, dmgMult: 2 });
          else if (r <= 19) B.enemies.slice().forEach((e) => B.strike(e, { label: 'JACKPOT', autoHit: true, dmgMult: 2.5 }));
          else B.strike(B.target, { label: '✨777✨', forceCrit: true, dmgMult: 5 });
        } },
      { id: 'lucky7', name: 'Lucky Seven', cost: 2, desc: 'Deal 7 × (LUK modifier + 1) true damage. Never misses, ignores everything.',
        use(B) { B.hit(B.target, 7 * (Math.max(0, B.mod('LUK')) + 1), 'Lucky Seven', { raw: true }); } },
    ],
  },

  // ---- Legendary weapons: God Mode only (shown locked in normal mode) ----
  excalibur: {
    id: 'excalibur', legendary: true, name: 'Excalibur', icon: '🌟', stat: 'STR', dmgType: 'magic', holy: true, fpRegen: 1,
    dice: [3, 8], attacks: 2, hitBonus: 5, acBonus: 4, critBonus: 2, hpBonus: 50,
    blurb: '⭐ LEGENDARY · The Paladin. The sword of promised victory: two 3d8 + STR holy strikes per turn, +5 to hit, +4 AC, +50 max HP, +1 Focus every turn.',
    arts: [
      { id: 'promised', name: 'Promised Victory', cost: 4, aoe: true, desc: 'A pillar of golden light: 10d10 holy damage to EVERY enemy (×1.5 against bosses).',
        use(B) { B.log('🌟 <b>EX—CALI—BUR!</b>'); B.hitAll((e) => B.roll(10, 10) * (e.boss ? 1.5 : 1), 'Promised Victory', { type: 'magic' }); } },
      { id: 'avalon', name: 'Avalon', cost: 3, oncePerBattle: true, desc: 'Once per battle: revive fallen companions, fully heal your whole party, and no one takes damage next enemy round.',
        use(B) { B.healAll(99999, 'Avalon', { revive: true }); B.buff('barrier', 1); B.log('🏝️ The everdistant utopia shields you.'); } },
      { id: 'caliburn', name: 'Caliburn', cost: 2, desc: 'The sword in the stone: a ×2.5 holy strike that ignores Guard, and your whole party gets +4 AC for 2 enemy rounds.',
        use(B) { B.strike(B.target, { label: 'Caliburn', dmgMult: 2.5, pierceGuard: true }); B.buff('fortress', 2); B.log('🗡️ The chosen blade rallies everyone behind it.'); } },
    ],
  },
  murasame: {
    id: 'murasame', legendary: true, name: 'Murasame', icon: '🌙', stat: 'DEX', dmgType: 'phys', critMult: 3, fpRegen: 1, critHeal: 0.3, evasion: 0.25,
    dice: [2, 8], attacks: 4, hitBonus: 4, acBonus: 4, critBonus: 5, hpBonus: 40,
    blurb: '⭐ LEGENDARY · The Duelist. The cursed blade that never rests: FOUR 2d8 + DEX strikes per turn, crits on 15–20 for TRIPLE dice. Every crit heals you for 30% of its damage, and you dodge 25% of attacks. +4 AC, +40 max HP, +1 Focus every turn.',
    arts: [
      { id: 'ten_thousand', name: 'Ten Thousand Cuts', cost: 4, desc: '12 strikes on random enemies. They never miss (and can still crit, healing you).',
        use(B) { for (let i = 0; i < 12; i++) { const es = B.enemies; if (!es.length) break; B.strike(es[Math.floor(Math.random() * es.length)], { label: 'Ten Thousand Cuts', autoHit: true, dmgMult: 0.75 }); } } },
      { id: 'iaido', name: 'Final Iaido', cost: 2, desc: 'One draw. A guaranteed critical for ×3 damage. Normal and elite enemies below 50% HP are cut in half.',
        use(B) { const t = B.target; B.strike(t, { label: 'Final Iaido', forceCrit: true, dmgMult: 3 }); if (t.hp > 0 && !t.boss && t.hp <= t.maxHp * 0.5) B.hit(t, t.hp, 'Cut in half', { raw: true }); } },
      { id: 'zanshin', name: 'Zanshin', cost: 3, desc: 'Perfect awareness: heal 30% of your max HP, and for 2 enemy rounds single-target attacks on you miss 60% of the time, while you counter anyone who swings.',
        use(B) { B.heal(B.player, Math.ceil(B.player.maxHp * 0.3), 'Zanshin'); B.buff('mirror', 2); B.buff('riposte', 1); B.log('🌙 You see every blade before it moves.'); } },
    ],
  },
  codex: {
    id: 'codex', legendary: true, name: 'Codex of Creation', icon: '📜', stat: 'INT', dmgType: 'magic', ranged: true, splash: true, fpRegen: 1, magicBoost: 0.3,
    dice: [4, 6], attacks: 2, hitBonus: 5, acBonus: 4, critBonus: 1, hpBonus: 45,
    blurb: '⭐ LEGENDARY · The Archmage. The book the world was written in: two 4d6 + INT ranged spells per turn that also hit a second enemy, and ALL your magic deals +30% damage. +4 AC, +45 max HP, +1 Focus every turn.',
    arts: [
      { id: 'big_bang', name: 'Big Bang', cost: 4, aoe: true, desc: '16d6 to EVERY enemy, and normal enemies are Stunned.',
        use(B) { const ts = B.enemies; B.log('💥 Let there be light. A LOT of light.'); B.hitAll(() => B.roll(16, 6), 'Big Bang'); ts.filter((e) => e.hp > 0 && !e.boss && !e.elite).forEach((e) => B.stun(e, 1)); } },
      { id: 'rewrite', name: 'Rewrite Reality', cost: 3, desc: 'Edit the page: every enemy is Weakened and Vulnerable for 3 turns, and non-boss enemies lose a third of their current HP.',
        use(B) { B.enemies.slice().forEach((e) => { B.weaken(e, 3); B.vuln(e, 3); if (!e.boss) B.hit(e, Math.ceil(e.hp / 3), 'Rewritten', { raw: true }); }); } },
      { id: 'erase', name: 'Erase the Last Page', cost: 3, desc: 'Undo the last few seconds: every enemy loses its next move (bosses resist), and your whole party heals 35% HP.',
        use(B) { B.log('📜 You tear out the last page. The world hiccups.'); B.enemies.forEach((e) => B.freeze(e, 1)); B.allies.forEach((a) => B.heal(a, Math.ceil(a.maxHp * 0.35), 'Erase the Last Page')); } },
    ],
  },

  // ---- EX weapons: MYTHICAL MODE only (shown locked everywhere else) ----
  truck_kun: {
    id: 'truck_kun', mythic: true, name: 'Truck-kun, the Isekai Engine', icon: '🚚', stat: 'STR', dmgType: 'phys', fpRegen: 3, critMult: 3,
    dice: [6, 12], attacks: 3, hitBonus: 20, acBonus: 10, critBonus: 4, hpBonus: 300,
    blurb: '🌌 EX · MYTHIC. The very truck that started it all, now on YOUR side. Three 6d12 + STR rams per turn, +20 to hit, +10 AC, +300 max HP, +3 Focus every turn. It has no brakes. It never needed brakes.',
    arts: [
      { id: 'honk', name: 'HONK OF CREATION', cost: 3, aoe: true, desc: 'A horn blast heard in every world at once: 30d10 to EVERY enemy. Normal enemies are Stunned, bosses are Weakened.',
        use(B) { const ts = B.enemies; B.log('🚚 <b>HOOOOOOOOOOOOOOOOOOONK.</b> Somewhere on Earth, every car alarm goes off at once.'); B.hitAll(() => B.roll(30, 10), 'HONK OF CREATION', { type: 'phys' }); ts.filter((e) => e.hp > 0).forEach((e) => (e.boss ? B.weaken(e, 3) : B.stun(e, 1))); } },
      { id: 'reverse_isekai', name: 'Reverse Isekai', cost: 4, desc: 'Hit every non-boss enemy so hard they get isekai\'d to Earth (gone, rewards kept). Bosses lose 40% of their current HP and get a strong feeling of déjà vu.',
        use(B) { B.log('🌀 The truck accelerates into a portal. Everyone on the other side is about to have a very confusing Monday.'); B.enemies.slice().forEach((e) => { if (!e.boss) B.hit(e, e.hp, 'Sent to Earth', { raw: true }); else B.hit(e, Math.ceil(e.hp * 0.4), 'Déjà vu', { raw: true }); }); } },
      { id: 'road_trip', name: 'Road Trip!', cost: 2, desc: 'Everyone piles into the truck: revive and fully heal the whole party, nobody takes damage for 2 enemy rounds, and +5 Focus.',
        use(B) { B.healAll(99999, 'Road Trip', { revive: true }); B.buff('barrier', 2); B.focus(5); B.log('🚚 Snacks are passed around. Someone puts on music. Hana sings along. The enemies wait awkwardly outside.'); } },
    ],
  },
  eternal_bun: {
    id: 'eternal_bun', mythic: true, name: 'The Eternal Melon Bun', icon: '🍈', stat: 'INT', dmgType: 'magic', ranged: true, splash: true, fpRegen: 3, magicBoost: 1,
    dice: [8, 8], attacks: 3, hitBonus: 20, acBonus: 10, critBonus: 3, hpBonus: 250,
    blurb: '🌌 EX · MYTHIC. The melon bun from the very first page, finally reaching its final form. Three 8d8 + INT bread-magic blasts per turn that splash a second enemy, magic ×2, +10 AC, +250 max HP, +3 Focus every turn.',
    arts: [
      { id: 'bread_rain', name: 'Rain of a Thousand Buns', cost: 3, aoe: true, desc: 'The sky opens and it rains melon buns. Hot ones. At terminal velocity. 40d6 magic to EVERY enemy.',
        use(B) { B.log('🍈 It is raining melon buns. Hallelujah. It is raining melon buns.'); B.hitAll(() => B.roll(40, 6), 'Rain of Buns', { type: 'magic' }); } },
      { id: 'carb_load', name: 'Carb Overload', cost: 2, desc: 'Everyone eats. Fully heal and revive the whole party, and for 3 turns you deal +60% damage (food coma pending).',
        use(B) { B.healAll(99999, 'Carb Overload', { revive: true }); B.buff('rage', 3); B.log('🍈 Your party eats so many melon buns they ascend to a higher plane of fullness.'); } },
      { id: 'breadification', name: 'Breadification', cost: 4, desc: 'Every non-boss enemy is turned into a melon bun (gone, rewards kept, delicious). Bosses become 50% bread: they lose half their current HP and are Vulnerable for 3 turns.',
        use(B) { B.log('✨ A crunchy cookie crust spreads across the battlefield…'); B.enemies.slice().forEach((e) => { if (!e.boss) B.hit(e, e.hp, 'Turned into bread', { raw: true }); else { B.hit(e, Math.ceil(e.hp * 0.5), 'Half bread', { raw: true }); B.vuln(e, 3); } }); } },
    ],
  },
  dev_keyboard: {
    id: 'dev_keyboard', mythic: true, name: 'The Creator\'s Keyboard', icon: '⌨️', stat: 'LUK', dmgType: 'magic', ranged: true, fpRegen: 3, critMult: 4,
    dice: [10, 10], attacks: 2, hitBonus: 25, acBonus: 12, critBonus: 6, hpBonus: 280,
    blurb: '🌌 EX · MYTHIC. The keyboard this world was typed on. Two 10d10 + LUK keystrokes per turn, crits on 14–20 for QUADRUPLE dice, +12 AC, +280 max HP, +3 Focus every turn. Some of the keys are sticky. That is how the bugs got in.',
    arts: [
      { id: 'delete_key', name: 'DELETE', cost: 3, desc: 'Select your target. Press Delete. Normal and elite enemies are removed from the game. Bosses lose 60% of their current HP and throw a confused error.',
        use(B) { const t = B.target; B.log('⌨️ <code>[DEL]</code>'); if (!t.boss) B.hit(t, t.hp, 'Deleted', { raw: true }); else { B.hit(t, Math.ceil(t.hp * 0.6), 'Partially deleted', { raw: true }); B.log(`💥 <code>Uncaught TypeError: ${t.name} is not defined</code>`); } } },
      { id: 'ctrl_z', name: 'Ctrl+Z', cost: 2, desc: 'Undo everything bad: revive and fully heal the party, reset ALL your cooldowns, and gain 8 Focus.',
        use(B) { B.healAll(99999, 'Ctrl+Z', { revive: true }); B.resetCooldowns(''); B.focus(8); B.log('↩️ Undo. Undo. Undo. Ahh, much better.'); } },
      { id: 'sudo_kill', name: 'sudo kill -9 *', cost: 5, aoe: true, desc: 'Administrator privileges: 99d10 TRUE damage to EVERY enemy. No resistance, no shield, no appeal.',
        use(B) { B.log('💻 <code>$ sudo kill -9 *</code><br>💻 <code>[sudo] password for hero: ********</code>'); B.hitAll(() => B.roll(99, 10), 'kill -9', { raw: true }); B.log('💻 <code>Process(es) terminated.</code>'); } },
    ],
  },
};

