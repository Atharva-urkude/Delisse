(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const header = document.querySelector('.site-header, .header');
  const frame = document.querySelector('.hero-video-frame');
  const video = frame?.querySelector('video');
  const ribbons = [...document.querySelectorAll('.hero-ribbon, .side-ribbon')];
  const whatsapp = document.querySelector('.whatsapp-float');
  const footer = document.querySelector('.site-footer, .footer');

  // Bind error listener on decorative loader image without inline attributes
  document.querySelectorAll('.loader-cake img').forEach(img => {
    img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
  });

  // Update copyright year cleanly
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Smoothly dock floating WhatsApp FAB into the Footer social bar next to Insta & Facebook near the end
  const waSlot = document.getElementById('footer-wa-slot');
  const updateWhatsAppPosition = () => {
    if (!whatsapp || !footer) return;
    if (!waSlot) {
      const buttonStyle = getComputedStyle(whatsapp);
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const baseBottom = (parseFloat(buttonStyle.getPropertyValue('--whatsapp-bottom')) || 1.25) * rootFontSize;
      const footerBounds = footer.getBoundingClientRect();
      const buttonTop = innerHeight - baseBottom - whatsapp.offsetHeight;
      const buttonBottom = innerHeight - baseBottom;
      let lift = 0;
      if (footerBounds.top < buttonBottom && footerBounds.bottom > 0) {
        lift = Math.min(buttonBottom - footerBounds.top + 10, Math.max(0, buttonTop - 8));
      }
      whatsapp.style.setProperty('--whatsapp-footer-lift', `${lift.toFixed(1)}px`);
      return;
    }

    const cs = getComputedStyle(whatsapp);
    const rightPx = parseFloat(cs.right) || 21.6;
    const bottomPx = parseFloat(cs.bottom) || 21.6;
    const baseW = whatsapp.offsetWidth || 56;
    const baseH = whatsapp.offsetHeight || 56;
    const vpW = document.documentElement.clientWidth || innerWidth;
    const vpH = document.documentElement.clientHeight || innerHeight;
    const homeCx = vpW - rightPx - baseW / 2;
    const homeCy = vpH - bottomPx - baseH / 2;

    const footerBounds = footer.getBoundingClientRect();
    const slotRect = waSlot.getBoundingClientRect();
    const slotCx = slotRect.left + slotRect.width / 2;
    const slotCy = slotRect.top + slotRect.height / 2;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vpH);
    const enterPx = vpH - footerBounds.top;
    let rawT = Math.min(1, Math.max(0, (enterPx - 36) / Math.max(140, footerBounds.height * 0.68)));
    if (maxScroll > 0 && scrollY >= maxScroll - 24) rawT = 1;
    if (reduced.matches) rawT = rawT > 0.5 ? 1 : 0;

    const easeT = rawT * rawT * (3 - 2 * rawT);
    const dx = (slotCx - homeCx) * easeT;
    const dy = (slotCy - homeCy) * easeT;
    const targetScale = slotRect.width > 0 ? slotRect.width / baseW : 0.785;
    const sc = 1 + (targetScale - 1) * easeT;

    whatsapp.style.setProperty('--wa-dx', `${dx.toFixed(2)}px`);
    whatsapp.style.setProperty('--wa-dy', `${dy.toFixed(2)}px`);
    whatsapp.style.setProperty('--wa-scale', sc.toFixed(4));
    whatsapp.style.setProperty('--whatsapp-footer-lift', '0px');
    waSlot.classList.toggle('is-docked', easeT > 0.72);
  };

  // ---------- Smooth 60fps Bidirectional Scroll Choreography ----------
  const heroInner = document.querySelector('.hero-inner');
  const heroTitle = document.getElementById('hero-title');
  const heroLine1 = heroTitle?.querySelector('.hero-line-1');
  const heroLine2 = heroTitle?.querySelector('.hero-line-2');
  const heroScrollBar = document.querySelector('.hero-scroll');
  const storyPhoto = document.querySelector('.story-photo');
  const showcaseCard = document.querySelector('.home-showcase');
  const craftCards = [...document.querySelectorAll('.craft-card')];
  craftCards.forEach((card, i) => card.style.setProperty('--stack-index', String(i)));
  const galleryCards = [...document.querySelectorAll('.gallery-item')];
  galleryCards.forEach((card, i) => card.style.setProperty('--gallery-stack-index', String(i)));

  const scrollSelector = '.story-copy, .chapter, .section-intro, .review-panel, .b2b-card, .b2b-connect-card, .faq-item, .contact-card, .brochure-group-head';
  let scrollNodes = [...document.querySelectorAll(scrollSelector)];
  const registerScrollNodes = () => {
    scrollNodes = [...document.querySelectorAll(scrollSelector)];
    scrollNodes.forEach(node => node.setAttribute('data-scroll-item', ''));
  };
  registerScrollNodes();

  let smoothY = scrollY;
  let rafScroll = null;

  const updateScroll = () => {
    const targetY = scrollY;
    smoothY += (targetY - smoothY) * 0.2;
    if (Math.abs(targetY - smoothY) < 0.35) smoothY = targetY;

    header?.classList.toggle('is-scrolled', targetY > 40);

    if (!reduced.matches) {
      const tileSize = innerWidth <= 790 ? 20 : 28;
      ribbons.forEach((ribbon, idx) => {
        const shift = ((smoothY * 0.26) % tileSize) * (idx === 0 ? 1 : -1);
        ribbon.style.setProperty('--ribbon-y', `${shift.toFixed(2)}px`);
      });

      if (video) {
        const vy = Math.min(smoothY, innerHeight) * 0.035;
        video.style.transform = `translate3d(0, ${vy.toFixed(1)}px, 0) scale(1.04)`;
      }

      if (heroInner && frame) {
        const fh = frame.offsetHeight || 480;
        const enter = Math.min(1, Math.max(0, (smoothY - fh * 0.14) / (fh * 0.72)));
        const drift = Math.max(-20, (1 - enter) * 28);
        heroInner.style.setProperty('--scroll-lift', `${drift.toFixed(2)}px`);
        heroInner.style.setProperty('--scroll-scale', (0.97 + enter * 0.03).toFixed(4));
      } else if (heroInner) {
        const enter = Math.min(1, Math.max(0, smoothY / 360));
        heroInner.style.setProperty('--scroll-lift', `${(-enter * 16).toFixed(2)}px`);
      }

      if (heroScrollBar) {
        const fade = Math.max(0.25, 1 - smoothY / 500);
        heroScrollBar.style.opacity = fade.toFixed(3);
      }

      if (storyPhoto) {
        const r = storyPhoto.getBoundingClientRect();
        const center = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        storyPhoto.style.setProperty('--scroll-tilt', `${(Math.max(-1, Math.min(1, center)) * -18).toFixed(2)}px`);
      }

      if (showcaseCard) {
        const r = showcaseCard.getBoundingClientRect();
        const center = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        showcaseCard.style.setProperty('--showcase-drift', `${(Math.max(-1, Math.min(1, center)) * -14).toFixed(2)}px`);
      }

      if (heroTitle && heroLine1 && heroLine2) {
        const vhHero = innerHeight || 800;
        const r = heroTitle.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, (vhHero * 0.94 - r.top) / Math.max(200, vhHero * 0.48)));
        const smooth = (a, b, x) => {
          const t = Math.min(1, Math.max(0, (x - a) / Math.max(0.01, b - a)));
          return t * t * (3 - 2 * t);
        };
        const p1 = smooth(0, 0.48, prog);
        const p2 = smooth(0.42, 0.96, prog);
        heroTitle.style.setProperty('--line1-op', (0.08 + 0.92 * p1).toFixed(3));
        heroTitle.style.setProperty('--line1-y', `${((1 - p1) * 32).toFixed(2)}px`);
        heroTitle.style.setProperty('--line2-op', (0.04 + 0.96 * p2).toFixed(3));
        heroTitle.style.setProperty('--line2-y', `${((1 - p2) * 38).toFixed(2)}px`);
      }

      const vh = innerHeight || 800;
      scrollNodes.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const raw = (vh * 1.02 - rect.top) / (vh * 0.38);
        const p = Math.min(1, Math.max(0, raw));
        const stagger = (idx % 3) * 0.04;
        const eased = Math.min(1, Math.max(0, (p - stagger) / (1 - stagger)));
        const y = (1 - eased) * 22;
        const op = 0.58 + eased * 0.42;
        el.style.setProperty('--scroll-y', `${y.toFixed(2)}px`);
        el.style.setProperty('--scroll-opacity', op.toFixed(3));
      });

      const animateCardStack = (cards, yVar, scaleVar, gapOffset) => {
        if (!cards.length) return;
        const isMobile = innerWidth <= 790;
        cards.forEach((card, i) => {
          const rect = card.getBoundingClientRect();
          if (isMobile) {
            const nextCard = cards[i + 1];
            let scale = 1;
            let liftY = 0;
            if (nextCard) {
              const nextTop = nextCard.getBoundingClientRect().top;
              const overlap = Math.min(1, Math.max(0, (vh * 0.72 - nextTop) / (vh * 0.45)));
              scale = 1 - overlap * 0.055;
              liftY = -overlap * 8;
            }
            card.style.setProperty(scaleVar, scale.toFixed(4));
            card.style.setProperty(yVar, `${liftY.toFixed(2)}px`);
          } else {
            const prog = Math.min(1, Math.max(0, (vh * 0.98 - rect.top) / (vh * 0.36)));
            const offset = (1 - prog) * (18 + gapOffset(i));
            card.style.setProperty(yVar, `${offset.toFixed(2)}px`);
            card.style.setProperty(scaleVar, '1');
          }
        });
      };

      animateCardStack(craftCards, '--craft-y', '--craft-scale', i => i * 10);
      animateCardStack(galleryCards, '--gallery-y', '--gallery-scale', i => (i % 2) * 12);

      const menuCards = document.querySelectorAll('.product-card');
      menuCards.forEach((card, i) => {
        const rect = card.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, (vh * 1.04 - rect.top) / (vh * 0.34)));
        const lift = (1 - prog) * (18 + (i % 2) * 8);
        card.style.setProperty('--card-scroll-y', `${lift.toFixed(2)}px`);
      });
    } else {
      ribbons.forEach(r => r.style.removeProperty('--ribbon-y'));
      if (video) video.style.transform = '';
      heroInner?.style.removeProperty('--scroll-lift');
      storyPhoto?.style.removeProperty('--scroll-tilt');
      showcaseCard?.style.removeProperty('--showcase-drift');
      scrollNodes.forEach(el => {
        el.style.removeProperty('--scroll-y');
        el.style.removeProperty('--scroll-opacity');
      });
      craftCards.forEach(c => {
        c.style.removeProperty('--craft-y');
        c.style.removeProperty('--craft-scale');
      });
      galleryCards.forEach(c => {
        c.style.removeProperty('--gallery-y');
        c.style.removeProperty('--gallery-scale');
      });
    }

    updateWhatsAppPosition();

    if (Math.abs(targetY - smoothY) >= 0.35 && !reduced.matches) {
      rafScroll = requestAnimationFrame(updateScroll);
    } else {
      rafScroll = null;
    }
  };

  const queueScroll = () => {
    if (!rafScroll) rafScroll = requestAnimationFrame(updateScroll);
  };
  addEventListener('scroll', queueScroll, { passive: true });
  addEventListener('resize', queueScroll, { passive: true });
  reduced.addEventListener('change', queueScroll);
  updateScroll();

  // ---------- Smooth Intro Progress Loader ----------
  const loader = document.getElementById('page-loader');
  if (loader) {
    window.__delisseLoaderActive = true;
    const content = loader.querySelector('.loader-content');
    const track = content?.querySelector('.coffee-track');
    const fill = track?.querySelector('.coffee-fill');
    const stageEl = content?.querySelector('.loader-stage');
    const percent = content?.querySelector('.loader-percent');

    if (track && fill && percent) {
      let ready = document.readyState === 'complete';
      let readyAt = ready ? performance.now() : null;
      let finished = false;
      let progress = 0;
      const started = performance.now();
      const minDuration = reduced.matches ? 150 : 620;
      const finishTail = reduced.matches ? 80 : 220;
      const critical = [...document.querySelectorAll('header img')];
      const resources = critical.map(img => img.complete ? Promise.resolve() : new Promise(resolve => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 1600);
      }));
      if (video && video.readyState < 2) {
        resources.push(new Promise(resolve => {
          video.addEventListener('loadeddata', resolve, { once: true });
          video.addEventListener('error', resolve, { once: true });
          setTimeout(resolve, 2000);
        }));
      }
      Promise.allSettled(resources).then(() => {
        if (!ready) { ready = true; readyAt = performance.now(); }
      });

      let lastFrame = started;
      const tick = now => {
        if (finished) return;
        const dt = Math.min(64, Math.max(0, now - lastFrame)) / 1000;
        lastFrame = now;
        const elapsed = now - started;
        const target = ready && elapsed >= minDuration ? 100 : Math.min(88, (elapsed / minDuration) * 88);
        if (ready && readyAt !== null && now - readyAt < finishTail && progress < 100) {
          progress = Math.max(progress, Math.min(100, Math.max(target, progress + (100 - progress) * Math.min(1, dt * 8.5))));
        } else if (target > progress) {
          const speed = ready ? Math.max(38, (100 - progress) * 6.5) : Math.max(18, (target - progress) * 4.5);
          progress = Math.min(target, progress + speed * dt);
        }
        if (ready && elapsed >= minDuration + finishTail) progress = 100;

        const shown = Math.min(100, Math.round(progress));
        track.style.setProperty('--progress', `${progress.toFixed(2)}%`);
        fill.style.setProperty('--progress', `${progress.toFixed(2)}%`);
        percent.textContent = String(shown).padStart(2, '0') + '%';
        if (stageEl) stageEl.textContent = shown >= 100 ? 'Pronto!' : shown >= 72 ? 'Dusting cocoa' : shown >= 36 ? 'Folding mascarpone' : 'Brewing espresso';
        track.setAttribute('aria-valuenow', String(shown));
        if (shown >= 100) {
          finished = true;
          setTimeout(() => {
            loader.classList.add('is-hidden', 'hidden');
            setTimeout(() => loader.remove(), 480);
          }, 140);
        } else {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
      setTimeout(() => { if (!ready) { ready = true; readyAt = performance.now(); } }, 2800);
    }
  }

  // ---------- Ambient Hero Video Auto-Pause ----------
  if (frame && video) {
    let visible = true;
    const tryPlay = async () => { try { await video.play(); } catch {} };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (!visible) video.pause();
        else if (!reduced.matches && !document.hidden) tryPlay();
      }, { threshold: .08 }).observe(frame);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else if (visible && !reduced.matches) tryPlay();
    });
    if (reduced.matches) { video.autoplay = false; video.pause(); }
  }

  // ---------- Subtle Pointer Parallax & Accessible Gallery Zoom Dialog (Zero "EXPLORE" Halo Clutter) ----------
  let activeImage = null;
  let pointerQueued = false;
  let lastX = 0;
  let lastY = 0;
  const paintPointer = () => {
    pointerQueued = false;
    if (!fine.matches || reduced.matches || !activeImage) return;
    const rect = activeImage.getBoundingClientRect();
    const x = (lastX - rect.left) / rect.width - 0.5;
    const y = (lastY - rect.top) / rect.height - 0.5;
    activeImage.style.setProperty('--image-x', x * 12 + 'px');
    activeImage.style.setProperty('--image-y', y * 10 + 'px');
    activeImage.style.setProperty('--image-rotate', x * 1.4 + 'deg');
  };
  const clearImage = () => {
    if (activeImage) {
      activeImage.style.removeProperty('--image-x');
      activeImage.style.removeProperty('--image-y');
      activeImage.style.removeProperty('--image-rotate');
    }
    activeImage = null;
  };
  document.addEventListener('pointermove', event => {
    if (!fine.matches || reduced.matches) return;
    lastX = event.clientX;
    lastY = event.clientY;
    const image = event.target.closest('.gallery-item, .story-photo');
    if (image !== activeImage) {
      clearImage();
      activeImage = image;
    }
    if (!pointerQueued && activeImage) { pointerQueued = true; requestAnimationFrame(paintPointer); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearImage);

  const galleryItems = document.querySelectorAll('.gallery-item');
  if (galleryItems.length) {
    const zoom = document.createElement('dialog');
    zoom.className = 'image-dialog';
    zoom.setAttribute('aria-label', 'Product image detail');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close';
    closeBtn.setAttribute('aria-label', 'Close image detail');
    closeBtn.textContent = '×';
    const zoomImage = document.createElement('img');
    zoomImage.alt = '';
    const caption = document.createElement('p');
    zoom.append(closeBtn, zoomImage, caption);
    document.body.append(zoom);
    let zoomFocus = null;
    closeBtn.addEventListener('click', () => zoom.close());
    zoom.addEventListener('click', event => {
      if (event.target === zoom) {
        const r = zoom.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) zoom.close();
      }
    });
    zoom.addEventListener('close', () => { document.body.style.overflow = ''; zoomFocus?.focus(); });

    galleryItems.forEach(container => {
      const img = container.querySelector('img');
      if (!img || container.querySelector('.image-open')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'image-open';
      button.setAttribute('aria-label', 'View ' + img.alt);
      const hint = document.createElement('span');
      hint.className = 'image-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'VIEW DETAIL ↗';
      container.append(button, hint);
      button.addEventListener('click', () => {
        if (typeof zoom.showModal !== 'function') return;
        zoomFocus = button;
        zoomImage.src = img.currentSrc || img.src;
        zoomImage.alt = img.alt;
        caption.textContent = container.querySelector('figcaption')?.textContent || img.alt;
        document.body.style.overflow = 'hidden';
        clearImage();
        zoom.showModal();
      });
    });
  }

  // ---------- Mobile Navigation ----------
  const mobile = document.getElementById('mobile-nav');
  const toggle = document.getElementById('menu-toggle');
  const closeNav = restore => {
    if (!mobile?.classList.contains('open')) return;
    mobile.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Open navigation menu');
    if (toggle) toggle.textContent = '☰';
    if (restore) toggle?.focus();
  };
  toggle?.addEventListener('click', () => {
    const isOpen = mobile?.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    toggle.textContent = isOpen ? '×' : '☰';
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeNav(true); });
  document.addEventListener('click', event => { if (!mobile?.contains(event.target) && !toggle?.contains(event.target)) closeNav(false); });
  mobile?.addEventListener('click', event => { if (event.target.closest('a')) closeNav(false); });
  matchMedia('(min-width:1121px)').addEventListener('change', event => { if (event.matches) closeNav(false); });

  // ---------- Tiramisu Day/Night Toggle & 1.15s Top-to-Bottom Sweep (No Visible Clutter Box) ----------
  const themeBtn = document.getElementById('theme-toggle');
  const themeCheck = themeBtn?.querySelector('input[type="checkbox"]');
  const themeLabel = themeBtn?.querySelector('.toggle-text');
  let curtain = document.getElementById('theme-curtain');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.id = 'theme-curtain';
    curtain.className = 'theme-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.append(curtain);
  }
  let srStatus = document.getElementById('theme-sr-status');
  if (!srStatus) {
    srStatus = document.createElement('span');
    srStatus.id = 'theme-sr-status';
    srStatus.className = 'sr-only';
    srStatus.setAttribute('role', 'status');
    srStatus.setAttribute('aria-live', 'polite');
    document.body.append(srStatus);
  }

  let sweepTimer = null;
  let flipTimer = null;

  const announceTheme = isNight => {
    srStatus.textContent = isNight ? 'Night mode active' : 'Day mode active';
  };

  const syncToggleUI = isNight => {
    document.documentElement.dataset.theme = isNight ? 'night' : 'day';
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isNight));
      themeBtn.setAttribute('aria-label', `Switch to ${isNight ? 'day' : 'night'} mode`);
    }
    if (themeCheck) themeCheck.checked = isNight;
    if (themeLabel) themeLabel.textContent = isNight ? 'Day' : 'Night';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = isNight ? '#1D130F' : '#FAF4EB';
  };

  syncToggleUI(document.documentElement.dataset.theme === 'night');
  try {
    const saved = localStorage.getItem('delisse-original-theme');
    if (saved === 'night' || saved === 'day') syncToggleUI(saved === 'night');
  } catch {}

  themeBtn?.addEventListener('click', () => {
    const nextNight = document.documentElement.dataset.theme !== 'night';
    try { localStorage.setItem('delisse-original-theme', nextNight ? 'night' : 'day'); } catch {}

    clearTimeout(flipTimer);
    clearTimeout(sweepTimer);
    const prevBg = getComputedStyle(document.body).backgroundColor;
    if (prevBg && !reduced.matches) document.body.style.backgroundColor = prevBg;
    document.documentElement.classList.add('theme-transitioning');

    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(nextNight));
    if (themeCheck) themeCheck.checked = nextNight;
    if (themeLabel) themeLabel.textContent = nextNight ? 'Day' : 'Night';

    if (reduced.matches) {
      document.body.style.backgroundColor = '';
      syncToggleUI(nextNight);
      document.documentElement.classList.remove('theme-transitioning');
      announceTheme(nextNight);
      return;
    }

    curtain.classList.remove('is-sweeping', 'is-to-night', 'is-to-day');
    void curtain.offsetWidth;
    curtain.classList.add(nextNight ? 'is-to-night' : 'is-to-day', 'is-sweeping');

    flipTimer = setTimeout(() => {
      syncToggleUI(nextNight);
      announceTheme(nextNight);
    }, 150);

    sweepTimer = setTimeout(() => {
      document.body.style.backgroundColor = '';
      curtain.classList.remove('is-sweeping', 'is-to-night', 'is-to-day');
      document.documentElement.classList.remove('theme-transitioning');
    }, 1150);
  });

  // Active nav highlighting on index sections
  const sections = [...document.querySelectorAll('main > section[id]')];
  if (sections.length && 'IntersectionObserver' in window) {
    const tracker = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      document.querySelectorAll('.nav-links a[href^="#"]').forEach(link => {
        if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }), { rootMargin: '-20% 0px -55% 0px' });
    sections.forEach(section => tracker.observe(section));
  }

  // ---------- 3-Zone Bounded Bounce Snow Engine (Navbar + Card Bottom Borders + Footer) ----------
  const svgNS = 'http://www.w3.org/2000/svg';
  const makeSnowLedgeSvg = (clsName) => {
    const wrap = document.createElement('div');
    wrap.className = clsName;
    wrap.setAttribute('aria-hidden', 'true');
    const isMenuLedge = document.body.classList.contains('page-menu') && clsName === 'card-snow-ledge';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', isMenuLedge ? '0 0 600 34' : '0 0 600 22');
    svg.setAttribute('preserveAspectRatio', 'none');
    const back = document.createElementNS(svgNS, 'path');
    back.setAttribute('class', 'ledge-back');
    back.setAttribute('d', isMenuLedge
      ? 'M0,18 C65,4 140,22 225,10 C305,2 385,22 465,9 C525,3 570,17 600,12 L600,34 L0,34 Z'
      : 'M0,14 C55,5 120,17 195,9 C265,2 340,16 420,8 C495,2 555,14 600,10 L600,22 L0,22 Z');
    const front = document.createElementNS(svgNS, 'path');
    front.setAttribute('class', 'ledge-front');
    front.setAttribute('d', isMenuLedge
      ? 'M0,22 C80,9 155,26 245,15 C330,7 415,26 500,14 C550,9 582,19 600,17 L600,34 L0,34 Z'
      : 'M0,16 C70,8 145,19 225,12 C310,6 390,19 475,11 C535,7 575,15 600,13 L600,22 L0,22 Z');
    svg.append(back, front);
    wrap.append(svg);
    return wrap;
  };

  const mountCardSnow = () => {
    if (reduced.matches) return;
    const isPhone = innerWidth < 600;
    const isMenuPage = document.body.classList.contains('page-menu');
    const cards = document.querySelectorAll('.product-card, .craft-card, .gallery-item, .b2b-card, .b2b-connect-card, .b2c-spotlight, .contact-card, .review-panel, .faq-item, .home-showcase');
    cards.forEach(card => {
      if (card.querySelector('.card-snow-zone')) return;
      const zone = document.createElement('div');
      zone.className = 'card-snow-zone';
      zone.setAttribute('aria-hidden', 'true');
      zone.append(makeSnowLedgeSvg('card-snow-ledge'));

      const count = isMenuPage ? (isPhone ? 8 : 13) : (isPhone ? 5 : 8);
      for (let i = 0; i < count; i++) {
        const fl = document.createElement('span');
        fl.className = 'card-flake';
        const sz = (Math.random() * (isMenuPage ? 2.6 : 2) + (isMenuPage ? 1.6 : 1.4)).toFixed(1);
        fl.style.width = `${sz}px`;
        fl.style.height = `${sz}px`;
        fl.style.left = `${(Math.random() * 94 + 3).toFixed(1)}%`;
        fl.style.animationDuration = `${(Math.random() * 1.4 + 1.8).toFixed(2)}s`;
        fl.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
        zone.append(fl);
      }
      card.append(zone);
    });
  };

  document.addEventListener('delisse-products-rendered', () => {
    registerScrollNodes();
    mountCardSnow();
  });

  if (!reduced.matches) {
    // 1. Bounded Navbar Snow + Bottom Ledge & Bounce (Never outside navbar)
    if (header && !header.querySelector('.nav-snow')) {
      const navSnow = document.createElement('div');
      navSnow.className = 'nav-snow';
      navSnow.setAttribute('aria-hidden', 'true');
      const navH = header.offsetHeight || 72;
      navSnow.style.setProperty('--nav-drop', `${Math.max(46, navH - 12)}px`);
      navSnow.append(makeSnowLedgeSvg('nav-snow-ledge'));

      const count = innerWidth < 600 ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const fl = document.createElement('span');
        fl.className = 'nav-flake';
        const s = (Math.random() * 2.2 + 1.4).toFixed(1);
        fl.style.width = `${s}px`;
        fl.style.height = `${s}px`;
        fl.style.left = `${(Math.random() * 96 + 2).toFixed(1)}%`;
        fl.style.animationDuration = `${(Math.random() * 1.8 + 2.2).toFixed(2)}s`;
        fl.style.animationDelay = `${(-Math.random() * 4).toFixed(2)}s`;
        navSnow.append(fl);
      }
      header.prepend(navSnow);
    }

    // 2. Card Bottom Border Ledge + Bouncing Flakes
    mountCardSnow();

    // 3. Footer Winter Scene (Sun in Day / Moon & Stars in Night + Interactive Santa on Snowbank)
    if (footer && !footer.querySelector('.footer-sky')) {
      const footerSky = document.createElement('div');
      footerSky.className = 'footer-sky';
      footerSky.setAttribute('aria-hidden', 'true');

      // Crisp twinkling 4-point evening stars (visible on cream Night footer)
      const starsWrap = document.createElement('div');
      starsWrap.className = 'scene-stars';
      [[14, 18, 12], [29, 44, 9], [43, 14, 13], [57, 32, 10], [69, 18, 12], [81, 40, 10], [92, 24, 11]].forEach(([left, top, sz], idx) => {
        const st = document.createElement('span');
        st.className = 'scene-star';
        st.style.left = `${left}%`;
        st.style.top = `${top}%`;
        st.style.width = `${sz}px`;
        st.style.height = `${sz}px`;
        st.style.animationDelay = `${(idx * 0.45).toFixed(2)}s`;
        const stSvg = document.createElementNS(svgNS, 'svg');
        stSvg.setAttribute('viewBox', '0 0 24 24');
        const stPath = document.createElementNS(svgNS, 'path');
        stPath.setAttribute('d', 'M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z');
        stSvg.append(stPath);
        st.append(stSvg);
        starsWrap.append(st);
      });
      footerSky.append(starsWrap);

      // Golden Sun (Day mode)
      const sunWrap = document.createElement('div');
      sunWrap.className = 'scene-celestial scene-sun';
      const sunSvg = document.createElementNS(svgNS, 'svg');
      sunSvg.setAttribute('viewBox', '0 0 80 80');
      const sunGlow = document.createElementNS(svgNS, 'circle');
      sunGlow.setAttribute('cx', '40'); sunGlow.setAttribute('cy', '40'); sunGlow.setAttribute('r', '26');
      sunGlow.setAttribute('fill', 'rgba(255, 209, 102, 0.25)');
      const sunCore = document.createElementNS(svgNS, 'circle');
      sunCore.setAttribute('cx', '40'); sunCore.setAttribute('cy', '40'); sunCore.setAttribute('r', '16');
      sunCore.setAttribute('fill', '#FFD166');
      sunSvg.append(sunGlow, sunCore);
      for (let a = 0; a < 8; a++) {
        const ray = document.createElementNS(svgNS, 'line');
        const ang = (a * 45) * Math.PI / 180;
        ray.setAttribute('x1', (40 + Math.cos(ang) * 20).toFixed(1));
        ray.setAttribute('y1', (40 + Math.sin(ang) * 20).toFixed(1));
        ray.setAttribute('x2', (40 + Math.cos(ang) * 30).toFixed(1));
        ray.setAttribute('y2', (40 + Math.sin(ang) * 30).toFixed(1));
        ray.setAttribute('stroke', '#FFD166');
        ray.setAttribute('stroke-width', '2.5');
        ray.setAttribute('stroke-linecap', 'round');
        sunSvg.append(ray);
      }
      sunWrap.append(sunSvg);
      footerSky.append(sunWrap);

      // Simple, realistic silver-gray Moon (Night mode)
      const moonWrap = document.createElement('div');
      moonWrap.className = 'scene-celestial scene-moon';
      const moonSvg = document.createElementNS(svgNS, 'svg');
      moonSvg.setAttribute('viewBox', '0 0 80 80');

      const moonHalo = document.createElementNS(svgNS, 'circle');
      moonHalo.setAttribute('cx', '40'); moonHalo.setAttribute('cy', '40'); moonHalo.setAttribute('r', '27');
      moonHalo.setAttribute('fill', 'rgba(148, 156, 166, 0.18)');

      const moonDisc = document.createElementNS(svgNS, 'circle');
      moonDisc.setAttribute('cx', '40'); moonDisc.setAttribute('cy', '40'); moonDisc.setAttribute('r', '20');
      moonDisc.setAttribute('fill', '#C7CDD6');
      moonDisc.setAttribute('stroke', '#9FA8B4');
      moonDisc.setAttribute('stroke-width', '1.4');

      const makeCrater = (cx, cy, r, op = '0.42') => {
        const c = document.createElementNS(svgNS, 'circle');
        c.setAttribute('cx', String(cx)); c.setAttribute('cy', String(cy)); c.setAttribute('r', String(r));
        c.setAttribute('fill', '#97A0AC');
        c.setAttribute('opacity', op);
        return c;
      };

      moonSvg.append(
        moonHalo,
        moonDisc,
        makeCrater(33, 33, 3.6, '.48'),
        makeCrater(46, 36, 2.4, '.4'),
        makeCrater(38, 47, 4.2, '.44'),
        makeCrater(48, 46, 1.8, '.38'),
        makeCrater(30, 42, 1.9, '.35')
      );
      moonWrap.append(moonSvg);
      footerSky.append(moonWrap);

      footer.prepend(footerSky);
    }

    if (footer && !footer.querySelector('.footer-santa')) {
      const santaBtn = document.createElement('button');
      santaBtn.type = 'button';
      santaBtn.className = 'footer-santa';
      santaBtn.setAttribute('aria-label', 'Santa sleigh delivering Délisse Tiramisu — click or hover to animate');
      const sSvg = document.createElementNS(svgNS, 'svg');
      sSvg.setAttribute('viewBox', '0 0 120 88');

      const makeEl = (tag, attrs) => {
        const el = document.createElementNS(svgNS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        return el;
      };

      // Golden Sleigh Runners & Carriage
      sSvg.append(
        makeEl('path', { d: 'M16 74 Q32 82 94 78 Q106 77 110 68', fill: 'none', stroke: '#D4A857', 'stroke-width': '3.5', 'stroke-linecap': 'round' }),
        makeEl('line', { x1: '34', y1: '68', x2: '32', y2: '78', stroke: '#D4A857', 'stroke-width': '2.6' }),
        makeEl('line', { x1: '76', y1: '68', x2: '76', y2: '78', stroke: '#D4A857', 'stroke-width': '2.6' }),
        makeEl('path', { d: 'M20 46 Q20 68 42 68 L84 68 Q94 68 96 52 L74 52 Q66 56 54 54 L34 44 Q24 40 20 46 Z', fill: '#8C232C', stroke: '#D4A857', 'stroke-width': '2' }),
        // Délisse Tiramisu Gift Box at back of sleigh
        makeEl('rect', { x: '27', y: '34', width: '20', height: '16', rx: '3', fill: '#F7E1C4', stroke: '#5C2E1B', 'stroke-width': '1.6' }),
        makeEl('line', { x1: '37', y1: '34', x2: '37', y2: '50', stroke: '#B4232D', 'stroke-width': '2.4' }),
        makeEl('line', { x1: '27', y1: '42', x2: '47', y2: '42', stroke: '#B4232D', 'stroke-width': '2' }),
        // Santa Torso & Coat
        makeEl('path', { d: 'M52 38 Q62 32 72 38 L74 56 L50 56 Z', fill: '#C82832' }),
        makeEl('rect', { x: '50', y: '48', width: '24', height: '4', rx: '1', fill: '#33180C' }),
        makeEl('rect', { x: '59', y: '47.5', width: '6', height: '5', rx: '1', fill: '#FFD166' }),
        // Waving Arm Group
        (() => {
          const g = makeEl('g', { class: 'santa-arm' });
          g.append(
            makeEl('path', { d: 'M68 42 Q80 34 86 26', fill: 'none', stroke: '#C82832', 'stroke-width': '6', 'stroke-linecap': 'round' }),
            makeEl('circle', { cx: '87', cy: '25', r: '3.6', fill: '#FFFFFF' })
          );
          return g;
        })(),
        // Santa Head, Rosy Cheeks, Beard & Hat
        makeEl('circle', { cx: '62', cy: '26', r: '8.5', fill: '#FCE0C8' }),
        makeEl('circle', { cx: '58.5', cy: '26.5', r: '1.6', fill: '#EE8A7C', opacity: '.75' }),
        makeEl('circle', { cx: '65.5', cy: '26.5', r: '1.6', fill: '#EE8A7C', opacity: '.75' }),
        makeEl('circle', { cx: '59.5', cy: '24', r: '1', fill: '#2B1810' }),
        makeEl('circle', { cx: '64.5', cy: '24', r: '1', fill: '#2B1810' }),
        makeEl('path', { d: 'M53 28 Q62 42 71 28 Q69 36 62 39 Q55 36 53 28 Z', fill: '#FFFFFF' }),
        // Hat + fluffy trim & pompom
        makeEl('path', { d: 'M52 21 Q62 5 76 18 L72 22 Z', fill: '#C82832' }),
        makeEl('rect', { x: '52', y: '19', width: '20', height: '4.5', rx: '2.2', fill: '#FFFFFF' }),
        makeEl('circle', { cx: '77', cy: '18', r: '3.2', fill: '#FFFFFF' })
      );

      santaBtn.append(sSvg);
      let santaTimer = null;
      const triggerSanta = () => {
        if (reduced.matches) return;
        santaBtn.classList.remove('is-clicked');
        void santaBtn.offsetWidth;
        santaBtn.classList.add('is-clicked');
        clearTimeout(santaTimer);
        santaTimer = setTimeout(() => santaBtn.classList.remove('is-clicked'), 1500);

        for (let k = 0; k < 8; k++) {
          const sp = document.createElement('span');
          sp.className = 'santa-sparkle';
          const sx = (Math.random() * 84 - 56).toFixed(0);
          const sy = -(Math.random() * 44 + 14).toFixed(0);
          sp.style.left = `${40 + Math.random() * 42}px`;
          sp.style.top = `${26 + Math.random() * 24}px`;
          sp.style.setProperty('--sx', `${sx}px`);
          sp.style.setProperty('--sy', `${sy}px`);
          santaBtn.append(sp);
          setTimeout(() => sp.remove(), 980);
        }
      };
      santaBtn.addEventListener('click', triggerSanta);
      santaBtn.addEventListener('pointerenter', () => {
        if (!santaBtn.classList.contains('is-clicked')) santaBtn.classList.add('is-cheering');
      });
      santaBtn.addEventListener('pointerleave', () => santaBtn.classList.remove('is-cheering'));
      footer.append(santaBtn);
    }

    // 3B. Footer Snowflakes Bouncing Onto Snowbank
    if (footer && !footer.querySelector('.footer-snow-bank')) {
      const snowLayer = document.createElement('div');
      snowLayer.className = 'footer-snow-layer';
      snowLayer.setAttribute('aria-hidden', 'true');
      const dropDist = Math.max(170, (footer.offsetHeight || 260) - 42);
      snowLayer.style.setProperty('--footer-drop', `${dropDist}px`);

      const footerCount = innerWidth < 600 ? 22 : 38;
      for (let i = 0; i < footerCount; i++) {
        const fl = document.createElement('span');
        fl.className = 'footer-flake';
        const sz = (Math.random() * 3.6 + 1.8).toFixed(1);
        fl.style.width = `${sz}px`;
        fl.style.height = `${sz}px`;
        fl.style.left = `${(Math.random() * 96 + 2).toFixed(1)}%`;
        fl.style.animationDuration = `${(Math.random() * 2.4 + 2.8).toFixed(2)}s`;
        fl.style.animationDelay = `${(-Math.random() * 5).toFixed(2)}s`;
        snowLayer.append(fl);
      }

      const snowBank = document.createElement('div');
      snowBank.className = 'footer-snow-bank';
      snowBank.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', '0 0 1440 120');
      svg.setAttribute('preserveAspectRatio', 'none');

      const backPath = document.createElementNS(svgNS, 'path');
      backPath.setAttribute('class', 'snow-back');
      backPath.setAttribute('d', 'M0,58 C180,18 320,76 540,42 C760,8 920,74 1140,36 C1280,14 1380,44 1440,32 L1440,120 L0,120 Z');

      const midPath = document.createElementNS(svgNS, 'path');
      midPath.setAttribute('class', 'snow-mid');
      midPath.setAttribute('d', 'M0,74 C160,38 350,86 590,54 C820,22 1030,82 1260,46 C1350,32 1410,56 1440,52 L1440,120 L0,120 Z');

      const frontPath = document.createElementNS(svgNS, 'path');
      frontPath.setAttribute('class', 'snow-front');
      frontPath.setAttribute('d', 'M0,88 C210,50 420,96 670,68 C900,42 1110,98 1320,66 C1390,55 1425,70 1440,68 L1440,120 L0,120 Z');

      svg.append(backPath, midPath, frontPath);
      snowBank.append(svg);

      footer.prepend(snowLayer);
      footer.append(snowBank);
    }

    document.addEventListener('visibilitychange', () => {
      const state = document.hidden ? 'paused' : 'running';
      document.querySelectorAll('.nav-flake, .card-flake, .footer-flake').forEach(el => {
        el.style.animationPlayState = state;
      });
    });
  }
})();
