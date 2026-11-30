/**
 * SUBPAGE CONTROLLER — projects.html & stacks.html
 * Handles: theme toggle, mobile nav, AI panel tap interactions
 */
document.addEventListener('DOMContentLoaded', () => {
  const htmlEl = document.documentElement;
  const themeModeBtns = document.querySelectorAll('.theme-mode-btn');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');

  // ── Theme (System / Light / Dark — Logo-only glow) ──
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

  // ── Live Viewer Sync ──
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

  // ── Mobile Nav (fade ease) ──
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
        if (!mobileNav.classList.contains('open')) mobileNav.style.display = 'none';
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

    mobileNav.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        closeMobileNav();
      });
    });
  }

  // ── Page Navigation & Scroll-Reveal (smooth on all pages, no blackout) ──
  document.body.classList.remove('page-fading-out');

  const subRevealTargets = [];
  document.querySelectorAll('.proj-card, .lang-card, .ai-panel-card, .cert-card, .stack-group').forEach((el, idx) => {
    subRevealTargets.push({ el, delay: Math.min((idx % 4) * 70, 210) });
  });
  const subFooter = document.querySelector('.site-footer');
  if (subFooter) subRevealTargets.push({ el: subFooter, delay: 40 });

  if (subRevealTargets.length > 0) {
    subRevealTargets.forEach(({ el, delay }) => {
      el.classList.add('scroll-reveal');
      el.style.setProperty('--reveal-delay', `${delay}ms`);
    });

    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('reveal-ready');

      const subObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.06,
        rootMargin: '0px 0px -30px 0px'
      });

      subRevealTargets.forEach(({ el }) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
          el.classList.add('is-revealed');
        } else {
          subObserver.observe(el);
        }
      });
    } else {
      subRevealTargets.forEach(({ el }) => el.classList.add('is-revealed'));
    }
  }

  // ── AI Panel tap-to-reveal on mobile ──
  const aiPanels = document.querySelectorAll('.ai-panel-card');
  aiPanels.forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.ai-external-link')) return;
      const wasActive = card.classList.contains('active');
      aiPanels.forEach(c => c.classList.remove('active'));
      if (!wasActive) card.classList.add('active');
    });
  });

  // ── Sticky header shadow on scroll ──
  const header = document.getElementById('site-header');
  window.addEventListener('scroll', () => {
    if (header) {
      header.style.boxShadow = window.scrollY > 20
        ? '0 1px 24px rgba(0,0,0,0.5)'
        : 'none';
    }
  }, { passive: true });

  // ── Project Filtering (projects.html) ──
  const filterPills = document.querySelectorAll('.filter-pill');
  const projCards = document.querySelectorAll('.proj-card[data-category]');

  if (filterPills.length > 0 && projCards.length > 0) {
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const category = pill.getAttribute('data-filter');
        filterPills.forEach(p => {
          p.classList.remove('active');
          p.setAttribute('aria-selected', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-selected', 'true');

        projCards.forEach(card => {
          const cardCat = card.getAttribute('data-category');
          if (category === 'all' || cardCat === category) {
            card.classList.remove('card-filtered-out');
          } else {
            card.classList.add('card-filtered-out');
          }
        });
      });
    });
  }
});
