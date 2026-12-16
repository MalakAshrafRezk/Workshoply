// Workshoply shared script: layout, theme, and page logic. All workshop data comes from the API (js/api.js).
const HOME = 'main.html';
const CATEGORIES = ['Technology', 'Design', 'Business', 'Creative'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All levels'];
const $ = (s, r = document) => r.querySelector(s);
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imgSrc = (u) => esc(u || 'assets/gallery/tech.png');
const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const page = document.body.dataset.page;
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const setMsg = (el, text, bad) => { el.className = 'msg' + (bad ? ' bad' : ''); el.textContent = text; };

// ---------- Theme + header + footer ----------
document.documentElement.dataset.theme = store.get('theme', 'light');
function buildLayout() {
  const user = store.get('user', null);
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `<div class="bar"><a class="logo" href="${HOME}">WORKSHOPLY</a><nav>
    <a href="${HOME}">Home</a>
    <a href="workshops.html" class="${page === 'list' || page === 'details' ? 'on' : ''}">Workshops</a>
    ${user && user.role === 'admin' ? '<a href="manage.html" class="' + (page === 'manage' ? 'on' : '') + '">Manage</a>' : ''}
    ${user ? '<a href="my-bookings.html" class="' + (page === 'bookings' ? 'on' : '') + '">My Bookings</a><span id="hi"></span><button class="icon-btn" id="logout" type="button">Logout</button>' : `<a href="login.html" class="${page === 'auth' ? 'on' : ''}">Login</a>`}
    <button class="icon-btn" id="theme" type="button" aria-label="Switch color theme"></button></nav></div>`;
  document.body.prepend(header);
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.textContent = '© 2026 Workshoply. All Rights Reserved.';
  document.body.append(footer);
  if (user) {
    $('#hi').textContent = 'Hi, ' + user.name.split(' ')[0];
    $('#logout').addEventListener('click', () => { clearSession(); location.href = HOME; });
  }
  const themeBtn = $('#theme');
  const paint = () => { themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark'; };
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; store.set('theme', next); paint();
  });
  paint();
}

// ---------- Workshops list ----------
const card = (w) => `<article class="card"><img src="${imgSrc(w.image)}" alt="${esc(w.title)}" loading="lazy">
  <div class="body"><span class="tag">${esc(w.category)}</span><h3>${esc(w.title)}</h3>
  <p class="meta">${esc(w.instructor)} · ${fmt(w.date)} · ${esc(w.time)}</p>
  <div class="row"><strong>${w.price} EGP</strong><span class="${w.seatsLeft ? '' : 'full'}">${w.seatsLeft ? w.seatsLeft + ' seats left' : 'Fully booked'}</span></div>
  <a class="btn" href="workshop-details.html?id=${w._id}">View details</a></div></article>`;

async function initList() {
  const grid = $('#grid'), q = $('#q'), sort = $('#sort'), chips = $('#chips'), count = $('#count');
  let cats = ['All'];
  try { cats = ['All', ...(await api('/workshops/categories'))]; } catch (e) { /* the list below shows the error */ }
  const wanted = new URLSearchParams(location.search).get('cat');
  let cat = cats.includes(wanted) ? wanted : 'All';
  let timer, ticket = 0;
  const drawChips = () => { chips.innerHTML = cats.map((c) => `<button type="button" class="chip${c === cat ? ' on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join(''); };
  const load = async () => {
    const mine = ++ticket;
    drawChips();
    count.textContent = 'Loading...';
    const params = new URLSearchParams({ category: cat, sort: sort.value });
    if (q.value.trim()) params.set('search', q.value.trim());
    try {
      const list = await api('/workshops?' + params);
      if (mine !== ticket) return; // a newer request is already running
      count.textContent = `${list.length} workshop${list.length === 1 ? '' : 's'} found`;
      grid.innerHTML = list.map(card).join('') || '<p class="empty">No workshops match your search.</p>';
    } catch (e) {
      if (mine !== ticket) return;
      count.textContent = '';
      grid.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
    }
  };
  chips.addEventListener('click', (e) => { if (e.target.dataset.c) { cat = e.target.dataset.c; load(); } });
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  sort.addEventListener('change', load);
  load();
}

// ---------- Workshop details + registration ----------
async function initDetails() {
  const box = $('#details');
  box.innerHTML = '<p class="empty">Loading workshop...</p>';
  const id = new URLSearchParams(location.search).get('id');
  let w;
  try {
    if (!id) throw new Error('Workshop not found');
    w = await api('/workshops/' + encodeURIComponent(id));
  } catch (e) {
    box.innerHTML = `<p class="empty">${esc(e.message)}. <a href="workshops.html" style="color:var(--accent)">Back to workshops</a></p>`;
    return;
  }
  document.title = w.title + ' | Workshoply';
  const user = store.get('user', null);
  const nextUrl = encodeURIComponent('workshop-details.html?id=' + w._id);
  const formHtml = user ? `<form id="reg" class="form" novalidate>
      <p class="meta">Booking as <b>${esc(user.email)}</b></p>
      <label>Name on the booking<input name="name" type="text" autocomplete="name"><span class="err"></span></label>
      <label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"><span class="err"></span></label>
      <div class="seats-field"><span>Seats</span><input type="hidden" name="seats" value="1"><div class="seat-btns" id="seatBtns"></div><span class="err"></span></div>
      <button class="btn" type="submit">Register now</button></form>`
    : `<div class="login-prompt"><p>Please login to reserve seats.</p><a class="btn" href="login.html?next=${nextUrl}">Login</a>
      <p class="alt">New here? <a href="register.html?next=${nextUrl}">Create an account</a></p></div>`;
  box.innerHTML = `<div class="d-grid"><div class="d-main">
    <img class="d-img" src="${imgSrc(w.image)}" alt="${esc(w.title)}">
    <span class="tag">${esc(w.category)}</span><h1>${esc(w.title)}</h1>
    <div class="facts"><div>Instructor<b>${esc(w.instructor)}</b></div><div>Level<b>${esc(w.level)}</b></div><div>Date<b>${fmt(w.date)}</b></div><div>Time<b>${esc(w.time)}</b></div></div>
    <h2>About this workshop</h2><p>${esc(w.description)}</p>
    <h2>What you will learn</h2><ul>${(w.learn || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
    <aside class="side"><div class="price">${w.price} EGP</div><p class="left" id="left"></p>${formHtml}<p id="msg" class="msg" aria-live="polite"></p></aside></div>`;
  let seatsLeft = w.seatsLeft;
  const showLeft = () => { $('#left').textContent = seatsLeft ? `${seatsLeft} seats left` : 'Fully booked'; };
  showLeft();
  const form = $('#reg');
  if (!form) return;
  form.elements.name.value = user.name;
  const refresh = () => {
    showLeft();
    const max = Math.min(seatsLeft, 5);
    form.elements.seats.value = max ? '1' : '';
    $('#seatBtns').innerHTML = Array.from({ length: max }, (_, i) => `<button type="button" class="seat-btn${i === 0 ? ' on' : ''}" data-n="${i + 1}" aria-pressed="${i === 0}">${i + 1}</button>`).join('');
    form.querySelector('button[type=submit]').disabled = !seatsLeft;
  };
  refresh();
  $('#seatBtns').addEventListener('click', (e) => {
    const b = e.target.closest('.seat-btn'); if (!b) return;
    form.elements.seats.value = b.dataset.n;
    $('#seatBtns').querySelectorAll('.seat-btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errs = form.querySelectorAll('.err'), msg = $('#msg');
    const name = form.elements.name.value.trim(), phone = form.elements.phone.value.trim(), seats = Number(form.elements.seats.value);
    errs[0].textContent = name.length < 3 ? 'Please enter your full name.' : '';
    errs[1].textContent = !phone || /^[0-9+\-\s]{7,15}$/.test(phone) ? '' : 'Please enter a valid phone number.';
    errs[2].textContent = seats >= 1 && seats <= seatsLeft ? '' : 'Choose a valid number of seats.';
    if ([...errs].some((x) => x.textContent)) return;
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Booking...';
    try {
      const reg = await api('/registrations', { method: 'POST', body: { workshop: w._id, name, phone, seats } });
      seatsLeft = reg.workshop.seatsLeft;
      setMsg(msg, `Thank you, ${name}! ${seats} seat${seats > 1 ? 's are' : ' is'} reserved for ${w.title}. You can see it in My Bookings.`);
    } catch (err) {
      setMsg(msg, err.message, true);
      if (!getToken()) { setTimeout(() => { location.href = 'login.html?next=' + nextUrl; }, 1500); }
      try { seatsLeft = (await api('/workshops/' + w._id)).seatsLeft; } catch (e2) { /* keep old value */ }
    }
    refresh(); btn.textContent = 'Register now';
  });
}

// ---------- Login / Register (real accounts, JWT token from the API) ----------
const safeNext = () => {
  const n = new URLSearchParams(location.search).get('next');
  return n && /^[\w\-.]+\.html(\?[\w\-.=&%]*)?$/.test(n) ? n : 'workshops.html';
};
function initAuth() {
  const msg = $('#msg'), login = $('#login'), register = $('#register');
  const link = $('.alt a'); if (link) link.href += location.search; // keep ?next= when switching between login and register
  const check = (f, rules) => {
    let ok = true;
    rules.forEach(([field, test, text], i) => {
      const bad = !test(f.elements[field].value.trim());
      f.querySelectorAll('.err')[i].textContent = bad ? text : ''; if (bad) ok = false;
    });
    return ok;
  };
  const submit = async (form, path, body) => {
    const btn = form.querySelector('button[type=submit]'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Please wait...'; msg.textContent = '';
    try {
      const data = await api(path, { method: 'POST', body });
      store.set('user', data.user);
      try { localStorage.setItem('token', data.token); } catch (e) { /* storage unavailable */ }
      setMsg(msg, 'Success! Redirecting...');
      setTimeout(() => { location.href = safeNext(); }, 700);
    } catch (e) { setMsg(msg, e.message, true); btn.disabled = false; btn.textContent = label; }
  };
  if (login) login.addEventListener('submit', (e) => {
    e.preventDefault();
    if (check(login, [['email', emailOk, 'Enter a valid email.'], ['password', (v) => v.length > 0, 'Enter your password.']]))
      submit(login, '/auth/login', { email: login.elements.email.value.trim(), password: login.elements.password.value });
  });
  if (register) register.addEventListener('submit', (e) => {
    e.preventDefault();
    if (check(register, [['name', (v) => v.length >= 3, 'Enter your full name.'], ['email', emailOk, 'Enter a valid email.'],
      ['password', (v) => v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v), 'At least 8 characters, with letters and numbers.'], ['confirm', (v) => v === register.elements.password.value, 'Passwords do not match.']]))
      submit(register, '/auth/register', { name: register.elements.name.value.trim(), email: register.elements.email.value.trim(), password: register.elements.password.value });
  });
}

// ---------- My bookings (only the logged-in user's own registrations) ----------
async function initBookings() {
  const box = $('#bookings'), user = store.get('user', null);
  if (!user || !getToken()) { box.innerHTML = '<p class="empty">Please <a href="login.html?next=my-bookings.html" style="color:var(--accent)">login</a> to see your bookings.</p>'; return; }
  box.innerHTML = '<p class="empty">Loading your bookings...</p>';
  const draw = async () => {
    try {
      const mine = (await api('/registrations')).filter((r) => r.workshop);
      $('#bcount').textContent = `${mine.length} booking${mine.length === 1 ? '' : 's'}`;
      box.innerHTML = mine.map((r) => `<article class="b-row"><img src="${imgSrc(r.workshop.image)}" alt="${esc(r.workshop.title)}"><div><span class="tag">${esc(r.workshop.category)}</span><h3>${esc(r.workshop.title)}</h3>
        <p class="meta">${fmt(r.workshop.date)} · ${esc(r.workshop.time)} · ${r.seats} seat${r.seats > 1 ? 's' : ''}</p><p><strong>${r.totalPrice} EGP</strong></p></div>
        <button class="icon-btn" type="button" data-cancel="${r._id}">Cancel booking</button></article>`).join('')
        || '<p class="empty">You have no bookings yet. <a href="workshops.html" style="color:var(--accent)">Browse workshops</a></p>';
    } catch (e) {
      $('#bcount').textContent = '';
      box.innerHTML = getToken() ? `<p class="empty">${esc(e.message)}</p>` : '<p class="empty">Your session expired. <a href="login.html?next=my-bookings.html" style="color:var(--accent)">Login again</a></p>';
    }
  };
  box.addEventListener('click', async (e) => {
    const id = e.target.dataset.cancel; if (!id) return;
    if (!confirm('Cancel this booking?')) return;
    e.target.disabled = true;
    try { await api('/registrations/' + id, { method: 'DELETE' }); } catch (err) { alert(err.message); }
    draw();
  });
  draw();
}

// ---------- Manage workshops (admin only: add / edit / delete) + all registrations ----------
async function initManage() {
  const root = $('#manage-root'), gate = $('#manage-gate'), user = store.get('user', null);
  if (!user || !getToken()) { gate.innerHTML = '<p class="empty">Please <a href="login.html?next=manage.html" style="color:var(--accent)">login</a> with an admin account.</p>'; return; }
  if (user.role !== 'admin') { gate.innerHTML = '<p class="empty">This page is for admins only.</p>'; return; }
  root.hidden = false; gate.hidden = true;
  const form = $('#wform'), body = $('#mbody'), rbody = $('#rbody'), msg = $('#mmsg'), submit = $('#msubmit'), cancel = $('#mcancel');
  form.elements.category.innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join('');
  form.elements.level.innerHTML = LEVELS.map((l) => `<option>${l}</option>`).join('');
  let editing = null, list = [];
  const reset = () => { editing = null; form.reset(); submit.textContent = 'Add workshop'; cancel.hidden = true; $('#mtitle').textContent = 'Add a workshop'; };
  const loadRegs = async () => {
    try {
      const regs = await api('/registrations');
      rbody.innerHTML = regs.map((r) => `<tr><td>${esc(r.workshop ? r.workshop.title : '(deleted)')}</td><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.phone || '-')}</td><td>${r.seats}</td><td>${r.totalPrice} EGP</td>
        <td class="acts"><button class="icon-btn danger" type="button" data-cancel="${r._id}">Cancel</button></td></tr>`).join('')
        || '<tr><td colspan="7" class="empty">No registrations yet.</td></tr>';
    } catch (e) { rbody.innerHTML = `<tr><td colspan="7" class="empty">${esc(e.message)}</td></tr>`; }
  };
  const load = async () => {
    try {
      list = await api('/workshops');
      body.innerHTML = list.map((w) => `<tr><td>${esc(w.title)}</td><td>${esc(w.category)}</td><td>${fmt(w.date)}</td><td>${w.price} EGP</td><td>${w.booked}/${w.seats}</td>
        <td class="acts"><button class="icon-btn" type="button" data-edit="${w._id}">Edit</button> <button class="icon-btn danger" type="button" data-del="${w._id}">Delete</button></td></tr>`).join('')
        || '<tr><td colspan="6" class="empty">No workshops yet. Add the first one above.</td></tr>';
    } catch (e) { body.innerHTML = `<tr><td colspan="6" class="empty">${esc(e.message)}</td></tr>`; }
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const data = {
      title: f.title.value.trim(), category: f.category.value, instructor: f.instructor.value.trim(), date: f.date.value, time: f.time.value.trim() || undefined,
      price: f.price.value === '' ? undefined : Number(f.price.value), seats: f.seats.value === '' ? undefined : Number(f.seats.value),
      level: f.level.value, image: f.image.value.trim() || undefined, description: f.description.value.trim(),
      learn: f.learn.value.split('\n').map((s) => s.trim()).filter(Boolean)
    };
    submit.disabled = true;
    try {
      await api(editing ? '/workshops/' + editing : '/workshops', { method: editing ? 'PUT' : 'POST', body: data });
      setMsg(msg, editing ? 'Workshop updated.' : 'Workshop added.');
      reset(); await load();
    } catch (err) { setMsg(msg, err.message, true); }
    submit.disabled = false;
  });
  cancel.addEventListener('click', () => { reset(); msg.textContent = ''; });
  body.addEventListener('click', async (e) => {
    const editId = e.target.dataset.edit, delId = e.target.dataset.del;
    if (editId) {
      const w = list.find((x) => x._id === editId); if (!w) return;
      editing = w._id;
      ['title', 'category', 'instructor', 'time', 'price', 'seats', 'level', 'image', 'description'].forEach((k) => { form.elements[k].value = w[k] ?? ''; });
      form.elements.date.value = String(w.date).slice(0, 10);
      form.elements.learn.value = (w.learn || []).join('\n');
      submit.textContent = 'Save changes'; cancel.hidden = false; $('#mtitle').textContent = 'Edit workshop';
      msg.textContent = ''; form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (delId) {
      const w = list.find((x) => x._id === delId);
      if (!w || !confirm(`Delete "${w.title}"? Its bookings will be removed too.`)) return;
      try { await api('/workshops/' + delId, { method: 'DELETE' }); setMsg(msg, 'Workshop deleted.'); if (editing === delId) reset(); await Promise.all([load(), loadRegs()]); }
      catch (err) { setMsg(msg, err.message, true); }
    }
  });
  rbody.addEventListener('click', async (e) => {
    const id = e.target.dataset.cancel; if (!id) return;
    if (!confirm('Cancel this registration?')) return;
    try { await api('/registrations/' + id, { method: 'DELETE' }); setMsg(msg, 'Registration cancelled.'); await Promise.all([load(), loadRegs()]); }
    catch (err) { setMsg(msg, err.message, true); }
  });
  reset(); load(); loadRegs();
}

buildLayout();
if (page === 'list') initList();
if (page === 'details') initDetails();
if (page === 'auth') initAuth();
if (page === 'bookings') initBookings();
if (page === 'manage') initManage();
