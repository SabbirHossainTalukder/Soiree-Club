(() => {
  'use strict';
  const one = (selector, scope = document) => scope.querySelector(selector);
  const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const header = one('#masthead');
  const menu = one('.menu-toggle');
  const nav = all('.nav-links a');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let open = false;
  function setMenu(state) {
    open = state;
    header.classList.toggle('open', state);
    menu.setAttribute('aria-expanded', String(state));
    menu.setAttribute('aria-label', state ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => setMenu(!open));
  document.addEventListener('click', e => {
    if (open && (!header.contains(e.target) || e.target.closest('a'))) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (open && e.key === 'Escape') { setMenu(false); menu.focus(); }
  });
  header.addEventListener('focusout', e => {
    if (open && e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => setMenu(false));
  const portable = document.body.hasAttribute('data-portable');
  const pages = all('main > section[data-page]');
  const titles = {home:'The Soirée Club · A women-only social club in Dhaka',about:'About',membership:'Membership',events:'Events',founder:'Saara Tasnim',contact:'Contact and registration'};
  const homeSections = ['home','about','events','contact'];
  const slug = () => location.hash.slice(1).split('?')[0];
  const currentPage = () => {
    if(!portable) return document.body.dataset.view;
    const key = slug().replace(/^page-/,'');
    if (slug().startsWith('page-') && Object.hasOwn(titles,key)) return key;
    if(key==='membership'||key==='founder'||key==='join')return key==='join'?'contact':key;
    return 'home';
  };
  const parameters = () => new URLSearchParams(portable ? location.hash.split('?')[1] || '' : location.search);
  const homeAnchor = () => homeSections.includes(slug()) ? slug() : 'home';
  function legacy() {
    if (portable || currentPage() !== 'home') return;
    if(['membership','founder'].includes(slug())) location.replace(slug()+'.html');
    else if (slug()==='join') location.replace('#contact');
  }
  legacy();
  const section = key => pages.find(p=>p.dataset.page===key);
  function updateNav() {
    header.classList.toggle('scrolled', scrollY > 24);
    if (currentPage()!=='home')return;
    let active='home';
    for(const name of homeSections.slice(1)) {
      const element=section(name);
      if(element && element.getBoundingClientRect().top <= Math.min(190,innerHeight*.32)) active=name;
    }
    if (scrollY>0 && window.innerHeight+scrollY>=document.documentElement.scrollHeight-2) active='contact';
    for(const link of nav) {
      if(link.dataset.dest===active) {
        const kind = active==='home'?'page':'location';
        if (link.getAttribute('aria-current')!==kind) link.setAttribute('aria-current',kind);
      } else if(link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll',updateNav,{passive:true});
  window.addEventListener('resize',updateNav);

  const invite = one('.invitation');
  const envelope = one('.envelope');
  if (invite) {
  const unfold = () => invite.classList.add('unfolded');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { unfold(); observer.disconnect(); }
    }, {threshold:.26});
    observer.observe(invite);
  } else unfold();
  invite.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduce.matches || document.body.classList.contains('paused')) return;
    const r = invite.getBoundingClientRect();
    envelope.style.setProperty('--ry', ((e.clientX - r.left)/r.width - .5)*23 + 'deg');
    envelope.style.setProperty('--rx', (.5 - (e.clientY - r.top)/r.height)*19 + 'deg');
  });
  invite.addEventListener('pointerleave', () => {
    envelope.style.removeProperty('--ry'); envelope.style.removeProperty('--rx');
  });

  }
  const plan = one('#plan');
  const membership = one('#membership-form');
  const reservation = one('#reservation-form');
  const dialog = one('#reserve-dialog');
  const events = all('.event');
  const eventList = one('.event-list');
  const filters = all('[data-filter]');
  const forms = [membership, reservation].filter(Boolean);
  let activeFilter = 'upcoming';
  const past = item => item.classList.contains('archive') || Date.parse(item.dataset.start) <= Date.now();
  function showEvents(filter) {
    activeFilter = filter;
    const showPast = filter === 'past';
    const now = Date.now();
    const order = events.slice().sort((a,b) => (Date.parse(a.dataset.start) - Date.parse(b.dataset.start)) * (showPast ? -1 : 1));
    let count = 0;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    one('#events-title span').textContent = showPast ? 'Past' : 'Upcoming';
    for (const item of order) {
      const ended = item.classList.contains('archive') || Date.parse(item.dataset.start) <= now;
      const button = one('.reserve',item);
      if (button) button.hidden = ended;
      item.hidden = ended !== showPast;
      eventList.append(item);
      if (!item.hidden) count++;
    }
    one('.no-events').hidden = count > 0;
    one('.past-help').hidden = !showPast;
  }
  filters.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    const suffix = filter==='past' ? '?view=past' : '';
    if (currentPage()==='home') {
      showEvents(filter);
    } else if(portable) {
      location.hash = 'page-events' + suffix;
    } else {
      const url = new URL(location.href);
      url.search = suffix;
      history.pushState({},'',url);
      showEvents(filter);
    }
  }));
  if(!portable && eventList && currentPage()==='events') addEventListener('popstate',()=>activate(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !dialog?.open && eventList && !section('events').hidden) showEvents(activeFilter);
  });
  function setStatus(form, text, kind='') {
    const output = one('.status', form);
    output.className = 'status ' + kind;
    output.textContent = text;
    if (kind === 'failure') {
      const alt = document.createElement('a');
      alt.href = 'mailto:tasnim.saara@northsouth.edu';
      alt.textContent = 'Email the club';
      output.append(' ',alt,'.');
    }
  }
  let selected = null;
  function openReservation(item) {
    if (past(item)) { showEvents(activeFilter); return; }
    if (reservation.hasAttribute('aria-busy')) { dialog.showModal(); return; }
    if (selected !== item) {
      reservation.elements.message.value = '';
      setStatus(reservation, '');
    }
    selected = item;
    one('#reservation-title').textContent = one('.item-heading',item).textContent;
    one('#reservation-date').textContent = one('time',item).textContent + ' · ' + one('.time-place',item).textContent;
    dialog.showModal();
    dialog.scrollTop = 0;
    one('.dismiss').focus({preventScroll:true});
  }
  all('.reserve').forEach(btn => btn.addEventListener('click', () => openReservation(btn.closest('.event'))));
  one('.dismiss')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  function activate(changed) {
    const current = currentPage();
    const params = parameters();
    const selectedPage = section(current);
    const landing = current==='home';
    const switched=document.body.dataset.view!==current;
    if(dialog?.open)dialog.close();
    if(portable) {
      pages.forEach(p=>{p.hidden=landing?!homeSections.includes(p.dataset.page):p!==selectedPage;});
      document.body.dataset.view = current;
      document.title = titles[current] + (landing ? '' : ' · The Soirée Club');
      for (const a of all('header [data-dest]')) {
        const dest=a.dataset.dest;
        a.href = '#' + (dest==='home' ? 'hero' : landing && homeSections.includes(dest) ? dest : 'page-'+dest);
      }
      for(const p of pages){
        if(!homeSections.includes(p.dataset.page)||p.dataset.page==='home') continue;
        const h=p.querySelector('.section-heading');
        if(h)h.setAttribute('aria-level',landing?'2':'1');
      }
    }
    for (const a of nav) {
      if (a.dataset.dest===current) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    if (current==='contact') {
      const choice=params.get('plan');
      if ([...plan.options].some(o=>o.value===choice)) plan.value = choice;
      if (changed && !membership.hasAttribute('aria-busy')) setStatus(membership,'');
    }
    if (current==='events') showEvents(params.get('view') === 'past' ? 'past' : 'upcoming');
    else if(landing && eventList && (!changed || switched)) showEvents('upcoming');
    if (changed && selectedPage) {
      setMenu(false);
      const target = landing ? section(homeAnchor()) : selectedPage;
      if(target) {
        const hold = target.querySelector('h1,.section-heading');
        hold?.focus({preventScroll:true});
        if(!landing || target===selectedPage) window.scrollTo({top:0,behavior:'instant'});
        else if(switched) target.scrollIntoView({behavior:'instant',block:'start'});
      }
    }
    updateNav();
  }
  activate(false);
  if(portable){
    addEventListener('hashchange',()=>activate(true));
    all('a[data-dest]').forEach(a=>a.addEventListener('click',()=>{
      if(a.hash===location.hash) activate(true);
    }));
  } else {
    addEventListener('hashchange',legacy);
  }
  addEventListener('pageshow',e=>{if(e.persisted)activate(false);});
  one('.skip').addEventListener('click', e => {
    e.preventDefault();
    one('main').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  });

  function validate(field) {
    const value = field.value.trim();
    let issue = '';
    if (!value) issue = field.name === 'name' ? 'Please enter your full name.' : 'Please enter your email or phone number.';
    else if (field.name === 'contact') {
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      const phone = /^\+?[\d০-৯ ()\-.]+$/.test(value) && /^[\d০-৯]{7,15}$/.test(value.replace(/[^\d০-৯]/g,''));
      if (!email && !phone) issue = 'Enter a valid email address or phone number.';
    }
    field.setCustomValidity(issue);
    return !issue;
  }
  // The club's existing, browser-facing Web3Forms form identifier.
  const formKey = 'f323650f-0344-40d1-a789-5ce0d261ff93';
  async function sendRequest(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const seat = form === reservation;
    if (form.hasAttribute('aria-busy')) return;
    const fields = form.elements;
    if (!validate(fields.namedItem('name')) || !validate(fields.contact)) {form.reportValidity(); return;}
    if (seat && (!selected || past(selected))) {
      setStatus(form,'This event has started. Please choose a different date.');
      showEvents(activeFilter);
      return;
    }
    const data = new FormData(form);
    const name = data.get('name').trim();
    const contact = data.get('contact').trim();
    const event = seat ? one('#reservation-title').textContent + ' · ' + one('#reservation-date').textContent : '';
    const payload = {
      access_key: formKey, from_name: 'Soirée Club website',
      subject: seat ? 'Seat request for ' + one('#reservation-title').textContent : 'Membership request from ' + name.replace(/[\r\n]/g,' '),
      name, contact, ...(seat ? {event} : {plan:data.get('plan')}), message:data.get('message').trim(), botcheck:''
    };
    const submit = one('[type=submit]',form);
    const label = submit.textContent;
    form.setAttribute('aria-busy','true');
    [...fields].forEach(f => f.disabled = true);
    submit.textContent = 'Sending…';
    setStatus(form,'');
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(),20000);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'},
        body: JSON.stringify(payload), signal:abort.signal
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error('No confirmation');
      form.reset();
      setStatus(form,seat ? 'Request sent. The club will contact you to confirm your seat.' : 'Thank you for getting in touch. We’ll reply within two working days.', 'success');
    } catch {
      setStatus(form,'We couldn’t confirm delivery. Please check your connection or contact us directly.', 'failure');
    } finally {
      clearTimeout(timeout);
      form.removeAttribute('aria-busy');
      [...fields].forEach(f => f.disabled = false);
      submit.textContent = label;
    }
  }
  forms.forEach(form => {
    form.addEventListener('submit', sendRequest);
    form.addEventListener('input', e => {
      e.target.setCustomValidity('');
      setStatus(form,'');
    });
  });
})();
