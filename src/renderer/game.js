'use strict';
/* ==========================================================================
 * GAME ENGINE — screens, dice, party combat, intents, statuses, story,
 * soul memory (death keeps level/stats/gold), inventory, dojos.
 * Content lives in data/*.js.
 *
 * Battle API (B) given to OP skills and techniques:
 *   B.target, B.enemies, B.allies, B.player, B.level (★), B.power
 *   B.hit(e, n, label, opts) → dmg · B.hitAll(fn|n, label, opts)
 *   B.heal(a, n, label) · B.healAll(n, label, {revive}) · B.lowestAlly()
 *   B.buff(k, t) · B.check(stat, dc) · B.flee(e) · B.poison(e, n)
 *   B.burn(e, turns, dice) · B.stun(e, t) · B.freeze(e, t) · B.vuln(e, t)
 *   B.weaken(e, t) · B.focus(n) · B.strike(e, opts) → hit? · B.companionsAct(mult)
 *   B.selfDamage(n) · B.reviveOne(pct) · B.rally(n) · B.roll · B.mod · B.log
 * ========================================================================== */
(() => {
  const $app = document.getElementById('app');
  const $hud = document.getElementById('hud');
  const $modal = document.createElement('div');
  $modal.id = 'modal';
  $modal.className = 'hidden';
  document.body.appendChild($modal);

  /* ------------------------------- Utilities ------------------------------- */
  const rand = (n) => Math.floor(Math.random() * n) + 1;
  const roll = (count, sides) => { let t = 0; for (let i = 0; i < count; i++) t += rand(sides); return t; };
  const rollD = (d) => roll(d[0], d[1]) + (d[2] || 0);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (n) => (n >= 0 ? `+${n}` : `${n}`);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stripTags = (s) => String(s).replace(/<[^>]*>/g, '');
  const diceStr = (d) => `${d[0]}d${d[1]}${d[2] ? `+${d[2]}` : ''}`;
  const hasTrait = (e, t) => (e.traits || []).includes(t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stars = (n) => '★'.repeat(n);
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function weighted(list) {
    let r = Math.random() * list.reduce((s, m) => s + (m.w || 1), 0);
    for (const m of list) { r -= (m.w || 1); if (r <= 0) return m; }
    return list[0];
  }
  const TECH = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]));

  /* -------------------------------- State ---------------------------------- */
  let P = null;        // player
  let run = null;      // per-life progress
  let battle = null;   // current battle
  let uidSeq = 0;
  // Running inside the Android app (Capacitor) or on a small touch screen?
  const IS_NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const IS_SMALL = () => window.innerWidth < 760;
  let MODE = 'normal';   // 'normal' | 'god' | 'mythic' (chosen on the main menu)
  // Mythical Mode follows every God Mode rule (isGod) and adds its own (isMythic).
  const isGod = () => !!(run && (run.mode === 'god' || run.mode === 'mythic'));
  const isMythic = () => !!(run && run.mode === 'mythic');
  const leftLabel = (n) => (isGod() ? '∞' : n);
  // A random gold God Mode line for a screen (empty outside God Mode).
  const godText = (key) => { const src = isMythic() ? MYTHIC_FLAVOR : isGod() ? GOD_FLAVOR : null; return src && src[key] ? pick(src[key]) : ''; };
  const godMark = () => (isMythic() ? '🌌' : '👑');
  const godCls = () => (isMythic() ? 'mythic-line' : 'god-line');
  const godLine = (key) => { const t = godText(key); return t ? `<p><span class="${godCls()}">${godMark()} ${t}</span></p>` : ''; };

  function newPlayer(name, avatar) {
    return {
      name, avatar, stats: {}, weapon: null, skill: null, skillDelta: null, skillLevel: 1,
      level: 1, xp: 0, hp: 1, maxHp: 1, bonusHp: 0, deaths: 0, bonusAc: 0,
      potions: STARTING_POTIONS, gold: STARTING_GOLD,
      party: [], items: [], itemDeltas: [], techniques: [], techLevels: {},
      flags: {
        hitBonus: 0, critBonus: 0, extraAttacks: 0, xpMult: 1, reviveCharges: 0, lifesteal: 0,
        evasion: 0, armor: 0, thorns: 0, thunder: 0, allyDmg: 0, allyAc: 0, allyHit: 0, partyRegen: 0,
        skillCdr: 0, echo: 0, goldMult: 1, bonusDice: 0, acBonus: 0, potionBoost: 1,
        fpRegen: 0, maxFp: 0, startFp: 0, weakMult: 1.5, poisonOnHit: 0, artDiscount: 0, magicMult: 1,
        plotArmor: 0, godslayer: 0, reflect: 0, regen: 0, eventBonus: 0, freezeChance: 0,
        enemyHitMalus: 0, weaponDmg: 0,
        advantage: false, fullPotions: false, berserk: false, elemental: false, foresight: false,
        counter: false, burnOnMagic: false, defendBonus: false, potionParty: false, openingBarrier: false,
        companionRevive: false, combo: false, necro: false, burnOnHit: false, foresightFp: false, techCdr: 0,
        doubleCast: 0, harvest: false, reviveHealsParty: false,
      },
    };
  }
  function newRun() {
    return { mode: MODE, boon: null, eventPick: null, step: 0, usedEvents: [], rerollsLeft: MAX_SKILL_REROLLS, skillChoices: [], seenSkills: new Set(), flags: {}, pending: null, checkpoint: null, dojo: null, fateUpgradedAt: -1 };
  }

  const isP = (a) => a === P;
  const mod = (stat) => Math.floor((P.stats[stat] - 10) / 2);
  const prof = () => 2 + Math.floor((P.level - 1) / 4);
  const xpToNext = () => P.level * 100;
  const lvBonus = () => Math.floor((P.level - 1) / 2);
  const maxFp = () => BASE_MAX_FOCUS + P.flags.maxFp;
  // The stat that powers your weapon ('AC' weapons use (AC − 10) / 2).
  const wMod = () => (P.weapon.stat === 'AC' ? Math.floor((playerAC() - 10) / 2) : mod(P.weapon.stat));
  const growthStat = () => P.weapon.growth || P.weapon.stat;
  const techLevel = (id) => P.techLevels[id] || 1;
  const techPower = (id) => 1 + 0.3 * (techLevel(id) - 1);
  const skillPower = () => 1 + 0.3 * (P.skillLevel - 1);
  const chapterNow = () => (run ? chapterBounds(run.step).ch.n : 1);

  function calcMaxHp() {
    const c = mod('CON');
    const w = P.weapon ? P.weapon.hpBonus : 0;
    return Math.max(15, 40 + c * 5 + (P.level - 1) * (10 + Math.max(0, c)) + w + P.bonusHp);
  }
  const compMaxHp = (c) => c.baseHp + (P.level - 1) * 6;
  function refreshMaxHp() {
    const old = P.maxHp;
    P.maxHp = calcMaxHp();
    P.hp = Math.max(1, Math.min(P.maxHp, P.hp + Math.max(0, P.maxHp - old)));
    for (const c of P.party) {
      const o = c.maxHp; c.maxHp = compMaxHp(c);
      c.hp = Math.min(c.maxHp, c.hp + Math.max(0, c.maxHp - o));
    }
  }
  function playerAC() {
    let a = 10 + mod('DEX') + (P.weapon ? P.weapon.acBonus : 0) + P.flags.acBonus + (P.bonusAc || 0);
    if (battle) {
      if (battle.buffs.dragon > 0) a += 4;
      if (battle.defending) a += 5;
      if (battle.buffs.riposte || battle.buffs.riposteAc) a += 3;
      if (battle.buffs.aegis > 0) a += 5;
      if (battle.buffs.fortress > 0) a += 4;
    }
    return a;
  }
  const allyAC = (a) => (isP(a) ? playerAC() : a.ac + P.flags.allyAc + (a.bonusAc || 0) + (battle && battle.buffs.aegis > 0 ? 5 : 0) + (battle && battle.buffs.fortress > 0 ? 4 : 0));
  const allies = () => [P, ...P.party.filter((c) => c.hp > 0)];

  function avatarHtml(av, cls = '') {
    if (!av) return '🧑';
    if (av.kind === 'img') return `<img class="av ${cls}" src="${esc(av.value)}" alt="avatar" />`;
    return esc(av.value);
  }

  function recruit(id) {
    if (P.party.length >= MAX_PARTY || P.party.some((c) => c.id === id)) return false;
    const d = COMPANIONS[id];
    markSeen('companions', id);
    const c = { ...d, id, baseHp: d.hp, cd: 0 };
    c.maxHp = compMaxHp(c); c.hp = c.maxHp;
    P.party.push(c);
    return true;
  }

  // Stat/flag changes from relics and passives are recorded so they can be undone
  // (skill swaps) or stripped out (soul memory keeps only natural stats).
  function numSnapshot() { return { flags: { ...P.flags }, stats: { ...P.stats }, bonusHp: P.bonusHp }; }
  function snapshotDiff(a, b) {
    const d = [];
    for (const grp of ['flags', 'stats']) {
      for (const k of Object.keys(b[grp])) {
        if (a[grp][k] === b[grp][k]) continue;
        if (typeof a[grp][k] === 'number' && typeof b[grp][k] === 'number') d.push([grp, k, 'num', b[grp][k] - a[grp][k]]);
        else d.push([grp, k, 'set', a[grp][k]]);
      }
    }
    if (a.bonusHp !== b.bonusHp) d.push(['root', 'bonusHp', 'num', b.bonusHp - a.bonusHp]);
    return d;
  }
  function recordChange(fn) { const before = numSnapshot(); fn(); return snapshotDiff(before, numSnapshot()); }
  function giveItem(id) {
    markSeen('relics', id);
    if (P.items.includes(id)) return;
    P.items.push(id);
    P.itemDeltas.push(recordChange(() => ITEMS[id].apply(P)));
    refreshMaxHp();
  }
  function applySkill(s) {
    if (P.skillDelta) {
      for (const [grp, k, kind, v] of P.skillDelta) {
        const obj = grp === 'root' ? P : P[grp];
        if (kind === 'num') obj[k] -= v; else obj[k] = v;
      }
    }
    P.skill = s; P.skillDelta = null; P.skillLevel = 1;
    markSeen('skills', s.id);
    if (s.type === 'passive' && s.apply) P.skillDelta = recordChange(() => s.apply(P));
    refreshMaxHp();
  }
  function upgradeSkill() {
    P.skillLevel++;
    if (P.skill.upgrade) P.skillDelta = (P.skillDelta || []).concat(recordChange(() => P.skill.upgrade(P)));
    refreshMaxHp();
  }
  function naturalStats() {
    const stats = { ...P.stats };
    let bonusHp = P.bonusHp;
    for (const d of [P.skillDelta || [], ...P.itemDeltas]) {
      for (const [grp, k, kind, v] of d) {
        if (kind !== 'num') continue;
        if (grp === 'stats') stats[k] -= v;
        if (grp === 'root' && k === 'bonusHp') bonusHp -= v;
      }
    }
    for (const k of STAT_KEYS) stats[k] = clamp(stats[k], 3, 30);
    return { stats, bonusHp: Math.max(0, bonusHp) };
  }
  function learnTech(id, level = 1) {
    markSeen('techniques', id);
    if (P.techniques.includes(id)) {
      if (techLevel(id) >= MAX_TECH_LEVEL) return false;
      P.techLevels[id] = techLevel(id) + 1;
      return true;
    }
    if (P.techniques.length >= MAX_TECHNIQUES) return false;
    P.techniques.push(id);
    P.techLevels[id] = level;
    return true;
  }

  /* ----------------------------- Soul memory ------------------------------- */
  const soulKey = () => (MODE === 'normal' ? SAVE_KEY : `${SAVE_KEY}.${MODE}`);
  function loadSoul() { try { return JSON.parse(localStorage.getItem(soulKey()) || 'null'); } catch (e) { return null; } }
  function clearSoul() { try { localStorage.removeItem(soulKey()); } catch (e) { /* ignore */ } }

  /* ------------------------------- Autosave -------------------------------- */
  function loadRun() { try { return JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch (e) { return null; } }
  function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } }
  function saveRun() {
    if (!P || !run || !P.weapon || !P.skill) return;
    const { ch } = chapterBounds(run.step);
    const data = { v: 1, mode: run.mode, name: P.name, level: P.level, chapter: ch.n, chTitle: ch.title, step: run.step, savedAt: Date.now(), state: serialize() };
    try { localStorage.setItem(RUN_KEY, JSON.stringify(data)); } catch (e) {
      // Probably a huge uploaded avatar: save without it rather than not at all.
      try { const o = JSON.parse(data.state); o.P.avatar = { kind: 'emoji', value: '🧑' }; data.state = JSON.stringify(o); localStorage.setItem(RUN_KEY, JSON.stringify(data)); } catch (e2) { /* give up quietly */ }
    }
  }
  function saveSoul(killer, keep = {}) {
    const nat = naturalStats();
    const avatar = P.avatar && P.avatar.kind === 'img' && P.avatar.value.length > 1500000 ? { kind: 'emoji', value: '🧑' } : P.avatar;
    const prev = loadSoul();
    const soul = {
      name: P.name, avatar, stats: nat.stats, bonusHp: nat.bonusHp, level: P.level, xp: P.xp, gold: P.gold,
      deaths: P.deaths + 1, lastKiller: killer, lastChapter: chapterNow(), bestChapter: Math.max(chapterNow(), (prev && prev.bestChapter) || 0),
      skill: P.skill.id, skillLevel: P.skillLevel,
      keepRelics: keep.relics || [], keepTech: keep.tech || null, keepTechLevel: keep.tech ? techLevel(keep.tech) : 1,
    };
    try { localStorage.setItem(soulKey(), JSON.stringify(soul)); } catch (e) { /* storage full: memory is best-effort */ }
    return soul;
  }

  // Boss-form checkpoints: a JSON copy of player + run.
  function serialize() {
    return JSON.stringify({
      P: { ...P, weapon: P.weapon.id, skill: P.skill.id },
      run: { ...run, seenSkills: [...run.seenSkills], checkpoint: null },
    });
  }
  function restore(json) {
    const o = JSON.parse(json);
    P = o.P; P.weapon = WEAPONS[o.P.weapon]; P.skill = SKILLS.find((s) => s.id === o.P.skill);
    run = o.run; run.seenSkills = new Set(o.run.seenSkills); run.checkpoint = json;
  }

  function d20(adv = false) {
    const a = rand(20);
    if (!adv) return { value: a, text: dieTag(a) };
    const b = rand(20);
    const v = Math.max(a, b);
    return { value: v, text: `${dieTag(v)}<span class="dim">(adv ${a}/${b})</span>` };
  }
  function dieTag(v) {
    const cls = v === 20 ? 'nat20' : v === 1 ? 'nat1' : '';
    return `<span class="die ${cls}">🎲${v}</span>`;
  }

  /* ---------------------------------- HUD ---------------------------------- */
  let hudCollapsed = (() => { try { const v = localStorage.getItem('isekai-dnd.hudCollapsed'); return v === null ? window.innerWidth < 760 : v === '1'; } catch (e) { return false; } })();
  function toggleHud() {
    hudCollapsed = !hudCollapsed;
    try { localStorage.setItem('isekai-dnd.hudCollapsed', hudCollapsed ? '1' : '0'); } catch (e) { /* ignore */ }
    renderHud();
  }
  function hudButtons() {
    return `
        <button class="btn small hud-inv" id="hudInv" title="Inventory (I)">🎒${hudCollapsed ? '' : ' Inventory'}</button>
        <button class="btn small hud-inv" id="hudMenu" title="Back to main menu" ${battle && battle.busy ? 'disabled' : ''}>🏠${hudCollapsed ? '' : ' Menu'}</button>
        <button class="btn small hud-inv hud-toggle" id="hudToggle" title="${hudCollapsed ? 'Expand' : 'Collapse'} the header">${hudCollapsed ? '▼' : '▲'}</button>`;
  }
  function bindHudButtons() {
    on('hudInv', openInventory);
    on('hudToggle', toggleHud);
    on('hudMenu', () => {
      if (battle && battle.busy) return;
      const where = battle ? 'This battle will restart from the beginning when you continue.' : 'Anything you did on this screen will be undone, and you\'ll resume at the start of this step.';
      confirmBox(`<b>Return to the main menu?</b><br><br>Your adventure is autosaved at the start of every step, so you can pick it up again with <b>▶ Continue</b>. ${where}`, '🏠 Go to main menu', () => { battle = null; screenMenu(); });
    });
  }
  function renderHud() {
    if (!P || !P.weapon) { $hud.classList.add('hidden'); return; }
    $hud.classList.remove('hidden');
    $hud.classList.toggle('collapsed', hudCollapsed);
    if (hudCollapsed) {
      const pct = Math.max(0, (P.hp / P.maxHp) * 100);
      $hud.innerHTML = `
        <div class="hud-mini-av">${avatarHtml(P.avatar)}</div>
        <div class="hud-mini-name">${esc(P.name)} <span class="lv">Lv ${P.level}</span>${isGod() ? ' <span class="god-badge">👑</span>' : ''}</div>
        <div class="bar hp hud-mini-bar"><div style="width:${pct}%"></div><span>HP ${P.hp}/${P.maxHp}</span></div>
        <div class="hud-mini-stats">🛡 ${playerAC()} · 🧪 ${isMythic() ? '∞' : P.potions} · 🪙 ${isMythic() ? '∞' : P.gold}${P.party.length ? ` · ${P.party.map((c) => `<span class="${c.hp <= 0 ? 'down' : ''}" title="${c.name} ${c.hp}/${c.maxHp}">${c.icon}</span>`).join('')}` : ''}</div>
        <div class="hud-btns row-btns">${hudButtons()}</div>`;
      bindHudButtons();
      return;
    }
    const hpPct = Math.max(0, (P.hp / P.maxHp) * 100);
    const xpPct = Math.min(100, (P.xp / xpToNext()) * 100);
    const sk = P.skill;
    $hud.innerHTML = `
      <div class="hud-av">${avatarHtml(P.avatar)}</div>
      <div class="hud-id">
        <div class="hud-name">${esc(P.name)} <span class="lv">Lv ${P.level}</span>${P.deaths ? ` <span class="dim" title="Lives lost">💀${P.deaths}</span>` : ''}</div>
        <div class="bar hp"><div style="width:${hpPct}%"></div><span>HP ${P.hp}/${P.maxHp}</span></div>
        <div class="bar xp"><div style="width:${xpPct}%"></div><span>XP ${P.xp}/${xpToNext()}</span></div>
      </div>
      <div class="hud-stats">
        ${STAT_KEYS.map((k) => `<div class="stat" title="${STAT_INFO[k].name}: ${STAT_INFO[k].desc}"><b>${k}</b>${P.stats[k]}<small>${fmt(mod(k))}</small></div>`).join('')}
        <div class="stat" title="Armor Class"><b>AC</b>${playerAC()}</div>
      </div>
      <div class="hud-party">
        ${P.party.map((c) => `<span class="mini ${c.hp <= 0 ? 'down' : ''}" title="${c.name} the ${c.title} — ${c.hp}/${c.maxHp} HP">${c.icon}<small>${c.hp}</small></span>`).join('') || '<span class="dim">No party</span>'}
      </div>
      <div class="hud-gear">
        <div title="${esc(P.weapon.blurb)}">${P.weapon.icon} ${P.weapon.name}</div>
        ${sk ? `<div title="${esc(stripTags(sk.desc))}">${sk.icon} ${sk.name} <span class="rank-mini">${sk.rank}${P.skillLevel > 1 ? ` ${stars(P.skillLevel)}` : ''}</span></div>` : ''}
        <div>🧪 ${isMythic() ? '∞' : P.potions} &nbsp; 🪙 ${isMythic() ? '∞' : P.gold} &nbsp; 📘 ${P.techniques.length}${isMythic() ? ' &nbsp; <span class="mythic-badge">🌌 MYTHIC</span>' : isGod() ? ' &nbsp; <span class="god-badge">👑 GOD</span>' : ''}</div>
      </div>
      <div class="hud-btns">${hudButtons()}</div>`;
    bindHudButtons();
  }

  function screen(html, cls = 'fade') {
    if (P && isMythic()) { P.gold = MYTHIC_GOLD; P.potions = Math.max(P.potions, 99); }
    $app.className = cls;
    $app.innerHTML = html;
    $app.scrollTop = 0;
    renderHud();
  }
  function on(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
  function continueTo(target, fn) {
    target.insertAdjacentHTML('beforeend', '<button id="cont" class="btn big">Continue →</button>');
    renderHud();
    on('cont', fn);
  }

  /* -------------------------------- Inventory ------------------------------- */
  function techLine(t) {
    return `<div class="inv-row"><span class="inv-ic">${t.icon}</span><div><b>${t.name}</b> <span class="tier tier-${t.tier}">${TECH_TIERS[t.tier].label}</span> <span class="stars">${stars(techLevel(t.id))}</span> <span class="fp-cost">⚡${techCost(t)}</span> <span class="dim">cd ${techCdOf(t)}</span><br><small>${t.desc}</small></div></div>`;
  }
  function openInventory() {
    if (!P || !P.weapon) return;
    const sk = P.skill;
    $modal.innerHTML = `
      <div class="modal-box">
        <button class="btn small modal-x" id="invClose">✕</button>
        <h2>🎒 Inventory</h2>
        <div class="inv-grid">
          <section>
            <h3>🧍 ${esc(P.name)} · Lv ${P.level}</h3>
            <p class="dim">HP ${P.hp}/${P.maxHp} · AC ${playerAC()} · 🧪 ${P.potions} potions · 🪙 ${P.gold} gold${P.deaths ? ` · 💀 ${P.deaths} lives lost` : ''}</p>
            <div class="inv-stats">${STAT_KEYS.map((k) => `<span><b>${k}</b> ${P.stats[k]} <small>${fmt(mod(k))}</small></span>`).join('')}</div>
            <h3>${P.weapon.icon} ${P.weapon.name}</h3>
            <p><small>${P.weapon.blurb}</small></p>
            ${P.weapon.arts.map((a) => `<div class="inv-row"><span class="inv-ic">✨</span><div><b>${a.name}</b> <span class="fp-cost">⚡${artCost(a)}</span><br><small>${a.desc}</small></div></div>`).join('')}
          </section>
          <section>
            <h3>🌟 OP Skill</h3>
            ${sk ? `<div class="inv-row"><span class="inv-ic">${sk.icon}</span><div><b>${sk.name}</b> <span class="rank-mini">${sk.rank}</span> ${sk.rank === 'EX' ? `<span class="stars">${stars(P.skillLevel)}</span>` : ''}<br><small>${sk.desc}</small><br><span class="dim">${sk.type === 'active' ? `Active · cooldown ${skillCd()}${P.skillLevel > 1 ? ` · power ×${skillPower().toFixed(1)}` : ''}` : 'Passive'}</span></div></div>` : ''}
            <h3>📘 Techniques <span class="dim">(${P.techniques.length}/${MAX_TECHNIQUES})</span></h3>
            ${P.techniques.map((id) => techLine(TECH[id])).join('') || '<p class="dim">None yet. Visit a Skill Encounter (🥋) to learn some.</p>'}
          </section>
          <section>
            <h3>🤝 Companions <span class="dim">(${P.party.length}/${MAX_PARTY})</span></h3>
            ${P.party.map((c) => `<div class="inv-row"><span class="inv-ic">${c.icon}</span><div><b>${c.name}</b> <span class="dim">${c.title}</span><br><small>❤️ ${c.hp}/${c.maxHp} · 🛡 ${allyAC(c)} · ⚔️ ${diceStr(c.dmg)}${c.attacks > 1 ? ` ×${c.attacks}` : ''}${c.ranged ? ' · ranged' : ''}</small><br><small>${c.desc}</small></div></div>`).join('') || '<p class="dim">Travelling alone.</p>'}
          </section>
          <section>
            <h3>💎 Relics <span class="dim">(${P.items.length})</span></h3>
            ${P.items.map((id) => `<div class="inv-row"><span class="inv-ic">${ITEMS[id].icon}</span><div><b>${ITEMS[id].name}</b><br><small>${ITEMS[id].desc}</small></div></div>`).join('') || '<p class="dim">No relics yet.</p>'}
          </section>
        </div>
      </div>`;
    $modal.classList.remove('hidden');
    on('invClose', closeInventory);
  }
  function closeInventory() { $modal.classList.add('hidden'); $modal.innerHTML = ''; }
  $modal.addEventListener('click', (e) => { if (e.target === $modal) closeInventory(); });
  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape') closeInventory();
    if (e.key === 'i' || e.key === 'I') { if ($modal.classList.contains('hidden')) openInventory(); else closeInventory(); }
  });

  /* ---------------------------- Title & creation --------------------------- */
  function screenNewGame(mode = 'normal') {
    P = null; battle = null; run = null;
    MODE = mode;
    closeInventory();
    const soul = loadSoul();
    let avatar = { kind: 'emoji', value: AVATARS[0] };
    screen(`
      <div class="panel center title-screen">
        <div class="row left"><button class="btn small" id="backMenu">← Main menu</button></div>
        ${mode === 'god' ? '<div class="god-banner">👑 GOD MODE · unlimited rerolls · legendary weapons · enemies hit 2× harder</div>' : ''}
        ${mode === 'mythic' ? '<div class="mythic-banner">🌌 MYTHICAL MODE · all stats 99 · every relic · infinite gold & potions · EX weapons · enemies hit 3× harder</div>' : ''}
        <div class="logo">🚚💥✨</div>
        <h1>Isekai DnD</h1>
        <p class="sub">An ordinary person. Another world. One completely broken skill.</p>
        ${soul ? `
        <div class="soul-box">
          <div class="soul-av">${avatarHtml(soul.avatar)}</div>
          <div>
            <b>The Goddess remembers you.</b><br>
            ${esc(soul.name)} · Lv ${soul.level} · 🪙 ${soul.gold} · 💀 ${soul.deaths} ${soul.deaths === 1 ? 'life' : 'lives'} lost · furthest: Chapter ${soul.bestChapter}
          </div>
          <button id="continueSoul" class="btn big">✨ Reincarnate with memories</button>
        </div>
        <p class="dim">…or forget everything and start a brand new soul:</p>` : ''}
        <label class="field">
          <span>What is your name, traveler?</span>
          <input id="name" maxlength="20" placeholder="e.g. Tanaka Hiroshi" />
        </label>
        <div class="field">
          <span>Choose your icon</span>
          <div class="avatar-row">
            <div class="avatar-preview" id="avPreview"></div>
            <div class="avatar-grid">
              ${AVATARS.map((a, i) => `<button class="av-opt ${i === 0 ? 'sel' : ''}" data-av="${a}">${a}</button>`).join('')}
            </div>
          </div>
          <div class="avatar-custom">
            <input id="avEmoji" maxlength="12" placeholder="…or type any emoji" />
            <label class="btn small" for="avFile">📁 Upload image</label>
            <input id="avFile" type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" />
          </div>
          <div id="avErr" class="bad small"></div>
        </div>
        <button id="start" class="btn ${soul ? '' : 'big'}">${soul ? '🌱 Start a new soul (forget the old one)' : 'Begin your new life'}</button>
        <p class="creator">Created by <b>Andrawan</b> a.k.a <b>PapaBear</b> 🐻</p>
        <p class="hint">15 chapters · 15 weapons · 60 OP skills · 56 techniques · 35 companions · 63 relics · a 3-form final boss · 4 endings</p>
      </div>`);
    const $prev = document.getElementById('avPreview');
    const setAv = (av) => { avatar = av; $prev.innerHTML = avatarHtml(av); };
    setAv(avatar);
    const clearSel = () => $app.querySelectorAll('.av-opt').forEach((b) => b.classList.remove('sel'));
    $app.querySelectorAll('.av-opt').forEach((b) => b.addEventListener('click', () => {
      clearSel(); b.classList.add('sel'); setAv({ kind: 'emoji', value: b.dataset.av });
    }));
    document.getElementById('avEmoji').addEventListener('input', (e) => {
      const v = e.target.value.trim();
      if (v) { clearSel(); setAv({ kind: 'emoji', value: v }); }
    });
    document.getElementById('avFile').addEventListener('change', (e) => {
      const f = e.target.files[0];
      const err = document.getElementById('avErr');
      err.textContent = '';
      if (!f) return;
      if (!/^image\/(png|jpeg|gif|webp)$/.test(f.type)) { err.textContent = 'Please choose a PNG, JPG, GIF or WEBP image.'; return; }
      if (f.size > 3 * 1024 * 1024) { err.textContent = 'Image is too large (max 3 MB).'; return; }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) { clearSel(); setAv({ kind: 'img', value: reader.result }); }
      };
      reader.readAsDataURL(f);
    });
    const input = document.getElementById('name');
    on('backMenu', screenMenu);
    const go = () => {
      clearSoul();
      clearRun();
      const name = input.value.trim() || 'Nameless Salaryman';
      P = newPlayer(name, avatar);
      run = newRun();
      screenIntro();
    };
    on('start', go);
    on('continueSoul', () => reincarnate(soul));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    if (!soul) input.focus();
  }

  /* ------------------------------- Codex ----------------------------------- */
  // Everything the player has ever been shown (offers, rewards, rerolls), across all runs.
  let codexCache = null;
  function loadCodex() {
    if (codexCache) return codexCache;
    try { codexCache = JSON.parse(localStorage.getItem(CODEX_KEY) || 'null'); } catch (e) { codexCache = null; }
    codexCache = codexCache || {};
    for (const k of ['skills', 'companions', 'relics', 'techniques', 'weapons']) codexCache[k] = codexCache[k] || [];
    return codexCache;
  }
  let codexDirty = false;
  function markSeen(kind, id) {
    const c = loadCodex();
    if (!id || c[kind].includes(id)) return;
    c[kind].push(id);
    if (!codexDirty) { codexDirty = true; setTimeout(() => { codexDirty = false; try { localStorage.setItem(CODEX_KEY, JSON.stringify(codexCache)); } catch (e) { /* ignore */ } }, 0); }
  }

  function screenCodex(tab = 'skills') {
    const c = loadCodex();
    const tabs = {
      skills: { label: '🌟 OP Skills', list: SKILLS.map((x) => ({ r: { EX: 0, SSS: 1, SS: 2 }[x.rank] ?? 3, id: x.id, icon: x.icon, name: x.name, tag: `${x.rank} · ${x.type === 'active' ? `Active · cd ${x.cd}` : 'Passive'}`, desc: x.desc, cls: `rank-${x.rank.replace(/\W/g, '')}` })) },
      companions: { label: '🤝 Companions', list: Object.entries(COMPANIONS).map(([id, x]) => ({ r: x.ex ? -1 : x.legendary ? 0 : x.unique ? 1 : 2, id, icon: x.icon, name: x.name, tag: `${x.title}${x.ex ? ' · 🔥 EX' : ''}${x.legendary ? ' · ⭐ Legendary' : ''}${x.unique ? ' · Story' : ''}`, desc: x.desc, cls: x.ex ? 'ex-tier' : x.legendary ? 'legendary' : '' })) },
      relics: { label: '💎 Relics', list: Object.entries(ITEMS).map(([id, x]) => ({ r: x.ex ? -1 : x.legendary ? 0 : x.unique ? 1 : 2, id, icon: x.icon, name: x.name, tag: x.ex ? '🔥 EX relic' : x.legendary ? '⭐ Legendary relic' : x.unique ? 'Story relic' : 'Relic', desc: x.desc, cls: x.ex ? 'ex-tier' : x.legendary ? 'legendary' : '' })) },
      techniques: { label: '📘 Techniques', list: TECHNIQUES.map((x) => ({ r: { ex: -1, legendary: 0, epic: 1, rare: 2 }[x.tier] ?? 3, id: x.id, icon: x.icon, name: x.name, tag: `${TECH_TIERS[x.tier].label} · ⚡${x.fp} · cd ${x.cd}`, desc: x.desc, cls: `tier-c-${x.tier}` })) },
    };
    // Rarest first; Array.prototype.sort is stable, so ties keep their data order.
    Object.values(tabs).forEach((v) => v.list.sort((a, b) => a.r - b.r));
    const t = tabs[tab];
    const seen = c[tab];
    const found = t.list.filter((x) => seen.includes(x.id)).length;
    const total = Object.keys(tabs).reduce((n, k) => n + tabs[k].list.length, 0);
    const totalFound = Object.keys(tabs).reduce((n, k) => n + tabs[k].list.filter((x) => c[k].includes(x.id)).length, 0);
    screen(`
      <div class="panel codex">
        <div class="row left"><button class="btn small" id="backMenu">← Main menu</button></div>
        <h2>📚 Codex</h2>
        <p class="dim-p">Everything you have <b>seen</b> on your journeys: offered, rerolled or obtained. Undiscovered entries stay dark. Total discovered: <b>${totalFound}/${total}</b></p>
        <div class="codex-tabs">
          ${Object.entries(tabs).map(([k, v]) => `<button class="btn small codex-tab ${k === tab ? 'sel' : ''}" data-tab="${k}">${v.label} <span class="dim">${v.list.filter((x) => c[k].includes(x.id)).length}/${v.list.length}</span></button>`).join('')}
        </div>
        <div class="codex-progress"><div style="width:${(found / t.list.length) * 100}%"></div><span>${found} / ${t.list.length} discovered</span></div>
        <div class="codex-grid">
          ${t.list.map((x) => (seen.includes(x.id)
            ? `<div class="codex-card ${x.cls}"><div class="codex-icon">${x.icon}</div><div><b>${x.name}</b><div class="tag">${x.tag}</div><p>${x.desc}</p></div></div>`
            : `<div class="codex-card unknown"><div class="codex-icon">❔</div><div><b>${x.name}</b><div class="tag">Not yet discovered</div><p>Keep playing. It might show up in an offer, a reroll or a reward.</p></div></div>`)).join('')}
        </div>
      </div>`, 'fade');
    on('backMenu', screenMenu);
    $app.querySelectorAll('.codex-tab').forEach((b) => b.addEventListener('click', () => screenCodex(b.dataset.tab)));
  }

  /* ------------------------------ Main menu -------------------------------- */
  function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY) || 'null') || { clears: 0, godClears: 0, godUnlocked: false }; } catch (e) { return { clears: 0, godClears: 0, godUnlocked: false }; } }
  function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* ignore */ } }
  function loadSoulFor(mode) { try { return JSON.parse(localStorage.getItem(mode === 'normal' ? SAVE_KEY : `${SAVE_KEY}.${mode}`) || 'null'); } catch (e) { return null; } }

  function showModal(html, onReady) {
    $modal.innerHTML = `<div class="modal-box small-box"><button class="btn small modal-x" id="mClose">✕</button>${html}</div>`;
    $modal.classList.remove('hidden');
    on('mClose', closeInventory);
    if (onReady) onReady();
  }
  function confirmBox(text, yesLabel, onYes) {
    showModal(`<p>${text}</p><div class="row"><button class="btn big" id="cYes">${yesLabel}</button><button class="btn" id="cNo">Cancel</button></div>`, () => {
      on('cYes', () => { closeInventory(); onYes(); });
      on('cNo', closeInventory);
    });
  }
  function legendaryWeaponPreview() {
    return `<div class="cards three">${Object.values(WEAPONS).filter((w) => w.legendary).map((w) => `
      <div class="card weapon legendary-weapon preview">
        <div class="card-icon">${w.icon}</div><h3>${w.name}</h3><p>${w.blurb}</p>
        ${w.arts.map((a) => `<div class="art"><b>${a.name}</b> <span class="fp-cost">⚡${a.cost}</span><br/>${a.desc}</div>`).join('')}
      </div>`).join('')}</div>`;
  }

  function mythicWeaponPreview() {
    return `<div class="cards three">${Object.values(WEAPONS).filter((w) => w.mythic).map((w) => `
      <div class="card weapon mythic-weapon preview">
        <div class="card-icon">${w.icon}</div><h3>${w.name}</h3><p>${w.blurb}</p>
        ${w.arts.map((a) => `<div class="art"><b>${a.name}</b> <span class="fp-cost">⚡${a.cost}</span><br/>${a.desc}</div>`).join('')}
      </div>`).join('')}</div>`;
  }
  const MYTHIC_PERKS = '<ul><li>💯 <b>Every stat starts at 99</b></li><li>💎 You start with <b>every relic in the game</b></li><li>💰 <b>Infinite gold</b> and 🧪 <b>infinite potions</b></li><li>🎲 Unlimited rerolls, legendary weapons, and three <b>EX weapons</b>:</li></ul>';

  function screenMenu() {
    P = null; battle = null; run = null;
    closeInventory();
    const save = loadRun();
    const soul = loadSoulFor('normal');
    const godSoul = loadSoulFor('god');
    const mythicSoul = loadSoulFor('mythic');
    const meta = loadMeta();
    const completed = (meta.mythicClears || 0) > 0;
    screen(`
      <div class="menu ${completed ? 'menu-completed' : ''}">
        ${completed ? '<div class="menu-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div>' : ''}
        <div class="menu-logo">${completed ? '👑🚚✨' : '🚚💥✨'}</div>
        <h1 class="menu-title ${completed ? 'menu-title-mythic' : ''}">ISEKAI DnD</h1>
        <p class="menu-sub">${completed ? '✦ Legend of All Worlds ✦' : 'An ordinary person. Another world. One completely broken skill.'}</p>
        ${completed ? `
        <div class="thanks-card">
          <div class="thanks-title">🏆 You have completed Isekai DnD</div>
          <p>Normal. God Mode. Mythical Mode. You walked every road, beat every version of Anderlan, and saved Aerthal in every way it can be saved.</p>
          <p class="thanks-note">From the bottom of my heart: <b>thank you for playing</b>. Every melon bun, every reroll, every time you got back up after falling… that was the whole point. I'm so grateful you stayed until the very end.</p>
          <p class="thanks-sign">— Andrawan EP, a.k.a PapaBear 🐻</p>
          <div class="thanks-stats">🏆 ${meta.clears} clear${meta.clears > 1 ? 's' : ''} · 👑 ${meta.godClears || 0} in God Mode · 🌌 ${meta.mythicClears} in Mythical Mode</div>
        </div>` : ''}
        <div class="menu-buttons">
          ${save ? `<button class="menu-btn primary" id="mContinue">▶ Continue<small>${esc(save.name)} · Lv ${save.level} · Chapter ${save.chapter}: ${esc(save.chTitle || '')}${save.mode === 'god' ? ' · 👑 God Mode' : ''}</small></button>` : ''}
          <button class="menu-btn ${save ? '' : 'primary'}" id="mNew">🆕 New Game<small>Start a new life in Aerthal</small></button>
          ${soul ? `<button class="menu-btn" id="mSoul">✨ Reincarnate<small>The Goddess remembers ${esc(soul.name)} · Lv ${soul.level} · 💀 ${soul.deaths}</small></button>` : ''}
          <button class="menu-btn god ${meta.godUnlocked ? '' : 'locked'}" id="mGod">👑 God Mode<small>${meta.godUnlocked ? 'Unlimited rerolls · 3 legendary weapons · enemies hit 2× harder' : '🔒 Finish the game once to unlock'}</small></button>
          <button class="menu-btn mythic ${meta.mythicUnlocked ? '' : 'locked'}" id="mMythic">🌌 Mythical Mode<small>${meta.mythicUnlocked ? 'All stats 99 · every relic · EX weapons · enemies hit 3× harder' : '🔒 Clear God Mode once to unlock'}</small></button>
          <button class="menu-btn" id="mCodex">📚 Codex<small>Every skill, companion, relic and technique you have discovered</small></button>
          <button class="menu-btn" id="mHow">📖 How to Play</button>
          <button class="menu-btn" id="mCredits">✦ Credits</button>
          ${IS_NATIVE ? '' : '<button class="menu-btn" id="mQuit">🚪 Quit</button>'}
        </div>
        ${meta.clears ? `<p class="menu-record">🏆 Aerthal saved ${meta.clears} time${meta.clears > 1 ? 's' : ''}${meta.godClears ? ` · 👑 ${meta.godClears} in God Mode` : ''}${meta.mythicClears ? ` · 🌌 ${meta.mythicClears} in Mythical Mode` : ''}</p>` : ''}
        <p class="creator">Created by <b>Andrawan</b> a.k.a <b>PapaBear</b> 🐻</p>
      </div>`, 'fade menu-screen');
    const overwrite = (fn) => (save ? confirmBox('You have an autosaved adventure in progress. Starting a new one will <b>overwrite</b> it. Continue?', 'Start anyway', fn) : fn());
    on('mContinue', continueRun);
    on('mNew', () => overwrite(() => screenNewGame('normal')));
    on('mSoul', () => overwrite(() => { MODE = 'normal'; reincarnate(soul); }));
    on('mGod', () => {
      if (!meta.godUnlocked) {
        showModal(`<h2>🔒 God Mode</h2><p>Finish the game once (any ending) to unlock <b>God Mode</b>:</p>
          <ul><li>🎲 Unlimited rerolls: stats, skills, offers and the Wheel of Fate</li><li>😈 Enemies hit <b>twice as hard</b></li><li>📜 Extra story moments: the world reacts to your power</li><li>⭐ Three <b>legendary starting weapons</b>:</li></ul>${legendaryWeaponPreview()}`);
        return;
      }
      showModal(`<h2>👑 God Mode</h2><p>Unlimited rerolls and the legendary weapons are yours, but enemies hit <b>twice as hard</b>. Your God Mode soul is kept separately from your normal one.</p>
        <div class="menu-buttons">
          <button class="menu-btn primary" id="gNew">🆕 New God Mode game</button>
          ${godSoul ? `<button class="menu-btn" id="gSoul">✨ Reincarnate (God Mode)<small>${esc(godSoul.name)} · Lv ${godSoul.level}</small></button>` : ''}
        </div>`, () => {
        on('gNew', () => { closeInventory(); overwrite(() => screenNewGame('god')); });
        on('gSoul', () => { closeInventory(); overwrite(() => { MODE = 'god'; reincarnate(godSoul); }); });
      });
    });
    on('mMythic', () => {
      if (!meta.mythicUnlocked) {
        showModal(`<h2>🔒 Mythical Mode</h2><p>Clear <b>God Mode</b> once to unlock <b>Mythical Mode</b>: the same rules as God Mode, but enemies hit <b>three times as hard</b>, and in exchange:</p>${MYTHIC_PERKS}${mythicWeaponPreview()}`);
        return;
      }
      showModal(`<h2>🌌 Mythical Mode</h2><p>Same rules as God Mode, but enemies hit <b>three times as hard</b>. In exchange:</p>${MYTHIC_PERKS}<p class="dim">Your Mythic soul is kept separately from your other souls.</p>
        <div class="menu-buttons">
          <button class="menu-btn mythic primary" id="yNew">🆕 New Mythical game</button>
          ${mythicSoul ? `<button class="menu-btn" id="ySoul">✨ Reincarnate (Mythic)<small>${esc(mythicSoul.name)} · Lv ${mythicSoul.level}</small></button>` : ''}
        </div>`, () => {
        on('yNew', () => { closeInventory(); overwrite(() => screenNewGame('mythic')); });
        on('ySoul', () => { closeInventory(); overwrite(() => { MODE = 'mythic'; reincarnate(mythicSoul); }); });
      });
    });
    on('mHow', () => showModal(`<h2>📖 How to Play</h2>
      <ul class="howto">
        <li>🎲 <b>Create your hero:</b> roll your stats (10 tries), pick one of 12 weapons and one OP cheat skill.</li>
        <li>⚔️ <b>Battles:</b> enemies show their <b>next move</b> on their card. Click an enemy to target it. <b>Attack</b> builds ⚡ Focus, and <b>weapon arts</b> and <b>techniques</b> spend it. Your <b>OP skill</b> has a cooldown.</li>
        <li>🛡 <b>Defend</b> when a big hit is coming. Use weaknesses (⚔️ physical / ✨ magic), and watch out for resistances.</li>
        <li>🔀 <b>Crossroads:</b> take 1 companion and 1 relic (3 rerolls). 🥋 <b>Skill Encounters:</b> spend gold on a technique or a relic (3 rerolls). 🎡 <b>Wheel of Fate:</b> swap or empower your OP skill.</li>
        <li>🎒 Press <b>I</b> any time to open your inventory.</li>
        <li>💀 <b>Dying is part of the journey.</b> The Goddess remembers you: you keep your level, stats, gold and OP skill, one technique, and one relic per death so far.</li>
        <li>💾 The game <b>autosaves</b> at every step. Choose <b>Continue</b> on the main menu to pick up where you left off.</li>
      </ul>`));
    on('mCredits', () => showModal(`<div class="credits"><div class="credits-title">✦ Credits ✦</div><p>Created by</p><p class="credits-name">Andrawan EP</p><p>a.k.a <b>PapaBear</b> 🐻</p><p class="dim">Thank you for playing.</p></div>`));
    on('mQuit', () => window.close());
    on('mCodex', () => screenCodex());
    let logoTaps = 0; let logoTimer = null;
    const logo = $app.querySelector('.menu-logo');
    if (logo) logo.addEventListener('click', () => {
      logoTaps++;
      clearTimeout(logoTimer); logoTimer = setTimeout(() => { logoTaps = 0; }, 1500);
      if (logoTaps < 5) return;
      logoTaps = 0;
      showModal(`<h2>🔑 Secret Code</h2><p class="dim">You found the secret door. Type a code:</p>
        <input id="codeInput" class="code-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="……" />
        <div class="row"><button class="btn big" id="codeGo">Enter</button></div><p id="codeMsg" class="dim"></p>`, () => {
        const inp = document.getElementById('codeInput');
        const go = () => {
          const code = (inp.value || '').trim().toLowerCase().replace(/\s+/g, '');
          if (CHEATS[code]) { closeInventory(); CHEATS[code](); } else document.getElementById('codeMsg').textContent = 'Nothing happens. The Goddess pretends she didn\'t see that.';
        };
        on('codeGo', go);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        inp.focus();
      });
    });
  }
  const screenTitle = () => screenMenu();

  // Secrets typed on the main menu: "unlockgodmode" unlocks God Mode, "unlockcodex" reveals the whole Codex.
  const CHEATS = {
    unlockgodmode() {
      const meta = loadMeta();
      const already = meta.godUnlocked;
      meta.godUnlocked = true;
      saveMeta(meta);
      screenMenu();
      showModal(already
        ? '<h2>👑 God Mode</h2><p>The Goddess squints at you. "It\'s… already unlocked, sweetie. You don\'t have to shout."</p>'
        : `<h2>👑 GOD MODE UNLOCKED</h2><p class="goddess">"Hey! Who taught you that?! …Fine. FINE. Take it. Don\'t tell the other heroes."</p><p>Unlimited rerolls and the three legendary weapons are now available from <b>👑 God Mode</b> on the main menu. Careful: enemies there hit twice as hard.</p>${legendaryWeaponPreview()}`);
    },
    unlockmythicalmode() {
      const meta = loadMeta();
      const already = meta.mythicUnlocked;
      meta.mythicUnlocked = true;
      meta.godUnlocked = true;
      saveMeta(meta);
      screenMenu();
      showModal(already
        ? '<h2>🌌 Mythical Mode</h2><p>The Goddess stares at you. "It\'s ALREADY unlocked. How much more mythic do you want to be?!"</p>'
        : `<h2>🌌 MYTHICAL MODE UNLOCKED</h2><p class="goddess">"NO. No no no. That code is for DEVELOPERS. Who told you?! Was it the keyboard? It was the keyboard, wasn\'t it." *sigh* "…Fine. Have fun. Try not to delete my world."</p>${MYTHIC_PERKS}${mythicWeaponPreview()}`);
    },
    unlocktrueend() {
      const meta = loadMeta();
      const already = (meta.mythicClears || 0) > 0;
      meta.godUnlocked = true;
      meta.mythicUnlocked = true;
      meta.clears = Math.max(meta.clears || 0, 1);
      meta.godClears = Math.max(meta.godClears || 0, 1);
      meta.mythicClears = Math.max(meta.mythicClears || 0, 1);
      saveMeta(meta);
      screenMenu();
      showModal(already
        ? '<h2>✦ The True End ✦</h2><p>The Goddess smiles. "You already reached the true end, sweetie. Some stories only end once."</p>'
        : `<div class="final-thanks"><h2>✦ THE TRUE END ✦</h2><p class="goddess">"…You skipped straight to the end? Of course you did." She sighs, then smiles anyway. "Fine. Every world, every mode. Consider them all saved."</p>
          <p>God Mode and Mythical Mode are unlocked, and the main menu now remembers you as a <b>Legend of All Worlds</b>.</p>
          <p class="thanks-sign">Thank you for playing.<br><b>Andrawan EP</b>, a.k.a <b>PapaBear</b> 🐻</p></div>`);
    },
    unlockcodex() {
      const c = loadCodex();
      const before = c.skills.length + c.companions.length + c.relics.length + c.techniques.length;
      c.skills = SKILLS.map((x) => x.id);
      c.companions = Object.keys(COMPANIONS);
      c.relics = Object.keys(ITEMS);
      c.techniques = TECHNIQUES.map((x) => x.id);
      try { localStorage.setItem(CODEX_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ }
      const total = c.skills.length + c.companions.length + c.relics.length + c.techniques.length;
      screenMenu();
      showModal(before >= total
        ? '<h2>📚 Codex</h2><p>The Goddess sighs. "You already know everything. Even the embarrassing ones."</p>'
        : `<h2>📚 CODEX UNLOCKED</h2><p class="goddess">"Did you just… read my diary?! Ugh. FINE. Look at everything, then."</p><p>All <b>${total}</b> entries are now revealed: ${c.skills.length} OP skills, ${c.companions.length} companions, ${c.relics.length} relics and ${c.techniques.length} techniques.</p><div class="row"><button class="btn big" id="openCodex">📚 Open the Codex</button></div>`,
      () => on('openCodex', () => { closeInventory(); screenCodex(); }));
    },
  };
  const CHEAT_MAX = Math.max(...Object.keys(CHEATS).map((k) => k.length));
  let cheatBuf = '';
  document.addEventListener('keydown', (e) => {
    if (!$app.classList.contains('menu-screen') || (e.target && e.target.tagName === 'INPUT')) { cheatBuf = ''; return; }
    if (e.key.length !== 1) return;
    cheatBuf = (cheatBuf + e.key.toLowerCase()).slice(-CHEAT_MAX);
    const code = Object.keys(CHEATS).find((k) => cheatBuf.endsWith(k));
    if (!code) return;
    cheatBuf = '';
    CHEATS[code]();
  });

  function continueRun() {
    const data = loadRun();
    if (!data) return screenMenu();
    MODE = data.mode || 'normal';
    try { restore(data.state); } catch (e) { clearRun(); return screenMenu(); }
    run.checkpoint = null;
    nextStep();
  }

  function reincarnate(soul) {
    P = newPlayer(soul.name, soul.avatar);
    P.stats = { ...soul.stats };
    P.bonusHp = soul.bonusHp || 0;
    P.level = soul.level; P.xp = soul.xp; P.gold = soul.gold; P.deaths = soul.deaths;
    run = newRun();
    clearRun();
    const relics = (soul.keepRelics || (soul.keepRelic ? [soul.keepRelic] : [])).filter((k) => ITEMS[k]);
    run.carry = { skill: soul.skill, skillLevel: soul.skillLevel || 1, relics, tech: soul.keepTech, techLevel: soul.keepTechLevel || 1 };
    const n = esc(P.name);
    const lines = soul.deaths >= 5
      ? `"${n}. Again. At this point we should get matching mugs. Yes, yes, I kept everything: your level, your body, your wallet, your little treasures. Go."`
      : soul.deaths >= 2
        ? `"Back AGAIN? You know I'm not supposed to do this. I kept your level, your stats, your money and your cheat skill. Don't make it weird. And please, avoid ${esc(soul.lastKiller || 'whatever that was')} this time."`
        : `"Oh! It's you. The one with the melon bun. I remember you. ${esc(soul.lastKiller || 'That')} got you in Chapter ${soul.lastChapter}, didn't it? Hm. I'll let you keep what you earned. Just this once."`;
    const kept = [];
    const sk = SKILLS.find((x) => x.id === soul.skill);
    if (sk) kept.push(`${sk.icon} ${sk.name}${(soul.skillLevel || 1) > 1 ? ` ${stars(soul.skillLevel)}` : ''}`);
    relics.forEach((k) => kept.push(`${ITEMS[k].icon} ${ITEMS[k].name}`));
    if (soul.keepTech && TECH[soul.keepTech]) kept.push(`${TECH[soul.keepTech].icon} ${TECH[soul.keepTech].name}`);
    screen(`
      <div class="panel story center">
        <div class="portrait">${avatarHtml(P.avatar, 'big')}</div>
        <p>White light. Silence. A familiar, slightly too cheerful voice.</p>
        <p class="goddess">${lines}</p>
        <p>You feel your old strength settle back into your bones. <b>Lv ${P.level}</b> · 🪙 ${P.gold} · ${STAT_KEYS.map((k) => `${k} ${P.stats[k]}`).join(' · ')}</p>
        ${kept.length ? `<p>Carried over from your last life: <b>${kept.join(' · ')}</b></p>` : ''}
        <p class="dim">Your party and other relics and techniques stay behind. The road starts again from Chapter 1, but you are not who you were.</p>
        <button id="next" class="btn big">"Let's try that again."</button>
      </div>`);
    on('next', screenRestructure);
  }

  // After death: re-roll how your stat points are spread out, keeping the same total.
  function restructureStats(total) {
    const cap = 24;
    const out = {}; STAT_KEYS.forEach((k) => { out[k] = 3; });
    let rem = Math.max(0, total - 3 * STAT_KEYS.length);
    const weights = STAT_KEYS.map(() => Math.random() ** 1.6 + 0.05);
    while (rem > 0) {
      const open = STAT_KEYS.map((k, i) => (out[k] < cap ? weights[i] : 0));
      const sum = open.reduce((a, b) => a + b, 0);
      if (!sum) break;
      let r = Math.random() * sum; let i = 0;
      for (; i < open.length; i++) { r -= open[i]; if (r <= 0) break; }
      out[STAT_KEYS[Math.min(i, STAT_KEYS.length - 1)]]++; rem--;
    }
    return out;
  }
  function screenRestructure() {
    if (isMythic()) { STAT_KEYS.forEach((k) => { P.stats[k] = MYTHIC_STAT; }); refreshMaxHp(); P.hp = P.maxHp; return screenWeapon(); }
    const total = STAT_KEYS.reduce((t, k) => t + P.stats[k], 0);
    const original = { ...P.stats };
    let left = isGod() ? 9999 : RESTRUCTURE_ROLLS;
    let current = { ...P.stats };
    const render = (note = '') => {
      screen(`
        <div class="panel">
          <h2>🔁 Restructure Your Soul</h2>
          <p class="goddess">"Before you go back… want me to reshape you a little? Your soul has grown to <b>${total}</b> stat points in total. I can't give you more than you've earned, but I <i>can</i> pour those same ${total} points into a different shape. Stronger arms, a quicker mind, more luck… it's your call."</p>
          <p class="note">📏 <b>How it works:</b> each re-roll redistributes your stats randomly, but the <b>total always stays ${total}</b>. You get <b>${RESTRUCTURE_ROLLS} re-rolls</b>. You can go back to your original build at any time, and you keep whichever shape is showing when you press "Keep". Higher stats give bigger bonuses: every 2 points above 10 adds +1.</p>
          ${note ? `<p class="dim">${note}</p>` : ''}
          <div class="stat-rolls">
            ${STAT_KEYS.map((k) => `
              <div class="stat-roll done ${current[k] > original[k] ? 'up' : current[k] < original[k] ? 'down' : ''}">
                <div class="sr-name">${k}<small>${STAT_INFO[k].name}</small></div>
                <div class="sr-total">${current[k]} <small>(${fmt(Math.floor((current[k] - 10) / 2))})</small></div>
                <div class="dim">${current[k] === original[k] ? 'same' : `${current[k] > original[k] ? '▲' : '▼'} ${Math.abs(current[k] - original[k])} (was ${original[k]})`}</div>
              </div>`).join('')}
          </div>
          <p class="center dim">Total: <b>${STAT_KEYS.reduce((t, k) => t + current[k], 0)}</b> / ${total}</p>
          <div class="row">
            <button id="rr" class="btn big" ${left <= 0 ? 'disabled' : ''}>🎲 Restructure (${leftLabel(left)} left)</button>
            <button id="orig" class="btn">↩️ Back to my original build</button>
            <button id="keep" class="btn big">Keep this shape →</button>
          </div>
        </div>`);
      on('rr', () => { if (left <= 0) return; left--; current = restructureStats(total); const c = statComment(current); render(c.join(' ')); });
      on('orig', () => { current = { ...original }; render('Back to how you were.'); });
      on('keep', () => { P.stats = { ...current }; refreshMaxHp(); P.hp = P.maxHp; screenWeapon(); });
    };
    render();
  }

  // Re-apply what the soul carried over (after the weapon is chosen).
  function applyCarry() {
    const c = run.carry;
    run.carry = null;
    const sk = SKILLS.find((x) => x.id === c.skill);
    if (sk) { applySkill(sk); for (let i = 1; i < c.skillLevel; i++) upgradeSkill(); }
    (c.relics || []).forEach((k) => { if (ITEMS[k] && !P.items.includes(k)) giveItem(k); });
    if (c.tech && TECH[c.tech]) learnTech(c.tech, c.techLevel);
    refreshMaxHp(); P.hp = P.maxHp;
    if (!sk) { run.skillChoices = drawSkills(3, { sss: false, ex: false }); return screenSkill(); }
    screenDeparture();
  }

  function screenIntro() {
    const n = esc(P.name);
    screen(`
      <div class="panel story">
        <div class="portrait">${avatarHtml(P.avatar, 'big')}</div>
        <p>Your name is <b>${n}</b>, and you are painfully, perfectly <i>normal</i>.</p>
        <p>You work at an ordinary event agency, where you make other people's big days happen: weddings, product launches, and a corporate gala every other weekend. Today's client changed the stage color three times, moved the venue twice, and then asked, "Can we make it pop more?"</p>
        <p>It's almost midnight when you finally clock out. You walk to the parking lot, keys in hand, and stop.</p>
        <p>Your motorcycle is gone. All that's left is a snapped chain lock and a dry patch of asphalt in the rain. Five years of payments, and you only just finished paying it off last month.</p>
        <p>You file the police report and the officer yawns. There's no last train and the ride-hailing app shows a 4× surge, so you walk. On the way you stop at a convenience store and buy a melon bun. You figure you've earned that much.</p>
        <p>You're halfway across an empty intersection, chewing and thinking about tomorrow's 7 AM load-in, when headlights flood the street.</p>
        <p class="shout">HOOOOOONK!</p>
        <p>White light. Silence. Then a soft voice, a little too cheerful for the occasion.</p>
        <p class="goddess">"Oh dear. Truck-kun again. ${n}, was it? Hi! I'm the Goddess of Aerthal, and I'm so sorry to tell you that you're… extremely dead. <br/>But! I can send you to my world. There's a Demon Lord causing a teensy bit of trouble. Interested?"</p>
        <p>You think about the stolen motorcycle, the client and the 7 AM load-in. Something about the way she says <i>teensy</i> bothers you. Then again, being dead doesn't leave you many options.</p>
        ${godLine('newGame')}
        <button id="next" class="btn big">"…Do I get a cheat skill?"</button>
      </div>`);
    on('next', screenStats);
  }

  /* --------------------------- Stat rolling (10×) --------------------------- */
  function rollStatSet() {
    const fate = weighted([{ t: 'normal', w: 66 }, { t: 'blessed', w: 13 }, { t: 'cursed', w: 13 }, { t: 'chaos', w: 8 }]).t;
    const set = {};
    for (const k of STAT_KEYS) {
      let v = roll(3, 6) + ISEKAI_BONUS;
      if (fate === 'blessed') v += rand(4);
      if (fate === 'cursed') v -= rand(4);
      if (fate === 'chaos') v += (Math.random() < 0.5 ? 1 : -1) * rand(6);
      if (Math.random() < 0.06) v += 4;
      if (Math.random() < 0.06) v -= 4;
      set[k] = clamp(v, 3, 20);
    }
    return set;
  }
  function statComment(set) {
    const sum = STAT_KEYS.reduce((s, k) => s + set[k], 0);
    const out = [pick(STAT_COMMENTS.total.find((t) => sum >= t.min).lines)];
    const hi = STAT_KEYS.filter((k) => set[k] >= 16).sort((a, b) => set[b] - set[a]);
    const lo = STAT_KEYS.filter((k) => set[k] <= 7).sort((a, b) => set[a] - set[b]);
    if (hi.length) out.push(STAT_COMMENTS.high[hi[0]]);
    if (lo.length) out.push(STAT_COMMENTS.low[lo[0]]);
    return out;
  }

  function screenStats() {
    if (isMythic()) { STAT_KEYS.forEach((k) => { P.stats[k] = MYTHIC_STAT; }); return screenWeapon(); }
    let left = isGod() ? 9999 : STAT_ROLLS;
    let current = null;
    screen(`
      <div class="panel">
        <p class="goddess">"Of course you do! But first, let me rebuild your body. I'll roll the dice for it. I'm feeling generous, so you get <b>${isGod() ? 'unlimited' : STAT_ROLLS} tries</b>. But once you stop, no take-backs! Fate can be kind… or very, very rude."</p>
        <div id="statRolls" class="stat-rolls">
          ${STAT_KEYS.map((k) => `
            <div class="stat-roll" id="sr-${k}">
              <div class="sr-name">${k}<small>${STAT_INFO[k].name}</small></div>
              <div class="sr-total">–</div>
            </div>`).join('')}
        </div>
        <div id="statComment"></div>
        <div class="row">
          <button id="roll" class="btn big">🎲 Roll (${leftLabel(left)} left)</button>
          <button id="keep" class="btn big" disabled>Keep these stats →</button>
        </div>
      </div>`);
    const $roll = document.getElementById('roll');
    const $keep = document.getElementById('keep');
    on('roll', async () => {
      if (left <= 0) return;
      left--;
      $roll.disabled = true; $keep.disabled = true;
      document.getElementById('statComment').innerHTML = '';
      current = rollStatSet();
      for (const k of STAT_KEYS) {
        const box = document.getElementById(`sr-${k}`);
        box.classList.remove('done', 'hi', 'lo');
        const tot = box.querySelector('.sr-total');
        for (let i = 0; i < 5; i++) { tot.textContent = rand(18); await sleep(35); }
        tot.innerHTML = `${current[k]} <small>(${fmt(Math.floor((current[k] - 10) / 2))})</small>`;
        box.classList.add('done');
        await sleep(60);
      }
      const sum = STAT_KEYS.reduce((s, k) => s + current[k], 0);
      document.getElementById('statComment').innerHTML = statComment(current).map((c) => `<p class="goddess">${c}</p>`).join('') + `<p class="dim center">Total: ${sum}</p>`;
      $roll.textContent = left > 0 ? `🎲 Roll again (${leftLabel(left)} left)` : '🎲 No rolls left';
      $roll.disabled = left <= 0;
      $keep.disabled = false;
      if (left <= 0) $keep.textContent = 'Accept fate →';
    });
    on('keep', () => {
      if (!current) return;
      P.stats = { ...current };
      screenWeapon();
    });
  }

  function screenWeapon() {
    const weaponCard = (w) => `
            <button class="card weapon ${w.mythic ? 'mythic-weapon' : w.legendary ? 'legendary-weapon' : ''}" data-id="${w.id}" ${(w.legendary && !isGod()) || (w.mythic && !isMythic()) ? 'disabled' : ''}>
              ${w.legendary ? `<div class="rank">${isGod() ? '⭐ LEGENDARY' : '🔒 GOD MODE'}</div>` : ''}
              ${w.mythic ? `<div class="rank">${isMythic() ? '🌌 EX · MYTHIC' : '🔒 MYTHICAL MODE'}</div>` : ''}
              <div class="card-icon">${w.icon}</div>
              <h3>${w.name}</h3>
              <div class="tag">uses ${w.stat === 'AC' ? 'your AC' : `${w.stat} (${P.stats[w.stat]})`} · ${w.dmgType === 'magic' ? 'magic' : 'physical'}${w.ranged ? ' · ranged' : ''}</div>
              <p>${w.blurb}</p>
              ${w.legendary && !isGod() ? '<div class="lock-note">🔒 Playable only in <b>God Mode</b>. Finish the game once to unlock it from the main menu.</div>' : ''}
              ${w.mythic && !isMythic() ? '<div class="lock-note">🔒 Playable only in <b>Mythical Mode</b>. Clear <b>God Mode</b> once to unlock it from the main menu.</div>' : ''}
              ${w.arts.map((a) => `<div class="art"><b>${a.name}</b> <span class="fp-cost">⚡${a.cost}</span>${a.aoe ? ' <span class="aoe">AoE</span>' : ''}<br/>${a.desc}</div>`).join('')}
            </button>`;
    const all = Object.values(WEAPONS);
    screen(`
      <div class="panel">
        <p class="goddess">"Pick a weapon. Choose wisely, or don't. I'm not your mom."</p>
        <div class="cards four weapons-grid">${all.filter((w) => !w.legendary && !w.mythic).map(weaponCard).join('')}</div>
        <h3 class="weapon-tier-title legendary-title">⭐ Legendary weapons <span class="dim">· God Mode</span></h3>
        <div class="cards three weapons-grid">${all.filter((w) => w.legendary).map(weaponCard).join('')}</div>
        <h3 class="weapon-tier-title mythic-title">🌌 EX weapons <span class="dim">· Mythical Mode</span></h3>
        <div class="cards three weapons-grid">${all.filter((w) => w.mythic).map(weaponCard).join('')}</div>
      </div>`);
    $app.querySelectorAll('.card.weapon').forEach((el) => el.addEventListener('click', () => {
      P.weapon = WEAPONS[el.dataset.id];
      if (isMythic() && !P.items.length) Object.keys(ITEMS).forEach((k) => giveItem(k));
      refreshMaxHp(); P.hp = P.maxHp;
      if (run.carry) return applyCarry();
      run.skillChoices = drawSkills(3, { sss: false, ex: false });
      screenSkill();
    }));
  }

  function drawSkills(n, { sss, ex }) {
    const eligible = (s) => (sss || s.rank !== 'SSS') && (ex || s.rank !== 'EX') && (!P.skill || s.id !== P.skill.id);
    let pool = SKILLS.filter((s) => eligible(s) && !run.seenSkills.has(s.id));
    if (pool.length < n) { run.seenSkills.clear(); pool = SKILLS.filter(eligible); }
    const out = shuffle(pool).slice(0, n);
    out.forEach((s) => run.seenSkills.add(s.id));
    return out;
  }

  const AOE_SKILLS = ['time_stop', 'gacha', 'meteor', 'aura', 'gravity', 'truck', 'admin', 'dragon_form', 'abs_def', 'saint', 'clones', 'plague', 'heaven_chains', 'black_flame', 'starfall', 'aegis', 'fate_weaver'];
  function skillCard(s, extra = '', lvl = 1) {
    markSeen('skills', s.id);
    return `
      <button class="card skill rank-${s.rank.replace(/\W/g, '')} ${extra}" data-id="${s.id}">
        <div class="rank">${s.rank}${lvl > 1 ? ` ${stars(lvl)}` : ''}</div>
        <div class="card-icon">${s.icon}</div>
        <h3>${s.name}</h3>
        <div class="tag">${s.type === 'active' ? `Active · cooldown ${s.cd}` : 'Passive · always on'}${AOE_SKILLS.includes(s.id) ? ' · <span class="aoe">AoE</span>' : ''}</div>
        <p>${s.desc}</p>
      </button>`;
  }

  function screenSkill(note = '') {
    const r = run.rerollsLeft;
    screen(`
      <div class="panel">
        <p class="goddess">"And now, the fun part! Pick ONE cheat skill. Don't like these? I can re-roll… but rewriting fate costs a little piece of you. ${r === MAX_SKILL_REROLLS ? '(Psst: the really <b>SSS</b> ones only show up when you push your luck. And the <b>EX</b> ones… those you have to earn, out there.)' : ''}"</p>
        ${note ? `<p class="note">${note}</p>` : ''}
        <div class="cards three">${run.skillChoices.map((s) => skillCard(s)).join('')}</div>
        <div class="row">
          <button id="reroll" class="btn" ${r <= 0 && !isGod() ? 'disabled' : ''}>🔄 Re-roll (${leftLabel(r)} left)${isGod() ? ', free' : ', costs −1 to a random stat'}</button>
        </div>
      </div>`);
    on('reroll', () => {
      if (isGod()) { run.skillChoices = drawSkills(3, { sss: true, ex: true }); return screenSkill('👑 God Mode: the wheel spins for free.'); }
      if (run.rerollsLeft <= 0) return;
      run.rerollsLeft--;
      const candidates = STAT_KEYS.filter((k) => P.stats[k] > 3);
      const k = pick(candidates.length ? candidates : STAT_KEYS);
      P.stats[k] = Math.max(3, P.stats[k] - 1);
      refreshMaxHp();
      run.skillChoices = drawSkills(3, { sss: true, ex: false });
      screenSkill(`✂️ The Goddess snips a thread of fate. <b>−1 ${k}</b> (now ${P.stats[k]}).`);
    });
    $app.querySelectorAll('.card.skill').forEach((el) => el.addEventListener('click', () => {
      applySkill(SKILLS.find((x) => x.id === el.dataset.id));
      P.hp = P.maxHp;
      screenDeparture();
    }));
  }

  function screenDeparture() {
    screen(`
      <div class="panel story center">
        <div class="logo">${P.weapon.icon} ${P.skill.icon}</div>
        <p class="goddess">"<b>${esc(P.skill.name)}</b>, huh? Ohoho, Anderlan is going to <i>hate</i> you. Off you go, ${esc(P.name)}! Try not to die again! …Like the others."</p>
        <p>"Wait, what others—"</p>
        <p>The light swallows you.</p>
        ${godLine('departure')}
        <button id="go" class="btn big">Wake up →</button>
      </div>`);
    on('go', nextStep);
  }

  /* --------------------------------- Route --------------------------------- */
  function chapterBounds(step) {
    let start = 0; let ch = { n: 1, title: '' };
    for (let i = 0; i <= Math.min(step, ROUTE.length - 1); i++) {
      const n = ROUTE[i];
      if (n.type === 'story' && STORY[n.id].chapter) { start = i; ch = STORY[n.id].chapter; }
    }
    let end = ROUTE.length;
    for (let i = start + 1; i < ROUTE.length; i++) {
      const n = ROUTE[i];
      if (n.type === 'story' && STORY[n.id].chapter) { end = i; break; }
    }
    return { start, end, ch };
  }

  function routeBar() {
    const icons = { event: '❓', camp: '🔥', merchant: '🛒', story: '📖', boon: '🔀', fate: '🎡', epilogue: '📜', dojo: '🥋' };
    const titles = { boon: 'Crossroads: 1 companion + 1 relic', fate: 'Wheel of Fate: reroll or empower your OP skill', dojo: 'Skill Encounter: buy a technique or a relic' };
    const { start, end, ch } = chapterBounds(run.step);
    const nodes = [];
    for (let i = start; i < end; i++) {
      const n = ROUTE[i];
      const ic = n.type === 'battle' ? ENEMIES[n.enemies.find((e) => ENEMIES[e].boss || ENEMIES[e].elite) || n.enemies[0]].icon : icons[n.type];
      const cls = i < run.step ? 'done' : i === run.step ? 'now' : '';
      nodes.push(`<span class="node ${cls}" title="${titles[n.type] || n.type}">${ic}</span>`);
    }
    return `<div class="route"><div class="chapter">Chapter ${ch.n} / ${TOTAL_CHAPTERS} · ${ch.title}</div><div class="nodes">${nodes.join('<span class="link"></span>')}</div></div>`;
  }

  function nextStep() {
    closeInventory();
    const node = ROUTE[run.step];
    if (!node) return screenEpilogue();
    if (node.type !== 'epilogue') saveRun();
    const fn = { battle: () => startBattle(node), event: screenEvent, camp: screenCamp, merchant: () => screenMerchant(),
      story: () => screenStory(node.id), boon: () => screenBoon(node.id), dojo: () => screenDojo(node.id), fate: () => screenFate(), epilogue: screenEpilogue }[node.type];
    fn();
  }
  function advance() { run.step++; nextStep(); }

  /* --------------------- Helper API for events & story (G) ------------------ */
  const G = {
    get player() { return P; },
    get name() { return esc(P.name); },
    get weapon() { return P.weapon.name.toLowerCase(); },
    get weaponName() { return P.weapon.name; },
    get weaponIcon() { return P.weapon.icon; },
    get legendary() { return !!P.weapon.legendary; },
    get skill() { return esc(P.skill.name); },
    get party() { return P.party; },
    get level() { return P.level; },
    get deaths() { return P.deaths; },
    get chapter() { return chapterNow(); },
    get partyNames() {
      const n = P.party.map((c) => `${c.icon} ${c.name}`);
      return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n.join('');
    },
    get flags() { return run.flags; },
    roll,
    gold(n) { P.gold = Math.max(0, P.gold + n); },
    potion(n) { P.potions += n; },
    stat(k, n) { P.stats[k] = Math.max(3, P.stats[k] + n); refreshMaxHp(); },
    randomStat() { return pick(STAT_KEYS); },
    maxHp(n) { P.bonusHp += n; refreshMaxHp(); },
    healAll(pct) {
      P.hp = Math.min(P.maxHp, P.hp + Math.ceil(P.maxHp * pct));
      for (const c of P.party) c.hp = Math.min(c.maxHp, Math.max(c.hp, 0) + Math.ceil(c.maxHp * pct));
    },
    hurt(n) {
      n *= EVENT_DMG_MULT;
      P.hp -= n;
      if (P.hp < 1) { P.hp = 1; return `<span class="bad">−${n} HP</span> (you barely hang on with 1 HP).`; }
      return `<span class="bad">−${n} HP</span>.`;
    },
    xp(n) { return gainXp(n); },
    recruit(id) { return recruit(id); },
    giveItem(id) { giveItem(id); },
    randomRelic() {
      const pool = relicPool();
      if (!pool.length) return null;
      const k = pick(pool); giveItem(k); return ITEMS[k];
    },
    learn(id) { return learnTech(id); },
    learnRandom() {
      const pool = TECHNIQUES.filter((t) => !P.techniques.includes(t.id));
      if (!pool.length || P.techniques.length >= MAX_TECHNIQUES) return null;
      const t = pick(pool); learnTech(t.id); return t;
    },
    flag(k, v) { run.flags[k] = v; },
    pending(o) { run.pending = Object.assign(run.pending || {}, o); },
    hasCompanion(id) { return P.party.some((c) => c.id === id); },
    quip() {
      if (!P.party.length) return '';
      const c = pick(P.party);
      return `<span class="quip">${c.icon} ${esc(pick(c.lines.quips))}</span>`;
    },
  };

  function skillCheck(stat, dc, isEvent = false) {
    const r = d20(!!P.flags.advantage);
    const extra = isEvent ? P.flags.eventBonus : 0;
    const bonus = mod(stat) + extra;
    const total = r.value + bonus;
    const ok = r.value === 20 || (r.value !== 1 && total >= dc);
    const parts = `<span class="dim">(${stat} ${P.stats[stat]} → ${fmt(mod(stat))}${extra ? `, relics ${fmt(extra)}` : ''})</span>`;
    return { ok, text: `${stat} check: ${r.text} ${fmt(bonus)} ${parts} = <b>${total}</b> vs DC ${dc} → ${ok ? '<span class="good">Success!</span>' : '<span class="bad">Failure</span>'}` };
  }

  function gainXp(base) {
    const n = Math.round(base * (P.flags.xpMult || 1));
    P.xp += n;
    const msgs = [`<span class="good">+${n} XP</span>`];
    while (P.xp >= xpToNext()) {
      P.xp -= xpToNext();
      P.level++;
      const main = growthStat();
      const other = pick(STAT_KEYS.filter((k) => k !== main));
      P.stats[main] += 1; P.stats[other] += 1;
      refreshMaxHp(); P.hp = P.maxHp;
      for (const c of P.party) c.hp = c.maxHp;
      msgs.push(`<span class="lvup">⬆️ LEVEL UP! Lv ${P.level}: +1 ${main}, +1 ${other}. Your party grows stronger and is fully healed.</span>`);
      if (isGod()) msgs.push(`<span class="${godCls()}">${godMark()} ${godText('levelUp')}</span>`);
    }
    return msgs.join(' ');
  }

  /* --------------------------------- Story --------------------------------- */
  function screenStory(id) {
    const s = STORY[id];
    const paras = s.text(G).filter(Boolean);
    if (isMythic() && MYTHIC_LINES[id]) paras.push(`<span class="mythic-line">🌌 ${MYTHIC_LINES[id](G)}</span>`);
    else if (isGod() && GOD_LINES[id]) paras.push(`<span class="god-line">👑 ${GOD_LINES[id](G)}</span>`);
    const choices = (s.choices || []).filter((c) => !c.when || c.when(G));
    screen(`
      ${routeBar()}
      <div class="panel story">
        ${s.chapter ? `<div class="chapter-banner">Chapter ${s.chapter.n}<span>${s.chapter.title}</span></div>` : ''}
        <h2>${s.icon} ${s.title}</h2>
        ${paras.map((p) => `<p>${p}</p>`).join('')}
        ${choices.length ? `<div class="choices">${choices.map((c, i) => `<button class="btn choice" data-i="${i}">${c.label}</button>`).join('')}</div>` : ''}
        <div id="result"></div>
      </div>`);
    const res = document.getElementById('result');
    if (!choices.length) { continueTo(res, advance); return; }
    $app.querySelectorAll('.choice').forEach((el) => el.addEventListener('click', () => {
      $app.querySelectorAll('.choice').forEach((b) => { b.disabled = true; });
      el.classList.add('picked');
      res.innerHTML = `<p class="result">${choices[+el.dataset.i].run(G)}</p>`;
      continueTo(res, advance);
    }));
  }

  /* -------------------- Crossroads: 1 companion + 1 relic ------------------- */
  function companionCard(id, price) {
    const c = COMPANIONS[id];
    markSeen('companions', id);
    return `
      <button class="card mini-card companion ${c.ex ? 'ex-tier' : c.legendary ? 'legendary' : ''}" data-kind="party" data-id="${id}">
        <div class="card-icon">${c.icon}</div>
        <h3>${c.name}</h3>
        <div class="tag">${c.ex ? '🔥 EX · ' : ''}${c.title}${c.ranged ? ' · ranged' : ''}</div>
        <div class="cstats">❤️ ${c.hp} · 🛡 ${c.ac} · ⚔️ ${diceStr(c.dmg)}${c.attacks > 1 ? ` ×${c.attacks}` : ''}</div>
        <p>${c.desc}</p>
        ${price ? `<div class="price">🪙 ${price}</div>` : ''}
      </button>`;
  }
  function itemCard(id, price) {
    const it = ITEMS[id];
    markSeen('relics', id);
    return `
      <button class="card mini-card item ${it.ex ? 'ex-tier' : it.legendary ? 'legendary' : ''}" data-kind="item" data-id="${id}">
        <div class="card-icon">${it.icon}</div>
        <h3>${it.name}</h3>
        <div class="tag">${it.ex ? '🔥 EX relic' : it.legendary ? '⭐ Legendary relic' : 'Relic'}</div>
        <p>${it.desc}</p>
        ${price ? `<div class="price">🪙 ${price}</div>` : ''}
      </button>`;
  }
  const techPrice = (t) => (P.techniques.includes(t.id) ? Math.round(t.price * 0.6) : t.price);
  function techCard(t) {
    markSeen('techniques', t.id);
    const known = P.techniques.includes(t.id);
    return `
      <button class="card mini-card tech-card kind-${t.kind} tier-c-${t.tier}" data-kind="tech" data-id="${t.id}">
        <div class="rank tier tier-${t.tier}">${TECH_TIERS[t.tier].label}</div>
        <div class="card-icon">${t.icon}</div>
        <h3>${t.name}</h3>
        <div class="tag">${t.kind === 'phys' ? 'Physical' : t.kind === 'magic' ? 'Magic' : 'Support'} · ⚡${t.fp} · cd ${t.cd}</div>
        <p>${t.desc}</p>
        ${known ? `<div class="upgrade-note">⬆️ Upgrade ${stars(techLevel(t.id))} → ${stars(techLevel(t.id) + 1)} (+30% power)</div>` : ''}
        <div class="price">🪙 ${techPrice(t)}</div>
      </button>`;
  }
  // Rarity tiers: 'normal' · 'legendary' (chapter 5/6+) · 'ex' (chapter 10+).
  const tierOf = (x) => (x.ex ? 'ex' : x.legendary ? 'legendary' : 'normal');
  const unlockedFor = (x, legendaryCh) => (x.ex ? chapterNow() >= EX_CONTENT_CHAPTER : x.legendary ? chapterNow() >= legendaryCh : true);
  const relicPool = (tier) => Object.keys(ITEMS).filter((k) => !ITEMS[k].unique && !P.items.includes(k)
    && unlockedFor(ITEMS[k], LEGENDARY_RELIC_CHAPTER) && (!tier || tierOf(ITEMS[k]) === tier));
  const companionPool = (tier) => Object.keys(COMPANIONS).filter((k) => !COMPANIONS[k].unique && !P.party.some((c) => c.id === k)
    && unlockedFor(COMPANIONS[k], LEGENDARY_COMPANION_CHAPTER) && (!tier || tierOf(COMPANIONS[k]) === tier));
  // Draw n keys: one slot is reserved for an EX and one for a legendary (when unlocked and available).
  function drawTiered(pool, n) {
    const picks = [...shuffle(pool('ex')).slice(0, 1), ...shuffle(pool('legendary')).slice(0, 1)].slice(0, Math.max(0, n - 1));
    return shuffle([...picks, ...shuffle(pool('normal')).slice(0, n - picks.length)]);
  }
  function drawTechs() {
    const ok = TECHNIQUES.filter((t) => TECH_TIERS[t.tier].minChapter <= chapterNow() && (!P.techniques.includes(t.id) || techLevel(t.id) < MAX_TECH_LEVEL));
    const ex = shuffle(ok.filter((t) => t.tier === 'ex')).slice(0, 1);
    return shuffle([...ex, ...shuffle(ok.filter((t) => t.tier !== 'ex')).slice(0, 3 - ex.length)]).map((t) => t.id);
  }

  // Party swaps: when the party is full, a new companion can replace someone.
  function dismissCompanion(c) {
    P.party = P.party.filter((x) => x !== c);
    if (c.id === 'aden' && run.flags.aden === 'joined') run.flags.aden = 'freed';
    if (c.id === 'tomas' && run.flags.tomas === 'joined') run.flags.tomas = 'kotatsu';
    const line = c.id === 'aden' ? '"Then I\'ll wait for you at home, senpai. Don\'t keep me waiting another ten years."'
      : c.id === 'tomas' ? '"Hah! Back to my kotatsu, then. Visit an old man sometime."'
        : c.lines.farewell;
    return `<p class="quip">${c.icon} ${c.name}: ${esc(stripTags(line))}</p><p class="dim">${c.name} leaves the party.</p>`;
  }
  // Renders a "who leaves?" picker into `box`. onPick(companion) or onCancel().
  function swapPrompt(box, newId, onPick, onCancel) {
    const n = COMPANIONS[newId];
    box.innerHTML = `
      <div class="swap-box">
        <p class="note">Your party is full (${MAX_PARTY}/${MAX_PARTY}). Who makes room for ${n.icon} <b>${n.name}</b>?</p>
        <div class="swap-list">
          ${P.party.map((c, i) => `<button class="btn swap-opt" data-i="${i}">${c.icon} Swap out <b>${c.name}</b> <span class="dim">${c.title} · ❤️ ${c.hp}/${c.maxHp}</span></button>`).join('')}
          <button class="btn swap-cancel">✋ Never mind</button>
        </div>
      </div>`;
    box.querySelectorAll('.swap-opt').forEach((btn) => btn.addEventListener('click', () => onPick(P.party[+btn.dataset.i])));
    box.querySelector('.swap-cancel').addEventListener('click', onCancel);
  }

  function screenBoon(id) {
    const b = BOONS[id];
    if (!run.boon || run.boon.step !== run.step) {
      run.boon = { step: run.step, rerolls: OFFER_REROLLS, done: { party: false, item: false }, msgs: [], picked: {},
        comps: drawTiered(companionPool, 3),
        items: drawTiered(relicPool, 3) };
      saveRun();
    }
    const o = run.boon;
    const comps = o.comps;
    const items = o.items;
    const full = P.party.length >= MAX_PARTY;
    if (!comps.length) o.done.party = true;
    if (!items.length) o.done.item = true;
    const canReroll = (isGod() || o.rerolls > 0) && !(o.done.party && o.done.item);
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>${b.icon} Crossroads · ${b.title}</h2>${godLine('boon')}
        <p>${b.text(G)}</p>
        <p class="dim-p">Choose <b>one companion</b> and <b>one relic</b>.${full && !o.done.party ? ' Your party is full, so a new companion means someone else leaves, or you can keep your current party.' : ''}</p>
        <div class="row left"><button class="btn small" id="rerollOffers" ${canReroll ? '' : 'disabled'}>🎲 Re-roll the offers you haven't picked (${isGod() ? '∞' : o.rerolls} left)</button></div>
        <div class="boon-cols">
          <div class="boon-col">
            <h3>🤝 ${full ? 'Swap in' : 'Recruit'} a companion <span class="dim">(party ${P.party.length}/${MAX_PARTY})</span> <span class="check">${o.done.party ? '✔' : ''}</span></h3>
            ${comps.length ? `<div class="cards three">${comps.map((k) => companionCard(k)).join('')}</div>` : '<p class="note">Nobody new wants to join right now.</p>'}
            ${comps.length && full ? `<div class="row left"><button class="btn small" id="skipParty" ${o.done.party ? 'disabled' : ''}>🙅 Keep my current party</button></div>` : ''}
            <div id="swapBox"></div>
          </div>
          <div class="boon-col">
            <h3>🎁 Take a relic <span class="dim">(${P.items.length} owned)</span> <span class="check">${o.done.item ? '✔' : ''}</span></h3>
            ${items.length ? `<div class="cards three">${items.map((k) => itemCard(k)).join('')}</div>` : '<p class="note">You already own every relic in existence. Show-off.</p>'}
          </div>
        </div>
        <div id="result">${o.msgs.join('')}</div>
      </div>`);
    const res = document.getElementById('result');
    const swapBox = document.getElementById('swapBox');
    ['party', 'item'].forEach((kind) => {
      if (!o.done[kind]) return;
      $app.querySelectorAll(`.boon-cols .card[data-kind="${kind}"]`).forEach((c) => { c.disabled = true; if (c.dataset.id === o.picked[kind]) c.classList.add('picked'); });
    });
    if (o.done.party && o.done.item) continueTo(res, advance);
    const refresh = () => { renderHud(); screenBoon(id); };
    on('rerollOffers', () => {
      if (!isGod() && o.rerolls <= 0) return;
      if (!isGod()) o.rerolls--;
      if (!o.done.party) o.comps = drawTiered(companionPool, 3);
      if (!o.done.item) o.items = drawTiered(relicPool, 3);
      saveRun();
      refresh();
    });
    const finishParty = (k, leaver) => {
      o.done.party = true; o.picked.party = k;
      if (leaver) o.msgs.push(dismissCompanion(leaver));
      recruit(k);
      const c = COMPANIONS[k];
      o.msgs.push(`<p class="quip">${c.icon} ${esc(c.lines.join)}</p><p class="good">${c.name} the ${c.title} joins your party!</p>${godLine('companionJoin')}`);
      refresh();
    };
    on('skipParty', () => {
      if (o.done.party) return;
      o.done.party = true;
      o.msgs.push('<p class="dim">You keep your party as it is. Your companions look quietly pleased.</p>');
      refresh();
    });
    $app.querySelectorAll('.boon-cols .card').forEach((el) => el.addEventListener('click', () => {
      const kind = el.dataset.kind;
      if (o.done[kind]) return;
      const k = el.dataset.id;
      if (kind === 'party') {
        if (P.party.length < MAX_PARTY) return finishParty(k, null);
        return swapPrompt(swapBox, k, (leaver) => finishParty(k, leaver), () => { swapBox.innerHTML = ''; });
      }
      o.done.item = true; o.picked.item = k;
      giveItem(k);
      o.msgs.push(`<p class="good">You obtained ${ITEMS[k].icon} <b>${ITEMS[k].name}</b>: ${ITEMS[k].desc}</p>`);
      refresh();
    }));
  }

  /* ---------------- Skill Encounter: buy a technique OR a relic ------------- */
  const relicPriceOf = (k, d) => (ITEMS[k].ex ? d.relicPrice * 3 : ITEMS[k].legendary ? d.relicPrice * 2 : d.relicPrice);
  function screenDojo(id, note = '') {
    const d = DOJOS[id];
    if (!run.dojo || run.dojo.step !== run.step) {
      run.dojo = {
        step: run.step, bought: false, rerolls: OFFER_REROLLS,
        techs: drawTechs(),
        items: drawTiered(relicPool, 2),
      };
      saveRun();
    }
    const o = run.dojo;
    const full = P.techniques.length >= MAX_TECHNIQUES;
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>${d.icon} Skill Encounter · ${d.title}</h2>${godLine('dojo')}
        <p>${d.text(G)}</p>
        <p class="dim-p">Spend gold on <b>one</b> thing: learn a <b>technique</b> for your battle arsenal <i>or</i> buy a <b>relic</b>. 🪙 You have <b>${P.gold}</b> gold. Techniques: ${P.techniques.length}/${MAX_TECHNIQUES}${full ? ' (full: learning one means forgetting another)' : ''}.</p>
        ${note ? `<p class="note">${note}</p>` : ''}
        <div class="boon-cols">
          <div class="boon-col"><h3>📘 Learn a technique</h3><div class="cards three">${o.techs.map((t) => techCard(TECH[t])).join('')}</div></div>
          <div class="boon-col"><h3>💎 Buy a relic</h3><div class="cards three">${o.items.map((k) => itemCard(k, relicPriceOf(k, d))).join('')}</div></div>
        </div>
        <div id="forget"></div>
        <div class="row">
          <button id="rerollDojo" class="btn" ${!o.bought && (isGod() || o.rerolls > 0) ? '' : 'disabled'}>🎲 Re-roll offers (${leftLabel(o.rerolls)} left)</button>
          <button id="leave" class="btn">${o.bought ? 'Continue →' : 'Leave without buying →'}</button>
        </div>
      </div>`);
    $app.querySelectorAll('.boon-cols .card').forEach((el) => {
      const price = el.dataset.kind === 'tech' ? techPrice(TECH[el.dataset.id]) : relicPriceOf(el.dataset.id, d);
      if (o.bought || P.gold < price) el.disabled = true;
      el.addEventListener('click', () => {
        if (o.bought || P.gold < price) return;
        if (el.dataset.kind === 'item') {
          P.gold -= price; giveItem(el.dataset.id); o.bought = !isMythic();
          return screenDojo(id, `You bought ${ITEMS[el.dataset.id].icon} <b>${ITEMS[el.dataset.id].name}</b>.`);
        }
        const t = TECH[el.dataset.id];
        if (P.techniques.includes(t.id)) {
          P.gold -= price; learnTech(t.id); o.bought = !isMythic();
          return screenDojo(id, `${t.icon} <b>${t.name}</b> is now ${stars(techLevel(t.id))}! (+30% power${techLevel(t.id) >= 3 ? ', −1 cooldown' : ''})`);
        }
        if (P.techniques.length < MAX_TECHNIQUES) {
          P.gold -= price; learnTech(t.id); o.bought = !isMythic();
          return screenDojo(id, `You learned ${t.icon} <b>${t.name}</b>! It's now in your battle arsenal.`);
        }
        document.getElementById('forget').innerHTML = `<p class="note">Your arsenal is full. Forget which technique to make room for ${t.icon} <b>${t.name}</b>?</p><div class="choices">${P.techniques.map((tid) => `<button class="btn choice forget" data-id="${tid}">Forget ${TECH[tid].icon} ${TECH[tid].name}</button>`).join('')}</div>`;
        $app.querySelectorAll('.forget').forEach((b) => b.addEventListener('click', () => {
          P.techniques = P.techniques.filter((x) => x !== b.dataset.id);
          P.gold -= price; learnTech(t.id); o.bought = !isMythic();
          screenDojo(id, `You forgot ${TECH[b.dataset.id].name} and learned ${t.icon} <b>${t.name}</b>.`);
        }));
      });
    });
    on('rerollDojo', () => {
      if (o.bought || (!isGod() && o.rerolls <= 0)) return;
      if (!isGod()) o.rerolls--;
      o.techs = drawTechs();
      o.items = drawTiered(relicPool, 2);
      saveRun();
      screenDojo(id, '🎲 New offers!');
    });
    on('leave', advance);
  }

  /* ------------------- Wheel of Fate (reroll or empower EX) ----------------- */
  function screenFate(offers = null, note = '') {
    const cost = isGod() ? 0 : Math.max(1, Math.ceil(P.maxHp * FATE_REROLL_COST));
    const canPay = isGod() || P.hp > cost;
    const ch = chapterNow();
    const exOk = ch >= EX_UNLOCK_CHAPTER;
    const isEx = P.skill.rank === 'EX';
    const canUpgrade = isEx && P.skillLevel < EX_MAX_LEVEL && (isGod() || run.fateUpgradedAt !== run.step);
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>🎡 The Wheel of Fate <span class="dim">· end of Chapter ${ch}</span></h2>${godLine('fate')}
        <p class="goddess">"Chapter's over! Want to trade in your cheat skill? Spinning my wheel costs a little life force: ten percent per spin. Totally safe. Mostly.${exOk ? ' And now that you\'ve come this far… the <b>EX</b> ones are in there too.' : ' (The <b>EX</b> ones? Not yet, sweetie. Come back after Chapter 4.)'}${isEx ? ' Oh! Or I could <i>polish</i> the EX skill you already have…' : ''}"</p>
        ${note ? `<p class="note">${note}</p>` : ''}
        <div class="fate-layout">
          <div class="fate-current"><h3>Your current skill</h3>${skillCard(P.skill, 'current', P.skillLevel)}</div>
          ${offers ? `<div class="fate-offers"><h3>The wheel offers (click one to take it):</h3><div class="cards three">${offers.map((s) => skillCard(s, 'offer')).join('')}</div></div>` : ''}
        </div>
        <div class="row">
          <button id="spin" class="btn" ${canPay ? '' : 'disabled'}>🎲 Spin the wheel (−${cost} HP)${canPay ? '' : ': not enough HP'}</button>
          ${isEx ? `<button id="upgrade" class="btn ex-btn" ${canUpgrade && canPay ? '' : 'disabled'}>⬆️ Empower ${P.skill.name} ${stars(P.skillLevel)} → ${stars(Math.min(EX_MAX_LEVEL, P.skillLevel + 1))} (−${cost} HP)${P.skillLevel >= EX_MAX_LEVEL ? ': maxed' : run.fateUpgradedAt === run.step ? ': once per wheel' : ''}</button>` : ''}
          <button id="keep" class="btn">Keep ${P.skill.icon} ${P.skill.name} →</button>
        </div>
        ${isEx ? '<p class="dim center">Each ★ gives active EX skills +30% power and −1 cooldown every 2 levels, and gives passive EX skills an extra bonus.</p>' : ''}
        <div id="result"></div>
      </div>`);
    $app.querySelector('.card.current').disabled = true;
    on('spin', () => {
      P.hp -= cost;
      screenFate(drawSkills(3, { sss: true, ex: exOk }), `🎡 The wheel spins. You feel <b>${cost} HP</b> drain out of you. (HP ${P.hp}/${P.maxHp})`);
    });
    on('upgrade', () => {
      if (!canUpgrade || !canPay) return;
      P.hp -= cost;
      upgradeSkill();
      run.fateUpgradedAt = run.step;
      screenFate(offers, `✨ The Goddess polishes your skill until it glows. <b>${P.skill.name} ${stars(P.skillLevel)}</b>! (−${cost} HP)`);
    });
    on('keep', advance);
    $app.querySelectorAll('.card.offer').forEach((el) => el.addEventListener('click', () => {
      const old = P.skill;
      applySkill(SKILLS.find((x) => x.id === el.dataset.id));
      $app.querySelectorAll('.card, #spin, #keep, #upgrade').forEach((b) => { b.disabled = true; });
      el.classList.add('picked');
      const res = document.getElementById('result');
      res.innerHTML = `<p class="result">${old.icon} <s>${old.name}</s> → ${P.skill.icon} <b>${P.skill.name}</b> <span class="rank-mini">${P.skill.rank}</span>. The Goddess giggles: "Ooh, good pull!"</p>`;
      continueTo(res, advance);
    }));
  }

  /* -------------------------------- Events --------------------------------- */
  function screenEvent() {
    let pool = EVENTS.filter((e) => !run.usedEvents.includes(e.id));
    if (!pool.length) pool = EVENTS;
    let ev = run.eventPick && run.eventPick.step === run.step ? EVENTS.find((e) => e.id === run.eventPick.id) : null;
    if (!ev) { ev = pick(pool); run.usedEvents.push(ev.id); run.eventPick = { step: run.step, id: ev.id }; saveRun(); }
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>${ev.icon} ${ev.title}</h2>${godLine('event')}
        <p>${ev.text}</p>
        <div class="choices">
          ${ev.choices.map((c, i) => `<button class="btn choice" data-i="${i}">${c.label}${c.check ? ` <span class="dc">[${c.check.stat} DC ${c.check.dc}]</span>` : ''}</button>`).join('')}
        </div>
        <div id="result"></div>
      </div>`);
    $app.querySelectorAll('.choice').forEach((el) => el.addEventListener('click', () => {
      $app.querySelectorAll('.choice').forEach((b) => { b.disabled = true; });
      el.classList.add('picked');
      const c = ev.choices[+el.dataset.i];
      let out = '';
      let ok = true;
      if (c.check) { const r = skillCheck(c.check.stat, c.check.dc, true); ok = r.ok; out += `<p class="roll-line">${r.text}</p>`; }
      out += `<p>${c.run(G, ok)}</p>`;
      const res = document.getElementById('result');
      res.innerHTML = out;
      continueTo(res, advance);
    }));
  }

  function screenCamp() {
    const q = G.quip();
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>🔥 Campfire</h2>${godLine('camp')}
        <p>You find a quiet spot and build a fire. The two moons rise, the big silver one and the small purple one.${P.party.length ? ` ${G.partyNames} gather around the flames.` : ' It\'s quiet. A little too quiet. You talk to your weapon. It doesn\'t answer.'}</p>
        ${q ? `<p>${q}</p>` : ''}
        <div class="choices">
          <button class="btn choice" id="rest">😴 Rest: the whole party recovers 60% HP</button>
          <button class="btn choice" id="train">🏋️ Train: gain ${100 + 40 * chapterNow()} XP</button>
          <button class="btn choice" id="cook">🍲 Cook a meal: recover 30% HP and brew 1 potion</button>
        </div>
        <div id="result"></div>
      </div>`);
    const done = (msg) => {
      $app.querySelectorAll('.choice').forEach((b) => { b.disabled = true; });
      const res = document.getElementById('result');
      res.innerHTML = `<p>${msg}</p>`;
      continueTo(res, advance);
    };
    on('rest', () => { G.healAll(0.6); done('Everyone sleeps like a rock. HP restored.'); });
    on('train', () => done(`You practice until sunrise. ${gainXp(100 + 40 * chapterNow())}`));
    on('cook', () => { G.healAll(0.3); P.potions++; done('Your instant-noodle knowledge translates surprisingly well. +1 potion.'); });
  }

  function screenMerchant(note = '') {
    const full = P.party.length >= MAX_PARTY;
    const ch = chapterNow();
    const items = [
      { id: 'potion', label: '🧪 Healing Potion', cost: 25, buy() { P.potions++; return 'You bought a potion.'; } },
      { id: 'enchant', label: `✨ Weapon Enchant (+1 ${growthStat()})`, cost: 60 + 5 * ch, buy() { G.stat(growthStat(), 1); return `Your ${P.weapon.name.toLowerCase()} glows. +1 ${growthStat()}.`; } },
      { id: 'relic', label: '🎁 Mystery Relic (random item)', cost: 80 + 10 * ch, buy() {
        const it = G.randomRelic();
        if (!it) { P.gold += 80 + 10 * ch; return 'He has nothing left you don\'t own. Refunded.'; }
        return `You got ${it.icon} <b>${it.name}</b>: ${it.desc}`;
      } },
      { id: 'scroll', label: '📘 Technique Scroll (random technique)', cost: 70 + 10 * ch, disabled: P.techniques.length >= MAX_TECHNIQUES, buy() {
        const t = G.learnRandom();
        if (!t) { P.gold += 70 + 10 * ch; return 'Nothing new to learn. Refunded.'; }
        return `You learned ${t.icon} <b>${t.name}</b>: ${t.desc}`;
      } },
      { id: 'merc', label: `🤝 Hire a Mercenary (random companion${full ? ', swap someone out' : ''})`, cost: 100 + 10 * ch, buy() {
        const k = run.mercPick || pick(companionPool()); run.mercPick = null;
        const c = COMPANIONS[k];
        const leave = run.mercLeaver ? dismissCompanion(run.mercLeaver) : ''; run.mercLeaver = null;
        recruit(k); return `${leave}${c.icon} <b>${c.name}</b> joins! ${esc(c.lines.join)}`;
      } },
    ];
    screen(`
      ${routeBar()}
      <div class="panel">
        <h2>🛒 Wandering Merchant</h2>${godLine('merchant')}
        <p>A man with a huge backpack and a very familiar haircut waves at you. "Ah, a fellow otherworlder! I can tell by the face. I came here twelve years ago. Now I run logistics! Buy something, eh?" 🪙 You have <b>${P.gold}</b> gold.</p>
        ${note ? `<p class="note">${note}</p>` : ''}
        <div class="choices">
          ${items.map((it) => `<button class="btn choice" data-id="${it.id}" ${P.gold < it.cost || it.disabled ? 'disabled' : ''}>${it.label}, ${it.cost}g${it.disabled ? ' (full)' : ''}</button>`).join('')}
          <button class="btn" id="leave">Leave →</button>
        </div>
        <div id="mercSwap"></div>
      </div>`);
    $app.querySelectorAll('.choice').forEach((el) => el.addEventListener('click', () => {
      const it = items.find((x) => x.id === el.dataset.id);
      if (P.gold < it.cost || it.disabled) return;
      if (it.id === 'merc' && P.party.length >= MAX_PARTY) {
        const pool = companionPool();
        if (!pool.length) return;
        const k = pick(pool);
        return swapPrompt(document.getElementById('mercSwap'), k, (leaver) => {
          run.mercPick = k; run.mercLeaver = leaver; P.gold -= it.cost; screenMerchant(it.buy());
        }, () => { document.getElementById('mercSwap').innerHTML = ''; });
      }
      P.gold -= it.cost;
      screenMerchant(it.buy());
    }));
    on('leave', advance);
  }

  /* ================================ BATTLE ================================= */
  function makeEnemy(id) {
    const d = ENEMIES[id];
    const ch = chapterNow();
    const hp = Math.round(d.hp * DIFFICULTY.enemyHp * (1 + DIFFICULTY.chapterHp * (ch - 1)));
    return {
      ...d, key: id, uid: ++uidSeq, maxHp: hp, hp, status: {}, turns: 0, dmgBonus: 0,
      dmgScale: DIFFICULTY.enemyDmg * (1 + DIFFICULTY.chapterDmg * (ch - 1)) * (isMythic() ? MYTHIC_ENEMY_DMG : isGod() ? GOD_ENEMY_DMG : 1),
      traits: d.traits || [], moves: d.moves || [{ type: 'attack', w: 1 }], said: [], intent: null,
    };
  }

  function startBattle(node) {
    const isBossFight = node.enemies.some((id) => ENEMIES[id].boss);
    if (isBossFight) run.checkpoint = serialize();
    const enemies = node.enemies.map(makeEnemy);
    const counts = {};
    enemies.forEach((e) => { counts[e.key] = (counts[e.key] || 0) + 1; });
    const seen = {};
    enemies.forEach((e) => { if (counts[e.key] > 1) { seen[e.key] = (seen[e.key] || 0) + 1; e.name = `${e.name} ${String.fromCharCode(64 + seen[e.key])}`; } });

    const pend = run.pending || {};
    run.pending = null;
    const boss = enemies.find((e) => e.boss);
    if (boss && pend.preDamage) boss.hp = Math.round(boss.hp * (1 - pend.preDamage));
    if (boss && pend.weaken) boss.status.weak = pend.weaken;
    if (pend.shardDamage) enemies.filter((e) => hasTrait(e, 'shard')).forEach((s) => { s.hp = Math.round(s.hp * (1 - pend.shardDamage)); });
    const support = boss && boss.form === 1 ? BOSS_SUPPORT.filter((s) => run.flags[s.flag] === s.value) : [];
    const supportShare = Math.min(BOSS_SUPPORT_CAP, support.reduce((t, x) => t + x.preDamage, 0));
    if (supportShare) boss.hp = Math.max(1, boss.hp - Math.round(boss.maxHp * supportShare));

    P.bonusAc = 0;
    P.party.forEach((c) => { c.cd = 0; c.bonusAc = 0; });
    battle = {
      enemies, all: enemies.slice(), target: (boss || enemies.find((e) => e.elite) || enemies[0]).uid,
      buffs: {}, cd: { skill: 0 }, tcd: {}, allyDmgBonus: pend.allyDmg || 0,
      fp: (pend.focus || P.flags.foresight || P.flags.foresightFp) ? maxFp() : Math.min(maxFp(), 2 + P.flags.startFp),
      turn: 0, defending: false, plotUsed: 0, urnUsed: false, skeletons: 0, combo: 0, busy: false, over: false,
    };
    if (P.flags.openingBarrier) battle.buffs.barrier = 1;
    screen(`
      ${routeBar()}
      <div class="battle">
        <div class="field-area">
          <div class="side enemies" id="enemySide"></div>
          <div class="side party" id="partySide"></div>
          <div class="target-hint" id="targetHint"></div>
          <div class="focus-bar" id="focusBar"></div>
          <div class="actions" id="actions"></div>
          <div class="actions techs" id="techActions"></div>
        </div>
        <div class="log" id="log"></div>
      </div>`);
    log(`<i>${node.intro || ''}</i>`);
    if (isGod()) {
      const wl = (isMythic() ? MYTHIC_WEAPON_LINES : GOD_WEAPON_LINES)[P.weapon.id];
      const lc = isMythic() ? 'mythic-log' : 'god-log';
      log(`${godMark()} ${wl && Math.random() < 0.5 ? pick(wl) : godText('battleStart')}`, lc);
      if (enemies.some((e) => e.elite || e.boss)) log(`${godMark()} ${godText('eliteStart')}`, lc);
    }
    enemies.filter((e) => e.desc).forEach((e) => log(`ℹ️ <b>${e.name}</b>: ${e.desc}`, 'info'));
    if (P.flags.openingBarrier) log('🔔 The Temple Bell rings. The first enemy round will deal no damage.', 'good');
    support.forEach((s) => log(s.text, 'op'));
    enemies.forEach((e) => { const first = (e.lines || []).find((l) => l.at >= 1); if (first) bossSay(e, first); });
    if (boss) {
      if (pend.preDamage) log(`✨ The story gives you an edge: ${boss.name} starts at ${Math.round((1 - pend.preDamage) * 100)}% HP.`, 'good');
      if (pend.weaken) log(`✨ ${boss.name} starts <b>Weakened</b> for ${pend.weaken} turns.`, 'good');
    }
    if (P.party.length) log(`<span class="quip">${G.quip()}</span>`);
    beginPlayerTurn();
  }

  const aliveEnemies = () => (battle ? battle.enemies.filter((e) => e.hp > 0) : []);
  function currentTarget() {
    let t = battle.enemies.find((e) => e.uid === battle.target && e.hp > 0);
    if (!t) { t = aliveEnemies()[0]; if (t) battle.target = t.uid; }
    return t;
  }
  const enemyAC = (e) => Math.max(5, e.ac - (e.status.acDown || 0) + (e.status.guard ? 4 : 0));
  const addFp = (n) => { battle.fp = Math.max(0, Math.min(maxFp(), battle.fp + n)); };
  const artCost = (a) => Math.max(1, a.cost - P.flags.artDiscount);
  const techCost = (t) => (t.fp > 0 ? Math.max(1, t.fp - P.flags.artDiscount) : 0);
  const techCdOf = (t) => Math.max(1, t.cd - P.flags.techCdr - (techLevel(t.id) >= 3 ? 1 : 0));
  const skillCd = () => Math.max(1, P.skill.cd - P.flags.skillCdr - Math.floor((P.skillLevel - 1) / 2));

  function log(html, cls = '') {
    const el = document.getElementById('log');
    if (!el || !html) return;
    const line = document.createElement('div');
    line.className = `log-line ${cls}`;
    line.innerHTML = html;
    el.appendChild(line);
    el.scrollTop = el.scrollHeight;
  }
  function bossSay(e, line) {
    e.said.push(line.at);
    e.say = line.text;
    log(`🗨️ <b>${e.name}</b>: ${line.text}`, 'boss-line');
  }

  // Visual hit/heal effects survive re-renders: queued, then re-applied after renderBattle().
  let fxQueue = [];
  function applyFx(sel, cls) {
    const el = document.querySelector(sel);
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }
  function flash(sel, cls) { fxQueue.push([sel, cls]); applyFx(sel, cls); }

  /* ---------------------------- Enemy intents ------------------------------ */
  function pickAllyTarget() {
    const list = allies();
    const weights = list.map((a) => (isP(a) ? 3 : a.ability.type === 'taunt' ? 7 : 2));
    let r = Math.random() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) return list[i]; }
    return P;
  }

  function planIntent(e) {
    if (e.hp <= 0) return;
    if (e.special && (e.turns + 1) % e.special.every === 0) { e.intent = { type: 'special' }; return; }
    let moves = e.moves.filter((m) => {
      if (m.type === 'heal') return aliveEnemies().some((o) => o.hp < o.maxHp * 0.7);
      if (m.type === 'empower') return aliveEnemies().some((o) => o.boss);
      if ((m.type === 'guard' || m.type === 'stance') && e.lastMove === m.type) return false;
      return true;
    });
    if (!moves.length) moves = [{ type: 'attack', w: 1 }];
    const m = weighted(moves);
    e.intent = { type: m.type, move: m };
    if (['attack', 'heavy', 'siphon'].includes(m.type)) e.intent.target = pickAllyTarget();
  }

  function intentTargetName(e) {
    if (battle.buffs.bulwark) return 'you 🛡';
    const t = e.intent && e.intent.target;
    if (!t || isP(t)) return 'you';
    return `${t.icon} ${t.name}`;
  }
  const packBonus = (e) => (hasTrait(e, 'pack') ? 2 * aliveEnemies().filter((o) => o !== e && hasTrait(o, 'pack')).length : 0);
  function enemyDmgPreview(e, heavy) {
    const n = e.dmg[0] * (heavy ? 2 : 1);
    const flat = e.dmg[2] + e.dmgBonus + packBonus(e);
    return `${n}d${e.dmg[1]}${flat ? `+${flat}` : ''}`;
  }
  function intentHtml(e) {
    if (e.hp <= 0) return '';
    if (e.status.frozen > 0) return '<span class="intent calm">⏱️ Frozen: skips turn</span>';
    if (e.status.stun > 0) return '<span class="intent calm">💫 Stunned: skips turn</span>';
    const it = e.intent;
    if (!it) return '';
    const atkN = e.attacks > 1 ? ` ×${e.attacks}` : '';
    switch (it.type) {
      case 'attack': return `<span class="intent">⚔️ ${enemyDmgPreview(e)}${atkN} → ${intentTargetName(e)}</span>`;
      case 'heavy': return `<span class="intent danger">💥 Heavy ${enemyDmgPreview(e, true)} → ${intentTargetName(e)}</span>`;
      case 'special': return `<span class="intent danger">🔥 ${e.special.name}: ${diceStr(e.special.dmg)} to ALL${e.special.drainFocus ? ', drains ⚡' : ''}</span>`;
      case 'guard': return '<span class="intent calm">🛡 Guard: +4 AC, half damage</span>';
      case 'heal': return '<span class="intent calm">💚 Heal an ally</span>';
      case 'buff': return '<span class="intent">📯 Empower allies (+dmg)</span>';
      case 'stance': return '<span class="intent danger">↩️ Riposte: counters melee</span>';
      case 'siphon': return `<span class="intent danger">🩸 Siphon ${enemyDmgPreview(e)} → ${intentTargetName(e)}</span>`;
      case 'empower': return '<span class="intent">🔷 Feeds Anderlan</span>';
      default: return '';
    }
  }

  /* -------------------------------- Rendering ------------------------------ */
  function statusIcons(e) {
    const s = e.status; const out = [];
    if (s.poison > 0) out.push(`<span title="Poison: takes ${s.poison} damage next turn">☠️${s.poison}</span>`);
    if (s.burn) out.push(`<span title="Burn: ${diceStr(s.burn.dice)} for ${s.burn.turns} turns">🔥${s.burn.turns}</span>`);
    if (s.vuln > 0) out.push(`<span title="Vulnerable: takes +50% damage">🎯${s.vuln}</span>`);
    if (s.weak > 0) out.push(`<span title="Weakened: −2 to hit, −40% damage">🥀${s.weak}</span>`);
    if (s.acDown) out.push(`<span title="Armor crushed">🌑−${s.acDown}</span>`);
    if (s.guard) out.push('<span title="Guarding">🛡</span>');
    if (s.riposte) out.push('<span title="Riposte stance">↩️</span>');
    if (e.dmgBonus) out.push(`<span title="Empowered">💪+${e.dmgBonus}</span>`);
    if (hasTrait(e, 'regen')) out.push('<span title="Regenerates 8% HP every turn">🌿</span>');
    if (hasTrait(e, 'evasive')) out.push('<span title="Evasive: 25% dodge vs single-target strikes">💨</span>');
    if (hasTrait(e, 'flying')) out.push('<span title="Flying: 30% dodge vs melee">🪽</span>');
    if (hasTrait(e, 'undead')) out.push('<span title="Undead: Holy Smite deals double">🦴</span>');
    if (hasTrait(e, 'shielded') && aliveEnemies().some((o) => hasTrait(o, 'shard'))) out.push('<span title="Shielded by Portal Shards: half damage">🔷🛡</span>');
    if (e.resist) out.push(`<span class="tagres" title="Resists ${e.resist.join('/')}">res:${e.resist.map((t) => (t === 'phys' ? '⚔️' : '✨')).join('')}</span>`);
    if (e.weak) out.push(`<span class="tagweak" title="Weak to ${e.weak.join('/')}">weak:${e.weak.map((t) => (t === 'phys' ? '⚔️' : '✨')).join('')}</span>`);
    return out.join(' ');
  }

  function fighterCard(a, o) {
    const pct = Math.max(0, (a.hp / a.maxHp) * 100);
    return `
      <div class="fighter ${o.cls || ''}" id="${o.id}" ${o.uid ? `data-uid="${o.uid}"` : ''}>
        ${o.badge || ''}
        <div class="f-icon">${o.icon}</div>
        <div class="f-name">${o.name}</div>
        <div class="bar hp ${o.barCls || ''}"><div style="width:${pct}%"></div><span>${Math.max(0, a.hp)}/${a.maxHp}</span></div>
        <div class="f-meta">${o.meta}</div>
        <div class="f-status">${o.status || ''}</div>
        ${o.intent ? `<div class="f-intent">${o.intent}</div>` : ''}
        ${o.say ? `<div class="speech">${o.say}</div>` : ''}
      </div>`;
  }

  function renderBattle() {
    if (!battle) return;
    const t = currentTarget();
    document.getElementById('enemySide').innerHTML = battle.enemies.map((e) => {
      const dead = e.hp <= 0;
      return fighterCard(e, {
        id: `e-${e.uid}`, uid: e.uid, icon: e.icon, name: e.name, barCls: 'enemy-hp',
        cls: `enemy ${e.boss ? 'boss' : e.elite ? 'elite' : ''} ${dead ? 'dead' : ''} ${t && t.uid === e.uid ? 'targeted' : ''}`,
        badge: e.boss ? `<span class="badge boss">BOSS${e.form ? ` · FORM ${e.form}/3` : ''}</span>` : e.elite ? '<span class="badge">ELITE</span>' : '',
        meta: `AC ${enemyAC(e)} · hit ${fmt(e.hit)}`,
        status: dead ? (e.fled ? '💨 Fled' : '☠️ Defeated') : statusIcons(e),
        intent: dead ? '' : intentHtml(e),
        say: !dead && e.say ? e.say : '',
      });
    }).join('');

    const b = battle.buffs;
    const pSt = [];
    if (b.dragon > 0) pSt.push(`🐲${b.dragon}`);
    if (b.barrier > 0) pSt.push(`🔰${b.barrier}`);
    if (b.clones > 0) pSt.push(`👥${b.clones}`);
    if (b.spirit > 0) pSt.push(`👻${b.spirit}`);
    if (b.void > 0) pSt.push(`🌫️${b.void}`);
    if (b.aegis > 0) pSt.push(`🛡️✨${b.aegis}`);
    if (b.smoke > 0) pSt.push('💨');
    if (b.pshield > 0) pSt.push('🔵');
    if (b.fortress > 0) pSt.push(`🔰+4 ${b.fortress}`);
    if (b.ironbody) pSt.push('👊 Iron Body');
    if (b.vamp > 0) pSt.push(`🦇${b.vamp}`);
    if (b.rage > 0) pSt.push(`😡${b.rage}`);
    if (b.mirror > 0) pSt.push(`🪞${b.mirror}`);
    if (b.phoenix > 0) pSt.push('🔥🪶');
    if (battle.skeletons) pSt.push(`💀×${battle.skeletons}`);
    if (b.limit > 0) pSt.push('💥');
    if (b.riposte) pSt.push('↩️ Riposte');
    if (b.bulwark) pSt.push('🛡 Bulwark');
    if (battle.defending) pSt.push('🛡 Defending');
    document.getElementById('partySide').innerHTML = fighterCard(P, {
      id: 'ally-p', icon: avatarHtml(P.avatar), name: `${esc(P.name)} <span class="badge">Lv ${P.level}</span>`, cls: 'ally you',
      meta: `AC ${playerAC()} · ${P.weapon.icon} ${P.skill.icon}`, status: pSt.join(' '),
    }) + P.party.map((c, i) => fighterCard(c, {
      id: `ally-${i}`, icon: c.icon, name: c.name, cls: `ally ${c.hp <= 0 ? 'dead' : ''}`,
      meta: `AC ${allyAC(c)} · ${c.ability.name}`, status: c.hp <= 0 ? '💤 Down' : (b.barrier > 0 ? '🔰' : ''),
    })).join('');

    document.getElementById('targetHint').innerHTML = t ? `🎯 Target: <b>${t.name}</b> <span class="dim">(click an enemy to change · press I for inventory)</span>` : '';
    const mf = maxFp();
    document.getElementById('focusBar').innerHTML = `<span class="fp-label">⚡ Focus</span>${Array.from({ length: mf }, (_, i) => `<span class="pip ${i < battle.fp ? 'on' : ''}"></span>`).join('')}<span class="dim">${battle.fp}/${mf} · Attack +1 · Defend +${2 + (P.flags.defendBonus ? 2 : 0)} · +${1 + P.flags.fpRegen}/turn</span>`;

    const lock = battle.busy || battle.over;
    const w = P.weapon;
    const sk = P.skill;
    const nAtk = w.attacks + P.flags.extraAttacks;
    document.getElementById('actions').innerHTML = `
      <button class="btn act" id="a-attack" ${lock ? 'disabled' : ''}>${w.icon} Attack${nAtk > 1 ? ` ×${nAtk}` : ''}<small>${w.dice[0]}d${w.dice[1]} ${fmt(wMod() + lvBonus() + P.flags.weaponDmg)} · +1⚡</small></button>
      ${w.arts.map((a, i) => { const spent = a.oncePerBattle && battle.usedArts && battle.usedArts.includes(a.id); return `<button class="btn act art" id="a-art${i}" title="${esc(a.desc)}" ${lock || spent || battle.fp < artCost(a) ? 'disabled' : ''}>✨ ${a.name}${a.aoe ? ' <span class="aoe">AoE</span>' : ''}<small>⚡${artCost(a)} · ${spent ? 'used this battle' : esc(a.desc.split('.')[0])}</small></button>`; }).join('')}
      ${sk.type === 'active'
        ? `<button class="btn act op${P.skill.rank === 'EX' ? ' ex-live' : P.skill.rank === 'SSS' ? ' sss-live' : ''}" id="a-skill" title="${esc(stripTags(sk.desc))}" ${lock || battle.cd.skill > 0 ? 'disabled' : ''}>${sk.icon} ${sk.name}${P.skillLevel > 1 ? ` ${stars(P.skillLevel)}` : ''}<small>${battle.cd.skill > 0 ? `ready in ${battle.cd.skill}` : 'READY'}</small></button>`
        : `<button class="btn act op${P.skill.rank === 'EX' ? ' ex-live' : P.skill.rank === 'SSS' ? ' sss-live' : ''}" title="${esc(stripTags(sk.desc))}" disabled>${sk.icon} ${sk.name}<small>passive · always on</small></button>`}
      <button class="btn act" id="a-defend" ${lock ? 'disabled' : ''}>🛡 Defend<small>+5 AC, heal, +${2 + (P.flags.defendBonus ? 2 : 0)}⚡</small></button>
      <button class="btn act" id="a-potion" ${lock || P.potions <= 0 ? 'disabled' : ''}>🧪 Potion (${isMythic() ? '∞' : P.potions})<small>${P.flags.fullPotions ? 'full heal' : 'heal 3d8+6'}</small></button>`;
    document.getElementById('techActions').innerHTML = P.techniques.map((id, i) => {
      const tq = TECH[id];
      const cd = battle.tcd[id] || 0;
      return `<button class="btn act tech kind-${tq.kind} tier-b-${tq.tier}" id="a-tech${i}" title="${esc(tq.desc)}" ${lock || cd > 0 || battle.fp < techCost(tq) ? 'disabled' : ''}>${tq.icon} ${tq.name}${techLevel(id) > 1 ? ` ${stars(techLevel(id))}` : ''}<small>⚡${techCost(tq)} · ${cd > 0 ? `ready in ${cd}` : `cd ${techCdOf(tq)}`}</small></button>`;
    }).join('');
    on('a-attack', () => act(actAttack));
    w.arts.forEach((a, i) => on(`a-art${i}`, () => act(() => actArt(a))));
    P.techniques.forEach((id, i) => on(`a-tech${i}`, () => act(() => actTech(TECH[id]))));
    on('a-skill', () => act(actSkill));
    on('a-defend', () => act(actDefend));
    on('a-potion', () => act(actPotion));
    document.querySelectorAll('#enemySide .fighter').forEach((el) => el.addEventListener('click', () => {
      const e = battle.enemies.find((x) => x.uid === +el.dataset.uid);
      if (e && e.hp > 0) { battle.target = e.uid; renderBattle(); }
    }));
    const fx = fxQueue; fxQueue = [];
    fx.forEach(([sel, cls]) => applyFx(sel, cls));
    renderHud();
  }

  /* ------------------------------ Status effects ---------------------------- */
  function addPoison(e, n) { if (!e || e.hp <= 0) return; if (hasTrait(e, 'construct')) { log(`⚙️ ${e.name} is a construct: poison does nothing.`); return; } e.status.poison = (e.status.poison || 0) + n; log(`☠️ ${e.name} is poisoned (${e.status.poison} stacks).`); }
  function addBurn(e, turns, dice) {
    if (!e || e.hp <= 0 || hasTrait(e, 'construct')) return;
    const cur = e.status.burn;
    e.status.burn = { turns: Math.max(cur ? cur.turns : 0, turns), dice: cur && cur.dice[0] * cur.dice[1] > dice[0] * dice[1] ? cur.dice : dice };
  }
  function controlEnemy(e, key, t, label) {
    if (!e || e.hp <= 0) return false;
    if (e.boss && e.status.stunImmune > 0) { log(`🛡 ${e.name} shrugs it off! (resists control for ${e.status.stunImmune} more turns)`); return false; }
    e.status[key] = Math.max(e.status[key] || 0, t);
    if (e.boss) e.status.stunImmune = 3;
    log(`${label} ${e.name} will lose its next move!`);
    return true;
  }
  const stunEnemy = (e, t) => controlEnemy(e, 'stun', t, '💫');
  const freezeEnemy = (e, t) => controlEnemy(e, 'frozen', t, '❄️');
  function setTimed(e, key, t, text) { if (!e || e.hp <= 0) return; e.status[key] = Math.max(e.status[key] || 0, t); log(text); }

  /* ------------------ Battle API passed to skills/techniques ---------------- */
  const pw = () => (battle && battle.powerMult ? battle.powerMult : 1);
  const B = {
    get player() { return P; },
    get target() { return currentTarget(); },
    get enemies() { return aliveEnemies(); },
    get allies() { return allies(); },
    get level() { return P.skillLevel; },
    get power() { return pw(); },
    get lvBonus() { return lvBonus(); },
    get ac() { return playerAC(); },
    flanking: (t) => !(t && t.intent && t.intent.target && isP(t.intent.target)) || !!battle.buffs.bulwark,
    resetCooldowns: (except) => { for (const k of Object.keys(battle.tcd)) if (k !== except) battle.tcd[k] = 0; battle.cd.skill = 0; },
    roll,
    mod: (s) => mod(s),
    log: (h) => log(h, 'skill'),
    hit: (e, n, label, opts = {}) => (e ? damageEnemy(e, n, label, { ...opts, mult: (opts.mult || 1) * pw() }) : 0),
    hitAll: (fn, label, opts = {}) => {
      const list = aliveEnemies();
      if (list.length > 1) log(`🌐 <b>${label}</b> hits <b>ALL</b> enemies!`, 'skill');
      list.forEach((e) => damageEnemy(e, typeof fn === 'function' ? fn(e) : fn, label, { ...opts, mult: (opts.mult || 1) * pw() }));
    },
    heal: (a, n, label) => healAlly(a, n * pw(), label),
    healAll: (n, label, opts = {}) => {
      if (opts.revive) P.party.forEach((c) => { if (c.hp <= 0) { c.hp = 1; log(`✨ ${c.icon} ${c.name} is revived!`); } });
      allies().forEach((a) => healAlly(a, n * pw(), label));
    },
    lowestAlly: () => allies().slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0],
    reviveOne: (pct) => {
      const c = P.party.find((x) => x.hp <= 0);
      if (!c) return false;
      c.hp = Math.ceil(c.maxHp * pct); log(`🕊️ ${c.icon} ${c.name} is revived!`, 'good'); return true;
    },
    rally: (n) => { battle.allyDmgBonus = (battle.allyDmgBonus || 0) + n; },
    selfDamage: (n) => { P.hp = Math.max(1, P.hp - n); log(`🩸 You pay <span class="bad">${n}</span> HP.`); },
    buff: (k, t) => { battle.buffs[k] = t; },
    check: (stat, dc) => { const r = skillCheck(stat, dc); log(r.text); return r.ok; },
    flee: (e) => { log(`😱 <b>${e.name}</b> flees in absolute terror!`, 'good'); e.hp = 0; e.fled = true; },
    poison: (e, n) => addPoison(e, n),
    burn: (e, t, dice) => { addBurn(e, t, dice); },
    stun: (e, t) => stunEnemy(e, t),
    freeze: (e, t) => freezeEnemy(e, t),
    vuln: (e, t) => setTimed(e, 'vuln', t, `🎯 ${e && e.name} is <b>Vulnerable</b> (+50% damage taken)!`),
    weaken: (e, t) => setTimed(e, 'weak', t, `🥀 ${e && e.name} is <b>Weakened</b>!`),
    focus: (n) => addFp(n),
    strike: (e, opts) => weaponStrike(e, opts),
    companionsAct: (mult) => {
      const alive = P.party.filter((c) => c.hp > 0);
      if (!alive.length) { log('📯 No one to command… so you do it yourself!', 'skill'); weaponStrike(currentTarget(), { label: 'Command Strike' }); weaponStrike(currentTarget(), { label: 'Command Strike' }); return; }
      log('📯 <b>"EVERYONE, NOW!"</b>', 'skill');
      alive.forEach((c) => companionAct(c, mult));
    },
  };

  /* ------------------------------ Damage & healing -------------------------- */
  // opts: raw (true damage), type ('phys'|'magic'), ally (from a companion), dot, noLifesteal, mult
  function damageEnemy(e, amount, label, opts = {}) {
    if (!e || e.hp <= 0) return 0;
    const type = opts.raw ? 'true' : (opts.type || 'magic');
    const fromPlayer = !opts.ally && !opts.dot && !opts.noLifesteal;
    let dmg = Math.max(1, amount);
    const notes = [];
    if (type !== 'true') {
      if (!opts.ally && !opts.dot) {
        if (P.flags.berserk) {
          const missing = 1 - P.hp / P.maxHp;
          if (missing > 0.05) { const m = 1 + missing; dmg *= m; notes.push(`berserk ×${m.toFixed(1)}`); }
        }
        if (P.flags.godslayer && (e.elite || e.boss)) { dmg *= P.flags.godslayer; notes.push(`godslayer ×${P.flags.godslayer}`); }
        if (type === 'magic' && P.flags.magicMult > 1) dmg *= P.flags.magicMult;
        if (type === 'magic' && P.weapon.magicBoost) dmg *= 1 + P.weapon.magicBoost;
        if (battle.buffs.rage > 0) { dmg *= 1.6; notes.push('rage ×1.6'); }
      }
      if (e.resist && e.resist.includes(type)) { dmg *= 0.5; notes.push('resisted ×0.5'); }
      if (e.weak && e.weak.includes(type)) { dmg *= P.flags.weakMult; notes.push(`<span class="good">weakness ×${P.flags.weakMult}</span>`); }
      if (e.status.vuln > 0) { dmg *= 1.5; notes.push('vulnerable ×1.5'); }
      if (e.status.guard) { dmg *= 0.5; notes.push('guarded ×0.5'); }
      if (hasTrait(e, 'shielded') && aliveEnemies().some((o) => hasTrait(o, 'shard'))) { dmg *= 0.5; notes.push('shard shield ×0.5'); }
    }
    if (opts.mult && opts.mult !== 1) { dmg *= opts.mult; notes.push(`×${+opts.mult.toFixed(2)}`); }
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    log(`💢 <b>${label}</b> → ${e.icon} ${e.name}: <span class="dmg">${dmg}</span>${notes.length ? ` <span class="dim">(${notes.join(', ')})</span>` : ''}`, opts.ally ? 'ally' : opts.dot ? 'dot' : '');
    flash(`#e-${e.uid}`, 'shake');
    const steal = P.flags.lifesteal + (battle.buffs.vamp > 0 ? 0.35 : 0);
    if (steal && fromPlayer && P.hp > 0) {
      const before = P.hp;
      P.hp = Math.min(P.maxHp, P.hp + Math.max(1, Math.floor(dmg * steal)));
      if (P.hp > before) log(`🩸 You drain <span class="heal">${P.hp - before}</span> HP.`);
    }
    if (fromPlayer && type === 'magic' && P.flags.burnOnMagic && e.hp > 0) addBurn(e, 2, [1, 6]);
    onEnemyHpChange(e);
    renderBattle();
    return dmg;
  }

  function onEnemyHpChange(e) {
    if (e.hp <= 0) {
      if (e.deadHandled) return;
      e.deadHandled = true;
      e.hp = 0;
      log(`☠️ ${e.icon} <b>${e.name}</b> is defeated!`, 'good');
      if (hasTrait(e, 'split') && !e.fled) {
        log(`🟢 ${e.name} splits in two!`, 'enemy');
        for (let i = 0; i < 2; i++) { const s = makeEnemy(e.split); battle.enemies.push(s); battle.all.push(s); planIntent(s); }
      }
      if (hasTrait(e, 'shard') && !aliveEnemies().some((o) => hasTrait(o, 'shard'))) log('🔷💥 The last shard shatters! <b>Anderlan\'s shield is down!</b>', 'op');
      if (hasTrait(e, 'twin')) {
        aliveEnemies().filter((o) => hasTrait(o, 'twin')).forEach((o) => {
          o.dmgBonus += 5; o.hp = Math.min(o.maxHp, o.hp + Math.round(o.maxHp * 0.25));
          log(`😡 <b>${o.name}</b> howls for its twin! (+5 damage, heals 25%)`, 'enemy');
        });
      }
      if (P.flags.harvest && battle) { healAlly(P, Math.ceil(P.maxHp * 0.12), '🌾 Harvest'); addFp(2); }
      if (P.flags.necro && !e.fled && battle.skeletons < 3) { battle.skeletons++; log('💀 The fallen foe rises as YOUR skeleton!', 'op'); }
      return;
    }
    const ratio = e.hp / e.maxHp;
    if (hasTrait(e, 'enrage') && !e.enraged && ratio <= 0.5) { e.enraged = true; e.dmgBonus += 4; log(`😡 <b>${e.name}</b> becomes ENRAGED! (+4 damage)`, 'enemy'); }
    if (e.phase && !e.phased && ratio <= e.phase.at) {
      e.phased = true;
      log(e.phase.text, 'enemy');
      e.phase.summon.forEach((id) => {
        const s = makeEnemy(id);
        s.name = `Summoned ${s.name}`;
        battle.enemies.push(s); battle.all.push(s);
        planIntent(s);
      });
    }
    (e.lines || []).filter((l) => l.at < 1 && ratio <= l.at && !e.said.includes(l.at)).slice(-1).forEach((l) => {
      e.lines.filter((x) => x.at >= l.at && x.at < 1).forEach((x) => { if (!e.said.includes(x.at)) e.said.push(x.at); });
      bossSay(e, l);
    });
  }

  function healAlly(a, n, label) {
    if (!a || (a.hp <= 0 && !isP(a))) return;
    const before = a.hp;
    a.hp = Math.min(a.maxHp, a.hp + Math.round(n));
    if (a.hp > before) log(`💚 ${label}: ${isP(a) ? 'you' : a.name} <span class="heal">+${a.hp - before} HP</span>`);
    flash(isP(a) ? '#ally-p' : `#ally-${P.party.indexOf(a)}`, 'glow');
  }

  /* ------------------------------ Player actions ---------------------------- */
  // Returns true if the strike landed.
  // opts: forceCrit, diceMult, label, dmgMult, autoHit, pierceGuard, trueDamage, noPierce
  function weaponStrike(target, { forceCrit = false, diceMult = 1, label = 'Attack', dmgMult = 1, autoHit = false, pierceGuard = false, trueDamage = false, noPierce = false } = {}) {
    const w = P.weapon;
    const e = target && target.hp > 0 ? target : currentTarget();
    if (!e) return false;
    const melee = !w.ranged;
    if (!autoHit && !forceCrit) {
      if (melee && hasTrait(e, 'flying') && Math.random() < 0.3) { log(`🪽 ${e.name} flutters out of reach! (${label} misses)`); return false; }
      if (hasTrait(e, 'evasive') && Math.random() < 0.25) { log(`💨 ${e.name} sidesteps! (${label} misses)`); return false; }
    }
    const limit = battle.buffs.limit > 0;
    const critRange = 20 - w.critBonus - P.flags.critBonus - (P.stats.LUK >= 16 ? 1 : 0);
    let crit = forceCrit || limit;
    let rollText = '';
    if (!crit) {
      const r = d20(!!P.flags.advantage);
      const bonus = wMod() + prof() + w.hitBonus + P.flags.hitBonus;
      const total = r.value + bonus;
      crit = r.value >= critRange;
      const hits = autoHit || crit || (r.value !== 1 && total >= enemyAC(e));
      rollText = autoHit && !crit ? '<span class="dim">(never misses)</span>' : `${r.text} ${fmt(bonus)} = <b>${total}</b> vs AC ${enemyAC(e)}`;
      if (!hits) { log(`${label} → ${e.name}: ${rollText}: <span class="miss">Miss!</span>`); return false; }
    }
    const critMult = crit ? (w.critMult || 2) : 1;
    let dmg = roll(Math.max(1, Math.round(w.dice[0] * diceMult * critMult)), w.dice[1]) + wMod() + lvBonus() + P.flags.weaponDmg;
    if (P.flags.bonusDice) dmg += roll(P.flags.bonusDice, 8);
    if (P.flags.elemental) dmg += roll(1, 6);
    if (battle.buffs.dragon > 0) dmg += 6;
    if (P.flags.combo) { dmg += 3 * battle.combo; battle.combo++; }
    const holyHit = w.holy && hasTrait(e, 'undead');
    if (holyHit) dmg *= 2;
    if (limit) { dmg *= 3; battle.buffs.limit = 0; }
    if (battle.buffs.kaiju > 0) dmg *= 1.8;
    const riposted = melee && e.status.riposte;
    log(`${label} → ${e.name}: ${rollText ? `${rollText}: ` : ''}${crit ? '<span class="crit">CRITICAL HIT!</span>' : '<span class="good">Hit!</span>'}${limit ? ' <span class="crit">💥 LIMIT BREAK ×3</span>' : ''}${P.flags.combo && battle.combo > 1 ? ` <span class="good">🔗 combo ×${battle.combo}</span>` : ''}${holyHit ? ' <span class="good">✝️ holy ×2</span>' : ''}`);
    if (crit && isGod() && Math.random() < 0.2) log(`${godMark()} ${godText('crit')}`, isMythic() ? 'mythic-log' : 'god-log');
    const guardBack = pierceGuard && e.status.guard;
    if (guardBack) e.status.guard = 0;
    const dealt = damageEnemy(e, dmg * pw(), label, { type: w.dmgType, mult: dmgMult * (riposted ? 0.5 : 1), raw: trueDamage });
    if (crit && w.critHeal && dealt > 0) healAlly(P, Math.ceil(dealt * w.critHeal), `${w.icon} Crimson moon`);
    if (guardBack && e.hp > 0) e.status.guard = 1;
    if (P.flags.poisonOnHit && e.hp > 0) addPoison(e, P.flags.poisonOnHit);
    if (P.flags.burnOnHit && e.hp > 0) addBurn(e, 2, [1, 8]);
    if (P.flags.freezeChance && e.hp > 0 && !e.boss && !e.elite && Math.random() < P.flags.freezeChance) freezeEnemy(e, 1);
    const others = () => aliveEnemies().filter((o) => o !== e);
    if ((w.pierce || w.splash) && !noPierce && others().length) {
      const o = pick(others());
      damageEnemy(o, w.pierce ? Math.ceil(dmg / 2) : roll(w.dice[0], w.dice[1]) + Math.max(0, wMod()), w.pierce ? '🔱 Pierce' : '✨ Arcane splash', { type: w.dmgType, noLifesteal: true });
    }
    if (P.flags.elemental && others().length) damageEnemy(pick(others()), roll(1, 6), '⚡ Chain Lightning', { noLifesteal: true });
    if (battle.buffs.dragon > 0) others().forEach((o) => damageEnemy(o, roll(1, 8), '🐲 Dragon fire', { noLifesteal: true }));
    if (battle.buffs.kaiju > 0) others().forEach((o) => damageEnemy(o, Math.ceil(dmg / 2), '🦖 Stomp', { type: 'phys', noLifesteal: true }));
    if (riposted && e.hp > 0) enemyCounter(e, P);
    return true;
  }

  function enemyCounter(e, a) {
    log(`↩️ <b>${e.name}</b> parries and counters!`, 'enemy');
    hurtAlly(a, Math.round((rollD(e.dmg) + e.dmgBonus) * e.dmgScale), { attacker: e, noRetaliate: true });
  }

  function actAttack() {
    const n = P.weapon.attacks + P.flags.extraAttacks;
    for (let i = 0; i < n; i++) {
      if (!aliveEnemies().length) break;
      weaponStrike(currentTarget(), { label: n > 1 ? `Attack ${i + 1}` : 'Attack' });
    }
    addFp(1);
  }

  function actArt(a) {
    if (battle.fp < artCost(a)) return;
    battle.usedArts = battle.usedArts || [];
    if (a.oncePerBattle) { if (battle.usedArts.includes(a.id)) return; battle.usedArts.push(a.id); }
    addFp(-artCost(a));
    log(`✨ <b>${a.name}!</b>`, 'skill');
    a.use(B);
  }

  function actTech(t) {
    const cost = techCost(t);
    if (battle.fp < cost || (battle.tcd[t.id] || 0) > 0) return;
    addFp(-cost);
    battle.tcd[t.id] = techCdOf(t) + 1;
    log(`${t.icon} <b>${t.name}</b>${techLevel(t.id) > 1 ? ` ${stars(techLevel(t.id))}` : ''}!`, 'skill');
    battle.powerMult = techPower(t.id);
    try {
      t.use(B);
      if (P.flags.doubleCast && Math.random() < P.flags.doubleCast && aliveEnemies().length) { log(`♊ <b>Double Cast!</b> ${t.name} triggers again!`, 'op'); t.use(B); }
    } finally { battle.powerMult = 0; }
  }

  function actSkill() {
    const s = P.skill;
    battle.cd.skill = skillCd() + 1;
    log(`${s.icon} <b>${s.name}</b>${P.skillLevel > 1 ? ` ${stars(P.skillLevel)}` : ''} activates!`, 'op');
    if (isGod() && Math.random() < 0.45) log(`${godMark()} ${godText('skillCast')}`, isMythic() ? 'mythic-log' : 'god-log');
    flash('#ally-p', 'glow');
    battle.powerMult = skillPower();
    try { s.use(B); } finally { battle.powerMult = 0; }
    if (P.flags.echo && Math.random() < P.flags.echo) { battle.cd.skill = 0; log('📗 The Echo Grimoire flutters, and your skill is ready again!', 'op'); }
  }

  function actDefend() {
    battle.defending = true;
    addFp(2 + (P.flags.defendBonus ? 2 : 0));
    log('🛡 You raise your guard (+5 AC this round, half damage from area attacks).');
    healAlly(P, (roll(1, 6) + P.level) * (P.flags.defendBonus ? 2 : 1), 'Catch your breath');
  }

  function actPotion() {
    if (!isMythic()) P.potions--;
    if (isGod()) log(`${godMark()} ${godText('potion')}`, isMythic() ? 'mythic-log' : 'god-log');
    const n = P.flags.fullPotions ? P.maxHp : Math.round((roll(3, 8) + 6) * P.flags.potionBoost);
    healAlly(P, n, 'Potion');
    if (P.flags.potionParty) P.party.forEach((c) => { if (c.hp > 0) healAlly(c, Math.ceil(Math.min(n, P.maxHp) / 2), 'Grandma\'s Teacup'); });
  }

  async function act(fn) {
    if (!battle || battle.busy || battle.over) return;
    battle.busy = true;
    battle.combo = 0;
    fn();
    renderBattle();
    if (await checkBattleEnd()) return;
    if (await companionsTurn()) return;
    await sleep(300);
    if (await enemiesTurn()) return;
    await sleep(300);
    beginPlayerTurn();
  }

  function beginPlayerTurn() {
    battle.turn++;
    battle.defending = false;
    battle.buffs.riposte = 0;
    battle.buffs.riposteAc = 0;
    battle.buffs.bulwark = 0;
    battle.buffs.ironbody = 0;
    for (const k of ['vamp', 'rage', 'kaiju']) if (battle.buffs[k] > 0 && battle.turn > 1) battle.buffs[k]--;
    battle.busy = false;
    if (battle.turn > 1) addFp(1 + P.flags.fpRegen + (P.weapon.fpRegen || 0));
    if (battle.cd.skill > 0) battle.cd.skill--;
    for (const k of Object.keys(battle.tcd)) if (battle.tcd[k] > 0) battle.tcd[k]--;
    if (battle.buffs.dragon > 0 && battle.turn > 1) battle.buffs.dragon--;
    log(`<span class="turn">— Turn ${battle.turn} —</span>`);
    if (P.flags.regen && P.hp < P.maxHp) healAlly(P, Math.ceil(P.maxHp * P.flags.regen), 'Regeneration');
    if (P.flags.partyRegen) allies().forEach((a) => { if (a.hp < a.maxHp) healAlly(a, Math.ceil(a.maxHp * P.flags.partyRegen), 'Party regen'); });
    P.party.forEach((c) => { if (c.hp > 0 && c.ability.type === 'regen' && c.hp < c.maxHp) healAlly(c, Math.ceil(c.maxHp * c.ability.pct), `${c.icon} Jiggle`); });
    if (P.flags.thunder && aliveEnemies().length) B.hitAll(() => roll(P.flags.thunder, 6), '🌩️ Thunder Orb', { noLifesteal: true });
    if (battle.buffs.clones > 0) {
      battle.buffs.clones--;
      for (let i = 0; i < 3; i++) { const e = pick(aliveEnemies()); if (e) damageEnemy(e, roll(2, 8) + lvBonus(), '👥 Clone', { noLifesteal: true, type: 'phys' }); }
    }
    if (battle.buffs.spirit > 0 && aliveEnemies().length) {
      battle.buffs.spirit--;
      damageEnemy(currentTarget(), roll(3, 10) * skillPower(), '👻 Past Hero', { noLifesteal: true, type: 'phys' });
    }
    for (let i = 0; i < battle.skeletons; i++) { const e = pick(aliveEnemies()); if (e) damageEnemy(e, roll(2, 6), '💀 Skeleton', { ally: true, type: 'phys' }); }
    aliveEnemies().forEach(planIntent);
    renderBattle();
    checkBattleEnd();
  }

  /* ------------------------------ Companion AI ------------------------------ */
  async function companionsTurn() {
    for (const c of P.party) {
      if (c.hp <= 0 || !aliveEnemies().length) continue;
      await sleep(260);
      companionAct(c);
      renderBattle();
      if (await checkBattleEnd()) return true;
    }
    return false;
  }

  function companionAct(c, mult = 1) {
    const ab = c.ability;
    const bonus = lvBonus() + P.flags.allyDmg + (battle.allyDmgBonus || 0);
    c.cd = (c.cd || 0) + 1;
    if (ab.fp) { addFp(ab.fp); log(`${c.icon} ${c.name} channels mana into you (+${ab.fp}⚡).`, 'ally'); }
    if (ab.type === 'heal') {
      const hurt = allies().filter((a) => a.hp / a.maxHp < 0.6).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) { log(`${c.icon} ${c.name} casts <b>${ab.name}</b>.`, 'ally'); healAlly(hurt, rollD(ab.dmg) + P.level, ab.name); return; }
    }
    if (ab.type === 'aoe' && c.cd >= ab.every) {
      c.cd = 0;
      log(`${c.icon} ${c.name} unleashes <b>${ab.name}</b>!`, 'ally');
      aliveEnemies().slice().forEach((e) => {
        damageEnemy(e, rollD(ab.dmg) + bonus, ab.name, { ally: true, type: c.dmgType, mult });
        if (ab.burn && e.hp > 0) addBurn(e, 2, [1, 6]);
      });
      if (ab.healPct) allies().forEach((a) => healAlly(a, Math.ceil(a.maxHp * ab.healPct), ab.name));
      return;
    }
    if (ab.type === 'hex' && c.cd >= ab.every) {
      c.cd = 0;
      const t = currentTarget();
      log(`${c.icon} ${c.name} casts <b>${ab.name}</b> on ${t.name}! Hee hee!`, 'ally');
      setTimed(t, 'weak', 2, `🥀 ${t.name} is <b>Weakened</b>!`); setTimed(t, 'vuln', 2, `🎯 ${t.name} is <b>Vulnerable</b>!`);
      return;
    }
    if (ab.type === 'feast' && c.cd >= ab.every) {
      c.cd = 0;
      log(`${c.icon} ${c.name} serves the <b>${ab.name}</b>! Itadakimasu!`, 'ally');
      allies().forEach((a) => healAlly(a, Math.ceil(a.maxHp * 0.2), 'Bento'));
      return;
    }
    if (ab.type === 'song') {
      log(`${c.icon} ${c.name} plays the <b>${ab.name}</b> ♪ (+1⚡)`, 'ally');
      allies().forEach((a) => { if (a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + rollD(ab.dmg)); });
      addFp(1);
    }
    if (ab.type === 'inspire') { addFp(1); log(`${c.icon} ${c.name}: "Bend your knees!" (+1⚡)`, 'ally'); }
    const n = c.attacks || 1;
    for (let i = 0; i < n; i++) {
      const foes = aliveEnemies();
      if (!foes.length || c.hp <= 0) return;
      const t = ab.type === 'execute' ? foes.slice().sort((a, b) => a.hp - b.hp)[0] : currentTarget() || pick(foes);
      const melee = !c.ranged;
      if (melee && hasTrait(t, 'flying') && Math.random() < 0.3) { log(`${c.icon} ${c.name} swings at ${t.name}, which flutters away.`, 'ally'); continue; }
      if (hasTrait(t, 'evasive') && Math.random() < 0.25) { log(`${c.icon} ${c.name}'s attack is sidestepped by ${t.name}.`, 'ally'); continue; }
      const r = rand(20);
      const hitB = c.hit + lvBonus() + P.flags.allyHit;
      const total = r + hitB;
      const crit = r >= (c.crit || 20);
      if (!crit && (r === 1 || total < enemyAC(t))) { log(`${c.icon} ${c.name} → ${t.name}: ${dieTag(r)} ${fmt(hitB)} = ${total}: <span class="miss">Miss</span>`, 'ally'); continue; }
      const riposted = melee && t.status.riposte;
      const dmg = roll(c.dmg[0] * (crit ? 2 : 1), c.dmg[1]) + c.dmg[2] + bonus;
      const dealt = damageEnemy(t, dmg, `${c.icon} ${c.name}${crit ? ' <span class="crit">CRIT</span>' : ''}`, { ally: true, type: c.dmgType, mult: mult * (riposted ? 0.5 : 1) });
      if (ab.type === 'execute' && t.hp > 0) addPoison(t, 2);
      if (ab.type === 'drain' && dealt > 0) healAlly(c, dealt, `${c.icon} Crimson Kiss`);
      if (ab.type === 'steal' && Math.random() < 0.35) { const g = roll(1, 6) + 2; P.gold += g; log(`🐾 ${c.name} pockets <b>${g} gold</b> mid-fight, nya.`, 'ally'); }
      if (riposted && t.hp > 0) enemyCounter(t, c);
    }
  }

  /* ------------------------------- Enemy turns ------------------------------ */
  async function enemiesTurn() {
    for (const e of battle.enemies.slice()) {
      if (e.hp <= 0) continue;
      await sleep(320);
      enemyAct(e);
      renderBattle();
      if (await checkBattleEnd()) return true;
    }
    for (const k of ['barrier', 'void', 'aegis', 'smoke', 'pshield', 'fortress', 'mirror']) if (battle.buffs[k] > 0) battle.buffs[k]--;
    renderBattle();
    return false;
  }

  function enemyAct(e) {
    if (e.status.poison > 0) { damageEnemy(e, e.status.poison, '☠️ Poison', { raw: true, dot: true }); e.status.poison--; }
    if (e.hp > 0 && e.status.burn) {
      damageEnemy(e, rollD(e.status.burn.dice), '🔥 Burn', { raw: true, dot: true });
      if (e.status.burn && --e.status.burn.turns <= 0) delete e.status.burn;
    }
    if (e.hp <= 0) return;
    if (hasTrait(e, 'regen') && e.hp < e.maxHp) { const n = Math.ceil(e.maxHp * 0.08); e.hp = Math.min(e.maxHp, e.hp + n); log(`🌿 ${e.name} regenerates <span class="heal">${n}</span>.`, 'enemy'); }
    e.status.guard = 0; e.status.riposte = 0;
    const tick = () => { ['vuln', 'weak', 'stunImmune'].forEach((k) => { if (e.status[k] > 0) e.status[k]--; }); };
    if (e.status.frozen > 0) { e.status.frozen--; log(`❄️ ${e.name} is frozen solid and loses its turn.`); tick(); return; }
    if (e.status.stun > 0) { e.status.stun--; log(`💫 ${e.name} is stunned and loses its turn.`); tick(); return; }
    e.turns++;
    const it = e.intent || { type: 'attack', move: { type: 'attack' } };
    e.lastMove = it.type;
    e.intent = null;
    switch (it.type) {
      case 'special': enemySpecial(e); break;
      case 'heavy': enemyAttack(e, it.target, { heavy: true }); break;
      case 'siphon': enemyAttack(e, it.target, { siphon: true }); break;
      case 'guard': e.status.guard = 1; log(`🛡 ${e.name} raises its guard (+4 AC, half damage until its next turn).`, 'enemy'); break;
      case 'stance': e.status.riposte = 1; log(`↩️ ${e.name} takes a riposte stance. Melee attacks will be countered!`, 'enemy'); break;
      case 'heal': {
        const tgt = aliveEnemies().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const n = rollD(it.move.dmg || [2, 6, 2]);
        tgt.hp = Math.min(tgt.maxHp, tgt.hp + n);
        log(`💚 ${e.name} heals ${tgt === e ? 'itself' : tgt.name} for <span class="heal">${n}</span>.`, 'enemy');
        flash(`#e-${tgt.uid}`, 'glow');
        break;
      }
      case 'buff': {
        const amt = it.move.amount || 2;
        aliveEnemies().forEach((o) => { o.dmgBonus += amt; });
        log(`📯 ${e.name} rallies its side. All enemies deal <b>+${amt}</b> damage!`, 'enemy');
        break;
      }
      case 'empower': {
        const boss = aliveEnemies().find((o) => o.boss);
        if (boss) { const n = rollD(it.move.dmg); boss.hp = Math.min(boss.maxHp, boss.hp + n); log(`🔷 ${e.name} pulses. ${boss.name} regains <span class="heal">${n}</span> HP.`, 'enemy'); flash(`#e-${boss.uid}`, 'glow'); }
        break;
      }
      default: {
        const n = e.attacks || 1;
        for (let i = 0; i < n && P.hp > 0; i++) enemyAttack(e, i === 0 ? it.target : null, {});
      }
    }
    tick();
  }

  function enemyAttack(e, target, { heavy = false, siphon = false } = {}) {
    let a = target && target.hp > 0 && (isP(target) || P.party.includes(target)) ? target : pickAllyTarget();
    if (battle.buffs.bulwark) a = P;
    const hitB = e.hit - (heavy ? 2 : 0) - (e.status.weak ? 2 : 0) - (isP(a) ? (P.flags.foresight ? 4 : 0) + P.flags.enemyHitMalus : 0);
    const r = d20(false);
    const total = r.value + hitB;
    const crit = r.value === 20;
    const ac = allyAC(a);
    let hits = crit || (r.value !== 1 && total >= ac);
    const verb = heavy ? '💥 HEAVY' : siphon ? '🩸 Siphon' : '';
    const line = `${e.icon} ${e.name} ${verb} → ${isP(a) ? 'you' : `${a.icon} ${a.name}`}: ${r.text} ${fmt(hitB)} = <b>${total}</b> vs AC ${ac}`;
    if (hits && battle.buffs.smoke > 0 && Math.random() < 0.5) { hits = false; log(`${line}: 💨 lost in the smoke!`, 'enemy'); }
    else if (!hits) log(`${line}: <span class="miss">Miss!</span>`, 'enemy');
    else {
      log(`${line}: ${crit ? '<span class="crit">CRITICAL!</span>' : '<span class="bad">Hit!</span>'}`, 'enemy');
      let dmg = roll(e.dmg[0] * (crit ? 2 : 1) * (heavy ? 2 : 1), e.dmg[1]) + e.dmg[2] + e.dmgBonus + packBonus(e);
      dmg *= e.dmgScale;
      if (e.status.weak) dmg *= 0.6;
      const dealt = hurtAlly(a, Math.max(1, Math.round(dmg)), { attacker: e });
      if (siphon && dealt > 0 && e.hp > 0) { e.hp = Math.min(e.maxHp, e.hp + dealt); log(`🩸 ${e.name} drinks in <span class="heal">${dealt}</span> HP.`, 'enemy'); }
    }
    if (isP(a) && P.hp > 0 && e.hp > 0 && (battle.buffs.riposte || P.flags.counter)) weaponStrike(e, { label: '↩️ Counter' });
    if (!isP(a) && a.hp > 0 && e.hp > 0 && a.ability.type === 'counter') {
      const bonus = lvBonus() + P.flags.allyDmg + (battle.allyDmgBonus || 0);
      log(`${a.icon} ${a.name} answers with an <b>${a.ability.name}</b>!`, 'ally');
      damageEnemy(e, rollD(a.dmg) + bonus, `${a.icon} ${a.ability.name}`, { ally: true, type: a.dmgType });
    }
  }

  function enemySpecial(e) {
    const sp = e.special;
    log(`🔥 ${e.icon} <b>${e.name}</b> unleashes <b>${sp.name}</b> on your whole party!`, 'enemy');
    flash(`#e-${e.uid}`, 'glow');
    for (const a of allies()) {
      let dmg = (rollD(sp.dmg) + e.dmgBonus) * e.dmgScale;
      if (e.status.weak) dmg *= 0.6;
      if (isP(a) && battle.defending) dmg /= 2;
      hurtAlly(a, Math.max(1, Math.round(dmg)), { unavoidable: true, attacker: e });
      if (P.hp <= 0) return;
    }
    if (sp.drainFocus && battle.fp > 0) { log(`⚡ The blast scatters your concentration. <b>Focus drained</b> (−${battle.fp}).`, 'enemy'); battle.fp = 0; }
  }

  // Returns damage actually dealt.
  function hurtAlly(a, dmg, opts = {}) {
    if (battle.buffs.barrier > 0) { log(`🔰 The barrier absorbs the hit on ${isP(a) ? 'you' : a.name}. <b>0 damage.</b>`); return 0; }
    if (battle.buffs.aegis > 0) dmg = Math.max(1, Math.round(dmg / 2));
    if (!isP(a)) {
      a.hp -= dmg;
      log(`🩹 ${a.icon} ${a.name} takes <span class="bad">${dmg}</span>.`, 'enemy');
      flash(`#ally-${P.party.indexOf(a)}`, 'shake');
      if (a.hp <= 0 && battle.buffs.phoenix > 0) { battle.buffs.phoenix = 0; a.hp = Math.ceil(a.maxHp * 0.5); log(`🔥🪶 Phoenix Ward! ${a.icon} ${a.name} rises again!`, 'op'); return dmg; }
      if (a.hp <= 0) {
        a.hp = 0;
        log(`💤 ${esc(a.lines.down)}`, 'enemy');
        if (P.flags.companionRevive && !battle.urnUsed) { battle.urnUsed = true; a.hp = Math.ceil(a.maxHp * 0.3); log(`⚱️ The Soul Urn glows. ${a.icon} ${a.name} gets back up!`, 'op'); }
      }
      return dmg;
    }
    if (battle.buffs.pshield > 0) { log('🔵 Your Mana Shield absorbs it. <b>0 damage.</b>'); return 0; }
    if (!opts.unavoidable && battle.buffs.void > 0) { log('🌫️ The attack passes straight through you. <span class="good">Void Step!</span>'); return 0; }
    const dodge = P.flags.evasion + (P.weapon.evasion || 0);
    if (!opts.unavoidable && dodge && Math.random() < dodge) { log('👤 <span class="good">Dodged!</span> The attack passes through your afterimage.'); return 0; }
    if (!opts.unavoidable && battle.buffs.mirror > 0 && Math.random() < 0.6) { log('🪞 The attack hits a mirror image. <span class="good">Miss!</span>'); return 0; }
    if (battle.buffs.bulwark) dmg = Math.round(dmg * 0.7);
    if (battle.buffs.ironbody) dmg = Math.round(dmg * 0.5);
    if (battle.buffs.rage > 0) dmg = Math.round(dmg * 1.25);
    if (P.flags.armor) dmg = Math.max(1, dmg - P.flags.armor);
    P.hp -= dmg;
    log(`🩹 You take <span class="bad">${dmg}</span>.`, 'enemy');
    flash('#ally-p', 'shake');
    const atk = opts.attacker;
    if (atk && atk.hp > 0 && !opts.noRetaliate) {
      if (P.flags.reflect) damageEnemy(atk, Math.max(1, Math.floor(dmg * P.flags.reflect)), '🔮 Reflect', { raw: true, noLifesteal: true });
      if (P.flags.thorns && atk.hp > 0) damageEnemy(atk, roll(P.flags.thorns, 8), '🌵 Thornmail', { raw: true, noLifesteal: true });
    }
    if (P.hp <= 0 && battle.buffs.phoenix > 0) { battle.buffs.phoenix = 0; P.hp = Math.ceil(P.maxHp * 0.5); log('🔥🪶 <b>Phoenix Ward!</b> You rise from the flames!', 'op'); }
    if (P.hp <= 0) {
      if (P.flags.plotArmor > battle.plotUsed) {
        battle.plotUsed++; P.hp = 1;
        log('📜 <b>PLOT ARMOR!</b> "It\'s not my time yet!" You stand back up with 1 HP.', 'op');
      } else if (P.flags.reviveCharges > 0) {
        P.flags.reviveCharges--; P.hp = P.maxHp;
        if (P.flags.reviveHealsParty) P.party.forEach((c) => { c.hp = c.maxHp; });
        log('🔁 <b>RESURRECTION!</b> You die… and immediately get back up at full HP.', 'op');
      }
    }
    return dmg;
  }

  async function checkBattleEnd() {
    if (!battle || battle.over) return true;
    if (!aliveEnemies().length) {
      battle.over = true;
      renderBattle();
      await sleep(600);
      victory();
      return true;
    }
    if (P.hp <= 0) {
      battle.over = true;
      P.hp = 0;
      renderBattle();
      await sleep(800);
      screenGameOver();
      return true;
    }
    return false;
  }

  function victory() {
    const b = battle;
    battle = null;
    const boss = b.all.find((e) => e.boss);
    const recovered = P.party.filter((c) => c.hp <= 0);
    recovered.forEach((c) => { c.hp = Math.ceil(c.maxHp * 0.25); });
    const lines = [];
    if (recovered.length) lines.push(`🩹 ${recovered.map((c) => c.name).join(', ')} got back up, battered but alive.`);
    if (boss) {
      const title = { 1: '😈 The Bringer of Chaos Falls… For Now', 2: '🐲 The Beast Collapses', 3: '🌀 The Heart of the Portal Shatters' }[boss.form] || 'Victory!';
      screen(`
        ${routeBar()}
        <div class="panel center">
          <h2>${title}</h2>
          <p>${boss.form < 3 ? 'But the fight isn\'t over. Something is still moving in the violet light.' : 'Silence. Real silence, for the first time in three hundred years.'}</p>
          ${lines.map((l) => `<p>${l}</p>`).join('')}
          ${godLine('victory')}
          <p class="dim">HP ${P.hp}/${P.maxHp} · 🧪 ${P.potions} potions</p>
          <button id="cont" class="btn big">Continue →</button>
        </div>`);
      on('cont', advance);
      return;
    }
    const xp = b.all.reduce((s, e) => s + e.xp, 0);
    const gold = Math.round(b.all.reduce((s, e) => s + e.gold, 0) * P.flags.goldMult);
    lines.unshift(`${b.all.map((e) => e.icon).join(' ')} All enemies defeated!`);
    P.gold += gold;
    lines.push(`🪙 +${gold} gold`);
    if (Math.random() < 0.35) { P.potions++; lines.push('🧪 You found a potion!'); }
    lines.push(gainXp(xp));
    screen(`
      ${routeBar()}
      <div class="panel center">
        <h2>🏆 Victory!</h2>
        ${lines.map((l) => `<p>${l}</p>`).join('')}
        ${isGod() && (isMythic() ? MYTHIC_WEAPON_LINES : GOD_WEAPON_LINES)[P.weapon.id] && Math.random() < 0.3 ? `<p><span class="${godCls()}">${godMark()} ${pick((isMythic() ? MYTHIC_WEAPON_LINES : GOD_WEAPON_LINES)[P.weapon.id])}</span></p>` : godLine('victory')}
        ${P.party.length ? `<p>${G.quip()}</p>` : ''}
        <button id="cont" class="btn big">Continue →</button>
      </div>`);
    on('cont', advance);
  }

  /* ------------------------------ Game over / end --------------------------- */
  function screenGameOver() {
    const node = ROUTE[run.step];
    const names = node && node.enemies ? node.enemies.map((id) => ENEMIES[id].name) : [];
    const killer = [...new Set(names)].join(' & ') || 'fate';
    const bossNode = node && node.enemies && node.enemies.some((id) => ENEMIES[id].boss);
    battle = null;
    const checkpoint = run.checkpoint;
    clearRun();
    const relicSlots = P.deaths + 1;
    const keep = { relics: P.items.slice(0, relicSlots), tech: P.techniques[0] || null };
    let soul = saveSoul(killer, keep);
    screen(`
      <div class="panel center story">
        <div class="logo">💀</div>
        <h1>You Died… Again</h1>
        <p>${esc(P.name)} (Lv ${P.level}) fell to ${esc(killer)} in Chapter ${chapterNow()}${P.party.length ? `, alongside ${G.partyNames}` : ''}.</p>
        <p class="goddess">"Oh no. Okay, okay. I <b>remember</b> you now, so you won't lose everything. Your level, your stats, your gold and your cheat skill come with you. Hold on to <b>one technique</b>… and since this is death number <b>${relicSlots}</b>, you can carry <b>${relicSlots} relic${relicSlots > 1 ? 's' : ''}</b>. Every fall makes your soul a little bigger."${bossNode ? ' "…Or, since you were SO close, I can rewind you to the start of this form instead. Just this once."' : ''}</p>
        ${godLine('death')}
        <div class="keep-cols">
          <div class="keep-col"><h3>💎 Keep up to ${relicSlots} relic${relicSlots > 1 ? 's' : ''} <span class="dim" id="relicCount"></span></h3><div class="keep-list">
            ${P.items.length ? P.items.map((id) => `<button class="btn keep-opt" data-kind="relic" data-id="${id}">${ITEMS[id].icon} ${ITEMS[id].name}</button>`).join('') : '<p class="dim">No relics to keep.</p>'}
          </div></div>
          <div class="keep-col"><h3>📘 Keep one technique</h3><div class="keep-list">
            ${P.techniques.length ? P.techniques.map((id) => `<button class="btn keep-opt" data-kind="tech" data-id="${id}">${TECH[id].icon} ${TECH[id].name} ${stars(techLevel(id))}</button>`).join('') : '<p class="dim">No techniques to keep.</p>'}
          </div></div>
        </div>
        <p class="dim">Kept for the next life: Lv ${soul.level} · 🪙 ${soul.gold} · ${P.skill.icon} ${P.skill.name}${P.skillLevel > 1 ? ` ${stars(P.skillLevel)}` : ''} · ${STAT_KEYS.map((k) => `${k} ${soul.stats[k]}`).join(' · ')} · 💀 ${soul.deaths}</p>
        <div class="row">
          ${bossNode && checkpoint ? '<button id="retry" class="btn big">⏪ Rewind to this form</button>' : ''}
          <button id="again" class="btn big">✨ Reincarnate with memories</button>
        </div>
        <p><button id="title" class="btn small">Main menu</button></p>
      </div>`);
    $hud.classList.add('hidden');
    const paint = () => {
      $app.querySelectorAll('.keep-opt').forEach((x) => x.classList.toggle('sel', x.dataset.kind === 'relic' ? keep.relics.includes(x.dataset.id) : keep.tech === x.dataset.id));
      const rc = document.getElementById('relicCount'); if (rc) rc.textContent = `(${keep.relics.length}/${relicSlots} chosen)`;
    };
    paint();
    $app.querySelectorAll('.keep-opt').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.id;
      if (b.dataset.kind === 'tech') keep.tech = keep.tech === id ? null : id;
      else if (keep.relics.includes(id)) keep.relics = keep.relics.filter((x) => x !== id);
      else if (keep.relics.length < relicSlots) keep.relics.push(id);
      else { keep.relics.shift(); keep.relics.push(id); }
      soul = saveSoul(killer, keep);
      paint();
    }));
    on('again', () => reincarnate(loadSoul() || soul));
    on('title', screenMenu);
    on('retry', () => { const deaths = P.deaths + 1; restore(checkpoint); P.deaths = deaths; nextStep(); });
  }

  function screenEpilogue() {
    clearSoul();
    clearRun();
    const meta = loadMeta();
    const firstUnlock = !meta.godUnlocked;
    meta.clears = (meta.clears || 0) + 1;
    const firstMythicClear = isMythic() && !meta.mythicClears;
    if (isMythic()) meta.mythicClears = (meta.mythicClears || 0) + 1;
    else if (isGod()) meta.godClears = (meta.godClears || 0) + 1;
    const firstMythic = run.mode === 'god' && !meta.mythicUnlocked;
    if (run.mode === 'god') meta.mythicUnlocked = true;
    meta.godUnlocked = true;
    saveMeta(meta);
    const sections = EPILOGUE(G);
    if (isMythic()) sections.push({ title: '🌌 The Mythic Legend', paras: [`<span class="mythic-line">${godText('epilogue')}</span>`, `<span class="mythic-line">You carried ${P.weapon.icon} <b>${P.weapon.name}</b>, every relic in existence and a stat sheet full of 99s through ${TOTAL_CHAPTERS} chapters against enemies that hit THREE times as hard${P.deaths ? `. You somehow died ${P.deaths} time${P.deaths > 1 ? 's' : ''}, which scientists are still studying` : ', and never fell once. Obviously'}. The Goddess has renamed the week after you. All seven days.</span>`] });
    else if (isGod()) sections.push({ title: '👑 The God Mode Legend', paras: [`<span class="god-line">${godText('epilogue')}</span>`, `<span class="god-line">You carried ${P.weapon.icon} <b>${P.weapon.name}</b> through ${TOTAL_CHAPTERS} chapters against enemies that hit twice as hard${P.deaths ? `, and fell ${P.deaths} time${P.deaths > 1 ? 's' : ''} only to rise again` : ', and never fell once'}. The Goddess has framed your picture. It hangs in the middle of her wall, slightly crooked, because she keeps taking it down to look at it.</span>`] });
    screen(`
      ${routeBar()}
      <div class="panel story epilogue-panel">
        <div class="chapter-banner">Epilogue<span>Years Later…</span></div>
        ${sections.map((s) => `<section class="epi"><h3>${s.title}</h3>${s.paras.map((p) => `<p>${p}</p>`).join('')}</section>`).join('')}
        <h2 class="center the-end">THE END</h2>
        <p class="dim center">${esc(P.name)} · Level ${P.level} · ${P.weapon.icon} ${P.weapon.name} · ${P.skill.icon} ${P.skill.name} (${P.skill.rank}${P.skillLevel > 1 ? ` ${stars(P.skillLevel)}` : ''})<br>
        Party: ${P.party.map((m) => m.icon).join(' ') || 'solo'} · Relics: ${P.items.map((i) => ITEMS[i].icon).join(' ') || 'none'} · Techniques: ${P.techniques.map((t) => TECH[t].icon).join(' ') || 'none'} · 🪙 ${P.gold} · 💀 ${P.deaths}<br>
        Ending: <b>${{ home: 'Home', stay: 'The Café by the Lake', seal: 'The Guardian', ascend: 'The New God' }[run.flags.ending] || '?'}</b></p>
        <div class="credits">
          <div class="credits-title">✦ Credits ✦</div>
          <p>Created by</p>
          <p class="credits-name">Andrawan EP</p>
          <p class="dim">Thank you for playing, and for saving Aerthal.</p>
        </div>
        ${firstMythicClear ? `<div class="final-thanks">
          <h2>✦ THE TRUE END ✦</h2>
          <p>You have finished every mode of Isekai DnD.</p>
          <p>Thank you for every hour you spent in Aerthal, for every companion you befriended, and for every time you got back up and tried again. This little world was made with a lot of love, and you saw all of it.</p>
          <p class="thanks-sign">With gratitude,<br><b>Andrawan EP</b>, a.k.a <b>PapaBear</b> 🐻</p>
          <p class="dim">The main menu will remember what you did.</p>
        </div>` : ''}
        ${firstMythic ? `<div class="mythic-unlock"><h2>🌌 MYTHICAL MODE UNLOCKED</h2><p>You beat God Mode. The Goddess has no choice left: all stats 99, every relic, infinite gold and potions, and three EX weapons that should not exist… against enemies that hit three times as hard.</p>${mythicWeaponPreview()}</div>` : ''}
        ${firstUnlock ? `<div class="god-unlock"><h2>👑 GOD MODE UNLOCKED</h2><p>Unlimited rerolls, three legendary weapons, and enemies that hit twice as hard await you on the main menu.</p>${legendaryWeaponPreview()}</div>` : ''}
        <div class="center"><button id="again" class="btn big">Main menu</button></div>
      </div>`);
    on('again', screenMenu);
  }

  screenMenu();
})();
