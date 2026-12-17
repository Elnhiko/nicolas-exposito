(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* -------------------------------------------------------
     Pixel grid (hero) — flickering teal cells, mouse glow
     ------------------------------------------------------- */
  const PALETTE = ['#0B191B', '#0E1F22', '#112529', '#16302F', '#1C3B37', '#24493F', '#2A5A45', '#2A9B5C'];

  function pixelField(canvas, { cell = 18, density = .55, seed = 1, interactive = false, bright = .02 } = {}) {
    const ctx = canvas.getContext('2d');
    let w, h, cols, rows, cells, dpr;
    let rnd = seed * 9301 + 49297;
    const rand = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
    const mouse = { x: -1e4, y: -1e4 };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cell); rows = Math.ceil(h / cell);
      cells = new Array(cols * rows).fill(0).map((_, i) => {
        const x = i % cols, y = (i / cols) | 0;
        // vertical "building" bands like a city skyline / rack view
        const band = Math.sin(x * .45 + seed) * .5 + .5;
        const on = rand() < density * (.4 + band * .8) * (y / rows + .25);
        return on ? 1 + Math.floor(rand() * (PALETTE.length - 2)) : 0;
      });
      draw();
    }

    function draw() {
      ctx.fillStyle = PALETTE[0];
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < cells.length; i++) {
        let v = cells[i];
        const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
        if (interactive) {
          const dx = x - mouse.x, dy = y - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 140) v = Math.min(PALETTE.length - 1, v + Math.round((1 - d / 140) * 4));
        }
        if (!v) continue;
        ctx.fillStyle = PALETTE[v];
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }

    function tick() {
      const n = Math.max(4, (cells.length * bright) | 0);
      for (let k = 0; k < n; k++) {
        const i = (Math.random() * cells.length) | 0;
        const r = Math.random();
        cells[i] = r < .45 ? 0 : 1 + Math.floor(Math.random() * (PALETTE.length - 2));
        if (r > .995) cells[i] = PALETTE.length - 1;
      }
      draw();
    }

    resize();
    let ro;
    if ('ResizeObserver' in window) { ro = new ResizeObserver(resize); ro.observe(canvas); }

    if (interactive && !reduceMotion) {
      const host = canvas.parentElement;
      host.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      }, { passive: true });
      host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
    }

    if (reduceMotion) return;
    let visible = false, last = 0, raf;
    const loop = (t) => {
      if (!visible) return;
      if (t - last > 110) { tick(); last = t; } else if (interactive) draw();
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    }).observe(canvas);
  }

  const hero = $('#pixelGrid');
  if (hero) pixelField(hero, { cell: 20, density: .5, seed: 2, interactive: true, bright: .015 });
  $$('.project__pixels').forEach((c) => pixelField(c, { cell: 14, density: .7, seed: +c.dataset.seed, bright: .03 }));

  /* -------------------------------------------------------
     Typing line
     ------------------------------------------------------- */
  const phrases = [
    'sudo apt upgrade skills',
    'ansible-playbook deploy-honeypot.yml',
    'pvesh get /nodes --output-format json',
    'nmap -sV homelab.lan  # CTF mode: ON',
    'echo "600+ postes gérés chez ManoMano"',
  ];
  const typing = $('#typing');
  if (typing) {
    if (reduceMotion) typing.textContent = phrases[0];
    else {
      let pi = 0, ci = 0, del = false;
      const step = () => {
        const p = phrases[pi];
        typing.textContent = p.slice(0, del ? --ci : ++ci);
        if (!del && ci === p.length) { del = true; return setTimeout(step, 2200); }
        if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; }
        setTimeout(step, del ? 28 : 55 + Math.random() * 40);
      };
      setTimeout(step, 900);
    }
  }

  /* -------------------------------------------------------
     Scramble / decrypt text (pixel titles)
     ------------------------------------------------------- */
  const GLYPHS = '!<>-_\\/[]{}=+*^?#@$%&01ABCDEFXZ';
  function scramble(el) {
    const final = el.dataset.scramble;
    if (reduceMotion) { el.textContent = final; return; }
    el.setAttribute('aria-label', final);
    const queue = [...final].map((ch, i) => ({ ch, start: (i * 1.2 + Math.random() * 10) | 0, end: (i * 1.2 + 14 + Math.random() * 16) | 0 }));
    let frame = 0;
    const run = () => {
      let out = '', done = 0;
      for (const q of queue) {
        if (q.ch === ' ') { out += ' '; done++; continue; }
        if (frame >= q.end) { out += q.ch; done++; }
        else if (frame >= q.start) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += ' ';
      }
      el.textContent = out;
      if (done < queue.length) { frame++; requestAnimationFrame(run); }
    };
    run();
  }
  const scrambleIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { scramble(e.target); scrambleIO.unobserve(e.target); } });
  }, { threshold: .4 });
  $$('[data-scramble]').forEach((el) => scrambleIO.observe(el));

  /* -------------------------------------------------------
     Reveal + counters
     ------------------------------------------------------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      revealIO.unobserve(e.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.setProperty('--delay', `${sibs.indexOf(el) * 50}ms`);
    revealIO.observe(el);
  });

  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, to = +el.dataset.count;
      countIO.unobserve(el);
      if (reduceMotion) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1200;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* -------------------------------------------------------
     Active section → tab bar + dock + progress
     ------------------------------------------------------- */
  const sections = $$('[data-section]');
  const tabs = $$('.tab');
  const navLinks = $$('[data-nav]');
  const progress = $('#progress');

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY + window.innerHeight * .35;
      let idx = 0;
      sections.forEach((s, i) => { if (s.offsetTop <= y) idx = i; });
      const id = sections[idx].id;
      tabs.forEach((t, i) => {
        t.classList.toggle('is-active', i === idx);
        t.classList.toggle('is-seen', i < idx);
        if (i === idx) t.setAttribute('aria-current', 'location'); else t.removeAttribute('aria-current');
      });
      navLinks.forEach((a) => {
        const on = a.dataset.nav === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* -------------------------------------------------------
     Clock (Europe/Paris)
     ------------------------------------------------------- */
  const clock = $('#clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const upd = () => { clock.textContent = fmt.format(new Date()); };
    upd(); setInterval(upd, 1000);
  }

  /* -------------------------------------------------------
     Mobile dock menu
     ------------------------------------------------------- */
  const dock = $('.dock'), menuBtn = $('#dockMenu');
  const setMenu = (open) => {
    dock.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!dock.classList.contains('is-open')));
  $$('#dockLinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dock.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!dock.contains(e.target)) setMenu(false); });

  /* -------------------------------------------------------
     Contact form → mailto, with inline validation
     ------------------------------------------------------- */
  const form = $('#contactForm');
  if (form) {
    const rules = {
      'cf-name': (v) => (v.trim() ? '' : 'Indiquez votre nom pour que je sache qui m\'écrit.'),
      'cf-email': (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Adresse invalide — vérifiez le format nom@domaine.fr.'),
      'cf-msg': (v) => (v.trim().length >= 10 ? '' : 'Votre message doit contenir au moins 10 caractères.'),
    };
    const check = (id) => {
      const input = $('#' + id), msg = rules[id](input.value);
      input.closest('.field').classList.toggle('has-error', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      $('#' + id + '-err').textContent = msg;
      return !msg;
    };
    Object.keys(rules).forEach((id) => $('#' + id).addEventListener('blur', () => { if ($('#' + id).value) check(id); }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = Object.keys(rules).map((id) => [id, check(id)]);
      const firstBad = results.find(([, ok]) => !ok);
      if (firstBad) { $('#' + firstBad[0]).focus(); return; }
      const name = $('#cf-name').value.trim(), email = $('#cf-email').value.trim(), message = $('#cf-msg').value.trim();
      const subject = encodeURIComponent('Contact portfolio — ' + name);
      const body = encodeURIComponent(`De : ${name}\nEmail : ${email || 'non renseigné'}\n\n${message}`);
      window.location.href = `mailto:e.nicolas64122@outlook.fr?subject=${subject}&body=${body}`;
    });
  }
})();
