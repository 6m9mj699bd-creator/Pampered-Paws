/* The Pampered Paw Pet Resort & Spa — booking site + staff dashboard
 * Single-page app. Data is stored in the browser (localStorage) so it runs with no server.
 * Services, prices and policies come from thepamperedpawada.com.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Settings (defaults taken from the business website)
  // ---------------------------------------------------------------------------
  const SETTINGS_VERSION = 2;
  const KEYS = { bookings: 'pp.bookings', settings: 'pp.settings', session: 'pp.staff' };

  const DEFAULT_SETTINGS = {
    version: SETTINGS_VERSION,
    businessName: 'The Pampered Paw',
    subtitle: 'Pet Resort & Spa',
    tagline: 'Overnight Boarding. Quality Grooming. Premier Doggie Daycare. Relaxing Spa.',
    phone: '580-279-2959',
    email: 'pamperedpawada@gmail.com',
    address: '10797 State Highway 99N, Ada, OK 74820',
    instagram: 'pamperedpaw_ada',
    portalUrl: 'https://thepamperedpawada.gingrapp.com',
    staffPin: '1234',
    // Boarding suites. rates[i] = nightly price for (i+1) pets sharing one suite; null = not offered.
    // `count` (how many of each suite the facility has) is a placeholder; set the real number in Settings.
    suites: [
      { id: '4x6', name: '4x6 Dog Suite', short: 'Our biggest suite', species: 'dog', blurb: 'Our biggest and most comfortable suite. Suitable for any sized dog!', count: 6, rates: [35, 57, 78, 102], high: [38, 60, 81, 105] },
      { id: '4x4', name: '4x4 Dog Suite', short: 'Standard suite', species: 'dog', blurb: 'Our standard suite. Comfortable, pleasant, and cozy for any sized dog!', count: 10, rates: [32, 53, 73, 96], high: [35, 57, 76, 99] },
      { id: '2x3', name: '2x3 Crate Suite', short: 'The cozy suite', species: 'dog', blurb: 'Our small suite. Suitable for mid to small sized dogs.', count: 6, rates: [29, 49, 69, null], high: [32, 53, 73, null] },
      { id: 'cat', name: 'Cat Condo', short: 'Lots of space', species: 'cat', blurb: 'A two-level spacious suite with plenty of room to jump around and sprawl out!', count: 4, rates: [20, 38], high: [20, 38] },
    ],
    daycare: { full: 20, half: 15, capacity: 30, pack10: 185, pack20: 340 },
    // Bath price by weight (lbs) and coat length.
    baths: [
      { upTo: 30, short: 10, long: 10 },
      { upTo: 60, short: 15, long: 15 },
      { upTo: 75, short: 20, long: 25 },
      { upTo: null, short: 30, long: 35 },
    ],
    spa: { nails: 15, ears: 5, glands: 5, nailClub: 100 },
    shuttle: { oneWay10: 15, oneWay15: 20, round10: 25, round15: 30 },
    walking: { one: [15, 25, 45], two: [20, 30, 50] }, // 15 / 25 / 50 minute walks
    training: { addon30: 30, addon15: 20 },
    heatFee: 15,
    foodPerCup: 2,
    // High-volume season date ranges (inclusive). The website doesn't list dates; these are placeholders.
    highSeason: [
      { start: '2026-11-20', end: '2026-11-30', label: 'Thanksgiving' },
      { start: '2026-12-18', end: '2027-01-04', label: 'Christmas & New Year' },
      { start: '2027-03-12', end: '2027-03-21', label: 'Spring Break' },
      { start: '2027-05-28', end: '2027-05-31', label: 'Memorial Day' },
      { start: '2027-07-01', end: '2027-07-05', label: 'Fourth of July' },
    ],
  };

  function load(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  function getSettings() {
    const s = load(KEYS.settings, null);
    if (!s || s.version !== SETTINGS_VERSION) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    return { ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), ...s };
  }

  /** Normalise bookings (including ones saved by the first prototype). */
  function normalize(b) {
    if (!b.pets) {
      b.pets = (b.dogs || []).map(d => ({ ...d, sex: '', fixed: true, coat: 'short', meds: '', inHeat: false, spa: { bath: !!(b.addons && b.addons.bath) } }));
      b.suite = b.service === 'boarding' ? '4x4' : null;
      b.share = true;
      b.daycareType = 'full';
      b.shuttle = { type: 'none', distance: '10' };
    }
    b.pets.forEach(p => { p.spa = p.spa || {}; });
    b.shuttle = b.shuttle || { type: 'none', distance: '10' };
    return b;
  }
  function getBookings() { return load(KEYS.bookings, []).map(normalize); }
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
  // Dates (YYYY-MM-DD strings, arithmetic in UTC)
  // ---------------------------------------------------------------------------
  function toDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
  function toStr(d) { return d.toISOString().slice(0, 10); }
  function todayStr() { const n = new Date(); return toStr(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))); }
  function addDays(s, n) { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toStr(d); }
  function diffDays(a, b) { return Math.round((toDate(b) - toDate(a)) / 86400000); }
  function dow(s) { return toDate(s).getUTCDay(); }
  function isWeekend(s) { const d = dow(s); return d === 0 || d === 6; }
  function fmtDate(s, opts) {
    if (!s) return '';
    return toDate(s).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', ...opts });
  }
  function fmtMoney(n) { return '$' + Number(n || 0).toFixed(2).replace(/\.00$/, ''); }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;

  // ---------------------------------------------------------------------------
  // Business rules
  // ---------------------------------------------------------------------------
  const isStay = b => b.service === 'boarding' || b.service === 'cat';
  const speciesOf = b => (b.service === 'cat' ? 'cat' : 'dog');
  const petWord = (b, n) => (speciesOf(b) === 'cat' ? (n === 1 ? 'cat' : 'cats') : (n === 1 ? 'dog' : 'dogs'));
  const serviceName = b => ({ boarding: 'Dog boarding', cat: 'Cat boarding', daycare: 'Doggie daycare' }[b.service]);

  /** The dates a booking is billed for: nights for boarding, weekdays for daycare. */
  function billedDates(b) {
    if (!b.start || !b.end) return [];
    const out = [];
    if (isStay(b)) {
      for (let i = 0; i < diffDays(b.start, b.end); i++) out.push(addDays(b.start, i));
    } else {
      for (let i = 0; i <= diffDays(b.start, b.end); i++) { const d = addDays(b.start, i); if (!isWeekend(d)) out.push(d); }
    }
    return out;
  }
  function occupiesDate(b, date) {
    if (isStay(b)) return b.start <= date && date < b.end;
    return b.start <= date && date <= b.end && !isWeekend(date);
  }
  function isHighSeason(date, s) { return s.highSeason.some(r => r.start <= date && date <= r.end); }
  function suitesNeeded(b) { return b.share ? 1 : b.pets.length; }
  function getSuite(s, id) { return s.suites.find(x => x.id === id); }

  const ACTIVE = ['confirmed', 'checked-in'];
  function suiteOccupancy(suiteId, date, excludeId) {
    return getBookings().filter(b => ACTIVE.includes(b.status) && isStay(b) && b.suite === suiteId && b.id !== excludeId && occupiesDate(b, date))
      .reduce((n, b) => n + suitesNeeded(b), 0);
  }
  function daycareOccupancy(date, excludeId) {
    return getBookings().filter(b => ACTIVE.includes(b.status) && b.service === 'daycare' && b.id !== excludeId && occupiesDate(b, date))
      .reduce((n, b) => n + b.pets.length, 0);
  }
  /** First date where this booking wouldn't fit, or null. */
  function capacityProblem(b, s, excludeId) {
    for (const d of billedDates(b)) {
      if (isStay(b)) {
        const suite = getSuite(s, b.suite);
        if (suite && suiteOccupancy(b.suite, d, excludeId) + suitesNeeded(b) > suite.count) return d;
      } else if (daycareOccupancy(d, excludeId) + b.pets.length > s.daycare.capacity) return d;
    }
    return null;
  }

  function bathPrice(pet, s) {
    const w = Number(pet.weight);
    if (!w) return null;
    const tier = s.baths.find(t => t.upTo == null || w <= t.upTo);
    return pet.coat === 'long' ? tier.long : tier.short;
  }

  /** Price breakdown. Returns { lines, notes, total, units }. */
  function quote(b, s) {
    const lines = [], notes = [];
    const dates = billedDates(b);
    const n = b.pets.length || 1;
    if (isStay(b)) {
      const suite = getSuite(s, b.suite);
      if (suite && dates.length) {
        const high = dates.filter(d => isHighSeason(d, s)).length;
        const reg = dates.length - high;
        let rate, hRate, label;
        if (b.share || n === 1) {
          rate = suite.rates[n - 1]; hRate = suite.high[n - 1] != null ? suite.high[n - 1] : rate;
          label = n === 1 ? suite.name : `${suite.name} · ${n} ${petWord(b, n)} sharing`;
        } else {
          rate = suite.rates[0] * n; hRate = (suite.high[0] != null ? suite.high[0] : suite.rates[0]) * n;
          label = `${n} × ${suite.name} (separate)`;
        }
        if (rate == null) notes.push(`${suite.name} doesn't fit ${n} ${petWord(b, n)} sharing.`);
        else {
          if (reg) lines.push({ label: `${label} · ${plural(reg, 'night')} × ${fmtMoney(rate)}`, amount: reg * rate });
          if (high) lines.push({ label: `${label} · ${plural(high, 'high-season night')} × ${fmtMoney(hRate)}`, amount: high * hRate });
        }
      }
    } else if (dates.length) {
      const rate = b.daycareType === 'half' ? s.daycare.half : s.daycare.full;
      lines.push({ label: `${b.daycareType === 'half' ? 'Half' : 'Full'}-day daycare · ${plural(dates.length, 'day')} × ${fmtMoney(rate)}${n > 1 ? ` × ${n} dogs` : ''}`, amount: rate * dates.length * n });
    }
    if (speciesOf(b) === 'dog') {
      b.pets.forEach((p, i) => {
        const who = p.name || `Dog ${i + 1}`;
        const spa = p.spa || {};
        if (spa.bath) {
          const bp = bathPrice(p, s);
          if (bp == null) notes.push(`Add ${who}'s weight to price their bath.`);
          else lines.push({ label: `${who}: bath (${p.coat === 'long' ? 'long' : 'short'} coat)`, amount: bp });
        }
        if (spa.nails) lines.push({ label: `${who}: nail trim`, amount: s.spa.nails });
        if (spa.ears) lines.push({ label: `${who}: ear cleaning`, amount: s.spa.ears });
        if (spa.glands) lines.push({ label: `${who}: anal glands`, amount: s.spa.glands });
        if (p.inHeat && dates.length) lines.push({ label: `${who}: in-heat care · ${plural(dates.length, 'day')} × ${fmtMoney(s.heatFee)}`, amount: s.heatFee * dates.length });
      });
    }
    const sh = b.shuttle || {};
    if (sh.type && sh.type !== 'none') {
      if (sh.distance === 'far') notes.push('Pet shuttle over 15 miles: we’ll call you with a quote.');
      else {
        const round = sh.type === 'round';
        const price = round ? (sh.distance === '15' ? s.shuttle.round15 : s.shuttle.round10) : (sh.distance === '15' ? s.shuttle.oneWay15 : s.shuttle.oneWay10);
        const trips = b.service === 'daycare' ? Math.max(dates.length, 1) : 1;
        lines.push({ label: `Pet shuttle · ${round ? 'round trip' : 'one way'} (${sh.distance === '15' ? '10–15' : 'within 10'} mi)${trips > 1 ? ` × ${trips} days` : ''}`, amount: price * trips });
      }
    }
    if (b.houseFood) notes.push(`In-house food is billed at ${fmtMoney(s.foodPerCup)} per cup used.`);
    const total = Math.round(lines.reduce((t, l) => t + l.amount, 0) * 100) / 100;
    return { lines, notes, total, units: dates.length };
  }

  /** Drop-off / pick-up windows from the website, by day of week. */
  function hoursNotes(b) {
    const out = [];
    if (!b.start || !b.end) return out;
    if (isStay(b)) {
      out.push(isWeekend(b.start)
        ? `Weekend drop-off is <strong>3:00–4:45 pm</strong>. Morning weekend drop-offs are charged an extra night.`
        : `Weekday drop-off is <strong>12:00–5:45 pm</strong>.`);
      out.push(isWeekend(b.end)
        ? `Weekend pick-up is <strong>9:00–10:15 am</strong>.`
        : `Weekday pick-up is <strong>7:30 am–12:00 pm</strong>.`);
      out.push('Drop-off or pick-up outside these windows adds a daycare charge.');
    } else {
      out.push('Doggie daycare is open <strong>Monday–Friday, 7:30 am–5:45 pm</strong>. Full day is 5+ hours.');
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const $app = document.getElementById('app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const badge = status => `<span class="badge badge-${esc(status)}">${esc(status.replace('-', ' '))}</span>`;
  const petNames = b => b.pets.map(p => p.name).join(', ');
  const telHref = p => 'tel:' + String(p).replace(/[^\d+]/g, '');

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
  function serviceCards(s) {
    const minBoard = Math.min(...s.suites.filter(x => x.species === 'dog').map(x => x.rates[0]));
    const cards = [
      ['boarding', 'Overnight Boarding', `from ${fmtMoney(minBoard)}/night`, 'Your dog won’t spend much time in their suite. They get lots of indoor and outdoor playtime with friends and our staff. Cat condos too!', '#/services#boarding'],
      ['daycare', 'Doggie Daycare', `${fmtMoney(s.daycare.full)} full day · ${fmtMoney(s.daycare.half)} half`, 'A tired dog is a good dog! Socialization, exercise and mental stimulation, Monday through Friday.', '#/services#daycare'],
      ['grooming', 'Grooming & Spa', `baths from ${fmtMoney(s.baths[0].short)}`, 'Full grooms for dogs big or small, plus spa baths, nail trims and ear cleaning.', '#/services#spa'],
      ['training', 'Dog Training', '3 & 6 week programs', 'One-on-one basic obedience: sit, down, stay, recall, loose leash walking and focus.', '#/services#training'],
      ['walking', 'Dog Walking', `from ${fmtMoney(s.walking.one[0])}/walk`, 'Life gets busy. We offer midday walks daily, weekly, or whenever you need us.', '#/services#walking'],
      ['shuttle', 'Pet Shuttle', `from ${fmtMoney(s.shuttle.oneWay10)} one way`, 'Climate-controlled van pick-up and drop-off, even when you can’t be home.', '#/services#shuttle'],
    ];
    return cards.map(([img, title, price, text, href]) => `
      <a class="card service-card" href="${href}" style="text-decoration:none;color:inherit">
        <img src="assets/${img}.jpg" alt="" loading="lazy">
        <div class="body">
          <div class="from">${esc(price)}</div>
          <h3 style="margin:4px 0 6px">${esc(title)}</h3>
          <p class="muted small">${esc(text)}</p>
          <span class="small" style="color:var(--brand);font-weight:600">Learn more →</span>
        </div>
      </a>`).join('');
  }

  function renderHome() {
    const s = getSettings();
    $app.innerHTML = `
      <section class="hero">
        <div>
          <div class="eyebrow">Ada, Oklahoma</div>
          <h1>A vacation of their own while you’re away.</h1>
          <p class="lead">${esc(s.tagline)} Cozy rooms, friendly staff, and a spacious indoor and outdoor dog park. Your pet can’t help but enjoy themselves!</p>
          <div class="btn-row">
            <a href="#/book" class="btn">Book Today</a>
            <a href="#/services" class="btn btn-ghost">Services &amp; rates</a>
          </div>
          <p class="small muted" style="margin-top:14px">Already a client? <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Log in to the Customer Portal</a> · Call <a href="${telHref(s.phone)}">${esc(s.phone)}</a></p>
        </div>
        <div class="hero-art">
          <img src="assets/hero.jpg" alt="Happy dogs at The Pampered Paw">
          <div class="hero-tag">🐾 Playtime included with every stay</div>
        </div>
      </section>

      <section class="section">
        <div class="eyebrow">Our services</div>
        <h2>Everything your pet needs, under one roof</h2>
        <div class="grid" style="margin-top:16px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${serviceCards(s)}</div>
      </section>

      <section class="section card">
        <div class="story">
          <img src="assets/story.jpg" alt="Founders Dineh and Kinsey Bohan with their family and dogs" loading="lazy">
          <div>
            <div class="eyebrow">Our story</div>
            <h2>Created by dog lovers, for dog lovers</h2>
            <p>The Pampered Paw was born out of a very simple idea: to provide Ada with the highest level of support and care for their four-legged companions.</p>
            <p>Founders Dineh and Kinsey Bohan (and their three dogs, Phyllis, Marge and Gilmore) are motivated by a passion for animals and a love for the Ada community. As we continue to grow, we hope you and your furry friends become part of the Pampered Paw family.</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="eyebrow">Some fun moments</div>
        <h2>These pups are having a blast!</h2>
        <div class="gallery" style="margin-top:14px">
          ${['hero', 'boarding', 'daycare', 'walking', 'shuttle', 'gallery1', 'gallery2', 'gallery3'].map(g => `<img src="assets/${g}.jpg" alt="Dog at The Pampered Paw" loading="lazy">`).join('')}
        </div>
        <p class="small" style="margin-top:10px">See more on Instagram: <a href="https://www.instagram.com/${esc(s.instagram)}/" target="_blank" rel="noopener">@${esc(s.instagram)}</a></p>
      </section>

      <section class="section grid grid-2">
        <div class="card">
          <h2>Before your pet’s first visit</h2>
          <ul class="check-list">
            <li>Proof from your vet of current <strong>Distemper, Rabies and Bordetella</strong> vaccines</li>
            <li>Create your profile and sign waivers in the Customer Portal</li>
            <li>Bring enough of your pet’s own food for their stay</li>
            <li>Medications with name, purpose, dosage and instructions</li>
            <li>We recommend a day of daycare before your dog’s first boarding stay</li>
          </ul>
          <a href="#/faq">Read our FAQ →</a>
        </div>
        <div class="card">${hoursBlock()}</div>
      </section>`;
  }

  function hoursBlock() {
    const s = getSettings();
    return `
      <h2>Hours &amp; location</h2>
      <dl class="hours">
        <dt>Boarding drop-off</dt><dd>Mon–Fri 12:00–5:45 pm · Sat–Sun 3:00–4:45 pm</dd>
        <dt>Boarding pick-up</dt><dd>Mon–Fri 7:30 am–12:00 pm · Sat–Sun 9:00–10:15 am</dd>
        <dt>Doggie daycare</dt><dd>Mon–Fri 7:30 am–5:45 pm</dd>
        <dt>Grooming &amp; spa</dt><dd>Mon–Fri 7:30 am–6:00 pm</dd>
      </dl>
      <p style="margin-top:14px">📍 <a href="https://maps.google.com/?q=${encodeURIComponent(s.address)}" target="_blank" rel="noopener">${esc(s.address)}</a><br>
      📞 <a href="${telHref(s.phone)}">${esc(s.phone)}</a><br>
      ✉️ <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>`;
  }

  function suiteTable(s, species) {
    const list = s.suites.filter(x => x.species === species);
    const max = Math.max(...list.map(x => x.rates.length));
    const word = species === 'cat' ? 'cat' : 'dog';
    let head = '<tr><th>Suite</th>';
    for (let i = 0; i < max; i++) head += `<th class="num">${i === 0 ? `1 ${word}` : `${i + 1} sharing`}</th>`;
    head += '</tr>';
    const row = (x, key) => {
      let r = '';
      for (let i = 0; i < max; i++) r += `<td class="num">${x[key][i] != null ? fmtMoney(x[key][i]) : '—'}</td>`;
      return r;
    };
    return `<div class="table-wrap"><table class="price-table">
      <thead>${head}</thead>
      <tbody>${list.map(x => `
        <tr><td><div class="suite-name">${esc(x.name)}</div><div class="small muted">${esc(x.blurb)}</div></td>${row(x, 'rates')}</tr>
        ${JSON.stringify(x.high) !== JSON.stringify(x.rates) ? `<tr><td class="small muted" style="padding-left:22px">High-volume season</td>${row(x, 'high')}</tr>` : ''}`).join('')}
      </tbody></table></div>`;
  }

  function renderServices() {
    const s = getSettings();
    const b = s.baths;
    const bathLabel = (t, i) => (t.upTo == null ? `${b[i - 1].upTo}+ lbs` : `${i === 0 ? 0 : b[i - 1].upTo}–${t.upTo} lbs`);
    $app.innerHTML = `
      <div class="eyebrow">Services &amp; rates</div>
      <h1>Boarding, Grooming, Doggie Daycare, &amp; Training</h1>
      <p class="muted">All requests are approved by our team. We fill up fast for weekends and holidays, so book ahead!</p>

      <section class="section card" id="boarding">
        <h2>🌙 Overnight Boarding</h2>
        <p>Most boarding facilities only let your dog out twice a day with little to no interaction. That simply doesn’t cut it. At The Pampered Paw your dog spends much of their time outside their suite, with indoor and outdoor play included at no extra cost.</p>
        ${suiteTable(s, 'dog')}
        <h3 style="margin-top:22px">🐱 Cat boarding</h3>
        <p class="small muted">Cats stay in a special room away from the dog areas. We also have space for small caged animals; call us to arrange.</p>
        ${suiteTable(s, 'cat')}
        <p class="small muted" style="margin-top:10px">All boarding rates are per night. High-volume season pricing applies around holidays. In-house food is ${fmtMoney(s.foodPerCup)}/cup if your pet runs out. Females in heat: ${fmtMoney(s.heatFee)}/day.</p>
        <a href="#/book?service=boarding" class="btn btn-small">Request a boarding stay</a>
      </section>

      <section class="section grid grid-2">
        <div class="card" id="daycare">
          <h2>☀️ Doggie Daycare</h2>
          <p>Feel bad leaving your dog home alone all day? Quit feeling bad and drop them off with us! Indoor and outdoor play, treats, and lots of love.</p>
          <table class="price-table">
            <tr><td>Full day (5+ hours)</td><td class="num">${fmtMoney(s.daycare.full)}</td></tr>
            <tr><td>Half day (under 5 hours)</td><td class="num">${fmtMoney(s.daycare.half)}</td></tr>
            <tr><td>10 daycare days</td><td class="num">${fmtMoney(s.daycare.pack10)} <span class="small muted">(2 dogs ${fmtMoney(s.daycare.pack10 * 2)})</span></td></tr>
            <tr><td>20 daycare days</td><td class="num">${fmtMoney(s.daycare.pack20)} <span class="small muted">(2 dogs ${fmtMoney(s.daycare.pack20 * 2)})</span></td></tr>
          </table>
          <p class="small muted" style="margin-top:10px">Monday–Friday, 7:30 am–5:45 pm. Dogs over 8 months must be spayed or neutered for daycare. Lunch is free with your own food.</p>
          <a href="#/book?service=daycare" class="btn btn-small">Request daycare</a>
        </div>
        <div class="card" id="spa">
          <h2>🛁 Grooming &amp; Spa</h2>
          <p class="small">Full grooms include a haircut or brush out, nail trim, sanitary trim, ear cleaning, anal glands and a bath. <strong>Call ${esc(s.phone)} for a grooming quote.</strong></p>
          <table class="price-table">
            ${b.map((t, i) => `<tr><td>Bath · ${bathLabel(t, i)}</td><td class="num">${t.short === t.long ? fmtMoney(t.short) : `${fmtMoney(t.short)} short / ${fmtMoney(t.long)} long hair`}</td></tr>`).join('')}
            <tr><td>Nail trim</td><td class="num">${fmtMoney(s.spa.nails)}</td></tr>
            <tr><td>Ear cleaning</td><td class="num">${fmtMoney(s.spa.ears)}</td></tr>
            <tr><td>Anal glands <span class="small muted">(bath required)</span></td><td class="num">${fmtMoney(s.spa.glands)}</td></tr>
            <tr><td>Nail Club <span class="small muted">(unlimited nail trims for 1 year)</span></td><td class="num">${fmtMoney(s.spa.nailClub)}</td></tr>
          </table>
          <p class="small muted" style="margin-top:10px">Spa hours Mon–Fri, 7:30 am–6:00 pm. Add spa services to any boarding or daycare booking.</p>
        </div>
      </section>

      <section class="section grid grid-3">
        <div class="card" id="training">
          <h2>🎓 Dog Training</h2>
          <p class="small">3-week and 6-week basic obedience programs, as training-only or play-and-train. One-on-one work on sit, down, stay, recall, loose leash walking and focus, with videos and homework for you.</p>
          <p class="small">Add-on sessions: 30 min ${fmtMoney(s.training.addon30)} · 15 min ${fmtMoney(s.training.addon15)}</p>
          <p class="small muted">Message us on Facebook or call to get on the next class.</p>
        </div>
        <div class="card" id="walking">
          <h2>🦮 Dog Walking</h2>
          <table class="price-table small">
            <tr><th>Walk</th><th class="num">1 dog</th><th class="num">2 dogs</th></tr>
            ${['15 min', '25 min', '50 min'].map((l, i) => `<tr><td>${l}</td><td class="num">${fmtMoney(s.walking.one[i])}</td><td class="num">${fmtMoney(s.walking.two[i])}</td></tr>`).join('')}
          </table>
          <p class="small muted" style="margin-top:10px">Starts with a free consultation. Call ${esc(s.phone)}.</p>
        </div>
        <div class="card" id="shuttle">
          <h2>🚐 Pet Shuttle</h2>
          <table class="price-table small">
            <tr><th>Distance</th><th class="num">One way</th><th class="num">Round trip</th></tr>
            <tr><td>Within 10 mi</td><td class="num">${fmtMoney(s.shuttle.oneWay10)}</td><td class="num">${fmtMoney(s.shuttle.round10)}</td></tr>
            <tr><td>10–15 mi</td><td class="num">${fmtMoney(s.shuttle.oneWay15)}</td><td class="num">${fmtMoney(s.shuttle.round15)}</td></tr>
          </table>
          <p class="small muted" style="margin-top:10px">Mon–Fri, 7:45–9:30 am &amp; 3:00–4:30 pm. Over 15 miles: call for a quote. Absentee pick-ups need a free consultation first.</p>
        </div>
      </section>`;
    const anchor = location.hash.split('#')[2];
    if (anchor) setTimeout(() => { const el = document.getElementById(anchor); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 0);
  }

  function renderFaq() {
    const s = getSettings();
    const qa = [
      ['How do I book boarding or daycare?', `Request a stay here, use our <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a>, call us, or stop by. All requests must be approved; if we can’t take a request we’ll text or call you.`],
      ['How do I book grooming?', `Call us at ${esc(s.phone)} for full grooms. Baths and nail trims can be added to any boarding or daycare booking. Drop your dog off before work or errands and we’ll call when they’re ready.`],
      ['What vaccinations are required?', 'Proof from your vet of current, age-appropriate Distemper and Rabies vaccines, plus Bordetella (canine cough) every year. Puppies too young for Rabies must have at least two rounds of vaccines (10 weeks old) and are only grouped with dogs vaccinated for Rabies.'],
      ['What should I bring?', `Your pet’s own food with feeding times and amounts, plus any medications with name, purpose, dosage and instructions. We have bowls, beds and blankets. If your pet runs out of food we can feed ours for ${fmtMoney(s.foodPerCup)} per cup. Toys and bedding from home may get lost or damaged.`],
      ['Does my dog have to be spayed or neutered?', 'Not for boarding or grooming. For daycare, dogs must be spayed or neutered once they reach 8 months old. Unaltered males and females are kept in separate play groups.'],
      ['Can my female dog come while she’s in heat?', `We prefer not to board dogs in heat. If your pup arrives in heat or comes into heat during her stay, there is an extra ${fmtMoney(s.heatFee)} per day fee.`],
      ['Do you have breed restrictions?', 'Nope! We love all dog breeds, including Pit Bulls, German Shepherds, Rottweilers, Dobermans, Staffies and Akitas. All breeds are welcome here!'],
      ['Does my dog stay in their suite all day?', 'No! Play is built into our boarding at no extra cost. On their first visit we assess your dog’s personality and play style, then introduce them to a play group at their own pace.'],
      ['Is there a temperament test for daycare?', 'No formal test. We introduce new dogs slowly, on leash first with a dog we know, then gradually add more friends. Dogs who prefer not to play in groups get their own outdoor area and lots of human love.'],
      ['Do you board cats?', 'Yes! Cats stay in two-level Cat Condos in a separate room away from the dogs. We can also board small caged animals.'],
      ['What about canine cough?', 'We require the Bordetella vaccine and follow strict cleaning protocols, but vaccinated dogs can still catch canine cough, much like a cold. Please keep sick pets home, and tell us if your dog is diagnosed after a stay. If a dog shows symptoms in our care, we isolate them and call you.'],
    ];
    $app.innerHTML = `
      <div style="max-width:780px;margin:0 auto">
        <div class="eyebrow">FAQ</div>
        <h1>Got questions? We’ve got answers.</h1>
        <div class="card faq" style="margin-top:16px">
          ${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}
        </div>
        <p class="muted" style="margin-top:16px">Still have questions? Call <a href="${telHref(s.phone)}">${esc(s.phone)}</a> or email <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>.</p>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Booking form
  // ---------------------------------------------------------------------------
  function petBlock(i, pet = {}) {
    const spa = pet.spa || {};
    return `
      <div class="dog-block" data-pet="${i}">
        ${i > 0 ? '<button type="button" class="btn btn-ghost btn-small remove-pet">Remove</button>' : ''}
        <h3 class="pet-title">Pet ${i + 1}</h3>
        <div class="form-row">
          <div class="field"><label>Name *</label><input name="petName" value="${esc(pet.name)}"></div>
          <div class="field"><label>Breed</label><input name="petBreed" value="${esc(pet.breed)}"></div>
          <div class="field"><label>Age</label><input name="petAge" placeholder="e.g. 3 years" value="${esc(pet.age)}"></div>
          <div class="field"><label>Weight (lbs)</label><input name="petWeight" type="number" min="0" value="${esc(pet.weight)}"></div>
        </div>
        <div class="form-row" style="margin-top:10px">
          <div class="field"><label>Sex</label>
            <select name="petSex"><option value="">—</option><option value="male" ${pet.sex === 'male' ? 'selected' : ''}>Male</option><option value="female" ${pet.sex === 'female' ? 'selected' : ''}>Female</option></select></div>
          <div class="field"><label>Spayed / neutered?</label>
            <select name="petFixed"><option value="yes" ${pet.fixed !== false ? 'selected' : ''}>Yes</option><option value="no" ${pet.fixed === false ? 'selected' : ''}>No</option></select></div>
          <div class="field dog-only"><label>Coat</label>
            <select name="petCoat"><option value="short" ${pet.coat !== 'long' ? 'selected' : ''}>Short hair</option><option value="long" ${pet.coat === 'long' ? 'selected' : ''}>Long hair</option></select></div>
        </div>
        <div class="form-row" style="margin-top:10px">
          <div class="field"><label>Feeding, health &amp; behavior notes</label>
            <textarea name="petNotes" placeholder="Feeding times & amounts, allergies, gets along with other dogs?">${esc(pet.notes)}</textarea></div>
          <div class="field"><label>Medications</label>
            <textarea name="petMeds" placeholder="Name, purpose, dosage and instructions">${esc(pet.meds)}</textarea></div>
        </div>
        <div class="dog-only" style="margin-top:10px">
          <label>Spa add-ons <span class="hint">(done before pick-up)</span></label>
          <div class="spa-opts">
            <label class="checkbox"><input type="checkbox" name="spaBath" ${spa.bath ? 'checked' : ''}> Bath</label>
            <label class="checkbox"><input type="checkbox" name="spaNails" ${spa.nails ? 'checked' : ''}> Nail trim</label>
            <label class="checkbox"><input type="checkbox" name="spaEars" ${spa.ears ? 'checked' : ''}> Ear cleaning</label>
            <label class="checkbox"><input type="checkbox" name="spaGlands" ${spa.glands ? 'checked' : ''}> Anal glands (needs bath)</label>
            <label class="checkbox heat-opt"><input type="checkbox" name="petHeat" ${pet.inHeat ? 'checked' : ''}> In heat</label>
          </div>
        </div>
        <label class="checkbox" style="margin-top:12px"><input type="checkbox" name="petVacc" ${pet.vaccinated ? 'checked' : ''}> <span class="vacc-label">Vaccinations are current (Distemper, Rabies, Bordetella) and I can provide proof from my vet *</span></label>
      </div>`;
  }

  function renderBook(params) {
    const s = getSettings();
    const t = todayStr();
    const initial = params.get('service') || 'boarding';
    $app.innerHTML = `
      <h1>Book a stay</h1>
      <p class="muted">Send us a request and we’ll confirm by text or phone. Already a client? You can also use our <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a>.</p>
      <div class="book-layout">
        <form id="book-form" class="stack" novalidate>
          <fieldset>
            <legend>Service</legend>
            <div class="form-row">
              <div class="field">
                <label for="service">Service *</label>
                <select id="service" name="service">
                  <option value="boarding">Dog boarding (overnight)</option>
                  <option value="daycare">Doggie daycare</option>
                  <option value="cat">Cat boarding (overnight)</option>
                </select>
              </div>
              <div class="field stay-only"><label for="suite">Suite *</label>
                <select id="suite" name="suite">
                  ${s.suites.filter(x => x.species === 'dog').map(x => `<option value="${x.id}">${esc(x.name)} (${esc(x.short.toLowerCase())}), from ${fmtMoney(x.rates[0])}</option>`).join('')}
                </select></div>
              <div class="field daycare-only"><label for="daycareType">Day length *</label>
                <select id="daycareType" name="daycareType">
                  <option value="full">Full day, 5+ hours (${fmtMoney(s.daycare.full)})</option>
                  <option value="half">Half day, under 5 hours (${fmtMoney(s.daycare.half)})</option>
                </select></div>
            </div>
            <div class="form-row" style="margin-top:12px">
              <div class="field"><label for="start" id="start-label">Drop-off date *</label><input type="date" id="start" name="start" min="${t}"></div>
              <div class="field"><label for="end" id="end-label">Pick-up date *</label><input type="date" id="end" name="end" min="${t}"></div>
            </div>
            <div id="availability" class="stack" style="margin-top:12px"></div>
          </fieldset>

          <fieldset>
            <legend id="pets-legend">Your dogs</legend>
            <div id="pets">${petBlock(0)}</div>
            <button type="button" id="add-pet" class="btn btn-ghost btn-small" style="margin-top:12px">+ Add another pet</button>
            <label class="checkbox share-opt" style="margin-top:14px"><input type="checkbox" name="share" checked> My pets will share one suite</label>
          </fieldset>

          <fieldset>
            <legend>Extras</legend>
            <div class="form-row">
              <div class="field"><label for="shuttleType">Pet shuttle</label>
                <select id="shuttleType" name="shuttleType">
                  <option value="none">No thanks, I’ll drop off &amp; pick up</option>
                  <option value="to">One way: pick up from my home</option>
                  <option value="from">One way: drop off at my home</option>
                  <option value="round">Round trip</option>
                </select></div>
              <div class="field shuttle-only"><label for="shuttleDistance">Distance from us</label>
                <select id="shuttleDistance" name="shuttleDistance">
                  <option value="10">Within 10 miles</option>
                  <option value="15">10–15 miles</option>
                  <option value="far">More than 15 miles</option>
                </select></div>
            </div>
            <label class="checkbox" style="margin-top:12px"><input type="checkbox" name="houseFood"> Please use your in-house food (${fmtMoney(s.foodPerCup)}/cup)</label>
          </fieldset>

          <fieldset>
            <legend>Your details</legend>
            <div class="form-row">
              <div class="field"><label for="ownerName">Full name *</label><input id="ownerName" name="ownerName" autocomplete="name"></div>
              <div class="field"><label for="phone">Mobile phone *</label><input id="phone" name="phone" type="tel" autocomplete="tel"></div>
              <div class="field"><label for="email">Email *</label><input id="email" name="email" type="email" autocomplete="email"></div>
            </div>
            <div class="form-row" style="margin-top:12px">
              <div class="field"><label for="emergency">Emergency contact</label><input id="emergency" name="emergency" placeholder="Name & phone"></div>
              <div class="field"><label for="vet">Veterinarian</label><input id="vet" name="vet" placeholder="Clinic & phone"></div>
              <div class="field shuttle-only"><label for="ownerAddress">Pick-up / drop-off address</label><input id="ownerAddress" name="ownerAddress" autocomplete="street-address"></div>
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
    const petsEl = document.getElementById('pets');
    form.service.value = ['boarding', 'daycare', 'cat'].includes(initial) ? initial : 'boarding';

    function readForm() {
      const fd = new FormData(form);
      const service = fd.get('service');
      const pets = [...petsEl.querySelectorAll('.dog-block')].map(el => {
        const v = n => el.querySelector(`[name=${n}]`);
        return {
          name: v('petName').value.trim(), breed: v('petBreed').value.trim(), age: v('petAge').value.trim(),
          weight: v('petWeight').value.trim(), sex: v('petSex').value, fixed: v('petFixed').value === 'yes',
          coat: v('petCoat').value, notes: v('petNotes').value.trim(), meds: v('petMeds').value.trim(),
          vaccinated: v('petVacc').checked,
          inHeat: service !== 'cat' && v('petSex').value === 'female' && v('petHeat').checked,
          spa: service === 'cat' ? {} : { bath: v('spaBath').checked, nails: v('spaNails').checked, ears: v('spaEars').checked, glands: v('spaGlands').checked },
        };
      });
      return {
        service,
        suite: service === 'cat' ? 'cat' : service === 'boarding' ? fd.get('suite') : null,
        daycareType: fd.get('daycareType'),
        share: service !== 'daycare' && !!fd.get('share'),
        start: fd.get('start'),
        end: service === 'daycare' && !fd.get('end') ? fd.get('start') : fd.get('end'),
        pets,
        shuttle: { type: fd.get('shuttleType'), distance: fd.get('shuttleDistance') },
        houseFood: !!fd.get('houseFood'),
        owner: {
          name: fd.get('ownerName').trim(), phone: fd.get('phone').trim(), email: fd.get('email').trim(),
          emergency: fd.get('emergency').trim(), vet: fd.get('vet').trim(), address: fd.get('ownerAddress').trim(),
        },
        notes: fd.get('notes').trim(),
      };
    }

    const show = (sel, on) => form.querySelectorAll(sel).forEach(el => { el.style.display = on ? '' : 'none'; });

    function update() {
      const b = readForm();
      const stay = isStay(b);
      const cat = b.service === 'cat';
      form.classList.toggle('form-species-cat', cat);
      show('.stay-only', b.service === 'boarding');
      show('.daycare-only', b.service === 'daycare');
      show('.share-opt', stay && b.pets.length > 1);
      show('.shuttle-only', b.shuttle.type !== 'none');
      petsEl.querySelectorAll('.dog-block').forEach(el => {
        el.querySelector('.heat-opt').style.display = el.querySelector('[name=petSex]').value === 'female' ? '' : 'none';
        el.querySelector('.vacc-label').textContent = cat
          ? 'Vaccinations are current and I can provide proof from my vet *'
          : 'Vaccinations are current (Distemper, Rabies, Bordetella) and I can provide proof from my vet *';
      });
      document.getElementById('pets-legend').textContent = cat ? 'Your cats' : 'Your dogs';
      document.getElementById('start-label').textContent = stay ? 'Drop-off date *' : 'First day *';
      document.getElementById('end-label').textContent = stay ? 'Pick-up date *' : 'Last day (optional)';
      if (b.start) document.getElementById('end').min = stay ? addDays(b.start, 1) : b.start;
      renumber();

      // Availability + hours
      const av = document.getElementById('availability');
      const dates = billedDates(b);
      const msgs = [];
      if (b.start && b.end && !dates.length) {
        msgs.push(`<div class="notice notice-bad">${stay ? 'Pick-up must be after drop-off.' : 'Daycare is open Monday–Friday. Please pick a weekday.'}</div>`);
      } else if (dates.length) {
        const clash = capacityProblem(b, s);
        msgs.push(clash
          ? `<div class="notice notice-warn">We’re nearly full around ${fmtDate(clash)}. Send your request anyway and we’ll do our best or add you to the waitlist.</div>`
          : `<div class="notice notice-ok">✓ Good news, it looks like we have space for those dates.</div>`);
        if (stay && dates.some(d => isHighSeason(d, s))) msgs.push(`<div class="notice notice-info">Some nights fall in our high-volume holiday season, so holiday rates apply.</div>`);
        msgs.push(`<div class="notice notice-info">${hoursNotes(b).join('<br>')}</div>`);
        if (b.shuttle.type !== 'none' && (isWeekend(b.start) || isWeekend(b.end))) msgs.push(`<div class="notice notice-warn">The pet shuttle runs Monday–Friday only.</div>`);
      }
      if (b.service === 'daycare' && b.pets.some(p => !p.fixed)) msgs.push(`<div class="notice notice-warn">Dogs over 8 months old must be spayed or neutered to attend daycare.</div>`);
      if (b.service === 'boarding') {
        const suite = getSuite(s, b.suite);
        if (b.share && b.pets.length > 1 && suite.rates[b.pets.length - 1] == null) msgs.push(`<div class="notice notice-bad">The ${esc(suite.name)} fits up to ${suite.rates.filter(r => r != null).length} dogs sharing. Choose a bigger suite or separate suites.</div>`);
      }
      if (cat && b.share && b.pets.length > 2) msgs.push(`<div class="notice notice-bad">Up to 2 cats can share a Cat Condo. Untick “share one suite” for more.</div>`);
      av.innerHTML = msgs.join('');

      // Summary
      const sum = document.getElementById('summary');
      if (dates.length) {
        const q = quote(b, s);
        sum.innerHTML = `
          <h2>Estimate</h2>
          <p class="small muted">${serviceName(b)} · ${fmtDate(b.start)}${b.end !== b.start ? ` → ${fmtDate(b.end)}` : ''}</p>
          <table>${q.lines.map(l => `<tr><td>${esc(l.label)}</td><td>${fmtMoney(l.amount)}</td></tr>`).join('')}
            <tr class="total"><td>Estimated total</td><td>${fmtMoney(q.total)}</td></tr></table>
          ${q.notes.length ? `<ul class="small muted" style="padding-left:18px;margin:12px 0 0">${q.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
          <p class="small muted" style="margin-top:12px">Final price confirmed by our team when we approve your request.</p>`;
      } else {
        sum.innerHTML = `<h2>Estimate</h2><p class="muted small">Choose your dates to see a price estimate.</p>`;
      }
    }

    function renumber() {
      const word = form.service.value === 'cat' ? 'Cat' : 'Dog';
      petsEl.querySelectorAll('.dog-block').forEach((el, i) => { el.dataset.pet = i; el.querySelector('.pet-title').textContent = `${word} ${i + 1}`; });
    }

    document.getElementById('add-pet').addEventListener('click', () => {
      petsEl.insertAdjacentHTML('beforeend', petBlock(petsEl.querySelectorAll('.dog-block').length));
      update();
    });
    petsEl.addEventListener('click', e => {
      if (e.target.classList.contains('remove-pet')) { e.target.closest('.dog-block').remove(); update(); }
    });
    petsEl.addEventListener('change', e => {
      // Anal gland expression requires a bath.
      if (e.target.name === 'spaGlands' && e.target.checked) e.target.closest('.dog-block').querySelector('[name=spaBath]').checked = true;
      if (e.target.name === 'spaBath' && !e.target.checked) e.target.closest('.dog-block').querySelector('[name=spaGlands]').checked = false;
    });
    form.addEventListener('input', update);
    form.addEventListener('change', update);

    form.addEventListener('submit', e => {
      e.preventDefault();
      const b = readForm();
      const errEl = document.getElementById('form-error');
      const errors = [];
      const dates = billedDates(b);
      if (!b.start || !dates.length) errors.push(isStay(b) ? 'Please choose a drop-off and pick-up date.' : 'Please choose a weekday for daycare.');
      if (b.start && b.start < todayStr()) errors.push('Dates can’t be in the past.');
      if (b.pets.some(p => !p.name)) errors.push('Please give each pet a name.');
      if (b.pets.some(p => !p.vaccinated)) errors.push('All pets must be current on vaccinations, with proof from your vet.');
      if (b.pets.some(p => p.spa && p.spa.bath && !Number(p.weight))) errors.push('Please add a weight for each pet getting a bath, so we can price it.');
      if (isStay(b) && b.share && b.pets.length > 1) {
        const suite = getSuite(s, b.suite);
        if (suite.rates[b.pets.length - 1] == null) errors.push(`Too many pets to share a ${suite.name}. Choose separate suites or a bigger suite.`);
      }
      if (b.shuttle.type !== 'none' && !b.owner.address) errors.push('Please add your address for the pet shuttle.');
      if (!b.owner.name || !b.owner.phone || !b.owner.email) errors.push('Please fill in your name, phone and email.');
      else if (!/^\S+@\S+\.\S+$/.test(b.owner.email)) errors.push('Please enter a valid email address.');
      if (errors.length) {
        errEl.innerHTML = `<div class="notice notice-bad">${errors.map(esc).join('<br>')}</div>`;
        errEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const booking = { ...b, id: newId(), status: 'pending', total: quote(b, s).total, paid: false, staffNotes: '', createdAt: new Date().toISOString() };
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
    const s = getSettings();
    $app.innerHTML = `
      <div class="card" style="max-width:640px;margin:20px auto;text-align:center">
        <img src="assets/icon.png" alt="" style="width:72px">
        <h1>Request received!</h1>
        <p>Thanks, ${esc(b.owner.name.split(' ')[0])}. All requests are reviewed by our team, and we’ll text or call to confirm ${esc(petNames(b))}’s ${b.service === 'daycare' ? 'daycare' : 'stay'}.</p>
        <p class="muted">Your reference number is</p>
        <p style="font-size:1.8rem;font-weight:700;letter-spacing:.05em">${esc(b.id)}</p>
        <p class="muted small">${serviceName(b)} · ${fmtDate(b.start)}${b.end !== b.start ? ` → ${fmtDate(b.end)}` : ''} · Estimated ${fmtMoney(b.total)}</p>
        <div class="notice notice-info" style="text-align:left;margin:16px 0">
          <strong>New to The Pampered Paw?</strong> Please create your profile, sign waivers and upload shot records in our
          <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a> before your visit.
        </div>
        <div class="btn-row" style="justify-content:center">
          <a class="btn btn-ghost" href="#/status/${esc(b.id)}">Check status</a>
          <a class="btn" href="#/">Back to home</a>
        </div>
      </div>`;
  }

  function renderStatus(id) {
    const b = id ? getBooking(id.toUpperCase()) : null;
    const msg = b && ({
      pending: 'We’ve received your request and will confirm soon.',
      confirmed: 'You’re all set! See you at drop-off.',
      'checked-in': 'Your pet is with us and having a great time.',
      'checked-out': 'Thanks for staying with us!',
      cancelled: 'This booking was cancelled.',
    }[b.status]);
    $app.innerHTML = `
      <div style="max-width:560px;margin:0 auto" class="stack">
        <h1>Check my booking</h1>
        <form id="status-form" class="card stack">
          <div class="field"><label for="ref">Booking reference</label><input id="ref" placeholder="PP-XXXXXX" value="${esc(id || '')}"></div>
          <button class="btn" type="submit">Look up</button>
        </form>
        ${id && !b ? '<div class="notice notice-bad">We couldn’t find a booking with that reference.</div>' : ''}
        ${b ? `<div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">${esc(b.id)}</h2>${badge(b.status)}</div>
            <p class="muted">${msg}</p>
            <dl class="detail-grid">
              <dt>Pets</dt><dd>${esc(petNames(b))}</dd>
              <dt>Service</dt><dd>${serviceName(b)}</dd>
              <dt>Dates</dt><dd>${fmtDate(b.start)}${b.end !== b.start ? ` → ${fmtDate(b.end)}` : ''}</dd>
              <dt>Total</dt><dd>${fmtMoney(b.total)}</dd>
            </dl></div>` : ''}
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
    const tabs = [['today', 'Today'], ['bookings', `Bookings${pending ? ` (${pending} new)` : ''}`], ['calendar', 'Calendar'], ['settings', 'Settings']];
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
          <input id="pin" type="password" inputmode="numeric" autocomplete="current-password" autofocus>
          <span class="hint">Default PIN is 1234. Change it in Settings.</span>
        </div>
        <div id="login-err"></div>
        <button class="btn" type="submit">Log in</button>
      </form>`;
    document.getElementById('login').addEventListener('submit', e => {
      e.preventDefault();
      if (document.getElementById('pin').value === getSettings().staffPin) { sessionStorage.setItem(KEYS.session, '1'); route(); }
      else document.getElementById('login-err').innerHTML = '<div class="notice notice-bad">Incorrect PIN.</div>';
    });
  }

  function serviceShort(b, s) {
    if (b.service === 'daycare') return `Daycare (${b.daycareType === 'half' ? 'half' : 'full'})`;
    const suite = getSuite(s, b.suite);
    return suite ? suite.name : serviceName(b);
  }
  function bookingRow(b, s) {
    return `<tr class="clickable" data-id="${esc(b.id)}">
      <td><strong>${esc(petNames(b))}</strong><br><span class="small muted">${esc(b.owner.name)}</span></td>
      <td class="small">${esc(serviceShort(b, s))}</td>
      <td class="small">${fmtDate(b.start)}${b.end !== b.start ? `<br>→ ${fmtDate(b.end)}` : ''}</td>
      <td>${fmtMoney(b.total)}${b.paid ? ' <span class="small" title="Paid">✅</span>' : ''}</td>
      <td>${badge(b.status)}</td>
    </tr>`;
  }
  function bookingTable(list, empty) {
    if (!list.length) return `<p class="muted">${empty}</p>`;
    const s = getSettings();
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th>Pets / Owner</th><th>Service</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${list.map(b => bookingRow(b, s)).join('')}</tbody></table></div>`;
  }
  function wireRows() {
    $app.querySelectorAll('tr.clickable').forEach(tr => tr.addEventListener('click', () => { location.hash = `#/staff/booking/${tr.dataset.id}`; }));
  }

  function careFlags(b, p) {
    const f = [];
    if (p.meds) f.push(`💊 <strong>${esc(p.meds)}</strong>`);
    if (p.inHeat) f.push('🔴 In heat, keep separate');
    if (p.fixed === false && b.service !== 'cat') f.push('⚠️ Not spayed/neutered');
    const spa = p.spa || {};
    const spaList = [spa.bath && 'bath', spa.nails && 'nails', spa.ears && 'ears', spa.glands && 'glands'].filter(Boolean);
    if (spaList.length) f.push(`🛁 Spa before pick-up: ${spaList.join(', ')}`);
    if (b.houseFood) f.push('🥣 In-house food');
    if (b.shuttle && b.shuttle.type !== 'none') f.push(`🚐 Shuttle: ${shuttleLabel(b.shuttle.type)}`);
    return f;
  }
  const shuttleLabel = t => ({ to: 'pick up from home', from: 'drop off at home', round: 'round trip' }[t] || 'none');

  function renderToday() {
    const s = getSettings();
    const t = todayStr();
    const all = getBookings();
    const arrivals = all.filter(b => b.start === t && b.status === 'confirmed');
    const departures = all.filter(b => b.status === 'checked-in' && b.end <= t);
    const inHouse = all.filter(b => b.status === 'checked-in');
    const pending = all.filter(b => b.status === 'pending').sort((a, b) => a.start.localeCompare(b.start));
    const dogSuites = s.suites.filter(x => x.species === 'dog');
    const suitesUsed = dogSuites.reduce((n, x) => n + suiteOccupancy(x.id, t), 0);
    const suitesTotal = dogSuites.reduce((n, x) => n + Number(x.count), 0);
    const petsIn = inHouse.reduce((n, b) => n + b.pets.length, 0);
    const daycareToday = daycareOccupancy(t);
    const active = all.filter(b => ['confirmed', 'checked-in'].includes(b.status) && b.shuttle && b.shuttle.type !== 'none');
    const runs = [];
    active.forEach(b => {
      const pickupDay = b.service === 'daycare' ? occupiesDate(b, t) : b.start === t;
      const dropDay = b.service === 'daycare' ? occupiesDate(b, t) : b.end === t;
      if (pickupDay && ['to', 'round'].includes(b.shuttle.type)) runs.push({ b, kind: 'Pick up (morning)' });
      if (dropDay && ['from', 'round'].includes(b.shuttle.type)) runs.push({ b, kind: 'Drop off (afternoon)' });
    });

    const actionList = (list, action, label, empty) => list.length ? `<ul class="list-plain">${list.map(b => `
      <li><div><a href="#/staff/booking/${esc(b.id)}"><strong>${esc(petNames(b))}</strong></a>
        <div class="small muted">${esc(serviceShort(b, s))} · ${esc(b.owner.name)} · ${esc(b.owner.phone)}${b.end < t && action === 'checked-out' ? ' · <span style="color:var(--bad)">overdue</span>' : ''}</div></div>
        <button class="btn btn-small" data-act="${action}" data-id="${esc(b.id)}">${label}</button></li>`).join('')}</ul>`
      : `<p class="muted small">${empty}</p>`;

    staffShell('today', `
      <h1>${fmtDate(t, { weekday: 'long', month: 'long', year: 'numeric' })}${isHighSeason(t, s) ? ' <span class="pill">High season</span>' : ''}</h1>
      <div class="grid grid-3" style="margin-bottom:20px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
        <div class="card stat"><div class="num">${petsIn}</div><div class="label">Pets checked in</div></div>
        <div class="card stat"><div class="num">${suitesUsed} / ${suitesTotal}</div><div class="label">Dog suites booked tonight</div></div>
        <div class="card stat"><div class="num">${daycareToday} / ${s.daycare.capacity}</div><div class="label">Daycare dogs today</div></div>
        <div class="card stat"><div class="num">${pending.length}</div><div class="label">Requests awaiting reply</div></div>
      </div>
      <div class="grid grid-2">
        <div class="card"><h2>🚪 Arriving today</h2>${actionList(arrivals, 'checked-in', 'Check in', 'No arrivals scheduled.')}</div>
        <div class="card"><h2>👋 Going home</h2>${actionList(departures, 'checked-out', 'Check out', 'No departures scheduled.')}</div>
      </div>
      ${runs.length ? `<div class="card section"><h2>🚐 Shuttle runs</h2><ul class="list-plain">${runs.map(r => `<li><div><strong>${esc(petNames(r.b))}</strong> · ${r.kind}<div class="small muted">${esc(r.b.owner.address || 'No address given')} · ${esc(r.b.owner.phone)}</div></div></li>`).join('')}</ul></div>` : ''}
      <div class="card section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h2 style="margin:0">🐾 Pets in our care</h2>
          <button class="btn btn-ghost btn-small no-print" onclick="window.print()">Print care sheet</button>
        </div>
        ${inHouse.length ? `<div class="table-wrap"><table class="data" style="margin-top:12px">
          <thead><tr><th>Pet</th><th>Where</th><th>Owner</th><th>Going home</th><th>Care notes</th></tr></thead>
          <tbody>${inHouse.flatMap(b => b.pets.map(p => `<tr>
            <td><strong>${esc(p.name)}</strong><br><span class="small muted">${esc([p.breed, p.age, p.weight && p.weight + ' lbs'].filter(Boolean).join(' · '))}</span></td>
            <td class="small">${esc(serviceShort(b, s))}</td>
            <td class="small">${esc(b.owner.name)}<br>${esc(b.owner.phone)}</td>
            <td class="small">${fmtDate(b.end)}</td>
            <td class="small">${esc(p.notes) || '<span class="muted">—</span>'}${careFlags(b, p).map(f => `<br>${f}`).join('')}</td>
          </tr>`)).join('')}</tbody></table></div>` : '<p class="muted small" style="margin-top:12px">No pets checked in right now.</p>'}
      </div>
      ${pending.length ? `<div class="card section"><h2>📬 New requests</h2>${bookingTable(pending, '')}</div>` : ''}`);

    $app.querySelectorAll('button[data-act]').forEach(btn => btn.addEventListener('click', () => {
      updateBooking(btn.dataset.id, { status: btn.dataset.act });
      toast(btn.dataset.act === 'checked-in' ? 'Checked in 🐕' : 'Checked out 👋');
      renderToday();
    }));
    wireRows();
  }

  function renderBookingsList() {
    const q = sessionStorage.getItem('pp.filter.q') || '';
    const st = sessionStorage.getItem('pp.filter.status') || 'upcoming';
    staffShell('bookings', `
      <div class="toolbar no-print">
        <input id="q" type="search" placeholder="Search pet, owner, phone, ref…" value="${esc(q)}">
        <select id="st">
          ${[['upcoming', 'Upcoming & current'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['checked-in', 'Checked in'], ['checked-out', 'Checked out'], ['cancelled', 'Cancelled'], ['all', 'All']]
            .map(([v, l]) => `<option value="${v}" ${v === st ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <span style="flex:1"></span>
        <button id="export" class="btn btn-ghost btn-small">Export CSV</button>
        <a href="#/book" class="btn btn-small">+ New booking</a>
      </div>
      <div class="card" id="results"></div>`);
    function draw() {
      const qv = document.getElementById('q').value.trim().toLowerCase();
      const sv = document.getElementById('st').value;
      sessionStorage.setItem('pp.filter.q', qv);
      sessionStorage.setItem('pp.filter.status', sv);
      let list = getBookings();
      if (sv === 'upcoming') list = list.filter(b => ['pending', 'confirmed', 'checked-in'].includes(b.status));
      else if (sv !== 'all') list = list.filter(b => b.status === sv);
      if (qv) list = list.filter(b => [b.id, b.owner.name, b.owner.phone, b.owner.email, ...b.pets.map(p => p.name)].join(' ').toLowerCase().includes(qv));
      const desc = ['checked-out', 'cancelled', 'all'].includes(sv);
      list.sort((a, b) => desc ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start));
      document.getElementById('results').innerHTML = bookingTable(list, 'No bookings match.');
      wireRows();
    }
    document.getElementById('q').addEventListener('input', draw);
    document.getElementById('st').addEventListener('change', draw);
    document.getElementById('export').addEventListener('click', exportCsv);
    draw();
  }

  function exportCsv() {
    const s = getSettings();
    const rows = [['Reference', 'Status', 'Service', 'Suite/Type', 'Start', 'End', 'Pets', 'Owner', 'Phone', 'Email', 'Shuttle', 'Total', 'Paid', 'Created']];
    getBookings().forEach(b => rows.push([b.id, b.status, b.service, serviceShort(b, s), b.start, b.end, petNames(b), b.owner.name, b.owner.phone, b.owner.email, shuttleLabel(b.shuttle.type), b.total, b.paid ? 'yes' : 'no', b.createdAt]));
    const csv = rows.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n');
    download(new Blob([csv], { type: 'text/csv' }), `bookings-${todayStr()}.csv`);
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function renderBookingDetail(id) {
    const b = getBooking(id);
    if (!b) return staffShell('bookings', '<div class="card"><p>Booking not found.</p></div>');
    const s = getSettings();
    const clash = !['checked-out', 'cancelled'].includes(b.status) && capacityProblem(b, s, b.id);
    const q = quote(b, s);
    const actions = {
      pending: [['confirmed', 'Approve booking', ''], ['cancelled', 'Decline', 'btn-danger']],
      confirmed: [['checked-in', 'Check in', ''], ['cancelled', 'Cancel booking', 'btn-danger']],
      'checked-in': [['checked-out', 'Check out', '']],
      'checked-out': [],
      cancelled: [['pending', 'Re-open', 'btn-ghost']],
    }[b.status] || [];
    const first = b.owner.name.split(' ')[0];
    const msg = `Hi ${first}, this is ${s.businessName}! ${petNames(b)}'s ${b.service === 'daycare' ? 'daycare' : 'stay'} on ${fmtDate(b.start)}${b.end !== b.start ? ` to ${fmtDate(b.end)}` : ''} is approved (ref ${b.id}). Estimated total ${fmtMoney(b.total)}. If you haven't already, please set up your profile and upload shot records at ${s.portalUrl}. See you soon!`;

    staffShell('bookings', `
      <p class="no-print"><a href="#/staff/bookings">← All bookings</a></p>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px">
        <h1 style="margin:0">${esc(petNames(b))} <span class="muted" style="font-weight:400;font-size:1rem">${esc(b.id)}</span></h1>
        ${badge(b.status)}
      </div>
      ${clash ? `<div class="notice notice-warn" style="margin-bottom:16px">⚠️ Approving this would put you over capacity on ${fmtDate(clash)}.</div>` : ''}
      <div class="btn-row no-print" style="margin-bottom:20px">
        ${actions.map(([st, l, cls]) => `<button class="btn ${cls}" data-status="${st}">${l}</button>`).join('')}
        <button class="btn btn-ghost" id="toggle-paid">${b.paid ? 'Mark as unpaid' : 'Mark as paid'}</button>
        <a class="btn btn-ghost" href="sms:${esc(b.owner.phone.replace(/[^\d+]/g, ''))}?&body=${encodeURIComponent(msg)}">Text owner</a>
        <a class="btn btn-ghost" href="mailto:${esc(b.owner.email)}?subject=${encodeURIComponent(`Your Pampered Paw booking ${b.id}`)}&body=${encodeURIComponent(msg)}">Email owner</a>
        <button class="btn btn-ghost" onclick="window.print()">Print</button>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <h2>Booking</h2>
          <dl class="detail-grid">
            <dt>Service</dt><dd>${serviceName(b)}${isStay(b) ? ` · ${esc(serviceShort(b, s))}${b.pets.length > 1 ? (b.share ? ' (sharing)' : ' (separate suites)') : ''}` : ` · ${b.daycareType === 'half' ? 'half day' : 'full day'}`}</dd>
            <dt>${isStay(b) ? 'Drop-off' : 'First day'}</dt><dd>${fmtDate(b.start, { year: 'numeric' })}</dd>
            <dt>${isStay(b) ? 'Pick-up' : 'Last day'}</dt><dd>${fmtDate(b.end, { year: 'numeric' })}</dd>
            <dt>Shuttle</dt><dd>${b.shuttle.type === 'none' ? '—' : `${shuttleLabel(b.shuttle.type)} (${b.shuttle.distance === 'far' ? '15+ mi, needs quote' : b.shuttle.distance === '15' ? '10–15 mi' : 'within 10 mi'})`}</dd>
            <dt>House food</dt><dd>${b.houseFood ? `Yes (${fmtMoney(s.foodPerCup)}/cup)` : 'No, owner brings food'}</dd>
            <dt>Requested</dt><dd class="small">${new Date(b.createdAt).toLocaleString()}</dd>
          </dl>
          <table class="price-table small" style="margin-top:14px">
            ${q.lines.map(l => `<tr><td>${esc(l.label)}</td><td class="num">${fmtMoney(l.amount)}</td></tr>`).join('')}
            <tr><td><strong>Total</strong></td><td class="num"><strong>${fmtMoney(b.total)}</strong> ${b.paid ? '<span class="badge badge-checked-in">paid</span>' : '<span class="badge badge-pending">unpaid</span>'}</td></tr>
          </table>
          ${q.notes.length ? `<p class="small muted" style="margin-top:8px">${q.notes.map(esc).join('<br>')}</p>` : ''}
        </div>
        <div class="card">
          <h2>Owner</h2>
          <dl class="detail-grid">
            <dt>Name</dt><dd>${esc(b.owner.name)}</dd>
            <dt>Phone</dt><dd><a href="${telHref(b.owner.phone)}">${esc(b.owner.phone)}</a></dd>
            <dt>Email</dt><dd><a href="mailto:${esc(b.owner.email)}">${esc(b.owner.email)}</a></dd>
            <dt>Address</dt><dd>${esc(b.owner.address) || '—'}</dd>
            <dt>Emergency</dt><dd>${esc(b.owner.emergency) || '—'}</dd>
            <dt>Vet</dt><dd>${esc(b.owner.vet) || '—'}</dd>
            <dt>Notes</dt><dd>${esc(b.notes) || '—'}</dd>
          </dl>
        </div>
      </div>
      <div class="card section">
        <h2>${speciesOf(b) === 'cat' ? 'Cats' : 'Dogs'}</h2>
        <div class="grid grid-2">
          ${b.pets.map(p => `<div>
            <h3>${esc(p.name)}</h3>
            <dl class="detail-grid">
              <dt>Breed</dt><dd>${esc(p.breed) || '—'}</dd>
              <dt>Age / weight</dt><dd>${esc(p.age) || '—'} · ${p.weight ? esc(p.weight) + ' lbs' : '—'}</dd>
              <dt>Sex</dt><dd>${esc(p.sex) || '—'}${p.fixed === false ? ' · <strong>not fixed</strong>' : ' · fixed'}</dd>
              <dt>Vaccinations</dt><dd>${p.vaccinated ? '✓ Owner confirmed; check proof' : '<span style="color:var(--bad)">Not confirmed</span>'}</dd>
              <dt>Notes</dt><dd>${esc(p.notes) || '—'}</dd>
              <dt>Care flags</dt><dd>${careFlags(b, p).join('<br>') || '—'}</dd>
            </dl></div>`).join('')}
        </div>
      </div>
      <div class="card section">
        <h2>Staff notes</h2>
        <textarea id="staff-notes" placeholder="Private notes, only staff can see these.">${esc(b.staffNotes)}</textarea>
        <div class="btn-row no-print" style="margin-top:10px;justify-content:space-between">
          <button class="btn btn-small" id="save-notes">Save notes</button>
          <button class="btn btn-small btn-ghost" id="delete" style="color:var(--bad)!important">Delete booking</button>
        </div>
      </div>`);

    $app.querySelectorAll('button[data-status]').forEach(btn => btn.addEventListener('click', () => {
      const st = btn.dataset.status;
      if (st === 'cancelled' && !confirm('Cancel this booking?')) return;
      updateBooking(b.id, { status: st });
      toast(`Booking ${st === 'confirmed' ? 'approved' : st.replace('-', ' ')}`);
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
    const month = /^\d{4}-\d{2}$/.test(monthStr || '') ? monthStr : t.slice(0, 7);
    const first = month + '-01';
    const gridStart = addDays(first, -dow(first));
    const y = +month.slice(0, 4), m = +month.slice(5, 7);
    const nextMonth = toStr(new Date(Date.UTC(y, m, 1))).slice(0, 7);
    const prevMonth = toStr(new Date(Date.UTC(y, m - 2, 1))).slice(0, 7);
    const title = toDate(first).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'long', year: 'numeric' });
    const dogSuites = s.suites.filter(x => x.species === 'dog');
    const suitesTotal = dogSuites.reduce((n, x) => n + Number(x.count), 0);

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(gridStart, i);
      const used = dogSuites.reduce((n, x) => n + suiteOccupancy(x.id, d), 0);
      const dc = daycareOccupancy(d);
      const pct = Math.min(100, Math.round(used / Math.max(suitesTotal, 1) * 100));
      const cls = pct >= 100 ? 'full' : pct >= 75 ? 'mid' : '';
      cells.push(`<div class="cal-day ${d.slice(0, 7) !== month ? 'other' : ''} ${d === t ? 'today' : ''}" data-date="${d}" ${isHighSeason(d, s) ? 'style="background:var(--brand-soft)"' : ''}>
        <div class="d">${+d.slice(8)}</div>
        <div><div class="occ">🛏 ${used}/${suitesTotal}${isWeekend(d) ? '' : `<br>☀️ ${dc}`}</div><div class="cal-bar ${cls}"><span style="width:${pct}%"></span></div></div>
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
          <p class="small muted" style="margin-top:10px">🛏 dog suites booked that night · ☀️ daycare dogs · blue days are high season. Counts approved and checked-in bookings.</p>
        </div>
        <div class="card" id="day-detail"></div>
      </div>`);
    if (window.matchMedia('(max-width: 860px)').matches) document.getElementById('cal-layout').style.gridTemplateColumns = '1fr';

    function showDay(d) {
      const all = getBookings().filter(b => b.status !== 'cancelled');
      const staying = all.filter(b => isStay(b) && occupiesDate(b, d));
      const daycare = all.filter(b => b.service === 'daycare' && occupiesDate(b, d));
      const arriving = all.filter(b => isStay(b) && b.start === d && ['confirmed', 'pending'].includes(b.status));
      const leaving = all.filter(b => isStay(b) && b.end === d && ['confirmed', 'checked-in'].includes(b.status));
      const li = list => list.length ? `<ul class="list-plain">${list.map(b => `<li><span><a href="#/staff/booking/${esc(b.id)}">${esc(petNames(b))}</a> <span class="small muted">${esc(serviceShort(b, s))}</span></span>${badge(b.status)}</li>`).join('')}</ul>` : '<p class="small muted">None.</p>';
      document.getElementById('day-detail').innerHTML = `
        <h2>${fmtDate(d)}</h2>
        <table class="price-table small">${s.suites.map(x => `<tr><td>${esc(x.name)}</td><td class="num">${suiteOccupancy(x.id, d)} / ${x.count}</td></tr>`).join('')}
          <tr><td>Daycare</td><td class="num">${isWeekend(d) ? 'closed' : `${daycareOccupancy(d)} / ${s.daycare.capacity}`}</td></tr></table>
        <h3 style="margin-top:14px">Boarding overnight</h3>${li(staying)}
        <h3 style="margin-top:14px">Daycare</h3>${li(daycare)}
        <h3 style="margin-top:14px">Arriving</h3><p class="small">${arriving.map(b => esc(petNames(b))).join(', ') || '<span class="muted">—</span>'}</p>
        <h3>Going home</h3><p class="small">${leaving.map(b => esc(petNames(b))).join(', ') || '<span class="muted">—</span>'}</p>`;
    }
    $app.querySelectorAll('.cal-day').forEach(el => el.addEventListener('click', () => showDay(el.dataset.date)));
    showDay(month === t.slice(0, 7) ? t : first);
  }

  function renderSettings() {
    const s = getSettings();
    const list = a => a.map(v => (v == null ? '' : v)).join(', ');
    const num = (name, val, label, extra = '') => `<div class="field"><label>${label}</label><input name="${name}" type="number" min="0" step="0.01" value="${esc(val)}" ${extra}></div>`;
    staffShell('settings', `
      <form id="settings" class="stack" style="max-width:860px">
        <fieldset>
          <legend>Business</legend>
          <div class="form-row">
            <div class="field"><label>Business name</label><input name="businessName" value="${esc(s.businessName)}"></div>
            <div class="field"><label>Phone</label><input name="phone" value="${esc(s.phone)}"></div>
            <div class="field"><label>Email</label><input name="email" value="${esc(s.email)}"></div>
          </div>
          <div class="form-row" style="margin-top:12px">
            <div class="field"><label>Address</label><input name="address" value="${esc(s.address)}"></div>
            <div class="field"><label>Instagram handle</label><input name="instagram" value="${esc(s.instagram)}"></div>
            <div class="field"><label>Customer portal URL</label><input name="portalUrl" value="${esc(s.portalUrl)}"></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Boarding suites</legend>
          <p class="hint" style="margin-top:0">Prices are per night for 1, 2, 3, 4 pets sharing, separated by commas. Leave a blank between commas if that many can’t share. <strong>Set how many of each suite you have</strong>; the defaults are guesses.</p>
          <div class="table-wrap"><table class="data">
            <thead><tr><th>Suite</th><th style="width:90px">How many</th><th>Regular rates</th><th>High-season rates</th></tr></thead>
            <tbody>${s.suites.map((x, i) => `<tr>
              <td><strong>${esc(x.name)}</strong></td>
              <td><input name="suite.${i}.count" type="number" min="0" value="${x.count}"></td>
              <td><input name="suite.${i}.rates" value="${esc(list(x.rates))}"></td>
              <td><input name="suite.${i}.high" value="${esc(list(x.high))}"></td></tr>`).join('')}</tbody></table></div>
        </fieldset>
        <fieldset>
          <legend>High-volume season</legend>
          <div class="field"><label>Date ranges, one per line: <code>YYYY-MM-DD to YYYY-MM-DD Name</code></label>
            <textarea name="highSeason" rows="6">${esc(s.highSeason.map(r => `${r.start} to ${r.end} ${r.label || ''}`.trim()).join('\n'))}</textarea></div>
        </fieldset>
        <fieldset>
          <legend>Daycare, spa &amp; extras</legend>
          <div class="form-row">
            ${num('daycare.full', s.daycare.full, 'Daycare full day ($)')}
            ${num('daycare.half', s.daycare.half, 'Daycare half day ($)')}
            ${num('daycare.capacity', s.daycare.capacity, 'Max daycare dogs / day', 'step="1"')}
            ${num('daycare.pack10', s.daycare.pack10, '10-day package ($)')}
            ${num('daycare.pack20', s.daycare.pack20, '20-day package ($)')}
          </div>
          <div class="form-row" style="margin-top:12px">
            ${s.baths.map((b, i) => `
              ${num(`bath.${i}.short`, b.short, `Bath ${b.upTo == null ? s.baths[i - 1].upTo + '+' : 'to ' + b.upTo} lbs, short ($)`)}
              ${num(`bath.${i}.long`, b.long, `Bath ${b.upTo == null ? s.baths[i - 1].upTo + '+' : 'to ' + b.upTo} lbs, long ($)`)}`).join('')}
          </div>
          <div class="form-row" style="margin-top:12px">
            ${num('spa.nails', s.spa.nails, 'Nail trim ($)')}
            ${num('spa.ears', s.spa.ears, 'Ear cleaning ($)')}
            ${num('spa.glands', s.spa.glands, 'Anal glands ($)')}
            ${num('spa.nailClub', s.spa.nailClub, 'Nail Club / year ($)')}
            ${num('heatFee', s.heatFee, 'In-heat fee / day ($)')}
            ${num('foodPerCup', s.foodPerCup, 'House food / cup ($)')}
          </div>
          <div class="form-row" style="margin-top:12px">
            ${num('shuttle.oneWay10', s.shuttle.oneWay10, 'Shuttle one way ≤10 mi ($)')}
            ${num('shuttle.oneWay15', s.shuttle.oneWay15, 'Shuttle one way 10–15 mi ($)')}
            ${num('shuttle.round10', s.shuttle.round10, 'Shuttle round trip ≤10 mi ($)')}
            ${num('shuttle.round15', s.shuttle.round15, 'Shuttle round trip 10–15 mi ($)')}
          </div>
          <p class="hint" style="margin-top:8px">Price changes apply to new bookings only.</p>
        </fieldset>
        <fieldset>
          <legend>Security</legend>
          <div class="field" style="max-width:240px"><label>Staff PIN</label><input name="staffPin" value="${esc(s.staffPin)}"></div>
        </fieldset>
        <div id="settings-err"></div>
        <button class="btn" type="submit">Save settings</button>
      </form>

      <div class="card section" style="max-width:860px">
        <h2>Data</h2>
        <p class="small muted">All bookings are saved in this browser on this device. Back them up regularly.</p>
        <div class="btn-row">
          <button class="btn btn-ghost btn-small" id="backup">Download backup</button>
          <label class="btn btn-ghost btn-small" style="cursor:pointer">Restore backup<input type="file" id="restore" accept="application/json" hidden></label>
          <button class="btn btn-ghost btn-small" id="demo">Load demo data</button>
          <button class="btn btn-ghost btn-small" id="reset-settings">Reset prices to website defaults</button>
          <button class="btn btn-ghost btn-small" id="wipe" style="color:var(--bad)!important">Erase all bookings</button>
        </div>
      </div>`);

    document.getElementById('settings').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const next = JSON.parse(JSON.stringify(s));
      const errors = [];
      const parseList = v => String(v).split(',').map(x => x.trim()).map(x => (x === '' ? null : Number(x)));
      for (const [k, raw] of fd.entries()) {
        const v = String(raw).trim();
        const parts = k.split('.');
        if (parts[0] === 'suite') {
          const suite = next.suites[+parts[1]];
          if (parts[2] === 'count') suite.count = Math.max(0, parseInt(v, 10) || 0);
          else {
            const l = parseList(v);
            if (l[0] == null || l.some(x => x != null && isNaN(x))) errors.push(`Check the ${parts[2] === 'high' ? 'high-season' : 'regular'} rates for ${suite.name}.`);
            else suite[parts[2]] = l;
          }
        } else if (parts[0] === 'bath') next.baths[+parts[1]][parts[2]] = Number(v) || 0;
        else if (parts.length === 2) next[parts[0]][parts[1]] = Number(v) || 0;
        else if (k === 'heatFee' || k === 'foodPerCup') next[k] = Number(v) || 0;
        else if (k === 'highSeason') {
          next.highSeason = [];
          v.split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
            const m = line.match(/^(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})\s*(.*)$/);
            if (!m || m[2] < m[1]) errors.push(`Couldn’t read high-season line: “${line}”`);
            else next.highSeason.push({ start: m[1], end: m[2], label: m[3] });
          });
        } else next[k] = v;
      }
      if (!next.staffPin) errors.push('The staff PIN can’t be empty.');
      if (errors.length) { document.getElementById('settings-err').innerHTML = `<div class="notice notice-bad">${errors.map(esc).join('<br>')}</div>`; return; }
      document.getElementById('settings-err').innerHTML = '';
      save(KEYS.settings, next);
      applyBranding();
      toast('Settings saved');
    });
    document.getElementById('backup').addEventListener('click', () => {
      const data = { exportedAt: new Date().toISOString(), settings: getSettings(), bookings: getBookings() };
      download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `pampered-paw-backup-${todayStr()}.json`);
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
      } catch (err) { alert('That file is not a valid backup.'); }
    });
    document.getElementById('demo').addEventListener('click', () => {
      if (getBookings().length && !confirm('Add demo bookings alongside your existing ones?')) return;
      saveBookings(getBookings().concat(demoBookings()));
      toast('Demo data added');
    });
    document.getElementById('reset-settings').addEventListener('click', () => {
      if (!confirm('Reset all prices, suites and business details to the website defaults? Your PIN will be reset to 1234.')) return;
      localStorage.removeItem(KEYS.settings);
      applyBranding();
      toast('Settings reset');
      renderSettings();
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
    const mk = (owner, pets, opts) => {
      const b = {
        id: newId(), status: opts.status, service: opts.service || 'boarding', suite: opts.suite || null,
        share: opts.share !== false, daycareType: opts.daycareType || 'full',
        start: addDays(t, opts.from), end: addDays(t, opts.to),
        owner: { name: owner[0], phone: owner[1], email: owner[2], emergency: '', vet: 'Ada Animal Hospital', address: owner[3] || '' },
        pets: pets.map(([name, breed, age, weight, sex, notes, extra]) => ({ name, breed, age, weight, sex, fixed: true, coat: 'short', notes, meds: '', vaccinated: true, inHeat: false, spa: {}, ...(extra || {}) })),
        shuttle: opts.shuttle || { type: 'none', distance: '10' }, houseFood: !!opts.houseFood,
        notes: '', staffNotes: '', paid: false, createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      };
      b.total = quote(b, s).total;
      return b;
    };
    return [
      mk(['Sarah Johnson', '580-555-0101', 'sarah@example.com'], [['Biscuit', 'Golden Retriever', '4 years', 70, 'male', '2 cups kibble twice a day. Loves fetch.', { coat: 'long', spa: { bath: true, nails: true } }]], { status: 'checked-in', suite: '4x6', from: -2, to: 2 }),
      mk(['Mike Chen', '580-555-0102', 'mike@example.com'], [['Luna', 'Border Collie', '2 years', 38, 'female', 'High energy, extra play please'], ['Pepper', 'Beagle', '6 years', 25, 'female', 'Grain-free food only']], { status: 'checked-in', suite: '4x4', from: -3, to: 0 }),
      mk(['Priya Patel', '580-555-0103', 'priya@example.com', '412 E Main St, Ada'], [['Max', 'French Bulldog', '3 years', 24, 'male', 'Anxious at night, bring his blanket', { meds: 'Trazodone 50mg with dinner (anxiety)' }]], { status: 'confirmed', suite: '2x3', from: 0, to: 5, shuttle: { type: 'to', distance: '10' } }),
      mk(['Tom Rivera', '580-555-0104', 'tom@example.com'], [['Daisy', 'Labradoodle', '1 year', 45, 'female', '']], { status: 'confirmed', service: 'daycare', from: 0, to: 0 }),
      mk(['Hannah Lee', '580-555-0107', 'hannah@example.com'], [['Mochi', 'Domestic Shorthair', '5 years', 10, 'female', 'Shy, likes high perches'], ['Sushi', 'Siamese', '3 years', 9, 'male', '']], { status: 'confirmed', service: 'cat', suite: 'cat', from: 1, to: 4 }),
      mk(['Emma Wilson', '580-555-0105', 'emma@example.com'], [['Rocky', 'German Shepherd', '5 years', 80, 'male', 'Not good with small dogs']], { status: 'pending', suite: '4x6', from: 7, to: 14 }),
      mk(['James Brown', '580-555-0106', 'james@example.com'], [['Coco', 'Cavalier King Charles', '8 years', 18, 'female', '', { meds: 'Heart medication with breakfast', spa: { bath: true } }]], { status: 'pending', suite: '4x4', from: 10, to: 12, houseFood: true }),
    ];
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  function applyBranding() {
    const s = getSettings();
    document.getElementById('site-footer').innerHTML = `
      <div class="footer-inner">
        <div>
          <img src="assets/logo-white.png" alt="${esc(s.businessName)} ${esc(s.subtitle)}">
          <p style="margin-top:12px;opacity:.9">${esc(s.tagline)}</p>
        </div>
        <div>
          <h4>Visit</h4>
          <p><a href="https://maps.google.com/?q=${encodeURIComponent(s.address)}" target="_blank" rel="noopener">${esc(s.address)}</a></p>
          <p><a href="${telHref(s.phone)}">${esc(s.phone)}</a></p>
          <p><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>
        </div>
        <div>
          <h4>Links</h4>
          <p><a href="#/services">Services &amp; rates</a></p>
          <p><a href="#/faq">FAQ</a> · <a href="#/status">Check my booking</a></p>
          <p><a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a></p>
          <p><a href="https://www.instagram.com/${esc(s.instagram)}/" target="_blank" rel="noopener">Instagram @${esc(s.instagram)}</a></p>
        </div>
      </div>
      <div class="footer-bottom">© ${new Date().getFullYear()} ${esc(s.businessName)} ${esc(s.subtitle)} · Ada, Oklahoma</div>`;
  }

  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const params = new URLSearchParams((query || '').split('#')[0]);
    const [page, a, b] = path.split('#')[0].split('/').filter(Boolean);
    if (!(page === 'services' && raw.includes('#'))) window.scrollTo(0, 0);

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
    if (page === 'services') return renderServices();
    if (page === 'faq') return renderFaq();
    if (page === 'book') return renderBook(params);
    if (page === 'booked' && a) return renderBooked(a);
    if (page === 'status') return renderStatus(a);
    renderNotFound();
  }

  window.addEventListener('hashchange', route);
  applyBranding();
  route();
})();
