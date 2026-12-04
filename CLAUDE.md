# Isekai DnD — project notes for Claude

Small single-player, turn-based D&D-style game built with Electron and plain HTML/CSS/JS. There is no framework, no bundler, and no build step for the renderer.

## Commands
- `npm install`: install Electron and electron-builder (dev deps)
- `npm start`: run the game
- `npm run dist:win`: build the Windows `.exe` (portable + NSIS installer) into `dist/`
- `npm run dist:mac`: build for macOS
- `npm run android:sync`: copy `src/renderer` into the Android project (Capacitor, `android/` folder)
- `npm run android:apk`: sync and build a debug APK (`android/app/build/outputs/apk/debug/`). Needs JDK 21 and the Android SDK (`ANDROID_HOME`), which are **not installed yet** on this Mac.

## Structure
- `src/main.js`: Electron main process. Creates one window and loads the renderer. Keep it minimal.
- `src/renderer/index.html`: shell with a strict CSP (`script-src 'self'`, so no inline scripts). Loads data files, then `game.js`.
- `src/renderer/data/core.js`: constants, `DIFFICULTY` (with per-chapter scaling), stat-roll comments, 50 OP `SKILLS`, 19 `COMPANIONS` (3 legendary), 46 relics (`ITEMS`, 3 legendary).
- `src/renderer/data/weapons.js`: 12 `WEAPONS`. Each art has its own `use(B)`. Weapon traits: `stat` ('AC' allowed), `growth`, `critMult`, `pierce`, `splash`, `holy`, `ranged`.
- `src/renderer/data/techniques.js`: 44 `TECHNIQUES` in 4 tiers (`TECH_TIERS` gate them by chapter). Re-learning a known technique upgrades it ★.
- `src/renderer/data/enemies.js`: `ENEMIES` for all 15 chapters, and `BOSS_SUPPORT` plus `BOSS_SUPPORT_CAP` (story allies who help in the final fight).
- `src/renderer/data/story.js`: the 15-chapter `ROUTE`, crossroads `BOONS`, skill encounters `DOJOS`, `STORY` scenes and the `EPILOGUE(G)` builder.
- `src/renderer/data/events.js`: random `EVENTS`.
- `src/renderer/game.js`: engine (one IIFE): screens, dice, party combat, intents, statuses, techniques, inventory modal, soul memory.
- `src/renderer/style.css`: all styling.

## Game flow
Main menu (`screenMenu`: Continue · New Game · Reincarnate · God Mode · How to Play · Credits · Quit) → new game (`screenNewGame(mode)`: name and icon) → intro → stat roll (up to `STAT_ROLLS` tries, with vague comments from the Goddess) → weapon → OP skill (first offer: no SSS and no EX; rerolls cost −1 stat) → `ROUTE`: 15 chapters → Anderlan (3 forms) → finale scenes → epilogue (4 endings).
- Crossroads (`boon`): 1 companion AND 1 relic. Skill encounter (`dojo`): spend gold on ONE technique (max `MAX_TECHNIQUES`, or forget one) or ONE relic.
- Wheel of Fate (`fate`, end of each chapter): reroll the OP skill for `FATE_REROLL_COST` × max HP. EX skills only appear from `EX_UNLOCK_CHAPTER`. If the current skill is EX, it can instead be empowered once per wheel (★ up to `EX_MAX_LEVEL`: +30% power per ★ for actives, `upgrade(p)` for passives).
- Combat: the player acts (attack, 2 weapon arts, OP skill, techniques, defend, potion), then companions (AI), then each enemy. Enemy intents are planned at the start of the player's turn. Focus (⚡) pays for arts and techniques.
- Death: the player keeps 1 technique and up to N relics, where N is the death count (3rd death = 3 relics). `saveSoul()` writes natural stats (relic/skill bonuses stripped through the recorded deltas), level, XP, gold, the OP skill with its ★ level, and the kept relic/technique to localStorage (`SAVE_KEY`). Reincarnating goes: Goddess scene → `screenRestructure` (re-roll the stat spread `RESTRUCTURE_ROLLS` times, same total) → weapon → `applyCarry()` → Chapter 1.
- Saves (localStorage): `RUN_KEY` is the single autosave slot, written by `saveRun()` at the start of every route node (and after offers are generated, so Crossroads/dojo/event offers survive a reload). It's cleared on death and on finishing. `SAVE_KEY` is the soul memory (`.god` suffix in God Mode). `META_KEY` holds clears and `godUnlocked`.
- God Mode (`run.mode === 'god'`, check with `isGod()`): gold is refilled to `GOD_GOLD` on every screen; stat, skill, offer, restructure and Wheel of Fate rerolls are unlimited and free; dojo purchases are unlimited; the three `legendary` weapons can be picked (in normal mode they're shown locked).
- Crossroads and dojos offer `OFFER_REROLLS` rerolls of the offers not yet picked (state lives in `run.boon` / `run.dojo`).
- Legendary companions are offered from `LEGENDARY_COMPANION_CHAPTER` and legendary relics from `LEGENDARY_RELIC_CHAPTER`. `drawWithLegend` reserves one slot for them. Boss forms can also be rewound through `run.checkpoint`. Finishing the epilogue clears the soul.
- Story flags (`run.flags`): lumen, haruka, redfin, kraken, aden, ledger, gearhold, tomas, vaelstrix, queen, sphinx, morr, seraphiel, letter, anderlan, goddess, ending, bun, bunOffered. `EPILOGUE` and `BOSS_SUPPORT` read them.

## Android
Capacitor wraps `src/renderer` (config in `capacitor.config.json`, appId `com.papabear.isekaidnd`). After changing the game, run `npm run android:sync` before building. Mobile layout lives in the `@media (max-width: 760px)` block at the end of style.css. In the app (`IS_NATIVE`), the Quit button is hidden, and secret codes are entered by tapping the menu logo 5 times.

## Conventions and pitfalls
- Security: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. The renderer has no Node access, and it should stay that way.
- **Escape player input** (name, custom emoji) with `esc()` before putting it into `innerHTML`.
- Player avatar may be an uploaded image (data: URL). Render it only through `avatarHtml()`.
- Skills, relics and techniques: passives use `apply(p)` (sets `p.flags.*`; a new flag must be initialised in `newPlayer()` and read somewhere in game.js). Always grant relics with `giveItem()` and skills with `applySkill()`, so their changes are recorded and can be undone or stripped. Active skills use `use(B)` with the battle API `B` (`target`, `enemies`, `hit(e,…)`, `hitAll`, `heal`, `healAll`, `buff`, `status(e,…)`, `check`, `flee(e)`).
- Story, events and crossroads text get the `G` helper API. `G.name` and `G.skill` are already escaped.
- `battle.enemies` can grow mid-fight (boss summons). Iterate over `.slice()` when acting on it.
- Data files load as classic scripts. Top-level `const`s in data.js are shared globals for game.js, so keep the script order in index.html.
- Balance: `DIFFICULTY` in data/core.js scales all enemy HP and damage. It's tuned so the smoke-test bot wins about 70% of runs, so re-check that after balance changes. Per-enemy numbers are in `ENEMIES`, and player HP is in `calcMaxHp()`.

## Testing
No test suite yet. To smoke-test, drive the renderer headlessly from a throwaway Electron script: load index.html, click through the screens, and watch the console for errors. Add `app.on('window-all-closed', () => {})` to that script, or Electron quits after the first window is destroyed. Run at most about 3 windows in parallel; more can crash renderers.
