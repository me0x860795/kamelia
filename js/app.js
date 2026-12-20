(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Top Scroll Progress Bar ----------
  const scrollProgress = document.getElementById('scrollProgress');
  function updateScrollProgress() {
    if (!scrollProgress) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
    scrollProgress.style.width = `${pct}%`;
  }
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  updateScrollProgress();

  // ---------- Scroll-Triggered Cinematic Reveals ----------
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- Ambient Balloons & Floating Petals ----------
  const ambientBg = document.getElementById('ambientBg');
  if (ambientBg && !prefersReducedMotion) {
    const colors = ['#ff9bc9', '#ffd77a', '#c9a8f5', '#9fdcf0', '#f7b2ce'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('div');
      b.className = 'ambient-balloon';
      b.style.left = `${8 + i * 16 + Math.random() * 6}%`;
      b.style.background = colors[i % colors.length];
      b.style.animationDuration = `${16 + Math.random() * 8}s`;
      b.style.animationDelay = `${i * 2.1}s`;
      frag.appendChild(b);
    }
    const petalColors = ['#ffd1e6', '#f7b5d4', '#e8d7ff', '#ffe6b5'];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'ambient-petal';
      p.style.left = `${Math.random() * 96}%`;
      p.style.background = petalColors[i % petalColors.length];
      p.style.animationDuration = `${10 + Math.random() * 9}s`;
      p.style.animationDelay = `${Math.random() * 10}s`;
      frag.appendChild(p);
    }
    ambientBg.appendChild(frag);
  }

  // ---------- Hero Polaroid Interactive 3D Mouse Tilt ----------
  const heroTiltWrap = document.getElementById('heroTiltWrap');
  const heroPolaroidEl = document.getElementById('heroPolaroid');
  if (heroTiltWrap && heroPolaroidEl && !prefersReducedMotion) {
    heroTiltWrap.addEventListener('mousemove', (e) => {
      if (window.innerWidth <= 960) return;
      const r = heroTiltWrap.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      heroPolaroidEl.style.transform = `rotateX(${(-ny * 5).toFixed(2)}deg) rotateY(${(nx * 6).toFixed(2)}deg) translateY(-4px)`;
    });
    heroTiltWrap.addEventListener('mouseleave', () => {
      heroPolaroidEl.style.transform = '';
    });
  }

  // ---------- Winter Holiday Snowflakes & Starlight (#snowCanvas) ----------
  const snowCanvas = document.getElementById('snowCanvas');
  const snowCtx = snowCanvas ? snowCanvas.getContext('2d') : null;
  let snowFlakes = [];
  let snowAnimId = null;

  function isWinterSeason(now = new Date()) {
    const m = now.getMonth();
    const d = now.getDate();
    return m === 11 || (m === 0 && d <= 14);
  }

  function initSnowflakes() {
    if (!snowCanvas || !snowCtx || prefersReducedMotion || !isWinterSeason()) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = window.innerWidth * dpr;
    snowCanvas.height = window.innerHeight * dpr;
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = window.innerWidth < 640 ? 28 : 52;
    snowFlakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.6 + Math.random() * 2.8,
      vy: 0.45 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.35,
      swayPhase: Math.random() * Math.PI * 2,
      gold: i % 5 === 0,
      alpha: 0.35 + Math.random() * 0.45
    }));

    if (!snowAnimId) snowAnimId = requestAnimationFrame(tickSnow);
  }

  function tickSnow() {
    if (!snowCtx) return;
    snowCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const f of snowFlakes) {
      f.swayPhase += 0.015;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.swayPhase) * 0.32;

      if (f.y > window.innerHeight + 10) {
        f.y = -10;
        f.x = Math.random() * window.innerWidth;
      }
      if (f.x > window.innerWidth + 10) f.x = -10;
      if (f.x < -10) f.x = window.innerWidth + 10;

      snowCtx.save();
      snowCtx.globalAlpha = f.alpha;
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = f.gold ? '#e8c47b' : '#ffffff';
      snowCtx.shadowColor = f.gold ? 'rgba(212, 170, 103, 0.7)' : 'rgba(255, 255, 255, 0.9)';
      snowCtx.shadowBlur = f.gold ? 8 : 6;
      snowCtx.fill();
      snowCtx.restore();
    }

    snowAnimId = requestAnimationFrame(tickSnow);
  }

  initSnowflakes();
  window.addEventListener('resize', () => {
    if (!snowCanvas || !snowCtx || !isWinterSeason() || prefersReducedMotion) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = window.innerWidth * dpr;
    snowCanvas.height = window.innerHeight * dpr;
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  });

  // ---------- Canvas Celebration Engine: Confetti & Starburst Fireworks ----------
  const confettiCanvas = document.getElementById('confettiCanvas');
  const ctx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
  let particles = [];
  let animFrameId = null;

  function resizeCanvas() {
    if (!confettiCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function ensureCanvasLoop() {
    if (!animFrameId && particles.length > 0) {
      animFrameId = requestAnimationFrame(tickParticles);
    }
  }

  function launchConfetti(originX = window.innerWidth / 2, originY = window.innerHeight * 0.35, count = 85) {
    if (!ctx || prefersReducedMotion) return;
    const palette = ['#ef6ca3', '#f5b63b', '#b48ef4', '#6bc0e5', '#6cd4a6', '#ff9ebb'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      particles.push({
        kind: 'confetti',
        x: originX, y: originY,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 4.5,
        w: 6 + Math.random() * 5, h: 4 + Math.random() * 4,
        color: palette[Math.floor(Math.random() * palette.length)],
        rotation: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.22,
        gravity: 0.22, drag: 0.985, life: 1
      });
    }
    ensureCanvasLoop();
  }

  function launchFireworks(bursts = 3) {
    if (!ctx || prefersReducedMotion) return;
    const palette = ['#ff7eb9', '#ffd166', '#c59bff', '#70d6ff', '#ff9770'];
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const cx = window.innerWidth * (0.2 + Math.random() * 0.6);
        const cy = window.innerHeight * (0.18 + Math.random() * 0.34);
        const color = palette[Math.floor(Math.random() * palette.length)];
        const count = 46;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
          const speed = 2.5 + Math.random() * 5.2;
          particles.push({
            kind: 'spark',
            x: cx, y: cy,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            r: 2.4 + Math.random() * 2.2,
            color, gravity: 0.08, drag: 0.965, life: 1
          });
        }
        ensureCanvasLoop();
      }, b * 240);
    }
  }

  function tickParticles() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => {
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'confetti') {
        p.rotation += p.vr;
        p.life -= 0.008;
      } else {
        p.life -= 0.017;
      }
      if (p.y > window.innerHeight + 30 || p.life <= 0) return false;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
      return true;
    });

    if (particles.length > 0) {
      animFrameId = requestAnimationFrame(tickParticles);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      animFrameId = null;
    }
  }

  document.getElementById('fireworksBtn')?.addEventListener('click', () => launchFireworks(3));
  document.getElementById('studioFireworksBtn')?.addEventListener('click', () => launchFireworks(4));
  document.getElementById('winterFireworksBtn')?.addEventListener('click', () => launchFireworks(4));
  document.getElementById('nyCelebrateFireworksBtn')?.addEventListener('click', () => {
    launchFireworks(5);
    launchConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 95);
  });
  document.getElementById('videoFireworksBtn')?.addEventListener('click', () => launchFireworks(3));
  document.getElementById('studioConfettiBtn')?.addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    launchConfetti(r.left + r.width / 2, r.top, 110);
  });

  // ---------- Winter Holidays Countdown & January 1st New Year Celebration ----------
  const revelionSection = document.getElementById('revelion');
  const newYearCountdownBox = document.getElementById('newYearCountdownBox');
  const newYearGreetingBox = document.getElementById('newYearGreetingBox');
  const winterKickerText = document.getElementById('winterKickerText');
  const nyTargetYearEl = document.getElementById('nyTargetYear');
  const nyTargetNumEl = document.getElementById('nyTargetNum');
  const nyCelebrateYearEl = document.getElementById('nyCelebrateYear');
  const previewNewYearBtn = document.getElementById('previewNewYearBtn');

  let forceNewYearDemo = new URLSearchParams(window.location.search).get('demo') === 'anulnou';
  let newYearFireworksFired = false;
  let newYearBurstTimer = null;

  function startNewYearFireworksShow() {
    if (newYearFireworksFired) return;
    newYearFireworksFired = true;
    launchFireworks(5);
    launchConfetti(window.innerWidth / 2, window.innerHeight * 0.25, 90);
    if (!newYearBurstTimer) {
      newYearBurstTimer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          launchFireworks(2);
        }
      }, 9000);
    }
  }

  function stopNewYearFireworksShow() {
    newYearFireworksFired = false;
    if (newYearBurstTimer) {
      clearInterval(newYearBurstTimer);
      newYearBurstTimer = null;
    }
  }

  function renderNewYear() {
    if (!revelionSection) return;
    const now = new Date();
    const isJan1 = now.getMonth() === 0 && now.getDate() === 1;
    const inWinter = isWinterSeason(now) || forceNewYearDemo;

    revelionSection.classList.toggle('hidden', !inWinter);
    if (!inWinter) return;

    const showCelebration = isJan1 || forceNewYearDemo;
    const celebrateYear = isJan1 ? now.getFullYear() : now.getFullYear() + 1;

    newYearCountdownBox?.classList.toggle('hidden', showCelebration);
    newYearGreetingBox?.classList.toggle('hidden', !showCelebration);

    if (showCelebration) {
      if (winterKickerText) winterKickerText.textContent = '1 Ianuarie • Anul Nou Fericit!';
      if (nyCelebrateYearEl) nyCelebrateYearEl.textContent = String(celebrateYear);
      startNewYearFireworksShow();
    } else {
      stopNewYearFireworksShow();
      if (winterKickerText) winterKickerText.textContent = 'Sărbători de Iarnă • Magie & Zăpadă';
      const targetYear = now.getFullYear() + 1;
      const targetDate = new Date(targetYear, 0, 1, 0, 0, 0);
      const diff = Math.max(0, targetDate.getTime() - now.getTime());

      if (nyTargetYearEl) nyTargetYearEl.textContent = `Anul Nou ${targetYear}`;
      if (nyTargetNumEl) nyTargetNumEl.textContent = String(targetYear);

      const nyDays = document.getElementById('nyDays');
      const nyHours = document.getElementById('nyHours');
      const nyMinutes = document.getElementById('nyMinutes');
      const nySeconds = document.getElementById('nySeconds');
      if (nyDays) nyDays.textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
      if (nyHours) nyHours.textContent = String(Math.floor(diff / 3600000) % 24).padStart(2, '0');
      if (nyMinutes) nyMinutes.textContent = String(Math.floor(diff / 60000) % 60).padStart(2, '0');
      if (nySeconds) nySeconds.textContent = String(Math.floor(diff / 1000) % 60).padStart(2, '0');
    }
  }

  previewNewYearBtn?.addEventListener('click', () => {
    forceNewYearDemo = !forceNewYearDemo;
    previewNewYearBtn.setAttribute('aria-pressed', String(forceNewYearDemo));
    previewNewYearBtn.textContent = forceNewYearDemo ? 'Înapoi la numărătoare ⏳' : 'Previzualizează 1 Ianuarie ✨';
    renderNewYear();
  });

  renderNewYear();
  setInterval(renderNewYear, 1000);

  // ---------- Soft Music Box Melody ----------
  let audioCtx = null;
  let melodyTimer = null;
  let isPlaying = false;
  const musicBtn = document.getElementById('musicBtn');
  const melody = [
    [261.63, 0.7], [261.63, 0.3], [293.66, 1.0], [261.63, 1.0], [349.23, 1.0], [329.63, 2.0],
    [261.63, 0.7], [261.63, 0.3], [293.66, 1.0], [261.63, 1.0], [392.00, 1.0], [349.23, 2.0],
    [261.63, 0.7], [261.63, 0.3], [523.25, 1.0], [440.00, 1.0], [349.23, 1.0], [329.63, 1.0], [293.66, 1.6],
    [466.16, 0.7], [466.16, 0.3], [440.00, 1.0], [349.23, 1.0], [392.00, 1.0], [349.23, 2.2]
  ];

  function playNote(freq, startTime, dur) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.06, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.9);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + dur);
  }

  function scheduleMelody() {
    if (!isPlaying || !audioCtx) return;
    let offset = audioCtx.currentTime + 0.08;
    const beatSec = 0.42;
    melody.forEach(([freq, beats]) => {
      const d = beats * beatSec;
      playNote(freq, offset, d);
      offset += d;
    });
    const totalMs = melody.reduce((acc, [, b]) => acc + b * beatSec * 1000, 0);
    melodyTimer = setTimeout(scheduleMelody, totalMs + 800);
  }

  musicBtn?.addEventListener('click', async () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!isPlaying) {
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      isPlaying = true;
      scheduleMelody();
    } else {
      isPlaying = false;
      clearTimeout(melodyTimer);
    }
    musicBtn.classList.toggle('is-playing', isPlaying);
    musicBtn.setAttribute('aria-pressed', String(isPlaying));
    const t = musicBtn.querySelector('.icon-pill-text');
    if (t) t.textContent = isPlaying ? 'Oprește' : 'Melodie';
  });

  // ---------- Birthday Age, Next Birthday Progress & 3-Phase Cycle ----------
  const BIRTH_YEAR = 2023, BIRTH_MONTH = 7, BIRTH_DAY = 22, BIRTH_HOUR = 7, BIRTH_MINUTE = 26;
  const DAY_MS = 24 * 60 * 60 * 1000;

  function anniversary(year) {
    return new Date(year, BIRTH_MONTH - 1, BIRTH_DAY, BIRTH_HOUR, BIRTH_MINUTE, 0);
  }

  function getPhaseInfo(now) {
    const year = now.getFullYear();
    const candidates = [anniversary(year - 1), anniversary(year), anniversary(year + 1)];
    for (const a of candidates) {
      const diff = now.getTime() - a.getTime();
      if (diff >= 0 && diff < DAY_MS) return { phase: 'wishes', anniversary: a };
      if (diff >= DAY_MS && diff < 2 * DAY_MS) return { phase: 'thanks', anniversary: a };
    }
    const upcoming = candidates.find((a) => a.getTime() > now.getTime()) || anniversary(year + 2);
    return { phase: 'countdown', anniversary: upcoming };
  }

  function calculateAge(now) {
    const birth = new Date(BIRTH_YEAR, BIRTH_MONTH - 1, BIRTH_DAY);
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    const days = now.getDate() - birth.getDate();
    if (days < 0) months -= 1;
    if (months < 0) { years -= 1; months += 12; }
    if (years < 0) years = 0;
    return { years, months };
  }

  function formatAge(years, months) {
    const yearStr = years === 1 ? '1 an' : `${years} ani`;
    if (months <= 0) return `are ${yearStr}`;
    const monthStr = months === 1 ? 'o lună' : `${months} luni`;
    return `are ${yearStr} și ${monthStr}`;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const ageBadge = document.getElementById('ageBadge');
  const ageCaption = document.getElementById('ageCaption');
  const heroAgeText = document.getElementById('heroAgeText');
  const cakeAgeText = document.getElementById('cakeAgeText');
  const nextAgeNum = document.getElementById('nextAgeNum');
  const nextYearBadge = document.getElementById('nextYearBadge');
  const milestoneNextAge = document.getElementById('milestoneNextAge');
  const ribbonNextAge = document.getElementById('ribbonNextAge');
  const yearProgressFill = document.getElementById('yearProgressFill');
  const yearProgressText = document.getElementById('yearProgressText');
  const countdownSection = document.getElementById('countdownSection');
  const wishesSection = document.getElementById('wishesSection');
  const thanksSection = document.getElementById('thanksSection');

  function renderPhase() {
    const now = new Date();
    const info = getPhaseInfo(now);
    const age = calculateAge(now);
    const nextAge = age.years + 1;

    if (ageBadge) ageBadge.textContent = age.years;
    if (ageCaption) ageCaption.textContent = formatAge(age.years, age.months);
    if (heroAgeText) heroAgeText.textContent = age.years === 1 ? '1 an' : `${age.years} ani`;
    if (cakeAgeText) cakeAgeText.textContent = age.years;
    if (nextAgeNum) nextAgeNum.textContent = nextAge;
    if (milestoneNextAge) milestoneNextAge.textContent = nextAge;
    if (ribbonNextAge) ribbonNextAge.textContent = nextAge;
    if (nextYearBadge) nextYearBadge.textContent = info.anniversary.getFullYear();

    if (countdownSection) countdownSection.style.display = info.phase === 'countdown' ? 'block' : 'none';
    if (wishesSection) wishesSection.style.display = info.phase === 'wishes' ? 'block' : 'none';
    if (thanksSection) thanksSection.style.display = info.phase === 'thanks' ? 'block' : 'none';

    if (info.phase === 'countdown') {
      const nextTime = info.anniversary.getTime();
      const prevTime = anniversary(info.anniversary.getFullYear() - 1).getTime();
      const diff = Math.max(0, nextTime - now.getTime());
      const pct = Math.max(0, Math.min(100, Math.round(((now.getTime() - prevTime) / (nextTime - prevTime)) * 100)));

      if (yearProgressFill) yearProgressFill.style.width = `${pct}%`;
      if (yearProgressText) yearProgressText.textContent = `${pct}% din drumul spre ${nextAge} ani`;

      const daysEl = document.getElementById('days');
      const hoursEl = document.getElementById('hours');
      const minutesEl = document.getElementById('minutes');
      const secondsEl = document.getElementById('seconds');
      if (daysEl) daysEl.textContent = pad(Math.floor(diff / 86400000));
      if (hoursEl) hoursEl.textContent = pad(Math.floor(diff / 3600000) % 24);
      if (minutesEl) minutesEl.textContent = pad(Math.floor(diff / 60000) % 60);
      if (secondsEl) secondsEl.textContent = pad(Math.floor(diff / 1000) % 60);
    }
  }
  renderPhase();
  setInterval(renderPhase, 1000);

  // ---------- Interactive Birthday Cake ----------
  const cakeStage = document.getElementById('cakeStage');
  const cakeBtn = document.getElementById('cakeBtn');
  const cakeStatus = document.getElementById('cakeStatus');
  let candleBlown = false;

  function toggleCandle() {
    if (!cakeStage) return;
    candleBlown = !candleBlown;
    cakeStage.classList.toggle('is-blown', candleBlown);
    cakeStage.setAttribute('aria-pressed', String(candleBlown));

    if (candleBlown) {
      if (cakeStatus) cakeStatus.textContent = 'Dorința a fost trimisă spre stele! ✨';
      if (cakeBtn) cakeBtn.textContent = '🔥 Reaprinde lumânarea';
      const rect = cakeStage.getBoundingClientRect();
      launchConfetti(rect.left + rect.width / 2, rect.top + 36, 95);
      launchFireworks(2);
    } else {
      if (cakeStatus) cakeStatus.textContent = 'Atinge tortul sau butonul și pune-ți o dorință!';
      if (cakeBtn) cakeBtn.textContent = '🕯️ Suflă în lumânare';
    }
  }

  cakeStage?.addEventListener('click', toggleCandle);
  cakeStage?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCandle(); }
  });
  cakeBtn?.addEventListener('click', toggleCandle);

  // ---------- Utilities ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ---------- Multi-Album Photo Gallery, Reactions & Lightbox ----------
  const FALLBACK_DATA = {
    albums: [
      { id: 'sarbatori', title: 'Sărbători & Iarnă' },
      { id: 'aniversari', title: 'Aniversări & Ținute' },
      { id: 'natura', title: 'Copilărie & Tradiții' },
      { id: 'familie', title: 'Momente în Familie' }
    ],
    photos: [
      { src: 'images/kamelia-02.jpg', album: 'sarbatori', albumTitle: 'Sărbători & Iarnă', caption: 'Magia sărbătorilor de iarnă', alt: 'Kamelia lângă bradul de Crăciun cu luminițe aurii', position: 'center 16%', orientation: 'portrait' },
      { src: 'images/kamelia-11.jpg', album: 'sarbatori', albumTitle: 'Sărbători & Iarnă', caption: 'Strălucire lângă brad', alt: 'Portret festiv cu Kamelia în rochiță albă cu paiete lângă brad', position: 'center 16%', orientation: 'portrait' },
      { src: 'images/kamelia-12.jpg', album: 'sarbatori', albumTitle: 'Sărbători & Iarnă', caption: 'Rochița de sărbătoare', alt: 'Kamelia în rochiță albă de prințesă în fața bradului împodobit', position: 'center 18%', orientation: 'portrait' },
      { src: 'images/kamelia-03.jpg', album: 'aniversari', albumTitle: 'Aniversări & Ținute', caption: 'Primul tortuleț de poveste', alt: 'Kamelia cu un tortuleț alb de studio', position: 'center 24%', orientation: 'landscape' },
      { src: 'images/kamelia-08.jpg', album: 'aniversari', albumTitle: 'Aniversări & Ținute', caption: 'Prințesă în rochiță roșie', alt: 'Kamelia în rochiță roșie elegantă cu coșuleț de flori', position: 'center 20%', orientation: 'portrait' },
      { src: 'images/kamelia-04.jpg', album: 'natura', albumTitle: 'Copilărie & Tradiții', caption: 'Zâmbet de vară', alt: 'Portret cu Kamelia purtând bentiță roșie cu fundă', position: 'center 20%', orientation: 'portrait' },
      { src: 'images/kamelia-06.jpg', album: 'natura', albumTitle: 'Copilărie & Tradiții', caption: 'Privire curioasă', alt: 'Portret de studio cu Kamelia în rochiță pastelată și bentiță cu flori', position: 'center 20%', orientation: 'portrait' },
      { src: 'images/kamelia-10.jpg', album: 'natura', albumTitle: 'Copilărie & Tradiții', caption: 'Tradiție și toamnă dulce', alt: 'Kamelia în ie tradițională cu trandafir roșu în păr și struguri', position: 'center 18%', orientation: 'portrait' },
      { src: 'images/kamelia-01.jpg', album: 'natura', albumTitle: 'Copilărie & Tradiții', caption: 'La ceai cu prietenii', alt: 'Kamelia jucându-se cu ceșcuțe de ceai', position: 'center 15%', orientation: 'portrait' },
      { src: 'images/kamelia-05.jpg', album: 'natura', albumTitle: 'Copilărie & Tradiții', caption: 'Printre flori de lavandă', alt: 'Kamelia râzând într-o căruță de lemn lângă un câmp de lavandă', position: 'center 14%', orientation: 'portrait' },
      { src: 'images/kamelia-07.jpg', album: 'familie', albumTitle: 'Momente în Familie', caption: 'Crăciun împreună cu tata', alt: 'Tata ținând-o în brațe pe micuța Kamelia între brazi împodobiți', position: 'center 16%', orientation: 'portrait' },
      { src: 'images/kamelia-09.jpg', album: 'familie', albumTitle: 'Momente în Familie', caption: 'Cu dragoste în familie', alt: 'Mama și tata împreună ținând un porumbel alb', position: 'center 16%', orientation: 'portrait' }
    ]
  };

  const albumTabsEl = document.getElementById('albumTabs');
  const albumGrid = document.getElementById('albumGrid');
  const albumCountBadge = document.getElementById('albumCountBadge');
  const statPhotos = document.getElementById('statPhotos');
  const statWishes = document.getElementById('statWishes');
  const statLikes = document.getElementById('statLikes');
  const heroPolaroid = document.getElementById('heroPolaroid');

  const modal = document.getElementById('photoModal');
  const modalImage = document.getElementById('modalImage');
  const modalCaption = document.getElementById('modalCaption');
  const modalAlbumTag = document.getElementById('modalAlbumTag');
  const modalCounter = document.getElementById('modalCounter');
  const modalHeartBtn = document.getElementById('modalHeartBtn');
  const modalHeartCount = document.getElementById('modalHeartCount');
  const closePhotoBtn = document.getElementById('closePhoto');
  const prevPhotoBtn = document.getElementById('prevPhoto');
  const nextPhotoBtn = document.getElementById('nextPhoto');

  let allAlbums = [];
  let allPhotos = [];
  let activeAlbum = 'all';
  let visiblePhotos = [];
  let photoLikesMap = {};
  let wishTotalLikes = 0;
  let currentPhotoIdx = 0;
  let lastTriggerEl = null;

  const likedStorageKey = 'kamelia_liked_items';
  const likedSet = new Set(JSON.parse(localStorage.getItem(likedStorageKey) || '[]'));

  function saveLikedSet() {
    try { localStorage.setItem(likedStorageKey, JSON.stringify(Array.from(likedSet))); } catch {}
  }

  function updateTotalLikesStat() {
    if (!statLikes) return;
    const photoSum = Object.values(photoLikesMap).reduce((s, v) => s + Number(v || 0), 0);
    statLikes.textContent = String(photoSum + wishTotalLikes);
  }

  function computeDesktopRowClasses(count) {
    const classes = [];
    let rem = count;
    while (rem > 0) {
      if (rem === 1) { classes.push('album-card--full'); rem -= 1; }
      else if (rem === 2 || rem === 4 || rem === 5 || rem === 7 || rem === 8) { classes.push('album-card--wide', 'album-card--wide'); rem -= 2; }
      else { classes.push('album-card--std', 'album-card--std', 'album-card--std'); rem -= 3; }
    }
    return classes;
  }

  function renderTabs() {
    if (!albumTabsEl) return;
    const tabsHtml = [
      `<button type="button" class="album-tab ${activeAlbum === 'all' ? 'is-active' : ''}" role="tab" aria-selected="${activeAlbum === 'all'}" data-album="all">
        <span>✨ Toate</span>
        <span class="album-tab-count">${allPhotos.length}</span>
      </button>`,
      ...allAlbums.map((alb) => `
        <button type="button" class="album-tab ${activeAlbum === alb.id ? 'is-active' : ''}" role="tab" aria-selected="${activeAlbum === alb.id}" data-album="${escapeHtml(alb.id)}">
          <span>${escapeHtml(alb.title)}</span>
          <span class="album-tab-count">${alb.count}</span>
        </button>
      `)
    ].join('');

    albumTabsEl.innerHTML = tabsHtml;
    albumTabsEl.querySelectorAll('.album-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeAlbum = tab.getAttribute('data-album') || 'all';
        renderTabs();
        renderAlbumGrid();
      });
    });
  }

  async function likePhoto(src, btnEl) {
    if (!src) return;
    if (btnEl) btnEl.classList.add('is-liked');
    likedSet.add(src);
    saveLikedSet();
    photoLikesMap[src] = (photoLikesMap[src] || 0) + 1;
    updatePhotoHeartUI(src);
    updateTotalLikesStat();

    try {
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: src })
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.likes === 'number') {
          photoLikesMap[src] = data.likes;
          updatePhotoHeartUI(src);
          updateTotalLikesStat();
        }
      }
    } catch {}
  }

  function updatePhotoHeartUI(src) {
    const count = photoLikesMap[src] || 0;
    document.querySelectorAll(`[data-heart-src="${CSS.escape(src)}"]`).forEach((btn) => {
      btn.classList.toggle('is-liked', likedSet.has(src));
      const c = btn.querySelector('.heart-count');
      if (c) c.textContent = String(count);
    });
    if (visiblePhotos[currentPhotoIdx]?.src === src && modalHeartCount) {
      modalHeartCount.textContent = String(count);
    }
  }

  function renderAlbumGrid() {
    visiblePhotos = activeAlbum === 'all' ? allPhotos : allPhotos.filter((p) => p.album === activeAlbum);

    if (albumCountBadge) {
      albumCountBadge.textContent = visiblePhotos.length === 1 ? '1 amintire' : `${visiblePhotos.length} amintiri`;
    }
    if (statPhotos) statPhotos.textContent = String(allPhotos.length);
    if (!albumGrid) return;

    if (!visiblePhotos.length) {
      albumGrid.innerHTML = '<p class="wishes-state">Nu există fotografii în acest album încă.</p>';
      return;
    }

    const rowClasses = computeDesktopRowClasses(visiblePhotos.length);
    const needsTabletSpan2 = visiblePhotos.length % 2 === 1;

    albumGrid.innerHTML = visiblePhotos.map((photo, idx) => {
      const cls = [
        'album-card',
        rowClasses[idx] || 'album-card--std',
        photo.orientation === 'landscape' ? 'is-landscape' : '',
        needsTabletSpan2 && idx === visiblePhotos.length - 1 ? 'album-card--tablet-span2' : ''
      ].filter(Boolean).join(' ');

      const src = escapeHtml(photo.src);
      const cap = escapeHtml(photo.caption || 'Kamelia');
      const alt = escapeHtml(photo.alt || photo.caption || 'Kamelia');
      const pos = escapeHtml(photo.position || 'center 20%');
      const albumTitle = escapeHtml(photo.albumTitle || 'Amintiri');
      const likes = photoLikesMap[photo.src] || 0;
      const likedCls = likedSet.has(photo.src) ? 'is-liked' : '';

      return `
        <article class="${cls}" role="button" tabindex="0" data-gallery-src="${src}" aria-label="Deschide fotografia: ${cap}">
          <div class="album-inner">
            <img src="${src}" alt="${alt}" style="object-position:${pos};" loading="lazy">
            <span class="album-zoom-pill" aria-hidden="true">
              <svg class="ui-icon ui-icon--xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>
              </svg>
            </span>
          </div>
          <div class="album-meta">
            <div class="album-meta-text">
              <span class="album-badge">${albumTitle}</span>
              <span class="album-caption">${cap}</span>
            </div>
            <button type="button" class="heart-btn ${likedCls}" data-heart-src="${src}" aria-label="Apreciază fotografia">
              ♥ <span class="heart-count">${likes}</span>
            </button>
          </div>
        </article>
      `;
    }).join('');

    albumGrid.querySelectorAll('.album-card').forEach((card) => {
      const img = card.querySelector('img');
      img?.addEventListener('load', () => {
        if (img.naturalWidth > img.naturalHeight * 1.1) card.classList.add('is-landscape');
      });

      const heartBtn = card.querySelector('.heart-btn');
      heartBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        likePhoto(heartBtn.getAttribute('data-heart-src'), heartBtn);
      });

      card.addEventListener('click', () => openModalBySrc(card.getAttribute('data-gallery-src'), card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModalBySrc(card.getAttribute('data-gallery-src'), card);
        }
      });
    });
  }

  function showPhotoAt(index) {
    const list = visiblePhotos.length ? visiblePhotos : allPhotos;
    if (!list.length || !modalImage) return;
    currentPhotoIdx = (index + list.length) % list.length;
    const item = list[currentPhotoIdx];
    modalImage.src = item.src;
    modalImage.alt = item.alt || item.caption || 'Kamelia';
    if (modalCaption) modalCaption.textContent = item.caption || 'Albumul Kameliei';
    if (modalAlbumTag) modalAlbumTag.textContent = item.albumTitle || 'Album';
    if (modalCounter) modalCounter.textContent = `${currentPhotoIdx + 1} / ${list.length}`;
    if (modalHeartCount) modalHeartCount.textContent = String(photoLikesMap[item.src] || 0);
  }

  function openModalBySrc(src, triggerEl) {
    const list = visiblePhotos.length ? visiblePhotos : allPhotos;
    let foundIdx = list.findIndex((p) => p.src === src);
    if (foundIdx < 0) {
      visiblePhotos = allPhotos;
      foundIdx = allPhotos.findIndex((p) => p.src === src);
    }
    lastTriggerEl = triggerEl || document.activeElement;
    showPhotoAt(foundIdx >= 0 ? foundIdx : 0);
    modal?.classList.add('is-open');
    modal?.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    closePhotoBtn?.focus();
  }

  function closeModal() {
    if (!modal?.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') lastTriggerEl.focus();
  }

  closePhotoBtn?.addEventListener('click', closeModal);
  prevPhotoBtn?.addEventListener('click', (e) => { e.stopPropagation(); showPhotoAt(currentPhotoIdx - 1); });
  nextPhotoBtn?.addEventListener('click', (e) => { e.stopPropagation(); showPhotoAt(currentPhotoIdx + 1); });
  modalHeartBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const list = visiblePhotos.length ? visiblePhotos : allPhotos;
    const item = list[currentPhotoIdx];
    if (item) likePhoto(item.src, modalHeartBtn);
  });
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', (e) => {
    if (!modal?.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') showPhotoAt(currentPhotoIdx - 1);
    if (e.key === 'ArrowRight') showPhotoAt(currentPhotoIdx + 1);
  });

  let touchStartX = 0;
  modal?.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0]?.screenX || 0; }, { passive: true });
  modal?.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.screenX || 0) - touchStartX;
    if (Math.abs(dx) > 45) showPhotoAt(dx > 0 ? currentPhotoIdx - 1 : currentPhotoIdx + 1);
  }, { passive: true });

  heroPolaroid?.addEventListener('click', () => openModalBySrc(heroPolaroid.getAttribute('data-gallery-src'), heroPolaroid));
  heroPolaroid?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModalBySrc(heroPolaroid.getAttribute('data-gallery-src'), heroPolaroid); }
  });

  function applyPhotoPayload(payload) {
    let photos = [];
    let albums = [];
    if (Array.isArray(payload)) {
      photos = payload;
    } else if (payload && typeof payload === 'object') {
      photos = Array.isArray(payload.photos) ? payload.photos : [];
      albums = Array.isArray(payload.albums) ? payload.albums : [];
    }

    if (!albums.length) {
      const m = new Map();
      photos.forEach((p) => {
        const id = p.album || 'natura';
        const title = p.albumTitle || 'Amintiri';
        if (!m.has(id)) m.set(id, { id, title, count: 0 });
        m.get(id).count += 1;
      });
      albums = Array.from(m.values());
    }

    allAlbums = albums;
    allPhotos = photos;

    if (heroPolaroid && allPhotos[0]) {
      heroPolaroid.setAttribute('data-gallery-src', allPhotos[0].src);
      const heroMainImg = document.getElementById('heroMainImg');
      if (heroMainImg) {
        heroMainImg.src = allPhotos[0].src;
        heroMainImg.alt = allPhotos[0].alt || allPhotos[0].caption || 'Kamelia';
      }
    }

    renderTabs();
    renderAlbumGrid();
  }

  async function loadPhotosAndReactions() {
    let loaded = false;
    for (const endpoint of ['/api/photos', 'images/photos.json']) {
      try {
        const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) continue;
        const data = await res.json();
        applyPhotoPayload(data);
        loaded = true;
        break;
      } catch {}
    }

    if (!loaded) applyPhotoPayload(FALLBACK_DATA);

    try {
      const rRes = await fetch('/api/reactions', { headers: { Accept: 'application/json' } });
      const ct = rRes.headers.get('content-type') || '';
      if (rRes.ok && ct.includes('application/json')) {
        const rData = await rRes.json();
        photoLikesMap = rData.photos || {};
        renderAlbumGrid();
        updateTotalLikesStat();
      }
    } catch {}
  }

  loadPhotosAndReactions();

  // ---------- Guestbook (/api/wishes) ----------
  const wishForm = document.getElementById('wishForm');
  const nameInput = document.getElementById('name');
  const messageInput = document.getElementById('message');
  const websiteInput = document.getElementById('website');
  const sendBtn = document.getElementById('sendBtn');
  const charCount = document.getElementById('charCount');
  const formFeedback = document.getElementById('formFeedback');
  const commentsContainer = document.getElementById('comments');
  const wishCountBadge = document.getElementById('wishCountBadge');
  const navWishCount = document.getElementById('navWishCount');

  function updateCharCounter() {
    if (charCount && messageInput) charCount.textContent = `${messageInput.value.length} / 500`;
  }
  messageInput?.addEventListener('input', updateCharCounter);
  updateCharCounter();

  document.querySelectorAll('[data-sticker]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!messageInput) return;
      const emoji = chip.getAttribute('data-sticker') || '';
      const start = messageInput.selectionStart ?? messageInput.value.length;
      const end = messageInput.selectionEnd ?? messageInput.value.length;
      const nextVal = messageInput.value.slice(0, start) + emoji + messageInput.value.slice(end);
      if (nextVal.length <= 500) {
        messageInput.value = nextVal;
        messageInput.focus();
        const pos = start + emoji.length;
        messageInput.setSelectionRange(pos, pos);
        updateCharCounter();
      }
    });
  });

  function showFeedback(text, type) {
    if (!formFeedback) return;
    formFeedback.textContent = text;
    formFeedback.className = `form-feedback is-visible form-feedback--${type}`;
  }

  function formatDate(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return escapeHtml(value || '');
    return d.toLocaleString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const avatarGradients = [
    'linear-gradient(135deg, #ef6ca3, #d53f77)',
    'linear-gradient(135deg, #b48ef4, #8759e0)',
    'linear-gradient(135deg, #6bc0e5, #4298c2)',
    'linear-gradient(135deg, #f5b63b, #df8922)',
    'linear-gradient(135deg, #6cd4a6, #35a8a3)'
  ];

  function getAvatarStyle(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return avatarGradients[hash % avatarGradients.length];
  }

  async function likeWish(id, btn) {
    const key = `wish:${id}`;
    const countSpan = btn.querySelector('.wish-like-count');
    const prev = Number(countSpan?.textContent || 0);
    btn.classList.add('is-liked');
    likedSet.add(key);
    saveLikedSet();
    if (countSpan) countSpan.textContent = String(prev + 1);
    wishTotalLikes += 1;
    updateTotalLikesStat();

    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like', id })
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.likes === 'number' && countSpan) {
          countSpan.textContent = String(data.likes);
        }
      }
    } catch {}
  }

  async function loadWishes() {
    if (!commentsContainer) return;
    try {
      const res = await fetch('/api/wishes', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];

      if (wishCountBadge) wishCountBadge.textContent = list.length === 1 ? '1 felicitare' : `${list.length} felicitări`;
      if (navWishCount) navWishCount.textContent = String(list.length);
      if (statWishes) statWishes.textContent = String(list.length);

      wishTotalLikes = list.reduce((s, item) => s + Number(item.likes || 0), 0);
      updateTotalLikesStat();

      if (!list.length) {
        commentsContainer.innerHTML = '<p class="wishes-state">Fii primul care lasă o felicitare pentru Kamelia 💕</p>';
        return;
      }

      commentsContainer.innerHTML = list.map((item) => {
        const author = (item.name || 'Anonim').trim() || 'Anonim';
        const initial = author.charAt(0).toUpperCase() || 'A';
        const likes = Number(item.likes || 0);
        const likedCls = likedSet.has(`wish:${item.id}`) ? 'is-liked' : '';
        return `
          <article class="wish-item">
            <div class="wish-avatar" style="background:${getAvatarStyle(author)}" aria-hidden="true">${escapeHtml(initial)}</div>
            <div>
              <div class="wish-meta">
                <strong class="wish-author">${escapeHtml(author)}</strong>
                <div class="wish-meta-right">
                  <time class="wish-date">${formatDate(item.created_at)}</time>
                  <button type="button" class="wish-like-btn ${likedCls}" data-wish-like="${item.id}" aria-label="Apreciază felicitarea">
                    ♥ <span class="wish-like-count">${likes}</span>
                  </button>
                </div>
              </div>
              <p class="wish-body">${escapeHtml(item.message)}</p>
            </div>
          </article>
        `;
      }).join('');

      commentsContainer.querySelectorAll('[data-wish-like]').forEach((btn) => {
        btn.addEventListener('click', () => likeWish(Number(btn.getAttribute('data-wish-like')), btn));
      });
    } catch {
      commentsContainer.innerHTML = '<p class="wishes-state">Felicitările nu au putut fi încărcate momentan.</p>';
    }
  }

  wishForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (formFeedback) formFeedback.className = 'form-feedback';

    const name = nameInput?.value.trim() || '';
    const message = messageInput?.value.trim() || '';
    const website = websiteInput?.value || '';

    if (!message) {
      showFeedback('Te rugăm să scrii o urare înainte de a trimite.', 'error');
      messageInput?.focus();
      return;
    }

    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Se trimite...'; }

    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, message, website })
      });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json().catch(() => ({}));

      if (nameInput) nameInput.value = '';
      if (messageInput) messageInput.value = '';
      updateCharCounter();

      const msg = data.pending
        ? 'Mulțumim! Felicitarea a fost trimisă și va apărea public după confirmarea familiei. 💕'
        : 'Mulțumim din suflet! Felicitarea ta a fost adăugată. 💕';
      showFeedback(msg, 'success');

      const r = sendBtn?.getBoundingClientRect();
      if (r) launchConfetti(r.left + r.width / 2, r.top, 80);
      await loadWishes();
    } catch {
      showFeedback('Nu am putut trimite felicitarea. Verifică conexiunea și încearcă din nou.', 'error');
    } finally {
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Trimite felicitarea'; }
    }
  });

  loadWishes();

  // ---------- Popularity & Social Share ----------
  const siteUrl = window.location.origin + '/';
  const shareText = encodeURIComponent(`Vino să sărbătorim împreună pe Kamelia! Vezi albumele ei foto și lasă o felicitare cu drag 🌸🎂 ${siteUrl}`);
  const shareWa = document.getElementById('shareWa');
  const shareViber = document.getElementById('shareViber');
  const shareFb = document.getElementById('shareFb');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const heroShareBtn = document.getElementById('heroShareBtn');

  if (shareWa) shareWa.href = `https://wa.me/?text=${shareText}`;
  if (shareViber) shareViber.href = `viber://forward?text=${shareText}`;
  if (shareFb) shareFb.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(siteUrl)}`;

  copyLinkBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(siteUrl);
      copyLinkBtn.textContent = 'Link copiat! ✓';
      setTimeout(() => { copyLinkBtn.textContent = 'Copiază linkul'; }, 2400);
    } catch {
      copyLinkBtn.textContent = siteUrl;
    }
  });

  heroShareBtn?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Kamelia — Povestea unei Prințese',
          text: 'Intră să vezi albumele Kameliei și lasă o felicitare pentru aniversarea ei! 🌸',
          url: siteUrl
        });
        return;
      } catch {}
    }
    document.getElementById('distribuie')?.scrollIntoView({ behavior: 'smooth' });
  });

  // ---------- Active Nav Tracking ----------
  const sections = ['acasa', 'aniversare', 'albume', 'video', 'tort', 'urari']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const allNavItems = Array.from(document.querySelectorAll('.nav-link, .dock-link'));

  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          allNavItems.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
  }
})();
