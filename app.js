(function loadGoogleFont() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  const host = ['fonts', 'googleapis', 'com'].join('.');
  link.href = 'https://' + host + '/css2?family=JetBrains+Mono:wght@400;700;800&display=swap';
  document.head.appendChild(link);
})();

let isWallpaperPaused = false;
let rafId = null;
let clockIntervalId = null;
let activeWorkspace = '1';

function updateClock() {
  const el = document.getElementById('clock-pill');
  if (el) el.textContent = new Date().toLocaleTimeString('ru-RU');
}

function startClock() {
  if (!clockIntervalId) {
    updateClock();
    clockIntervalId = setInterval(updateClock, 1000);
  }
}

function stopClock() {
  if (clockIntervalId) {
    clearInterval(clockIntervalId);
    clockIntervalId = null;
  }
}
startClock();

function switchWorkspace(wsId) {
  if (wsId !== '1' && wsId !== '2') return;
  activeWorkspace = wsId;
  document.querySelectorAll('.workspace').forEach(w => w.classList.remove('active'));
  document.querySelectorAll('.ws-btn').forEach(b => b.classList.remove('active'));

  const target = document.getElementById('ws-' + wsId);
  const btn = document.querySelector(`.ws-btn[data-ws="${wsId}"]`);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');

  if (wsId === '1' && !isWallpaperPaused && rafId === null) {
    rafId = requestAnimationFrame(renderCoin);
  }
}

document.querySelectorAll('.ws-btn').forEach(btn => {
  btn.addEventListener('click', () => switchWorkspace(btn.dataset.ws));
});

function setAccent(hex, glow) {
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-glow', glow);
  document.documentElement.style.setProperty('--win-border', glow);
}

function applyWallpaper(url) {
  const layer = document.getElementById('wallpaper-layer');
  if (layer) layer.style.backgroundImage = `url('${url}')`;
}

function copyTextSafe(text, buttonEl) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
  const old = buttonEl.textContent;
  buttonEl.textContent = 'COPIED!';
  setTimeout(() => { buttonEl.textContent = old; }, 1200);
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
}

let currentGhHandle = ['github', 'com/EvanWr1ght'].join('.');
let currentTgHandle = 'magistraaaaal.t.me';

document.getElementById('gh-copy').addEventListener('click', function () {
  copyTextSafe(currentGhHandle, this);
});

document.getElementById('tg-copy').addEventListener('click', function () {
  copyTextSafe(currentTgHandle, this);
});

// =========================================================================
// 3D MARKSMAN COIN + ПАРИРОВАНИЕ (Zero-GC)
// =========================================================================
const WIDTH = 64;
const HEIGHT = 28;
const TOTAL_CELLS = WIDTH * HEIGHT;
const zBuffer = new Float32Array(TOTAL_CELLS);
const charBuffer = new Uint8Array(TOTAL_CELLS);
const CHARS = ' .,-~:;=!*#$@';
const CHARS_MAX = CHARS.length - 1;
const canvasEl = document.getElementById('ascii-canvas');

const stageEl = document.getElementById('coin-stage');
const quoteEl = document.getElementById('coin-quote');
const rankEl = document.getElementById('style-rank');
const comboPill = document.getElementById('combo-pill');
const bestPill = document.getElementById('best-pill');
const flashOverlay = document.getElementById('parry-flash');

// Состояния: 'IDLE' | 'AIR' | 'FLASH' | 'PARRIED' | 'MISSED'
let coinState = 'IDLE';
let coinY = 0;
let coinVy = 0;
let spinY = 0;
let spinX = 0.25;
let hitstopUntil = 0;
let stateTimer = 0;
let comboCount = 0;
let bestCombo = 0;
let weSpeedMultiplier = 1.0;

let idleText = 'CLICK TO TOSS COIN // HIT ON GOLD FLASH';
let parryText = '+FISTFUL OF DOLLAR // +PARRY!';

function setCoinVisualState(newState, quoteStr, rankStr) {
  coinState = newState;
  stageEl.classList.remove('flash-window', 'parried', 'missed');
  if (newState === 'FLASH') stageEl.classList.add('flash-window');
  if (newState === 'PARRIED') stageEl.classList.add('parried');
  if (newState === 'MISSED') stageEl.classList.add('missed');
  if (quoteStr) quoteEl.textContent = quoteStr;
  if (rankStr) rankEl.textContent = rankStr;
}

function triggerCoinAction() {
  const now = performance.now();
  if (now < hitstopUntil) return;

  if (coinState === 'IDLE' || coinState === 'MISSED') {
    coinY = -0.35;
    coinVy = 0.088;
    setCoinVisualState('AIR', 'COIN IN AIR // WAIT FOR FLASH...', 'MARKSMAN // TOSS');
  } else if (coinState === 'FLASH') {
    // Успешное парирование!
    comboCount++;
    if (comboCount > bestCombo) bestCombo = comboCount;
    comboPill.textContent = comboCount + 'x';
    bestPill.textContent = bestCombo + 'x';

    hitstopUntil = now + 110;
    stateTimer = now + 650;
    coinVy = 0.075;

    flashOverlay.classList.add('active');
    setTimeout(() => flashOverlay.classList.remove('active'), 140);

    const bonus = comboCount > 1 ? `+ULTRARICOSHOT x${comboCount}` : parryText;
    setCoinVisualState('PARRIED', bonus, `STYLE // ${comboCount}x RICOSHOT`);
  } else if (coinState === 'AIR') {
    // Слишком ранний клик — промах
    comboCount = 0;
    comboPill.textContent = '0x';
    stateTimer = now + 500;
    setCoinVisualState('MISSED', 'TOO EARLY // TIMING MISSED', 'STYLE // DULL');
  }
}

stageEl.addEventListener('click', triggerCoinAction);

document.addEventListener('keydown', (e) => {
  if (e.key === '1' || e.key === '2') switchWorkspace(e.key);
  if (e.code === 'Space' && activeWorkspace === '1') {
    e.preventDefault();
    triggerCoinAction();
  }
});
function renderCoin() {
  if (isWallpaperPaused || activeWorkspace !== '1') {
    rafId = null;
    return;
  }

  const now = performance.now();

  // Обновление физики полета монетки (если не в hitstop)
  if (now >= hitstopUntil) {
    if (coinState === 'AIR' || coinState === 'FLASH') {
      coinY += coinVy * weSpeedMultiplier;
      coinVy -= 0.0034 * weSpeedMultiplier;

      // Верхняя точка траектории — окно парирования!
      if (Math.abs(coinVy) < 0.024 && coinY > 0.15) {
        if (coinState !== 'FLASH') {
          setCoinVisualState('FLASH', '[ ★ FLASH! CLICK NOW TO PARRY! ★ ]', 'WINDOW // +PARRY READY');
        }
      } else if (coinState === 'FLASH' && coinVy <= -0.024) {
        setCoinVisualState('AIR', 'FALLING... // HURRY!', 'MARKSMAN // DROP');
      }

      // Монетка упала мимо
      if (coinY <= -0.55 && coinVy < 0) {
        coinY = 0;
        coinVy = 0;
        comboCount = 0;
        comboPill.textContent = '0x';
        stateTimer = now + 550;
        setCoinVisualState('MISSED', 'COIN DROPPED // COMBO LOST', 'STYLE // DESTRUCTIVE');
      }
    } else if (coinState === 'PARRIED') {
      coinY += coinVy * 0.45 * weSpeedMultiplier;
      coinVy -= 0.003 * weSpeedMultiplier;
      if (now >= stateTimer) {
        // Автоподброс для продолжения комбо!
        coinY = 0.05;
        coinVy = 0.082;
        setCoinVisualState('AIR', 'CHAIN TOSS // WAIT FOR FLASH...', `COMBO ${comboCount}x // KEEP GOING`);
      }
    } else if (coinState === 'MISSED') {
      coinY *= 0.85;
      if (now >= stateTimer) {
        coinY = 0;
        setCoinVisualState('IDLE', idleText, 'ULTRARICOSHOT // READY');
      }
    }
  }

  zBuffer.fill(0);
  charBuffer.fill(0);

  const cosY = Math.cos(spinY);
  const sinY = Math.sin(spinY);
  const cosX = Math.cos(spinX);
  const sinX = Math.sin(spinX);

  const halfW = WIDTH * 0.5;
  const halfH = HEIGHT * 0.5;
  const R = 0.96;
  const halfThick = 0.11;

  // 1. Аверс и реверс монетки с рельефным ободком и звездой
  for (let r = 0; r <= R; r += 0.045) {
    const stepTheta = r < 0.15 ? 0.35 : 0.045 / r;
    const isRim = r > 0.80;

    for (let theta = 0; theta < 6.2832; theta += stepTheta) {
      const x0 = r * Math.cos(theta);
      const y0 = r * Math.sin(theta);

      // Рельеф 4-лучевой звезды в центре монеты
      const starWave = Math.abs(Math.cos(theta * 2.0));
      const isStar = !isRim && r < 0.62 && r < (0.22 + starWave * 0.38);
      const relief = isRim ? 0.035 : (isStar ? 0.03 : 0.0);

      for (let side = -1; side <= 1; side += 2) {
        const z0 = side * (halfThick + relief);

        const x1 = x0 * cosY + z0 * sinY;
        const z1 = -x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX + coinY;
        const z2 = y0 * sinX + z1 * cosX + 4.1;

        if (z2 <= 0.1) continue;
        const ooz = 1 / z2;
        const xp = (halfW + 52.0 * ooz * x1) | 0;
        const yp = (halfH - 26.0 * ooz * y2) | 0;

        if (xp >= 0 && xp < WIDTH && yp >= 0 && yp < HEIGHT) {
          const idx = xp + yp * WIDTH;
          if (ooz > zBuffer[idx]) {
            zBuffer[idx] = ooz;
            const nz1 = side * cosY;
            const nz2 = nz1 * cosX;
            let lum = 0.35 + Math.abs(nz2) * 0.55;
            if (isRim || isStar) lum += 0.18;
            if (coinState === 'FLASH') lum = 1.0;
            charBuffer[idx] = Math.max(1, Math.min(CHARS_MAX, (lum * CHARS_MAX) | 0));
          }
        }
      }
    }
  }

  // 2. Ребристый гурт (боковая стенка монеты)
  for (let theta = 0; theta < 6.2832; theta += 0.035) {
    const x0 = R * Math.cos(theta);
    const y0 = R * Math.sin(theta);
    const rib = Math.sin(theta * 24.0) * 0.12;

    for (let z0 = -halfThick; z0 <= halfThick; z0 += 0.045) {
      const x1 = x0 * cosY + z0 * sinY;
      const z1 = -x0 * sinY + z0 * cosY;
      const y2 = y0 * cosX - z1 * sinX + coinY;
      const z2 = y0 * sinX + z1 * cosX + 4.1;

      if (z2 <= 0.1) continue;
      const ooz = 1 / z2;
      const xp = (halfW + 52.0 * ooz * x1) | 0;
      const yp = (halfH - 26.0 * ooz * y2) | 0;

      if (xp >= 0 && xp < WIDTH && yp >= 0 && yp < HEIGHT) {
        const idx = xp + yp * WIDTH;
        if (ooz > zBuffer[idx]) {
          zBuffer[idx] = ooz;
          const lum = coinState === 'FLASH' ? 1.0 : Math.max(0.25, 0.65 + rib);
          charBuffer[idx] = Math.max(1, Math.min(CHARS_MAX, (lum * CHARS_MAX) | 0));
        }
      }
    }
  }

  let frame = '';
  for (let row = 0; row < HEIGHT; row++) {
    const offset = row * WIDTH;
    let line = '';
    for (let col = 0; col < WIDTH; col++) {
      line += CHARS.charAt(charBuffer[offset + col]);
    }
    frame += line + '\n';
  }
  canvasEl.textContent = frame;

  if (now >= hitstopUntil) {
    const spinSpeed = (coinState === 'IDLE' ? 0.032 : 0.14) * weSpeedMultiplier;
    spinY += spinSpeed;
    spinX = coinState === 'IDLE' ? Math.sin(spinY * 0.4) * 0.28 : spinX + spinSpeed * 0.7;
  }

  rafId = requestAnimationFrame(renderCoin);
}

rafId = requestAnimationFrame(renderCoin);

// Системный аудиовизуализатор CAVA
const BANDS = 36;
const eqContainer = document.getElementById('cava-eq');
const barElements = Array.from({ length: BANDS }, () => {
  const bar = document.createElement('i');
  eqContainer.appendChild(bar);
  return bar;
});
const smoothedValues = new Float32Array(BANDS).fill(0.06);
let audioGain = 1.8;

const statusEl = document.getElementById('cava-status');
const peakEl = document.getElementById('cava-peak');

function handleSystemAudio(audioArray) {
  if (isWallpaperPaused || activeWorkspace !== '2' || !Array.isArray(audioArray) || audioArray.length < 128) return;

  let maxVal = 0;
  for (let i = 0; i < BANDS; i++) {
    const idx = ((i / BANDS) * 64) | 0;
    const left = Number.isFinite(audioArray[idx]) ? audioArray[idx] : 0;
    const right = Number.isFinite(audioArray[idx + 64]) ? audioArray[idx + 64] : 0;
    const raw = ((left + right) * 0.5) * audioGain;
    const target = Math.min(1.0, Math.max(0.06, raw));

    if (target > smoothedValues[i]) {
      smoothedValues[i] = target;
    } else {
      smoothedValues[i] = Math.max(0.06, smoothedValues[i] * 0.82);
    }

    barElements[i].style.transform = `scaleY(${smoothedValues[i].toFixed(3)})`;
    if (smoothedValues[i] > maxVal) maxVal = smoothedValues[i];
  }

  if (maxVal > 0.1) {
    statusEl.textContent = 'STREAM: ACTIVE';
    peakEl.textContent = `PEAK: ${Math.round(maxVal * 100)}%`;
  } else {
    statusEl.textContent = 'IDLE // SILENCE';
    peakEl.textContent = 'PEAK: 0%';
  }
}

if (window.wallpaperRegisterAudioListener) {
  window.wallpaperRegisterAudioListener(handleSystemAudio);
}

// Настройки Wallpaper Engine
window.wallpaperPropertyListener = {
  applyUserProperties: function (p) {
    if (!p) return;
    if (p.schemecolor && p.schemecolor.value) {
      const rgb = p.schemecolor.value.split(' ').map(c => Math.min(255, Math.max(0, Math.ceil(parseFloat(c) * 255))));
      if (rgb.length === 3 && rgb.every(Number.isFinite)) {
        const hex = '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
        setAccent(hex, `${hex}73`);
      }
    }
    if (p.startworkspace && p.startworkspace.value) {
      switchWorkspace(p.startworkspace.value);
    }
    if (p.customwallpaper !== undefined) {
      const val = (p.customwallpaper.value || '').trim();
      const layer = document.getElementById('wallpaper-layer');
      if (layer) {
        if (!val) {
          layer.style.backgroundImage = '';
        } else {
          const clean = val.replace(/\/g, '/').replace(/^file:\/\/\/+/i, '');
          layer.style.backgroundImage = `url('file:///${encodeURI(clean)}')`;
        }
      }
    }
    if (p.bgbrightness && Number.isFinite(p.bgbrightness.value)) {
      const b = Math.min(1.0, Math.max(0.05, p.bgbrightness.value / 100));
      document.documentElement.style.setProperty('--bg-brightness', b.toFixed(2));
    }
    if (p.winopacity && Number.isFinite(p.winopacity.value)) {
      const a = Math.min(1.0, Math.max(0.15, p.winopacity.value / 100));
      document.documentElement.style.setProperty('--win-alpha', a.toFixed(2));
    }
    if (p.rotationspeed && Number.isFinite(p.rotationspeed.value)) {
      weSpeedMultiplier = Math.min(5.0, Math.max(0.1, p.rotationspeed.value));
    }
    if (p.audiogain && Number.isFinite(p.audiogain.value)) {
      audioGain = Math.min(6.0, Math.max(0.1, p.audiogain.value));
    }
    if (p.ws1calm && typeof p.ws1calm.value === 'string') {
      idleText = p.ws1calm.value;
      if (coinState === 'IDLE') quoteEl.textContent = idleText;
    }
    if (p.ws1rage && typeof p.ws1rage.value === 'string') {
      parryText = p.ws1rage.value;
    }
    if (p.fetchhost && typeof p.fetchhost.value === 'string') {
      const parts = p.fetchhost.value.split('@');
      document.getElementById('host-user').textContent = parts || '';
      document.getElementById('host-machine').textContent = parts.slice(1).join('@') || '';
    }
    if (p.fetchos && typeof p.fetchos.value === 'string') {
      document.getElementById('fetch-os-val').textContent = p.fetchos.value;
    }
    if (p.fetchwm && typeof p.fetchwm.value === 'string') {
      document.getElementById('fetch-wm-val').textContent = p.fetchwm.value;
    }
    if (p.fetchstack && typeof p.fetchstack.value === 'string') {
      document.getElementById('fetch-stack-val').textContent = p.fetchstack.value;
    }
    if (p.socialgh && typeof p.socialgh.value === 'string') {
      currentGhHandle = p.socialgh.value;
      document.getElementById('gh-handle-val').textContent = currentGhHandle;
    }
    if (p.socialtg && typeof p.socialtg.value === 'string') {
      currentTgHandle = p.socialtg.value;
      document.getElementById('tg-handle-val').textContent = currentTgHandle;
    }
  },
  setPaused: function (isPaused) {
    isWallpaperPaused = Boolean(isPaused);
    if (isWallpaperPaused) {
      stopClock();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      startClock();
      if (activeWorkspace === '1' && rafId === null) {
        rafId = requestAnimationFrame(renderCoin);
      }
    }
  }
};
