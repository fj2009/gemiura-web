/* Gemiura · rediseño web
   Interacciones sin dependencias. Respeta prefers-reduced-motion y admite
   el modo "?estatico" (sin animaciones) para capturas y revisión. */
(() => {
  'use strict';

  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estatico = reducido || new URLSearchParams(location.search).has('estatico');
  if (estatico) document.body.classList.add('estatico');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ── tema claro / oscuro (clave gemiura-tema) ─────────────────── */
  const raiz = document.documentElement;
  const botonTema = $('#tema-btn');
  const metaTema = $('meta[name="theme-color"]');
  const CLAVE_TEMA = 'gemiura-tema';

  function aplicarTema(oscuro, guardar = true) {
    raiz.dataset.tema = oscuro ? 'oscuro' : 'claro';
    if (botonTema) {
      botonTema.hidden = false;
      botonTema.setAttribute('aria-pressed', String(oscuro));
      botonTema.title = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    }
    if (metaTema) metaTema.setAttribute('content', oscuro ? '#171415' : '#f6efe6');
    if (guardar) {
      try { localStorage.setItem(CLAVE_TEMA, oscuro ? 'oscuro' : 'claro'); } catch (e) {}
    }
  }

  aplicarTema(raiz.dataset.tema === 'oscuro', false);
  if (botonTema) {
    botonTema.addEventListener('click', () => aplicarTema(raiz.dataset.tema !== 'oscuro'));
  }
  addEventListener('storage', e => {
    if (e.key === CLAVE_TEMA) aplicarTema(e.newValue === 'oscuro', false);
  });

  /* ── animaciones de entrada (anime.js) ────────────────────────── */
  const ok = !!window.anime && !reducido;
  if (ok) {
    document.documentElement.classList.add('anim');
    anime({
      targets: '.hl span', translateY: ['110%', 0],
      duration: 1100, delay: anime.stagger(110), easing: 'easeOutExpo'
    });
    anime({
      targets: '.panel .tr', opacity: [0, 1], translateX: [-18, 0],
      delay: anime.stagger(140, { start: 700 }), duration: 700, easing: 'easeOutQuad'
    });
  }

  /* ── contadores animados ──────────────────────────────────────── */
  function contar(el) {
    const fin = +el.dataset.n, suf = el.dataset.s || '';
    if (!ok) { el.textContent = fin + suf; return; }
    const o = { v: 0 };
    anime({
      targets: o, v: fin, round: 1, duration: 1600, easing: 'easeOutExpo',
      update: () => { el.textContent = o.v + suf; }
    });
  }
  $$('[data-n]').forEach(contar);

  /* ── revelados al scroll ──────────────────────────────────────── */
  const aRevelar = $$('.rv');
  if (estatico || !('IntersectionObserver' in window)) {
    aRevelar.forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  } else {
    const io = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        anime({
          targets: e.target, opacity: [0, 1], translateY: [34, 0],
          duration: 900, easing: 'easeOutExpo'
        });
      });
    }, { threshold: 0.12 });
    aRevelar.forEach(el => io.observe(el));
  }

  /* ── método: línea de progreso al entrar ──────────────────────── */
  const pasosBox = $('#pasos');
  if (ok && pasosBox) {
    const ioL = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (e.isIntersecting) {
          pasosBox.querySelector('.linea').classList.add('on');
          ioL.disconnect();
        }
      });
    }, { threshold: 0.3 });
    ioL.observe(pasosBox);
  } else if (pasosBox) {
    pasosBox.querySelector('.linea').classList.add('on');
  }

  /* ── nav: barra de progreso, fondo fijo y sección activa ─────── */
  const nav = $('#nav');
  const barra = $('#barra-progreso');
  let ticking = false;

  function alScroll() {
    const y = scrollY;
    const alto = document.documentElement.scrollHeight - innerHeight;
    if (barra) barra.style.width = (alto > 0 ? (y / alto) * 100 : 0) + '%';
    if (nav) nav.classList.toggle('fijo', y > 40);
    ticking = false;
  }
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(alScroll); ticking = true; }
  }, { passive: true });

  const enlacesNav = $$('.nav__enlaces a');
  const secciones = ['servicios', 'plataforma', 'resenas', 'planes', 'metodo', 'contacto']
    .map(id => document.getElementById(id)).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const vigia = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        enlacesNav.forEach(a => a.classList.toggle(
          'activa', a.dataset.seccion === e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach(s => vigia.observe(s));
  }

  /* ── volver arriba ────────────────────────────────────────────── */
  const subirBtn = $('#volver-arriba');
  if (subirBtn) {
    const mostrar = () => {
      const visible = scrollY > 400;
      subirBtn.hidden = !visible;
      subirBtn.classList.toggle('visible', visible);
    };
    subirBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: estatico ? 'auto' : 'smooth' });
    });
    addEventListener('scroll', mostrar, { passive: true });
    mostrar();
  }

  /* ── menú móvil ───────────────────────────────────────────────── */
  const menuBtn = $('#menu-btn');
  const menuMovil = $('#menu-movil');
  if (menuBtn && menuMovil) {
    const abrirMenu = () => {
      menuMovil.hidden = false;
      void menuMovil.offsetWidth;
      menuMovil.classList.add('abierto');
      menuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    };
    const cerrarMenu = () => {
      menuMovil.classList.remove('abierto');
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!menuMovil.classList.contains('abierto')) menuMovil.hidden = true;
      }, 350);
    };
    menuBtn.addEventListener('click', () => {
      menuMovil.classList.contains('abierto') ? cerrarMenu() : abrirMenu();
    });
    $$('a', menuMovil).forEach(a => a.addEventListener('click', cerrarMenu));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && menuMovil.classList.contains('abierto')) cerrarMenu();
    });
    matchMedia('(min-width: 861px)').addEventListener('change', e => {
      if (e.matches && menuMovil.classList.contains('abierto')) cerrarMenu();
    });
  }

  /* ── configurador de planes ───────────────────────────────────── */
  const form = $('#config-form');
  if (form) {
    const shown = { m: 0, a: 0 };
    const fmt = n => n.toLocaleString('es-ES') + ' €';
    const $el = id => document.getElementById(id);
    const base = $el('base');
    const sedes = $el('sedes');
    const cams = $el('cams');
    const bk = $el('bk');
    const au = $el('au');
    const elMes = $el('m');
    const elAnual = $el('a');
    const btnSend = $el('send');

    function mover(el, k, to) {
      if (!ok) { el.textContent = fmt(to); shown[k] = to; return; }
      const o = { v: shown[k] };
      anime({
        targets: o, v: to, round: 1, duration: 450, easing: 'easeOutQuad',
        update: () => { el.textContent = fmt(o.v); },
        complete: () => { shown[k] = to; }
      });
    }

    function calc() {
      const m = +base.value
        + 25 * (+sedes.value || 0)
        + 6 * (+cams.value || 0)
        + (bk.checked ? 25 : 0)
        + (au.checked ? 90 : 0);
      mover(elMes, 'm', m);
      mover(elAnual, 'a', m * 12);
      btnSend.href = 'mailto:gemiurasolution@gmail.com?subject=' +
        encodeURIComponent('Propuesta orientativa Gemiura') +
        '&body=' + encodeURIComponent(
          'Cuota mensual estimada: ' + m + ' € sin IVA (' + (m * 12) + ' € al año).\n' +
          'Sedes: ' + sedes.value + '\n' +
          'Cámaras IP: ' + cams.value + '\n' +
          'Copias gestionadas: ' + (bk.checked ? 'sí' : 'no') + '\n' +
          'Auditoría inicial: ' + (au.checked ? 'sí' : 'no')
        );
    }

    ['base', 'sedes', 'cams', 'bk', 'au'].forEach(i => {
      $el(i).addEventListener('input', calc);
    });
    calc();
  }

  /* ── arranque ─────────────────────────────────────────────────── */
  alScroll();

  if (new URLSearchParams(location.search).has('debug')) {
    window.__gemiura = { actualizar: alScroll };
  }
})();
