/* ==========================================================================
   JAY-OS // INTERACTIVE NOTHING OS PORTFOLIO RUNTIME
   Dot-matrix LED canvas, Glyph Interface pulse engine, PHT clock ring,
   Web Audio tactile ticks, project inspector, GitHub live sync, & motion.
   ========================================================================== */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. OPTIONAL TACTILE UI SOUND ENGINE (Web Audio API — off by default)
     ------------------------------------------------------------------------ */
  let sfxEnabled = false;
  let audioCtx = null;

  function playTick(freq = 640, duration = 0.028, type = 'triangle', gainPeak = 0.04) {
    if (!sfxEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainPeak, audioCtx.currentTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration + 0.01);
    } catch (_) {
      // Ignore audio restrictions silently
    }
  }

  /* ------------------------------------------------------------------------
     2. TOAST NOTIFICATION HELPER
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('osToast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     3. BOOT SEQUENCE OVERLAY
     ------------------------------------------------------------------------ */
  const bootOverlay = document.getElementById('bootOverlay');
  const bootSkip = document.getElementById('bootSkip');

  function dismissBoot() {
    if (!bootOverlay || bootOverlay.classList.contains('is-hidden')) return;
    bootOverlay.classList.add('is-hidden');
    try {
      sessionStorage.setItem('jayos_booted', '1');
    } catch (_) { }
  }

  if (bootOverlay) {
    let alreadyBooted = false;
    try {
      alreadyBooted = sessionStorage.getItem('jayos_booted') === '1';
    } catch (_) { }

    if (prefersReducedMotion || alreadyBooted) {
      bootOverlay.classList.add('is-hidden');
    } else {
      setTimeout(dismissBoot, 1250);
    }

    if (bootSkip) {
      bootSkip.addEventListener('click', dismissBoot);
    }
    bootOverlay.addEventListener('click', (e) => {
      if (e.target === bootOverlay) dismissBoot();
    });
  }

  /* ------------------------------------------------------------------------
     4. THEME SWITCHER (DARK / LIGHT NOTHING OS)
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeLabel) themeLabel.textContent = theme.toUpperCase();
    if (themeColorMeta) themeColorMeta.setAttribute('content', theme === 'dark' ? '#000000' : '#f2f2ee');
    try {
      localStorage.setItem('jayos_theme', theme);
    } catch (_) { }
  }

  try {
    const saved = localStorage.getItem('jayos_theme');
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
  } catch (_) { }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      playTick(next === 'dark' ? 520 : 760, 0.035);
      showToast(`THEME // ${next.toUpperCase()} MODE`);
    });
  }

  const sfxToggle = document.getElementById('sfxToggle');
  if (sfxToggle) {
    sfxToggle.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      sfxToggle.setAttribute('aria-pressed', String(sfxEnabled));
      sfxToggle.classList.toggle('is-active', sfxEnabled);
      if (sfxEnabled) playTick(880, 0.04, 'sine', 0.05);
      showToast(`TACTILE SFX // ${sfxEnabled ? 'ENABLED' : 'MUTED'}`);
    });
  }

  /* ------------------------------------------------------------------------
     5. LIVE PHILIPPINE CLOCK (STATUS BAR + CIRCULAR DOT-RING WIDGET)
     ------------------------------------------------------------------------ */
  const statusClock = document.getElementById('statusClock');
  const widgetTimeHM = document.getElementById('widgetTimeHM');
  const widgetTimeSec = document.getElementById('widgetTimeSec');
  const clockDate = document.getElementById('clockDate');
  const clockRingCanvas = document.getElementById('clockRingCanvas');
  const clockCtx = clockRingCanvas ? clockRingCanvas.getContext('2d') : null;

  function getPHTimeParts() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Manila',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: 'short',
      hour12: false
    }).formatToParts(now);

    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return {
      h: map.hour || '00',
      m: map.minute || '00',
      s: map.second || '00',
      sNum: parseInt(map.second || '0', 10),
      dateStr: `${(map.month || 'DEC').toUpperCase()} ${map.day || '30'}`
    };
  }

  function drawClockRing(secondValue) {
    if (!clockCtx || !clockRingCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 144;
    if (clockRingCanvas.width !== size * dpr) {
      clockRingCanvas.width = size * dpr;
      clockRingCanvas.height = size * dpr;
    }
    clockCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    clockCtx.clearRect(0, 0, size, size);

    const isLight = root.getAttribute('data-theme') === 'light';
    const cx = size / 2;
    const cy = size / 2;
    const radius = 62;
    const totalDots = 60;

    for (let i = 0; i < totalDots; i++) {
      const angle = (i / totalDots) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const isQuarter = i % 5 === 0;
      const isCurrent = i === secondValue;
      const isPassed = i < secondValue;

      clockCtx.beginPath();
      clockCtx.arc(x, y, isCurrent ? 3.2 : isQuarter ? 2.1 : 1.35, 0, Math.PI * 2);

      if (isCurrent) {
        clockCtx.fillStyle = '#d71921';
        clockCtx.shadowColor = 'rgba(215, 25, 33, 0.85)';
        clockCtx.shadowBlur = 8;
      } else if (isPassed) {
        clockCtx.fillStyle = isLight ? 'rgba(11,11,13,0.72)' : 'rgba(245,245,247,0.75)';
        clockCtx.shadowBlur = 0;
      } else {
        clockCtx.fillStyle = isLight ? 'rgba(11,11,13,0.16)' : 'rgba(245,245,247,0.16)';
        clockCtx.shadowBlur = 0;
      }
      clockCtx.fill();
      clockCtx.shadowBlur = 0;
    }
  }

  let latestTimeStr = '00:00';
  function updateClock() {
    const t = getPHTimeParts();
    latestTimeStr = `${t.h}:${t.m}`;
    if (statusClock) statusClock.textContent = latestTimeStr;
    if (widgetTimeHM) widgetTimeHM.textContent = latestTimeStr;
    if (widgetTimeSec) widgetTimeSec.textContent = `:${t.s}`;
    if (clockDate) clockDate.textContent = t.dateStr;
    drawClockRing(t.sNum);
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* ------------------------------------------------------------------------
     6. INTERACTIVE DOT-MATRIX LED CANVAS (NOTHING PHONE STYLE)
     ------------------------------------------------------------------------ */
  const matrixCanvas = document.getElementById('dotMatrixCanvas');
  const mCtx = matrixCanvas ? matrixCanvas.getContext('2d') : null;
  const COLS = 31;
  const ROWS = 13;
  let matrixMode = 'JAY';
  let pointer = { x: -999, y: -999, active: false };
  const ripples = [];

  // 5x7 Pixel Font Bitmaps for crisp dot-matrix text
  const FONT_5X7 = {
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ':': ['000', '010', '010', '000', '010', '010', '000'],
    '.': ['00', '00', '00', '00', '00', '11', '11']
  };

  function buildTextGrid(str) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const glyphs = str.split('').map((ch) => FONT_5X7[ch] || FONT_5X7['.']);
    const totalWidth = glyphs.reduce((acc, g) => acc + g[0].length, 0) + (glyphs.length - 1) * 1;
    let startX = Math.floor((COLS - totalWidth) / 2);
    const startY = Math.floor((ROWS - 7) / 2);

    glyphs.forEach((g, idx) => {
      const isLastDot = str[idx] === '.';
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === '1') {
            const gx = startX + c;
            const gy = startY + r;
            if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) {
              grid[gy][gx] = isLastDot ? 2 : 1; // 2 = Nothing Red accent
            }
          }
        }
      }
      startX += g[0].length + 1;
    });
    return grid;
  }

  function renderDotMatrix(timestamp) {
    if (!mCtx || !matrixCanvas) return;
    const t = timestamp * 0.001;
    const w = matrixCanvas.width;
    const h = matrixCanvas.height;
    mCtx.clearRect(0, 0, w, h);

    const padX = 14;
    const padY = 14;
    const stepX = (w - padX * 2) / (COLS - 1);
    const stepY = (h - padY * 2) / (ROWS - 1);

    let textGrid = null;
    if (matrixMode === 'JAY') textGrid = buildTextGrid('JAY.');
    else if (matrixMode === 'DEV') textGrid = buildTextGrid('DEV.');
    else if (matrixMode === 'TIME') textGrid = buildTextGrid(latestTimeStr);

    // Prune finished ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (t - ripples[i].start > 1.35) ripples.splice(i, 1);
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = padX + c * stepX;
        const y = padY + r * stepY;

        let energy = 0.09;
        let isRed = false;

        if (textGrid) {
          const cell = textGrid[r][c];
          if (cell === 1) {
            energy = 0.88 + 0.12 * Math.sin(t * 2.8 + c * 0.25);
          } else if (cell === 2) {
            energy = 1;
            isRed = true;
          } else {
            // Subtle scanner shimmer
            const scanX = ((t * 10) % (COLS + 8)) - 4;
            const dScan = Math.abs(c - scanX);
            if (dScan < 2.2) energy = Math.max(energy, 0.24 - dScan * 0.07);
          }
        } else if (matrixMode === 'WAVE') {
          const waveY = (ROWS - 1) / 2 + Math.sin(c * 0.38 + t * 3.1) * 3.6 + Math.cos(c * 0.18 - t * 1.9) * 1.2;
          const dist = Math.abs(r - waveY);
          if (dist < 1.15) {
            energy = 1 - dist * 0.4;
            if (c % 6 === 0 && dist < 0.7) isRed = true;
          } else if (dist < 2.3) {
            energy = 0.25;
          }
        } else if (matrixMode === 'PULSE') {
          const cx = (COLS - 1) / 2;
          const cy = (ROWS - 1) / 2;
          const dist = Math.hypot((c - cx) * 0.72, r - cy);
          const ring = (t * 6.2) % 13;
          const diff = Math.abs(dist - ring);
          if (diff < 1.2) {
            energy = 1 - diff * 0.55;
            if (ring < 4.2) isRed = true;
          }
          if (dist < 1.4) {
            energy = 1;
            isRed = true;
          }
        }

        // Pointer proximity glow
        if (pointer.active) {
          const dp = Math.hypot(x - pointer.x, y - pointer.y);
          if (dp < 44) {
            const boost = 1 - dp / 44;
            energy = Math.min(1, energy + boost * 0.85);
            if (dp < 16) isRed = true;
          }
        }

        // Click ripples
        for (const rip of ripples) {
          const age = t - rip.start;
          const rad = age * 210;
          const dr = Math.abs(Math.hypot(x - rip.x, y - rip.y) - rad);
          if (dr < 16) {
            const intensity = (1 - dr / 16) * (1 - age / 1.35);
            energy = Math.min(1, energy + intensity);
            if (intensity > 0.35) isRed = true;
          }
        }

        const radius = 2.0 + energy * 1.9;
        mCtx.beginPath();
        mCtx.arc(x, y, radius, 0, Math.PI * 2);
        if (isRed) {
          mCtx.fillStyle = `rgba(215, 25, 33, ${Math.min(1, energy + 0.15)})`;
          mCtx.shadowColor = 'rgba(215, 25, 33, 0.85)';
          mCtx.shadowBlur = 9;
        } else {
          mCtx.fillStyle = `rgba(245, 245, 247, ${energy})`;
          mCtx.shadowColor = 'rgba(255, 255, 255, 0.45)';
          mCtx.shadowBlur = energy > 0.7 ? 5 : 0;
        }
        mCtx.fill();
        mCtx.shadowBlur = 0;
      }
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(renderDotMatrix);
    }
  }

  if (matrixCanvas) {
    const updatePointer = (evt) => {
      const rect = matrixCanvas.getBoundingClientRect();
      pointer.x = ((evt.clientX - rect.left) / rect.width) * matrixCanvas.width;
      pointer.y = ((evt.clientY - rect.top) / rect.height) * matrixCanvas.height;
      pointer.active = true;
    };

    matrixCanvas.addEventListener('pointermove', updatePointer);
    matrixCanvas.addEventListener('pointerleave', () => { pointer.active = false; });
    matrixCanvas.addEventListener('pointerdown', (evt) => {
      updatePointer(evt);
      ripples.push({ x: pointer.x, y: pointer.y, start: performance.now() * 0.001 });
      playTick(720, 0.03);
      if (prefersReducedMotion) renderDotMatrix(performance.now());
    });

    document.querySelectorAll('.mode-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        matrixMode = btn.getAttribute('data-mode') || 'JAY';
        ripples.push({ x: matrixCanvas.width / 2, y: matrixCanvas.height / 2, start: performance.now() * 0.001 });
        playTick(680, 0.025);
        if (prefersReducedMotion) renderDotMatrix(performance.now());
      });
    });

    requestAnimationFrame(renderDotMatrix);
  }

  /* ------------------------------------------------------------------------
     7. INTERACTIVE NOTHING PHONE GLYPH PULSE ENGINE
     ------------------------------------------------------------------------ */
  const glyphWidget = document.getElementById('glyphWidget');
  const glyphTriggerBtn = document.getElementById('glyphTriggerBtn');
  const glyphHeaderBtn = document.getElementById('glyphHeaderBtn');
  const glyphStateText = document.getElementById('glyphStateText');
  const glyphSegments = Array.from(document.querySelectorAll('[data-seg]'));
  let glyphRunning = false;

  function runGlyphSequence() {
    if (glyphRunning || !glyphSegments.length) return;
    glyphRunning = true;
    if (glyphWidget) glyphWidget.classList.add('is-pulsing');
    if (glyphHeaderBtn) glyphHeaderBtn.classList.add('is-active');
    if (glyphStateText) glyphStateText.textContent = 'PULSING';

    const steps = [
      { segs: ['1'], delay: 0, freq: 520 },
      { segs: ['1', '2'], delay: 120, freq: 620 },
      { segs: ['2', '3'], delay: 240, freq: 720 },
      { segs: ['3', '4'], delay: 360, freq: 820 },
      { segs: ['4', '5', '6'], delay: 490, freq: 920 },
      { segs: ['1', '2', '3', '4', '5', '6'], delay: 650, freq: 1040 },
      { segs: [], delay: 980, freq: 0 }
    ];

    steps.forEach((step) => {
      setTimeout(() => {
        glyphSegments.forEach((el) => {
          el.classList.toggle('lit', step.segs.includes(el.getAttribute('data-seg')));
        });
        if (step.freq) playTick(step.freq, 0.045, 'sine', 0.035);
      }, step.delay);
    });

    setTimeout(() => {
      glyphRunning = false;
      if (glyphWidget) glyphWidget.classList.remove('is-pulsing');
      if (glyphHeaderBtn) glyphHeaderBtn.classList.remove('is-active');
      if (glyphStateText) glyphStateText.textContent = 'IDLE';
    }, 1060);
  }

  if (glyphTriggerBtn) {
    glyphTriggerBtn.addEventListener('click', runGlyphSequence);
  }
  if (glyphHeaderBtn) {
    glyphHeaderBtn.addEventListener('click', () => {
      runGlyphSequence();
      showToast('GLYPH INTERFACE // SEQUENCE FIRED');
    });
  }

  /* ------------------------------------------------------------------------
     8. HERO ROLE CYCLER (DOT-MATRIX SCRAMBLE EFFECT)
     ------------------------------------------------------------------------ */
  const roleCycler = document.getElementById('roleCycler');
  const ROLES = [
    'BSIT STUDENT & LEARNER',
    'STILL LEARNING EVERY DAY',
    'MOBILE & WEB HOBBYIST',
    'UNREAL & 3D ENTHUSIAST'
  ];
  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/.';
  let roleIndex = 0;

  function scrambleTo(target) {
    if (!roleCycler) return;
    if (prefersReducedMotion) {
      roleCycler.textContent = target;
      return;
    }
    let frame = 0;
    const totalFrames = 18;
    const interval = setInterval(() => {
      const resolved = Math.floor((frame / totalFrames) * target.length);
      let out = '';
      for (let i = 0; i < target.length; i++) {
        if (target[i] === ' ') out += ' ';
        else if (i < resolved) out += target[i];
        else out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
      roleCycler.textContent = out;
      frame++;
      if (frame > totalFrames) {
        clearInterval(interval);
        roleCycler.textContent = target;
      }
    }, 32);
  }

  if (roleCycler) {
    setInterval(() => {
      roleIndex = (roleIndex + 1) % ROLES.length;
      scrambleTo(ROLES[roleIndex]);
    }, 3400);
  }

  /* ------------------------------------------------------------------------
     9. PROJECT FILTERING & QUICK-VIEW MODAL SHEET
     ------------------------------------------------------------------------ */
  const PROJECT_SPECS = {
    tamo: {
      code: 'PRJ_01 // PERSONAL MOBILE APP · KMP',
      title: 'TAMO — Offline-First Fitness & Bukang-Liwayway',
      summary: 'A personal Android & iOS fitness project I\'ve been working on with Kotlin Multiplatform and Compose. It\'s my way of learning cross-platform development while building an offline workout tracker and a small Philippine folklore survival mode.',
      highlights: [
        '156 exercises with form guides and muscle highlights I\'ve been steadily refining.',
        'FLEX outdoor GPS route tracking, pace splits, and offline map caching.',
        'Bukang-Liwayway survival mode inspired by Philippine folklore, with a companion wardrobe.',
        'Kept 100% offline-first and ad-free with no account required.'
      ],
      tags: ['Kotlin Multiplatform', 'Compose UI', 'Android & iOS', 'GPS / Maps', '3D Form Guides'],
      links: [
        { label: 'VISIT WEBSITE ↗', href: 'https://jay-lab27.github.io/tamo/', primary: true },
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/tamo', primary: false }
      ]
    },
    hari: {
      code: 'PRJ_02 // PERSONAL MOBILE APP · ANDROID',
      title: 'HARI — Philippine Commute Companion',
      summary: 'An ongoing Android project I started in Daet, Camarines Norte to help make everyday Philippine commutes a little clearer — with offline OpenStreetMap routing, custom local fare presets, and bilingual English/Filipino help.',
      highlights: [
        'Offline Philippine map browsing and road routing using MapLibre and GraphHopper.',
        'GPS distance and running fare estimates based on user-configured tariff presets.',
        'English & Filipino commuter guidance with local-only trip history and no sign-up.',
        'Always open to commuter feedback through the HARI support portal.'
      ],
      tags: ['Android', 'MapLibre', 'GraphHopper', 'GPS Metering', 'Offline-First'],
      links: [
        { label: 'VISIT HARI SITE ↗', href: 'https://jay-lab27.github.io/', primary: true },
        { label: 'FEEDBACK PORTAL ↗', href: 'https://jay-lab27.github.io/hari-feedback/', primary: false }
      ]
    },
    specimen: {
      code: 'PRJ_03 // INDIE HORROR PROJECT · UNREAL ENGINE',
      title: 'The Specimen — 3D Horror Game',
      summary: 'A 3D survival horror game I\'ve been building in Unreal Engine while teaching myself 3D modeling and asset workflows in Blender and Autodesk 3ds Max.',
      highlights: [
        'Built in Unreal Engine as a hands-on way to learn horror lighting, fog, and Blueprints.',
        'Practiced creating original 3D props and environment assets in Blender and 3ds Max.',
        'Learning how to balance atmospheric visuals with smooth real-time performance.',
        'Still iterating and happy to hear feedback from fellow game dev enthusiasts.'
      ],
      tags: ['Unreal Engine', 'Blender', 'Autodesk 3ds Max', '3D Modeling', 'Horror Game Dev'],
      links: [
        { label: 'ASK ABOUT THE PROJECT', href: '#contact', primary: true },
        { label: 'GITHUB PROFILE ↗', href: 'https://github.com/Jay-lab27', primary: false }
      ]
    },
    'hari-feedback': {
      code: 'PRJ_04 // WEB PORTAL',
      title: 'HARI Feedback & Support Portal',
      summary: 'A simple web page where HARI testers and commuters can share bug reports, suggestions, or questions.',
      highlights: [
        'Lightweight static site hosted on GitHub Pages.',
        'Helps collect device info and reproduction steps while respecting user privacy.'
      ],
      tags: ['JavaScript', 'HTML5', 'CSS3', 'GitHub Pages'],
      links: [
        { label: 'OPEN PORTAL ↗', href: 'https://jay-lab27.github.io/hari-feedback/', primary: true },
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/hari-feedback', primary: false }
      ]
    },
    payroll: {
      code: 'PRJ_05 // DESKTOP APPLICATION',
      title: 'Payroll Management System',
      summary: 'A desktop payroll system I built to organize employee lists, attendance records, deductions, and salary calculations.',
      highlights: [
        'Handles basic net pay computation with attendance, overtime, and deductions.',
        'Great hands-on practice in structuring desktop forms and local records.'
      ],
      tags: ['Desktop App', 'Payroll Logic', 'Database', 'CRUD'],
      links: [
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/Payroll-Management-System-Done-Desktop-APP', primary: true }
      ]
    },
    greencalc: {
      code: 'PRJ_06 // COMMISSIONED UTILITY',
      title: 'GreenCalc',
      summary: 'A small commissioned calculator app I helped build with a clean, straightforward layout.',
      highlights: [
        'Tailored around the requested calculation workflow with clear inputs.',
        'Helpful experience building software to fit someone else\'s requirements.'
      ],
      tags: ['Commission', 'Desktop Utility', 'UI Design'],
      links: [
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/GreenCalc-Commision-Done', primary: true }
      ]
    },
    piecewise: {
      code: 'PRJ_07 // COMMISSIONED MATH TOOL',
      title: 'Piecewise Function Grapher',
      summary: 'A commissioned math graphing tool I worked on for entering and visualizing multi-interval piecewise functions.',
      highlights: [
        'Plots conditional sub-functions across separate numerical domains.',
        'Fun exercise in combining math logic with simple visual plotting.'
      ],
      tags: ['Math Plotting', 'Commission', 'Graphing UI'],
      links: [
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/Piecewise-Grapher', primary: true }
      ]
    },
    clothing: {
      code: 'PRJ_08 // WEB PRACTICE',
      title: 'Legitimized Clothing Web',
      summary: 'A streetwear storefront practice site built while learning responsive HTML/CSS grids and layouts.',
      highlights: [
        'Practiced responsive product cards with plain HTML5, CSS3, and JavaScript.',
        'Hosted on GitHub Pages for easy viewing on desktop and mobile.'
      ],
      tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI'],
      links: [
        { label: 'OPEN SITE ↗', href: 'https://jay-lab27.github.io/Legitimized-Clothing-Web/', primary: true },
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/Legitimized-Clothing-Web', primary: false }
      ]
    },
    'vbnet-db': {
      code: 'PRJ_09 // SCHOOL PROJECT',
      title: 'VB.NET & MySQL Database System',
      summary: 'An earlier BSIT database project connecting VB.NET desktop forms to a MySQL backend for basic CRUD practice.',
      highlights: [
        'Practiced Create, Read, Update, and Delete queries with MySQL.',
        'Helped me build my foundations in relational tables and form validation.'
      ],
      tags: ['VB.NET', 'MySQL', 'SQL', 'Desktop CRUD'],
      links: [
        { label: 'VIEW GITHUB REPO ↗', href: 'https://github.com/Jay-lab27/DATABASE-project-VB.net-And-MySQL', primary: true }
      ]
    }
  };

  // Filter Pills
  const filterPills = document.querySelectorAll('.filter-pill');
  const projectCards = document.querySelectorAll('.project-card');

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.getAttribute('data-filter');
      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('active', active);
        p.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        const show = filter === 'all' || cat === filter;
        card.classList.toggle('is-filtered-out', !show);
      });
      playTick(620, 0.025);
    });
  });

  // Quick-View Modal
  const modalBackdrop = document.getElementById('projectModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCode = document.getElementById('modalCode');
  const modalTitle = document.getElementById('modalTitle');
  const modalSummary = document.getElementById('modalSummary');
  const modalHighlights = document.getElementById('modalHighlights');
  const modalTags = document.getElementById('modalTags');
  const modalActions = document.getElementById('modalActions');
  let lastFocusedEl = null;

  function openProjectModal(projectId) {
    const spec = PROJECT_SPECS[projectId];
    if (!spec || !modalBackdrop) return;
    lastFocusedEl = document.activeElement;

    modalCode.innerHTML = `<span class="red-dot"></span>${spec.code}`;
    modalTitle.textContent = spec.title;
    modalSummary.textContent = spec.summary;

    modalHighlights.innerHTML = '';
    spec.highlights.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      modalHighlights.appendChild(li);
    });

    modalTags.innerHTML = '';
    spec.tags.forEach((tag) => {
      const span = document.createElement('span');
      span.className = 'tech-tag';
      span.textContent = tag;
      modalTags.appendChild(span);
    });

    modalActions.innerHTML = '';
    spec.links.forEach((link) => {
      const a = document.createElement('a');
      a.className = link.primary ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
      a.href = link.href;
      if (link.href.startsWith('http')) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else if (link.href.startsWith('#')) {
        a.addEventListener('click', closeProjectModal);
      }
      a.textContent = link.label;
      modalActions.appendChild(a);
    });

    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (modalCloseBtn) modalCloseBtn.focus();
    playTick(760, 0.03);
  }

  function closeProjectModal() {
    if (!modalBackdrop || modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
    playTick(480, 0.025);
  }

  document.querySelectorAll('[data-inspect]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.getAttribute('data-inspect')));
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProjectModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeProjectModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dismissBoot();
      closeProjectModal();
    }
  });

  /* ------------------------------------------------------------------------
     10. SKILLS QUICK SETTINGS INSPECTOR
     ------------------------------------------------------------------------ */
  const skillTiles = document.querySelectorAll('.qs-tile');
  const inspectorPct = document.getElementById('inspectorPct');
  const inspectorTitle = document.getElementById('inspectorTitle');
  const inspectorNote = document.getElementById('inspectorNote');
  const skillDialArc = document.getElementById('skillDialArc');
  const inspectorDots = document.getElementById('inspectorDots');

  function updateInspector(tile) {
    if (!tile) return;
    const name = tile.getAttribute('data-skill') || '';
    const level = parseInt(tile.getAttribute('data-level') || '65', 10);
    const stage = tile.getAttribute('data-stage') || 'LEARNING';
    const note = tile.getAttribute('data-note') || '';

    if (inspectorTitle) inspectorTitle.textContent = name;
    if (inspectorPct) inspectorPct.textContent = stage;
    if (inspectorNote) inspectorNote.textContent = note;

    if (skillDialArc) {
      const circumference = 2 * Math.PI * 56; // ~351.86
      const offset = circumference * (1 - level / 100);
      skillDialArc.style.strokeDasharray = `${circumference}`;
      skillDialArc.style.strokeDashoffset = `${offset}`;
    }

    if (inspectorDots) {
      const activeCount = Math.round(level / 10);
      inspectorDots.innerHTML = '';
      for (let i = 0; i < 10; i++) {
        const dot = document.createElement('span');
        dot.className = 'ins-dot';
        if (i < activeCount) dot.classList.add(i >= 8 ? 'hot' : 'filled');
        inspectorDots.appendChild(dot);
      }
    }
  }

  skillTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      skillTiles.forEach((t) => t.classList.remove('active'));
      tile.classList.add('active');
      updateInspector(tile);
      playTick(690, 0.028);
    });
  });

  updateInspector(document.querySelector('.qs-tile.active'));

  /* ------------------------------------------------------------------------
     11. GITHUB PUBLIC TELEMETRY SYNC + DOT-MATRIX ACTIVITY BARS
     ------------------------------------------------------------------------ */
  const ghRepoCount = document.getElementById('ghRepoCount');
  const ghStatusText = document.getElementById('ghStatusText');
  const ghActivityBars = document.getElementById('ghActivityBars');

  function renderDotBars(levels) {
    if (!ghActivityBars) return;
    ghActivityBars.innerHTML = '';
    const maxDots = 5;
    levels.forEach((lvl) => {
      const col = document.createElement('div');
      col.className = 'gh-bar-col';
      for (let i = 0; i < maxDots; i++) {
        const dot = document.createElement('span');
        dot.className = 'gh-bar-dot';
        if (i < lvl) {
          dot.classList.add(i === maxDots - 1 ? 'peak' : 'on');
        }
        col.appendChild(dot);
      }
      ghActivityBars.appendChild(col);
    });
  }

  // Immediate aesthetic fallback bars
  renderDotBars([2, 4, 3, 5, 4, 2, 5, 3, 4, 5, 3, 4, 2, 5]);

  fetch('https://api.github.com/users/Jay-lab27')
    .then((res) => (res.ok ? res.json() : null))
    .then((user) => {
      if (!user || typeof user.public_repos !== 'number') return;
      if (ghRepoCount) ghRepoCount.textContent = String(user.public_repos).padStart(2, '0');
      if (ghStatusText) {
        ghStatusText.textContent = `${user.public_repos} public repos on github.com/${user.login} — personal builds, school work, and practice.`;
      }
    })
    .catch(() => {
      // Keep clean static fallback silently
    });

  /* ------------------------------------------------------------------------
     12. OPERATOR PHOTO MONO FILTER & COPY EMAIL ACTION
     ------------------------------------------------------------------------ */
  const photoFilterBtn = document.getElementById('photoFilterBtn');
  const operatorPhotoFrame = document.getElementById('operatorPhotoFrame');

  if (photoFilterBtn && operatorPhotoFrame) {
    photoFilterBtn.addEventListener('click', () => {
      const isMono = operatorPhotoFrame.classList.toggle('is-mono');
      photoFilterBtn.classList.toggle('is-active', isMono);
      photoFilterBtn.setAttribute('aria-pressed', String(isMono));
      photoFilterBtn.textContent = isMono ? 'COLOR' : 'N-MONO';
      playTick(isMono ? 600 : 780, 0.03);
      showToast(`OPERATOR CAM // ${isMono ? 'NOTHING MONO' : 'TRUE COLOR'}`);
    });
  }

  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyEmailLabel = document.getElementById('copyEmailLabel');

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = 'bitdevwork@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        if (copyEmailLabel) copyEmailLabel.textContent = 'COPIED ✓';
        showToast('COPIED // bitdevwork@gmail.com');
        playTick(840, 0.04, 'sine');
        setTimeout(() => {
          if (copyEmailLabel) copyEmailLabel.textContent = 'COPY EMAIL';
        }, 2000);
      } catch (_) {
        showToast('EMAIL // bitdevwork@gmail.com');
      }
    });
  }

  /* ------------------------------------------------------------------------
     13. CARD SPOTLIGHT TRACKING, SCROLL PROGRESS, NAV SPY & REVEAL
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });
  }

  const scrollProgressFill = document.getElementById('scrollProgressFill');
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link, .dock-item'));

  function handleScroll() {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - doc.clientHeight;
    const pct = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (scrollProgressFill) scrollProgressFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;

    let activeId = sections[0] ? sections[0].id : 'overview';
    const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 40;
    if (atBottom && sections.length) {
      activeId = sections[sections.length - 1].id;
    } else {
      const marker = window.scrollY + 180;
      for (const sec of sections) {
        if (sec.offsetTop <= marker) activeId = sec.id;
      }
    }

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-section') === activeId);
    });
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // Scroll Reveal Observer
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = parseInt(entry.target.getAttribute('data-delay') || '0', 10);
            setTimeout(() => entry.target.classList.add('is-revealed'), delay);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-revealed'));
  }
})();
