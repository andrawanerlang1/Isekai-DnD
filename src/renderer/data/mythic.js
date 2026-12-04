'use strict';
/* ==========================================================================
 * MYTHICAL MODE text: shown in cosmic rainbow text instead of the God Mode
 * gold lines. Funny, absurd, over the top. Same keys as GOD_LINES/GOD_FLAVOR.
 * ========================================================================== */

const MYTHIC_LINES = {
  arrival: (G) => `You wake up in the grass. The grass immediately files a complaint for emotional damages. The two moons rearrange themselves into a smiley face. Your stats are all <b>99</b>. You are carrying ${G.weaponIcon} <b>${G.weaponName}</b> and literally every relic in existence. The slimes have already formed a support group.`,
  lumen: () => 'The goblins didn\'t flee. They saw you coming from three kilometers away, apologized to the village in writing, returned every chicken they ever stole, and enrolled in community college.',
  woods: () => 'The whispering trees stop gossiping and start a fan club. They have merchandise. It is leaves. It is all just leaves with your face scratched on them.',
  journal: () => 'You flip through Aden\'s notebook. On the last page, in fresh ink: <i>"Day ∞: someone with 99 in every stat just walked past my bridge. I am going to go lie down."</i>',
  saltmere: () => 'Saltmere declares a public holiday in your honor before you even reach the gate. The fish market is giving away fish. The fish are also giving away themselves.',
  bakery: () => 'Hana-ko takes one look at your 99 stats and hands you the bakery. The whole bakery. "Grandma Haruka said to give it to the first hero who could lift the oven with one hand. You lifted it with your EYEBROW."',
  harbor: () => 'Redfin surrenders his entire fleet, his hat, his parrot and his dignity. "Take the parrot. The parrot is the real captain anyway."',
  voyage: () => 'The ship doesn\'t sail. You simply walk across the Sunless Sea. The water was too intimidated to let you sink.',
  kraken: () => 'The Kraken tries to look scary, sees your stats, and slowly sinks back down while pretending it was just there to say hi.',
  pass: () => 'Aden sees you, drops his sword, and starts applauding. "Nope. Nope nope nope. I\'ve guarded this bridge for ten years and I am NOT getting paid enough for whatever YOU are."',
  aden: () => 'Aden asks if your cheat skill came with a cheat code for the cheat skill. You don\'t answer. He takes that as a yes.',
  library: () => 'The drowned scholars rise from the water, see you, and immediately start writing a new book. It is titled <i>"How to Survive Meeting a Mythic Hero: A Guide (Chapter 1: You Don\'t)."</i>',
  records: () => 'The ledger opens to your page. Under "Outcome", it just says <i>"lol"</i>. You did not write that. The ledger has developed a sense of humor out of pure shock.',
  gearhold: () => 'Every automaton in Gearhold scans you at once, overheats, and politely restarts in Safe Mode.',
  chancellor: () => '"ERROR 404: CHANCE OF VICTORY NOT FOUND." The Chancellor then plays the sad trombone sound effect on its own internal speakers.',
  peaks: () => 'You walk up the mountain. The mountain gets shorter out of respect. The yetis have left a fruit basket with a note: "Please don\'t."',
  tomas: () => 'Old Man Tomas takes one look at your stats and says, "In MY day, the max was 20." Then he hands you his kotatsu, his mandarin oranges and the deed to his hut, "just in case."',
  spine: () => 'Every dragon on the Spine has gathered on the cliffs. Not to fight. To watch. One of them brought popcorn. Dragons don\'t even like popcorn.',
  vaelstrix: () => 'Vaelstrix, ten thousand years old, oldest living thing in Aerthal, quietly asks for your autograph. "For my nephew," she says. She has no nephew.',
  sylvaris: () => 'The elves have six hundred years of etiquette for greeting royalty. They have nothing for you. The Queen is just standing there, holding a teacup, vibrating.',
  queen: () => 'Queen Aelindra offers you her crown. Then the second crown. Then she just starts handing you every shiny thing in the room. Sylas is holding up a sign that says "PLEASE STOP".',
  desert: () => 'The mirages try to show your memories. They show a loading screen instead. Your memories are too powerful to render.',
  sphinx: () => 'The Sphinx opens her mouth to ask a riddle, looks at your stats, and asks something else: "Can you… help me with my taxes?"',
  wastes: () => 'Flowers bloom behind you with every step. Then trees. Then, unexpectedly, a small shopping mall. The Grey Wastes are now prime real estate.',
  morr: () => 'General Morr\'s blue soul-flame turns pink with embarrassment. "Three hundred years I\'ve guarded this hill. They did NOT train us for someone with 99 Constitution."',
  heaven: () => 'The prayer-angels see you and immediately start praying. To you. The Goddess, watching, mutters "unbelievable" and starts updating her résumé.',
  seraphiel: () => 'Seraphiel, the first prayer ever spoken, kneels and asks if she can switch religions. You say you\'re not a religion. She says "not YET."',
  citadel: () => 'The gargoyles at the gate exchange one look, unscrew themselves from the wall, and walk away. One of them leaves a two-weeks-notice letter on the doorstep.',
  eve: () => 'Your party tries to have an emotional heart-to-heart. Every time anyone says "if we don\'t make it", everyone looks at your stats and starts laughing uncontrollably.',
  throne: (G) => `Anderlan sees you, drops his dramatic villain cape, and sighs. "She sent the… MYTHIC one? With ${G.weaponIcon} ${G.weaponName}? I prepared a three-form boss fight. Three hundred years of planning. You are going to speedrun it, aren't you."`,
  boss_break1: () => 'Anderlan\'s first form falls in what the court historians will later describe as "an unreasonably short amount of time." He gets up muttering, "That was supposed to be a 20-minute fight."',
  boss_break2: () => 'The beast collapses. Anderlan\'s final form flickers into being, takes one look at you, and asks, completely sincerely, "Is there a surrender button? Like in a menu? Can you check?"',
  finale_aftermath: () => 'Anderlan laughs so hard he cries. "Three hundred years of being the Demon Lord, and I lost to someone whose stats are all NINETY-NINE. I don\'t even feel bad. That\'s just math."',
  finale_goddess: () => 'The Goddess arrives, looks at you, looks at your stats, looks at the cheat codes you typed, and says, "You know what? I respect it. I don\'t understand it. But I respect it."',
  finale_choice: () => 'Technically, with your stats, you could choose all four endings at once. You decide not to. The universe is grateful. It was very nervous.',
  finale_farewell: () => 'As you say goodbye, your 99 Charisma (it isn\'t even a stat in this game) makes everyone cry at the same time. Even the throne. The throne is crying.',
};

const MYTHIC_FLAVOR = {
  newGame: [
    'The Goddess sees your Mythic soul, screams, and hides behind her own throne. "Who gave you a MYTHIC save file?! That\'s not even supposed to EXIST!"',
  ],
  departure: [
    'The Goddess hands you every relic she owns, then her spare relics, then her emergency relics, then her keys. "Please don\'t destroy my world. Bring the keys back. PLEASE bring the keys back."',
  ],
  battleStart: [
    'The enemies read your stat sheet. One of them faints. The others carry him away and come back nervously.',
    'Enemies hit THREE times as hard in Mythical Mode. Your 99 Constitution finds this adorable.',
    'The battle music starts, sees you, and switches to a much more respectful song.',
    'One of the enemies asks if it\'s too late to join your party instead.',
    'The battlefield quietly downloads a bigger font for the damage numbers.',
    'The narrator takes a deep breath. This is going to be a lot of typing.',
    'The enemies have prepared a strategy. It was a good strategy. It did not account for the number 99.',
    'A small rainbow appears over your head. It has no reason to be there. It just wanted to be part of this.',
  ],
  victory: [
    'The enemies were defeated so hard that their great-great-grandchildren will be born slightly startled.',
    'Overkill detected. The game had to borrow damage numbers from another game.',
    'The fallen enemies are given a participation trophy. They earned it, emotionally.',
    'A passing cloud stops to clap. Clouds don\'t have hands. It found a way.',
    'Victory! Also, the planet tilted 0.0001 degrees. The scientists are blaming you. They are correct.',
    'The bards gave up writing songs about you. They just play a single, very long, very loud note now.',
    'The enemies\' loot was so intimidated it dropped itself into your pocket.',
  ],
  camp: [
    'You sleep. The campfire, out of respect, keeps itself burning all night. Then it makes breakfast.',
    'A dragon, a unicorn and three slimes show up to ask for life advice. You give it. It is excellent advice.',
    'The stars come down to sit around your campfire. One of them roasts a marshmallow. It is a sun. The marshmallow evaporates.',
  ],
  merchant: [
    '"Infinite gold? INFINITE GOLD?! …Sir. Madam. Legend. Please, buy the whole shop. Buy ME. I have a family."',
    'The merchant sees your bottomless wallet, quietly closes his shop, and opens a new one called "Everything Is For You".',
    '"Normally I would haggle, but you could buy the concept of haggling. So. Here."',
  ],
  dojo: [
    'The master bows so low he has to be helped back up by three students.',
    '"Teach YOU? I just came here to ask if YOU have any openings at your dojo."',
    'The training dummies have unionized and refuse to be hit by you. The union rep is crying.',
  ],
  boon: [
    'Every potential companion in Aerthal has formed an orderly queue. It wraps around the continent twice.',
    'The relics would like to join your party, but you already own all of them. They are sad about it. They are also proud.',
    'Fate rolled out a red carpet. Fate does not usually do red carpets.',
  ],
  fate: [
    'The Wheel of Fate takes one look at you and spins itself out of nervousness.',
    '"Honestly, sweetie," says the Goddess, "what would you even DO with a different skill? You\'re at 99 in everything."',
  ],
  levelUp: [
    'Level up! Your stats can\'t go higher than 99 in a way that makes sense, so they go higher in a way that doesn\'t.',
    'Level up! A small new continent forms somewhere in the ocean. Coincidence? No.',
    'Level up! Somewhere, a calculator gives up.',
  ],
  death: [
    '…How. HOW. Enemies at triple damage, sure, but you have 99 in EVERYTHING. The Goddess is checking the code for bugs. "There\'s no way. Get up. I\'m filing a bug report."',
    'You died? In MYTHICAL Mode? The enemies are just as confused as you are. One of them is apologizing.',
  ],
  epilogue: [
    'And so the Mythic Hero saved Aerthal in what historians call "the least fair fight in recorded history." Every statue of you is now 99 meters tall. They had to stop building them because they were blocking the sun. The sun said it was fine. The sun is a fan.',
  ],
  event: [
    'The locals have built a small shrine on the spot where you are standing. They built it in the last thirty seconds. They are very motivated.',
    'Even fate itself is nervous about what happens next. It took notes.',
    'A wandering philosopher sees you and immediately rewrites her entire philosophy.',
  ],
  eliteStart: [
    'The champion was told to "hold the line." The champion is now reconsidering where the line is.',
    'This is supposed to be a boss-tier enemy. The game is having an existential crisis about the word "boss".',
    'The enemy champion checks its own health bar, then yours, then quietly asks if this is a tutorial.',
  ],
  skillCast: [
    'Your OP skill activates. The OP skill is, itself, impressed by you.',
    'The screen flashes every color, including several that don\'t exist yet.',
    'Somewhere, a game balance designer feels a chill down their spine.',
  ],
  crit: [
    'MYTHIC CRIT! The number was so big it wrapped around to the other side of the screen.',
    'CRITICAL! The enemy\'s armor files for divorce from the enemy.',
    'A crit so hard it knocked a cloud out of the sky.',
  ],
  potion: [
    'You drink an infinite potion from your infinite potion supply. It refills itself out of respect.',
    'Potion? You didn\'t even need it. You just like the flavor. (Melon.)',
  ],
  companionJoin: [
    '"I just want to say, before we start: I am SO honored, and also very scared."',
    'Your new companion bows, then bows again, then asks if they can just carry your bags. You have infinite bags.',
  ],
};

const MYTHIC_WEAPON_LINES = {
  truck_kun: [
    'Truck-kun revs its engine. Every enemy has a sudden flashback to a life they never lived.',
    'The truck honks once, politely. Three enemies get isekai\'d out of pure fear.',
    'Truck-kun is not parked. Truck-kun is never parked. Truck-kun is waiting.',
  ],
  eternal_bun: [
    'The Eternal Melon Bun glows, warm and golden. The enemies smell it and briefly forget why they are fighting.',
    'Your melon bun weapon is still perfectly fresh. It has been fresh since the first page. It will be fresh after the last.',
    'A crumb falls from the Eternal Melon Bun. It lands on an enemy. The enemy is now emotionally devastated.',
  ],
  dev_keyboard: [
    'You crack your knuckles over the Creator\'s Keyboard. Somewhere, a game developer named PapaBear feels a great disturbance.',
    'The keyboard autocompletes the enemy\'s name to "defeated".',
    'You press Caps Lock. The battle is now LOUDER.',
  ],
};
