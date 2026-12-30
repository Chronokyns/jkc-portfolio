/**
 * SHARED THEME CONTROLLER & LOKI-INSPIRED PIXEL WAVE TRANSITION
 * Expands radially in glowing emerald pixels & temporal tendrils from the clicked theme button.
 */
(function () {
  const htmlEl = document.documentElement;
  const systemMediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  let activeThemeMode = localStorage.getItem('jkc-theme-mode') || localStorage.getItem('jkc-theme') || 'dark';
  if (!['system', 'light', 'dark'].includes(activeThemeMode)) activeThemeMode = 'dark';

  function resolveTheme(mode) {
    if (mode === 'system') {
      return systemMediaQuery && systemMediaQuery.matches ? 'dark' : 'light';
    }
    return mode;
  }

  function syncThemeButtons(mode) {
    document.querySelectorAll('.theme-mode-btn').forEach((btn) => {
      const isSelected = btn.getAttribute('data-theme-mode') === mode;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function setThemeImmediate(mode) {
    activeThemeMode = mode;
    const resolved = resolveTheme(mode);
    htmlEl.setAttribute('data-theme', resolved);
    localStorage.setItem('jkc-theme-mode', mode);
    localStorage.setItem('jkc-theme', resolved);
    syncThemeButtons(mode);
    return resolved;
  }

  setThemeImmediate(activeThemeMode);

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  let activeCanvas = null;
  let activeRafId = 0;

  function launchLokiPixelWave(originX, originY, targetTheme) {
    if (reducedMotionQuery && reducedMotionQuery.matches) return;

    if (activeRafId) {
      cancelAnimationFrame(activeRafId);
      activeRafId = 0;
    }
    if (activeCanvas && activeCanvas.parentNode) {
      activeCanvas.parentNode.removeChild(activeCanvas);
    }

    const canvas = document.createElement('canvas');
    canvas.id = 'loki-pixel-canvas';
    canvas.className = 'loki-pixel-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    activeCanvas = canvas;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.scale(dpr, dpr);

    const maxRadius = Math.hypot(
      Math.max(originX, width - originX),
      Math.max(originY, height - originY)
    );

    const palette = targetTheme === 'light'
      ? ['#059669', '#10b981', '#34d399', '#047857', '#6ee7b7', '#f59e0b']
      : ['#10b981', '#34d399', '#6ee7b7', '#059669', '#a7f3d0', '#fbbf24'];

    const GRID = 12;
    const WAVE_DURATION = 820;
    const TAIL_DURATION = 380;
    const TOTAL_DURATION = WAVE_DURATION + TAIL_DURATION;
    const particles = [];

    // 14 branching Loki temporal tendrils radiating from the button
    const branches = Array.from({ length: 14 }, (_, idx) => ({
      baseAngle: (idx / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
      freq: 3 + Math.random() * 4,
      amp: 0.12 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2
    }));

    // Initial pixel burst directly out of the clicked button
    for (let i = 0; i < 48; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 5.2;
      particles.push({
        x: originX + (Math.random() - 0.5) * 12,
        y: originY + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4,
        size: 4 + Math.floor(Math.random() * 3) * 3,
        life: 1,
        decay: 0.018 + Math.random() * 0.02,
        color: palette[Math.random() < 0.1 ? 5 : Math.floor(Math.random() * 5)],
        swirl: (Math.random() - 0.5) * 0.14
      });
    }

    const startTime = performance.now();
    let lastWaveRadius = 0;

    function drawFrame(now) {
      if (activeCanvas !== canvas) return;
      const elapsed = now - startTime;
      const waveProgress = Math.min(1, elapsed / WAVE_DURATION);
      const eased = easeOutCubic(waveProgress);
      const currentRadius = eased * maxRadius;

      ctx.clearRect(0, 0, width, height);

      if (waveProgress < 1) {
        const ringAlpha = Math.max(0, 1 - Math.pow(waveProgress, 2.8));

        // Subtle emerald temporal aura expanding behind the pixel wavefront
        const grad = ctx.createRadialGradient(
          originX,
          originY,
          Math.max(0, currentRadius - 90),
          originX,
          originY,
          Math.max(10, currentRadius + 24)
        );
        grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
        grad.addColorStop(0.7, `rgba(16, 185, 129, ${0.14 * ringAlpha})`);
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Crisp Loki pixelated wavefront ring
        const circumference = Math.max(80, 2 * Math.PI * currentRadius);
        const samples = Math.min(300, Math.max(36, Math.floor(circumference / 8)));
        const bandWidth = 28 + (1 - waveProgress) * 20;

        ctx.save();
        ctx.shadowColor = targetTheme === 'light'
          ? 'rgba(5, 150, 105, 0.9)'
          : 'rgba(52, 211, 153, 0.95)';
        ctx.shadowBlur = 16;

        for (let i = 0; i < samples; i++) {
          const angle = (i / samples) * Math.PI * 2;
          const ripple =
            Math.sin(angle * 7 + waveProgress * 11) * 16 +
            Math.cos(angle * 13 - waveProgress * 8) * 9;
          const r = currentRadius + ripple;
          const radialOffset = (Math.random() - 0.5) * bandWidth;
          const px = originX + Math.cos(angle) * (r + radialOffset);
          const py = originY + Math.sin(angle) * (r + radialOffset);

          if (px < -GRID || px > width + GRID || py < -GRID || py > height + GRID) continue;

          const gx = Math.round(px / GRID) * GRID;
          const gy = Math.round(py / GRID) * GRID;
          const blockSize = Math.random() > 0.4 ? GRID - 2 : GRID - 5;
          const colorIndex = Math.random() < 0.08 ? 5 : Math.floor(Math.random() * 5);

          ctx.fillStyle = palette[colorIndex];
          ctx.globalAlpha = ringAlpha * (0.45 + Math.random() * 0.55);
          ctx.fillRect(gx - blockSize / 2, gy - blockSize / 2, blockSize, blockSize);
        }

        // Branching Loki temporal pixel tendrils racing ahead/behind the ring
        branches.forEach((br) => {
          for (let step = 0; step < 5; step++) {
            const tr = Math.max(8, currentRadius - step * 18);
            const tAngle = br.baseAngle + Math.sin(waveProgress * br.freq + br.phase + step * 0.35) * br.amp;
            const bx = originX + Math.cos(tAngle) * tr;
            const by = originY + Math.sin(tAngle) * tr;
            if (bx < -GRID || bx > width + GRID || by < -GRID || by > height + GRID) continue;

            const gx = Math.round(bx / 8) * 8;
            const gy = Math.round(by / 8) * 8;
            const size = 10 - step * 1.4;
            ctx.fillStyle = step === 0 ? palette[2] : palette[1];
            ctx.globalAlpha = ringAlpha * (1 - step * 0.16);
            ctx.fillRect(gx - size / 2, gy - size / 2, size, size);
          }
        });

        // Spawn trailing disintegrating pixel embers
        const deltaR = currentRadius - lastWaveRadius;
        const spawnCount = Math.min(28, Math.max(5, Math.floor(deltaR * 0.65)));
        for (let s = 0; s < spawnCount; s++) {
          const angle = Math.random() * Math.PI * 2;
          const ripple =
            Math.sin(angle * 7 + waveProgress * 11) * 16 +
            Math.cos(angle * 13 - waveProgress * 8) * 9;
          const r = currentRadius + ripple + (Math.random() - 0.5) * 20;
          const sx = originX + Math.cos(angle) * r;
          const sy = originY + Math.sin(angle) * r;

          if (sx < 0 || sx > width || sy < 0 || sy > height) continue;

          particles.push({
            x: Math.round(sx / 6) * 6,
            y: Math.round(sy / 6) * 6,
            vx: Math.cos(angle) * (0.7 + Math.random() * 2.0),
            vy: Math.sin(angle) * (0.7 + Math.random() * 2.0) - 0.4,
            size: Math.random() > 0.35 ? 6 : 4,
            life: 1,
            decay: 0.022 + Math.random() * 0.026,
            color: palette[Math.random() < 0.1 ? 5 : Math.floor(Math.random() * 5)],
            swirl: (Math.random() - 0.5) * 0.13
          });
        }
        ctx.restore();
      }

      lastWaveRadius = currentRadius;

      // Update & draw trailing Loki pixel sparks
      ctx.save();
      ctx.shadowColor = targetTheme === 'light'
        ? 'rgba(5, 150, 105, 0.75)'
        : 'rgba(52, 211, 153, 0.9)';
      ctx.shadowBlur = 11;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const nvx = p.vx * Math.cos(p.swirl) - p.vy * Math.sin(p.swirl);
        const nvy = p.vx * Math.sin(p.swirl) + p.vy * Math.cos(p.swirl);
        p.vx = nvx * 0.985;
        p.vy = nvy * 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.life * 0.95;
        ctx.fillStyle = p.color;
        const snappedX = Math.round(p.x / 3) * 3;
        const snappedY = Math.round(p.y / 3) * 3;
        ctx.fillRect(snappedX, snappedY, p.size, p.size);
      }
      ctx.restore();

      if (elapsed < TOTAL_DURATION || particles.length > 0) {
        activeRafId = requestAnimationFrame(drawFrame);
      } else {
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (activeCanvas === canvas) activeCanvas = null;
        activeRafId = 0;
      }
    }

    activeRafId = requestAnimationFrame(drawFrame);
  }

  function transitionThemeFromButton(btn, nextMode) {
    const prevResolved = htmlEl.getAttribute('data-theme') || resolveTheme(activeThemeMode);
    const nextResolved = resolveTheme(nextMode);

    if (prevResolved === nextResolved || (reducedMotionQuery && reducedMotionQuery.matches)) {
      setThemeImmediate(nextMode);
      return;
    }

    const rect = btn.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    setThemeImmediate(nextMode);
    launchLokiPixelWave(originX, originY, nextResolved);
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncThemeButtons(activeThemeMode);

    document.querySelectorAll('.theme-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-theme-mode') || 'dark';
        transitionThemeFromButton(btn, nextMode);
      });
    });

    if (systemMediaQuery && typeof systemMediaQuery.addEventListener === 'function') {
      systemMediaQuery.addEventListener('change', () => {
        if (activeThemeMode === 'system') {
          setThemeImmediate('system');
        }
      });
    }
  });
})();
