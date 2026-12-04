'use strict';
/* ---------------------------------- Events ----------------------------------
 * choice.check: { stat, dc } rolls a d20 skill check. run(G, success) -> HTML.
 * --------------------------------------------------------------------------- */
const EVENTS = [
  { id: 'cat', icon: '🐈', title: 'A Cat in a Tree',
    text: 'A crying village child points up a tall tree. A very unbothered cat stares down at you.',
    choices: [
      { label: 'Climb up and rescue it', check: { stat: 'DEX', dc: 12 },
        run(G, ok) {
          if (ok) { G.gold(30); G.stat('LUK', 1); return 'You grab the cat and land gracefully. The parents reward you with 30 gold. Good karma: +1 LUK.'; }
          return `The branch snaps. You land on your back and the cat lands on your face. ${G.hurt(G.roll(1, 6))}`;
        } },
      { label: 'Throw a pebble near it', check: { stat: 'LUK', dc: 10 },
        run(G, ok) {
          if (ok) { G.gold(15); return 'The cat hops down by itself, as if that was the plan all along. The child gives you 15 gold of allowance.'; }
          return 'The pebble bounces off the tree and hits you. The child laughs. Nothing gained.';
        } },
      { label: 'Walk away', run() { return 'You walk away. The cat judges you silently.'; } },
    ] },
  { id: 'shrine', icon: '⛩️', title: 'Forgotten Shrine',
    text: 'Moss-covered stone with faintly glowing runes. Something old is listening.',
    choices: [
      { label: 'Pray to the unknown god', check: { stat: 'LUK', dc: 12 },
        run(G, ok) {
          const s = G.randomStat();
          if (ok) { G.stat(s, 2); return `Warm light fills you. +2 ${s}! (It wasn't the Goddess. It was someone much nicer.)`; }
          G.stat(s, -1); return `The runes flash red. A minor curse: −1 ${s}.`;
        } },
      { label: 'Study the runes', check: { stat: 'INT', dc: 13 },
        run(G, ok) {
          if (ok) return `The runes describe the very first summoning, 300 years ago. The summoned man's name has been scratched out. ${G.xp(120)}`;
          return 'It\'s just a grocery list in an ancient language. You wasted an hour.';
        } },
      { label: 'Leave it alone', run() { return 'Some things are better left undisturbed.'; } },
    ] },
  { id: 'chest', icon: '🧰', title: 'Suspicious Chest',
    text: 'A treasure chest sits alone in a clearing. Totally not a trap. Probably.',
    choices: [
      { label: 'Disarm and open carefully', check: { stat: 'DEX', dc: 13 },
        run(G, ok) {
          if (ok) { G.gold(50); G.potion(1); return 'Click. The trap is disabled. Inside: 50 gold and a potion!'; }
          return `A needle stabs your finger. Poison! ${G.hurt(G.roll(2, 6))}`;
        } },
      { label: 'Smash it open', check: { stat: 'STR', dc: 12 },
        run(G, ok) {
          if (ok) { G.gold(30); return 'The lid flies off. 30 gold, plus a few broken things you didn\'t need.'; }
          return 'You hurt your hand. The chest turns out to be a Mimic, which yawns and walks away.';
        } },
      { label: 'Leave it', run() { return 'Wisdom: the rarest stat of all.'; } },
    ] },
  { id: 'bandits', icon: '🏴', title: 'Toll Bandits',
    text: '"Oi! Toll road. 20 gold or we get stabby." Three bandits block the road, one of them yawning.',
    choices: [
      { label: 'Pay 20 gold',
        run(G) {
          if (G.player.gold >= 20) { G.gold(-20); return 'You pay. They wave you through, almost politely.'; }
          return `You don't have 20 gold. They rough you up out of pity. ${G.hurt(G.roll(1, 6))}`;
        } },
      { label: 'Intimidate them', check: { stat: 'STR', dc: 14 },
        run(G, ok) {
          if (ok) { G.gold(40); return 'You crack your knuckles. They drop 40 gold and run.'; }
          G.gold(-Math.min(20, G.player.gold)); return `They laugh, punch you, and take some gold anyway. ${G.hurt(G.roll(2, 6))}`;
        } },
      { label: 'Outsmart them with "modern knowledge"', check: { stat: 'INT', dc: 12 },
        run(G, ok) {
          if (ok) { G.gold(25); return `You explain compound interest. They pay YOU 25 gold for "financial advice". ${G.xp(60)}`; }
          return `They don't understand a word and get angry. ${G.hurt(G.roll(1, 8))}`;
        } },
    ] },
  { id: 'guild', icon: '🏛️', title: 'Adventurer\'s Guild',
    text: 'The receptionist asks you to place your hand on the mana-measuring crystal. It shatters instantly. The whole guild goes silent.',
    choices: [
      { label: '"Was… was that bad?" (act humble)',
        run(G) { G.stat('LUK', 1); G.gold(40); return 'Everyone whispers about the mysterious, humble newcomer. +1 LUK, and the guild pays you a 40 gold "sign-up bonus".'; } },
      { label: '"Heh. As expected." (show off)',
        run(G) { G.potion(1); return `You get instantly promoted to S-rank and receive a free potion. ${G.xp(100)}`; } },
    ] },
  { id: 'mushroom', icon: '🍄', title: 'Glowing Mushroom',
    text: 'A big purple mushroom glows softly. Your stomach growls. You haven\'t eaten since you were reincarnated.',
    choices: [
      { label: 'Eat it', check: { stat: 'CON', dc: 12 },
        run(G, ok) {
          if (ok) { G.maxHp(10); return 'Delicious AND magical! Your body grows tougher: +10 max HP permanently.'; }
          return `You see colors that don't exist for an hour. ${G.hurt(G.roll(1, 8))}`;
        } },
      { label: 'Analyze it first', check: { stat: 'INT', dc: 11 },
        run(G, ok) {
          if (ok) { G.potion(1); return 'You recognize it as a potion ingredient and brew a potion. +1 potion.'; }
          return 'You stare at it for a long time. It stares back. Nothing happens.';
        } },
      { label: 'Not today', run() { return 'You eye the melon bun from Earth, then put it back. Not yet. It feels like it\'s meant for something.'; } },
    ] },
  { id: 'statue', icon: '🗽', title: 'The Goddess Statue',
    text: 'A roadside statue of the Goddess who summoned you suddenly speaks: "So? Enjoying your new life?"',
    choices: [
      { label: '"Honestly? I miss my bed."', run(G) { G.healAll(1); return 'She giggles. "Fair." Your whole party feels completely rested. HP fully restored.'; } },
      { label: '"Best day of my life!"', run(G) { G.stat('LUK', 2); return '"I KNEW you\'d like it!" She blesses you happily. +2 LUK.'; } },
      { label: '"What happened to the heroes before me?"', run(G) { return `A long pause. "…Next question!" The statue goes silent. You feel watched. ${G.xp(80)}`; } },
    ] },
  { id: 'tavern', icon: '🍺', title: 'The Crooked Tankard',
    text: 'A roadside tavern. A drunk old man insists he once arm-wrestled the Demon Lord. A bard plays badly in the corner.',
    choices: [
      { label: 'Arm-wrestle the old man', check: { stat: 'STR', dc: 13 },
        run(G, ok) {
          if (ok) { G.gold(35); return 'You win! He pays up with 35 gold and whispers, "Anderlan cried when he lost too. Said he missed his mother\'s cooking."'; }
          return `He slams your arm into the table. ${G.hurt(G.roll(1, 4))} "Hah! Anderlan was stronger, but you'll do."`;
        } },
      { label: 'Buy everyone a round (15 gold)',
        run(G) {
          if (G.player.gold < 15) return 'You can\'t afford it. The bard plays a sad song about you specifically.';
          G.gold(-15); G.healAll(1); return `The whole tavern cheers your name. You leave fully rested, with a bard's song stuck in your head. ${G.xp(40)}`;
        } },
      { label: 'Teach them a drinking game from Earth', check: { stat: 'LUK', dc: 11 },
        run(G, ok) {
          if (ok) { G.potion(2); return 'It becomes a sensation. The owner gives you 2 potions "for the culture".'; }
          return `You lose your own game. Badly. ${G.hurt(G.roll(1, 6))}`;
        } },
    ] },
  { id: 'refugees', icon: '🧳', title: 'Refugees on the Road',
    text: 'A family flees south. "The land around the citadel is dying," the mother says. "The crops turn grey overnight."',
    choices: [
      { label: 'Give them 20 gold',
        run(G) {
          if (G.player.gold < 20) { G.stat('LUK', 1); return 'You have nothing to give, but you walk with them for a while. They give you a lucky charm made of straw. +1 LUK.'; }
          G.gold(-20); G.stat('LUK', 2); return 'They bow deeply. The little girl gives you a straw charm. It seems to hum. +2 LUK.';
        } },
      { label: 'Ask what they saw', check: { stat: 'INT', dc: 10 },
        run(G, ok) {
          if (ok) return `They describe a huge swirling light above the citadel, "like a window to somewhere bright." ${G.xp(70)}`;
          return 'They\'re too scared to talk much. You wish them luck.';
        } },
    ] },
  { id: 'frozen_lake', icon: '🧊', title: 'The Frozen Lake',
    text: 'A frozen lake blocks the road. Under the ice, something glitters, and something else moves.',
    choices: [
      { label: 'Cross carefully', check: { stat: 'DEX', dc: 13 },
        run(G, ok) {
          if (ok) { G.gold(40); return 'You glide across like a figure skater and chip a pouch of old coins out of the ice. +40 gold.'; }
          return `CRACK. You go in up to your waist. It is extremely cold. ${G.hurt(G.roll(2, 6))}`;
        } },
      { label: 'Smash the ice for the treasure', check: { stat: 'STR', dc: 14 },
        run(G, ok) {
          if (ok) { G.potion(2); G.gold(20); return 'You haul up a frozen adventurer\'s pack: 2 potions and 20 gold. Rest in peace, whoever you were.'; }
          return `The "something else" bites you. ${G.hurt(G.roll(2, 8))}`;
        } },
      { label: 'Walk the long way around', run(G) { return `It takes all day. You use the time to think. ${G.xp(60)}`; } },
    ] },
  { id: 'elf_market', icon: '🛍️', title: 'The Night Market',
    text: 'Lanterns hang from the trees. Merchants of every species sell things you cannot name. A hooded figure offers you a "mystery box" for 30 gold.',
    choices: [
      { label: 'Buy the mystery box (30 gold)',
        run(G) {
          if (G.player.gold < 30) return 'You can\'t afford it. The hooded figure sighs dramatically and vanishes.';
          G.gold(-30);
          const r = G.roll(1, 6);
          if (r <= 2) return 'It\'s a rock. A very nice rock, though. You keep it.';
          if (r <= 4) { G.potion(2); return 'Two potions! Not bad.'; }
          const it = G.randomRelic(); return it ? `It\'s a relic! You got ${it.icon} <b>${it.name}</b>: ${it.desc}` : 'It\'s empty, except for a note: "you already have everything."';
        } },
      { label: 'Haggle with a dwarven smith', check: { stat: 'INT', dc: 13 },
        run(G, ok) {
          if (ok) { G.stat(G.player.weapon.stat, 1); return `You talk him into a free sharpening. +1 ${G.player.weapon.stat}.`; }
          G.gold(-Math.min(15, G.player.gold)); return 'You somehow end up paying him 15 gold for advice. The advice was "don\'t haggle with dwarves."';
        } },
      { label: 'Just enjoy the lights', run(G) { G.healAll(0.3); return 'You eat skewered things and watch fireflies. Everyone recovers 30% HP.'; } },
    ] },
  { id: 'ghost_child', icon: '👧', title: 'The Lost Ghost',
    text: 'A little ghost girl sits by the road, crying. "I can\'t find my house. It used to be right here." There is nothing here but grey dust.',
    choices: [
      { label: 'Help her look', check: { stat: 'LUK', dc: 12 },
        run(G, ok) {
          if (ok) { G.stat('LUK', 1); G.healAll(0.5); return 'You find a single doorframe half-buried in the dust. She smiles, says "thank you", and fades away peacefully. You feel lighter. +1 LUK, party healed 50%.'; }
          return 'You search until sunset. Nothing. She thanks you anyway, and waves until you\'re out of sight. It hurts more than any wound.';
        } },
      { label: 'Sing her a lullaby from Earth', run(G) { return `You only remember half the words. She falls asleep anyway, and fades. ${G.xp(120)}`; } },
      { label: 'Keep walking', run() { return 'You keep walking. You don\'t look back. That\'s probably worse.'; } },
    ] },
  { id: 'wanted', icon: '📜', title: 'Wanted Poster',
    text: 'A wanted poster is nailed to a tree: a bandit gang, 60 gold reward. The poster has a little map on it. The map is very bad.',
    choices: [
      { label: 'Track them down', check: { stat: 'INT', dc: 12 },
        run(G, ok) {
          if (ok) { G.gold(60); return `You find their camp, they surrender immediately when they see your face (rude), and you collect 60 gold. ${G.xp(80)}`; }
          return `You get lost and fall into a ravine. ${G.hurt(G.roll(2, 6))}`;
        } },
      { label: 'Fight them head-on', check: { stat: 'STR', dc: 13 },
        run(G, ok) {
          if (ok) { G.gold(60); return 'Short fight. 60 gold.'; }
          G.gold(20); return `Long fight. You win, barely. They had only 20 gold. ${G.hurt(G.roll(2, 8))}`;
        } },
      { label: 'Tear down the poster', run() { return 'Not your problem. Probably someone else\'s problem. Hopefully a lawyer\'s.'; } },
    ] },
  { id: 'fortune', icon: '🔮', title: 'The Fortune Teller',
    text: 'A fortune teller in a tent waves you in. "Ten gold for your future, hero. Twenty for a GOOD future."',
    choices: [
      { label: 'Pay 10 gold for a reading',
        run(G) {
          if (G.player.gold < 10) return '"No money, no future." She closes the tent flap in your face.';
          G.gold(-10); const s = G.randomStat(); G.stat(s, 1);
          return `"I see… a melon bun. And a great choice. And very sore feet." Strangely, you do feel a little different. +1 ${s}.`;
        } },
      { label: 'Pay 20 gold for a GOOD reading',
        run(G) {
          if (G.player.gold < 20) return '"Your future is poor. Literally."';
          G.gold(-20); G.maxHp(12); return '"You will live a long, long time." Something warm settles in your chest. +12 max HP.';
        } },
      { label: '"Do you know the Goddess?"', run(G) { return `She drops her crystal ball. "Know her? She owes me money." ${G.xp(70)}`; } },
    ] },
  { id: 'hot_spring', icon: '♨️', title: 'Hidden Hot Spring',
    text: 'Steam rises between the rocks: a natural hot spring, perfectly warm. Your entire body begs you to get in.',
    choices: [
      { label: 'Soak for an hour', run(G) { G.healAll(1); return 'Bliss. Every ache melts away. Your whole party is fully healed. Someone (Pochi, probably) gets into the water and turns it slightly jelly.'; } },
      { label: 'Train under the waterfall next to it', check: { stat: 'CON', dc: 13 },
        run(G, ok) {
          if (ok) { G.maxHp(10); return 'Very anime. Very effective. +10 max HP.'; }
          return `The waterfall wins. ${G.hurt(G.roll(1, 8))}`;
        } },
    ] },
];
