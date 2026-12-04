<div align="center">

# 🚚💥✨ Isekai DnD

**An ordinary person. Another world. One completely broken skill.**

A story-driven, turn-based **d20 adventure game** about an exhausted event planner who gets hit by a truck on the way home from work, wakes up in the fantasy world of **Aerthal**, and has to stop a Demon Lord who might not be the villain at all.

*Created by **Andrawan EP** (a.k.a **PapaBear** 🐻)*

![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Android-8a6cff)
![Engine](https://img.shields.io/badge/built%20with-Electron%20%2B%20vanilla%20JS-f5c76b)
![Chapters](https://img.shields.io/badge/story-15%20chapters-ff5c8a)
![Endings](https://img.shields.io/badge/endings-4-7cf0b0)

</div>

---

## 📖 The story

You are painfully, perfectly *normal*. You work at an event agency where the client changes the stage color three times and then asks you to "make it pop more." Tonight, your motorcycle got stolen, so you walk home through the rain with a convenience-store melon bun…

**HOOOOOONK.**

A slightly-too-cheerful Goddess apologizes for the truck, rebuilds your body with a few dice rolls, hands you a cheat skill, and drops you into Aerthal to defeat **Anderlan, The Bringer of Chaos**.

Along the way you'll find a notebook written in your own language, a hero who quit guarding a bridge, a ledger with forty-seven names in it (yours is the last), and the uncomfortable question of **why the Goddess keeps summoning heroes at all.**

How it ends is up to you: go home, stay, break the cycle, or something else entirely.

---

## ✨ Features

### 🗺️ A 15-chapter adventure
From the Verdant Fields to the Sunless Sea, Clockwork Gearhold, the Dragon's Spine, the Dreaming Desert, the Shattered Heaven and finally the Throne of Anderlan. That's **131 steps** of battles, events, campfires, merchants, crossroads and story scenes, with a **3-form final boss**, **4 endings** and an epilogue that remembers your choices: who you spared, who you trusted, and what you did with that melon bun.

### ⚔️ Tactical d20 combat
- **Enemy intents:** every enemy shows its next move (who it's targeting, a heavy hit, an area attack, a heal, a counter stance), so you can plan around it.
- **Focus (⚡):** attacking builds it, and **weapon arts** and **techniques** spend it.
- **Statuses and weaknesses:** poison, burn, stun, freeze, vulnerable, weaken, physical and magic resistances, splitting slimes, wolf packs, constructs, twin bosses and more.
- **Party battles:** up to 3 companions with their own AI and abilities fight beside you.

### 🎒 A huge collection

| | Count | Tiers |
|---|---|---|
| 🗡️ Weapons | **18** | 12 normal · 3 ⭐ legendary · 3 🔥 EX |
| 🌟 OP skills | **60** | S · SS · SSS · EX (upgradeable to ★5) |
| 📘 Techniques | **56** | Common · Rare · Epic · Legendary · EX (upgradeable to ★3) |
| 🤝 Companions | **35** | Normal · Story · ⭐ Legendary · 🔥 EX |
| 💎 Relics | **63** | Normal · Story · ⭐ Legendary · 🔥 EX |
| 👹 Enemies | **50** | including elites, bosses and a 3-form final boss |

Every companion has their own voice: lines when they join, banter, a heartfelt talk the night before the final battle, a farewell and an epilogue ending.

### 💀 Die stronger, try again
Death is part of the journey. **The Goddess remembers you.** You keep your **level, stats, gold and OP skill**, plus one technique and **one relic for every time you've died**. You can also **restructure your stats** (same total, new shape) before your next life.

### 🎮 Quality of life
- **Autosave** at every step, with **Continue** on the main menu
- **📚 Codex** of every skill, companion, relic and technique you've discovered
- **🎒 Inventory** at any time (press **I**)
- A collapsible header, a phone-friendly layout, and animated backgrounds for EX, SSS and legendary items

---

## 👑 Game modes

| Mode | How to unlock | What changes |
|---|---|---|
| **Normal** | Always available | The intended experience. |
| **👑 God Mode** | Finish the game once | Unlimited rerolls · 3 ⭐ legendary weapons (Excalibur, Murasame, Codex of Creation) · extra story scenes where the world reacts to your power · **enemies hit 2× harder** |
| **🌌 Mythical Mode** | Clear God Mode once | All stats start at **99** · you start with **every relic** · infinite gold and potions · 3 🔥 EX weapons (Truck-kun, the Eternal Melon Bun, the Creator's Keyboard) · absurd cosmic story text · **enemies hit 3× harder** |

Finish Mythical Mode for the **true end**.

<details>
<summary>🤫 Secret codes (spoilers!)</summary>

Type one of these on the **main menu** (on touch screens, tap the logo 5 times to open a code box):

| Code | Effect |
|---|---|
| `unlockgodmode` | Unlocks God Mode |
| `unlockmythicalmode` | Unlocks Mythical Mode |
| `unlockcodex` | Reveals every Codex entry |
| `unlocktrueend` | Marks the game as fully completed |

</details>

---

## 🚀 How to play

### Windows
Download the latest build from [**Releases**](https://github.com/andrawanerlang1/Isekai-DnD/releases) (when available):
- `Isekai DnD 1.0.0.exe`: portable, just double-click
- `Isekai DnD Setup 1.0.0.exe`: installer

> Windows SmartScreen may warn you the first time because the app isn't code-signed. Click **More info → Run anyway**.

### From source (Windows / macOS / Linux)
You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
git clone https://github.com/andrawanerlang1/Isekai-DnD.git
cd Isekai-DnD
npm install
npm start
```

### Controls
| | |
|---|---|
| **Click / tap** | Everything: choose actions, pick targets, select cards |
| **Click an enemy** | Change your target |
| **I** | Open or close the inventory |
| **Esc** | Close the inventory or dialogs |

---

## 🛠️ Building

| Command | Result |
|---|---|
| `npm start` | Run the game |
| `npm run dist:win` | Windows portable `.exe` and installer, in `dist/` |
| `npm run dist:mac` | macOS build |
| `npm run android:sync` | Copy the game into the Android project (`android/`) |
| `npm run android:apk` | Build a debug APK (needs JDK 21 and the Android SDK) |

The Android app is a [Capacitor](https://capacitorjs.com/) wrapper around the same game files. You can also open the `android/` folder in Android Studio and choose **Build → Build APK(s)**.

---

## 🧩 Project structure

```
src/
├── main.js               Electron main process (single window, save flushing)
└── renderer/
    ├── index.html        Shell with a strict Content Security Policy
    ├── game.js           Game engine: screens, combat, AI, saves, modes
    ├── style.css         All styling, incl. animations and phone layout
    └── data/
        ├── core.js       Constants, OP skills, companions, relics
        ├── weapons.js    All 18 weapons and their arts
        ├── techniques.js All techniques and tiers
        ├── enemies.js    Enemies, bosses and final-battle allies
        ├── story.js      The 15-chapter route, scenes, epilogue, God Mode text
        ├── mythic.js     Mythical Mode text
        └── events.js     Random events
```

The game is plain HTML, CSS and JavaScript, with no framework and no bundler. **Almost all content lives in `src/renderer/data/`**, so adding a skill, relic, companion or story scene usually means editing a single data file. Saves use `localStorage`.

---

## 💛 Credits

**Created by Andrawan EP**, a.k.a **PapaBear** 🐻

Thank you for playing, for every reroll, every companion you befriended, and every time you got back up after falling. That was the whole point.

<sub>Built with the help of Claude (Anthropic).</sub>
