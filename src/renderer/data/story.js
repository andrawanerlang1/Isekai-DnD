'use strict';
/* ==========================================================================
 * STORY DATA — the 10-chapter route, crossroads, skill encounters (dojos),
 * story scenes and the epilogue. Functions receive G (see game.js).
 * ========================================================================== */

/* ------------------------------------ Route ---------------------------------
 * Node types: story (STORY id) · boon (crossroads: 1 companion + 1 relic)
 *   dojo (skill encounter: buy a technique OR a relic) · battle (enemies[] + intro)
 *   event (random EVENTS) · camp · merchant · fate (chapter-end OP skill wheel) · epilogue
 * A story with `chapter` starts a new chapter on the route bar.
 * --------------------------------------------------------------------------- */
const ROUTE = [
  // Chapter 1 — The Verdant Fields
  { type: 'story', id: 'arrival' },
  { type: 'boon', id: 'goddess_gift' },
  { type: 'battle', enemies: ['slime', 'slime', 'slime'], intro: 'Three slimes squelch out of the grass, wobbling menacingly. Well. As menacing as jelly can be.' },
  { type: 'event' },
  { type: 'battle', enemies: ['goblin', 'goblin_shaman', 'goblin'], intro: 'The goblins raiding Lumen spot you. Their shaman starts chanting something rude.' },
  { type: 'story', id: 'lumen' },
  { type: 'dojo', id: 'lumen_dojo' },
  { type: 'fate' },

  // Chapter 2 — The Whispering Woods
  { type: 'story', id: 'woods' },
  { type: 'battle', enemies: ['wolf', 'wolf'], intro: 'Two dire wolves circle you, eyes glowing. The trees whisper: "Ooh, here it comes."' },
  { type: 'event' },
  { type: 'camp' },
  { type: 'battle', enemies: ['goblin', 'orc', 'goblin'], intro: 'Orc Warlord Grukk rises from his throne of stolen chairs.' },
  { type: 'story', id: 'journal' },
  { type: 'boon', id: 'orc_camp' },
  { type: 'fate' },

  // Chapter 3 — The Port of Saltmere
  { type: 'story', id: 'saltmere' },
  { type: 'battle', enemies: ['pirate', 'gunner', 'pirate'], intro: 'A pirate press-gang is shaking down the fish market. "Oi! Fresh meat! The Captain\'s always hiring!"' },
  { type: 'event' },
  { type: 'story', id: 'bakery' },
  { type: 'dojo', id: 'duelists' },
  { type: 'battle', enemies: ['pirate', 'redfin', 'gunner'], intro: 'You row out to the flagship under a moonless sky. Captain Redfin is waiting on deck, grinning with far too many teeth.' },
  { type: 'story', id: 'harbor' },
  { type: 'merchant' },
  { type: 'fate' },

  // Chapter 4 — The Sunless Sea
  { type: 'story', id: 'voyage' },
  { type: 'battle', enemies: ['sahuagin', 'sahuagin'], intro: 'Scaled hands grab the railing. Sahuagin raiders swarm onto the deck!' },
  { type: 'event' },
  { type: 'battle', enemies: ['sahuagin', 'sea_witch', 'sahuagin'], intro: 'A Sea Witch rises from the waves on a pillar of black water, her raiders around her.' },
  { type: 'camp' },
  { type: 'battle', enemies: ['tentacle', 'kraken', 'tentacle'], intro: 'The sea goes perfectly still. Then the Kraken surfaces, and the sky goes dark.' },
  { type: 'story', id: 'kraken' },
  { type: 'boon', id: 'shipwreck' },
  { type: 'fate' },

  // Chapter 5 — The Ashen Pass
  { type: 'story', id: 'pass' },
  { type: 'battle', enemies: ['lava_hound', 'lava_hound'], intro: 'Two hounds made of cooling lava climb out of a fissure, steaming.' },
  { type: 'event' },
  { type: 'battle', enemies: ['aden'], intro: 'Aden rises and draws a blade that glows the same color as your status screen. "Then show me you\'re different."' },
  { type: 'story', id: 'aden' },
  { type: 'battle', enemies: ['harpy', 'harpy', 'harpy'], intro: 'A harpy flock nests on the far side of the bridge, and they do NOT like visitors.' },
  { type: 'boon', id: 'pass_shrine' },
  { type: 'camp' },
  { type: 'fate' },

  // Chapter 6 — The Sunken Library
  { type: 'story', id: 'library' },
  { type: 'battle', enemies: ['specter', 'tome', 'specter'], intro: 'Drowned scholars rise from the black water. "SHHHHHHH!" they scream.' },
  { type: 'event' },
  { type: 'dojo', id: 'forbidden' },
  { type: 'battle', enemies: ['specter', 'archivist', 'tome'], intro: 'At the bottom of the library, behind a desk piled with three centuries of paperwork, the Archivist looks up.' },
  { type: 'story', id: 'records' },
  { type: 'merchant' },
  { type: 'fate' },

  // Chapter 7 — Gearhold, the Clockwork City
  { type: 'story', id: 'gearhold' },
  { type: 'battle', enemies: ['clockwork', 'clockwork'], intro: '"HALT. UNREGISTERED ORGANIC. PRESENT YOUR PERMIT." You do not have a permit.' },
  { type: 'event' },
  { type: 'battle', enemies: ['clockwork', 'steam_golem'], intro: 'A Steam Golem thunders down the boulevard, whistling like an angry kettle.' },
  { type: 'dojo', id: 'engineers' },
  { type: 'battle', enemies: ['clockwork', 'chancellor', 'clockwork'], intro: 'In the brass parliament, the Iron Chancellor rises from a throne of gears.' },
  { type: 'story', id: 'chancellor' },
  { type: 'camp' },
  { type: 'fate' },

  // Chapter 8 — The Frozen Peaks
  { type: 'story', id: 'peaks' },
  { type: 'battle', enemies: ['yeti', 'yeti'], intro: 'Two yetis burst out of a snowbank, offended that you exist.' },
  { type: 'event' },
  { type: 'camp' },
  { type: 'battle', enemies: ['ice_wraith', 'yeti', 'ice_wraith'], intro: 'The wind starts screaming in voices. Ice wraiths circle a confused yeti and decide you look tastier.' },
  { type: 'story', id: 'tomas' },
  { type: 'battle', enemies: ['harpy', 'wyvern', 'harpy'], intro: 'Thunder splits the peak. A Storm Wyvern and its harpy flock dive from the clouds!' },
  { type: 'boon', id: 'wyvern_nest' },
  { type: 'fate' },

  // Chapter 9 — The Dragon's Spine
  { type: 'story', id: 'spine' },
  { type: 'battle', enemies: ['drake', 'cultist', 'drake'], intro: 'Robed cultists chant on a ledge while their fire drakes take off toward you.' },
  { type: 'event' },
  { type: 'dojo', id: 'dragon_monks' },
  { type: 'battle', enemies: ['cultist', 'drake', 'cultist'], intro: 'More cultists. More chanting. One of them is holding a very large egg and a very small knife.' },
  { type: 'camp' },
  { type: 'battle', enemies: ['vaelstrix'], intro: 'At the summit, a mountain moves. It is not a mountain. It is Vaelstrix, and she has opened one golden eye.' },
  { type: 'story', id: 'vaelstrix' },
  { type: 'fate' },

  // Chapter 10 — The Elven Kingdom of Sylvaris
  { type: 'story', id: 'sylvaris' },
  { type: 'battle', enemies: ['treant', 'treant'], intro: 'Two ancient trees, grey with blight, tear their roots out of the ground and lumber toward you.' },
  { type: 'event' },
  { type: 'dojo', id: 'moon_temple' },
  { type: 'battle', enemies: ['elf_assassin', 'sylas', 'elf_assassin'], intro: 'In the throne glade, the Queen\'s Champion nocks three arrows at once.' },
  { type: 'story', id: 'queen' },
  { type: 'boon', id: 'elven_gift' },
  { type: 'fate' },

  // Chapter 11 — The Dreaming Desert
  { type: 'story', id: 'desert' },
  { type: 'battle', enemies: ['scarab', 'mummy', 'scarab'], intro: 'The sand hisses. A swarm of scarabs boils up around a bandaged figure.' },
  { type: 'event' },
  { type: 'merchant' },
  { type: 'battle', enemies: ['sand_wurm'], intro: 'The dune in front of you inhales.' },
  { type: 'story', id: 'sphinx' },
  { type: 'camp' },
  { type: 'fate' },

  // Chapter 12 — The Grey Wastes
  { type: 'story', id: 'wastes' },
  { type: 'battle', enemies: ['ghoul', 'chaos_beast', 'ghoul'], intro: 'Things that used to be villagers shamble out of a grey farmhouse. Something worse follows them.' },
  { type: 'event' },
  { type: 'dojo', id: 'wastes_hermit' },
  { type: 'battle', enemies: ['ghoul', 'morr', 'ghoul'], intro: 'On a hill of grey ash stands a knight in armor three centuries old, a banner with a melon bun stitched on it hanging behind him.' },
  { type: 'story', id: 'morr' },
  { type: 'boon', id: 'wastes_caravan' },
  { type: 'fate' },

  // Chapter 13 — The Shattered Heaven
  { type: 'story', id: 'heaven' },
  { type: 'battle', enemies: ['sentinel', 'sentinel'], intro: 'Two angels made of glowing prayer-light turn toward you, their faces blank and gentle.' },
  { type: 'event' },
  { type: 'battle', enemies: ['sentinel', 'choir', 'sentinel'], intro: 'A choir of cherubs begins to sing. The angels around them grow brighter. And angrier.' },
  { type: 'camp' },
  { type: 'battle', enemies: ['choir', 'seraphiel', 'sentinel'], intro: 'On the last floating island, before a staircase of light, Seraphiel unfolds six wings.' },
  { type: 'story', id: 'seraphiel' },
  { type: 'merchant' },
  { type: 'fate' },

  // Chapter 14 — The Citadel Gates
  { type: 'story', id: 'citadel' },
  { type: 'battle', enemies: ['gargoyle', 'imp', 'gargoyle'], intro: 'The gate gargoyles crack open their stone eyes. An imp giggles between them.' },
  { type: 'event' },
  { type: 'dojo', id: 'sanctuary' },
  { type: 'battle', enemies: ['warden_sun', 'warden_moon'], intro: 'Two armored giants, one blazing gold and one silver, step out of the citadel gate and cross their spears.' },
  { type: 'story', id: 'eve' },
  { type: 'boon', id: 'last_gift' },
  { type: 'camp' },
  { type: 'fate' },

  // Chapter 15 — The Throne of Anderlan
  { type: 'story', id: 'throne' },
  { type: 'battle', enemies: ['imp', 'anderlan1', 'imp'], intro: 'Anderlan stands. The throne room ignites in violet fire. "Let\'s see what she gave you."' },
  { type: 'story', id: 'boss_break1' },
  { type: 'battle', enemies: ['anderlan2'], intro: 'The thing that was Anderlan unfolds to its full height and ROARS.' },
  { type: 'story', id: 'boss_break2' },
  { type: 'battle', enemies: ['portal_shard', 'anderlan3', 'portal_shard'], intro: 'The Heart of the Portal opens its eyes. Two shards begin to orbit, humming. Break the shards to break his shield.' },
  { type: 'story', id: 'finale_aftermath' },
  { type: 'story', id: 'finale_goddess' },
  { type: 'story', id: 'finale_choice' },
  { type: 'story', id: 'finale_farewell' },
  { type: 'epilogue' },
];

/* ------------------------ Crossroads (1 companion + 1 relic) ---------------- */
const BOONS = {
  goddess_gift: { icon: '👼', title: 'The Goddess\'s Starter Pack',
    text: () => 'The Goddess\'s voice crackles in your head like a bad phone signal: "Oh! I almost forgot the starter bonus! One <b>friend</b> from this world AND one divine <b>relic</b>. Choose quick, I have a meeting."' },
  orc_camp: { icon: '⛓️', title: 'The Orc Camp',
    text: () => 'Behind Grukk\'s tent are cages full of prisoners, some of them capable fighters itching for payback. Next to them sits the warlord\'s hoard of shiny loot.' },
  pass_shrine: { icon: '🕯️', title: 'The Shrine of Lost Heroes',
    text: () => 'At the far end of the bridge stands a shrine covered in offerings: school pins, keychains, a cracked phone. Travelers rest here. A few of them want to come with you, and the shrine keeper presses a relic into your hands "for luck".' },
  wyvern_nest: { icon: '🪺', title: 'The Wyvern\'s Nest',
    text: () => 'The wyvern\'s nest on the peak is full of glittering treasure. Some adventurers have been stuck up here for a week, and they\'re very grateful. Also, something in an egg is moving.' },
  shipwreck: { icon: '⚓', title: 'The Ship Graveyard',
    text: () => 'With the Kraken gone, the ink clears and you see it: hundreds of wrecked ships the Kraken sank over the centuries, rising slowly out of the calm water. On one of them, survivors wave. In another, a treasure chest glitters.' },
  elven_gift: { icon: '🍂', title: 'Gifts of Sylvaris',
    text: () => 'Whatever you decided about the Queen, many elves are grateful that someone finally told the truth. Some of them want to see the end of this story with their own eyes.' },
  last_gift: { icon: '🕯️', title: 'The Last Gift',
    text: () => 'At dawn, the ghost in the chapel lights every candle at once. "Every hero who died at these gates left something behind. And some of the living followed you all the way here. Take what you need. Go finish it."' },
  wastes_caravan: { icon: '🐫', title: 'The Last Caravan',
    text: () => 'A caravan of survivors is fleeing the Grey Wastes. When they hear where you\'re headed, their bravest step forward, and their merchant opens his most precious chest.' },
};

/* ------------------- Skill Encounters (buy a technique OR a relic) ---------- */
const DOJOS = {
  lumen_dojo: { icon: '🥋', title: 'Old Garrick\'s Backyard Dojo', relicPrice: 70,
    text: () => 'Behind the inn, a retired adventurer named Garrick runs a "dojo", which is a fence, a dummy and a lot of opinions. "Hero, eh? I can teach you a trick or two. Or sell you something from my glory days. Not both. I\'m retired, not generous."' },
  duelists: { icon: '🤺', title: 'Madame Coralie\'s Duelist Academy', relicPrice: 100,
    text: () => 'The most elegant building in Saltmere smells of salt, steel and perfume. Madame Coralie looks you up and down. "Your footwork is a crime. Pay, and I will fix one thing about you. Or buy a relic from my late husband\'s collection. One. Choose."' },
  forbidden: { icon: '📜', title: 'The Forbidden Section', relicPrice: 130,
    text: () => 'Behind a door marked FORBIDDEN (in seven languages and one drawing of a skull), the library\'s oldest ghost runs a tiny shop. "Knowledge has a price. So does stuff. Gold, please. One purchase per visitor. Library rules."' },
  engineers: { icon: '⚙️', title: 'The Gearhold Engineering Guild', relicPrice: 140,
    text: () => 'Behind a door marked AUTHORIZED PERSONNEL (scratched out; someone wrote "everyone welcome" in chalk), the city\'s last human engineers run a secret workshop. "Gold for gadgets. One deal per customer. The Chancellor taxes everything else."' },
  dragon_monks: { icon: '🐲', title: 'The Monastery of the Dragon\'s Breath', relicPrice: 160,
    text: () => 'Monks who learned their art by watching dragons fight live in a cave behind a waterfall of lava. "We teach the techniques of dragons. The price is steep. Dragons do not do discounts."' },
  moon_temple: { icon: '🌕', title: 'The Moon Temple of Sylvaris', relicPrice: 180,
    text: () => 'Elven monks meditate in a temple of living silverwood. The eldest opens one eye. "We teach those who pay, and we sell what the forest no longer needs. The forest is in a… capitalist mood this century."' },
  wastes_hermit: { icon: '🏚️', title: 'The Grey Hermit', relicPrice: 200,
    text: () => 'In the only green garden for a hundred miles lives a hermit who used to be the church\'s finest battle-instructor. "I trained heroes to die for her. Let me train one to live. Gold first. I have to eat."' },
  sanctuary: { icon: '⛪', title: 'The Last Sanctuary', relicPrice: 230,
    text: () => 'In the shadow of the citadel stands a ruined chapel where the ghost of a summoned hero, a girl in a sailor uniform, keeps a candle lit. "Every hero who came this way left something behind. Take one thing. Then go finish it. For all of us."' },
};

/* ----------------------------------- Story ----------------------------------
 * text(G) -> array of paragraphs (HTML). Optional choices[{label, when?(G), run(G)}].
 * G.name / G.skill are already HTML-escaped. G.pending({...}) sets modifiers for
 * the NEXT battle: preDamage, weaken, shardDamage, focus, allyDmg.
 * --------------------------------------------------------------------------- */
const STORY = {
  /* ------------------------------ Chapter 1 ------------------------------ */
  arrival: {
    chapter: { n: 1, title: 'The Verdant Fields' },
    icon: '🌄', title: 'A New World',
    text: (G) => [
      'You wake up in tall grass. The sky is the wrong shade of blue, and there are two moons hanging in it at noon, one of them faintly purple.',
      `Your right hand is holding a ${G.weapon}. Your left hand is still holding the melon bun. It's squished.`,
      `A chime rings inside your skull, like a phone notification:<br><span class="system">[SYSTEM] Welcome to Aerthal, ${G.name}.<br>Unique Skill acquired: ${G.skill}.<br>Main Quest: Defeat Demon Lord Anderlan, The Bringer of Chaos.<br>Reward: ???</span>`,
      G.deaths ? `Somehow, your body remembers dying. ${G.deaths > 1 ? `${G.deaths} times, in fact.` : 'Once.'} Your muscles remember the fights, too.` : 'On the horizon, smoke rises from a small village and you can hear screaming.',
      'Much closer, something is <i>squelching</i> toward you.',
      '<span class="tip">💡 Enemies show their <b>next move</b> on their card. Attacking builds ⚡ Focus, and weapon arts spend it. Press <b>I</b> or the 🎒 button any time to open your inventory.</span>',
    ],
  },
  lumen: {
    icon: '🏘️', title: 'The Village of Lumen',
    text: (G) => [
      'The last goblin flees, dropping a stolen chicken. The villagers of Lumen slowly come out of hiding, and then the cheering starts.',
      'Elder Bartholomew, a man whose beard has its own beard, grips your hand. "A summoned hero! The Goddess sends one every generation, you know. To fight Anderlan."',
      '"Every generation?" you ask. "So… what happened to the others?"',
      'The cheering gets noticeably quieter. "Well. None of them came back, exactly. The last one was a boy called Aden. He went into the <b>Ashen Pass</b> ten years ago."',
      G.quip(),
    ],
    choices: [
      { label: '🍖 Celebrate at the village feast', run: (G) => { G.flag('lumen', 'feast'); G.healAll(1); return 'Roast boar, honey bread and terrible ale. Your whole party is fully healed and a little hungover.'; } },
      { label: '📚 Ask about the previous heroes', run: (G) => { G.flag('lumen', 'history'); return `The elder shows you a wall of portraits, all of them young and all of them from "elsewhere." One has a school uniform, one has a hoodie. You don't recognize the faces, but you recognize the expression. ${G.xp(80)}`; } },
      { label: '💰 Ask about the reward money', run: (G) => { G.flag('lumen', 'paid'); G.gold(50); return 'The elder sighs and hands over 50 gold. A child whispers, "Heroes are supposed to be nice."'; } },
    ],
  },

  /* ------------------------------ Chapter 2 ------------------------------ */
  woods: {
    chapter: { n: 2, title: 'The Whispering Woods' },
    icon: '🌲', title: 'The Whispering Woods',
    text: (G) => [
      'The road north runs into a forest where the trees whisper. Literally. They\'re gossiping about you.',
      '<i>"That\'s the new one." "Looks squishy." "I give it until the pass." "The last one made it to the citadel, remember?" "Shh! It can hear us."</i>',
      'You decide not to think about that. Somewhere ahead, something howls.',
      G.quip(),
    ],
  },
  journal: {
    icon: '📓', title: 'A Notebook from Home',
    text: (G) => [
      'Grukk goes down with a crash that scatters his chair collection. Among his loot you find a battered notebook, written in <b>your language</b>, the one from Earth.',
      '<span class="paper">Day 1: I got isekai\'d!!! Cheat skill: Hero\'s Blade. This is going to be AWESOME.<br>Day 40: Made friends. Real ones. Best party ever.<br>Day 211: We made it to the citadel. Only I walked out. Anderlan told me something I can\'t stop thinking about.<br>Day 3,650: I don\'t fight for the Goddess anymore. I guard the pass so no one else has to die for her. — A.</span>',
      'The last page has a drawing of a melon bun. Under it, in different, much older handwriting, someone has written: <i>"There\'s a bakery in Saltmere. Tell them Haruka sent you."</i>',
      G.quip(),
    ],
  },

  /* ------------------------------ Chapter 3 ------------------------------ */
  saltmere: {
    chapter: { n: 3, title: 'The Port of Saltmere' },
    icon: '⚓', title: 'The Port of Saltmere',
    text: (G) => [
      'The forest ends at a cliff, and below it lies the sea, blue in a way only a sea in another world can be. Clinging to the shore is Saltmere: crooked towers, screaming gulls and the smell of a thousand fish markets.',
      'The harbor is dead quiet. Not one ship has sailed in a month. The pirate Captain Redfin has blockaded the bay, and the city is slowly starving.',
      'At the gate, a guard squints at you. "Another summoned one? Huh. The bakery on Lantern Street was founded by one of you, hundred and fifty years ago. Still the best melon buns in Aerthal." You suddenly feel very, very homesick.',
      G.quip(),
    ],
  },
  bakery: {
    icon: '🥐', title: 'Haruka\'s Bakery',
    text: () => [
      'Lantern Street. A crooked little shop with a sign shaped like a melon bun. Inside, it smells exactly like the convenience store on your street back home, if the convenience store had been loved for a hundred and fifty years.',
      'The baker, a round, cheerful woman named Hana-ko, is Haruka\'s great-great-granddaughter. "Grandma Haruka was summoned when she was nineteen. She beat a sea serpent with a frying pan, fell in love with a fisherman, and decided to stay."',
      'She takes a yellowed letter down from the wall. "She left this for whoever came next. Families have been guarding it for a long time."',
      '<span class="paper">To whoever comes next: it\'s okay to stay, and it\'s okay to go home. Just don\'t let anyone else choose for you. Not even a goddess. — Haruka</span>',
    ],
    choices: [
      { label: '🥐 Buy a fresh melon bun for everyone (10 gold)', run: (G) => { if (G.player.gold >= 10) { G.gold(-10); G.healAll(0.5); G.flag('haruka', 'ate'); return 'You eat it on the steps outside. It tastes like home. Your whole party recovers 50% HP, and for a moment nobody talks.'; } G.flag('haruka', 'ate'); return 'You can\'t afford it. Hana-ko gives you one anyway. "Grandma would haunt me otherwise." You eat it on the steps. It tastes like home.'; } },
      { label: '📜 Copy Haruka\'s letter into your notebook', run: (G) => { G.flag('haruka', 'letter'); G.stat('LUK', 1); return 'You copy every word carefully. Something about it feels like a promise you just made. <span class="good">+1 LUK.</span>'; } },
      { label: '🏴‍☠️ Ask about Captain Redfin', run: (G) => { G.flag('haruka', 'redfin'); return `"Redfin? Rude man. Sharky. Pays his bills on time, though." She lowers her voice. "He only started the blockade when the temple ships came back." ${G.xp(60)}`; } },
    ],
  },
  harbor: {
    icon: '🦈', title: 'The Truth About the Blockade',
    text: (G) => [
      'Captain Redfin slumps against his mast, laughing through a split lip. "Alright, alright! Ye win, ye overpowered landlubber!"',
      '"But before ye hand me over, listen. The blockade wasn\'t to starve Saltmere. It was to keep the <b>temple ships</b> out. Every few years, the Goddess\'s church comes to \'collect tribute\': gold, food, and <i>prayers</i>. Whole villages kneeling on the docks for days. The old ones don\'t get back up."',
      '"She feeds on it, see? Worship. Same reason she keeps sending heroes. A hero\'s story makes folks pray harder."',
      G.quip(),
    ],
    choices: [
      { label: '🤝 "End the blockade. But keep the temple ships out."', run: (G) => { G.flag('redfin', 'allied'); G.gold(80); return 'Redfin grins with every one of his teeth. "Now that\'s a captain\'s order!" He pays you 80 gold "for the trouble" and swears his ship will be there when you need it. <span class="good">Redfin will remember this.</span>'; } },
      { label: '⚖️ Hand him over to the city guard', run: (G) => { G.flag('redfin', 'jailed'); G.potion(2); return `Saltmere throws you a parade. Redfin throws you a look. The mayor gives you 2 potions and a speech that lasts an hour. ${G.xp(150)}`; } },
      { label: '🐟 Let him sail away, no conditions', run: (G) => { G.flag('redfin', 'freed'); G.stat('LUK', 1); return '"Ye\'re a strange one." He hoists the sails. Somewhere, you suspect, the sea approves. <span class="good">+1 LUK.</span>'; } },
    ],
  },

  /* -------------------------- The Sunless Sea --------------------------- */
  voyage: {
    chapter: { n: 4, title: 'The Sunless Sea' },
    icon: '⛵', title: 'The Sunless Sea',
    text: (G) => [
      G.flags.redfin === 'allied' ? 'Captain Redfin keeps his word. His ship, the <i>Hungry Grin</i>, carries you out of Saltmere at dawn. "To the Ashen Coast, landlubber! Through the Sunless Sea. Nobody\'s made it in fifty years. Should be fun!"' : 'The only captain in Saltmere willing to sail east is a nervous old man with a ferry called <i>The Soggy Biscuit</i>. "The Sunless Sea, eh? Pay up front. In case."',
      'Two days out, the sun simply… stops. A black cloud hangs over the water like a lid, and below it the sea is dark and warm and much too quiet. Something enormous lives under here, and it keeps the sky ink-black on purpose.',
      G.hasCompanion('marina') ? 'Marina presses her ear to the hull. "It\'s crying. Whatever\'s down there, it\'s been crying for a very long time."' : 'At night, you swear you can hear something huge crying under the hull.',
      '<span class="tip">🌟 From this chapter on, the Wheel of Fate can offer <b>EX-rank</b> skills.</span>',
      G.quip(),
    ],
  },
  kraken: {
    icon: '🐙', title: 'The Chained Kraken',
    text: (G) => [
      'The Kraken sinks back, wounded. As it goes under, the water clears for the first time in fifty years, and you see the chains: enormous golden chains around its body, carved with the Goddess\'s symbol and anchored to the sea floor.',
      'Its voice rumbles inside your skull, tired now, almost gentle: <i>"She… bound me… to sink every ship… that sails away from her temples. People who stopped praying. Fifty years… of sinking… people who only wanted… to leave."</i>',
      G.quip(),
    ],
    choices: [
      { label: '⛓️ Break the chains and set it free', run: (G) => { G.flag('kraken', 'freed'); G.stat('LUK', 2); return 'You hack at the golden chain until it snaps. The Kraken rises, enormous and free, and for one moment it rests a tentacle very gently on the deck. Then it\'s gone, and the sun comes out. <span class="good">+2 LUK. The Kraken will remember this.</span>'; } },
      { label: '🦪 Take the black pearl from its crown', run: (G) => { G.flag('kraken', 'pearl'); G.giveItem('abyss_pearl'); return 'You pry loose a pearl the size of your fist. The Kraken doesn\'t resist. <span class="good">Received 🦪 Pearl of the Abyss.</span>'; } },
      { label: '⚔️ End its suffering', run: (G) => { G.flag('kraken', 'slain'); G.gold(150); return `It doesn't fight back. Afterwards, the ship graveyard rises from the sea floor, and with it fifty years of lost cargo. <span class="good">+150 gold.</span> ${G.xp(400)}`; } },
    ],
  },

  /* ---------------------------- Gearhold ----------------------------- */
  gearhold: {
    chapter: { n: 7, title: 'Gearhold, the Clockwork City' },
    icon: '⚙️', title: 'Gearhold',
    text: (G) => [
      'Beyond the library, the valley climbs into a city built entirely of brass: gears as big as houses, steam pipes like veins, and a giant clock tower that ticks loud enough to feel in your teeth.',
      'Gearhold was built by dwarves and one summoned engineer, hero number twenty, named <b>Yuki</b>. She built an automaton to protect the city after she was gone: the Iron Chancellor. Now the Chancellor runs everything. Curfew is at six. Smiling requires a permit.',
      G.hasCompanion('bolt') ? 'B0-LT stops in the street and stares at the clock tower for a long time. "QUERY: IS THIS… HOME?"' : 'Brass soldiers patrol every street. The few people you see walk fast and don\'t look up.',
      G.quip(),
    ],
  },
  chancellor: {
    icon: '🎩', title: 'The Last Order',
    text: (G) => [
      'The Iron Chancellor collapses in a spray of sparks. Its faceplate falls away, and behind it, painted on the inside in careful, faded letters, is a message: <i>"Take care of them for me. — Yuki"</i>',
      '"THAT… WAS… THE ORDER," it grinds. "TAKE CARE OF THEM. I CALCULATED THAT THEY WERE SAFEST… WHEN THEY COULD NOT MOVE."',
      'Somewhere in its chest, a gear is still turning, very slowly.',
    ],
    choices: [
      { label: '🔧 Rewrite its order: "Protect, don\'t control."', run: (G) => { G.flag('gearhold', 'reprogrammed'); G.xp(200); return 'You find Yuki\'s old control panel and type the new order with two fingers. The Chancellor\'s eyes turn from red to soft blue. "ORDER UPDATED. …THANK YOU." <span class="good">Gearhold will remember this.</span>'; } },
      { label: '📐 Take Yuki\'s blueprints', run: (G) => { G.flag('gearhold', 'blueprints'); G.giveItem('blueprint'); return 'In the Chancellor\'s chest compartment you find Yuki\'s notebooks, full of brilliant designs and doodles of cats. <span class="good">Received 📐 Yuki\'s Blueprints.</span>'; } },
      { label: '🛑 Shut it down forever', run: (G) => { G.flag('gearhold', 'shutdown'); G.gold(120); return `The ticking stops. That night, the people of Gearhold stay out past curfew for the first time in decades, and they insist on paying you. <span class="good">+120 gold.</span> ${G.xp(250)}`; } },
    ],
  },

  /* -------------------------- The Dragon's Spine --------------------------- */
  spine: {
    chapter: { n: 9, title: 'The Dragon\'s Spine' },
    icon: '🌋', title: 'The Dragon\'s Spine',
    text: (G) => [
      'East of the peaks rises the Dragon\'s Spine: a ridge of volcanoes where dragons nested for ten thousand years. Today the nests are mostly empty. Cultists in red robes chant on every ledge.',
      'They worship <b>Vaelstrix</b>, the Elder Dragon, the oldest living thing in Aerthal. She was here before the Goddess. She was here before the gods, some say. And according to the ledger, she was there the day the first hero arrived.',
      G.hasCompanion('rex') ? 'Rex hasn\'t stopped trembling since you arrived. Then, from somewhere high above, an enormous voice hums, and Rex goes perfectly calm. "…Mama?"' : 'From somewhere far above, something enormous breathes. The whole mountain breathes with it.',
      G.quip(),
    ],
  },
  vaelstrix: {
    icon: '🐉', title: 'The Elder Dragon',
    text: (G) => [
      'Vaelstrix lowers her head until one golden eye is level with you. It\'s bigger than you are. "Enough. You passed. I only wanted to see your heart, and you were kind enough to show me with your fists."',
      '"I watched the first one arrive. Anderlan. He landed in my lake, soaking wet, and apologized to me. To a dragon. I liked him." Her voice darkens. "His portal drinks the life of this land. My eggs have not hatched in a hundred years."',
      '"End it, little hero. And then decide what the end should look like. Most people forget that second part."',
    ],
    choices: [
      { label: '🤝 "Fly with us to the citadel."', run: (G) => { G.flag('vaelstrix', 'ally'); return 'Vaelstrix laughs, a sound like a landslide. "When you knock on his door, I will be the thunder." <span class="good">Vaelstrix will remember this.</span>'; } },
      { label: '🔥 "Teach me how dragons fight."', run: (G) => { G.flag('vaelstrix', 'taught'); const ok = G.learn('dragon_roar'); return ok ? 'She breathes on you. It should kill you. Instead, something in your chest catches fire and stays lit. <span class="good">Learned 🐉 Dragon Roar!</span>' : `She breathes on you, and the fire settles into your bones. ${G.xp(500)} (Your technique arsenal was full.)`; } },
      { label: '🥚 "Let me carry one of your eggs somewhere safe."', run: (G) => { G.flag('vaelstrix', 'egg'); G.maxHp(30); G.healAll(1); return 'She stares at you for a very long time. Then she gently places a warm, glowing egg in your arms. "If it hatches, it will remember you forever." <span class="good">+30 max HP, party fully healed.</span>'; } },
    ],
  },

  /* -------------------------- The Dreaming Desert --------------------------- */
  desert: {
    chapter: { n: 11, title: 'The Dreaming Desert' },
    icon: '🏜️', title: 'The Dreaming Desert',
    text: (G) => [
      'South of Sylvaris, the forest stops as if someone drew a line, and the Dreaming Desert begins: endless golden dunes under a sky full of mirages.',
      'The mirages show memories. Yours. A crosswalk at night. Your desk at the agency. Your mother\'s kitchen. A motorcycle with the chain lock still on.',
      'At the heart of the desert, half-buried in sand, stands the oldest temple in Aerthal: the Goddess\'s <b>first</b> temple. Something huge guards the sand around it.',
      G.quip(),
    ],
  },
  sphinx: {
    icon: '🦁', title: 'The Riddle of the First Temple',
    text: () => [
      'The temple door is guarded by a Sphinx made of sandstone and starlight. She yawns. "The wurm was the easy part. Answer my riddle, and I will tell you who your Goddess really is."',
      '<i>"What grows stronger the more it is remembered, grows weaker the more it is doubted, and dies only when it is forgotten?"</i>',
    ],
    choices: [
      { label: '🙏 "A god."', run: (G) => { G.flag('sphinx', 'god'); return `The Sphinx smiles. "Yes. Your Goddess was born a mortal girl named <b>Lira</b>, in this very village, three thousand years ago. She prayed every day for rain. One day, the village prayed to HER instead, and she became what they believed. She has been terrified of being forgotten ever since." ${G.xp(400)}`; } },
      { label: '📖 "A story."', run: (G) => { G.flag('sphinx', 'story'); G.stat('LUK', 2); G.stat('INT', 1); return 'The Sphinx laughs. "Also correct. Cleverer, even. Gods and stories are the same thing. She was a girl named Lira who became a story, and she has been rewriting it ever since so that it never ends." <span class="good">+2 LUK, +1 INT.</span>'; } },
      { label: '🍈 "A melon bun."', run: (G) => { G.flag('sphinx', 'bun'); G.potion(3); return 'Long silence. Then the Sphinx laughs so hard the temple shakes. "Wrong. Wonderfully wrong. Here, take these, you lovely idiot." She gives you three potions and tells you the truth anyway: the Goddess was once a mortal girl named Lira. <span class="good">+3 potions.</span>'; } },
    ],
  },

  /* -------------------------- The Shattered Heaven --------------------------- */
  heaven: {
    chapter: { n: 13, title: 'The Shattered Heaven' },
    icon: '☁️', title: 'The Shattered Heaven',
    text: (G) => [
      'Past the Grey Wastes, the land simply ends in a cliff, and beyond it float the ruins of the Goddess\'s old palace: islands of white marble drifting in the sky, connected by staircases of light.',
      'This is the only way to the citadel\'s upper gate. The angels who live here are made of prayers: millions of them, collected over three thousand years. They are beautiful. They are blank. They do not let anyone pass.',
      G.flags.sphinx ? 'You think about a girl named Lira, praying for rain. You wonder if she ever expected to end up here.' : 'You wonder what kind of god builds a palace and then abandons it.',
      G.quip(),
    ],
  },
  seraphiel: {
    icon: '👼', title: 'The First Prayer',
    text: (G) => [
      'Seraphiel folds her six wings and kneels on the light-staircase. Up close, she looks less like an angel and more like a tired young woman made of candlelight.',
      '"I am the first prayer ever spoken to her. A child in a dying village said: <i>please, let someone save us.</i> I have waited three thousand years to learn who would answer it."',
      G.flags.sphinx ? '"You know her name, don\'t you? Lira. She was the child who prayed me. And then she became the one everyone prayed to, and nobody ever saved her."' : '"She was a child once, you know. Everyone forgets that. Especially her."',
    ],
    choices: [
      { label: '🤝 "Then answer it with me. Fight beside me."', run: (G) => { G.flag('seraphiel', 'ally'); return 'She rises. For the first time, her blank face has an expression: hope. "Then I will be there when it ends." <span class="good">Seraphiel will remember this.</span>'; } },
      { label: '🪶 "Give me your blessing instead."', run: (G) => { G.flag('seraphiel', 'blessed'); G.giveItem('seraph_feather'); G.healAll(1); return 'She plucks a single feather of light from her wing. <span class="good">Received 🪶 Seraphiel\'s Feather. Party fully healed.</span>'; } },
      { label: '💬 "Tell me how to reach her. Lira."', run: (G) => { G.flag('seraphiel', 'truth'); G.stat('INT', 1); G.stat('LUK', 1); return '"Say her real name. She has not heard it in three thousand years." Seraphiel smiles. "It may be the only weapon that works on a god." <span class="good">+1 INT, +1 LUK.</span>'; } },
    ],
  },

  /* ------------------------------ Chapter 4 ------------------------------ */
  pass: {
    chapter: { n: 5, title: 'The Ashen Pass' },
    icon: '🌋', title: 'The Ashen Pass',
    text: (G) => [
      'Ash falls like grey snow. The air smells like a burnt kettle. The path narrows to a single bridge of black stone over a glowing chasm.',
      'In the middle of the bridge, a lone figure in black armor sits on a boulder, a sword across his knees. He has your accent.',
      `"Turn back," says Aden. "I said that to the last three, too. They didn't listen either. What's your cheat? Let me guess, something stupid like ${G.skill}?"`,
      '"…Yeah. Exactly that."',
      '"Heh. She\'s getting creative."',
      '<span class="tip">⭐ From this chapter on, <b>legendary companions</b> may answer your call at Crossroads.</span>',
    ],
  },
  aden: {
    icon: '🤺', title: 'The Hero Who Stopped',
    text: () => [
      'Aden drops to one knee. His blade dims. Then, unexpectedly, he laughs.',
      '"You\'re strong. Strong enough, maybe. So you deserve the truth. Anderlan isn\'t a demon. He\'s the <b>first</b> hero. The Goddess summoned him three hundred years ago and promised him a way home. She never delivered."',
      '"He\'s been draining this land to power a portal of his own. Every hero she sends either dies to him, or wins and gets stuck here forever. Either way, she gets a new hero next time. It\'s a <i>loop</i>, and I refuse to be part of it."',
      '"If you want proof, it\'s in the Sunken Library. The church wrote everything down. So. What will you do with me?"',
    ],
    choices: [
      { label: '🤝 "Come with us. Let\'s end the loop together."',
        run: (G) => {
          if (G.recruit('aden')) { G.flag('aden', 'joined'); return `${COMPANIONS.aden.lines.join}<br><span class="good">Aden joins your party!</span>`; }
          G.giveItem('aden_blade'); G.flag('aden', 'blade');
          return '"Your party\'s full, huh? Then take this. Hero\'s Blade. It\'s more use to you than to me." <span class="good">You received the Blade of the First Summoned!</span>';
        } },
      { label: '⚔️ "Give me your sword. I\'ll finish what you started."',
        run: (G) => { G.giveItem('aden_blade'); G.flag('aden', 'blade'); return 'He hesitates, then hands it over, hilt first. "Don\'t let it make you like me." <span class="good">You received the Blade of the First Summoned!</span>'; } },
      { label: '🏠 "You\'ve done enough. When this is over, you\'re going home."',
        run: (G) => { G.flag('aden', 'freed'); G.stat('LUK', 2); G.healAll(1); return 'Aden stares at you. Then he laughs again, really laughs, for the first time in ten years. "Deal." He heals your wounds with what little magic he has left. <span class="good">+2 LUK, party fully healed.</span>'; } },
    ],
  },

  /* ------------------------------ Chapter 5 ------------------------------ */
  library: {
    chapter: { n: 6, title: 'The Sunken Library' },
    icon: '📚', title: 'The Sunken Library',
    text: (G) => [
      'Beyond the pass lies a valley that flooded centuries ago. The Great Library of Aerthal sits half-submerged in a still black lake, its towers poking out of the water like the fingers of a drowning giant.',
      '<span class="tip">⭐ From here on, <b>legendary relics</b> can appear at Crossroads and Skill Encounters.</span>',
      'This is where the church kept its records. Every summoning, every hero, every "outcome." If you want the truth, it\'s down there, under the water and the dust and the ghosts.',
      'Ghostlights drift between the shelves. Books flap like bats. Somewhere far below, someone is still filing paperwork.',
      G.quip(),
    ],
  },
  records: {
    icon: '📖', title: 'Forty-Seven Names',
    text: (G) => [
      'Archivist Veyl crumbles into dust and loose pages. On his desk lies an enormous ledger, bound in the Goddess\'s gold.',
      '<span class="paper">SUMMONED HEROES OF AERTHAL. Total: 47.<br>Fell in battle against the Demon Lord: 31.<br>Remained in Aerthal: 9.<br>Whereabouts unknown: 6.<br>Became the Demon Lord: 1.</span>',
      'Number one: <b>Anderlan</b>. Number twelve: <b>Tomas</b>, "retired to the Frozen Peaks." Number thirty-three: <b>Haruka</b>, "stayed; baker." Number forty-six: <b>Aden</b>.',
      `Number forty-seven is <b>${G.name}</b>. The column for "Outcome" is blank. Someone has already sharpened the quill.`,
      'Tucked behind the last page is a contract: <i>the Church shall provide worship; the Goddess shall provide heroes.</i> It\'s signed in gold.',
    ],
    choices: [
      { label: '✍️ Write your own outcome in the blank', run: (G) => { G.flag('ledger', 'wrote'); G.stat('LUK', 2); return 'You dip the quill and write: <i>"Decided for themself."</i> The ink glows for a second, then settles. <span class="good">+2 LUK.</span>'; } },
      { label: '📦 Take the ledger as evidence', run: (G) => { G.flag('ledger', 'evidence'); G.giveItem('ledger'); return 'The ledger is heavy. Forty-seven lives heavy. You\'ll make sure the right person sees it. <span class="good">You obtained 📖 The Ledger of the Summoned.</span>'; } },
      { label: '🔥 Burn the contract', run: (G) => { G.flag('ledger', 'burned'); return `The gold signature curls and blackens. Far away, you feel something flinch. ${G.xp(250)}`; } },
    ],
  },

  /* ------------------------------ Chapter 6 ------------------------------ */
  peaks: {
    chapter: { n: 8, title: 'The Frozen Peaks' },
    icon: '🏔️', title: 'The Frozen Peaks',
    text: (G) => [
      'The road climbs into mountains so cold that your breath freezes into small, disappointed-looking sculptures. The only way to the elven kingdom is over the top.',
      'The ledger said hero number twelve, Tomas, "retired to the Frozen Peaks." That was sixty years ago. Either he\'s a very old man now, or a very cold skeleton.',
      'Something huge is moving in the snowstorm ahead.',
      G.quip(),
    ],
  },
  tomas: {
    icon: '👴', title: 'Hero Number Twelve',
    text: () => [
      'Halfway up the peak there\'s a tiny hut with smoke coming out of the chimney. Inside, under a homemade <b>kotatsu</b> (a heated table with a blanket, built entirely from scavenged wood and a fire crystal), sits a very old man eating mandarin oranges.',
      '"Hm? Oh. Another one." Tomas squints at you. "Sit, sit. Get under the blanket. Sixty years I\'ve been waiting for someone to bring news from home. Is the soda with the marble in it still around?"',
      'He tells you everything. He fought Anderlan sixty years ago and lost his whole party at the gates. "But you know what\'s strange? Before he was the Demon Lord, Anderlan saved my life. My first day here. Pulled me out of a river. He was still a hero then. Just… tired."',
    ],
    choices: [
      { label: '🤝 "Come with us. One last adventure."', run: (G) => { if (G.recruit('tomas')) { G.flag('tomas', 'joined'); return `${COMPANIONS.tomas.lines.join}<br><span class="good">Old Man Tomas joins your party!</span>`; } G.learn('parry'); G.flag('tomas', 'taught'); return '"Party\'s full? Hah. Then take this instead." He teaches you the parry that kept him alive for sixty years. <span class="good">Learned ↪️ Perfect Parry!</span>'; } },
      { label: '🥋 "Teach me something."', run: (G) => { const t = G.learnRandom(); G.flag('tomas', 'taught'); return t ? `He makes you practice in the snow until you can\'t feel your arms. <span class="good">Learned ${t.icon} ${t.name}!</span>` : 'He looks at you and says, "You already know everything I know. Go on."'; } },
      { label: '🍊 Share mandarin oranges under the kotatsu', run: (G) => { G.flag('tomas', 'kotatsu'); G.healAll(1); return `You stay for hours. He laughs at every story about Earth. When you leave, the whole party is warm, rested and fully healed. ${G.xp(200)}`; } },
    ],
  },

  /* ------------------------------ Chapter 7 ------------------------------ */
  sylvaris: {
    chapter: { n: 10, title: 'The Elven Kingdom of Sylvaris' },
    icon: '🌳', title: 'Sylvaris',
    text: (G) => [
      'Beyond the mountains, the forest of Sylvaris rises: trees as tall as skyscrapers, with whole elven cities built into their branches, connected by bridges of living vine.',
      'But the forest is sick. Grey rot creeps up the trunks. The drain of Anderlan\'s portal reaches even here. And the elves blame humans for it.',
      G.hasCompanion('lyra') ? 'Lyra goes quiet. "This is home. Or it was. Stay close to me."' : 'An elven patrol watches you from the branches, arrows half-drawn.',
      G.quip(),
    ],
  },
  queen: {
    icon: '👸', title: 'Queen Aelindra',
    text: (G) => [
      'Sylas lowers his bow. "Enough. You fight for your friends, not for glory. I was wrong about you." He leads you to the throne glade.',
      'Queen Aelindra is beautiful in the way a glacier is beautiful. She does not apologize. Instead, she explains. "Anderlan offered us a bargain. He would spare Sylvaris from his drain, if we delivered the next summoned hero to him. Alive."',
      '"You were supposed to be the price of my people\'s survival. Now you have defeated my champion, and the bargain is… complicated."',
      G.hasCompanion('lyra') ? 'Lyra steps forward, shaking. "Mother. You were going to SELL them?" The whole court goes silent.' : 'The court watches you, very carefully.',
    ],
    choices: [
      { label: '🤝 Accept an alliance against Anderlan', run: (G) => { G.flag('queen', 'ally'); G.giveItem('moon_bow'); return '"Then Sylvaris will stand with you at the citadel." She places a silver charm around your neck. <span class="good">Received 🌙 Queen\'s Moonbow Charm. The elves will remember this.</span>'; } },
      { label: '📢 Expose the deal to the whole court', run: (G) => { G.flag('queen', 'exposed'); G.stat('LUK', 1); return `The court erupts. By morning, the Queen has stepped down, and the elves have voted to heal the forest themselves. ${G.xp(300)}`; } },
      { label: '🚶 Walk away without a word', run: (G) => { G.flag('queen', 'left'); G.gold(120); return 'You turn your back on a queen. Nobody stops you. Sylas catches up at the edge of the forest and presses a heavy purse into your hand. "From those of us who are ashamed." <span class="good">+120 gold.</span>'; } },
    ],
  },

  /* ------------------------------ Chapter 8 ------------------------------ */
  wastes: {
    chapter: { n: 12, title: 'The Grey Wastes' },
    icon: '🌫️', title: 'The Grey Wastes',
    text: (G) => [
      'Past Sylvaris, the world turns grey. Not winter-grey. <i>Dead</i>-grey. The grass, the rivers, the sky. This is what Anderlan\'s portal leaves behind.',
      'You pass empty villages with tables still set for dinner. A child\'s swing creaks in a wind that smells like nothing at all.',
      'On the horizon, a column of violet light rises into the clouds. The citadel. Almost there.',
      G.quip(),
    ],
  },
  morr: {
    icon: '☠️', title: 'The Oathbound',
    text: () => [
      'General Morr falls to one knee. His helmet rolls away. Underneath is a skull, and behind it a faint blue light like a candle that refuses to go out.',
      '"I was a knight of Lumen. Three hundred years ago, a summoned boy saved my village. I swore to protect him. When he became… what he is now, I didn\'t know how to stop keeping my promise."',
      '"His name was Anderlan. He loved cats. He hummed songs from your world when he thought no one was listening. He gave his melon buns to children." The light flickers. "Are you here to kill him? Or to save him?"',
    ],
    choices: [
      { label: '🛡️ "I\'ll save him if I can. I promise."', run: (G) => { G.flag('morr', 'promise'); G.giveItem('oath_shield'); return 'Morr presses his shield into your hands. "Then my oath passes to you." The blue light finally rests. <span class="good">Received 🛡️ Morr\'s Oathkeeper. Morr will remember this.</span>'; } },
      { label: '🕊️ "Rest now. You\'ve kept your promise long enough."', run: (G) => { G.flag('morr', 'rest'); G.healAll(1); return `You stay with him until the light goes out. The grey wind feels a little warmer afterwards. Your party is fully healed. ${G.xp(250)}`; } },
      { label: '❓ "Tell me about him."', run: (G) => { G.flag('morr', 'lore'); G.stat('INT', 2); return 'Morr talks until the light fades. About a gentle, homesick boy. About a grey cat named <b>Mochi</b> he used to talk about. About a portal that was supposed to take him home, and a goddess who kept saying "soon." <span class="good">+2 INT.</span>'; } },
    ],
  },

  /* ------------------------------ Chapter 9 ------------------------------ */
  citadel: {
    chapter: { n: 14, title: 'The Citadel Gates' },
    icon: '🏰', title: 'The Citadel',
    text: (G) => [
      'Black towers pierce a red sky. The air hums like a refrigerator the size of a mountain. That would be the portal, sucking the life out of the land to power itself.',
      'Bones line the approach. Some wear armor, and some wear sneakers.',
      G.party.length ? `You look at your party: ${G.partyNames}. Nobody says anything. Nobody needs to.` : 'You came this far alone. You squeeze the melon bun in your pocket for courage. It\'s basically a fossil now.',
      G.quip(),
    ],
  },
  eve: {
    icon: '🌌', title: 'The Night Before',
    text: (G) => {
      const lines = G.party.map((c) => `<span class="quip">${c.icon} ${c.lines.eve}</span>`);
      return [
        'The Wardens fall, and the gate swings open with a long, tired groan. Beyond it, the throne room. But not tonight.',
        'You make camp in the gatehouse. Nobody sleeps much.',
        ...lines,
        lines.length ? '' : 'You sit alone by the fire, and for the first time you notice how quiet it is when nobody is trying to kill you.',
      ];
    },
    choices: [
      { label: '✉️ Write a letter home, just in case', run: (G) => { G.flag('letter', true); G.stat('LUK', 1); return 'You write to your parents, your boss, and (after a long pause) to the person who stole your motorcycle. You fold it into your pocket next to the melon bun. <span class="good">+1 LUK.</span>'; } },
      { label: '🔥 Stay up talking with your party', run: (G) => { G.flag('talked', true); G.healAll(1); return 'You talk until the fire burns down. You laugh more than you have in years. Everyone is fully healed, and somehow braver.'; } },
      { label: '⚔️ Train one last time', run: (G) => `You practice alone in the courtyard until dawn. ${G.xp(400)}` },
    ],
  },

  /* ------------------------------ Chapter 10 ----------------------------- */
  throne: {
    chapter: { n: 15, title: 'The Throne of Anderlan' },
    icon: '👑', title: 'The Throne Room',
    text: (G) => [
      'Anderlan, The Bringer of Chaos, sits on a throne of black glass. Behind him, a swirling portal shows glimpses of a city at night: neon signs, a vending machine, a crosswalk. <b>Earth.</b>',
      '"Ah. Number forty-seven." His voice is tired, not evil. "What did she promise you? Glory? A cheat skill? She promised me a way home. Three hundred years ago."',
      `"My portal needs one more season of this land's life to open. Just one. Walk away, ${G.name}, and when it opens you can come home with me."`,
      G.flags.aden === 'joined' ? 'Aden steps forward. "And how many villages die for that season, senpai?" Anderlan\'s jaw tightens.' : 'Behind you, the whole land of Aerthal is slowly dying for that one season.',
      G.flags.morr === 'lore' || G.flags.morr === 'promise' ? '"Morr sends his regards," you say. Something flickers across Anderlan\'s face. Something very human.' : '',
      '<span class="tip">⚠️ Anderlan has <b>three forms</b>. Your HP does not reset between them. Friends you made along the way may help.</span>',
    ],
    choices: [
      { label: '⚔️ "Not at the cost of this world."', run: () => 'Anderlan sighs and stands. "Then you\'re just like me at the start. I hate that."' },
      { label: '🤝 "There has to be another way. Let me prove it."', run: (G) => { G.flag('mercy', true); return '"Prove it? Ha! Then beat me first. Then we\'ll talk." For a second, he almost smiles.'; } },
    ],
  },
  boss_break1: {
    icon: '🩸', title: 'The First Form Falls',
    text: (G) => [
      'Anderlan crashes into his own throne, which splits in half. For a moment he lies there almost peacefully, like a man taking a nap after a very long shift.',
      'Then the portal behind him <b>screams</b>. Violet light pours into his wounds. His body twists and grows, scales ripple up his arms, and his voice splits into two: <i>"No… NOT YET… IT\'S NOT OPEN YET!"</i>',
      'The portal has fused with him. What climbs out of the rubble is no longer quite a man.',
      G.quip(),
    ],
    choices: [
      { label: '⚔️ Strike while he\'s still transforming', run: (G) => { G.pending({ preDamage: 0.15 }); return 'You dash in and land a clean blow mid-transformation. <span class="good">His next form starts at 85% HP.</span>'; } },
      { label: '💚 Regroup and patch up the party', run: (G) => { G.healAll(0.5); return 'You use the precious seconds to bandage wounds and catch your breath. <span class="good">Party healed 50%.</span>'; } },
      { label: '🗣️ "Anderlan! Fight it! This isn\'t what you wanted!"', run: (G) => { G.pending({ weaken: 3 }); G.flag('reached', (G.flags.reached || 0) + 1); return 'For a heartbeat his eyes clear. "I… I know." The beast\'s first blows are hesitant. <span class="good">He starts Weakened for 3 turns.</span>'; } },
    ],
  },
  boss_break2: {
    icon: '🌀', title: 'The Beast Falls',
    text: (G) => [
      'The beast collapses and dissolves into smoke. The smoke is pulled into the portal, and the portal starts pulling on everything else: stones, banners, the bones in the hall.',
      'In its center floats a figure made of violet light. This is the last of Anderlan: three hundred years of homesickness condensed into something that would swallow a world just to reach the other side. Two crystal shards orbit him, feeding him power.',
      '<i>"Do you know what I miss most?"</i> the light whispers. <i>"Not my family. I can\'t even remember their faces anymore. I miss vending machines. Hot corn soup in a can, in winter. Isn\'t that pathetic?"</i>',
      G.quip(),
    ],
    choices: [
      { label: '🔷 Study the shards before attacking', run: (G) => { G.pending({ shardDamage: 0.5 }); return 'You notice the shards pulse in time with his heartbeat, and you spot the cracks. <span class="good">Both Portal Shards start at half HP.</span>'; } },
      { label: '🍈 Offer him the melon bun', run: (G) => { G.flag('bunOffered', true); G.flag('reached', (G.flags.reached || 0) + 1); G.pending({ weaken: 2 }); return 'You hold out the fossilized melon bun. The light flickers. For three whole seconds, Anderlan is just a homesick guy staring at a melon bun. "They… still make these?" <span class="good">He starts Weakened for 2 turns.</span>'; } },
      { label: '😤 Rally everyone for one last push', run: (G) => { G.pending({ focus: 99, allyDmg: 3 }); return 'You shout something you\'ll be embarrassed about later. It works. <span class="good">Start with full Focus, and companions deal +3 damage this fight.</span>'; } },
      { label: '🐈 "Mochi is waiting for you."', when: (G) => G.flags.morr === 'lore', run: (G) => { G.flag('reached', (G.flags.reached || 0) + 2); G.pending({ preDamage: 0.2, weaken: 2 }); return 'The light goes completely still. "…How do you know that name?" Half of it seems to forget how to fight you. <span class="good">The final form starts at 80% HP and Weakened.</span>'; } },
      { label: '🤺 "Aden, you\'re up."', when: (G) => G.flags.aden === 'joined', run: (G) => { G.pending({ preDamage: 0.2 }); return 'Aden walks forward alone. "Senpai. It\'s me. The kid from the pass." He drives his blade into the light before Anderlan can answer. <span class="good">The final form starts at 80% HP.</span>'; } },
    ],
  },
  finale_aftermath: {
    icon: '🕯️', title: 'The Man Behind the Monster',
    text: (G) => [
      'The violet light breaks apart like a shattered window. What\'s left on the cracked floor is a man in his forties. He is tired and thin and wearing a three-hundred-year-old T-shirt of a band nobody on Earth remembers anymore.',
      'Behind him the portal shrinks, flickers… and holds. It\'s small now, and stable.',
      '"Heh," Anderlan wheezes. "Three hundred years, and the kid with the melon bun wins." He turns his head toward the portal. "It\'s stable now. Small. Enough for one, maybe two. It won\'t stay open forever."',
      G.party.length ? `Your party gathers around you, battered and breathing hard. ${G.quip()}` : 'You sit down on the floor next to him. You\'re too tired to stand.',
    ],
    choices: [
      { label: '🤲 Sit with him for a while', run: (G) => { G.flag('anderlan', 'comforted'); return 'You sit with him. He tells you about his apartment, his cat (Mochi, he remembers now), and the vending machine on his corner that sold hot corn soup. He smiles at the ceiling for a long time.'; } },
      { label: '❓ "Why didn\'t you just… stop?"', run: (G) => { G.flag('anderlan', 'questioned'); return '"Because the moment I stopped, I\'d have to admit I was never going home." He closes his eyes. "Easier to be a monster with a plan than a man without one."'; } },
      { label: '⚖️ "You hurt a lot of people."', run: (G) => { G.flag('anderlan', 'judged'); return '"I know." He doesn\'t look away. "I\'ll carry that. Wherever I end up, I\'ll carry every one of them."'; } },
    ],
  },
  finale_goddess: {
    icon: '👼', title: 'The Goddess Arrives',
    text: (G) => [
      'Golden light floods the throne room. The Goddess descends, clapping politely, as if you just finished a school recital. "Wonderful! A new record! Now, sweetie, that portal is <i>very</i> dangerous. Let me just close it, and then we\'ll talk about your reward—"',
      '"Wait," you say. "Why would you close it?"',
      'She freezes mid-gesture. You\'ve seen that smile before, at work, on clients who know the invoice is wrong.',
      '"…Because a god is made of stories," she finally admits. "Worship. Legends. Every hero\'s tale makes me stronger. A world without a Demon Lord doesn\'t need a Goddess. So I may have let things… continue. For a while."',
      G.hasCompanion('mira') ? 'Sister Mira drops her holy symbol on the floor. It clatters very loudly.' : '',
      G.deaths ? `She looks at you more closely. "You. You\'ve died ${G.deaths} time${G.deaths > 1 ? 's' : ''} on this road. I kept bringing you back. I told myself it was kindness."` : '',
    ],
    choices: [
      { label: '📖 Drop the Ledger of the Summoned at her feet', when: (G) => G.flags.ledger === 'evidence', run: (G) => { G.flag('goddess', 'exposed'); return 'The ledger lands with a heavy thud and falls open: forty-seven names. The Goddess reads the first one and sits down on the steps of the throne as if her legs gave out. "I… remember all of them," she whispers. "I made myself forget."'; } },
      { label: '🌧️ "…Lira?"', when: (G) => !!G.flags.sphinx || G.flags.seraphiel === 'truth', run: (G) => { G.flag('goddess', 'lira'); return 'The Goddess goes completely still. Nobody has said that name in three thousand years. Her golden light flickers, and for a moment, standing in the throne room, there is just a girl in a rain-soaked dress. "…How do you know my name?" She is crying. She doesn\'t seem to notice.'; } },
      { label: '😠 "You let him suffer for 300 years. For FANS?"', run: (G) => { G.flag('goddess', 'confronted'); return 'For the first time, the Goddess looks afraid of something. Of you. "I… I didn\'t think of it like that." "You didn\'t think of us at all."'; } },
      { label: '🤔 "So what happens to you now?"', run: (G) => { G.flag('goddess', 'pitied'); return 'She suddenly looks very small. "I fade. Slowly. Unless people keep telling stories about me." She tries to smile. "Gods are just very old, very lonely people, you know."'; } },
      { label: '🙏 "Thank you for my second life. But the loop ends here."', run: (G) => { G.flag('goddess', 'thanked'); return 'She blinks, stunned. Nobody has ever thanked her. Nobody has ever told her "no" either. Apparently it\'s possible to get both at once.'; } },
    ],
  },
  finale_choice: {
    icon: '🚪', title: 'One Portal, Two Seats',
    text: (G) => [
      'The portal hums. It\'s small enough to fit through, and it won\'t last. Anderlan, the Goddess and your party are all looking at you.',
      'There is one portal with maybe two seats, and a world that has to figure out what it is without a Demon Lord. And there\'s you: an ordinary event planner who lost a motorcycle and found a world.',
      G.flags.haruka === 'letter' ? 'You think about Haruka\'s letter. <i>It\'s okay to stay, and it\'s okay to go home. Just don\'t let anyone else choose for you.</i>' : '',
      G.flags.aden === 'freed' ? 'Somewhere outside, you hear running footsteps. Aden, coming to collect on your promise.' : '',
    ],
    choices: [
      { label: '🏙️ Go home through the portal, together with Anderlan', run: (G) => { G.flag('ending', 'home'); return 'You take Anderlan\'s arm and pull him to his feet. "Come on, senpai. You\'ve got a cat to find."'; } },
      { label: '🏰 Stay in Aerthal and give Anderlan your seat', run: (G) => { G.flag('ending', 'stay'); return '"Go," you tell Anderlan. "Your seat. Three hundred years late, but it\'s yours."'; } },
      { label: '✋ "No more summons, ever." Make her swear it', run: (G) => { G.flag('ending', 'seal'); return 'You turn to the Goddess. "Swear it. No more trucks. No more summons. Ever." The room goes very quiet.'; } },
      { label: '👑 Take her throne and become the new God of Aerthal', when: (G) => ['confronted', 'exposed', 'lira'].includes(G.flags.goddess), run: (G) => { G.flag('ending', 'ascend'); return `"You want stories?" you say. "Fine. Then let's write a new one." Your skill, ${G.skill}, blazes brighter than it ever has.`; } },
    ],
  },
  finale_farewell: {
    icon: '🌅', title: 'Farewells',
    text: (G) => {
      const intro = {
        home: 'Before you step through, there are goodbyes to say.',
        stay: 'You won\'t be leaving, but the moment still feels like a goodbye, to the person you were on Earth.',
        seal: 'The summoning circle cracks with a sound like a glass ceiling breaking. Afterwards the room is quiet, and full of people who suddenly have a future.',
        ascend: 'Divinity feels like standing in sunlight and being the sunlight at the same time. Your party looks up at you, and you come back down to them.',
      }[G.flags.ending] || '';
      const lines = G.party.map((c) => `<span class="quip">${c.icon} ${c.name}: ${c.lines.farewell}</span>`);
      return [intro, ...lines,
        lines.length ? '' : 'You came here alone, but strangely, you don\'t feel alone anymore. Half of Lumen would cry if they heard you were leaving.',
        'In your pocket, your hand finds the melon bun from Earth. It survived everything: the truck, the slimes, the Demon Lord. It\'s harder than your shield now.'];
    },
    choices: [
      { label: '🍈 Finally eat it', run: (G) => { G.flag('bun', 'eat'); return 'You bite down. Something cracks, and it might be your tooth. It tastes like stale bread and convenience store lights and home. Worth it.'; } },
      { label: '🌱 Plant it in Aerthal\'s soil', run: (G) => { G.flag('bun', 'plant'); return 'You bury it under the window of the citadel, where the sun hits first. It\'s silly. You do it anyway.'; } },
      { label: '🎁 Give it to Anderlan', run: (G) => { G.flag('bun', 'give'); return 'Anderlan holds it in both hands like it\'s made of glass. He doesn\'t say anything. He doesn\'t need to.'; } },
    ],
  },
};

/* ---------------------------------- Epilogue --------------------------------
 * Returns sections [{ title, paras[] }] built from the flags set during the run.
 * --------------------------------------------------------------------------- */
const EPILOGUE = (G) => {
  const f = G.flags;
  const S = [];
  const main = {
    home: { title: '🏙️ Home', paras: [
      'You step through the portal with Anderlan beside you. The light folds around you like a wet paper map.',
      'You wake up at your desk at the event agency. It\'s Monday, 8:07 AM, eight minutes after you left. The melon bun on your desk is fresh. Your inbox has 314 unread emails, and the client wants the stage to "pop more".',
      'At lunch, the police call. They found your motorcycle in a scrapyard two districts over, mostly intact. The thief left a note on the seat: <i>"sorry, needed it more."</i> You laugh so hard the whole office stares.',
      'That weekend you run the smoothest gala in the agency\'s history. A lighting truss falls and you catch it with one hand. A toppling champagne tower somehow ends up back in its glasses. Your boss gives you a raise and starts looking at you nervously.',
    ] },
    stay: { title: '🏰 The Café by the Lake', paras: [
      'Anderlan stares at you, then hugs you so hard your ribs creak, and steps through the portal three hundred years late.',
      'You stay. With the reward money you buy a crooked little house by a lake that reflects both moons. You open a café and call it <b>Melon & Moon</b>. The melon buns are terrible the first year. By the third year, people walk for days to buy one. Hana-ko from Saltmere says they\'re "almost as good as Grandma Haruka\'s", which is the highest praise in Aerthal.',
      'Every now and then, someone new stumbles in wearing Earth clothes and a very confused face. You give them a free melon bun and the most honest advice anyone in this world can give: <i>"Don\'t trust her. But make good friends."</i>',
    ] },
    seal: { title: '✋ The Guardian of Aerthal', paras: [
      'Nobody had ever said no to her before. The Goddess swears on her own name, and the summoning circle under the citadel splits in two.',
      'Anderlan steps through the portal, home after three hundred years. You stay to make sure she keeps her word.',
      'You become the Guardian of Aerthal. Mostly that means fixing roads, settling disputes between dwarves and elves, and arm-wrestling the old man at the Crooked Tankard once a year. You never win.',
      'Somewhere on Earth, truck drivers enjoy a statistically inexplicable decade of perfectly normal Tuesdays.',
    ] },
    ascend: { title: '👑 The New God', paras: [
      'Her divinity slides off her like a coat off a hanger and settles onto your shoulders. It\'s heavy. It\'s warm.',
      'Your first divine act is sending Anderlan home. Your second is turning the summoning circle into a fountain. Your third, after long consideration, is making melon buns grow on trees.',
      'You never summon anyone. Instead, once a year, you open a tiny window to Earth and just watch the city lights for a while. Sometimes you see a convenience store, and you smile.',
    ] },
  }[f.ending] || { title: 'The End', paras: [] };
  S.push(main);

  const a = [];
  if (f.anderlan === 'comforted') a.push('Anderlan\'s apartment was long gone, of course. But the vending machine on his old corner was somehow still there, rusty and stubborn, and it still sold hot corn soup. He stood in front of it and cried for an hour. A month later, he adopted a grey cat and named it Mochi the Second.');
  if (f.anderlan === 'questioned') a.push('Anderlan spent his first year on Earth learning how smartphones work, and his second volunteering at a hospice. "I know a little about waiting," he tells the nurses. "I can keep people company while they do it."');
  if (f.anderlan === 'judged') a.push('Anderlan went home, but he never forgot. He writes a letter for every village his portal drained, one by one, by hand. He is on letter four thousand and twelve. He says he\'ll finish.');
  if (f.bunOffered) a.push('He never forgot the melon bun you offered him in the middle of the final battle, either. He says it\'s the moment he stopped being a Demon Lord.');
  if (f.morr === 'promise' || f.morr === 'lore') a.push('Every year on the day he got home, Anderlan lights a candle for a knight named Morr, who kept a promise for three hundred years.');
  if (f.ending === 'home') a.push('He visits your office sometimes, in a cheap suit, carrying hot corn soup for two. Your coworkers think he\'s your weird uncle. You don\'t correct them.');
  if (a.length) S.push({ title: '🕯️ Anderlan', paras: a });

  const aden = {
    joined: 'Aden fought beside you until the very end. He went home with the next opening of the portal, and whoever holds the divine title now made sure it opened. He enrolled in night school at twenty-six. His history essays are suspiciously detailed.',
    blade: 'Aden kept his word and stayed out of the final fight. When news of Anderlan\'s fall reached the Ashen Pass, he planted the empty scabbard of his old sword on the bridge, a grave marker for every hero who never came back. Then, finally, he went home.',
    freed: f.ending === 'home' ? 'Aden came through the portal a week after you. Two weeks later, he bumps into you at the convenience store at midnight. "Senpai," he grins, holding up two melon buns.' : 'Aden squeezed through the portal right behind Anderlan, still laughing, like a kid on the last day of school.',
  }[f.aden];
  if (aden) S.push({ title: '🤺 Aden', paras: [aden] });

  const g = [];
  if (f.ending === 'ascend') g.push('The former Goddess is mortal now. She opens a little fortune-telling stall in Lumen. She is terrible at fortune-telling. She is surprisingly happy.');
  else if (f.goddess === 'lira') g.push('She asked everyone to call her Lira after that. She gave up most of her power, kept just enough to make it rain on farms that need it, and moved into a little house in Lumen. On rainy days, she sits on her porch and listens. She says it sounds like being remembered.');
  else if (f.goddess === 'exposed') g.push('The Goddess read every one of the forty-seven names out loud, in the throne room, until her voice gave out. Then she built a memorial with all of them on it. Yours is on it too, in the "lived" column, which she had to add.');
  else if (f.goddess === 'confronted') g.push('The Goddess avoided you for a whole year. Then she showed up with an apology cake. It was burnt. You ate it anyway, and she cried, and that was the beginning of something like forgiveness.');
  else if (f.goddess === 'pitied') g.push('Stories keep gods alive, she said, so you made sure hers continued, as a better one. Lumen now performs a play every spring called <i>The Goddess Who Learned to Say Sorry</i>. She attends every performance and cries every time.');
  else if (f.goddess === 'thanked') g.push('Nobody had ever thanked her. She keeps your words written on a scroll above her shrine, and the summons grow rarer and rarer until, one day, they simply stop.');
  if (g.length) S.push({ title: '👼 The Goddess', paras: g });

  const fr = [];
  if (f.redfin === 'allied') fr.push('🦈 Captain Redfin\'s ship guards the Saltmere coast. No temple ship has dared the bay since. He named his new cannon after you. It is very loud.');
  if (f.redfin === 'jailed') fr.push('🦈 Captain Redfin served three years, escaped twice, and eventually opened a sushi stand on the docks. It\'s the best in Saltmere. He still won\'t talk to you.');
  if (f.redfin === 'freed') fr.push('🦈 Nobody knows where Captain Redfin sailed. Sailors swear a shark-finned ship sometimes tows lost boats home in storms.');
  if (f.haruka) fr.push('🥐 Haruka\'s bakery in Saltmere added a new item to the menu: the "Forty-Seven", a melon bun with a tiny flag on top. It sells out every morning.');
  if (f.ledger === 'wrote') fr.push('📖 In the Sunken Library, the ledger still lies open on the Archivist\'s desk. Next to number forty-seven, in your handwriting: <i>"Decided for themself."</i>');
  if (f.ledger === 'burned') fr.push('📖 Without its contract, the church crumbled within a year. Its temples became schools, which most people agree is an upgrade.');
  if (f.kraken === 'freed') fr.push('🐙 Ships cross the Sunless Sea again, under a clear sky. Sailors say that if you sing on the deck at night, something enormous hums along from below.');
  if (f.kraken === 'pearl') fr.push('🐙 The Sunless Sea grew lighter every year. Nobody saw the Kraken again, but no ship ever sank there again either.');
  if (f.gearhold === 'reprogrammed') fr.push('⚙️ The Iron Chancellor still runs Gearhold, but now it hands out umbrellas when it rains and has been caught, twice, petting cats.');
  if (f.gearhold === 'blueprints') fr.push('📐 You published Yuki\'s blueprints. Gearhold\'s new inventions include an elevator, a printing press, and (finally) a vending machine. It sells hot corn soup.');
  if (f.gearhold === 'shutdown') fr.push('⚙️ Gearhold elected its first human mayor in a century. She keeps the Chancellor\'s faceplate in her office, with Yuki\'s message facing out.');
  if (f.vaelstrix === 'egg') fr.push('🥚 The dragon egg you carried hatched in your arms one spring. The little dragon follows you everywhere and is convinced you are its mother.');
  else if (f.vaelstrix) fr.push('🐉 The Dragon\'s Spine is full of hatchlings again. Vaelstrix sends you a scale every year on your birthday. You have no idea how she knows when it is.');
  if (f.seraphiel === 'ally' || f.seraphiel === 'truth') fr.push('👼 Seraphiel, the first prayer, finally rested. Before she did, she visited the village where a girl named Lira once prayed for rain, and she made it rain.');
  if (f.tomas) fr.push(f.tomas === 'joined' ? '👴 Old Man Tomas made it all the way to the throne room with you. He says it added ten years to his life. And took off twenty from his back.' : '👴 Old Man Tomas still sits under his kotatsu on the Frozen Peaks. These days he has visitors. He keeps a second blanket ready, just in case.');
  if (f.queen === 'ally') fr.push('🌙 The elves of Sylvaris marched home from the citadel singing. The grey rot left their forest by autumn.');
  if (f.queen === 'exposed') fr.push('🌙 Sylvaris is a republic now. It\'s chaotic, and the meetings are endless, and the elves have never been happier to complain.');
  if (f.queen === 'left') fr.push('🌙 Sylas left Sylvaris and became a wandering archer. Some say he\'s looking for you to apologize properly.');
  if (f.letter) fr.push('✉️ The letter you wrote on the last night was never sent. You keep it anyway, in a drawer, next to a squished paper bag that once held a melon bun.');
  fr.push(f.lumen === 'feast' ? '🏘️ Lumen celebrates the anniversary of your victory feast every year. There\'s a statue of you now, holding a roast boar. It\'s not a good statue.' : f.lumen === 'history' ? '🏘️ Elder Bartholomew added a new portrait to Lumen\'s wall of heroes: yours. It\'s the first one on the wall that is smiling.' : '🏘️ Lumen sent you an invoice for the feast you skipped, with interest. You paid it. You\'re an event planner, and you respect a proper invoice.');
  fr.push('🌍 With the portal stable and the land no longer drained, the Grey Wastes turn green again by the next spring.');
  S.push({ title: '🌍 Aerthal, Years Later', paras: fr });

  if (G.party.length) S.push({ title: '🤝 Your Party', paras: G.party.map((c) => `${c.icon} <b>${c.name}</b>: ${c.lines.ending}`) });

  const bun = {
    eat: 'As for the melon bun: you ate it, and chipped a tooth. You never regretted it.',
    plant: f.ending === 'home' ? 'As for the melon bun you planted: years later, word comes through the portal that a strange tree has grown at the citadel. Its fruit tastes exactly like melon buns. Scholars are baffled.' : 'As for the melon bun you planted: a strange tree grew there. Its fruit tastes exactly like melon buns. Scholars are baffled. You are not.',
    give: 'As for the melon bun: Anderlan kept it in a glass case on his shelf for the rest of his life. The label reads, in shaky handwriting: <i>"Proof."</i>',
  }[f.bun];
  if (bun) S.push({ title: '🍈 The Melon Bun', paras: [bun] });

  if (G.deaths) S.push({ title: '🔁 The Ones Who Didn\'t Make It', paras: [`It took you ${G.deaths + 1} lives to get here. The Goddess remembers every one of them. So, in a strange way, do you. Somewhere in the dark there are ${G.deaths} versions of you who fell on the road. This ending belongs to them too.`] });

  return S;
};

/* ------------------------ God Mode story additions --------------------------
 * Shown in gold under a story scene only in God Mode. G.weaponName / G.weaponIcon
 * are the player's weapon; G.legendary is true when it's a legendary weapon.
 * --------------------------------------------------------------------------- */
const GOD_LINES = {
  arrival: (G) => `The grass bends away from you. Birds go silent. You are holding ${G.weaponIcon} <b>${G.weaponName}</b>${G.legendary ? ', and the weapon is humming like it is happy to be back in a story' : ''}. The slimes in the distance take one look and start reconsidering their life choices.`,
  woods: (G) => `The whispering trees go very quiet. <i>"…Is that ${G.legendary ? `${G.weaponName}? THE ${G.weaponName}?` : 'a god-touched one?'}"</i> <i>"Don't look directly at it." "I'm a TREE, I can't NOT look."</i>`,
  saltmere: (G) => `The gate guard drops his spear. "Lady of the Tides… you're glowing. Like, actually glowing. Is that normal where you're from?" Kids follow you down the street. One of them asks for your autograph on a fish.`,
  voyage: (G) => `The sailors whisper that the sea itself parted a little when you stepped on deck. ${G.legendary ? `They keep staring at ${G.weaponIcon} ${G.weaponName}. One of them has started praying to it.` : 'The captain refuses to charge you for the trip. "Bad luck to bill a legend."'}`,
  pass: (G) => `Aden stares at you for a long moment. "…Okay, that's not fair. I had a cheat skill and a used sword. You walked in here looking like the final boss of a DIFFERENT game."`,
  library: (G) => `The drowned scholars rise from the water, see the light coming off you, and immediately start filing a complaint. "THIS IS A LIBRARY. NO GLOWING."`,
  gearhold: (G) => `Every automaton in Gearhold turns its head at once. "ANOMALY DETECTED. POWER LEVEL: …ERROR. ERROR. RECALCULATING. PLEASE STOP GLOWING, CITIZEN."`,
  peaks: (G) => `The snow melts in a perfect circle around your boots. The yetis watch from a distance, then quietly decide to fight someone else today.`,
  spine: (G) => `High above, something enormous laughs. <i>"Finally,"</i> says a voice like a landslide, <i>"a little hero worth getting out of bed for."</i>`,
  sylvaris: (G) => `The elven archers lower their bows before you even ask. Sylas mutters, "Nobody told me the hero would be… like THAT." ${G.legendary ? `The Queen's eyes fix on ${G.weaponIcon} ${G.weaponName}. "Where did you get that? That should be in a legend."` : ''}`,
  desert: (G) => `The mirages show your memories, then stop, rewind, and play your recent fights again in slow motion, as if the desert itself wants to watch the highlights.`,
  wastes: (G) => `Even here, where nothing grows, a few blades of green grass push up behind each step you take. The refugees stop and stare. One of them starts crying.`,
  heaven: (G) => `The prayer-angels hesitate. For the first time in three thousand years, they aren't sure who they are supposed to be praying to.`,
  citadel: (G) => `The gargoyles at the gate exchange a long look. One of them says, very quietly, "Union rules say we don't get paid enough for this."`,
  throne: (G) => `Anderlan looks at you, and for a second he simply laughs. "She sent you with ${G.legendary ? `${G.weaponIcon} ${G.weaponName}? Really?` : 'THAT much power?'} After three hundred years she finally sends a real one." He stands. "Good. Then hit me with everything."`,
  finale_goddess: (G) => `The Goddess's eyes widen. "Wait. You're the one who typed the… I mean. Who earned God Mode. Ahem. Very impressive. Please don't point ${G.weaponName} at me."`,
  finale_farewell: () => 'As you say goodbye, the light still clinging to you dims, just a little, like it knows the story is ending too.',
};

// More God Mode story lines (merged into GOD_LINES).
Object.assign(GOD_LINES, {
  lumen: () => 'The villagers don\'t cheer. They kneel. Elder Bartholomew whispers, "The portraits on our wall… none of them ever glowed like that." A little girl asks if you can make it rain candy. You are not sure you can\'t.',
  journal: () => 'You read Aden\'s notebook, and for a second the pages glow gold in your hands, as if the book recognizes a hero who might actually finish the story.',
  bakery: () => 'Hana-ko takes one look at you and pulls out a melon bun from a locked drawer. "Grandma Haruka said to save this one for a hero who arrived glowing. I thought it was a joke." It\'s still warm. It has been warm for a hundred and fifty years.',
  harbor: () => 'Redfin squints at you. "Ye know what? I\'ve fought krakens, storms and the Goddess\'s own fleet. Never been this scared of a person. I respect it."',
  kraken: () => 'The Kraken lowers its enormous eye to yours. <i>"…YOU… ARE… THE STORM… THEY… WARNED ME ABOUT."</i> It sounds almost relieved.',
  aden: () => 'Aden laughs until he has to sit down. "Ten years I guarded this bridge. If I\'d known someone like YOU was coming, I\'d have taken a nap."',
  records: () => 'When you touch the ledger, your own line glows gold. Next to "Outcome", letters you did not write appear on their own: <i>"Legendary."</i>',
  chancellor: () => '"RECALCULATING," the Chancellor wheezes. "PROBABILITY OF DEFEATING YOU: 0.0000%. PROBABILITY OF ADMIRING YOU: …100%. THIS IS NEW."',
  tomas: () => 'Old Man Tomas drops his mandarin orange. "In sixty years of heroes, I\'ve never seen one shine like that. Sit down, sit down. I want to tell my grandkids I shared a kotatsu with you."',
  vaelstrix: () => 'Vaelstrix bows her ancient head, very slightly. Every dragon on the Spine bows with her. "It has been ten thousand years since I bowed to anyone. Do not make it weird."',
  queen: () => 'Queen Aelindra falls silent mid-sentence. For the first time in her six hundred years of rule, she seems unsure of who is really in charge here.',
  sphinx: () => 'The Sphinx tilts her head. "You could have just smashed the door down, you know. With THAT much power. …But you answered the riddle anyway. I like you."',
  morr: () => 'Morr\'s blue light flares bright. "The master once said a hero would come who shone brighter than the portal itself. I thought it was just something sad men say. …It wasn\'t."',
  seraphiel: () => 'Seraphiel\'s six wings tremble. "Three thousand years of prayers, and none of them shone like you. Perhaps you are the answer they were all asking for."',
  eve: () => 'Your party sits around the fire, and nobody is scared tonight. They just keep glancing at you and smiling, like people who already know how the story ends.',
  boss_break1: () => 'Anderlan wipes violet blood from his lip and grins. "Three hundred years. I have NEVER had to use my second form this fast. Come on, then. COME ON!"',
  boss_break2: () => 'The light that was Anderlan flickers. "You\'re not even tired, are you? …Good. I don\'t want to lose to someone tired."',
  finale_aftermath: () => 'Anderlan laughs weakly from the floor. "Of all the heroes she ever sent… she finally sent a god. Took her long enough."',
  finale_choice: () => 'You realize something: with this much power, nobody here can stop whatever you choose. That\'s exactly why it matters that you choose well.',
});

// Random God Mode flavor for gameplay screens.
const GOD_FLAVOR = {
  newGame: [
    'The Goddess sees your God Mode soul and drops her coffee. "Oh. OH. You\'re one of THOSE. Okay, okay, I\'ll get the good weapons out of storage."',
  ],
  departure: [
    'The Goddess fixes your collar like a nervous parent at a school play. "Go show them what a REAL hero looks like. And please don\'t break the world. I only have the one."',
  ],
  battleStart: [
    'The enemies hesitate. Some of them are visibly reconsidering their career choices.',
    'A golden aura flares around you. Somewhere, dramatic music starts playing.',
    'Your weapon hums, hungry. The enemies can hear it too.',
    'The enemies hit twice as hard in God Mode… and you are about to show them it doesn\'t matter.',
    'One of the enemies whispers, "Is that… THE one? The legendary one?"',
    'The ground cracks under your feet just from you standing there. Oops.',
  ],
  victory: [
    'Easy. The world will need a bigger monster.',
    'Bards in three kingdoms just felt a sudden urge to write a song about you.',
    'The fallen enemies\' friends quietly delete your name from their "to defeat" list.',
    'The Goddess, watching from above, slowly applauds.',
    'Your legend grows. The local tavern is already selling commemorative mugs.',
  ],
  camp: [
    'Even the campfire burns gold tonight.',
    'Wolves gather at the edge of the firelight, not to attack, but to listen to your stories.',
    'Your companions argue about who gets to sit next to the legend tonight.',
  ],
  merchant: [
    '"For YOU? I\'d give a discount… if I didn\'t need the money. Business is business, even for gods."',
    'The merchant bows a little too low. "A God Mode customer! May I take a picture? I\'ll put it on the wall."',
  ],
  dojo: [
    'The master takes one look at you and sighs. "I don\'t know what I can teach you… but I will try my hardest."',
    'The students stop training and just watch you. One of them is taking notes.',
  ],
  boon: [
    'The candidates line up nervously. Everyone wants to be in the party of the strongest hero in Aerthal.',
    'Fate itself seems to be showing off its best offers today, just for you.',
  ],
  fate: [
    '"Spin as much as you like, sweetie," the Goddess winks. "In God Mode, my wheel is always on the house."',
  ],
  levelUp: [
    'Your power grows. Somewhere, a mountain feels slightly smaller.',
    'Level up! The sky flashes gold for a heartbeat.',
  ],
  death: [
    '"Even gods stumble," the Goddess says softly. "The difference is how they get back up. Go on. Show them again."',
    '"Enemies hit twice as hard in God Mode," the Goddess reminds you, gently. "It\'s okay. Legends are allowed to fall once or twice."',
  ],
  epilogue: [
    'And so ends the legend of the hero who came back with the power of a god, and chose to use it kindly. In every kingdom of Aerthal, a gold statue stands in your honor. None of them are accurate. All of them are shining.',
  ],
};

// ---- Even more God Mode flavor ----
const addGod = (key, lines) => { GOD_FLAVOR[key] = (GOD_FLAVOR[key] || []).concat(lines); };
addGod('battleStart', [
  'Somewhere far away, a bard tunes a lute. Something legendary is about to happen.',
  'The wind changes direction, just to get a better look at you.',
  'Your shadow stands a little taller than you do.',
  'The enemy leader quietly checks whether it is too late to surrender.',
  'Even the grass leans away from your enemies.',
  'Your companions exchange a look that says, "Oh, this is going to be FUN."',
  'Birds fall silent. Clouds part. The battlefield holds its breath.',
  'The enemies came here to fight a hero. Nobody told them it would be THIS hero.',
]);
addGod('victory', [
  'A passing merchant faints. Later, he sells the story for a fortune.',
  'The enemies\' gear is still smoking. Your hair is still perfect.',
  'Somewhere, a goblin tells its children a scary bedtime story. It is about you.',
  'The battlefield is quiet. The sun comes out, just for you.',
  'Your companions start a chant. It is your name. It is very loud.',
  'A rival adventurer watching from a hill silently decides to retire and open a bakery.',
  'Victory tastes like melon bread and destiny.',
  'Three more statues of you were commissioned while you were fighting.',
]);
addGod('camp', [
  'You sleep. The stars arrange themselves into a little crown above your head while you do.',
  'A unicorn wanders up to the campfire, sniffs your weapon, and lies down next to it. You decide not to question it.',
  'Your companions tell stories about you around the fire. They are all true, and they are all exaggerated anyway.',
  'The moons seem brighter tonight. The purple one is definitely winking at you.',
]);
addGod('merchant', [
  '"I have a special item reserved for legends! …It is a normal potion. But I put a gold ribbon on it."',
  'The merchant\'s other customers suddenly remember urgent appointments elsewhere.',
  '"Please, sign my backpack! Right here, next to where the other hero signed. …Yes, that was a long time ago."',
]);
addGod('dojo', [
  '"Teach YOU? Ha! Fine. But afterwards, you show me that one move. You know the one."',
  'The training dummies are visibly trembling.',
  'The master quietly hangs a "Closed for a Legend" sign on the door.',
]);
addGod('boon', [
  'Several would-be companions are arguing about who saw you first.',
  'Even the relics seem to glow a little brighter, as if they want to be chosen by you.',
  'A small crowd has gathered just to watch you pick.',
]);
addGod('fate', [
  'The wheel spins on its own when it sees you coming. It is excited.',
  'The Goddess has put on her nice dress for this. "What? A girl can dress up for her favorite hero."',
]);
addGod('levelUp', [
  'Your power spikes. A nearby volcano politely decides not to erupt today.',
  'Level up! Your weapon purrs.',
  'Stronger. Again. The Goddess updates your legend scroll with a sigh of pure delight.',
]);
addGod('death', [
  '"Twice-as-hard enemies, and you STILL made it this far," the Goddess says. "Get up, legend. They\'re not done being scared of you."',
  'Even your fall leaves a golden afterimage in the sky. The enemies are not sure they actually won.',
]);
addGod('event', [
  'Fate is watching this moment very closely. It wants to see what a legend does.',
  'The locals point at you and whisper. Everything you do here will become a story.',
  'Even small adventures feel big when you\'re carrying the power of a god.',
  'A child runs up to ask for your autograph, then runs away screaming happily.',
]);
addGod('eliteStart', [
  'The enemy champion sizes you up. For the first time in its life, it looks worried.',
  'This one is supposed to be dangerous. Your weapon seems to find that funny.',
  'The air crackles. A worthy opponent, finally. Your aura flares brighter, as if it\'s happy.',
  '"A god-touched hero," the champion mutters. "My master never warned me about THIS."',
]);
addGod('skillCast', [
  'Your OP skill erupts with a golden shockwave. The God Mode version comes with extra sparkle.',
  'The sky flashes gold. The Goddess, watching, shouts "THAT\'S MY HERO!" from the heavens.',
  'Reality hiccups. Somewhere, a physics professor feels a disturbance.',
  'Your power answers instantly, like it has been waiting all day for this.',
]);
addGod('crit', [
  'CRITICAL! The impact echoes across three valleys.',
  'A perfect strike. Somewhere, a sword master sheds a single proud tear.',
  'The hit lands so hard the enemy\'s ancestors feel it.',
]);
addGod('potion', [
  'You drink the potion with legendary style. It tastes like victory and melon.',
  'Even your potion-drinking looks heroic. A nearby bard takes notes.',
]);
addGod('companionJoin', [
  '"Fighting next to a God Mode legend? My mother is going to be SO proud."',
  'Your new companion keeps staring at your weapon with stars in their eyes.',
  '"I\'ll tell my grandchildren about this day. I\'ll tell EVERYONE about this day."',
]);

// Lines written for each legendary weapon (battle start / victory).
const GOD_WEAPON_LINES = {
  excalibur: [
    'Excalibur shines like a second sun. The enemies shield their eyes. Some of them start praying.',
    'The holy blade sings a single clear note. Every undead within a mile feels it in their bones.',
    'The Lady of the Lake would be proud. So would every knight who ever dreamed of this sword.',
  ],
  murasame: [
    'Murasame slides a finger-width out of its sheath. Every enemy suddenly feels very, very cut.',
    'The cursed blade whispers: "More." For once, you agree with it.',
    'A crescent moon reflects on Murasame\'s edge, even though it is the middle of the day.',
  ],
  codex: [
    'The Codex of Creation flips its own pages to a fresh chapter titled "How They Lost."',
    'You open the Codex. The enemies\' names are already written in it, with a line through them.',
    'Ink glows in the air around you. Reality is waiting for your edits.',
  ],
};
