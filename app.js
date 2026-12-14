/* Pampered Paws — dog boarding app
 * Single-page app: customer booking site + staff dashboard.
 * Data is stored in the browser (localStorage) so it runs with no server.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------
  const KEYS = { bookings: 'pp.bookings', settings: 'pp.settings', session: 'pp.staff' };

  const DEFAULT_SETTINGS = {
    businessName: 'Pampered Paws',
    tagline: 'A home away from home for your best friend.',
    phone: '(555) 123-4567',
    email: 'hello@pamperedpaws.example',
    address: '123 Main Street, Your Town',
    hours: 'Drop-off & pick-up: Mon–Sat 7am–6pm, Sun 9am–12pm',
    capacity: 12,
    staffPin: '1234',
    prices: {
      boarding: 45,   // per night, per dog
      daycare: 30,    // per day, per dog
      bath: 25,       // once per dog
      walk: 10,       // per day/night, per dog
      meds: 5,        // per day/night, per dog
    },
    multiDogDiscount: 10, // % off each additional dog
  };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  function getSettings() {
    const s = load(KEYS.settings, {});
    return { ...DEFAULT_SETTINGS, ...s, prices: { ...DEFAULT_SETTINGS.prices, ...(s.prices || {}) } };
  }
  function getBookings() { return load(KEYS.bookings, []); }
  function saveBookings(list) { save(KEYS.bookings, list); }
  function getBooking(id) { return getBookings().find(b => b.id === id); }
  function updateBooking(id, patch) {
    const list = getBookings();
    const i = list.findIndex(b => b.id === id);
    if (i === -1) return;
    list[i] = { ...list[i], ...patch, updatedAt: new Date().toISOString() };
    saveBookings(list);
    return list[i];
  }

  function newId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = 'PP-';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  // ---------------------------------------------------------------------------
  // Dates (all handled as YYYY-MM-DD strings, arithmetic in UTC)
  // ---------------------------------------------------------------------------
  function toDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
  function toStr(d) { return d.toISOString().slice(0, 10); }
  function todayStr() {
    const n = new Date();
    return toStr(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
  }
  function addDays(s, n) { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toStr(d); }
  function diffDays(a, b) { return Math.round((toDate(b) - toDate(a)) / 86400000); }
  function fmtDate(s, opts) {
    if (!s) return '';
    return toDate(s).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', ...opts });
  }
  function fmtMoney(n) { return '$' + Number(n || 0).toFixed(2).replace(/\.00$/, ''); }

  // ---------------------------------------------------------------------------
  // Business rules
  // ---------------------------------------------------------------------------
  /** Number of billable units: nights for boarding, days for daycare. */
  function units(service, start, end) {
    if (!start || !end) return 0;
    const d = diffDays(start, end);
    if (service === 'daycare') return d >= 0 ? d + 1 : 0;
    return d > 0 ? d : 0;
  }

  /** Dates a booking occupies a spot: boarding = each night, daycare = each day. */
  function occupiesDate(b, date) {
    if (b.service === 'daycare') return b.start <= date && date <= b.end;
    return b.start <= date && date < b.end;
  }

  const ACTIVE = ['confirmed', 'checked-in'];

  function occupancy(date, excludeId) {
    return getBookings()
      .filter(b => ACTIVE.includes(b.status) && b.id !== excludeId && occupiesDate(b, date))
      .reduce((n, b) => n + b.dogs.length, 0);
  }

  /** Busiest day for a proposed stay, to warn about capacity. */
  function peakOccupancy(service, start, end, excludeId) {
    const n = units(service, start, end);
    let peak = 0, peakDate = null;
    for (let i = 0; i < n; i++) {
      const d = addDays(start, i);
      const o = occupancy(d, excludeId);
      if (o > peak) { peak = o; peakDate = d; }
    }
    return { peak, peakDate };
  }

  function quote(b, settings) {
    const p = settings.prices;
    const n = units(b.service, b.start, b.end);
    const dogs = b.dogs.length || 1;
    const rate = b.service === 'daycare' ? p.daycare : p.boarding;
    const lines = [];
    const unitLabel = b.service === 'daycare' ? (n === 1 ? 'day' : 'days') : (n === 1 ? 'night' : 'nights');
    let perDog = rate * n;
    lines.push({ label: `${b.service === 'daycare' ? 'Daycare' : 'Boarding'} · ${n} ${unitLabel} × ${fmtMoney(rate)}`, amount: perDog * dogs });
    if (b.addons.walk) { lines.push({ label: `Extra walks · ${n} × ${fmtMoney(p.walk)}`, amount: p.walk * n * dogs }); perDog += p.walk * n; }
    if (b.addons.meds) { lines.push({ label: `Medication · ${n} × ${fmtMoney(p.meds)}`, amount: p.meds * n * dogs }); perDog += p.meds * n; }
    if (b.addons.bath) { lines.push({ label: 'Bath before pick-up', amount: p.bath * dogs }); perDog += p.bath; }
    if (dogs > 1) {
      lines.forEach(l => { l.label += ` (${dogs} dogs)`; });
      const disc = perDog * (dogs - 1) * (settings.multiDogDiscount / 100);
      if (disc > 0) lines.push({ label: `Multi-dog discount (${settings.multiDogDiscount}%)`, amount: -disc });
    }
    const total = lines.reduce((s, l) => s + l.amount, 0);
    return { units: n, lines, total: Math.round(total * 100) / 100 };
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const $app = document.getElementById('app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const badge = status => `<span class="badge badge-${esc(status)}">${esc(status.replace('-', ' '))}</span>`;
  const dogNames = b => b.dogs.map(d => d.name).join(', ');

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function isStaff() { return sessionStorage.getItem(KEYS.session) === '1'; }

  // ---------------------------------------------------------------------------
  // Public pages
  // ---------------------------------------------------------------------------
  function renderHome() {
    const s = getSettings();
    const p = s.prices;
    $app.innerHTML = `
      <section class="hero">
        <div>
          <h1>${esc(s.tagline)}</h1>
          <p class="lead">Cozy overnight boarding and fun-filled daycare right here in town. Every guest gets daily walks, playtime, and plenty of belly rubs.</p>
          <div class="btn-row">
            <a href="#/book" class="btn">Book a stay</a>
            <a href="#/status" class="btn btn-ghost">Check my booking</a>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">🐕🏡</div>
      </section>

      <section class="section">
        <h2>Services &amp; pricing</h2>
        <div class="grid grid-3">
          <div class="card service-card">
            <div class="icon">🌙</div>
            <h3>Overnight boarding</h3>
            <div class="price">${fmtMoney(p.boarding)}<span class="small muted"> / night</span></div>
            <p class="muted small">Private, climate-controlled suite, two meals, three walks a day and group play.</p>
          </div>
          <div class="card service-card">
            <div class="icon">☀️</div>
            <h3>Doggy daycare</h3>
            <div class="price">${fmtMoney(p.daycare)}<span class="small muted"> / day</span></div>
            <p class="muted small">Supervised play in small groups matched by size and energy. Home tired and happy.</p>
          </div>
          <div class="card service-card">
            <div class="icon">🛁</div>
            <h3>Extras</h3>
            <ul class="check-list small">
              <li>Bath before pick-up — ${fmtMoney(p.bath)}</li>
              <li>Extra one-on-one walk — ${fmtMoney(p.walk)}/day</li>
              <li>Medication given — ${fmtMoney(p.meds)}/day</li>
              <li>${s.multiDogDiscount}% off each additional dog</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="section grid grid-2">
        <div class="card">
          <h2>Before your dog's stay</h2>
          <ul class="check-list">
            <li>Up-to-date rabies, DHPP and bordetella vaccinations</li>
            <li>On flea &amp; tick prevention</li>
            <li>Bring their regular food (we'll portion it out)</li>
            <li>Any medications in original labelled containers</li>
          </ul>
        </div>
        <div class="card">
          <h2>Visit us</h2>
          <p>${esc(s.address)}<br>${esc(s.hours)}</p>
          <p>📞 <a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a><br>
             ✉️ <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>
        </div>
      </section>`;
  }

  function dogBlock(i, dog = {}) {
    return `
      <div class="dog-block" data-dog="${i}">
        ${i > 0 ? '<button type="button" class="btn btn-ghost btn-small remove-dog">Remove</button>' : ''}
        <h3>Dog ${i + 1}</h3>
        <div class="form-row">
          <div class="field"><label>Name *</label><input name="dogName" required value="${esc(dog.name)}"></div>
          <div class="field"><label>Breed</label><input name="dogBreed" value="${esc(dog.breed)}"></div>
          <div class="field"><label>Age</label><input name="dogAge" placeholder="e.g. 3 years" value="${esc(dog.age)}"></div>
          <div class="field"><label>Weight (lbs)</label><input name="dogWeight" type="number" min="0" value="${esc(dog.weight)}"></div>
        </div>
        <div class="field" style="margin-top:10px">
          <label>Feeding, health or behaviour notes</label>
          <textarea name="dogNotes" placeholder="Allergies, feeding schedule, gets along with other dogs?">${esc(dog.notes)}</textarea>
        </div>
        <label class="checkbox" style="margin-top:10px"><input type="checkbox" name="dogVacc" ${dog.vaccinated ? 'checked' : ''} required> Vaccinations are up to date (rabies, DHPP, bordetella) *</label>
      </div>`;
  }

  function renderBook() {
    const s = getSettings();
    const t = todayStr();
    $app.innerHTML = `
      <h1>Book a stay</h1>
      <p class="muted">Send us a request and we'll confirm by phone or email within one business day.</p>
      <div class="book-layout">
        <form id="book-form" class="stack" novalidate>
          <fieldset>
            <legend>Stay details</legend>
            <div class="form-row">
              <div class="field">
                <label for="service">Service *</label>
                <select id="service" name="service">
                  <option value="boarding">Overnight boarding</option>
                  <option value="daycare">Daycare</option>
                </select>
              </div>
              <div class="field"><label for="start" id="start-label">Drop-off date *</label><input type="date" id="start" name="start" min="${t}" required></div>
              <div class="field"><label for="end" id="end-label">Pick-up date *</label><input type="date" id="end" name="end" min="${t}" required></div>
            </div>
            <div id="availability" style="margin-top:12px"></div>
          </fieldset>

          <fieldset>
            <legend>Your dogs</legend>
            <div id="dogs">${dogBlock(0)}</div>
            <button type="button" id="add-dog" class="btn btn-ghost btn-small" style="margin-top:12px">+ Add another dog</button>
          </fieldset>

          <fieldset>
            <legend>Extras</legend>
            <label class="checkbox"><input type="checkbox" name="walk"> Extra one-on-one walk each day (${fmtMoney(s.prices.walk)}/day)</label>
            <label class="checkbox"><input type="checkbox" name="meds"> My dog needs medication (${fmtMoney(s.prices.meds)}/day)</label>
            <label class="checkbox"><input type="checkbox" name="bath"> Bath before pick-up (${fmtMoney(s.prices.bath)})</label>
          </fieldset>

          <fieldset>
            <legend>Your details</legend>
            <div class="form-row">
              <div class="field"><label for="ownerName">Full name *</label><input id="ownerName" name="ownerName" required autocomplete="name"></div>
              <div class="field"><label for="phone">Phone *</label><input id="phone" name="phone" type="tel" required autocomplete="tel"></div>
              <div class="field"><label for="email">Email *</label><input id="email" name="email" type="email" required autocomplete="email"></div>
            </div>
            <div class="form-row" style="margin-top:12px">
              <div class="field"><label for="emergency">Emergency contact</label><input id="emergency" name="emergency" placeholder="Name & phone"></div>
              <div class="field"><label for="vet">Veterinarian</label><input id="vet" name="vet" placeholder="Clinic & phone"></div>
            </div>
            <div class="field" style="margin-top:12px">
              <label for="notes">Anything else we should know?</label>
              <textarea id="notes" name="notes"></textarea>
            </div>
          </fieldset>

          <div id="form-error"></div>
          <button type="submit" class="btn">Send booking request</button>
        </form>

        <aside class="card summary" id="summary"></aside>
      </div>`;

    const form = document.getElementById('book-form');
    const dogsEl = document.getElementById('dogs');

    function readForm() {
      const fd = new FormData(form);
      const dogs = [...dogsEl.querySelectorAll('.dog-block')].map(el => ({
        name: el.querySelector('[name=dogName]').value.trim(),
        breed: el.querySelector('[name=dogBreed]').value.trim(),
        age: el.querySelector('[name=dogAge]').value.trim(),
        weight: el.querySelector('[name=dogWeight]').value.trim(),
        notes: el.querySelector('[name=dogNotes]').value.trim(),
        vaccinated: el.querySelector('[name=dogVacc]').checked,
      }));
      return {
        service: fd.get('service'),
        start: fd.get('start'),
        end: fd.get('end'),
        dogs,
        addons: { walk: !!fd.get('walk'), meds: !!fd.get('meds'), bath: !!fd.get('bath') },
        owner: {
          name: fd.get('ownerName').trim(),
          phone: fd.get('phone').trim(),
          email: fd.get('email').trim(),
          emergency: fd.get('emergency').trim(),
          vet: fd.get('vet').trim(),
        },
        notes: fd.get('notes').trim(),
      };
    }

    function update() {
      const b = readForm();
      const daycare = b.service === 'daycare';
      document.getElementById('start-label').textContent = daycare ? 'First day *' : 'Drop-off date *';
      document.getElementById('end-label').textContent = daycare ? 'Last day *' : 'Pick-up date *';
      if (b.start) document.getElementById('end').min = daycare ? b.start : addDays(b.start, 1);

      // Availability
      const av = document.getElementById('availability');
      const n = units(b.service, b.start, b.end);
      if (b.start && b.end && n > 0) {
        const { peak, peakDate } = peakOccupancy(b.service, b.start, b.end);
        const free = s.capacity - peak;
        if (free >= b.dogs.length) {
          av.innerHTML = `<div class="notice notice-ok">✓ Good news — we have space for those dates.</div>`;
        } else {
          av.innerHTML = `<div class="notice notice-warn">We're nearly full around ${fmtDate(peakDate)}. Send your request anyway and we'll do our best or add you to the waitlist.</div>`;
        }
      } else if (b.start && b.end) {
        av.innerHTML = `<div class="notice notice-bad">${daycare ? 'Last day must be on or after the first day.' : 'Pick-up must be after drop-off.'}</div>`;
      } else {
        av.innerHTML = '';
      }

      // Summary
      const sum = document.getElementById('summary');
      if (n > 0) {
        const q = quote(b, s);
        sum.innerHTML = `
          <h2>Estimate</h2>
          <p class="small muted">${fmtDate(b.start)} → ${fmtDate(b.end)}</p>
          <table>${q.lines.map(l => `<tr><td>${esc(l.label)}</td><td>${l.amount < 0 ? '−' : ''}${fmtMoney(Math.abs(l.amount))}</td></tr>`).join('')}
            <tr class="total"><td>Estimated total</td><td>${fmtMoney(q.total)}</td></tr></table>
          <p class="small muted" style="margin-top:12px">Payment is taken at pick-up. Final price confirmed by our team.</p>`;
      } else {
        sum.innerHTML = `<h2>Estimate</h2><p class="muted small">Choose your dates to see a price estimate.</p>`;
      }
    }

    function renumberDogs() {
      dogsEl.querySelectorAll('.dog-block').forEach((el, i) => {
        el.dataset.dog = i;
        el.querySelector('h3').textContent = `Dog ${i + 1}`;
      });
    }

    document.getElementById('add-dog').addEventListener('click', () => {
      const n = dogsEl.querySelectorAll('.dog-block').length;
      dogsEl.insertAdjacentHTML('beforeend', dogBlock(n));
      update();
    });
    dogsEl.addEventListener('click', e => {
      if (e.target.classList.contains('remove-dog')) {
        e.target.closest('.dog-block').remove();
        renumberDogs();
        update();
      }
    });
    form.addEventListener('input', update);
    form.addEventListener('change', update);

    form.addEventListener('submit', e => {
      e.preventDefault();
      const b = readForm();
      const errEl = document.getElementById('form-error');
      const errors = [];
      if (!b.start || !b.end || units(b.service, b.start, b.end) <= 0) errors.push('Please choose valid dates.');
      if (b.start && b.start < todayStr()) errors.push('Dates can’t be in the past.');
      if (b.dogs.some(d => !d.name)) errors.push('Please give each dog a name.');
      if (b.dogs.some(d => !d.vaccinated)) errors.push('All dogs must be up to date on vaccinations.');
      if (!b.owner.name || !b.owner.phone || !b.owner.email) errors.push('Please fill in your name, phone and email.');
      else if (!/^\S+@\S+\.\S+$/.test(b.owner.email)) errors.push('Please enter a valid email address.');
      if (errors.length) {
        errEl.innerHTML = `<div class="notice notice-bad">${errors.map(esc).join('<br>')}</div>`;
        errEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const q = quote(b, s);
      const booking = {
        ...b,
        id: newId(),
        status: 'pending',
        total: q.total,
        paid: false,
        staffNotes: '',
        createdAt: new Date().toISOString(),
      };
      const list = getBookings();
      list.push(booking);
      saveBookings(list);
      location.hash = `#/booked/${booking.id}`;
    });

    update();
  }

  function renderBooked(id) {
    const b = getBooking(id);
    if (!b) return renderNotFound();
    $app.innerHTML = `
      <div class="card" style="max-width:640px;margin:20px auto;text-align:center">
        <div style="font-size:3.5rem">🐶</div>
        <h1>Request received!</h1>
        <p>Thanks, ${esc(b.owner.name.split(' ')[0])}. We'll be in touch shortly to confirm ${esc(dogNames(b))}'s stay.</p>
        <p class="muted">Your reference number is</p>
        <p style="font-size:1.8rem;font-weight:700;letter-spacing:.05em">${esc(b.id)}</p>
        <p class="muted small">${fmtDate(b.start)} → ${fmtDate(b.end)} · Estimated ${fmtMoney(b.total)}</p>
        <div class="btn-row" style="justify-content:center">
          <a class="btn btn-ghost" href="#/status/${esc(b.id)}">Check status</a>
          <a class="btn" href="#/">Back to home</a>
        </div>
      </div>`;
  }

  function renderStatus(id) {
    const b = id ? getBooking(id.toUpperCase()) : null;
    $app.innerHTML = `
      <div style="max-width:560px;margin:0 auto" class="stack">
        <h1>Check my booking</h1>
        <form id="status-form" class="card stack">
          <div class="field">
            <label for="ref">Booking reference</label>
            <input id="ref" placeholder="PP-XXXXXX" value="${esc(id || '')}" required>
          </div>
          <button class="btn" type="submit">Look up</button>
        </form>
        <div id="status-result">
          ${id && !b ? '<div class="notice notice-bad">We couldn’t find a booking with that reference.</div>' : ''}
          ${b ? `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <h2 style="margin:0">${esc(b.id)}</h2>${badge(b.status)}
              </div>
              <p class="muted">${b.status === 'pending' ? 'We’ve received your request and will confirm soon.' :
                b.status === 'confirmed' ? 'You’re all set! See you at drop-off.' :
                b.status === 'checked-in' ? 'Your pup is with us and having a great time.' :
                b.status === 'checked-out' ? 'Thanks for staying with us!' : 'This booking was cancelled.'}</p>
              <dl class="detail-grid">
                <dt>Dogs</dt><dd>${esc(dogNames(b))}</dd>
                <dt>Service</dt><dd>${b.service === 'daycare' ? 'Daycare' : 'Overnight boarding'}</dd>
                <dt>Dates</dt><dd>${fmtDate(b.start)} → ${fmtDate(b.end)}</dd>
                <dt>Total</dt><dd>${fmtMoney(b.total)}</dd>
              </dl>
            </div>` : ''}
        </div>
      </div>`;
    document.getElementById('status-form').addEventListener('submit', e => {
      e.preventDefault();
      const ref = document.getElementById('ref').value.trim().toUpperCase();
      if (ref) location.hash = `#/status/${ref}`;
    });
  }

  function renderNotFound() {
    $app.innerHTML = `<div class="card" style="text-align:center"><h1>Page not found</h1><p><a href="#/">Go home</a></p></div>`;
  }

  // ---------------------------------------------------------------------------
  // Staff pages
  // ---------------------------------------------------------------------------
  function staffShell(active, inner) {
    const pending = getBookings().filter(b => b.status === 'pending').length;
    const tabs = [
      ['today', 'Today'],
      ['bookings', `Bookings${pending ? ` (${pending} new)` : ''}`],
      ['calendar', 'Calendar'],
      ['settings', 'Settings'],
    ];
    $app.innerHTML = `
      <nav class="staff-tabs no-print">
        ${tabs.map(([k, l]) => `<a href="#/staff/${k}" class="${k === active ? 'active' : ''}">${l}</a>`).join('')}
        <span class="spacer"></span>
        <a href="#" id="logout">Log out</a>
      </nav>
      ${inner}`;
    document.getElementById('logout').addEventListener('click', e => {
      e.preventDefault();
      sessionStorage.removeItem(KEYS.session);
      location.hash = '#/';
    });
  }

  function renderLogin() {
    $app.innerHTML = `
      <form id="login" class="card login stack">
        <h1>Staff login</h1>
        <div class="field">
          <label for="pin">PIN</label>
          <input id="pin" type="password" inputmode="numeric" autocomplete="current-password" required autofocus>
          <span class="hint">Default PIN is 1234 — change it in Settings.</span>
        </div>
        <div id="login-err"></div>
        <button class="btn" type="submit">Log in</button>
      </form>`;
    document.getElementById('login').addEventListener('submit', e => {
      e.preventDefault();
      if (document.getElementById('pin').value === getSettings().staffPin) {
        sessionStorage.setItem(KEYS.session, '1');
        route();
      } else {
        document.getElementById('login-err').innerHTML = '<div class="notice notice-bad">Incorrect PIN.</div>';
      }
    });
  }

  function bookingRow(b) {
    return `<tr class="clickable" data-id="${esc(b.id)}">
      <td><strong>${esc(dogNames(b))}</strong><br><span class="small muted">${esc(b.owner.name)}</span></td>
      <td>${b.service === 'daycare' ? 'Daycare' : 'Boarding'}</td>
      <td class="small">${fmtDate(b.start)}<br>→ ${fmtDate(b.end)}</td>
      <td>${fmtMoney(b.total)}${b.paid ? ' <span class="small" title="Paid">✅</span>' : ''}</td>
      <td>${badge(b.status)}</td>
    </tr>`;
  }
  function bookingTable(list, empty) {
    if (!list.length) return `<p class="muted">${empty}</p>`;
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th>Dogs / Owner</th><th>Service</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${list.map(bookingRow).join('')}</tbody></table></div>`;
  }
  function wireRows() {
    $app.querySelectorAll('tr.clickable').forEach(tr =>
      tr.addEventListener('click', () => { location.hash = `#/staff/booking/${tr.dataset.id}`; }));
  }

  function renderToday() {
    const s = getSettings();
    const t = todayStr();
    const all = getBookings();
    const arrivals = all.filter(b => b.start === t && b.status === 'confirmed');
    const departures = all.filter(b => b.status === 'checked-in' &&
      (b.end === t || b.end < t));
    const inHouse = all.filter(b => b.status === 'checked-in');
    const pending = all.filter(b => b.status === 'pending').sort((a, b) => a.start.localeCompare(b.start));
    const occ = occupancy(t);
    const dogsIn = inHouse.reduce((n, b) => n + b.dogs.length, 0);

    const actionList = (list, action, label, empty) => list.length ? `<ul class="list-plain">${list.map(b => `
      <li><div><a href="#/staff/booking/${esc(b.id)}"><strong>${esc(dogNames(b))}</strong></a>
        <div class="small muted">${esc(b.owner.name)} · ${esc(b.owner.phone)}${b.end < t && action === 'checked-out' ? ' · <span style="color:var(--bad)">overdue</span>' : ''}</div></div>
        <button class="btn btn-small" data-act="${action}" data-id="${esc(b.id)}">${label}</button></li>`).join('')}</ul>`
      : `<p class="muted small">${empty}</p>`;

    staffShell('today', `
      <h1>${fmtDate(t, { weekday: 'long', month: 'long', year: 'numeric' })}</h1>
      <div class="grid grid-3" style="margin-bottom:20px">
        <div class="card stat"><div class="num">${dogsIn}</div><div class="label">Dogs in house now</div></div>
        <div class="card stat"><div class="num">${occ} / ${s.capacity}</div><div class="label">Spots booked today</div></div>
        <div class="card stat"><div class="num">${pending.length}</div><div class="label">Requests awaiting reply</div></div>
      </div>
      <div class="grid grid-2">
        <div class="card"><h2>🚪 Arriving today</h2>${actionList(arrivals, 'checked-in', 'Check in', 'No arrivals scheduled.')}</div>
        <div class="card"><h2>👋 Going home</h2>${actionList(departures, 'checked-out', 'Check out', 'No departures scheduled.')}</div>
      </div>
      <div class="card section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h2 style="margin:0">🐾 Dogs in our care</h2>
          <button class="btn btn-ghost btn-small no-print" onclick="window.print()">Print care sheet</button>
        </div>
        ${inHouse.length ? `<div class="table-wrap"><table class="data" style="margin-top:12px">
          <thead><tr><th>Dog</th><th>Owner</th><th>Going home</th><th>Care notes</th></tr></thead>
          <tbody>${inHouse.flatMap(b => b.dogs.map(d => `<tr>
            <td><strong>${esc(d.name)}</strong><br><span class="small muted">${esc([d.breed, d.age, d.weight && d.weight + ' lbs'].filter(Boolean).join(' · '))}</span></td>
            <td class="small">${esc(b.owner.name)}<br>${esc(b.owner.phone)}</td>
            <td class="small">${fmtDate(b.end)}</td>
            <td class="small">${esc(d.notes) || '<span class="muted">—</span>'}
              ${b.addons.meds ? '<br>💊 <strong>Medication</strong>' : ''}${b.addons.walk ? '<br>🚶 Extra walk' : ''}${b.addons.bath ? '<br>🛁 Bath before pick-up' : ''}</td>
          </tr>`)).join('')}</tbody></table></div>` : '<p class="muted small" style="margin-top:12px">No dogs checked in right now.</p>'}
      </div>
      ${pending.length ? `<div class="card section"><h2>📬 New requests</h2>${bookingTable(pending, '')}</div>` : ''}
    `);

    $app.querySelectorAll('button[data-act]').forEach(btn => btn.addEventListener('click', () => {
      updateBooking(btn.dataset.id, { status: btn.dataset.act });
      toast(btn.dataset.act === 'checked-in' ? 'Checked in 🐕' : 'Checked out 👋');
      renderToday();
    }));
    wireRows();
  }

  function renderBookingsList() {
    const q = (sessionStorage.getItem('pp.filter.q') || '');
    const st = (sessionStorage.getItem('pp.filter.status') || 'upcoming');
    staffShell('bookings', `
      <div class="toolbar no-print">
        <input id="q" type="search" placeholder="Search dog, owner, phone, ref…" value="${esc(q)}">
        <select id="st">
          ${[['upcoming', 'Upcoming & current'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['checked-in', 'Checked in'],
             ['checked-out', 'Checked out'], ['cancelled', 'Cancelled'], ['all', 'All']]
            .map(([v, l]) => `<option value="${v}" ${v === st ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <span class="spacer" style="flex:1"></span>
        <button id="export" class="btn btn-ghost btn-small">Export CSV</button>
        <a href="#/book" class="btn btn-small">+ New booking</a>
      </div>
      <div class="card" id="results"></div>`);

    function draw() {
      const qv = document.getElementById('q').value.trim().toLowerCase();
      const sv = document.getElementById('st').value;
      sessionStorage.setItem('pp.filter.q', qv);
      sessionStorage.setItem('pp.filter.status', sv);
      const t = todayStr();
      let list = getBookings();
      if (sv === 'upcoming') list = list.filter(b => ['pending', 'confirmed', 'checked-in'].includes(b.status) || (b.end >= t && b.status !== 'cancelled' && b.status !== 'checked-out'));
      else if (sv !== 'all') list = list.filter(b => b.status === sv);
      if (qv) list = list.filter(b => [b.id, b.owner.name, b.owner.phone, b.owner.email, ...b.dogs.map(d => d.name)]
        .join(' ').toLowerCase().includes(qv));
      list.sort((a, b) => sv === 'checked-out' || sv === 'cancelled' || sv === 'all' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start));
      document.getElementById('results').innerHTML = bookingTable(list, 'No bookings match.');
      wireRows();
    }
    document.getElementById('q').addEventListener('input', draw);
    document.getElementById('st').addEventListener('change', draw);
    document.getElementById('export').addEventListener('click', exportCsv);
    draw();
  }

  function exportCsv() {
    const rows = [['Reference', 'Status', 'Service', 'Start', 'End', 'Dogs', 'Owner', 'Phone', 'Email', 'Total', 'Paid', 'Created']];
    getBookings().forEach(b => rows.push([b.id, b.status, b.service, b.start, b.end, dogNames(b), b.owner.name, b.owner.phone, b.owner.email, b.total, b.paid ? 'yes' : 'no', b.createdAt]));
    const csv = rows.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `bookings-${todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function renderBookingDetail(id) {
    const b = getBooking(id);
    if (!b) return staffShell('bookings', '<div class="card"><p>Booking not found.</p></div>');
    const s = getSettings();
    const { peak } = peakOccupancy(b.service, b.start, b.end, b.id);
    const overCap = peak + b.dogs.length > s.capacity && !['checked-out', 'cancelled'].includes(b.status);

    const actions = {
      pending: [['confirmed', 'Confirm booking', ''], ['cancelled', 'Decline', 'btn-danger']],
      confirmed: [['checked-in', 'Check in', ''], ['cancelled', 'Cancel booking', 'btn-danger']],
      'checked-in': [['checked-out', 'Check out', '']],
      'checked-out': [],
      cancelled: [['pending', 'Re-open', 'btn-ghost']],
    }[b.status] || [];

    const confirmMsg = `Hi ${b.owner.name.split(' ')[0]}, this is ${s.businessName}. ${dogNames(b)}'s ${b.service === 'daycare' ? 'daycare' : 'stay'} from ${fmtDate(b.start)} to ${fmtDate(b.end)} is confirmed (ref ${b.id}). Estimated total ${fmtMoney(b.total)}. See you soon!`;

    staffShell('bookings', `
      <p class="no-print"><a href="#/staff/bookings">← All bookings</a></p>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px">
        <h1 style="margin:0">${esc(dogNames(b))} <span class="muted" style="font-weight:400;font-size:1rem">${esc(b.id)}</span></h1>
        ${badge(b.status)}
      </div>
      ${overCap ? `<div class="notice notice-warn" style="margin-bottom:16px">⚠️ Confirming this booking would put you over capacity (${peak + b.dogs.length}/${s.capacity}) on at least one day.</div>` : ''}
      <div class="btn-row no-print" style="margin-bottom:20px">
        ${actions.map(([st, l, cls]) => `<button class="btn ${cls}" data-status="${st}">${l}</button>`).join('')}
        <button class="btn btn-ghost" id="toggle-paid">${b.paid ? 'Mark as unpaid' : 'Mark as paid'}</button>
        <a class="btn btn-ghost" href="mailto:${esc(b.owner.email)}?subject=${encodeURIComponent(`Your booking ${b.id}`)}&body=${encodeURIComponent(confirmMsg)}">Email owner</a>
        <a class="btn btn-ghost" href="sms:${esc(b.owner.phone.replace(/[^\d+]/g, ''))}?&body=${encodeURIComponent(confirmMsg)}">Text owner</a>
        <button class="btn btn-ghost" onclick="window.print()">Print</button>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <h2>Stay</h2>
          <dl class="detail-grid">
            <dt>Service</dt><dd>${b.service === 'daycare' ? 'Daycare' : 'Overnight boarding'}</dd>
            <dt>${b.service === 'daycare' ? 'First day' : 'Drop-off'}</dt><dd>${fmtDate(b.start, { year: 'numeric' })}</dd>
            <dt>${b.service === 'daycare' ? 'Last day' : 'Pick-up'}</dt><dd>${fmtDate(b.end, { year: 'numeric' })}</dd>
            <dt>Extras</dt><dd>${[b.addons.walk && 'Extra walks', b.addons.meds && 'Medication', b.addons.bath && 'Bath'].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Total</dt><dd><strong>${fmtMoney(b.total)}</strong> ${b.paid ? '<span class="badge badge-checked-in">paid</span>' : '<span class="badge badge-pending">unpaid</span>'}</dd>
            <dt>Requested</dt><dd class="small">${new Date(b.createdAt).toLocaleString()}</dd>
          </dl>
        </div>
        <div class="card">
          <h2>Owner</h2>
          <dl class="detail-grid">
            <dt>Name</dt><dd>${esc(b.owner.name)}</dd>
            <dt>Phone</dt><dd><a href="tel:${esc(b.owner.phone.replace(/[^\d+]/g, ''))}">${esc(b.owner.phone)}</a></dd>
            <dt>Email</dt><dd><a href="mailto:${esc(b.owner.email)}">${esc(b.owner.email)}</a></dd>
            <dt>Emergency</dt><dd>${esc(b.owner.emergency) || '—'}</dd>
            <dt>Vet</dt><dd>${esc(b.owner.vet) || '—'}</dd>
            <dt>Notes</dt><dd>${esc(b.notes) || '—'}</dd>
          </dl>
        </div>
      </div>
      <div class="card section">
        <h2>Dogs</h2>
        <div class="grid grid-2">
          ${b.dogs.map(d => `<div>
            <h3>${esc(d.name)}</h3>
            <dl class="detail-grid">
              <dt>Breed</dt><dd>${esc(d.breed) || '—'}</dd>
              <dt>Age</dt><dd>${esc(d.age) || '—'}</dd>
              <dt>Weight</dt><dd>${d.weight ? esc(d.weight) + ' lbs' : '—'}</dd>
              <dt>Vaccinations</dt><dd>${d.vaccinated ? '✓ Owner confirmed' : '<span style="color:var(--bad)">Not confirmed</span>'}</dd>
              <dt>Care notes</dt><dd>${esc(d.notes) || '—'}</dd>
            </dl></div>`).join('')}
        </div>
      </div>
      <div class="card section">
        <h2>Staff notes</h2>
        <textarea id="staff-notes" placeholder="Private notes — only staff can see these.">${esc(b.staffNotes)}</textarea>
        <div class="btn-row no-print" style="margin-top:10px;justify-content:space-between">
          <button class="btn btn-small" id="save-notes">Save notes</button>
          <button class="btn btn-small btn-ghost" id="delete" style="color:var(--bad)!important">Delete booking</button>
        </div>
      </div>`);

    $app.querySelectorAll('button[data-status]').forEach(btn => btn.addEventListener('click', () => {
      const st = btn.dataset.status;
      if (st === 'cancelled' && !confirm('Cancel this booking?')) return;
      updateBooking(b.id, { status: st });
      toast(`Booking ${st.replace('-', ' ')}`);
      renderBookingDetail(b.id);
    }));
    document.getElementById('toggle-paid').addEventListener('click', () => {
      updateBooking(b.id, { paid: !b.paid });
      toast(b.paid ? 'Marked unpaid' : 'Marked paid 💵');
      renderBookingDetail(b.id);
    });
    document.getElementById('save-notes').addEventListener('click', () => {
      updateBooking(b.id, { staffNotes: document.getElementById('staff-notes').value });
      toast('Notes saved');
    });
    document.getElementById('delete').addEventListener('click', () => {
      if (!confirm('Permanently delete this booking? This cannot be undone.')) return;
      saveBookings(getBookings().filter(x => x.id !== b.id));
      toast('Booking deleted');
      location.hash = '#/staff/bookings';
    });
  }

  function renderCalendar(monthStr) {
    const s = getSettings();
    const t = todayStr();
    const month = monthStr || t.slice(0, 7);
    const first = month + '-01';
    const firstDow = toDate(first).getUTCDay();
    const gridStart = addDays(first, -firstDow);
    const nextMonth = toStr(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 1))).slice(0, 7);
    const prevMonth = toStr(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 2, 1))).slice(0, 7);
    const title = toDate(first).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'long', year: 'numeric' });

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(gridStart, i);
      const o = occupancy(d);
      const pct = Math.min(100, Math.round(o / s.capacity * 100));
      const cls = pct >= 100 ? 'full' : pct >= 75 ? 'mid' : '';
      cells.push(`<div class="cal-day ${d.slice(0, 7) !== month ? 'other' : ''} ${d === t ? 'today' : ''}" data-date="${d}">
        <div class="d">${+d.slice(8)}</div>
        <div><div class="occ">${o}/${s.capacity}</div><div class="cal-bar ${cls}"><span style="width:${pct}%"></span></div></div>
      </div>`);
    }

    staffShell('calendar', `
      <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(260px,1fr);align-items:start" id="cal-layout">
        <div class="card">
          <div class="cal-head">
            <a class="btn btn-ghost btn-small" href="#/staff/calendar/${prevMonth}">‹</a>
            <h2 style="margin:0">${title}</h2>
            <a class="btn btn-ghost btn-small" href="#/staff/calendar/${nextMonth}">›</a>
          </div>
          <div class="calendar">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dow">${d}</div>`).join('')}
            ${cells.join('')}
          </div>
          <p class="small muted" style="margin-top:10px">Counts confirmed and checked-in dogs. Boarding counts each night; daycare counts each day.</p>
        </div>
        <div class="card" id="day-detail"></div>
      </div>`);

    if (window.matchMedia('(max-width: 860px)').matches) document.getElementById('cal-layout').style.gridTemplateColumns = '1fr';

    function showDay(d) {
      const list = getBookings().filter(b => b.status !== 'cancelled' && occupiesDate(b, d));
      const arriving = getBookings().filter(b => b.start === d && ['confirmed', 'pending'].includes(b.status));
      const leaving = getBookings().filter(b => b.end === d && ['confirmed', 'checked-in'].includes(b.status));
      document.getElementById('day-detail').innerHTML = `
        <h2>${fmtDate(d)}</h2>
        <p class="small muted">${occupancy(d)} of ${s.capacity} spots booked</p>
        <h3>In our care</h3>
        ${list.length ? `<ul class="list-plain">${list.map(b => `<li><a href="#/staff/booking/${esc(b.id)}">${esc(dogNames(b))}</a>${badge(b.status)}</li>`).join('')}</ul>` : '<p class="small muted">Nobody booked.</p>'}
        <h3 style="margin-top:14px">Arriving</h3>
        <p class="small">${arriving.map(b => esc(dogNames(b))).join(', ') || '<span class="muted">—</span>'}</p>
        <h3>Going home</h3>
        <p class="small">${leaving.map(b => esc(dogNames(b))).join(', ') || '<span class="muted">—</span>'}</p>`;
    }
    $app.querySelectorAll('.cal-day').forEach(el => el.addEventListener('click', () => showDay(el.dataset.date)));
    showDay(month === t.slice(0, 7) ? t : first);
  }

  function renderSettings() {
    const s = getSettings();
    const p = s.prices;
    staffShell('settings', `
      <form id="settings" class="stack" style="max-width:760px">
        <fieldset>
          <legend>Business</legend>
          <div class="form-row">
            <div class="field"><label>Business name</label><input name="businessName" value="${esc(s.businessName)}"></div>
            <div class="field"><label>Phone</label><input name="phone" value="${esc(s.phone)}"></div>
            <div class="field"><label>Email</label><input name="email" value="${esc(s.email)}"></div>
          </div>
          <div class="field" style="margin-top:12px"><label>Tagline</label><input name="tagline" value="${esc(s.tagline)}"></div>
          <div class="field" style="margin-top:12px"><label>Address</label><input name="address" value="${esc(s.address)}"></div>
          <div class="field" style="margin-top:12px"><label>Hours</label><input name="hours" value="${esc(s.hours)}"></div>
        </fieldset>
        <fieldset>
          <legend>Capacity &amp; pricing</legend>
          <div class="form-row">
            <div class="field"><label>Max dogs at once</label><input name="capacity" type="number" min="1" value="${s.capacity}"></div>
            <div class="field"><label>Boarding / night ($)</label><input name="p.boarding" type="number" min="0" step="0.01" value="${p.boarding}"></div>
            <div class="field"><label>Daycare / day ($)</label><input name="p.daycare" type="number" min="0" step="0.01" value="${p.daycare}"></div>
            <div class="field"><label>Bath ($)</label><input name="p.bath" type="number" min="0" step="0.01" value="${p.bath}"></div>
            <div class="field"><label>Extra walk / day ($)</label><input name="p.walk" type="number" min="0" step="0.01" value="${p.walk}"></div>
            <div class="field"><label>Medication / day ($)</label><input name="p.meds" type="number" min="0" step="0.01" value="${p.meds}"></div>
            <div class="field"><label>Multi-dog discount (%)</label><input name="multiDogDiscount" type="number" min="0" max="100" value="${s.multiDogDiscount}"></div>
          </div>
          <p class="hint" style="margin-top:8px">Price changes apply to new bookings only.</p>
        </fieldset>
        <fieldset>
          <legend>Security</legend>
          <div class="field" style="max-width:240px"><label>Staff PIN</label><input name="staffPin" value="${esc(s.staffPin)}" required></div>
        </fieldset>
        <button class="btn" type="submit">Save settings</button>
      </form>

      <div class="card section" style="max-width:760px">
        <h2>Data</h2>
        <p class="small muted">All bookings are saved in this browser on this device. Back them up regularly.</p>
        <div class="btn-row">
          <button class="btn btn-ghost btn-small" id="backup">Download backup</button>
          <label class="btn btn-ghost btn-small" style="cursor:pointer">Restore backup<input type="file" id="restore" accept="application/json" hidden></label>
          <button class="btn btn-ghost btn-small" id="demo">Load demo data</button>
          <button class="btn btn-ghost btn-small" id="wipe" style="color:var(--bad)!important">Erase all bookings</button>
        </div>
      </div>`);

    document.getElementById('settings').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const next = { ...s, prices: { ...s.prices } };
      for (const [k, v] of fd.entries()) {
        if (k.startsWith('p.')) next.prices[k.slice(2)] = Number(v) || 0;
        else if (k === 'capacity' || k === 'multiDogDiscount') next[k] = Number(v) || 0;
        else next[k] = String(v).trim();
      }
      if (next.capacity < 1) next.capacity = 1;
      save(KEYS.settings, next);
      applyBranding();
      toast('Settings saved');
    });
    document.getElementById('backup').addEventListener('click', () => {
      const data = { exportedAt: new Date().toISOString(), settings: getSettings(), bookings: getBookings() };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `pampered-paws-backup-${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    document.getElementById('restore').addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!Array.isArray(data.bookings)) throw new Error('bad file');
        if (!confirm(`Replace current data with ${data.bookings.length} bookings from this backup?`)) return;
        saveBookings(data.bookings);
        if (data.settings) save(KEYS.settings, data.settings);
        applyBranding();
        toast('Backup restored');
        renderSettings();
      } catch (err) {
        alert('That file is not a valid backup.');
      }
    });
    document.getElementById('demo').addEventListener('click', () => {
      if (getBookings().length && !confirm('Add demo bookings alongside your existing ones?')) return;
      saveBookings(getBookings().concat(demoBookings()));
      toast('Demo data added');
    });
    document.getElementById('wipe').addEventListener('click', () => {
      if (!confirm('Erase ALL bookings? Download a backup first if you need them.')) return;
      saveBookings([]);
      toast('All bookings erased');
    });
  }

  function demoBookings() {
    const t = todayStr();
    const s = getSettings();
    const mk = (owner, dogs, service, startOff, endOff, status, addons = {}) => {
      const b = {
        id: newId(), status, service, start: addDays(t, startOff), end: addDays(t, endOff),
        owner: { name: owner[0], phone: owner[1], email: owner[2], emergency: '', vet: 'Town Vet Clinic' },
        dogs: dogs.map(([name, breed, age, weight, notes]) => ({ name, breed, age, weight, notes, vaccinated: true })),
        addons: { walk: false, meds: false, bath: false, ...addons }, notes: '', staffNotes: '', paid: false,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      };
      b.total = quote(b, s).total;
      return b;
    };
    return [
      mk(['Sarah Johnson', '555-0101', 'sarah@example.com'], [['Biscuit', 'Golden Retriever', '4 years', 70, '2 cups kibble twice a day. Loves fetch.']], 'boarding', -2, 2, 'checked-in', { bath: true }),
      mk(['Mike Chen', '555-0102', 'mike@example.com'], [['Luna', 'Border Collie', '2 years', 38, 'High energy — extra play please'], ['Pepper', 'Beagle', '6 years', 25, 'Grain-free food only']], 'boarding', -3, 0, 'checked-in', { walk: true }),
      mk(['Priya Patel', '555-0103', 'priya@example.com'], [['Max', 'French Bulldog', '3 years', 24, 'Gets anxious at night — bring his blanket']], 'boarding', 0, 5, 'confirmed', { meds: true }),
      mk(['Tom Rivera', '555-0104', 'tom@example.com'], [['Daisy', 'Labradoodle', '1 year', 45, '']], 'daycare', 0, 0, 'confirmed'),
      mk(['Emma Wilson', '555-0105', 'emma@example.com'], [['Rocky', 'German Shepherd', '5 years', 80, 'Not good with small dogs']], 'boarding', 7, 14, 'pending'),
      mk(['James Brown', '555-0106', 'james@example.com'], [['Coco', 'Cavalier King Charles', '8 years', 18, 'Heart medication with breakfast']], 'boarding', 10, 12, 'pending', { meds: true, bath: true }),
    ];
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  function applyBranding() {
    const s = getSettings();
    document.getElementById('brand-name').textContent = s.businessName;
    document.title = `${s.businessName} Dog Boarding`;
    document.getElementById('footer-text').textContent = `© ${new Date().getFullYear()} ${s.businessName} · ${s.address} · ${s.phone}`;
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const [page, a, b] = parts;
    window.scrollTo(0, 0);

    if (page === 'staff') {
      if (!isStaff()) return renderLogin();
      if (!a || a === 'today') return renderToday();
      if (a === 'bookings') return renderBookingsList();
      if (a === 'booking' && b) return renderBookingDetail(b);
      if (a === 'calendar') return renderCalendar(b);
      if (a === 'settings') return renderSettings();
      return renderNotFound();
    }
    if (!page) return renderHome();
    if (page === 'book') return renderBook();
    if (page === 'booked' && a) return renderBooked(a);
    if (page === 'status') return renderStatus(a);
    renderNotFound();
  }

  window.addEventListener('hashchange', route);
  applyBranding();
  route();
})();
