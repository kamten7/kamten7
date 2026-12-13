K7.initReveal();

  const nav = document.querySelector('.main-nav');
  const navLinks = nav ? [...nav.querySelectorAll('a:not(.repo)')] : [];
  const navGlow = nav ? nav.querySelector('.nav-glow') : null;
  let navIndex = 0;
  let navTimer = 0;

  function placeNavGlow(index) {
    if (!nav || !navGlow || !navLinks[index]) return;
    const navBox = nav.getBoundingClientRect();
    const linkBox = navLinks[index].getBoundingClientRect();
    navGlow.style.width = linkBox.width + 'px';
    navGlow.style.transform = 'translateX(' + (linkBox.left - navBox.left) + 'px)';
  }

  function cycleNav() {
    if (document.hidden || !navLinks.length) return;
    navIndex = (navIndex + 1) % navLinks.length;
    placeNavGlow(navIndex);
  }

  if (nav && navGlow && navLinks.length && !K7.reduceMotion) {
    placeNavGlow(0);
    navTimer = setInterval(cycleNav, 2800);
    navLinks.forEach((link, index) => {
      link.addEventListener('mouseenter', () => {
        navIndex = index;
        placeNavGlow(index);
      });
    });
    nav.addEventListener('mouseenter', () => clearInterval(navTimer));
    nav.addEventListener('mouseleave', () => {
      clearInterval(navTimer);
      navTimer = setInterval(cycleNav, 2800);
    });
    window.addEventListener('resize', () => placeNavGlow(navIndex));
  }

  const reduceMotion = K7.reduceMotion;
  const boot = document.querySelector('.boot');
  const fx = document.getElementById('fx');
  const jumpFlash = document.querySelector('.jump-flash');
  const rootEl = document.documentElement;

  if (reduceMotion) {
    if (boot) boot.remove();
  } else {
    if (boot) setTimeout(() => boot.remove(), 1200);

    let targetEnergy = 0;
    let energy = 0;
    let lastScroll = window.scrollY;
    let scrollQueued = false;

    window.addEventListener('scroll', () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        targetEnergy = Math.min(1, Math.abs(y - lastScroll) / 42);
        lastScroll = y;
        rootEl.style.setProperty('--grain-shift', ((y * 0.2) % 160).toFixed(1) + 'px');
        scrollQueued = false;
      });
    }, { passive: true });

    if (fx && fx.getContext) {
      const ctx = fx.getContext('2d');
      const sprites = {};
      const colors = ['#ff3d9a', '#4de8ff', '#f6f0ff'];
      const ambient = [];
      const bursts = [];
      let w = 0;
      let h = 0;
      let frames = 0;

      function rgba(hex, alpha) {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
      }

      function makeSprite(hex) {
        const sprite = document.createElement('canvas');
        sprite.width = sprite.height = 48;
        const s = sprite.getContext('2d');
        const g = s.createRadialGradient(24, 24, 0, 24, 24, 24);
        g.addColorStop(0, rgba(hex, 0.95));
        g.addColorStop(0.35, rgba(hex, 0.38));
        g.addColorStop(1, rgba(hex, 0));
        s.fillStyle = g;
        s.fillRect(0, 0, 48, 48);
        return sprite;
      }

      colors.forEach((c) => { sprites[c] = makeSprite(c); });

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = window.innerWidth;
        h = window.innerHeight;
        fx.width = Math.round(w * dpr);
        fx.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function ambientParticle() {
        const c = colors[Math.floor(Math.random() * colors.length)];
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12,
          r: Math.random() * 1.5 + 0.35,
          a: Math.random() * 0.32 + 0.06,
          sprite: sprites[c]
        };
      }

      function spawnBurst(x, y, count) {
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 3.6 + 0.5;
          bursts.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.3,
            r: Math.random() * 2.1 + 0.45,
            life: 1,
            decay: Math.random() * 0.018 + 0.012,
            sprite: sprites[colors[Math.floor(Math.random() * colors.length)]]
          });
        }
      }

      function draw() {
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';

        for (const p of ambient) {
          p.x += p.vx * (1 + energy * 2.4);
          p.y += p.vy * (1 + energy * 2.4);
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;
          const size = p.r * 6;
          ctx.globalAlpha = p.a * (0.75 + energy * 0.5);
          ctx.drawImage(p.sprite, p.x - size / 2, p.y - size / 2, size, size);
        }

        for (let i = bursts.length - 1; i >= 0; i--) {
          const p = bursts[i];
          p.life -= p.decay;
          if (p.life <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + 0.035;
          const size = p.r * 7;
          ctx.globalAlpha = p.life * 0.9;
          ctx.drawImage(p.sprite, p.x - size / 2, p.y - size / 2, size, size);
        }

        if (energy > 0.38 && frames % 9 === 0) {
          spawnBurst(Math.random() * w, Math.random() > 0.5 ? h - 6 : 6, 3 + Math.round(energy * 6));
        }

        energy += (targetEnergy - energy) * 0.08;
        targetEnergy *= 0.92;
        frames++;
        if (frames % 3 === 0) rootEl.style.setProperty('--scroll-energy', energy.toFixed(3));
        requestAnimationFrame(draw);
      }

      resize();
      for (let i = 0; i < 72; i++) ambient.push(ambientParticle());
      window.addEventListener('resize', resize);
      requestAnimationFrame(draw);
      setTimeout(() => spawnBurst(w * 0.5, h * 0.44, 80), 240);
      setTimeout(() => {
        spawnBurst(w * 0.16, h * 0.3, 34);
        spawnBurst(w * 0.84, h * 0.3, 34);
      }, 520);

      document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', (event) => {
          const x = event.clientX || w / 2;
          const y = event.clientY || h / 2;
          spawnBurst(x, y, 46);
          if (jumpFlash) {
            jumpFlash.style.setProperty('--fx-x', x + 'px');
            jumpFlash.style.setProperty('--fx-y', y + 'px');
            jumpFlash.classList.remove('on');
            void jumpFlash.offsetWidth;
            jumpFlash.classList.add('on');
          }
        });
      });
    }
  }
