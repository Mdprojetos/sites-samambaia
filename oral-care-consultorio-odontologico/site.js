(() => {
  const S = window.SITE || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  // espaços de foto: ícone neutro até o negócio enviar as fotos (ver img/LEIA-ME.txt)
  document.querySelectorAll('.ph:empty').forEach(el => { el.innerHTML = '<svg class="big" aria-hidden="true"><use href="icons.svg#i-image"/></svg>'; });
  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  // aberto agora? (horário de Brasília) — HOURS vem do index.html
  const HOURS = S.HOURS || {};
  const NAMES = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const fmt = m => Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  const segs = d => HOURS[d] ? (Array.isArray(HOURS[d][0]) ? HOURS[d] : [HOURS[d]]) : null;
  function status(){
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:'America/Sao_Paulo', weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(new Date()).map(x => [x.type, x.value]));
    const day = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday), m = +p.hour * 60 + +p.minute, t = segs(day);
    if (t) {
      for (const s of t) {
        if (m >= s[0] && m < s[1]) return {day, open:true, label:'Aberto agora', sub: s[0] === 0 && s[1] === 1440 ? 'atendimento 24 horas' : 'fecha às ' + fmt(s[1])};
        if (m < s[0]) return {day, open:false, label:'Fechado agora', sub:'abre hoje às ' + fmt(s[0])};
      }
    }
    for (let i = 1; i <= 7; i++) { const d = (day + i) % 7, n = segs(d); if (n) return {day, open:false, label:'Fechado agora', sub:'abre ' + (i === 1 ? 'amanhã' : NAMES[d]) + ' às ' + fmt(n[0][0])}; }
    return {day, open:false, label:'Horário', sub:'consulte pelo contato'};
  }
  function paint(){
    const s = status(), hero = document.getElementById('heroStatus'), card = document.getElementById('hoursCard');
    if (hero) { hero.classList.toggle('is-open', s.open); hero.querySelector('[data-status-label]').textContent = s.label; hero.querySelector('[data-status-sub]').textContent = s.sub; }
    if (card) { card.classList.toggle('is-open', s.open); card.querySelector('[data-status-full]').textContent = s.label + ' · ' + s.sub; card.querySelectorAll('[data-day]').forEach(li => li.classList.toggle('today', +li.dataset.day === s.day)); }
  }
  paint(); setInterval(paint, 60000);

  // nav
  const nav = document.getElementById('nav'), burger = document.getElementById('burger');
  addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 30), {passive:true});
  burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));

  // mapa: só carrega o Google Maps quando a visitante pede
  const mapBtn = document.getElementById('mapLoad');
  if (mapBtn && S.MAP_SRC) mapBtn.addEventListener('click', () => {
    const box = document.getElementById('map'), f = document.createElement('iframe');
    f.src = S.MAP_SRC; f.title = S.MAP_TITLE || 'Mapa';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    box.classList.add('loaded'); box.replaceChildren(f);
  });

  // spotlight nos cards
  if (fine) document.querySelectorAll('.svc-card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  // clube de aniversário (ver aniversarios/COMO-CONFIGURAR.md). BDAY_URL vazio = formulário desativado
  const form = document.getElementById('bdayForm');
  if (form) {
    const BDAY_URL = S.BDAY_URL || '';
    const fNome = document.getElementById('bNome'), fTel = document.getElementById('bTel'), fNasc = document.getElementById('bNasc');
    const fConsent = document.getElementById('bConsent'), fMsg = document.getElementById('bMsg'), fBtn = document.getElementById('bBtn');
    fTel.addEventListener('input', () => {
      const d = fTel.value.replace(/\D/g, '').slice(0, 11);
      fTel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    });
    fNasc.addEventListener('input', () => {
      const d = fNasc.value.replace(/\D/g, '').slice(0, 8);
      fNasc.value = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
    });
    const validDate = v => {
      const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return false;
      const dt = new Date(+m[3], m[2] - 1, +m[1]);
      return dt.getDate() === +m[1] && dt.getMonth() === m[2] - 1 && +m[3] >= 1900 && dt <= new Date();
    };
    const checks = [
      [fNome, () => fNome.value.trim().length >= 2],
      [fTel, () => /^\d{10,11}$/.test(fTel.value.replace(/\D/g, ''))],
      [fNasc, () => validDate(fNasc.value)]
    ];
    checks.forEach(([el, ok]) => el.addEventListener('blur', () => { if (el.value) el.setAttribute('aria-invalid', !ok()); }));
    checks.forEach(([el, ok]) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true' && ok()) el.setAttribute('aria-invalid', 'false'); }));
    const wrap = document.getElementById('bConsentWrap');
    fConsent.addEventListener('change', () => wrap.classList.toggle('invalid', !fConsent.checked));
    const say = (t, bad) => { fMsg.textContent = t; fMsg.classList.toggle('bad', !!bad); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      say('');
      const bad = checks.filter(([el, ok]) => { el.setAttribute('aria-invalid', !ok()); return !ok(); });
      wrap.classList.toggle('invalid', !fConsent.checked);
      if (bad.length) { bad[0][0].focus(); return; }
      if (!fConsent.checked) { say('Marque a autorização para concluir o cadastro.', true); fConsent.focus(); return; }
      if (!BDAY_URL) { say(S.BDAY_OFF_MSG || 'Nesta prévia o cadastro ainda não está ativo.'); return; }
      fBtn.disabled = true; fBtn.lastChild.textContent = 'Enviando…';
      try {
        const res = await fetch(BDAY_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({
          nome:fNome.value.trim(), telefone:fTel.value, nascimento:fNasc.value, consentimento:fConsent.checked, site:document.getElementById('bSite').value
        })});
        const out = await res.json();
        if (!out.ok) throw new Error(out.erro || 'falha');
        const first = fNome.value.trim().split(/\s+/)[0];
        form.innerHTML = '<div style="text-align:center;padding:24px 8px"><h3 style="font-size:2rem;margin-bottom:10px"></h3><p></p></div>';
        form.querySelector('h3').textContent = `Prontinho, ${first}!`;
        form.querySelector('p').textContent = S.BDAY_OK_MSG || 'Cadastro feito!';
      } catch (err) {
        say(S.BDAY_ERR_MSG || 'Não foi possível enviar agora. Tente de novo em instantes.', true);
        fBtn.disabled = false; fBtn.lastChild.textContent = S.BDAY_BTN || 'Quero participar';
      }
    });
  }

  if (reduce || !window.gsap) { document.documentElement.classList.add('no-gsap'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // entrada do hero palavra por palavra
  const title = document.getElementById('heroTitle');
  [...title.childNodes].forEach(n => {
    if (n.nodeType === 3 && n.textContent.trim()) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) frag.append(t);
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); }
      });
      n.replaceWith(frag);
    }
  });
  const mw = title.querySelector('.mark-word'); if (mw) mw.classList.add('w');
  gsap.timeline({defaults:{ease:'expo.out'}})
    .from('#heroTitle .w', {yPercent:110, opacity:0, rotate:3, filter:'blur(6px)', duration:1.1, stagger:.07})
    .from('[data-hero]', {y:30, opacity:0, duration:1, stagger:.12}, '-=.7')
    .from('.hero-frame', {clipPath:'inset(100% 0 0 0 round 999px 999px 24px 24px)', duration:1.4, ease:'power4.inOut'}, .2)
    .from('.float-card', {y:24, opacity:0, scale:.94, duration:.9, stagger:.15}, '-=.5');

  if (window.anime) {
    const mp = document.getElementById('markPath');
    if (mp) anime({targets:mp, strokeDashoffset:[anime.setDashoffset, 0], duration:1400, delay:900, easing:'easeInOutCubic'});
    const fmtNum = (v, dec) => v.toFixed(dec).replace('.', ',');
    document.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count, dec = +(el.dataset.dec || 0);
      const run = () => { const o = {v:0}; anime({targets:o, v:to, duration:1600, easing:'easeOutExpo', update:() => { el.textContent = fmtNum(o.v, dec); }, complete:() => { el.textContent = fmtNum(to, dec); }}); };
      if (el.closest('.hero')) setTimeout(run, 1200);
      else ScrollTrigger.create({trigger:el, start:'top 96%', once:true, onEnter:run});
    });
    document.querySelectorAll('.stars').forEach(s => ScrollTrigger.create({trigger:s, start:'top 90%', once:true, onEnter:() => anime({targets:s.querySelectorAll('svg'), scale:[0, 1], rotate:['-30deg', '0deg'], delay:anime.stagger(90), duration:900, easing:'easeOutBack'})}));
    const tr = document.getElementById('track');
    if (tr) ScrollTrigger.create({trigger:tr, start:'top 80%', once:true, onEnter:() => anime({targets:'.svc-card .ic-big', scale:[0, 1], rotate:['-25deg', '0deg'], delay:anime.stagger(100), duration:900, easing:'easeOutBack'})});
  }

  // galeria: fileiras infinitas em sentidos opostos, aceleram com a rolagem
  const rows = [document.getElementById('row1'), document.getElementById('row2')].filter(Boolean);
  rows.forEach(r => [...r.children].forEach(f => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); r.append(c); }));
  const tweens = rows.map((r, i) => {
    const half = () => r.scrollWidth / 2;
    return i === 0 ? gsap.fromTo(r, {x:0}, {x:() => -half(), duration:40, ease:'none', repeat:-1})
                   : gsap.fromTo(r, {x:() => -half()}, {x:0, duration:40, ease:'none', repeat:-1});
  });
  if (rows.length) ScrollTrigger.create({trigger:'#galeria', start:'top bottom', end:'bottom top', onUpdate:self => {
    const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 600, 4);
    tweens.forEach(t => gsap.to(t, {timeScale:boost, duration:.2, overwrite:true, onComplete:() => gsap.to(t, {timeScale:1, duration:1})}));
  }});

  gsap.utils.toArray('[data-up]').forEach(el => gsap.from(el, {y:40, opacity:0, duration:1, ease:'expo.out', scrollTrigger:{trigger:el, start:'top 88%', once:true}}));

  // plano B: se as animações não rodarem (aba pausada, leitor de tela), mostra tudo parado
  setTimeout(() => {
    if (gsap.ticker.frame > 10) return;
    gsap.globalTimeline.clear();
    ScrollTrigger.getAll().forEach(s => s.kill(true));
    document.querySelectorAll('[data-count]').forEach(el => { el.textContent = (+el.dataset.count).toFixed(+(el.dataset.dec || 0)).replace('.', ','); });
    gsap.set('[data-up],[data-hero],#heroTitle .w,.float-card,.hero-frame', {clearProps:'all'});
    document.documentElement.classList.add('no-gsap');
  }, 3500);

  if (fine) document.querySelectorAll('.magnetic').forEach(b => {
    const xTo = gsap.quickTo(b, 'x', {duration:.4, ease:'power3'}), yTo = gsap.quickTo(b, 'y', {duration:.4, ease:'power3'});
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .25); yTo((e.clientY - r.top - r.height / 2) * .35); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
})();
