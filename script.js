/**
 * JHON KYN CABRIGAS (JKC) — PORTFOLIO CONTROLLER
 * Architecture: Modular Vanilla ES6+ with 2D Elastic Collision Physics & RAF
 */

document.addEventListener('DOMContentLoaded', () => {
  const htmlEl = document.documentElement;
  const introScreen = document.getElementById('intro-screen');
  const pixelCanvas = document.getElementById('pixel-canvas');
  const introLogoContainer = document.getElementById('intro-logo-container');
  const themeModeBtns = document.querySelectorAll('.theme-mode-btn');
  const cursorGlow = document.getElementById('cursor-glow');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const heroStage = document.getElementById('hero-stage');
  const heroPortrait = document.getElementById('hero-portrait');
  const heroJkcText = document.getElementById('hero-jkc-text');
  
  // Carousel Elements
  const cards = Array.from(document.querySelectorAll('.project-card'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const dots = Array.from(document.querySelectorAll('.carousel-dot'));
  let currentCardIndex = 0;
  const totalCards = cards.length;

  /* ==========================================================================
     1. 5-SECOND INTRO PREVIEW ANIMATION: PIXEL PARTICLE ASSEMBLY
     Only "JKC" is shown! Glowing emerald pixels assemble into the letters.
     Runs strictly ONCE per session so navigating back from other screens does NOT reload it.
     ========================================================================== */
  let introDismissed = false;
  const HAS_SEEN_INTRO = sessionStorage.getItem('jkc_intro_seen') === 'true';

  function dismissIntro() {
    if (introDismissed) return;
    introDismissed = true;
    sessionStorage.setItem('jkc_intro_seen', 'true');
    document.documentElement.classList.remove('intro-active');
    
    if (introScreen) {
      introScreen.classList.add('hide-intro');
      setTimeout(() => {
        introScreen.style.display = 'none';
        introScreen.remove();
      }, 850);
    }

    if (heroPortrait) {
      heroPortrait.style.transform = 'scale(0.96)';
      heroPortrait.style.opacity = '0';
      requestAnimationFrame(() => {
        heroPortrait.style.transition = 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.8s ease-out';
        heroPortrait.style.transform = 'scale(1)';
        heroPortrait.style.opacity = '1';
      });
    }
  }

  // If already visited during this browser session, skip intro immediately
  if (HAS_SEEN_INTRO) {
    introDismissed = true;
    document.documentElement.classList.remove('intro-active');
    if (introScreen) {
      introScreen.style.display = 'none';
      introScreen.remove();
    }
    if (heroPortrait) {
      heroPortrait.style.opacity = '1';
      heroPortrait.style.transform = 'scale(1)';
    }
  }

  function startPixelIntro() {
    if (HAS_SEEN_INTRO) return;
    sessionStorage.setItem('jkc_intro_seen', 'true');

    if (!pixelCanvas) {
      setTimeout(dismissIntro, 5000);
      return;
    }

    const ctx = pixelCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    pixelCanvas.width = width * dpr;
    pixelCanvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Create offscreen text canvas to sample points for "JKC"
    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d');
    offscreen.width = width;
    offscreen.height = height;

    const fontSize = width < 768 ? Math.min(width * 0.34, 145) : Math.min(width * 0.22, 220);
    offCtx.fillStyle = '#ffffff';
    offCtx.font = `900 ${fontSize}px 'Space Grotesk', -apple-system, sans-serif`;
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';
    offCtx.fillText('JKC', width / 2, height / 2);

    const imgData = offCtx.getImageData(0, 0, width, height).data;
    const particles = [];
    const step = width < 768 ? 4 : 5; // Pixel density grid size

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const index = (y * width + x) * 4;
        if (imgData[index + 3] > 128) {
          // Point belongs to "JKC"
          const angle = Math.random() * Math.PI * 2;
          const dist = (Math.max(width, height) * 0.62) + Math.random() * 220;
          particles.push({
            targetX: x,
            targetY: y,
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist,
            startX: x + Math.cos(angle) * dist,
            startY: y + Math.sin(angle) * dist,
            size: step - 0.8,
            delay: Math.random() * 0.45,
            speed: 0.85 + Math.random() * 0.45,
            hue: Math.random() > 0.25 ? '#10b981' : '#34d399'
          });
        }
      }
    }

    const startTime = performance.now();
    const ASSEMBLY_DURATION = 1950; // Assembles into "JKC" in ~1.95s
    const TOTAL_INTRO_TIME = 5000;   // Exactly 5.0 seconds total

    function renderPixelIntro(now) {
      if (introDismissed) return;

      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      // Faint ambient background pulse
      const pulse = 0.5 + Math.sin(elapsed * 0.003) * 0.2;
      const grad = ctx.createRadialGradient(width / 2, height / 2, 20, width / 2, height / 2, width * 0.55);
      grad.addColorStop(0, `rgba(16, 185, 129, ${pulse * 0.18})`);
      grad.addColorStop(1, 'rgba(3, 4, 5, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Determine glow once assembled
      const isAssembled = elapsed > 2000;
      if (isAssembled) {
        ctx.shadowColor = 'rgba(16, 185, 129, 0.75)';
        ctx.shadowBlur = 10;
      } else {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
      }

      // Render assembling pixels
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = Math.max(0, Math.min(1, (elapsed - p.delay * 1000) / (ASSEMBLY_DURATION * p.speed)));
        
        // Snappy exponential easing
        const ease = localT === 1 ? 1 : 1 - Math.pow(2, -10 * localT);

        p.x = p.startX + (p.targetX - p.startX) * ease;
        p.y = p.startY + (p.targetY - p.startY) * ease;

        ctx.fillStyle = p.hue;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      // Reset shadow for next frame
      ctx.shadowBlur = 0;

      if (elapsed < TOTAL_INTRO_TIME) {
        requestAnimationFrame(renderPixelIntro);
      } else {
        dismissIntro();
      }
    }

    requestAnimationFrame(renderPixelIntro);
  }

  if (!HAS_SEEN_INTRO) {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startPixelIntro);
    } else {
      startPixelIntro();
    }
  }

  /* ==========================================================================
     2. THEME SWITCHER: SYSTEM / LIGHT / DARK (Logo-only Glow)
     ========================================================================== */
  const systemMediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let activeThemeMode = localStorage.getItem('jkc-theme-mode') || localStorage.getItem('jkc-theme') || 'dark';
  if (!['system', 'light', 'dark'].includes(activeThemeMode)) activeThemeMode = 'dark';

  function resolveTheme(mode) {
    if (mode === 'system') {
      return systemMediaQuery && systemMediaQuery.matches ? 'dark' : 'light';
    }
    return mode;
  }

  function applyThemeMode(mode) {
    activeThemeMode = mode;
    const resolved = resolveTheme(mode);
    htmlEl.setAttribute('data-theme', resolved);
    localStorage.setItem('jkc-theme-mode', mode);
    localStorage.setItem('jkc-theme', resolved);
    themeModeBtns.forEach((btn) => {
      const isSelected = btn.getAttribute('data-theme-mode') === mode;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  applyThemeMode(activeThemeMode);

  themeModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.getAttribute('data-theme-mode') || 'dark';
      applyThemeMode(nextMode);
    });
  });

  if (systemMediaQuery && typeof systemMediaQuery.addEventListener === 'function') {
    systemMediaQuery.addEventListener('change', () => {
      if (activeThemeMode === 'system') applyThemeMode('system');
    });
  }

  /* ==========================================================================
     3. 3D CAROUSEL CONTROLLER (Swapping Cards on Side Click)
     ========================================================================== */
  if (cards.length > 0) {
    function updateCarousel(newIndex) {
      currentCardIndex = (newIndex + totalCards) % totalCards;
      
      if (totalCards === 2) {
        cards.forEach((card, idx) => {
          card.classList.remove('active', 'prev', 'next', 'hidden');
          card.setAttribute('aria-selected', 'false');
          if (idx === currentCardIndex) {
            card.classList.add('active');
            card.setAttribute('aria-selected', 'true');
            card.setAttribute('tabindex', '0');
          } else {
            // When card 0 is active, card 1 shows at next (+offset); when card 1 is active, card 0 shows at prev (-offset)
            card.classList.add(currentCardIndex === 0 ? 'next' : 'prev');
            card.setAttribute('tabindex', '0');
          }
        });
      } else {
        const prevIndex = (currentCardIndex - 1 + totalCards) % totalCards;
        const nextIndex = (currentCardIndex + 1) % totalCards;

        cards.forEach((card, idx) => {
          card.classList.remove('active', 'prev', 'next', 'hidden');
          card.setAttribute('aria-selected', 'false');

          if (idx === currentCardIndex) {
            card.classList.add('active');
            card.setAttribute('aria-selected', 'true');
            card.setAttribute('tabindex', '0');
          } else if (idx === prevIndex) {
            card.classList.add('prev');
            card.setAttribute('tabindex', '0');
          } else if (idx === nextIndex) {
            card.classList.add('next');
            card.setAttribute('tabindex', '0');
          } else {
            card.classList.add('hidden');
            card.setAttribute('tabindex', '-1');
          }
        });
      }

      dots.forEach((dot, idx) => {
        if (idx === currentCardIndex) {
          dot.classList.add('active');
          dot.setAttribute('aria-selected', 'true');
        } else {
          dot.classList.remove('active');
          dot.setAttribute('aria-selected', 'false');
        }
      });
    }

    cards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        if (idx !== currentCardIndex) {
          updateCarousel(idx);
        }
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          updateCarousel(idx);
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        updateCarousel(currentCardIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        updateCarousel(currentCardIndex + 1);
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const targetIndex = parseInt(dot.getAttribute('data-index'), 10);
        updateCarousel(targetIndex);
      });
    });

    const carouselStage = document.getElementById('carousel-stage');
    if (carouselStage) {
      carouselStage.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          updateCarousel(currentCardIndex - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          updateCarousel(currentCardIndex + 1);
        }
      });

      // Mobile Touch Swipe for carousel
      let touchStartX = 0;
      let touchEndX = 0;

      carouselStage.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      carouselStage.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        const swipeDistance = touchEndX - touchStartX;
        if (swipeDistance > 45) {
          updateCarousel(currentCardIndex - 1);
        } else if (swipeDistance < -45) {
          updateCarousel(currentCardIndex + 1);
        }
      }, { passive: true });
    }

    updateCarousel(0);
  }

  /* ==========================================================================
     4. 2D ELASTIC BOUNCE & COLLISION PHYSICS FOR LANGUAGES
     Badges bounce off walls AND each other so they NEVER overlap!
     Supports direct dragging with mouse & finger.
     ========================================================================== */
  const arena = document.getElementById('draggable-arena');
  const badgeEls = Array.from(document.querySelectorAll('.drag-badge'));
  const floatingInfo = document.getElementById('arena-floating-info');
  const floatingTitle = document.getElementById('arena-info-title');
  const floatingTag = document.getElementById('arena-info-tag');
  const floatingDesc = document.getElementById('arena-info-desc');
  const gravityBtn = document.getElementById('arena-gravity-btn');
  const gravityLabel = document.getElementById('arena-gravity-label');
  const scatterBtn = document.getElementById('arena-scatter-btn');

  if (arena && badgeEls.length > 0) {
    const bodies = [];
    let activeInfoBody = null;
    let infoHideTimer = null;
    let gravityEnabled = false;

    function showFloatingInfo(body) {
      if (!floatingInfo || !body) return;
      clearTimeout(infoHideTimer);
      if (activeInfoBody && activeInfoBody !== body) {
        activeInfoBody.el.classList.remove('is-selected');
      }
      activeInfoBody = body;
      body.el.classList.add('is-selected');

      if (floatingTitle) floatingTitle.textContent = body.el.dataset.title || '';
      if (floatingTag) floatingTag.textContent = body.el.dataset.category || '';
      if (floatingDesc) floatingDesc.textContent = body.el.dataset.desc || '';

      floatingInfo.classList.add('visible');
      floatingInfo.setAttribute('aria-hidden', 'false');
      positionFloatingInfo(body);
    }

    function hideFloatingInfo() {
      if (!floatingInfo) return;
      clearTimeout(infoHideTimer);
      if (activeInfoBody) {
        activeInfoBody.el.classList.remove('is-selected');
        activeInfoBody = null;
      }
      floatingInfo.classList.remove('visible');
      floatingInfo.setAttribute('aria-hidden', 'true');
    }

    function positionFloatingInfo(body) {
      if (!floatingInfo || !body) return;
      const arenaW = arena.clientWidth;
      const arenaH = arena.clientHeight;
      const tipW = floatingInfo.offsetWidth || 240;
      const tipH = floatingInfo.offsetHeight || 86;

      let tx = body.x + (body.width / 2) - (tipW / 2);
      tx = Math.max(10, Math.min(tx, arenaW - tipW - 10));

      let ty = body.y - tipH - 12;
      if (ty < 10) {
        ty = Math.min(body.y + body.height + 12, arenaH - tipH - 10);
      }
      floatingInfo.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }

    // Initialize physical bodies for all Languages + AI Stacks
    badgeEls.forEach((el, i) => {
      const speedX = (i % 2 === 0 ? 0.72 : -0.72) * (0.78 + Math.random() * 0.42);
      const speedY = (i % 3 === 0 ? 0.62 : -0.62) * (0.78 + Math.random() * 0.42);
      bodies.push({
        el: el,
        x: 0,
        y: 0,
        vx: speedX,
        vy: speedY,
        width: 90,
        height: 80,
        radius: 46,
        isDragging: false,
        movedDist: 0,
        dragOffsetX: 0,
        dragOffsetY: 0,
        lastDragX: 0,
        lastDragY: 0,
        lastDragTime: 0
      });
    });

    function resetArenaLayout() {
      const arenaW = arena.clientWidth || 320;
      const arenaH = arena.clientHeight || 360;
      const cols = arenaW < 560 ? 3 : 5;
      const rows = Math.ceil(bodies.length / cols);

      bodies.forEach((b, i) => {
        const rect = b.el.getBoundingClientRect();
        if (rect.width > 0) {
          b.width = rect.width;
          b.height = rect.height;
          b.radius = Math.max(rect.width, rect.height) / 2;
        }
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cellW = (arenaW - 24) / cols;
        const cellH = (arenaH - 24) / Math.max(1, rows);
        const targetX = 12 + col * cellW + (cellW - b.width) / 2;
        const targetY = 12 + row * cellH + (cellH - b.height) / 2;

        b.x = Math.max(8, Math.min(targetX, arenaW - b.width - 8));
        b.y = Math.max(8, Math.min(targetY, arenaH - b.height - 8));
      });
    }

    // Set initial positions after rendering
    setTimeout(resetArenaLayout, 60);
    window.addEventListener('resize', resetArenaLayout);

    // Click empty arena area to dismiss pinned tap info
    arena.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.drag-badge')) {
        hideFloatingInfo();
      }
    });

    // Gravity Toggle Button (Zero-G <-> Gravity ON)
    if (gravityBtn) {
      gravityBtn.addEventListener('click', () => {
        gravityEnabled = !gravityEnabled;
        gravityBtn.classList.toggle('active', gravityEnabled);
        gravityBtn.setAttribute('aria-pressed', String(gravityEnabled));
        if (gravityLabel) {
          gravityLabel.textContent = gravityEnabled ? 'Gravity: ON' : 'Zero-G';
        }
        if (!gravityEnabled) {
          // Gently lift all tiles back into weightless float
          bodies.forEach((b) => {
            b.vx = (Math.random() > 0.5 ? 1 : -1) * (0.55 + Math.random() * 0.55);
            b.vy = -(0.55 + Math.random() * 0.65);
          });
        }
      });
    }

    // Scatter / Burst Button
    if (scatterBtn) {
      scatterBtn.addEventListener('click', () => {
        bodies.forEach((b) => {
          if (b.isDragging) return;
          if (gravityEnabled) {
            b.vx = (Math.random() - 0.5) * 12;
            b.vy = -(6 + Math.random() * 5.5);
          } else {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3.2 + Math.random() * 2.4;
            b.vx = Math.cos(angle) * speed;
            b.vy = Math.sin(angle) * speed;
          }
        });
      });
    }

    // Pointer Dragging + Floating Description Listeners
    bodies.forEach((b) => {
      b.el.addEventListener('pointerdown', (e) => {
        b.isDragging = true;
        b.movedDist = 0;
        b.el.classList.add('dragging');
        b.el.setPointerCapture(e.pointerId);

        const arenaRect = arena.getBoundingClientRect();
        b.dragOffsetX = (e.clientX - arenaRect.left) - b.x;
        b.dragOffsetY = (e.clientY - arenaRect.top) - b.y;

        b.lastDragX = e.clientX;
        b.lastDragY = e.clientY;
        b.lastDragTime = performance.now();

        showFloatingInfo(b);
      });

      b.el.addEventListener('pointermove', (e) => {
        if (!b.isDragging) return;
        const arenaRect = arena.getBoundingClientRect();
        const now = performance.now();
        const dt = Math.max(now - b.lastDragTime, 1);

        b.movedDist += Math.hypot(e.clientX - b.lastDragX, e.clientY - b.lastDragY);

        const nextX = (e.clientX - arenaRect.left) - b.dragOffsetX;
        const nextY = (e.clientY - arenaRect.top) - b.dragOffsetY;
        b.x = Math.max(0, Math.min(nextX, arena.clientWidth - b.width));
        b.y = Math.max(0, Math.min(nextY, arena.clientHeight - b.height));

        // Calculate toss velocity on drag
        const throwScale = gravityEnabled ? 12 : 8;
        b.vx = ((e.clientX - b.lastDragX) / dt) * throwScale;
        b.vy = ((e.clientY - b.lastDragY) / dt) * throwScale;

        // Clamp extreme speeds
        const maxV = gravityEnabled ? 11 : 5.5;
        b.vx = Math.max(-maxV, Math.min(maxV, b.vx));
        b.vy = Math.max(-maxV, Math.min(maxV, b.vy));

        b.lastDragX = e.clientX;
        b.lastDragY = e.clientY;
        b.lastDragTime = now;

        positionFloatingInfo(b);
      });

      function endDrag(e) {
        if (!b.isDragging) return;
        b.isDragging = false;
        b.el.classList.remove('dragging');

        // In Zero-G, ensure minimum speed so it keeps floating
        if (!gravityEnabled) {
          if (Math.abs(b.vx) < 0.3) b.vx = (Math.random() > 0.5 ? 0.7 : -0.7);
          if (Math.abs(b.vy) < 0.3) b.vy = (Math.random() > 0.5 ? 0.6 : -0.6);
        }

        // If dragged & tossed, hide tooltip on release; if quick tap, keep floating briefly
        if (b.movedDist > 6) {
          hideFloatingInfo();
        } else {
          clearTimeout(infoHideTimer);
          infoHideTimer = setTimeout(hideFloatingInfo, 3200);
        }

        try {
          b.el.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }

      b.el.addEventListener('pointerup', endDrag);
      b.el.addEventListener('pointercancel', endDrag);

      b.el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showFloatingInfo(b);
          clearTimeout(infoHideTimer);
          infoHideTimer = setTimeout(hideFloatingInfo, 3500);
        }
      });
    });

    // Main 2D Physics Animation Loop (60fps)
    function physicsTick() {
      const arenaW = arena.clientWidth;
      const arenaH = arena.clientHeight;

      if (arenaW > 0 && arenaH > 0) {
        // 1. Move and Wall Collisions
        bodies.forEach((b) => {
          if (!b.isDragging) {
            if (gravityEnabled) {
              b.vy += 0.28; // Downward gravity
              b.vx *= 0.995; // Mild air drag
            } else {
              // Gently settle high scatter/toss speeds back to calm float speed
              const speed = Math.hypot(b.vx, b.vy);
              if (speed > 1.35) {
                b.vx *= 0.985;
                b.vy *= 0.985;
              }
            }

            b.x += b.vx;
            b.y += b.vy;

            const wallBounce = gravityEnabled ? 0.72 : 1;

            // Left / Right Wall Bounce
            if (b.x <= 0) {
              b.x = 0;
              b.vx = Math.abs(b.vx) * wallBounce;
            } else if (b.x + b.width >= arenaW) {
              b.x = arenaW - b.width;
              b.vx = -Math.abs(b.vx) * wallBounce;
            }

            // Top / Bottom Wall Bounce
            if (b.y <= 0) {
              b.y = 0;
              b.vy = Math.abs(b.vy) * wallBounce;
            } else if (b.y + b.height >= arenaH) {
              b.y = arenaH - b.height;
              if (gravityEnabled) {
                b.vy = -Math.abs(b.vy) * 0.7;
                if (Math.abs(b.vy) < 0.65) b.vy = 0;
                b.vx *= 0.96; // Floor friction
              } else {
                b.vy = -Math.abs(b.vy);
              }
            }
          }
        });

        // 2. Pairwise Collision Check & Elastic Bounce (Never Overlap!)
        const restitution = gravityEnabled ? 0.78 : 1;
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const b1 = bodies[i];
            const b2 = bodies[j];

            const c1x = b1.x + b1.width / 2;
            const c1y = b1.y + b1.height / 2;
            const c2x = b2.x + b2.width / 2;
            const c2y = b2.y + b2.height / 2;

            const dx = c2x - c1x;
            const dy = c2y - c1y;
            const dist = Math.hypot(dx, dy);
            const minDist = (b1.radius + b2.radius) * 0.92;

            if (dist < minDist && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;

              const overlap = (minDist - dist) * 0.52;
              if (!b1.isDragging) {
                b1.x = Math.max(0, Math.min(b1.x - nx * overlap, arenaW - b1.width));
                b1.y = Math.max(0, Math.min(b1.y - ny * overlap, arenaH - b1.height));
              }
              if (!b2.isDragging) {
                b2.x = Math.max(0, Math.min(b2.x + nx * overlap, arenaW - b2.width));
                b2.y = Math.max(0, Math.min(b2.y + ny * overlap, arenaH - b2.height));
              }

              const kx = b1.vx - b2.vx;
              const ky = b1.vy - b2.vy;
              const velAlongNormal = nx * kx + ny * ky;

              if (velAlongNormal > 0) {
                const impulse = velAlongNormal * restitution;
                if (!b1.isDragging) {
                  b1.vx -= impulse * nx;
                  b1.vy -= impulse * ny;
                }
                if (!b2.isDragging) {
                  b2.vx += impulse * nx;
                  b2.vy += impulse * ny;
                }
              }
            }
          }
        }

        // 3. Render Positions
        bodies.forEach((b) => {
          b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`;
        });

        if (activeInfoBody) {
          positionFloatingInfo(activeInfoBody);
        }
      }

      requestAnimationFrame(physicsTick);
    }

    requestAnimationFrame(physicsTick);
  }

  /* ==========================================================================
     5. AI WORKBENCH PANELS (Tap / Hover Toggle)
     ========================================================================== */
  const aiPanels = document.querySelectorAll('.ai-panel-card');

  aiPanels.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.ai-external-link')) return;
      // Toggle active color state on mobile tap if not already active
      const wasActive = card.classList.contains('active');
      aiPanels.forEach((c) => c.classList.remove('active'));
      if (!wasActive) {
        card.classList.add('active');
      }
    });
  });

  /* ==========================================================================
     6. CURSOR GLOW
     ========================================================================== */
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let currentGlowX = mouseX;
  let currentGlowY = mouseY;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }, { passive: true });

  function animateCursorGlow() {
    if (cursorGlow) {
      currentGlowX += (mouseX - currentGlowX) * 0.12;
      currentGlowY += (mouseY - currentGlowY) * 0.12;
      cursorGlow.style.left = `${currentGlowX}px`;
      cursorGlow.style.top = `${currentGlowY}px`;
    }
    requestAnimationFrame(animateCursorGlow);
  }
  requestAnimationFrame(animateCursorGlow);

  /* ==========================================================================
     7. EMAIL COPY TO CLIPBOARD INTERACTION
     ========================================================================== */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyBtnText = document.getElementById('copy-btn-text');
  const emailAddress = 'jhonkyn.cabrigas@gmail.com';

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(emailAddress);
        if (copyBtnText) copyBtnText.textContent = 'Copied to Clipboard! ✓';
        copyBtn.style.borderColor = 'var(--emerald-primary)';
        copyBtn.style.color = 'var(--emerald-primary)';

        setTimeout(() => {
          if (copyBtnText) copyBtnText.textContent = 'Copy Email';
          copyBtn.style.borderColor = '';
          copyBtn.style.color = '';
        }, 2500);
      } catch (err) {
        const input = document.createElement('input');
        input.value = emailAddress;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        if (copyBtnText) copyBtnText.textContent = 'Copied! ✓';
        setTimeout(() => {
          if (copyBtnText) copyBtnText.textContent = 'Copy Email';
        }, 2000);
      }
    });
  }

  /* ==========================================================================
     8. MOBILE NAVIGATION MENU (Fade ease animation)
     ========================================================================== */
  if (mobileMenuBtn && mobileNav) {
    const mobileCloseBtn = document.getElementById('mobile-close-btn');

    function openMobileNav() {
      document.body.classList.add('menu-open');
      document.body.style.overflow = 'hidden';
      mobileNav.style.display = 'flex';
      requestAnimationFrame(() => {
        mobileNav.classList.add('open');
        mobileMenuBtn.classList.add('active');
      });
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    }

    function closeMobileNav() {
      mobileNav.classList.remove('open');
      mobileMenuBtn.classList.remove('active');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!mobileNav.classList.contains('open')) {
          mobileNav.style.display = 'none';
        }
      }, 280);
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.contains('open');
      if (!isOpen) openMobileNav();
      else closeMobileNav();
    });

    if (mobileCloseBtn) {
      mobileCloseBtn.addEventListener('click', closeMobileNav);
    }

    // Close on nav link click
    mobileNav.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        closeMobileNav();
      });
    });
  }

  /* ==========================================================================
     9. SMOOTH PAGE NAVIGATION & SCROLL-REVEAL PER SECTION
     ========================================================================== */
  document.body.classList.remove('page-fading-out');

  const revealTargets = [];
  document.querySelectorAll('.section-block').forEach((section) => {
    const header = section.querySelector('.section-header');
    if (header) revealTargets.push({ el: header, delay: 0 });

    const workingCard = section.querySelector('.working-card');
    if (workingCard) revealTargets.push({ el: workingCard, delay: 80 });

    const carousel = section.querySelector('.carousel-outer-wrapper');
    if (carousel) revealTargets.push({ el: carousel, delay: 80 });

    const sandbox = section.querySelector('.tech-sandbox-container');
    if (sandbox) revealTargets.push({ el: sandbox, delay: 60 });

    section.querySelectorAll('.ai-panel-card').forEach((card, idx) => {
      revealTargets.push({ el: card, delay: Math.min(idx * 70, 280) });
    });

    section.querySelectorAll('.exp-item').forEach((item, idx) => {
      revealTargets.push({ el: item, delay: Math.min(idx * 80, 240) });
    });

    section.querySelectorAll('.cert-card').forEach((card, idx) => {
      revealTargets.push({ el: card, delay: Math.min(idx * 80, 240) });
    });

    const githubWrap = section.querySelector('.github-graph-wrap');
    if (githubWrap) revealTargets.push({ el: githubWrap, delay: 80 });
  });

  const footerEl = document.querySelector('.site-footer');
  if (footerEl) revealTargets.push({ el: footerEl, delay: 40 });

  if (revealTargets.length > 0) {
    revealTargets.forEach(({ el, delay }) => {
      el.classList.add('scroll-reveal');
      el.style.setProperty('--reveal-delay', `${delay}ms`);
    });

    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('reveal-ready');

      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px'
      });

      revealTargets.forEach(({ el }) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
          el.classList.add('is-revealed');
        } else {
          revealObserver.observe(el);
        }
      });

      // Reveal target section immediately when jumping via anchor links (#projects, #experience, #github)
      function revealHashSection(hash) {
        if (!hash || !hash.startsWith('#')) return;
        const targetSection = document.querySelector(hash);
        if (!targetSection) return;
        targetSection.querySelectorAll('.scroll-reveal').forEach((el) => {
          el.classList.add('is-revealed');
          revealObserver.unobserve(el);
        });
      }

      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', () => {
          revealHashSection(anchor.getAttribute('href'));
        });
      });

      if (window.location.hash) {
        revealHashSection(window.location.hash);
      }
    } else {
      revealTargets.forEach(({ el }) => el.classList.add('is-revealed'));
    }
  }

  /* ==========================================================================
     10. CONTACT FORM DISPATCH MOCK
     ========================================================================== */
  window.handleContactSubmit = function() {
    const feedback = document.getElementById('form-feedback');
    const submitBtn = document.getElementById('contact-submit-btn');
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const messageInput = document.getElementById('contact-message');

    if (feedback && submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Transmitting...</span>';

      setTimeout(() => {
        feedback.className = 'form-feedback success';
        feedback.textContent = `✓ Thank you, ${nameInput.value}! Your message has been dispatched. Jhon Kyn Cabrigas will be in touch soon.`;
        
        nameInput.value = '';
        emailInput.value = '';
        messageInput.value = '';

        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Dispatch Message</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>`;
      }, 1000);
    }
  };

  /* ==========================================================================
     11. GITHUB CONTRIBUTIONS & COMMITS DOT MATRIX (Chronokyns - Last 16 Weeks)
     ========================================================================== */
  const githubGrid = document.getElementById('github-dot-grid');
  const githubTotalEl = document.getElementById('github-contrib-total');

  function formatLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function countToLevel(count) {
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count <= 3) return 2;
    if (count <= 6) return 3;
    return 4;
  }

  function renderGithubDots(days) {
    if (!githubGrid) return;
    githubGrid.innerHTML = '';

    if (!days.length) return;

    const fragment = document.createDocumentFragment();

    days.forEach((day) => {
      const cell = document.createElement('div');
      cell.className = 'github-dot-cell';

      const dot = document.createElement('span');
      dot.className = 'github-dot';
      const level = Math.min(4, Math.max(0, Number(day.level) || 0));
      dot.dataset.level = String(level);

      if (day.date) {
        const count = Number(day.count) || 0;
        const label = count === 1 ? '1 commit' : `${count} commits`;
        cell.title = `${label} on ${day.date}`;
      }

      cell.appendChild(dot);
      fragment.appendChild(cell);
    });

    githubGrid.appendChild(fragment);
  }

  if (githubGrid) {
    const WEEKS_TO_SHOW = 16;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Start 15 weeks ago on Sunday so the grid is exactly 16 columns (Sun..Sat)
    const startSunday = new Date(today);
    startSunday.setDate(today.getDate() - today.getDay() - ((WEEKS_TO_SHOW - 1) * 7));
    const totalGridDays = ((WEEKS_TO_SHOW - 1) * 7) + today.getDay() + 1;
    const sinceIso = startSunday.toISOString();

    const BASELINE_COUNTS = {
      '2026-11-16': 17,
      '2026-11-22': 3,
      '2026-12-01': 8
    };

    function buildWeekDays(countsByDate) {
      const days = [];
      for (let i = 0; i < totalGridDays; i++) {
        const d = new Date(startSunday);
        d.setDate(startSunday.getDate() + i);
        const iso = formatLocalDate(d);
        const count = Number(countsByDate[iso]) || 0;
        days.push({
          date: iso,
          count,
          level: countToLevel(count)
        });
      }
      return days;
    }

    function applyActivity(countsByDate, totalContribs, totalCommits) {
      const days = buildWeekDays(countsByDate);
      renderGithubDots(days);

      const commitsVal = typeof totalCommits === 'number'
        ? totalCommits
        : days.reduce((sum, d) => sum + d.count, 0);
      const contribsVal = typeof totalContribs === 'number'
        ? Math.max(totalContribs, commitsVal)
        : commitsVal;

      if (githubTotalEl) {
        const commitLabel = commitsVal === 1 ? 'COMMIT' : 'COMMITS';
        const contribLabel = contribsVal === 1 ? 'CONTRIBUTION' : 'CONTRIBUTIONS';
        githubTotalEl.textContent = `${commitsVal.toLocaleString()} ${commitLabel} • ${contribsVal.toLocaleString()} ${contribLabel} IN THE LAST ${WEEKS_TO_SHOW} WEEKS`;
      }
    }

    // 1. Instant render from localStorage cache or baseline snapshot
    let renderedCache = false;
    try {
      const cachedRaw = localStorage.getItem('jkc_gh_weeks_v1');
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.countsByDate) {
          applyActivity(cached.countsByDate, cached.totalContribs, cached.totalCommits);
          renderedCache = true;
        }
      }
    } catch (_e) {}

    if (!renderedCache) {
      applyActivity(BASELINE_COUNTS);
    }

    // 2. Fetch live commits across recently pushed public repos + contribution graph
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 6000) : null;
    const fetchOpts = controller ? { signal: controller.signal } : undefined;

    Promise.allSettled([
      fetch('https://github-contributions-api.jogruber.de/v4/Chronokyns?y=last', fetchOpts).then((r) => r.ok ? r.json() : null),
      fetch('https://api.github.com/users/Chronokyns/repos?per_page=100', fetchOpts).then((r) => r.ok ? r.json() : null)
    ])
      .then(async ([contribRes, reposRes]) => {
        const countsByDate = {};
        const contribData = contribRes.status === 'fulfilled' ? contribRes.value : null;
        const repos = reposRes.status === 'fulfilled' && Array.isArray(reposRes.value) ? reposRes.value : [];

        const startIsoDate = formatLocalDate(startSunday);
        let contribWindowTotal = 0;

        if (contribData && Array.isArray(contribData.contributions)) {
          contribData.contributions.forEach((item) => {
            if (item.date >= startIsoDate) {
              const c = Number(item.count) || 0;
              if (c > 0) {
                countsByDate[item.date] = Math.max(countsByDate[item.date] || 0, c);
                contribWindowTotal += c;
              }
            }
          });
        }

        const activeRepos = repos.filter((repo) => repo.pushed_at && repo.pushed_at >= sinceIso);
        const commitCountsByDate = {};
        let totalCommits = 0;

        if (activeRepos.length) {
          const commitLists = await Promise.all(
            activeRepos.map((repo) =>
              fetch(`https://api.github.com/repos/Chronokyns/${encodeURIComponent(repo.name)}/commits?since=${encodeURIComponent(sinceIso)}&per_page=100`, fetchOpts)
                .then((r) => (r.ok ? r.json() : []))
                .catch(() => [])
            )
          );

          commitLists.forEach((list) => {
            if (!Array.isArray(list)) return;
            list.forEach((entry) => {
              const rawDate = entry && entry.commit && entry.commit.author && entry.commit.author.date;
              if (!rawDate) return;
              const localIso = formatLocalDate(new Date(rawDate));
              if (localIso >= startIsoDate) {
                commitCountsByDate[localIso] = (commitCountsByDate[localIso] || 0) + 1;
                totalCommits += 1;
              }
            });
          });

          Object.keys(commitCountsByDate).forEach((dateKey) => {
            countsByDate[dateKey] = Math.max(countsByDate[dateKey] || 0, commitCountsByDate[dateKey]);
          });
        }

        if (Object.keys(countsByDate).length > 0) {
          const finalContribs = Math.max(contribWindowTotal, totalCommits);
          const finalCommits = totalCommits || finalContribs;
          applyActivity(countsByDate, finalContribs, finalCommits);
          try {
            localStorage.setItem('jkc_gh_weeks_v1', JSON.stringify({
              countsByDate,
              totalContribs: finalContribs,
              totalCommits: finalCommits
            }));
          } catch (_e) {}
        }
      })
      .catch(() => {})
      .finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
      });
  }

  /* ==========================================================================
     12. LIVE VIEWER SYNC (Multi-tab BroadcastChannel + Cross-device SSE Presence)
     ========================================================================== */
  const viewerCountEls = document.querySelectorAll('.live-viewer-count');
  const viewerLabelEls = document.querySelectorAll('.live-viewer-label');

  if (viewerCountEls.length > 0) {
    const ROOM_TOPIC = 'jkc-portfolio-live-viewers-v1';
    const PRESENCE_TTL_MS = 95000;
    const HEARTBEAT_MS = 45000;
    const viewerId = (() => {
      try {
        const existing = sessionStorage.getItem('jkc_tab_viewer_id');
        if (existing) return existing;
        const created = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem('jkc_tab_viewer_id', created);
        return created;
      } catch (_e) {
        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      }
    })();

    const activeViewers = new Map();
    activeViewers.set(viewerId, Date.now());

    function renderViewerCount() {
      const now = Date.now();
      activeViewers.set(viewerId, now);
      for (const [id, lastSeen] of activeViewers.entries()) {
        if (id !== viewerId && now - lastSeen > PRESENCE_TTL_MS) {
          activeViewers.delete(id);
        }
      }
      const count = Math.max(1, activeViewers.size);
      viewerCountEls.forEach((el) => { el.textContent = String(count); });
      viewerLabelEls.forEach((el) => { el.textContent = count === 1 ? 'person viewing now' : 'people viewing now'; });
    }

    function recordPresence(id, state) {
      if (!id) return;
      if (state === 'leave' && id !== viewerId) {
        activeViewers.delete(id);
      } else {
        activeViewers.set(id, Date.now());
      }
      renderViewerCount();
    }

    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('jkc_live_viewers') : null;
    if (channel) {
      channel.onmessage = (event) => {
        const msg = event.data;
        if (msg && msg.id) recordPresence(msg.id, msg.state);
      };
    }

    function sendHeartbeat(state = 'here') {
      activeViewers.set(viewerId, Date.now());
      renderViewerCount();
      if (channel) {
        try { channel.postMessage({ id: viewerId, state }); } catch (_e) {}
      }
      const payload = JSON.stringify({ id: viewerId, state });
      if (state === 'leave' && navigator.sendBeacon) {
        try { navigator.sendBeacon(`https://ntfy.sh/${ROOM_TOPIC}`, payload); } catch (_e) {}
        return;
      }
      fetch(`https://ntfy.sh/${ROOM_TOPIC}`, {
        method: 'POST',
        body: payload
      }).catch(() => {});
    }

    if (typeof EventSource !== 'undefined') {
      try {
        const es = new EventSource(`https://ntfy.sh/${ROOM_TOPIC}/sse?since=90s`);
        es.onmessage = (event) => {
          try {
            const envelope = JSON.parse(event.data);
            if (!envelope || !envelope.message) return;
            const payload = JSON.parse(envelope.message);
            if (payload && payload.id) recordPresence(payload.id, payload.state);
          } catch (_e) {}
        };
      } catch (_e) {}
    }

    renderViewerCount();
    sendHeartbeat('here');
    const hbTimer = setInterval(() => sendHeartbeat('here'), HEARTBEAT_MS);
    const pruneTimer = setInterval(renderViewerCount, 15000);
    window.addEventListener('pagehide', () => {
      clearInterval(hbTimer);
      clearInterval(pruneTimer);
      sendHeartbeat('leave');
    });
  }

});
