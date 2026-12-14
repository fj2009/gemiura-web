/* Gemiura · capa de movimiento (anime.js + two.js)
   Mejora estética: campo de nodos interactivo, revelados escalonados,
   contadores y microinteracciones. Respeta ?estatico / reduced-motion. */
(() => {
  'use strict';

  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estatico = reducido || new URLSearchParams(location.search).has('estatico');
  if (estatico) return;
  if (typeof anime === 'undefined') return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fino = matchMedia('(pointer:fine)').matches;

  /* ── 1 · hero: campo de nodos con two.js ─────────────────────── */
  const montarCampo = () => {
    const fondo = $('.hero__fondo');
    if (!fondo || typeof Two === 'undefined') return;
    const capa = document.createElement('div');
    capa.className = 'hero__campo';
    capa.setAttribute('aria-hidden', 'true');
    fondo.appendChild(capa);

    const two = new Two({ type: Two.Types.canvas, fitted: true, autostart: true }).appendTo(capa);
    const N = Math.min(42, Math.max(24, Math.floor(window.innerWidth / 36)));
    const nodos = [];
    const pal = ['#FC6B00', '#F6B050', '#8a7f72', '#5f564c'];
    const rnd = (a, b) => a + Math.random() * (b - a);

    for (let i = 0; i < N; i++) {
      const x = rnd(0, two.width);
      const y = rnd(0, two.height);
      const r = rnd(1.2, 2.8);
      const c = two.makeCircle(x, y, r);
      c.noStroke();
      c.fill = pal[i % pal.length];
      c.opacity = rnd(0.18, 0.55);
      nodos.push({ c, x, y, ox: x, oy: y, vx: rnd(-0.18, 0.18), vy: rnd(-0.18, 0.18), r });
    }

    const puntero = { x: two.width * 0.6, y: two.height * 0.4, activo: false };
    const hero = $('.hero');
    if (hero && fino) {
      hero.addEventListener('pointermove', e => {
        const rect = hero.getBoundingClientRect();
        puntero.x = e.clientX - rect.left;
        puntero.y = e.clientY - rect.top;
        puntero.activo = true;
      });
      hero.addEventListener('pointerleave', () => { puntero.activo = false; });
    }

    const lineas = two.makeGroup();
    lineas.noFill();

    two.bind('update', () => {
      const w = two.width;
      const h = two.height;
      // limpiar lineas previas
      lineas.remove(lineas.children.slice());
      for (let i = 0; i < nodos.length; i++) {
        const n = nodos[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20 || n.x > w + 20) n.vx *= -1;
        if (n.y < -20 || n.y > h + 20) n.vy *= -1;
        // leve atraccion al puntero
        if (puntero.activo) {
          const dx = puntero.x - n.x;
          const dy = puntero.y - n.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 180) {
            n.x += dx * 0.003;
            n.y += dy * 0.003;
          }
        }
        n.c.translation.set(n.x, n.y);
      }
      // conexiones cercanas
      const maxD = Math.min(170, Math.max(110, w * 0.11));
      for (let i = 0; i < nodos.length; i++) {
        for (let j = i + 1; j < nodos.length; j++) {
          const a = nodos[i], b = nodos[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxD) {
            const l = two.makeLine(a.x, a.y, b.x, b.y);
            l.stroke = '#FC6B00';
            l.linewidth = 0.6;
            l.opacity = (1 - d / maxD) * 0.22;
            lineas.add(l);
          }
        }
      }
      // conexion al puntero
      if (puntero.activo) {
        for (let i = 0; i < nodos.length; i++) {
          const n = nodos[i];
          const d = Math.hypot(puntero.x - n.x, puntero.y - n.y);
          if (d < 150) {
            const l = two.makeLine(puntero.x, puntero.y, n.x, n.y);
            l.stroke = '#F6B050';
            l.linewidth = 0.7;
            l.opacity = (1 - d / 150) * 0.35;
            lineas.add(l);
          }
        }
      }
    });

    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { two.fit(); }, 120);
    });
  };

  /* ── 2 · revelados con anime.js (stagger) ────────────────────── */
  const montarRevelados = () => {
    // potenciar tarjetas/planes/fases cuando entran
    const grupos = [
      { sel: '.confianza__marcas li', y: 24, delay: 80 },
      { sel: '.ficha', y: 30, delay: 120 },
      { sel: '.plan', y: 34, delay: 120 },
      { sel: '.colaborador:not(.pase-caso)', y: 28, delay: 100 },
      { sel: '.servicio', y: 18, delay: 60 }
    ];

    grupos.forEach(g => {
      const els = $$(g.sel).filter(el => !el.__animeReady);
      if (!els.length) return;
      els.forEach(el => { el.__animeReady = true; });
      // Solo actuar cuando el observer ya las marco; reforzamos con anime en entrada
      if (!('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const items = els.filter(el => el.closest('section') === entry.target.closest('section'));
          anime({
            targets: items,
            opacity: [0, 1],
            translateY: [g.y, 0],
            delay: anime.stagger(g.delay, { start: 60 }),
            duration: 900,
            easing: 'cubicBezier(.22,1,.36,1)'
          });
          io.disconnect();
        });
      }, { threshold: 0.08 });
      // observar la seccion contenedora
      const sec = els[0].closest('section') || els[0].parentElement;
      if (sec) io.observe(sec);
    });
  };

  /* ── 3 · contadores animados ─────────────────────────────────── */
  const montarContadores = () => {
    const objetivos = $$('.plan__precio');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.__contado) return;
          el.__contado = true;
          const m = el.textContent.match(/(\d[\d\.]*)/);
          if (!m) return;
          const num = parseInt(m[1].replace(/\./g, ''), 10);
          if (!num) return;
          const sufijo = el.innerHTML.replace(m[1], '%%N%%');
          const obj = { v: 0 };
          anime({
            targets: obj, v: num, round: 1, duration: 1400, easing: 'easeOutExpo',
            update: () => {
              const form = String(obj.v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
              el.innerHTML = sufijo.replace('%%N%%', form);
            }
          });
          io.unobserve(el);
        });
      }, { threshold: 0.4 });
      objetivos.forEach(el => io.observe(el));
    }

    const nums = $$('.contador[data-contar]');
    if (nums.length && 'IntersectionObserver' in window) {
      const io2 = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.__contado) return;
          el.__contado = true;
          const target = parseFloat(el.dataset.contar || '0');
          const suf = el.dataset.sufijo || '';
          const pref = el.dataset.prefijo || '';
          const dec = String(el.dataset.contar).includes('.') ? 1 : 0;
          const obj = { v: 0 };
          anime({
            targets: obj, v: target, duration: 1600, easing: 'easeOutExpo',
            update: () => {
              const val = dec ? obj.v.toFixed(dec) : Math.round(obj.v);
              el.textContent = pref + val + suf;
            },
            complete: () => { el.textContent = pref + (dec ? target.toFixed(dec) : Math.round(target)) + suf; }
          });
          io2.unobserve(el);
        });
      }, { threshold: 0.35 });
      nums.forEach(el => io2.observe(el));
    }
  };

  /* ── 4 · botones magneticos sutiles ──────────────────────────── */
  const montarMagneticos = () => {
    if (!fino) return;
    $$('.btn--primario, .nav__cta').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.18;
        anime({ targets: btn, translateX: x, translateY: y, duration: 300, easing: 'easeOutQuad' });
      });
      btn.addEventListener('pointerleave', () => {
        anime({ targets: btn, translateX: 0, translateY: 0, duration: 500, easing: 'easeOutElastic(1, .5)' });
      });
    });
  };

  /* ── 5 · brillo de cursor sobre fichas ───────────────────────── */
  const montarBrillo = () => {
    if (!fino) return;
    $$('.ficha, .plan, .colaborador, .pase-caso, .proyecto, .resena').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(2) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(2) + '%');
      });
    });
  };

  const montarTilt = () => {
    if (!fino) return;
    $$('.proyecto:not(.proyecto--grande), .hero__panel').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -5;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 5;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        anime({ targets: card, rotateX: 0, rotateY: 0, translateY: 0, duration: 450, easing: 'easeOutExpo' });
        card.style.transform = '';
      });
    });
  };

  const montarParallax = () => {
    const blobs = $$('.fondo-ambiente [data-parallax]');
    const bandas = $$('.banda__media img');
    if (!blobs.length && !bandas.length) return;
    let ticking = false;
    const run = () => {
      const y = window.scrollY || 0;
      blobs.forEach(b => {
        const s = parseFloat(b.dataset.parallax || '0.06');
        b.style.transform = `translate3d(0, ${y * s}px, 0)`;
      });
      ticking = false;
    };
    run();
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(run);
    }, { passive: true });

    // floating ambient motion
    if (blobs.length && typeof anime !== 'undefined') {
      anime({
        targets: '.fondo-ambiente .fa1',
        translateX: [0, 40, -20, 0],
        translateY: [0, -30, 20, 0],
        scale: [1, 1.06, 0.98, 1],
        duration: 18000,
        easing: 'easeInOutSine',
        loop: true
      });
      anime({
        targets: '.fondo-ambiente .fa2',
        translateX: [0, -35, 15, 0],
        translateY: [0, 25, -25, 0],
        scale: [1, 0.96, 1.05, 1],
        duration: 22000,
        easing: 'easeInOutSine',
        loop: true
      });
      anime({
        targets: '.fondo-ambiente .fa3',
        translateX: [0, 25, -15, 0],
        translateY: [0, -20, 15, 0],
        duration: 20000,
        easing: 'easeInOutSine',
        loop: true
      });
    }
  };

  const montarReveladoExtra = () => {
    if (!('IntersectionObserver' in window)) return;
    const items = $$('.faq__item, .metrica').filter(el => !el.__fx && !el.hasAttribute('data-reveal'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.__fx) return;
        el.__fx = true;
        anime({
          targets: el,
          opacity: [0, 1],
          translateY: [24, 0],
          duration: 800,
          easing: 'cubicBezier(.22,1,.36,1)'
        });
        io.unobserve(el);
      });
    }, { threshold: 0.12 });
    items.forEach(el => { el.style.opacity = '0'; io.observe(el); });
  };

  const init = () => {
    montarCampo();
    montarRevelados();
    montarReveladoExtra();
    montarContadores();
    montarMagneticos();
    montarBrillo();
    montarTilt();
    montarParallax();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
