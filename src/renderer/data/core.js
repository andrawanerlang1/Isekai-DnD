'use strict';
/* ==========================================================================
 * CORE DATA — constants, stats, weapons, OP skills, techniques, companions,
 * relics. Story lives in story.js, enemies in enemies.js, events in events.js.
 * ========================================================================== */

const STAT_KEYS = ['STR', 'DEX', 'CON', 'INT', 'LUK'];

const STAT_INFO = {
  STR: { name: 'Strength', desc: 'Sword & shield power, brute force' },
  DEX: { name: 'Dexterity', desc: 'Dagger power, Armor Class, agility' },
  CON: { name: 'Constitution', desc: 'Max HP and toughness' },
  INT: { name: 'Intelligence', desc: 'Staff power, knowledge' },
  LUK: { name: 'Luck', desc: 'Crit chance and fate itself' },
};

const ISEKAI_BONUS = 2;        // added to every 3d6 stat roll
const STAT_ROLLS = 10;         // how many times you may roll your stats
const STARTING_POTIONS = 3;
const STARTING_GOLD = 10;
const MAX_SKILL_REROLLS = 3;   // character-creation rerolls (cost −1 random stat)
const FATE_REROLL_COST = 0.10; // Wheel of Fate spins / EX upgrades cost this share of max HP
const EX_MAX_LEVEL = 5;
const EX_UNLOCK_CHAPTER = 4;   // EX-rank OP skills only appear from this chapter on
const MAX_PARTY = 3;           // companions, not counting you
const MAX_TECHNIQUES = 6;      // learned techniques you can carry
const MAX_TECH_LEVEL = 3;      // re-learning a known technique upgrades it up to this ★
const LEGENDARY_COMPANION_CHAPTER = 5;
const LEGENDARY_RELIC_CHAPTER = 6;
const RESTRUCTURE_ROLLS = 10;  // after death: rerolls that keep your stat total
const TOTAL_CHAPTERS = 15;
const EX_CONTENT_CHAPTER = 10;  // EX-tier companions, relics and techniques appear from this chapter
const EVENT_DMG_MULT = 3;      // event damage scales with the bigger HP pools
const BASE_MAX_FOCUS = 6;
const SAVE_KEY = 'isekai-dnd.soul';      // soul memory (per mode: '.god' suffix in God Mode)
const RUN_KEY = 'isekai-dnd.run';        // autosave slot (one run at a time)
const META_KEY = 'isekai-dnd.meta';      // clears, God Mode unlock
const OFFER_REROLLS = 3;                 // rerolls at each Crossroads / Skill Encounter
const CODEX_KEY = 'isekai-dnd.codex';    // everything the player has ever seen offered
const GOD_ENEMY_DMG = 2;                 // God Mode: enemies hit twice as hard
const MYTHIC_ENEMY_DMG = 3;              // Mythical Mode: enemies hit three times as hard
const MYTHIC_STAT = 99;                  // Mythical Mode: every stat starts at this
const MYTHIC_GOLD = 999999;              // Mythical Mode: gold is refilled to this (infinite)

// Global difficulty knobs (tuned with the smoke-test bot). Enemies also get
// tougher every chapter: HP ×(1 + chapterHp·(ch−1)), damage ×(1 + chapterDmg·(ch−1)).
const DIFFICULTY = { enemyHp: 1.7, enemyDmg: 1.15, chapterHp: 0.035, chapterDmg: 0.02 };

const AVATARS = ['🧑', '👩', '👨', '🧔', '👱', '👩‍🦰', '🧑‍🦱', '👴', '👧', '🧑‍💼', '👩‍💻', '🧑‍🍳',
  '🧑‍🎓', '🧑‍🔧', '🥷', '🧙', '🧝', '🧛', '🦸', '🤴', '🐱', '🦊', '🐸', '🤖'];

/* -------------------- The Goddess's comments on stat rolls ------------------
 * Deliberately vague. high: stat ≥ 16, low: stat ≤ 7.
 * --------------------------------------------------------------------------- */
const STAT_COMMENTS = {
  total: [
    { min: 78, lines: ['"…Oh. Oh my. Don\'t tell the other gods I did this."', '"Hmm. I may have sneezed on the dice. In a good way."'] },
    { min: 70, lines: ['"Hm-hmm. I could get used to looking at that."', '"The stars are humming tonight. Can you hear them?"'] },
    { min: 62, lines: ['"That\'ll do. Probably. On most days."', '"A perfectly respectable vessel. Like a sensible sedan."'] },
    { min: 54, lines: ['"Well. Character is built through adversity, they say."', '"The stars are… quiet tonight."'] },
    { min: 0, lines: ['"I\'m sure you have a wonderful personality."', '"Have you considered being a support character?"'] },
  ],
  high: {
    STR: '"Those arms could open any jar in Aerthal. A shame if they never swung a sword… or held up a shield."',
    DEX: '"Such quick hands. Pickpockets would weep. Daggers would sing."',
    CON: '"Sturdy as a refrigerator. You\'d look lovely standing behind a shield, absorbing other people\'s problems."',
    INT: '"You must be smart. A fool, though, if you don\'t pick up a staff."',
    LUK: '"You smell lucky. Like a gacha machine that hasn\'t paid out in a while."',
  },
  low: {
    STR: '"Let\'s… have someone else carry the luggage."',
    DEX: '"Maybe avoid juggling. Or stairs."',
    CON: '"Try not to get hit. Like, at all."',
    INT: '"Reading is overrated anyway. Probably."',
    LUK: '"Oh. Oh, sweetie. Don\'t ever play the lottery."',
  },
};

/* ------------------------------- OP Skills (50) ------------------------------
 * passive: apply(p) runs once. upgrade(p) (EX only) runs on each ★ upgrade.
 * active : use(B). B = battle API in game.js (see the comment there).
 * Active skill damage and healing scale with ★ level (B.level): +30% per ★.
 * SSS never appears in the very first offer. EX appears only from chapter 4.
 * --------------------------------------------------------------------------- */
const SKILLS = [
  { id: 'mana_overflow', name: 'Infinite Mana Overflow', rank: 'SSS', icon: '🌌', type: 'active', cd: 3,
    desc: 'Bottomless mana on your target: 6d10 + INT magic damage. Never misses.',
    use(B) { B.hit(B.target, B.roll(6, 10) + Math.max(0, B.mod('INT')), 'Mana Overflow'); } },
  { id: 'time_stop', name: 'Time Stop', rank: 'EX', icon: '⏱️', type: 'active', cd: 5,
    desc: 'Freeze time. All enemies lose their next 2 turns (bosses: 1). ★3+: bosses lose 2, ★4+: others lose 3.',
    use(B) { B.enemies.forEach((e) => B.freeze(e, e.boss ? (B.level >= 3 ? 2 : 1) : (B.level >= 4 ? 3 : 2))); B.log('⏱️ <b>Time stops.</b>'); } },
  { id: 'appraisal', name: 'Appraisal EX', rank: 'SS', icon: '🔍', type: 'passive',
    desc: '+3 to hit, +1 crit range, and hitting a weakness deals ×2 instead of ×1.5.',
    apply(p) { p.flags.hitBonus += 3; p.flags.critBonus += 1; p.flags.weakMult = 2; } },
  { id: 'auto_res', name: 'Auto-Resurrection', rank: 'EX', icon: '🔁', type: 'passive',
    desc: 'The first time you die, you get back up at full HP. Each ★ adds one more resurrection.',
    apply(p) { p.flags.reviveCharges += 1; }, upgrade(p) { p.flags.reviveCharges += 1; } },
  { id: 'gacha', name: 'Gacha of Fate', rank: 'S', icon: '🎰', type: 'active', cd: 2,
    desc: 'Pull the cosmic gacha! Outcomes range from a single coin to ✨UR✨ annihilation.',
    use(B) {
      const r = B.roll(1, 6);
      if (r === 1) { B.player.gold += 1; B.log('🎰 <b>Common</b>: …you got one copper coin.'); }
      else if (r === 2) B.healAll(B.roll(3, 8), 'R: Healing Rain');
      else if (r === 3) B.hit(B.target, B.roll(5, 8), 'SR: Spirit Lance');
      else if (r === 4) { B.focus(99); B.log('🎰 <b>SR</b>: Focus fully restored!'); }
      else if (r === 5) B.hitAll(() => B.roll(5, 8), 'SSR: Celestial Spears');
      else {
        B.log('🎰 ✨<b>UR: JACKPOT</b>✨ — every enemy loses a third of its HP and your party is fully healed!');
        B.hitAll((e) => Math.ceil(e.hp / 3), 'UR: Jackpot', { raw: true });
        B.healAll(9999, 'UR: Jackpot');
      }
    } },
  { id: 'thousand_cuts', name: 'Thousand-Cut Instinct', rank: 'SS', icon: '🌀', type: 'passive',
    desc: 'Your body moves faster than thought: +1 extra attack every turn.',
    apply(p) { p.flags.extraAttacks += 1; } },
  { id: 'abs_def', name: 'Absolute Defense', rank: 'SSS', icon: '🔰', type: 'active', cd: 4,
    desc: 'A barrier over your WHOLE party: nobody takes damage for the next 2 enemy rounds.',
    use(B) { B.buff('barrier', 2); B.log('🔰 A shimmering dome covers your party.'); } },
  { id: 'life_drain', name: 'Vampire Lord\'s Thirst', rank: 'SS', icon: '🩸', type: 'passive',
    desc: 'Heal for 35% of all damage you deal.',
    apply(p) { p.flags.lifesteal += 0.35; } },
  { id: 'dragon_form', name: 'Dragon Transformation', rank: 'SSS', icon: '🐲', type: 'active', cd: 5,
    desc: 'Become a dragon for 3 turns: +6 damage, +4 AC, and every hit splashes fire on ALL other enemies (1d8).',
    use(B) { B.buff('dragon', 3); B.log('🐲 Scales erupt across your skin. You are a <b>DRAGON</b> now.'); } },
  { id: 'death_gaze', name: 'Instant Death Gaze', rank: 'EX', icon: '👁️', type: 'active', cd: 4,
    desc: 'Normal enemies die instantly if d20 + LUK ≥ 10 (−1 DC per ★). Elites lose 30% max HP, bosses 15% (scales with ★).',
    use(B) {
      const t = B.target;
      if (t.boss || t.elite) { B.hit(t, Math.ceil(t.maxHp * (t.boss ? 0.15 : 0.3)), 'Death Gaze (resisted)', { raw: true }); return; }
      if (B.check('LUK', 11 - B.level)) B.hit(t, t.hp, 'Instant Death', { raw: true });
      else B.log(`👁️ ${t.name} shrugs off your gaze… this time.`);
    } },
  { id: 'copycat', name: 'Perfect Copy', rank: 'S', icon: '🪞', type: 'active', cd: 2,
    desc: 'Copy your target\'s own attack and hit it back three times as hard. Never misses.',
    use(B) { const t = B.target; B.hit(t, (B.roll(t.dmg[0], t.dmg[1]) + t.dmg[2]) * 3, 'Perfect Copy', { type: 'phys' }); } },
  { id: 'lucky_star', name: 'Born Under a Lucky Star', rank: 'SS', icon: '⭐', type: 'passive',
    desc: 'Roll every d20 twice and keep the higher one (advantage on everything).',
    apply(p) { p.flags.advantage = true; } },
  { id: 'plot_armor', name: 'Protagonist Plot Armor', rank: 'EX', icon: '📜', type: 'passive',
    desc: 'Once per battle, a fatal blow leaves you at 1 HP instead. Each ★ adds one more save per battle.',
    apply(p) { p.flags.plotArmor += 1; }, upgrade(p) { p.flags.plotArmor += 1; } },
  { id: 'xp_boost', name: 'Experience ×100', rank: 'SS', icon: '📈', type: 'passive',
    desc: 'Level up absurdly fast. (The fine print says ×2.5. Still busted.) Companions level with you.',
    apply(p) { p.flags.xpMult = 2.5; } },
  { id: 'meteor', name: 'Meteor Swarm', rank: 'SSS', icon: '☄️', type: 'active', cd: 4,
    desc: 'Call down the sky: 7d6 magic damage to ALL enemies.',
    use(B) { B.hitAll(() => B.roll(7, 6), 'Meteor'); } },
  { id: 'item_box', name: 'Item Box of Infinity', rank: 'S', icon: '🎒', type: 'passive',
    desc: '+4 potions now, and every potion heals to full.',
    apply(p) { p.potions += 4; p.flags.fullPotions = true; } },
  { id: 'berserker', name: 'Berserker Blood', rank: 'SS', icon: '😤', type: 'passive',
    desc: 'The closer to death, the stronger you get: up to +100% damage at low HP.',
    apply(p) { p.flags.berserk = true; } },
  { id: 'reflect', name: 'Karma Mirror', rank: 'SS', icon: '🔮', type: 'passive',
    desc: 'Reflect 75% of all damage you take back at the attacker.',
    apply(p) { p.flags.reflect += 0.75; } },
  { id: 'aura', name: 'Demon King\'s Aura', rank: 'SSS', icon: '👑', type: 'active', cd: 4,
    desc: 'Every normal enemy must pass a fear check (your d20 + LUK ≥ 8) or flee, and you keep its rewards. Elites and bosses are Weakened for 2 turns.',
    use(B) {
      for (const e of B.enemies) {
        if (e.boss || e.elite) { B.weaken(e, 2); continue; }
        if (B.check('LUK', 8)) B.flee(e);
        else B.log(`👑 ${e.name} trembles… but stands its ground.`);
      }
    } },
  { id: 'shadow_step', name: 'Shadow Step', rank: 'S', icon: '👤', type: 'passive',
    desc: '30% chance to completely dodge any single-target attack.',
    apply(p) { p.flags.evasion += 0.3; } },
  { id: 'saint', name: 'Saint\'s Miracle', rank: 'SS', icon: '😇', type: 'active', cd: 4,
    desc: 'Fully heal your WHOLE party and raise fallen companions.',
    use(B) { B.healAll(9999, 'Saint\'s Miracle', { revive: true }); } },
  { id: 'limit_break', name: 'Limit Break', rank: 'SS', icon: '💥', type: 'active', cd: 3,
    desc: 'Charge up: your next attack is a guaranteed critical that deals ×3 damage. Gain 2 Focus.',
    use(B) { B.buff('limit', 99); B.focus(2); B.log('💥 Power surges through you. Your next attack will be <b>devastating</b>.'); } },
  { id: 'elemental', name: 'Elemental Lord', rank: 'S', icon: '⚡', type: 'passive',
    desc: 'Every weapon hit adds 1d6, and lightning chains to another enemy for 1d6.',
    apply(p) { p.flags.elemental = true; } },
  { id: 'regen', name: 'Troll-King Regeneration', rank: 'S', icon: '💚', type: 'passive',
    desc: 'Heal 12% of your max HP at the start of each of your turns.',
    apply(p) { p.flags.regen += 0.12; } },
  { id: 'clones', name: 'Shadow Clone Army', rank: 'SS', icon: '👥', type: 'active', cd: 5,
    desc: '3 clones join for 3 turns, each striking a random enemy for 2d8 every turn.',
    use(B) { B.buff('clones', 3); B.log('👥 POOF! Three of you appear. They look exactly as confused as you.'); } },
  { id: 'gravity', name: 'Gravity Crush', rank: 'SS', icon: '🌑', type: 'active', cd: 4,
    desc: '2d12 to ALL enemies and crushes their armor: AC −3 for the rest of the battle (stacks).',
    use(B) {
      const targets = B.enemies;
      B.hitAll(() => B.roll(2, 12), 'Gravity Crush');
      targets.forEach((e) => { e.status.acDown = (e.status.acDown || 0) + 3; });
    } },
  { id: 'blessing', name: 'Goddess\'s Favorite', rank: 'SS', icon: '💖', type: 'passive',
    desc: 'The Goddess has a crush on you: +3 to ALL stats.',
    apply(p) { for (const k of STAT_KEYS) p.stats[k] += 3; } },
  { id: 'godslayer', name: 'Godslayer', rank: 'EX', icon: '🗿', type: 'passive',
    desc: 'Deal ×2 damage to elites and bosses. Each ★ adds +0.5×.',
    apply(p) { p.flags.godslayer = 2; }, upgrade(p) { p.flags.godslayer += 0.5; } },
  { id: 'truck', name: 'Truck-kun\'s Revenge', rank: 'EX', icon: '🚚', type: 'active', cd: 5,
    desc: 'Summon the very truck that sent you here. 10d10 to your target, 3d10 to everyone else in the way. HONK.',
    use(B) {
      const t = B.target;
      B.log('🚚 <b>HOOONK!</b> A truck materializes out of nowhere at full speed!');
      B.hit(t, B.roll(10, 10), 'Truck-kun', { type: 'phys' });
      B.enemies.filter((e) => e !== t).forEach((e) => B.hit(e, B.roll(3, 10), 'Truck-kun (run over)', { type: 'phys' }));
    } },
  { id: 'admin', name: 'Admin Console', rank: 'EX', icon: '💻', type: 'active', cd: 5,
    desc: 'You found the world\'s debug menu. <code>enemies.forEach(e =&gt; e.hp /= 2)</code> (Bosses only lose 20%: they have admin rights too.)',
    use(B) { B.log('💻 <code>&gt; enemies.forEach(e =&gt; e.hp /= 2)</code>'); B.hitAll((e) => Math.ceil(e.hp * (e.boss ? 0.2 : 0.5)), 'Admin Console', { raw: true }); } },
  { id: 'plague', name: 'Plague Lord', rank: 'SS', icon: '🦠', type: 'active', cd: 3,
    desc: 'Apply 6 Poison to ALL enemies. Poison deals its stacks every turn, and new Poison stacks on top.',
    use(B) { B.enemies.forEach((e) => B.poison(e, Math.round(6 * B.power))); B.log('🦠 A green miasma rolls over the battlefield.'); } },
  { id: 'hunter_mark', name: 'Hunter\'s Mark of Death', rank: 'S', icon: '🎯', type: 'active', cd: 2,
    desc: 'Your target becomes Vulnerable (+50% damage from everyone) for 3 turns. Gain 2 Focus.',
    use(B) { B.vuln(B.target, 3); B.focus(2); } },
  { id: 'foresight', name: 'Future Sight', rank: 'SS', icon: '🔭', type: 'passive',
    desc: 'You see every blow coming: enemies get −4 to hit you, and you start every battle with full Focus.',
    apply(p) { p.flags.foresight = true; } },
  { id: 'stamina', name: 'Endless Stamina', rank: 'S', icon: '🔋', type: 'passive',
    desc: '+1 extra Focus every turn and +3 max Focus.',
    apply(p) { p.flags.fpRegen += 1; p.flags.maxFp += 3; } },
  { id: 'heaven_chains', name: 'Chains of Heaven', rank: 'SSS', icon: '⛓️', type: 'active', cd: 5,
    desc: '3d8 to ALL enemies and Stuns them all (bosses are Weakened for 2 turns instead).',
    use(B) {
      const targets = B.enemies;
      B.hitAll(() => B.roll(3, 8), 'Chains of Heaven');
      targets.filter((e) => e.hp > 0).forEach((e) => (e.boss ? B.weaken(e, 2) : B.stun(e, 1)));
    } },
  { id: 'counter_god', name: 'God of Counters', rank: 'SSS', icon: '↩️', type: 'passive',
    desc: 'Every enemy that attacks you eats a free counter-attack, hit or miss.',
    apply(p) { p.flags.counter = true; } },
  { id: 'hero_king', name: 'Hero King\'s Command', rank: 'SS', icon: '📯', type: 'active', cd: 3,
    desc: 'All companions immediately take an extra turn with +50% damage. (No party? You attack twice.)',
    use(B) { B.companionsAct(1.5); } },
  { id: 'black_flame', name: 'Black Flame Emperor', rank: 'SSS', icon: '🖤', type: 'active', cd: 4,
    desc: '4d10 magic to your target, then Burn ALL enemies for 3 turns (2d6 each turn).',
    use(B) { B.hit(B.target, B.roll(4, 10), 'Black Flame'); B.enemies.forEach((e) => B.burn(e, 3, [2, 6])); } },
  // ---- new in this edition ----
  { id: 'world_eater', name: 'World Eater', rank: 'EX', icon: '🕳️', type: 'active', cd: 5,
    desc: 'Devour your target. Below 35% HP, a normal or elite enemy is erased outright. Otherwise (and against bosses): 8d10 true damage. Your party heals for half the damage.',
    use(B) {
      const t = B.target;
      const before = t.hp;
      if (!t.boss && t.hp <= t.maxHp * 0.35) B.hit(t, t.hp, 'World Eater', { raw: true });
      else B.hit(t, B.roll(8, 10), 'World Eater', { raw: true });
      B.healAll(Math.ceil((before - Math.max(0, t.hp)) / 2), 'World Eater');
    } },
  { id: 'sword_saint', name: 'Sword Saint', rank: 'EX', icon: '🗡️', type: 'passive',
    desc: '+1 extra attack every turn and +2 crit range. Each ★: +1 to hit and +1 crit range.',
    apply(p) { p.flags.extraAttacks += 1; p.flags.critBonus += 2; }, upgrade(p) { p.flags.hitBonus += 1; p.flags.critBonus += 1; } },
  { id: 'immortal', name: 'Immortal Body', rank: 'EX', icon: '🧬', type: 'passive',
    desc: 'Reduce all damage you take by 5 and regenerate 8% HP every turn. Each ★: +2 reduction, +3% regen.',
    apply(p) { p.flags.armor += 5; p.flags.regen += 0.08; }, upgrade(p) { p.flags.armor += 2; p.flags.regen += 0.03; } },
  { id: 'fate_weaver', name: 'Fate Weaver', rank: 'EX', icon: '🧵', type: 'active', cd: 4,
    desc: 'Rewrite the next moment: every enemy loses its next move (bosses resist) and becomes Vulnerable for 2 turns.',
    use(B) { B.enemies.forEach((e) => { if (!e.boss) B.stun(e, 1); B.vuln(e, 2); }); B.log('🧵 You pull a thread, and the future unravels.'); } },
  { id: 'starfall', name: 'Starfall Requiem', rank: 'SSS', icon: '🌠', type: 'active', cd: 5,
    desc: '10d6 magic damage to ALL enemies. The sky remembers your name.',
    use(B) { B.hitAll(() => B.roll(10, 6), 'Starfall'); } },
  { id: 'void_step', name: 'Void Step', rank: 'SS', icon: '🌫️', type: 'active', cd: 3,
    desc: 'Slip half into the void for 2 enemy rounds: every single-target attack aimed at you misses. Gain 2 Focus.',
    use(B) { B.buff('void', 2); B.focus(2); B.log('🌫️ Your outline blurs. You are only mostly here.'); } },
  { id: 'summon_hero', name: 'Summon Past Hero', rank: 'SSS', icon: '👻', type: 'active', cd: 6,
    desc: 'The ghost of a past summoned hero fights beside you for 3 turns, striking your target for 3d10 each turn.',
    use(B) { B.buff('spirit', 3); B.log('👻 A translucent figure in a school uniform draws a blade beside you. "Long time no see, Aerthal."'); } },
  { id: 'combo', name: 'Infinite Combo', rank: 'SS', icon: '🔗', type: 'passive',
    desc: 'Every hit you land in the same turn deals +3 more damage than the last.',
    apply(p) { p.flags.combo = true; } },
  { id: 'blood_pact', name: 'Blood Pact', rank: 'S', icon: '🩸', type: 'active', cd: 2,
    desc: 'Pay 10% of your max HP: gain 4 Focus, and your next attack is a guaranteed crit.',
    use(B) { B.selfDamage(Math.ceil(B.player.maxHp * 0.1)); B.focus(4); B.buff('limit', 99); B.log('🩸 You bleed into the pact. Power answers.'); } },
  { id: 'aegis', name: 'Aegis of Heroes', rank: 'SS', icon: '🛡️', type: 'active', cd: 4,
    desc: 'For 2 enemy rounds, your whole party gets +5 AC and takes half damage.',
    use(B) { B.buff('aegis', 2); B.log('🛡️ Golden shields materialize in front of every ally.'); } },
  { id: 'arcane_overload', name: 'Arcane Overload', rank: 'S', icon: '🔆', type: 'passive',
    desc: 'Weapon arts and techniques cost 1 less Focus, and your magic deals +25% damage.',
    apply(p) { p.flags.artDiscount += 1; p.flags.magicMult += 0.25; } },
  { id: 'necro', name: 'Necromancer\'s Call', rank: 'SS', icon: '💀', type: 'passive',
    desc: 'Every enemy you defeat rises as a skeleton ally (max 3 per battle). Each skeleton strikes a random enemy for 2d6 every turn.',
    apply(p) { p.flags.necro = true; } },
  // ---- added in the 60-skill edition ----
  { id: 'phoenix_rebirth', name: 'Phoenix Rebirth', rank: 'SSS', icon: '🐦', type: 'passive',
    desc: 'You can resurrect twice at full HP, and each time you do, your whole party is healed too.',
    apply(p) { p.flags.reviveCharges += 2; p.flags.reviveHealsParty = true; } },
  { id: 'midas', name: 'Midas Touch', rank: 'S', icon: '🤑', type: 'passive',
    desc: 'Double gold from every battle, and +50 gold right now. Money can\'t buy happiness, but it can buy relics.',
    apply(p) { p.flags.goldMult += 1; p.gold += 50; } },
  { id: 'storm_caller', name: 'Storm Caller', rank: 'SS', icon: '🌩️', type: 'active', cd: 3,
    desc: '5 lightning bolts strike random enemies for 3d8 each. Normal enemies hit have a 25% chance to be Stunned.',
    use(B) { for (let i = 0; i < 5; i++) { const es = B.enemies; if (!es.length) break; const e = es[Math.floor(Math.random() * es.length)]; B.hit(e, B.roll(3, 8), 'Lightning'); if (e.hp > 0 && !e.boss && !e.elite && Math.random() < 0.25) B.stun(e, 1); } } },
  { id: 'iron_will', name: 'Iron Will', rank: 'S', icon: '🗿', type: 'passive',
    desc: '+35 max HP and +2 AC. You are very hard to knock over. Emotionally, too.',
    apply(p) { p.bonusHp += 35; p.flags.acBonus += 2; } },
  { id: 'double_cast', name: 'Double Cast', rank: 'SS', icon: '♊', type: 'passive',
    desc: 'Every technique you use has a 35% chance to trigger a second time for free.',
    apply(p) { p.flags.doubleCast += 0.35; } },
  { id: 'void_lord', name: 'Lord of the Void', rank: 'EX', icon: '🕳️', type: 'active', cd: 4,
    desc: 'Banish your target to the void: normal and elite enemies vanish instantly. Bosses lose 20% of their current HP and are Stunned.',
    use(B) { const t = B.target; if (!t.boss) { B.log(`🕳️ ${t.name} is swallowed by the void.`); B.hit(t, t.hp, 'Banished', { raw: true }); } else { B.hit(t, Math.ceil(t.hp * 0.2), 'Void Tear', { raw: true }); B.stun(t, 1); } } },
  { id: 'harvest', name: 'Harvest of Souls', rank: 'SS', icon: '🌾', type: 'passive',
    desc: 'Every enemy that dies heals you for 12% max HP and gives you +2 Focus.',
    apply(p) { p.flags.harvest = true; } },
  { id: 'kaiju', name: 'Kaiju Form', rank: 'SSS', icon: '🦖', type: 'active', cd: 6,
    desc: 'Grow to the size of a building for 3 turns: your weapon hits deal ×1.8 damage and stomp EVERY other enemy for half.',
    use(B) { B.buff('kaiju', 3); B.log('🦖 You grow. And grow. And GROW. The ceiling is now a suggestion.'); } },
  { id: 'chrono', name: 'Chrono Echo', rank: 'EX', icon: '🕰️', type: 'passive',
    desc: 'Time bends around you: +1 Focus every turn, and your OP skill and techniques recover 1 turn faster. Each ★: +1 Focus per turn.',
    apply(p) { p.flags.fpRegen += 1; p.flags.skillCdr += 1; p.flags.techCdr += 1; }, upgrade(p) { p.flags.fpRegen += 1; } },
  { id: 'heros_resolve', name: 'Hero\'s Resolve', rank: 'S', icon: '🔥', type: 'active', cd: 3,
    desc: 'Gain 5 Focus, and your whole party gets +4 AC for 2 enemy rounds.',
    use(B) { B.focus(5); B.buff('fortress', 2); B.log('🔥 "I didn\'t come all this way to lose!"'); } },
];

/* -------------------------------- Companions --------------------------------
 * ability.type: aoe · heal · taunt · steal · regen · song · execute
 *   inspire (+1 Focus to you each turn) · hex (every N turns: Weak + Vulnerable)
 *   feast (every N turns: heal ALL 20%) · drain (heals self on hit)
 *   counter (strikes back when attacked)
 * ranged: true = never triggers counter stances, never dodged by flyers.
 * unique: only obtainable through the story.
 * --------------------------------------------------------------------------- */
const COMPANIONS = {
  lyra: { name: 'Lyra', title: 'Elf Ranger', icon: '🧝‍♀️', hp: 30, ac: 14, hit: 5, dmg: [1, 8, 3], attacks: 1, ranged: true, dmgType: 'phys',
    ability: { type: 'aoe', name: 'Arrow Rain', every: 3, dmg: [2, 6, 1] },
    desc: 'Ranged archer. Every 3rd turn: Arrow Rain hits ALL enemies.',
    lines: {
      join: '"You fight like a farmer. …I like farmers. I\'ll come along."',
      quips: ['Lyra: "Humans live so short. Make it count, alright?"', 'Lyra: "You keep calling the moon \'the big one\'. Its name is Selvia."', 'Lyra: "I\'ve never seen a \'truck\'. Is it a type of dragon?"'],
      down: 'Lyra: "Tch— just a scratch…"',
      eve: 'Lyra: "I left Sylvaris because nobody there ever changed. You\'ve changed a lot since the fields. I noticed."',
      farewell: '"Two hundred years from now, I\'ll still remember your stupid face. That\'s a promise elves keep."',
      ending: 'Lyra became the first elf to open a branch of the Adventurer\'s Guild, which she named after you.',
    } },
  brom: { name: 'Brom', title: 'Dwarf Guardian', icon: '🧔', hp: 48, ac: 17, hit: 4, dmg: [1, 8, 2], attacks: 1, dmgType: 'phys',
    ability: { type: 'taunt', name: 'Stone Wall' },
    desc: 'Absurdly tanky. Enemies aim at him far more often than at you.',
    lines: {
      join: '"Hah! Ye\'ve got a stupid skill and a stupider face. I\'m in."',
      quips: ['Brom: "Back in my day, heroes walked uphill both ways. In lava."', 'Brom: "Stand behind me. Ye\'re squishy."', 'Brom: "If I die, bury me with my beard OUTSIDE the coffin."'],
      down: 'Brom: "Just… resting me eyes…"',
      eve: 'Brom: "Me grandfather died at those gates. Fightin\' for a goddess who never learned his name. Tomorrow I\'m fightin\' for you. Feels better."',
      farewell: '"Don\'t make it weird. …Come here." He hugs you hard enough to crack two ribs.',
      ending: 'Brom went home and carved a statue of you. It is, he insists, "artistically flattering".',
    } },
  mira: { name: 'Sister Mira', title: 'Priestess', icon: '🧕', hp: 27, ac: 13, hit: 4, dmg: [1, 6, 1], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'heal', name: 'Prayer of Mending', dmg: [3, 6, 4] },
    desc: 'Heals the most wounded ally whenever anyone drops below 60% HP.',
    lines: {
      join: '"The Goddess sent you? …Then someone should keep you alive. I\'ll pray for you. Loudly."',
      quips: ['Mira: "I serve the Goddess. I don\'t have to LIKE her."', 'Mira: "Hold still. This prayer stings a little."', 'Mira: "You talk in your sleep. Who is \'Overtime\'?"'],
      down: 'Mira: "Goddess… a little help… please…"',
      eve: 'Mira: "I stopped praying to her after the library. Tonight I prayed for you instead. It felt… less lonely."',
      farewell: '"I used to pray to her. From now on, I think I\'ll pray for people like you instead."',
      ending: 'Sister Mira founded an orphanage, and a little temple that prays to the summoned heroes instead of the Goddess.',
    } },
  kuro: { name: 'Kuro', title: 'Cat-eared Thief', icon: '🐱', hp: 27, ac: 15, hit: 6, dmg: [1, 4, 3], attacks: 2, dmgType: 'phys',
    ability: { type: 'steal', name: 'Sticky Paws' },
    desc: 'Attacks twice per turn and often steals gold on a hit.',
    lines: {
      join: '"I was gonna steal your wallet, nya. But you look like you\'ll be rich soon. Partners?"',
      quips: ['Kuro: "What\'s a \'convenience store\'? Sounds easy to rob, nya."', 'Kuro: "I didn\'t steal it. I liberated it."', 'Kuro: "Somebody stole your motorcycle? Amateur. I\'d have taken the whole parking lot, nya."'],
      down: 'Kuro: "Nyaa… nine lives… eight now…"',
      eve: 'Kuro: "If we win, the Demon Lord\'s treasury is unguarded, nya. …I\'m kidding. Mostly. I\'m scared, okay?"',
      farewell: '"Here. I stole this back from you on day one, nya." It\'s your house key from Earth. You hadn\'t even noticed.',
      ending: 'Kuro "liberated" the Demon Lord\'s treasury and gave half to Lumen village. The other half is a secret, nya.',
    } },
  ignis: { name: 'Ignis', title: 'Pyromancer', icon: '🧙', hp: 24, ac: 12, hit: 6, dmg: [1, 10, 3], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Firestorm', every: 2, dmg: [2, 6, 0], burn: true },
    desc: 'Ranged mage. Every 2nd turn: Firestorm hits ALL enemies and Burns them.',
    lines: {
      join: '"Your mana signature is OBSCENE. I need to study you. Purely academically. Let\'s go."',
      quips: ['Ignis: "Fire solves most problems. The rest need MORE fire."', 'Ignis: "Your world has fire in little sticks? Matches? Genius. Barbaric, but genius."', 'Ignis: "I\'ve only burned down two of my own houses."'],
      down: 'Ignis: "I… meant to do that…"',
      eve: 'Ignis: "I calculated our odds. Then I set the calculation on fire. Data is overrated."',
      farewell: '"Chapter 47 of my thesis is about you. It\'s mostly complaints. Goodbye, test subject. …Friend."',
      ending: 'Ignis wrote a 900-page thesis about you. Nobody has finished reading it. Nobody ever will.',
    } },
  pochi: { name: 'Pochi', title: 'Tamed Slime', icon: '🍮', hp: 45, ac: 10, hit: 3, dmg: [1, 6, 1], attacks: 1, dmgType: 'phys',
    ability: { type: 'regen', name: 'Jiggle', pct: 0.15 },
    desc: 'Wobbly meat shield. Regenerates 15% HP every turn. Also, emotional support.',
    lines: {
      join: '*The slime you spared earlier bounces up and nuzzles your leg. It has decided you are its parent now.*',
      quips: ['Pochi: "Pyu! Pyu!" (It seems happy.)', 'Pochi absorbed a rock. Then spat it out. Then absorbed it again.', 'Pochi is sleeping on your face. It\'s cold.'],
      down: 'Pochi: "pyu…" (It flattens into a sad puddle.)',
      eve: 'Pochi climbs into your lap and goes perfectly still, like it\'s trying very hard to be brave. "…pyu."',
      farewell: 'Pochi wraps around your leg and refuses to let go for twenty minutes. "Pyu." You understand completely.',
      ending: 'Pochi grew to the size of a house and is now the village\'s beloved bouncy castle.',
    } },
  hana: { name: 'Hana', title: 'Wandering Bard', icon: '👩‍🎤', hp: 27, ac: 13, hit: 4, dmg: [1, 6, 1], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'song', name: 'Ballad of Courage', dmg: [1, 6, 0] },
    desc: 'Every turn her song heals ALL allies for 1d6 and gives you +1 Focus.',
    lines: {
      join: '"A hero from another world? Oh, the SONGS I\'ll write. Don\'t mind me, I\'ll be in the back. Playing."',
      quips: ['Hana: "♪ Oh, the hero got hit by a cart~ ♪" "It was a truck." "♪ …truck~ ♪"', 'Hana: "Sing something from your world!" (You sing the song from a phone ad. She loves it.)', 'Hana: "Every hero needs a theme song. Yours is in C minor. Tragic but catchy."'],
      down: 'Hana: "This… isn\'t how my ballad ends…"',
      eve: 'Hana: "I wrote the last verse tonight. Then I tore it up. I want to see how it really ends first."',
      farewell: '"The last verse is yours. I left it blank. Go live it, and someday I\'ll hear how it goes."',
      ending: 'Hana\'s "Ballad of the Truck-Struck Hero" became the most popular song in Aerthal for a hundred years.',
    } },
  vel: { name: 'Vel', title: 'Shadow Assassin', icon: '🥷', hp: 27, ac: 15, hit: 7, dmg: [1, 6, 4], attacks: 1, crit: 18, dmgType: 'phys',
    ability: { type: 'execute', name: 'Execute' },
    desc: 'Crits on 18–20, always hunts the weakest enemy, and poisons on hit.',
    lines: {
      join: '"I was paid to kill you. The client is dead now. I am bored. I will follow you."',
      quips: ['Vel: "…"', 'Vel: "I sharpened your weapon while you slept. And mine. And the cook\'s."', 'Vel: "Your sleep is too loud. Assassins could hear you from three valleys."'],
      down: 'Vel: "…Interesting."',
      eve: 'Vel sits next to you for an hour without a word. Then: "…Don\'t die. I would have to find a new person to follow."',
      farewell: 'Vel says nothing at all. Later you find a perfectly sharpened knife in your pocket, wrapped in a note: "Stay alive."',
      ending: 'Vel vanished without a word. Every year, on the day you met, an anonymous bag of gold appears on your doorstep.',
    } },
  rex: { name: 'Rex', title: 'Baby Dragon', icon: '🦖', hp: 35, ac: 14, hit: 5, dmg: [1, 8, 2], attacks: 1, dmgType: 'phys',
    ability: { type: 'aoe', name: 'Tiny Flame Breath', every: 3, dmg: [2, 6, 1], burn: true },
    desc: 'Bites hard. Every 3rd turn: Flame Breath hits ALL enemies and Burns them.',
    lines: {
      join: '*A baby dragon hatches, sees you first, and immediately bites your finger affectionately.*',
      quips: ['Rex chewed your boot. Lovingly.', 'Rex: "Rawr!" (It sneezed fire on the grass.)', 'Rex is trying to fly. It\'s mostly falling with style.'],
      down: 'Rex: "Mrrrr…" (It curls up, hurt.)',
      eve: 'Rex has grown. It flies now, mostly. Tonight it curls around the whole party like a warm, scaly wall.',
      farewell: 'Rex headbutts your chest, then breathes a tiny, careful flame that warms your hands. Dragons don\'t say goodbye. They say "come back."',
      ending: 'Rex grew into a magnificent dragon and still sleeps curled up next to the people it loves, which is a fire hazard.',
    } },
  marina: { name: 'Marina', title: 'Mermaid Sorceress', icon: '🧜‍♀️', hp: 30, ac: 13, hit: 6, dmg: [1, 8, 3], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Tidal Wave', every: 3, dmg: [2, 8, 2] },
    desc: 'Ranged water magic. Every 3rd turn: Tidal Wave crashes into ALL enemies.',
    lines: {
      join: '"Legs are weird. Land is weird. YOU are weird. Perfect, I\'m coming."',
      quips: ['Marina: "Your world has an ocean too? Is it salty? Do the fish talk?"', 'Marina: "I\'m not crying, I\'m just hydrating my face."', 'Marina: "Walking is just falling forward on purpose. I\'ve figured it out."'],
      down: 'Marina: "I need… water…"',
      eve: 'Marina: "When this is over, I\'ll show you the reef under Saltmere. It glows at night. You should see something beautiful that isn\'t trying to kill you."',
      farewell: '"If you ever cross an ocean, any ocean, sing my name into it. The water will tell me."',
      ending: 'Marina became the first mermaid ambassador to the surface. Her first law made it illegal to call mermaids "fish people".',
    } },
  tomas: { unique: true, name: 'Old Man Tomas', title: 'Hero #12', icon: '👴', hp: 36, ac: 15, hit: 7, dmg: [1, 8, 4], attacks: 1, dmgType: 'phys',
    ability: { type: 'inspire', name: 'Veteran\'s Advice' },
    desc: 'A hero from sixty years ago. Every turn: +1 Focus for you from his advice, then he swings his old blade.',
    lines: {
      join: '"Sixty years I\'ve sat by this kotatsu waiting for someone worth following. Help me with my boots, would you?"',
      quips: ['Tomas: "In my day the Goddess gave us a cheat skill AND a free horse."', 'Tomas: "Do they still make that soda with the marble in the bottle?"', 'Tomas: "Bend your knees when you swing. And when you sit down. Mostly when you sit down."'],
      down: 'Tomas: "My back…! Not now, not NOW…"',
      eve: 'Tomas: "I lost my party at those gates. Sixty years, I\'ve wondered if I should have stayed home. Tonight, for the first time, I don\'t."',
      farewell: '"Go on, then. You\'ve already done better than I ever did. Don\'t look back too much. Neck cramps."',
      ending: 'Old Man Tomas finally went back to Earth at eighty-four. He opened a tiny dojo. His only rule: "Bend your knees."',
    } },
  pip: { name: 'Pip', title: 'Pixie Trickster', icon: '🧚', hp: 22, ac: 16, hit: 6, dmg: [1, 6, 2], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'hex', name: 'Mischief', every: 2 },
    desc: 'Every 2nd turn: hexes your target (Weakened + Vulnerable for 2 turns).',
    lines: {
      join: '"Ooh, a big clumsy human! Can I ride in your hood? I\'ll be useful! Mostly annoying! But useful!"',
      quips: ['Pip: "I swapped your boots while you slept. Left is right now. You\'re welcome."', 'Pip: "Hee hee! The orc tripped! …Okay, that was me."', 'Pip: "What\'s a \'deadline\'? Sounds like a curse."'],
      down: 'Pip: "Ow ow OW! Not the wings!"',
      eve: 'Pip: "Pixies don\'t get scared! …Can I sleep in your hood tonight anyway? For warmth. Not fear."',
      farewell: '"I put a tiny blessing on your left shoe. Or a curse. One of those. Bye bye, big human!"',
      ending: 'Pip became queen of the pixies by accident and passed a law that every pixie must play one prank a day on the Goddess.',
    } },
  goro: { name: 'Goro', title: 'Ogre Chef', icon: '🧑‍🍳', hp: 54, ac: 12, hit: 5, dmg: [1, 10, 3], attacks: 1, dmgType: 'phys',
    ability: { type: 'feast', name: 'Battlefield Bento', every: 4 },
    desc: 'Big and tough. Every 4th turn: serves a bento that heals ALL allies for 20% HP.',
    lines: {
      join: '"You have the eyes of someone who eats convenience store food. Unacceptable. I\'m coming to cook for you."',
      quips: ['Goro: "Today\'s special is wolf stew. Don\'t ask which wolf."', 'Goro: "The secret ingredient is fear. And butter."', 'Goro: "You call that a melon bun? Let me see it. …Okay, that\'s actually impressive. It\'s a fossil."'],
      down: 'Goro: "The soup… somebody stir the soup…"',
      eve: 'Goro cooks the best meal of your life, says nothing, and watches everyone eat. That\'s how ogres say "I love you."',
      farewell: '"Eat three meals a day. Real ones. If I hear you ate instant noodles for dinner, I will KNOW."',
      ending: 'Goro opened a restaurant in Lumen. It has one menu item, and it changes every day, and there is a line around the block.',
    } },
  nyx: { name: 'Nyx', title: 'Vampire Countess', icon: '🧛‍♀️', hp: 32, ac: 14, hit: 7, dmg: [1, 8, 4], attacks: 1, dmgType: 'phys',
    ability: { type: 'drain', name: 'Crimson Kiss' },
    desc: 'Every hit heals her for the damage dealt. Very hard to keep down.',
    lines: {
      join: '"Darling, I\'ve been bored for four hundred years. You smell like adventure. And a little like garlic. I\'ll allow it."',
      quips: ['Nyx: "Sunlight is merely rude, not lethal. Like most people."', 'Nyx: "Your world has blood banks? How civilized."', 'Nyx: "I knew Anderlan, once. He was very sweet. Terrible taste in shirts."'],
      down: 'Nyx: "How… undignified…"',
      eve: 'Nyx: "Four hundred years, and this is the first night I\'ve been afraid to lose something. How irritating. Thank you."',
      farewell: '"Darling. Do live a long time. It\'s so rare that someone deserves to."',
      ending: 'Countess Nyx turned her castle into a night school for monsters who want to stop being monsters. Enrollment is surprisingly high.',
    } },
  bolt: { name: 'B0-LT', title: 'Clockwork Golem', icon: '🤖', hp: 52, ac: 18, hit: 4, dmg: [1, 10, 2], attacks: 1, dmgType: 'phys',
    ability: { type: 'taunt', name: 'Target Lock' },
    desc: 'An ancient guardian with the highest armor around. Enemies are drawn to attack it.',
    lines: {
      join: '"DIRECTIVE UPDATED. NEW PRIORITY: PROTECT THE SQUISHY ONE. BEEP."',
      quips: ['B0-LT: "QUERY: WHAT IS A \'VIBE\'. CAN IT BE CHECKED."', 'B0-LT: "I HAVE CALCULATED YOUR SLEEP DEBT. IT IS CATASTROPHIC."', 'B0-LT: "BEEP. (That one was emotional.)"'],
      down: 'B0-LT: "SYSTEM… REBOOTING… DO NOT… UNPLUG…"',
      eve: 'B0-LT: "I HAVE RUN 4,096 SIMULATIONS OF TOMORROW. IN ALL OF THEM I STAND IN FRONT OF YOU. THIS IS NOT A CALCULATION. IT IS A CHOICE."',
      farewell: '"FAREWELL PROTOCOL NOT FOUND. IMPROVISING." It pats your head, very gently, three times.',
      ending: 'B0-LT guards the Lumen orphanage now. The children have painted flowers all over it. It pretends to mind.',
    } },
  sakura: { name: 'Sakura', title: 'Wandering Samurai', icon: '🌸', hp: 32, ac: 16, hit: 7, dmg: [1, 10, 3], attacks: 1, dmgType: 'phys',
    ability: { type: 'counter', name: 'Iai Counter' },
    desc: 'A master duelist. Whenever she is attacked, she strikes back.',
    lines: {
      join: '"My blade has no master. For now, it will follow your path. Do not make it regret this."',
      quips: ['Sakura: "A sword is a mirror. Yours is… very messy."', 'Sakura: "Breathe out when you strike. You breathe in. Every time. It is upsetting."', 'Sakura: "Your country has cherry blossoms too? …Then we are not so far apart."'],
      down: 'Sakura: "A… worthy blow…"',
      eve: 'Sakura: "I wandered for ten years looking for a reason to draw my sword. Tomorrow, I think I have found it."',
      farewell: '"When the cherry blossoms fall in your world, think of a swordswoman who once walked beside you."',
      ending: 'Sakura founded a dueling school whose first lesson is "how to walk away from a fight". It is the hardest lesson.',
    } },
  gin: { name: 'Gin', title: 'Kitsune Illusionist', icon: '🦊', hp: 28, ac: 15, hit: 7, dmg: [1, 8, 3], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Foxfire', every: 2, dmg: [2, 6, 2], burn: true },
    desc: 'Ranged fox-fire mage. Every 2nd turn: Foxfire burns ALL enemies.',
    lines: {
      join: '"Nine tails, nine lives, nine hundred years of boredom. You look like a fun distraction~"',
      quips: ['Gin: "Is that your real face, or an illusion? …Oh. Sorry."', 'Gin: "I turned your boots into frogs. Then back. Mostly back."', 'Gin: "Humans worry so much. Try napping in the sun for a century."'],
      down: 'Gin: "Ow… that tail was my favorite…"',
      eve: 'Gin: "I\'ve fooled kings and gods. Tonight is the first time I don\'t want to pretend to be brave."',
      farewell: '"I left a tiny illusion of me in your pocket. When you\'re lonely, it will wink at you."',
      ending: 'Gin opened a theater where every show is a perfect illusion. On the last night of every season, the show is about you.',
    } },
  oz: { name: 'Oz', title: 'Friendly Mimic', icon: '📦', hp: 50, ac: 17, hit: 5, dmg: [2, 6, 2], attacks: 1, dmgType: 'phys',
    ability: { type: 'taunt', name: 'Treasure Bait' },
    desc: 'A treasure chest with teeth. Enemies can\'t resist attacking it, and it bites back hard.',
    lines: {
      join: '*The treasure chest you were about to open clears its throat. "Please don\'t. I bite. But I could bite FOR you."*',
      quips: ['Oz: "Rattle rattle." (It\'s laughing.)', 'Oz ate a goblin\'s sword. It seems pleased.', 'Oz: "Being opened is very personal, you know."'],
      down: 'Oz: *the lid slams shut and stays shut*',
      eve: 'Oz quietly opens its lid. Inside is a gold coin for every member of the party. It\'s been saving them.',
      farewell: 'Oz opens wide and shows you the most precious thing it owns: a pressed flower from the day you met.',
      ending: 'Oz guards the treasury of Lumen now. The only thief who ever tried is still inside it. Probably fine.',
    } },
  luna: { name: 'Luna', title: 'Moon Priestess', icon: '👸', hp: 30, ac: 14, hit: 5, dmg: [1, 8, 2], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'heal', name: 'Moonlight Grace', dmg: [4, 6, 6] },
    desc: 'A powerful healer: big heals for anyone below 60% HP.',
    lines: {
      join: '"The moon told me to find you. The moon is usually right. Usually."',
      quips: ['Luna: "The purple moon is a little shy. Wave at it."', 'Luna: "I can heal almost anything. Except your sense of direction."', 'Luna: "Moonlight is just sunlight that took the scenic route."'],
      down: 'Luna: "The moon… is setting…"',
      eve: 'Luna: "Tonight the moons are aligned. That happens once every three hundred years. Last time was the night Anderlan arrived."',
      farewell: '"Look at the moon on your world sometime. I asked mine to say hello to it."',
      ending: 'Luna became the high priestess of a temple with no god, only a garden where anyone can come to rest.',
    } },
  grim: { name: 'Grim', title: 'Reaper\'s Apprentice', icon: '💀', hp: 30, ac: 15, hit: 8, dmg: [1, 10, 4], attacks: 1, crit: 18, dmgType: 'phys',
    ability: { type: 'execute', name: 'Soul Harvest' },
    desc: 'Crits on 18–20 and always hunts the weakest enemy, poisoning it.',
    lines: {
      join: '"Technically I\'m here to collect your soul. Technically you\'re not dead yet. Technically I\'m bored. Let\'s go."',
      quips: ['Grim: "Your soul is very loud. Has anyone told you that?"', 'Grim: "My boss is Death. He\'s actually really chill. Great at board games."', 'Grim: "I have a list. You\'re not on it. …Yet. Kidding! Mostly."'],
      down: 'Grim: "Huh. So THIS is what it feels like…"',
      eve: 'Grim: "I checked the list for tomorrow. Your name isn\'t there. I checked twice. I\'m not crying, scythes just get dusty."',
      farewell: '"See you in about sixty years. I\'ll bring snacks. Don\'t make me come early."',
      ending: 'Grim got promoted to full Reaper. He is the only one who sends handwritten condolence cards.',
    } },
  greta: { name: 'Greta', title: 'Shieldmaiden', icon: '🪖', hp: 52, ac: 17, hit: 6, dmg: [1, 8, 3], attacks: 1, dmgType: 'phys',
    ability: { type: 'taunt', name: 'Shield Wall' },
    desc: 'A stubborn wall of a woman. Enemies attack her far more often than you.',
    lines: {
      join: '"You look like you trip over your own feet. Fine. I\'ll stand in front. Somebody has to."',
      quips: ['Greta: "My shield has more dents than your excuses. That\'s a compliment. To the shield."', 'Greta: "Stop apologizing to the slimes."', 'Greta: "My mother was a shieldmaiden. Her mother too. Their shields are in my shield. It\'s heavy."'],
      down: 'Greta: "Still… standing… mostly…"',
      eve: 'Greta: "Tomorrow, whatever happens, you stay behind me. That isn\'t a request."',
      farewell: '"Go on. I\'ll hold the line here. I always do."',
      ending: 'Greta trained a whole village of shieldmaidens. Their motto, stitched on every banner: "Behind me."',
    } },
  mako: { name: 'Mako', title: 'Shrine Maiden', icon: '⛩️', hp: 28, ac: 14, hit: 5, dmg: [1, 6, 2], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'heal', name: 'Purifying Bell', dmg: [3, 6, 4] },
    desc: 'Rings a sacred bell that heals the most wounded ally whenever anyone drops below 60% HP.',
    lines: {
      join: '"The shrine\'s fortune said: \'Great Luck. Follow the hero who smells like melon bread.\' …That\'s you, right?"',
      quips: ['Mako: "Bad luck is just good luck that took a wrong turn."', 'Mako: "I drew \'Great Curse\' this morning. I tied it to a tree. Problem solved."', 'Mako: "*ring ring* That\'s for luck. *ring* That one was just because I like the sound."'],
      down: 'Mako: "The bell… don\'t let it… stop ringing…"',
      eve: 'Mako ties a paper fortune to everyone\'s weapon. Every single one says "Great Luck." She wrote them herself.',
      farewell: '"Here, the last fortune from my shrine. Don\'t open it until you really need it."',
      ending: 'Mako restored her little mountain shrine. Travelers say its fortunes are always "Great Luck." Nobody has ever caught her rigging them.',
    } },
  dex: { name: 'Dex', title: 'Retired Detective', icon: '🕵️', hp: 30, ac: 15, hit: 7, dmg: [1, 8, 3], attacks: 1, ranged: true, dmgType: 'phys',
    ability: { type: 'hex', name: 'Elementary Deduction', every: 2 },
    desc: 'Every 2nd turn he spots your target\'s weak point: it becomes Weakened and Vulnerable for 2 turns.',
    lines: {
      join: '"You\'re from another world, you were hit by a truck, and you had a melon bun in your left hand. Don\'t look so surprised. There are crumbs on your sleeve."',
      quips: ['Dex: "The goblin did it. The goblin always did it."', 'Dex: "Elementary. Also, your boots are on the wrong feet."', 'Dex: "I retired twenty years ago. Then crime kept happening. Rude."'],
      down: 'Dex: "I didn\'t… see that one… coming…"',
      eve: 'Dex: "I\'ve solved every case I ever took, except one: why the Goddess keeps doing this. Tomorrow I get my answer."',
      farewell: '"Case closed. Best partner I ever had. Don\'t tell my old partner. He\'s a cat."',
      ending: 'Dex finally retired for real and wrote a mystery novel about a hero from another world. Everyone says the ending is unrealistic.',
    } },
  cog: { name: 'Cog', title: 'Gnome Tinkerer', icon: '🔧', hp: 26, ac: 14, hit: 6, dmg: [1, 6, 3], attacks: 1, ranged: true, dmgType: 'phys',
    ability: { type: 'aoe', name: 'Bouncing Bombs', every: 3, dmg: [2, 6, 3] },
    desc: 'Every 3rd turn: throws a bag of bouncing bombs that hits ALL enemies.',
    lines: {
      join: '"Is that a phone?! From ANOTHER WORLD?! Can I take it apart? I\'ll put it back. Probably. Let\'s go adventuring, I\'ll bring bombs!"',
      quips: ['Cog: "Ninety percent of my inventions work. The other ten percent explode. Usually on purpose."', 'Cog: "I made you a self-buttering melon bun. It only exploded twice."', 'Cog: "Everything is a bomb if you\'re creative enough."'],
      down: 'Cog: "Note to self… more armor… less… bomb…"',
      eve: 'Cog stays up all night building something enormous under a tarp. "For tomorrow. Don\'t look. It\'s a surprise. It\'s a bomb."',
      farewell: '"I rebuilt your phone! It doesn\'t make calls anymore, but it does make toast."',
      ending: 'Cog opened a workshop in Gearhold. Its sign reads: "Repairs, Inventions, and Controlled Explosions (Mostly)."',
    } },
  // ---- Legendary companions (offered from chapter 5) ----
  brynhild: { legendary: true, name: 'Brynhild', title: 'The Last Valkyrie', icon: '🦸‍♀️', hp: 60, ac: 18, hit: 9, dmg: [2, 8, 5], attacks: 1, dmgType: 'phys',
    ability: { type: 'aoe', name: 'Valhalla\'s Call', every: 3, dmg: [3, 8, 4], healPct: 0.15 },
    desc: '⭐ LEGENDARY. Every 3rd turn: Valhalla\'s Call strikes ALL enemies and heals your whole party 15%.',
    lines: {
      join: '"The halls of the honored dead are empty. Every hero who should be there is still lost in this world. I will fight until they are found."',
      quips: ['Brynhild: "In my homeland, a hero\'s death is a beginning. Here it is a business."', 'Brynhild: "Your form is poor. Your heart is excellent. One of those can be trained."', 'Brynhild: "I have carried a thousand souls. You feel… heavier. In a good way."'],
      down: 'Brynhild: "Not… yet… Valhalla can wait…"',
      eve: 'Brynhild: "Tomorrow, if you fall, I will carry you. That is not a threat. It is a promise."',
      farewell: '"When your time comes, many years from now, look for a winged shadow. I will save you a seat."',
      ending: 'Brynhild rebuilt Valhalla in the clouds above Aerthal. Every lost hero from the ledger has a seat there now. One is reserved for you.',
    } },
  merlina: { legendary: true, name: 'Merlina', title: 'Archmage of the Ninth Tower', icon: '🧙‍♀️', hp: 40, ac: 15, hit: 9, dmg: [2, 6, 5], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Starfall Sigil', every: 2, dmg: [3, 6, 4], fp: 1 },
    desc: '⭐ LEGENDARY. Gives you +1 Focus every turn. Every 2nd turn: Starfall Sigil blasts ALL enemies.',
    lines: {
      join: '"I have read every book in the Sunken Library. Twice. You are the first interesting thing that has happened in a century."',
      quips: ['Merlina: "Magic is just math that got emotional."', 'Merlina: "Your world has \'Wi-Fi\'? Invisible, everywhere, and nobody understands it? That\'s just magic with a password."', 'Merlina: "Please stop calling me \'grandma wizard\'. …Fine. Only on weekends."'],
      down: 'Merlina: "How… embarrassingly mortal…"',
      eve: 'Merlina: "I could teleport out right now. I\'ve thought about it four times tonight. I\'m still here. Draw your own conclusions."',
      farewell: '"I\'ve enchanted your left sock to always be warm. It was the most useful spell I could think of. Goodbye, my favorite anomaly."',
      ending: 'Merlina opened the Ninth Tower to anyone who wants to learn magic. The entrance exam is one question: "Why?"',
    } },
  kaiser: { legendary: true, name: 'Kaiser', title: 'The Beast King', icon: '🐯', hp: 75, ac: 16, hit: 8, dmg: [2, 6, 4], attacks: 2, dmgType: 'phys',
    ability: { type: 'taunt', name: 'King\'s Roar' },
    desc: '⭐ LEGENDARY. A tiger the size of a carriage. Attacks twice per turn and draws enemy attacks to himself.',
    lines: {
      join: '*The great tiger studies you for a long time, then lies down at your feet. Every animal in the forest goes silent. You have been chosen.*',
      quips: ['Kaiser yawns. Three goblins faint.', 'Kaiser is purring. It sounds like a distant earthquake.', 'Kaiser brought you a deer. You did not ask for a deer.'],
      down: 'Kaiser: *a low, wounded growl*',
      eve: 'Kaiser curls around the fire, and for the first time in weeks you sleep without nightmares.',
      farewell: 'Kaiser presses his enormous forehead against yours and closes his golden eyes. Then he walks into the forest without looking back. Kings don\'t look back.',
      ending: 'Kaiser rules the wild places of Aerthal. Poachers have learned, very quickly, to find another job.',
    } },
  raijin: { legendary: true, name: 'Raijin', title: 'Herald of Thunder', icon: '⚡', hp: 44, ac: 16, hit: 9, dmg: [2, 8, 4], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Thousand Drums of Thunder', every: 2, dmg: [3, 8, 4], fp: 1 },
    desc: '⭐ LEGENDARY. Gives you +1 Focus every turn, and every 2nd turn his thunder drums strike ALL enemies.',
    lines: {
      join: '"The sky has been bored for a thousand years. You, little hero, sound LOUD. I like loud."',
      quips: ['Raijin: "Is that thunder? No. That is me clearing my throat."', 'Raijin: "Your world has electric guitars? Take me there. Immediately."', 'Raijin: "Every storm is a drum solo. Most people just don\'t clap."'],
      down: 'Raijin: "The drums… fall silent…"',
      eve: 'Raijin: "Tomorrow I will play the loudest song the sky has ever heard. Stay close, so you can hear the good part."',
      farewell: '"When you hear thunder on a quiet night, that\'s me saying hello. Clap, will you?"',
      ending: 'Raijin became the god of storms AND music. Every thunderstorm in Aerthal now has a recognizable beat.',
    } },
  ophelia: { legendary: true, name: 'Ophelia', title: 'Saint of the Last Light', icon: '🕯️', hp: 42, ac: 16, hit: 7, dmg: [2, 6, 3], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'heal', name: 'Last Light', dmg: [6, 6, 8] },
    desc: '⭐ LEGENDARY. The greatest healer in Aerthal: huge heals for anyone below 60% HP.',
    lines: {
      join: '"I lit a candle for every hero on the ledger. Forty-six candles. I would very much like not to light a forty-seventh."',
      quips: ['Ophelia: "Hold still. You\'re bleeding on my robes, and they\'re white. Were white."', 'Ophelia: "A miracle is just kindness that shows up on time."', 'Ophelia: "I don\'t pray to her anymore. I pray to whoever is listening. Lately that\'s you."'],
      down: 'Ophelia: "The light… is still… here…"',
      eve: 'Ophelia: "I blew out all forty-six candles tonight. Tomorrow, nobody else gets one."',
      farewell: '"Take this candle. Light it when it\'s dark. It will never burn out, because I asked it nicely."',
      ending: 'Ophelia founded a hospital where no one is ever turned away. Its doors are lit by forty-six candles, and none of them is for you.',
    } },
  ragnar: { legendary: true, name: 'Ragnar', title: 'The Undying Berserker', icon: '🪓', hp: 85, ac: 15, hit: 9, dmg: [2, 8, 4], attacks: 2, dmgType: 'phys',
    ability: { type: 'drain', name: 'Blood Feast' },
    desc: '⭐ LEGENDARY. Attacks twice per turn and heals himself for every point of damage he deals. Almost impossible to keep down.',
    lines: {
      join: '"HAH! A tiny hero with a big skill! I have died nine times and gotten bored every time. Let us see if YOU are more fun!"',
      quips: ['Ragnar: "Pain is just the body\'s way of saying \'MORE!\'"', 'Ragnar: "In my homeland we fight bears for breakfast. The bears are getting worried."', 'Ragnar: "Your melon bun is a fine weapon. Hit someone with it."'],
      down: 'Ragnar: "HAH… only… a flesh wound…"',
      eve: 'Ragnar: "I am not afraid of death. I am afraid of the battle ending. Tomorrow, let it last a long time, little friend."',
      farewell: '"Live loud! Die old! And if anyone bothers you, say my name very loudly."',
      ending: 'Ragnar opened a training hall where every lesson begins with yelling. Attendance is excellent. Nobody knows why.',
    } },
  yamato: { legendary: true, name: 'Yamato', title: 'The Sword Saint', icon: '🎌', hp: 58, ac: 18, hit: 10, dmg: [2, 6, 6], attacks: 2, crit: 17, dmgType: 'phys',
    ability: { type: 'counter', name: 'Mirror of a Thousand Blades' },
    desc: '⭐ LEGENDARY. Two strikes per turn, crits on 17–20, and he cuts down anyone who attacks him.',
    lines: {
      join: '"I have trained for sixty years to cut the one thing that cannot be cut. I think it is in that citadel. Let us find out."',
      quips: ['Yamato: "A blade is a question. A cut is the answer."', 'Yamato: "You hold your weapon like a shopping bag. We will fix this."', 'Yamato: "I once cut a waterfall in half. It was very rude about it."'],
      down: 'Yamato: "…A good cut. A very good cut."',
      eve: 'Yamato sharpens his blade in silence for an hour, then sharpens yours, then quietly says: "Ready."',
      farewell: '"Your sword arm is finally honest. Keep it that way. That is the only lesson there is."',
      ending: 'Yamato vanished into the mountains to find the one thing that cannot be cut. Travelers say they sometimes hear a single, perfect slice in the wind.',
    } },
  // ---- EX companions (offered from chapter 10) ----
  astraea: { ex: true, name: 'Astraea', title: 'The Star Devourer', icon: '🪐', hp: 70, ac: 18, hit: 11, dmg: [3, 8, 6], attacks: 1, ranged: true, dmgType: 'magic',
    ability: { type: 'aoe', name: 'Collapse of Heaven', every: 2, dmg: [5, 8, 8], healPct: 0.12, fp: 1 },
    desc: '🔥 EX. A goddess of a dead world. Gives you +1 Focus every turn, and every 2nd turn crushes ALL enemies with falling stars while healing your party 12%.',
    lines: {
      join: '"My world ended a long time ago. I ate its stars so they would not be alone. Yours still has stars. Let us keep it that way."',
      quips: ['Astraea: "Your sun is very small. I find it adorable."', 'Astraea: "In my world, gods were made of starlight. Yours seem to be made of paperwork."', 'Astraea: "I have eaten nine hundred stars. Your melon bun is still the best thing I have tasted."'],
      down: 'Astraea: "A star… falling… how poetic…"',
      eve: 'Astraea: "Tomorrow, if your goddess falls, I will not let this sky go dark. That is a promise from one god to a world."',
      farewell: '"Look up on clear nights. One of those stars will be new. That one is me, waving."',
      ending: 'Astraea hung a new constellation over Aerthal: a melon bun. Astronomers are furious. Children love it.',
    } },
  chronos: { ex: true, name: 'Chronos', title: 'Keeper of the Last Second', icon: '⌚', hp: 64, ac: 19, hit: 11, dmg: [2, 10, 7], attacks: 2, dmgType: 'phys',
    ability: { type: 'inspire', name: 'Borrowed Time', fp: 1 },
    desc: '🔥 EX. Strikes twice per turn and bends time for you: +2 Focus every single turn.',
    lines: {
      join: '"I have watched this exact moment eleven thousand times. In every version, you ask me to join. In every version, I say yes. Shall we skip ahead?"',
      quips: ['Chronos: "You will trip in four seconds. Three. Two…"', 'Chronos: "I have already read the ending. No spoilers. …It is good, though."', 'Chronos: "Your 7 AM load-in? I could make it 6:59. You\'re welcome."'],
      down: 'Chronos: "Ah. I did not see THIS timeline…"',
      eve: 'Chronos: "I have seen tomorrow many times. Tonight is the only part I have never watched. I would like to just… be here for it."',
      farewell: '"We will meet again. I know, because I have already been there. You were wearing a terrible hat."',
      ending: 'Chronos returned the stolen time to everyone who ever waited for something. Lines in Aerthal now move strangely fast.',
    } },
  nidhogg: { ex: true, name: 'Nidhogg', title: 'The World Serpent', icon: '🐍', hp: 130, ac: 19, hit: 10, dmg: [2, 10, 6], attacks: 2, dmgType: 'phys',
    ability: { type: 'taunt', name: 'Coils of the World' },
    desc: '🔥 EX. A serpent that once circled the whole world. 130 HP, two bites per turn, and every enemy is drawn to attack it instead of you.',
    lines: {
      join: '*An enormous serpent uncoils from the mountain itself. "I have guarded the roots of the world for an age. The roots are sick. You are the cure. I will guard you instead."*',
      quips: ['Nidhogg: "Hsssss. That is not a threat. I am laughing."', 'Nidhogg is curled around the whole campsite. It is surprisingly cozy.', 'Nidhogg: "I once swallowed a mountain. It tasted like regret and gravel."'],
      down: 'Nidhogg: "The world… still turns… even without me…"',
      eve: 'Nidhogg wraps around your entire party for the night. Nothing in Aerthal would dare to come near.',
      farewell: '"When the earth trembles a little, gently, that is me rolling over in my sleep. Do not worry. I will always be under you."',
      ending: 'Nidhogg went back to the roots of the world and healed them. Earthquakes in Aerthal are now very rare and very polite.',
    } },
  aden: { unique: true, name: 'Aden', title: 'The Fallen Hero', icon: '🤺', hp: 44, ac: 16, hit: 7, dmg: [1, 10, 4], attacks: 1, dmgType: 'phys',
    ability: { type: 'aoe', name: 'Hero\'s Requiem', every: 3, dmg: [2, 8, 2] },
    desc: 'The hero before you. Every 3rd turn: Hero\'s Requiem hits ALL enemies.',
    lines: {
      join: '"…Ten years I\'ve guarded this pass alone. Fine. One more fight. Let\'s finish it properly this time."',
      quips: ['Aden: "You still have a melon bun? …Can I have a bite? It\'s been ten years."', 'Aden: "My cheat skill was called Hero\'s Blade. Sounded cool at sixteen."', 'Aden: "Do they still make that one game? The one with the… never mind."'],
      down: 'Aden: "Not… again…"',
      eve: 'Aden: "Last time I was here, I was the only one who walked out. This time, we all walk out. That\'s an order, senpai."',
      farewell: '"Hey. Thanks for not leaving me on that bridge." He bumps his fist against yours. "Senpai."',
      ending: 'Aden finally went home. He is twenty-six now, with no résumé and a sword callus, and he has never been happier.',
    } },
};

/* ---------------------------------- Relics ----------------------------------
 * apply(p) runs once when gained. Flags are read by the engine in game.js.
 * unique: only obtainable through the story.
 * --------------------------------------------------------------------------- */
const ITEMS = {
  ring: { name: 'Ring of Protection', icon: '💍', desc: '+2 AC.', apply(p) { p.flags.acBonus += 2; } },
  amulet: { name: 'Amulet of Vigor', icon: '📿', desc: '+25 max HP.', apply(p) { p.bonusHp += 25; } },
  gauntlets: { name: 'Ogre Gauntlets', icon: '🧤', desc: '+2 STR, +1 CON.', apply(p) { p.stats.STR += 2; p.stats.CON += 1; } },
  boots: { name: 'Boots of Haste', icon: '👢', desc: '+1 extra attack every turn.', apply(p) { p.flags.extraAttacks += 1; } },
  cloak: { name: 'Elven Cloak', icon: '🧥', desc: '+2 DEX and 15% chance to dodge attacks.', apply(p) { p.stats.DEX += 2; p.flags.evasion += 0.15; } },
  satchel: { name: 'Bottomless Satchel', icon: '👜', desc: '+3 potions now. Potions heal 50% more.', apply(p) { p.potions += 3; p.flags.potionBoost += 0.5; } },
  fang: { name: 'Vampire Fang', icon: '🦷', desc: 'Heal for 15% of the damage you deal.', apply(p) { p.flags.lifesteal += 0.15; } },
  orb: { name: 'Thunder Orb', icon: '🌩️', desc: 'Start of each turn: lightning hits ALL enemies for 1d6.', apply(p) { p.flags.thunder += 1; } },
  feather: { name: 'Phoenix Feather', icon: '🪶', desc: 'When you would die, revive once at full HP.', apply(p) { p.flags.reviveCharges += 1; } },
  coin: { name: 'Lucky Coin', icon: '🪙', desc: '+2 LUK and +1 crit range.', apply(p) { p.stats.LUK += 2; p.flags.critBonus += 1; } },
  tome: { name: 'Tome of Insight', icon: '📕', desc: '+2 INT. OP skill cooldown −1.', apply(p) { p.stats.INT += 2; p.flags.skillCdr += 1; } },
  hourglass: { name: 'Sands of Haste', icon: '⏳', desc: '+1 DEX. Start every battle with +2 Focus.', apply(p) { p.stats.DEX += 1; p.flags.startFp += 2; } },
  banner: { name: 'War Banner', icon: '🚩', desc: 'Companions deal +3 damage and gain +2 AC.', apply(p) { p.flags.allyDmg += 3; p.flags.allyAc += 2; } },
  charm: { name: 'Healer\'s Charm', icon: '💗', desc: 'Your whole party regenerates 5% max HP each turn.', apply(p) { p.flags.partyRegen += 0.05; } },
  thornmail: { name: 'Thornmail', icon: '🌵', desc: 'Enemies that hit you take 1d8 damage.', apply(p) { p.flags.thorns += 1; } },
  scale: { name: 'Dragon Scale', icon: '🔶', desc: 'Reduce all damage you take by 3.', apply(p) { p.flags.armor += 3; } },
  crown: { name: 'Midas Crown', icon: '💰', desc: '+40 gold now. +50% gold from battles.', apply(p) { p.gold += 40; p.flags.goldMult += 0.5; } },
  grimoire: { name: 'Echo Grimoire', icon: '📗', desc: '30% chance your OP skill doesn\'t go on cooldown.', apply(p) { p.flags.echo += 0.3; } },
  crystal: { name: 'Focus Crystal', icon: '💠', desc: '+1 Focus every turn and +2 max Focus.', apply(p) { p.flags.fpRegen += 1; p.flags.maxFp += 2; } },
  venom: { name: 'Venom Vial', icon: '🧪', desc: 'Your weapon hits apply 2 Poison.', apply(p) { p.flags.poisonOnHit += 2; } },
  ember: { name: 'Ember Ring', icon: '🔥', desc: 'Your magic damage sets enemies on fire (Burn 2 turns).', apply(p) { p.flags.burnOnMagic = true; } },
  monocle: { name: 'Scholar\'s Monocle', icon: '🧐', desc: '+2 INT and +1 to hit.', apply(p) { p.stats.INT += 2; p.flags.hitBonus += 1; } },
  anchor: { name: 'Captain\'s Anchor', icon: '⚓', desc: 'Defending gives +2 extra Focus and heals twice as much.', apply(p) { p.flags.defendBonus = true; } },
  compass: { name: 'Hero\'s Compass', icon: '🧭', desc: '+2 to every event skill check, +25% gold.', apply(p) { p.flags.eventBonus += 2; p.flags.goldMult += 0.25; } },
  frost_heart: { name: 'Frozen Heart', icon: '❄️', desc: 'Your weapon hits have a 15% chance to Freeze normal enemies.', apply(p) { p.flags.freezeChance += 0.15; } },
  leaf: { name: 'Sylvan Leaf', icon: '🍃', desc: 'Your whole party regenerates 4% max HP each turn. +1 CON.', apply(p) { p.flags.partyRegen += 0.04; p.stats.CON += 1; } },
  bell: { name: 'Temple Bell', icon: '🔔', desc: 'The first enemy round of every battle deals no damage.', apply(p) { p.flags.openingBarrier = true; } },
  urn: { name: 'Soul Urn', icon: '⚱️', desc: 'Once per battle, a companion who falls gets back up at 30% HP.', apply(p) { p.flags.companionRevive = true; } },
  mask: { name: 'Jester\'s Mask', icon: '🎭', desc: 'Enemies get −2 to hit you. +1 LUK.', apply(p) { p.flags.enemyHitMalus += 2; p.stats.LUK += 1; } },
  gear: { name: 'Overclock Gear', icon: '⚙️', desc: '+1 max Focus. Arts and techniques cost 1 less Focus (minimum 1).', apply(p) { p.flags.maxFp += 1; p.flags.artDiscount += 1; } },
  trumpet: { name: 'Hero\'s Trumpet', icon: '🎺', desc: 'Companions get +2 to hit and +2 damage.', apply(p) { p.flags.allyHit += 2; p.flags.allyDmg += 2; } },
  diamond: { name: 'Diamond Mirror', icon: '💎', desc: 'Reflect 25% of damage you take back at the attacker.', apply(p) { p.flags.reflect += 0.25; } },
  teacup: { name: 'Grandma\'s Teacup', icon: '🍵', desc: 'Your potions also heal every companion for half as much.', apply(p) { p.flags.potionParty = true; } },
  hiking: { name: 'Seven-League Boots', icon: '🥾', desc: '+1 DEX and +2 AC.', apply(p) { p.stats.DEX += 1; p.flags.acBonus += 2; } },
  golden_bun: { name: 'Golden Melon Bun', icon: '🥐', desc: '+1 to ALL stats. It\'s warm. It\'s always warm.', apply(p) { for (const k of STAT_KEYS) p.stats[k] += 1; } },
  whetstone: { name: 'Dwarven Whetstone', icon: '🪨', desc: '+3 damage on every weapon hit.', apply(p) { p.flags.weaponDmg += 3; } },
  wolf_pelt: { name: 'Wolf Pelt Cloak', icon: '🐺', desc: '+1 DEX, +1 CON and +12 max HP.', apply(p) { p.stats.DEX += 1; p.stats.CON += 1; p.bonusHp += 12; } },
  cursed_eye: { name: 'Cursed Eye', icon: '👁️', desc: '+3 crit range, but −10 max HP. Worth it?', apply(p) { p.flags.critBonus += 3; p.bonusHp -= 10; } },
  mana_flask: { name: 'Mana Flask', icon: '🧴', desc: 'Start every battle with +3 Focus.', apply(p) { p.flags.startFp += 3; } },
  bloodstone: { name: 'Bloodstone', icon: '🔴', desc: '+1 STR. Heal for 10% of the damage you deal.', apply(p) { p.stats.STR += 1; p.flags.lifesteal += 0.1; } },
  wind_chime: { name: 'Wind Chime', icon: '🎐', desc: 'Your party regenerates 3% max HP each turn. +1 LUK.', apply(p) { p.flags.partyRegen += 0.03; p.stats.LUK += 1; } },
  lodestone: { name: 'Lodestone', icon: '🧲', desc: '+40% gold from battles. Coins just stick to you.', apply(p) { p.flags.goldMult += 0.4; } },
  war_drum: { name: 'War Drum', icon: '🥁', desc: 'Companions get +1 to hit and +3 damage.', apply(p) { p.flags.allyHit += 1; p.flags.allyDmg += 3; } },
  chain_mail: { name: 'Chain Mail', icon: '⛓️', desc: '+1 AC and reduce all damage you take by 2.', apply(p) { p.flags.acBonus += 1; p.flags.armor += 2; } },
  sage_ring: { name: 'Sage\'s Ring', icon: '💫', desc: 'All technique cooldowns −1. +1 INT.', apply(p) { p.flags.techCdr += 1; p.stats.INT += 1; } },
  clover: { name: 'Four-Leaf Clover', icon: '🍀', desc: '+3 to every event skill check and +1 LUK.', apply(p) { p.flags.eventBonus += 3; p.stats.LUK += 1; } },
  // ---- Legendary relics (offered from chapter 6) ----
  first_crown: { legendary: true, name: 'Crown of the First Hero', icon: '👑', desc: '⭐ LEGENDARY. +2 to ALL stats, +1 extra attack and +1 Focus every turn.',
    apply(p) { for (const k of STAT_KEYS) p.stats[k] += 2; p.flags.extraAttacks += 1; p.flags.fpRegen += 1; } },
  dragon_heart: { legendary: true, name: 'Heart of the Elder Dragon', icon: '❤️‍🔥', desc: '⭐ LEGENDARY. +50 max HP, regenerate 7% HP every turn, and your weapon hits Burn enemies.',
    apply(p) { p.bonusHp += 50; p.flags.regen += 0.07; p.flags.burnOnHit = true; } },
  eternity_glass: { legendary: true, name: 'Hourglass of Eternity', icon: '⌛', desc: '⭐ LEGENDARY. OP skill cooldown −2, all technique cooldowns −1, and you start every battle with full Focus.',
    apply(p) { p.flags.skillCdr += 2; p.flags.techCdr += 1; p.flags.foresightFp = true; } },
  world_seed: { legendary: true, name: 'Seed of the World Tree', icon: '🌱', desc: '⭐ LEGENDARY. +40 max HP, and your whole party regenerates 6% max HP every turn.',
    apply(p) { p.bonusHp += 40; p.flags.partyRegen += 0.06; } },
  demon_eye: { legendary: true, name: 'Eye of the Demon King', icon: '👁️‍🗨️', desc: '⭐ LEGENDARY. +3 to hit, +4 crit range, and you heal for 15% of the damage you deal.',
    apply(p) { p.flags.hitBonus += 3; p.flags.critBonus += 4; p.flags.lifesteal += 0.15; } },
  titan_gauntlet: { legendary: true, name: 'Gauntlet of the Titans', icon: '🦾', desc: '⭐ LEGENDARY. +3 STR, +3 CON, and +6 damage on every weapon hit.',
    apply(p) { p.stats.STR += 3; p.stats.CON += 3; p.flags.weaponDmg += 6; } },
  star_aegis: { legendary: true, name: 'Aegis of the Fallen Star', icon: '🌠', desc: '⭐ LEGENDARY. +5 AC, reduce all damage you take by 4, and reflect 30% of it back.',
    apply(p) { p.flags.acBonus += 5; p.flags.armor += 4; p.flags.reflect += 0.3; } },
  // ---- EX relics (offered from chapter 10) ----
  genesis_sun: { ex: true, name: 'Sun of Genesis', icon: '☀️', desc: '🔥 EX. +5 to ALL stats and +60 max HP. A tiny sun that remembers the first morning.',
    apply(p) { for (const k of STAT_KEYS) p.stats[k] += 5; p.bonusHp += 60; } },
  void_crown: { ex: true, name: 'Crown of the Void', icon: '⚫', desc: '🔥 EX. OP skill cooldown −3, all technique cooldowns −2, and a 35% chance your OP skill doesn\'t go on cooldown.',
    apply(p) { p.flags.skillCdr += 3; p.flags.techCdr += 2; p.flags.echo += 0.35; } },
  infinite_bun: { ex: true, name: 'The Infinite Melon Bun', icon: '🍈', desc: '🔥 EX. +2 resurrections, every potion heals to full, and your whole party regenerates 10% HP every turn. It never runs out. Nobody knows how.',
    apply(p) { p.flags.reviveCharges += 2; p.flags.fullPotions = true; p.flags.partyRegen += 0.1; } },
  // story-only relics
  aden_blade: { unique: true, name: 'Blade of the First Summoned', icon: '🗡️', desc: '+2 to hit, +1d8 damage on every hit. It hums with regret.',
    apply(p) { p.flags.hitBonus += 2; p.flags.bonusDice += 1; } },
  oath_shield: { unique: true, name: 'Morr\'s Oathkeeper', icon: '🛡️', desc: '+3 AC and +20 max HP. A promise, made of iron.',
    apply(p) { p.flags.acBonus += 3; p.bonusHp += 20; } },
  moon_bow: { unique: true, name: 'Queen\'s Moonbow Charm', icon: '🌙', desc: 'Companions deal +4 damage. The elves are watching over you.',
    apply(p) { p.flags.allyDmg += 4; } },
  abyss_pearl: { unique: true, name: 'Pearl of the Abyss', icon: '🦪', desc: '+25 max HP and reduce all damage you take by 2. It hums like the deep sea.',
    apply(p) { p.bonusHp += 25; p.flags.armor += 2; } },
  blueprint: { unique: true, name: 'Yuki\'s Blueprints', icon: '📐', desc: '+2 INT. Arts and techniques cost 1 less Focus.',
    apply(p) { p.stats.INT += 2; p.flags.artDiscount += 1; } },
  seraph_feather: { unique: true, name: 'Seraphiel\'s Feather', icon: '🪶', desc: '+30 max HP and +1 revive. The first prayer ever spoken, given form.',
    apply(p) { p.bonusHp += 30; p.flags.reviveCharges += 1; } },
  ledger: { unique: true, name: 'The Ledger of the Summoned', icon: '📖', desc: '+2 INT, +2 LUK. Forty-seven names, and yours.',
    apply(p) { p.stats.INT += 2; p.stats.LUK += 2; } },
};
