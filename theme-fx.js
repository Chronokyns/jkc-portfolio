/**
 * SHARED THEME CONTROLLER & LOKI-INSPIRED PIXEL WAVE TRANSITION
 * Expands radially in glowing emerald pixels from the clicked theme button.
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

  // Apply saved theme immediately before first paint completes
  setThemeImmediate(activeThemeMode);

  // Cubic-bezier(0.22, 1, 0.36, 1) approximation for synced canvas wave
  function easeOutQuintic(t) {
    return 1 - Math.pow(1 - t, 3.4);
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
      ? ['#059669', '#10b981', '#34d399', '#047857', '#6ee7b7', '#d97706']
      : ['#10b981', '#34d399', '#6ee7b7', '#059669', '#a7f3d0', '#fbbf24'];

    const GRID = 12;
    const WAVE_DURATION = 780;
    const TAIL_DURATION = 320;
    const TOTAL_DURATION = WAVE_DURATION + TAIL_DURATION;
    const particles = [];

    // Initial burst of Loki emerald pixels directly from the button
    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 4.5;
      particles.push({
        x: originX + (Math.random() - 0.5) * 14,
        y: originY + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        size: 4 + Math.floor(Math.random() * 3) * 3,
        life: 1,
        decay: 0.02 + Math.random() * 0.022,
        color: palette[Math.random() < 0.08 ? 5 : Math.floor(Math.random() * 5)],
        swirl: (Math.random() - 0.5) * 0.14
      });
    }

    const startTime = performance.now();
    let lastWaveRadius = 0;

    function drawFrame(now) {
      if (activeCanvas !== canvas) return;
      const elapsed = now - startTime;
      const waveProgress = Math.min(1, elapsed / WAVE_DURATION);
      const eased = easeOutQuintic(waveProgress);
      const currentRadius = eased * maxRadius;

      ctx.clearRect(0, 0, width, height);

      // 1. Expanding Loki temporal pixelated wavefront
      if (waveProgress < 1) {
        const ringAlpha = Math.max(0, 1 - Math.pow(waveProgress, 3.2));
        const circumference = Math.max(60, 2 * Math.PI * currentRadius);
        const samples = Math.min(260, Math.max(28, Math.floor(circumference / 9)));
        const bandWidth = 22 + (1 - waveProgress) * 18;

        ctx.save();
        ctx.shadowColor = targetTheme === 'light'
          ? 'rgba(5, 150, 105, 0.85)'
          : 'rgba(16, 185, 129, 0.95)';
        ctx.shadowBlur = 14;

        for (let i = 0; i < samples; i++) {
          const angle = (i / samples) * Math.PI * 2;
          // Loki-style branching temporal ripple along the ring
          const ripple =
            Math.sin(angle * 7 + waveProgress * 10) * 14 +
            Math.cos(angle * 13 - waveProgress * 7) * 8;
          const r = currentRadius + ripple;
          const radialOffset = (Math.random() - 0.5) * bandWidth;
          const px = originX + Math.cos(angle) * (r + radialOffset);
          const py = originY + Math.sin(angle) * (r + radialOffset);

          if (px < -GRID || px > width + GRID || py < -GRID || py > height + GRID) continue;

          // Snap to crisp pixel grid
          const gx = Math.round(px / GRID) * GRID;
          const gy = Math.round(py / GRID) * GRID;
          const blockSize = Math.random() > 0.45 ? GRID - 2 : GRID - 5;

          const colorIndex = Math.random() < 0.06 ? 5 : Math.floor(Math.random() * 5);
          ctx.fillStyle = palette[colorIndex];
          ctx.globalAlpha = ringAlpha * (0.35 + Math.random() * 0.65);
          ctx.fillRect(gx - blockSize / 2, gy - blockSize / 2, blockSize, blockSize);
        }

        // Spawn trailing pixel sparks as the wavefront advances
        const deltaR = currentRadius - lastWaveRadius;
        const spawnCount = Math.min(24, Math.max(4, Math.floor(deltaR * 0.55)));
        for (let s = 0; s < spawnCount; s++) {
          const angle = Math.random() * Math.PI * 2;
          const ripple =
            Math.sin(angle * 7 + waveProgress * 10) * 14 +
            Math.cos(angle * 13 - waveProgress * 7) * 8;
          const r = currentRadius + ripple + (Math.random() - 0.5) * 18;
          const sx = originX + Math.cos(angle) * r;
          const sy = originY + Math.sin(angle) * r;

          if (sx < 0 || sx > width || sy < 0 || sy > height) continue;

          particles.push({
            x: Math.round(sx / 6) * 6,
            y: Math.round(sy / 6) * 6,
            vx: Math.cos(angle) * (0.6 + Math.random() * 1.8),
            vy: Math.sin(angle) * (0.6 + Math.random() * 1.8) - 0.35,
            size: Math.random() > 0.4 ? 6 : 4,
            life: 1,
            decay: 0.025 + Math.random() * 0.03,
            color: palette[Math.random() < 0.09 ? 5 : Math.floor(Math.random() * 5)],
            swirl: (Math.random() - 0.5) * 0.12
          });
        }
        ctx.restore();
      }

      lastWaveRadius = currentRadius;

      // 2. Update & draw disintegrating Loki pixel particles
      ctx.save();
      ctx.shadowColor = targetTheme === 'light'
        ? 'rgba(5, 150, 105, 0.7)'
        : 'rgba(52, 211, 153, 0.85)';
      ctx.shadowBlur = 10;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        // Subtle temporal swirl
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

        ctx.globalAlpha = p.life * 0.9;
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
    const maxRadius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY)
    );

    // Launch Loki emerald pixel wave from the clicked button
    launchLokiPixelWave(originX, originY, nextResolved);

    if (typeof document.startViewTransition === 'function') {
      htmlEl.classList.add('theme-transitioning');
      const vt = document.startViewTransition(() => {
        setThemeImmediate(nextMode);
      });

      vt.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${originX}px ${originY}px)`,
                `circle(${maxRadius}px at ${originX}px ${originY}px)`
              ]
            },
            {
              duration: 780,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        })
        .catch(() => {});

      vt.finished.finally(() => {
        htmlEl.classList.remove('theme-transitioning');
      });
    } else {
      setThemeImmediate(nextMode);
    }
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
