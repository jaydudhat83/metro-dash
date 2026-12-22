import './style.css';
import {
  CHARACTERS,
  CONSUMABLES,
  DAILY_REWARDS,
  HOVERBOARDS,
  UPGRADES,
  WORLDS,
  claimDailyReward,
  createMissionSet,
  defaultSave,
  getUpgradeDuration,
  isDailyAvailable,
  loadSave,
  openMysteryBox,
  persistSave
} from './game/data.js';
import { AudioEngine } from './game/audio.js';
import { MetroDashEngine } from './game/engine.js';
import { InputManager } from './game/input.js';

const save = loadSave();
const audio = new AudioEngine();
audio.setSettings({ sfx: save.settings.sfx, music: save.settings.music });

let armHeadstart = false;
let armBooster = false;
let activePanel = null; // null | 'shop' | 'missions' | 'worlds' | 'daily' | 'settings' | 'controls'
let shopTab = 'runners';
let reviveInterval = null;
let toastTimer = null;

// DOM refs
const $ = (id) => document.getElementById(id);
const canvas = $('gameCanvas');
const menuOverlay = $('menuOverlay');
const hudOverlay = $('hudOverlay');
const pauseOverlay = $('pauseOverlay');
const reviveOverlay = $('reviveOverlay');
const gameOverOverlay = $('gameOverOverlay');
const panelOverlay = $('panelOverlay');
const toastEl = $('toast');

// Apply TV mode class on boot (auto-detect common Smart TV user agents once!)
if (/SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AppleTV|Android TV|AFT|HbbTV|Viera/i.test(navigator.userAgent)) {
  save.settings.tvMode = true;
}
document.body.classList.toggle('tv-mode', !!save.settings.tvMode);

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function vibrate(ms) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // unsupported
  }
}

function syncMenuCurrency() {
  $('menuCoins').textContent = save.coins.toLocaleString();
  $('menuKeys').textContent = String(save.keys);
  $('menuMult').textContent = `x${save.multiplierLevel}`;
  $('panelCoins').textContent = save.coins.toLocaleString();
  $('menuBestLabel').textContent = `Best Score: ${save.bestScore.toLocaleString()}`;
  $('countHeadstart').textContent = String(save.headstarts);
  $('countBooster').textContent = String(save.scoreBoosters);
  $('btnToggleHeadstart').classList.toggle('selected', armHeadstart && save.headstarts > 0);
  $('btnToggleBooster').classList.toggle('selected', armBooster && save.scoreBoosters > 0);
  $('dailyBadge').classList.toggle('hidden', !isDailyAvailable(save));
  const pendingMissionDone = save.missions.some((m) => m.done);
  $('missionBadge').classList.toggle('hidden', !pendingMissionDone);
  $('btnHoverboard').classList.toggle('hidden', !save.settings.touchButtons);
  $('touchPad').textContent = save.settings.tvMode
    ? 'D-Pad Move/Jump/Roll • OK Board • Back Pause'
    : 'Swipe / Arrows • Double-Tap Board';
}

function setOverlayMode(mode) {
  menuOverlay.classList.toggle('active', mode === 'menu');
  hudOverlay.classList.toggle('active', mode === 'playing');
  pauseOverlay.classList.toggle('active', mode === 'paused');
  reviveOverlay.classList.toggle('active', mode === 'revive');
  gameOverOverlay.classList.toggle('active', mode === 'gameover');

  if (mode === 'paused') {
    $('pauseScore').textContent = Math.floor(engine.score).toLocaleString();
    $('pauseCoins').textContent = String(engine.runCoins);
    focusFirstVisible(pauseOverlay);
  } else if (mode === 'revive') {
    startReviveCountdown();
    focusFirstVisible(reviveOverlay);
  } else {
    stopReviveCountdown();
  }

  if (mode === 'menu') {
    syncMenuCurrency();
    focusFirstVisible(menuOverlay);
  }
}

function startReviveCountdown() {
  stopReviveCountdown();
  const fill = $('reviveTimerFill');
  const total = 5000;
  const start = performance.now();
  fill.style.width = '100%';
  reviveInterval = setInterval(() => {
    const left = Math.max(0, total - (performance.now() - start));
    fill.style.width = `${(left / total) * 100}%`;
    if (left <= 0) {
      stopReviveCountdown();
      engine.finishGameOver();
    }
  }, 60);
}

function stopReviveCountdown() {
  if (reviveInterval) {
    clearInterval(reviveInterval);
    reviveInterval = null;
  }
}

function updateHud(h) {
  $('hudScore').textContent = h.score.toLocaleString();
  $('hudCoins').textContent = String(h.coins);
  $('hudDist').textContent = String(h.distance);
  $('hudMult').textContent = `x${h.multiplier}`;
  $('hudBoards').textContent = String(h.hoverboardStock);

  const stack = $('powerupStack');
  const active = [];
  const defs = [
    { id: 'jetpack', ico: '🚀', max: getUpgradeDuration(save, 'jetpack') },
    { id: 'magnet', ico: '🧲', max: getUpgradeDuration(save, 'magnet') },
    { id: 'sneakers', ico: '👟', max: getUpgradeDuration(save, 'sneakers') },
    { id: 'multiplier', ico: '2x', max: getUpgradeDuration(save, 'multiplier') },
    { id: 'hoverboard', ico: '🛹', max: 28 }
  ];
  defs.forEach((d) => {
    const rem = h.powerups[d.id] || 0;
    if (rem > 0) {
      const pct = Math.min(100, (rem / d.max) * 100);
      active.push(`<div class="powerup-pill"><span>${d.ico}</span><div class="powerup-bar"><div class="powerup-fill" style="width:${pct}%"></div></div><span>${Math.ceil(rem)}s</span></div>`);
    }
  });
  stack.innerHTML = active.join('');
}

function handleRunEnd({ score, coins, distance, mysteryBoxes, stats }) {
  vibrate(80);
  const isNewBest = score > save.bestScore;
  if (isNewBest) save.bestScore = score;
  if (distance > save.bestDistance) save.bestDistance = distance;
  save.coins += coins;
  save.totalCoins += coins;
  save.totalRuns += 1;

  // Progress missions
  let completedNow = 0;
  save.missions.forEach((m) => {
    if (m.done) return;
    if (m.type === 'coinsRun') m.progress = Math.max(m.progress, coins);
    else if (m.type === 'coinsTotal') m.progress += coins;
    else if (m.type === 'scoreRun') m.progress = Math.max(m.progress, score);
    else if (m.type === 'distanceRun') m.progress = Math.max(m.progress, distance);
    else if (m.type === 'jumps') m.progress += stats.jumps;
    else if (m.type === 'rolls') m.progress += stats.rolls;
    else if (m.type === 'powerups') m.progress += stats.powerups;
    else if (m.type === 'hoverboards') m.progress += stats.hoverboards;
    else if (m.type === 'lanes') m.progress += stats.lanes;
    else if (m.type === 'roofs') m.progress += stats.roofs;

    if (m.progress >= m.target) {
      m.progress = m.target;
      m.done = true;
      save.coins += m.rewardCoins;
      completedNow += 1;
    }
  });

  if (save.missions.every((m) => m.done)) {
    save.multiplierLevel = Math.min(30, save.multiplierLevel + 1);
    save.missions = createMissionSet(save.multiplierLevel);
    showToast(`Level Up! Base Multiplier x${save.multiplierLevel}`);
    audio.playMissionComplete();
  } else if (completedNow > 0) {
    showToast(`${completedNow} Mission${completedNow > 1 ? 's' : ''} Completed!`);
    audio.playMissionComplete();
  }

  // Open Mystery Boxes collected during the run
  const reveal = $('mysteryReveal');
  if (mysteryBoxes > 0) {
    const prizes = [];
    for (let i = 0; i < mysteryBoxes; i++) {
      prizes.push(openMysteryBox(save).title);
    }
    reveal.textContent = `🎁 Mystery Box: ${prizes.join(' + ')}`;
    reveal.classList.remove('hidden');
  } else {
    reveal.classList.add('hidden');
  }

  persistSave(save);
  syncMenuCurrency();

  $('newBestTag').classList.toggle('hidden', !isNewBest);
  $('goScore').textContent = score.toLocaleString();
  $('goCoins').textContent = String(coins);
  $('goDist').textContent = `${distance}m`;
  focusFirstVisible(gameOverOverlay);
}

const engine = new MetroDashEngine(canvas, audio, () => save, {
  onModeChange: setOverlayMode,
  onHudUpdate: updateHud,
  onRunEnd: handleRunEnd,
  onToast: showToast,
  onSaveDirty: () => {
    persistSave(save);
    syncMenuCurrency();
  }
});

// Spatial TV/Keyboard focus manager for menus & modals
function getActiveContainer() {
  if (panelOverlay.classList.contains('active')) return panelOverlay;
  if (pauseOverlay.classList.contains('active')) return pauseOverlay;
  if (reviveOverlay.classList.contains('active')) return reviveOverlay;
  if (gameOverOverlay.classList.contains('active')) return gameOverOverlay;
  return menuOverlay;
}

function getFocusableButtons(container) {
  return Array.from(container.querySelectorAll('button')).filter(
    (b) => !b.classList.contains('hidden') && !b.disabled && b.offsetParent !== null
  );
}

function focusFirstVisible(container) {
  setTimeout(() => {
    const btns = getFocusableButtons(container);
    if (btns.length) {
      btns.forEach((b) => b.classList.remove('tv-focused'));
      const preferred = container.querySelector('.play-btn') || btns[0];
      preferred.classList.add('tv-focused');
      preferred.focus({ preventScroll: true });
    }
  }, 40);
}

function navigateSpatial(direction) {
  const container = getActiveContainer();
  const btns = getFocusableButtons(container);
  if (!btns.length) return;
  const current = container.querySelector('.tv-focused') || document.activeElement;
  const curIdx = btns.indexOf(current);
  if (curIdx === -1) {
    focusFirstVisible(container);
    return;
  }

  const curRect = btns[curIdx].getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;

  let best = null;
  let bestScore = Infinity;

  btns.forEach((b, idx) => {
    if (idx === curIdx) return;
    const r = b.getBoundingClientRect();
    const bx = r.left + r.width / 2;
    const by = r.top + r.height / 2;
    const dx = bx - cx;
    const dy = by - cy;

    let valid = false;
    let primary = 0;
    let secondary = 0;
    if (direction === 'left' && dx < -10) { valid = true; primary = -dx; secondary = Math.abs(dy); }
    if (direction === 'right' && dx > 10) { valid = true; primary = dx; secondary = Math.abs(dy); }
    if (direction === 'up' && dy < -10) { valid = true; primary = -dy; secondary = Math.abs(dx); }
    if (direction === 'down' && dy > 10) { valid = true; primary = dy; secondary = Math.abs(dx); }

    if (valid) {
      const score = primary + secondary * 1.8;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
  });

  const target = best || btns[(curIdx + (direction === 'right' || direction === 'down' ? 1 : -1) + btns.length) % btns.length];
  btns.forEach((b) => b.classList.remove('tv-focused'));
  target.classList.add('tv-focused');
  target.focus({ preventScroll: false });
}

const input = new InputManager({
  isPlaying: () => engine.mode === 'playing',
  onUserGesture: () => audio.unlock(),
  onMoveLeft: () => { audio.unlock(); engine.moveLeft(); },
  onMoveRight: () => { audio.unlock(); engine.moveRight(); },
  onJump: () => { audio.unlock(); engine.jump(); },
  onRoll: () => { audio.unlock(); engine.roll(); },
  onHoverboard: () => { audio.unlock(); engine.activateHoverboard(); },
  onPauseToggle: () => {
    if (engine.mode === 'playing') engine.pause();
    else if (engine.mode === 'paused') engine.resume();
  },
  onMuteToggle: () => {
    save.settings.sfx = !save.settings.sfx;
    save.settings.music = save.settings.sfx;
    audio.setSettings({ sfx: save.settings.sfx, music: save.settings.music });
    persistSave(save);
    showToast(save.settings.sfx ? 'Audio On' : 'Audio Muted');
  },
  onBack: () => {
    if (activePanel) closePanel();
    else if (engine.mode === 'playing') engine.pause();
    else if (engine.mode === 'paused') engine.resume();
    else if (engine.mode === 'revive') { stopReviveCountdown(); engine.finishGameOver(); }
    else if (engine.mode === 'gameover') engine.returnToMenu();
  },
  onMenuNav: navigateSpatial,
  onMenuConfirm: () => {
    const container = getActiveContainer();
    const cur = container.querySelector('.tv-focused') || container.querySelector('.play-btn');
    if (cur) cur.click();
  }
});
input.attach(canvas);

window.addEventListener('resize', () => engine.handleResize());

// Panel Builders
function openPanel(type) {
  audio.playClick();
  activePanel = type;
  panelOverlay.classList.add('active');
  syncMenuCurrency();
  renderPanel();
  focusFirstVisible(panelOverlay);
}

function closePanel() {
  audio.playClick();
  activePanel = null;
  panelOverlay.classList.remove('active');
  syncMenuCurrency();
  focusFirstVisible(menuOverlay);
}

function renderPanel() {
  const title = $('panelTitle');
  const tabs = $('panelTabs');
  const body = $('panelBody');
  $('panelCoins').textContent = save.coins.toLocaleString();

  if (activePanel === 'shop') {
    title.textContent = 'Shop & Garage';
    tabs.classList.remove('hidden');
    tabs.innerHTML = [
      { id: 'runners', label: 'Runners' },
      { id: 'boards', label: 'Boards' },
      { id: 'upgrades', label: 'Upgrades' },
      { id: 'gear', label: 'Gear' }
    ].map((t) => `<button class="tab-btn ${shopTab === t.id ? 'active' : ''}" data-tab="${t.id}" type="button">${t.label}</button>`).join('');

    tabs.querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => {
        audio.playClick();
        shopTab = btn.dataset.tab;
        renderPanel();
      };
    });

    if (shopTab === 'runners') {
      body.innerHTML = `<div class="item-grid">${CHARACTERS.map((c) => {
        const owned = save.unlockedCharacters.includes(c.id);
        const equipped = save.selectedCharacter === c.id;
        return `<div class="shop-card ${equipped ? 'equipped' : ''}">
          <div class="swatch-row">
            <div class="color-swatch" style="background:linear-gradient(135deg,${c.outfit},${c.accent})"></div>
            <div><div class="shop-name">${c.name}</div><div class="shop-meta">${c.role}</div></div>
          </div>
          <div class="shop-meta">${c.perk}</div>
          <button class="buy-btn ${equipped ? 'active' : owned ? 'select' : ''}" data-char="${c.id}" type="button">
            ${equipped ? 'Equipped' : owned ? 'Equip' : `<span class="btn-coin-dot" aria-hidden="true"></span>${c.price.toLocaleString()}`}
          </button>
        </div>`;
      }).join('')}</div>`;
      body.querySelectorAll('[data-char]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.char;
          const c = CHARACTERS.find((x) => x.id === id);
          if (save.unlockedCharacters.includes(id)) {
            save.selectedCharacter = id;
            engine.rebuildRunner();
            audio.playClick();
          } else if (save.coins >= c.price) {
            save.coins -= c.price;
            save.unlockedCharacters.push(id);
            save.selectedCharacter = id;
            engine.rebuildRunner();
            audio.playMissionComplete();
            showToast(`Unlocked ${c.name}!`);
          } else {
            showToast('Need more coins!');
          }
          persistSave(save);
          renderPanel();
          syncMenuCurrency();
        };
      });
    } else if (shopTab === 'boards') {
      body.innerHTML = `<div class="item-grid">${HOVERBOARDS.map((b) => {
        const owned = save.unlockedBoards.includes(b.id);
        const equipped = save.selectedBoard === b.id;
        return `<div class="shop-card ${equipped ? 'equipped' : ''}">
          <div class="swatch-row">
            <div class="color-swatch" style="background:linear-gradient(135deg,${b.deckColor},${b.glowColor})"></div>
            <div><div class="shop-name">${b.name}</div><div class="shop-meta">${b.perk}</div></div>
          </div>
          <button class="buy-btn ${equipped ? 'active' : owned ? 'select' : ''}" data-board="${b.id}" type="button">
            ${equipped ? 'Equipped' : owned ? 'Equip' : `<span class="btn-coin-dot" aria-hidden="true"></span>${b.price.toLocaleString()}`}
          </button>
        </div>`;
      }).join('')}</div>`;
      body.querySelectorAll('[data-board]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.board;
          const b = HOVERBOARDS.find((x) => x.id === id);
          if (save.unlockedBoards.includes(id)) {
            save.selectedBoard = id;
            engine.rebuildHoverboard();
            audio.playClick();
          } else if (save.coins >= b.price) {
            save.coins -= b.price;
            save.unlockedBoards.push(id);
            save.selectedBoard = id;
            engine.rebuildHoverboard();
            audio.playMissionComplete();
            showToast(`Unlocked ${b.name}!`);
          } else {
            showToast('Need more coins!');
          }
          persistSave(save);
          renderPanel();
          syncMenuCurrency();
        };
      });
    } else if (shopTab === 'upgrades') {
      body.innerHTML = `<div class="item-grid">${UPGRADES.map((u) => {
        const lvl = save.upgrades[u.id] || 1;
        const max = lvl >= 6;
        const cost = max ? 0 : u.costs[lvl - 1];
        const pips = [1, 2, 3, 4, 5, 6].map((p) => `<span class="level-pip ${p <= lvl ? 'filled' : ''}"></span>`).join('');
        return `<div class="shop-card">
          <div class="shop-name">${u.name}</div>
          <div class="shop-meta">${u.desc}</div>
          <div class="shop-meta">Duration: ${getUpgradeDuration(save, u.id).toFixed(1)}s</div>
          <div class="level-pips">${pips}</div>
          <button class="buy-btn ${max ? 'active' : ''}" data-upg="${u.id}" type="button">
            ${max ? 'MAXED' : `Upgrade • <span class="btn-coin-dot" aria-hidden="true"></span>${cost.toLocaleString()}`}
          </button>
        </div>`;
      }).join('')}</div>`;
      body.querySelectorAll('[data-upg]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.upg;
          const u = UPGRADES.find((x) => x.id === id);
          const lvl = save.upgrades[id] || 1;
          if (lvl >= 6) return;
          const cost = u.costs[lvl - 1];
          if (save.coins >= cost) {
            save.coins -= cost;
            save.upgrades[id] = lvl + 1;
            audio.playPowerup();
            showToast(`${u.name} Level ${lvl + 1}!`);
            persistSave(save);
            renderPanel();
            syncMenuCurrency();
          } else {
            showToast('Need more coins!');
          }
        };
      });
    } else {
      body.innerHTML = `<div class="item-grid">${CONSUMABLES.map((item) => {
        const stockKey = item.itemId || item.id;
        const ownedCount = stockKey === 'hoverboard' ? save.hoverboards : stockKey === 'headstart' ? save.headstarts : save.scoreBoosters;
        return `<div class="shop-card">
          <div class="shop-name">${item.name}</div>
          <div class="shop-meta">${item.desc}</div>
          <div class="shop-meta">Owned: ${ownedCount}</div>
          <button class="buy-btn" data-gear="${item.id}" type="button"><span class="btn-coin-dot" aria-hidden="true"></span>${item.price.toLocaleString()}</button>
        </div>`;
      }).join('')}</div>`;
      body.querySelectorAll('[data-gear]').forEach((btn) => {
        btn.onclick = () => {
          const item = CONSUMABLES.find((x) => x.id === btn.dataset.gear);
          if (save.coins >= item.price) {
            save.coins -= item.price;
            const target = item.itemId || item.id;
            if (target === 'hoverboard') save.hoverboards += item.bundle;
            else if (target === 'headstart') save.headstarts += item.bundle;
            else if (target === 'scoreBooster') save.scoreBoosters += item.bundle;
            audio.playCoin();
            showToast(`Added ${item.name}!`);
            persistSave(save);
            renderPanel();
            syncMenuCurrency();
          } else {
            showToast('Need more coins!');
          }
        };
      });
    }
    return;
  }

  tabs.classList.add('hidden');

  if (activePanel === 'worlds') {
    title.textContent = 'City Worlds';
    body.innerHTML = `<div class="item-grid">${WORLDS.map((w) => {
      const owned = save.unlockedWorlds.includes(w.id);
      const active = save.selectedWorld === w.id;
      return `<div class="shop-card ${active ? 'equipped' : ''}">
        <div class="swatch-row">
          <div class="color-swatch" style="background:linear-gradient(180deg,${w.skyTop},${w.skyBottom})"></div>
          <div><div class="shop-name">${w.name}</div><div class="shop-meta">${active ? 'Active route' : owned ? 'Unlocked' : 'New skyline'}</div></div>
        </div>
        <button class="buy-btn ${active ? 'active' : owned ? 'select' : ''}" data-world="${w.id}" type="button">
          ${active ? 'Selected' : owned ? 'Travel' : `<span class="btn-coin-dot" aria-hidden="true"></span>${w.price.toLocaleString()}`}
        </button>
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('[data-world]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.world;
        const w = WORLDS.find((x) => x.id === id);
        if (save.unlockedWorlds.includes(id)) {
          save.selectedWorld = id;
          engine.applyWorld(id);
          audio.playClick();
        } else if (save.coins >= w.price) {
          save.coins -= w.price;
          save.unlockedWorlds.push(id);
          save.selectedWorld = id;
          engine.applyWorld(id);
          audio.playMissionComplete();
          showToast(`Welcome to ${w.name}!`);
        } else {
          showToast('Need more coins!');
        }
        persistSave(save);
        renderPanel();
        syncMenuCurrency();
      };
    });
  } else if (activePanel === 'missions') {
    title.textContent = `Missions • Base x${save.multiplierLevel}`;
    body.innerHTML = `
      <p class="modal-desc" style="margin-top:0">Finish all 3 missions to permanently raise your score multiplier.</p>
      <div class="mission-list">
        ${save.missions.map((m) => {
          const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
          return `<div class="mission-row ${m.done ? 'done' : ''}">
            <div class="mission-top">
              <span>${m.done ? '✅ ' : ''}${m.label}</span>
              <span><span class="btn-coin-dot" aria-hidden="true"></span>${m.rewardCoins}</span>
            </div>
            <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
            <div class="shop-meta">${Math.min(m.progress, m.target).toLocaleString()} / ${m.target.toLocaleString()}</div>
          </div>`;
        }).join('')}
      </div>
      <div class="summary-grid three-col" style="margin-bottom:0">
        <div class="summary-tile"><span class="tile-lbl">Best Score</span><strong>${save.bestScore.toLocaleString()}</strong></div>
        <div class="summary-tile"><span class="tile-lbl">Best Dist</span><strong>${save.bestDistance}m</strong></div>
        <div class="summary-tile"><span class="tile-lbl">Total Runs</span><strong>${save.totalRuns}</strong></div>
      </div>`;
  } else if (activePanel === 'daily') {
    title.textContent = 'Daily Rewards';
    const avail = isDailyAvailable(save);
    const nextDay = avail ? (save.dailyStreak % 7) + 1 : save.dailyStreak;
    body.innerHTML = `
      <div class="daily-grid">
        ${DAILY_REWARDS.map((r) => {
          const isClaimed = r.day < nextDay || (!avail && r.day === nextDay);
          const isToday = avail && r.day === nextDay;
          return `<div class="daily-tile ${isClaimed ? 'claimed' : ''} ${isToday ? 'today' : ''}">
            <div class="shop-meta">Day ${r.day}</div>
            <div class="shop-name" style="font-size:0.88rem;margin-top:6px">${r.label}</div>
          </div>`;
        }).join('')}
      </div>
      <button id="btnClaimDaily" class="play-btn" style="width:100%" type="button" ${avail ? '' : 'disabled'}>
        ${avail ? 'CLAIM REWARD' : 'COME BACK TOMORROW'}
      </button>`;
    const claimBtn = $('btnClaimDaily');
    if (claimBtn && avail) {
      claimBtn.onclick = () => {
        const reward = claimDailyReward(save);
        if (reward) {
          audio.playMissionComplete();
          showToast(`Claimed ${reward.label}!`);
          renderPanel();
          syncMenuCurrency();
        }
      };
    }
  } else if (activePanel === 'settings') {
    title.textContent = 'Settings';
    body.innerHTML = `<div class="setting-list">
      <div class="setting-row"><div><strong>Sound Effects</strong><span>Coins, jumps, trains & hoverboard</span></div><button id="togSfx" class="toggle-btn ${save.settings.sfx ? 'on' : ''}" type="button">${save.settings.sfx ? 'ON' : 'OFF'}</button></div>
      <div class="setting-row"><div><strong>Arcade Music</strong><span>Adaptive rhythm loop while running</span></div><button id="togMusic" class="toggle-btn ${save.settings.music ? 'on' : ''}" type="button">${save.settings.music ? 'ON' : 'OFF'}</button></div>
      <div class="setting-row"><div><strong>TV / Big Screen Mode</strong><span>Larger buttons, focus rings & crisp contrast</span></div><button id="togTv" class="toggle-btn ${save.settings.tvMode ? 'on' : ''}" type="button">${save.settings.tvMode ? 'ON' : 'OFF'}</button></div>
      <div class="setting-row"><div><strong>Corner Hoverboard Button</strong><span>Quick tap button during runs</span></div><button id="togTouch" class="toggle-btn ${save.settings.touchButtons ? 'on' : ''}" type="button">${save.settings.touchButtons ? 'ON' : 'OFF'}</button></div>
      <div class="setting-row"><div><strong>Graphics Quality</strong><span>Auto scales smoothly for phones & TVs</span></div><button id="btnQuality" class="toggle-btn on" type="button">${save.settings.quality.toUpperCase()}</button></div>
      <div class="setting-row"><div><strong>Reset Progress</strong><span>Clear local high scores & unlocks</span></div><button id="btnResetSave" class="toggle-btn" style="background:#991b1b" type="button">RESET</button></div>
    </div>`;

    $('togSfx').onclick = () => {
      save.settings.sfx = !save.settings.sfx;
      audio.setSettings({ sfx: save.settings.sfx });
      persistSave(save);
      renderPanel();
    };
    $('togMusic').onclick = () => {
      save.settings.music = !save.settings.music;
      audio.setSettings({ music: save.settings.music });
      persistSave(save);
      renderPanel();
    };
    $('togTv').onclick = () => {
      save.settings.tvMode = !save.settings.tvMode;
      document.body.classList.toggle('tv-mode', save.settings.tvMode);
      engine.applyQuality();
      persistSave(save);
      syncMenuCurrency();
      renderPanel();
    };
    $('togTouch').onclick = () => {
      save.settings.touchButtons = !save.settings.touchButtons;
      persistSave(save);
      syncMenuCurrency();
      renderPanel();
    };
    $('btnQuality').onclick = () => {
      const order = ['auto', 'high', 'low'];
      save.settings.quality = order[(order.indexOf(save.settings.quality) + 1) % order.length];
      engine.applyQuality();
      persistSave(save);
      renderPanel();
    };
    $('btnResetSave').onclick = () => {
      Object.assign(save, defaultSave());
      persistSave(save);
      engine.rebuildRunner();
      engine.applyWorld(save.selectedWorld);
      syncMenuCurrency();
      showToast('Progress reset');
      renderPanel();
    };
  } else if (activePanel === 'controls') {
    title.textContent = 'Play Anywhere';
    body.innerHTML = `<div class="controls-grid">
      <div class="ctrl-card"><h3>Android & iOS</h3><p>Swipe Left / Right — Switch lanes</p><p>Swipe Up — Jump / Vault</p><p>Swipe Down — Roll / Fast-Drop</p><p>Double-Tap — Hoverboard shield</p></div>
      <div class="ctrl-card"><h3>PC & Mac</h3><p>Arrow Keys or WASD — Move</p><p>Space — Jump (double-tap for Board)</p><p>H / E / Shift — Hoverboard</p><p>P / Esc — Pause • M — Mute</p></div>
      <div class="ctrl-card"><h3>Smart TV Remote</h3><p>D-Pad Arrows — Switch, Jump & Roll</p><p>OK / Enter — Hoverboard & Confirm</p><p>Back / Return — Pause & Close</p><p>Enable TV Mode in Settings</p></div>
      <div class="ctrl-card"><h3>Gamepad / Controller</h3><p>D-Pad or Left Stick — Move</p><p>A / Cross — Jump</p><p>B / X / Y — Hoverboard</p><p>Start — Pause / Play</p></div>
    </div>`;
  }
}

// Button Wire-ups
$('btnPlay').onclick = () => {
  audio.playClick();
  let useHeadstart = false;
  let useBooster = false;
  if (armHeadstart && save.headstarts > 0) {
    useHeadstart = true;
    save.headstarts -= 1;
    armHeadstart = false;
  }
  if (armBooster && save.scoreBoosters > 0) {
    useBooster = true;
    save.scoreBoosters -= 1;
    armBooster = false;
  }
  persistSave(save);
  syncMenuCurrency();
  engine.startRun({ useHeadstart, useBooster });
};

$('btnToggleHeadstart').onclick = () => {
  audio.playClick();
  if (save.headstarts <= 0) {
    showToast('Buy a Headstart in Shop > Gear!');
    return;
  }
  armHeadstart = !armHeadstart;
  syncMenuCurrency();
};

$('btnToggleBooster').onclick = () => {
  audio.playClick();
  if (save.scoreBoosters <= 0) {
    showToast('Buy a Score Booster in Shop > Gear!');
    return;
  }
  armBooster = !armBooster;
  syncMenuCurrency();
};

$('btnShop').onclick = () => openPanel('shop');
$('btnMissions').onclick = () => openPanel('missions');
$('btnWorlds').onclick = () => openPanel('worlds');
$('btnDaily').onclick = () => openPanel('daily');
$('btnSettings').onclick = () => openPanel('settings');
$('btnControlsHint').onclick = () => openPanel('controls');
$('btnClosePanel').onclick = closePanel;

$('btnFullscreen').onclick = () => {
  audio.playClick();
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
};

$('btnPause').onclick = () => { audio.playClick(); engine.pause(); };
$('btnResume').onclick = () => { audio.playClick(); engine.resume(); };
$('btnPauseRestart').onclick = () => { audio.playClick(); engine.startRun(); };
$('btnPauseMenu').onclick = () => { audio.playClick(); engine.returnToMenu(); };

$('btnHoverboard').onclick = () => {
  audio.unlock();
  engine.activateHoverboard();
};

$('btnRevive').onclick = () => {
  if (save.keys <= 0) return;
  save.keys -= 1;
  persistSave(save);
  stopReviveCountdown();
  engine.revive();
};

$('btnSkipRevive').onclick = () => {
  stopReviveCountdown();
  engine.finishGameOver();
};

$('btnPlayAgain').onclick = () => { audio.playClick(); engine.startRun(); };
$('btnGoMenu').onclick = () => { audio.playClick(); engine.returnToMenu(); };

// Initial sync & PWA service worker
syncMenuCurrency();
focusFirstVisible(menuOverlay);

if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
