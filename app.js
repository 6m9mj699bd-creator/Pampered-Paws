/* The Pampered Paw Pet Resort & Spa: website with a price estimator.
 * Single-page app with no server and no stored data. Bookings happen in the
 * business's existing Gingr Customer Portal (BUSINESS.portalUrl).
 * Services, prices and policies come from thepamperedpawada.com. To change a
 * price, edit BUSINESS below.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Business details, prices and policies (from the business website)
  // ---------------------------------------------------------------------------
  const BUSINESS = {
    businessName: 'The Pampered Paw',
    subtitle: 'Pet Resort & Spa',
    tagline: 'Overnight Boarding. Quality Grooming. Premier Doggie Daycare. Relaxing Spa.',
    phone: '580-279-2959',
    email: 'pamperedpawada@gmail.com',
    address: '10797 State Highway 99N, Ada, OK 74820',
    instagram: 'pamperedpaw_ada',
    portalUrl: 'https://thepamperedpawada.gingrapp.com',
    // Boarding suites. rates[i] = nightly price for (i+1) pets sharing one suite; null = not offered.
    // The website lists no high-season price for 4 dogs; 105 / 99 follow its +$3 pattern.
    suites: [
      { id: '4x6', name: '4x6 Dog Suite', short: 'Our biggest suite', species: 'dog', blurb: 'Our biggest and most comfortable suite. Suitable for any sized dog!', rates: [35, 57, 78, 102], high: [38, 60, 81, 105] },
      { id: '4x4', name: '4x4 Dog Suite', short: 'Standard suite', species: 'dog', blurb: 'Our standard suite. Comfortable, pleasant, and cozy for any sized dog!', rates: [32, 53, 73, 96], high: [35, 57, 76, 99] },
      { id: '2x3', name: '2x3 Crate Suite', short: 'The cozy suite', species: 'dog', blurb: 'Our small suite. Suitable for mid to small sized dogs.', rates: [29, 49, 69, null], high: [32, 53, 73, null] },
      { id: 'cat', name: 'Cat Condo', short: 'Lots of space', species: 'cat', blurb: 'A two-level spacious suite with plenty of room to jump around and sprawl out!', rates: [20, 38], high: [20, 38] },
    ],
    daycare: { full: 20, half: 15, pack10: 185, pack20: 340 },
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
  const getSettings = () => BUSINESS;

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
  function isHighSeason(date, s) { return s.highSeason.some(r => r.start <= date && date <= r.end); }
  function getSuite(s, id) { return s.suites.find(x => x.id === id); }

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
  const telHref = p => 'tel:' + String(p).replace(/[^\d+]/g, '');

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
            <a href="${esc(s.portalUrl)}" class="btn" target="_blank" rel="noopener">Book Today</a>
            <a href="#/estimate" class="btn btn-ghost">Get a price estimate</a>
          </div>
          <p class="small muted" style="margin-top:14px">Booking is through our Customer Portal, or call <a href="${telHref(s.phone)}">${esc(s.phone)}</a></p>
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
        <div class="btn-row"><a href="#/estimate?service=boarding" class="btn btn-small">Estimate a stay</a><a href="${esc(s.portalUrl)}" target="_blank" rel="noopener" class="btn btn-ghost btn-small">Book in the Customer Portal</a></div>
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
          <div class="btn-row"><a href="#/estimate?service=daycare" class="btn btn-small">Estimate daycare</a><a href="${esc(s.portalUrl)}" target="_blank" rel="noopener" class="btn btn-ghost btn-small">Book in the Customer Portal</a></div>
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
      ['How do I book boarding or daycare?', `Book online through our <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a>, call us, or stop by. You’ll need an account first: create one in the portal or in person. All requests must be approved; if we can’t take a request we’ll text or call you.`],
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
  function petBlock(i) {
    return `
      <div class="dog-block" data-pet="${i}">
        ${i > 0 ? '<button type="button" class="btn btn-ghost btn-small remove-pet">Remove</button>' : ''}
        <h3 class="pet-title">Pet ${i + 1}</h3>
        <div class="form-row">
          <div class="field"><label>Name <span class="hint">(optional)</span></label><input name="petName"></div>
          <div class="field dog-only"><label>Weight (lbs)</label><input name="petWeight" type="number" min="0"></div>
          <div class="field dog-only"><label>Coat</label>
            <select name="petCoat"><option value="short">Short hair</option><option value="long">Long hair</option></select></div>
          <div class="field dog-only"><label>Sex</label>
            <select name="petSex"><option value="">—</option><option value="male">Male</option><option value="female">Female</option></select></div>
          <div class="field dog-only daycare-only"><label>Spayed / neutered?</label>
            <select name="petFixed"><option value="yes">Yes</option><option value="no">No</option></select></div>
        </div>
        <div class="dog-only" style="margin-top:10px">
          <label>Spa add-ons <span class="hint">(done before pick-up)</span></label>
          <div class="spa-opts">
            <label class="checkbox"><input type="checkbox" name="spaBath"> Bath</label>
            <label class="checkbox"><input type="checkbox" name="spaNails"> Nail trim</label>
            <label class="checkbox"><input type="checkbox" name="spaEars"> Ear cleaning</label>
            <label class="checkbox"><input type="checkbox" name="spaGlands"> Anal glands (needs bath)</label>
            <label class="checkbox heat-opt"><input type="checkbox" name="petHeat"> In heat</label>
          </div>
        </div>
      </div>`;
  }

  function renderBook(params) {
    const s = getSettings();
    const t = todayStr();
    const initial = params.get('service') || 'boarding';
    $app.innerHTML = `
      <div class="eyebrow">Price estimator</div>
      <h1>What will my pet’s stay cost?</h1>
      <p class="muted">Pick a service, dates and extras to see an estimate. When you’re ready, book through our <a href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Customer Portal</a> or call <a href="${telHref(s.phone)}">${esc(s.phone)}</a>.</p>
      <div class="book-layout">
        <form id="book-form" class="stack" novalidate>
          <fieldset>
            <legend>Service</legend>
            <div class="form-row">
              <div class="field">
                <label for="service">Service</label>
                <select id="service" name="service">
                  <option value="boarding">Dog boarding (overnight)</option>
                  <option value="daycare">Doggie daycare</option>
                  <option value="cat">Cat boarding (overnight)</option>
                </select>
              </div>
              <div class="field stay-only"><label for="suite">Suite</label>
                <select id="suite" name="suite">
                  ${s.suites.filter(x => x.species === 'dog').map(x => `<option value="${x.id}">${esc(x.name)} (${esc(x.short.toLowerCase())}), from ${fmtMoney(x.rates[0])}</option>`).join('')}
                </select></div>
              <div class="field daycare-only"><label for="daycareType">Day length</label>
                <select id="daycareType" name="daycareType">
                  <option value="full">Full day, 5+ hours (${fmtMoney(s.daycare.full)})</option>
                  <option value="half">Half day, under 5 hours (${fmtMoney(s.daycare.half)})</option>
                </select></div>
            </div>
            <div class="form-row" style="margin-top:12px">
              <div class="field"><label for="start" id="start-label">Drop-off date</label><input type="date" id="start" name="start" min="${t}"></div>
              <div class="field"><label for="end" id="end-label">Pick-up date</label><input type="date" id="end" name="end" min="${t}"></div>
            </div>
            <div id="notices" class="stack" style="margin-top:12px"></div>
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
            <label class="checkbox" style="margin-top:12px"><input type="checkbox" name="houseFood"> Use The Pampered Paw’s in-house food (${fmtMoney(s.foodPerCup)}/cup)</label>
          </fieldset>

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
        const dog = service !== 'cat';
        return {
          name: v('petName').value.trim(), weight: v('petWeight').value.trim(), coat: v('petCoat').value,
          sex: v('petSex').value, fixed: v('petFixed').value === 'yes',
          inHeat: dog && v('petSex').value === 'female' && v('petHeat').checked,
          spa: dog ? { bath: v('spaBath').checked, nails: v('spaNails').checked, ears: v('spaEars').checked, glands: v('spaGlands').checked } : {},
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
      });
      document.getElementById('pets-legend').textContent = cat ? 'Your cats' : 'Your dogs';
      document.getElementById('start-label').textContent = stay ? 'Drop-off date' : 'First day';
      document.getElementById('end-label').textContent = stay ? 'Pick-up date' : 'Last day (optional)';
      if (b.start) document.getElementById('end').min = stay ? addDays(b.start, 1) : b.start;
      renumber();

      // Hours and policy reminders
      const av = document.getElementById('notices');
      const dates = billedDates(b);
      const msgs = [];
      if (b.start && b.end && !dates.length) {
        msgs.push(`<div class="notice notice-bad">${stay ? 'Pick-up must be after drop-off.' : 'Daycare is open Monday–Friday. Please pick a weekday.'}</div>`);
      } else if (dates.length) {
        if (stay && dates.some(d => isHighSeason(d, s))) msgs.push(`<div class="notice notice-info">Some nights fall in our high-volume holiday season, so holiday rates apply.</div>`);
        msgs.push(`<div class="notice notice-info">${hoursNotes(b).join('<br>')}</div>`);
        if (b.shuttle.type !== 'none' && (isWeekend(b.start) || isWeekend(b.end))) msgs.push(`<div class="notice notice-warn">The pet shuttle runs Monday–Friday only.</div>`);
      }
      if (b.service === 'daycare' && b.pets.some(p => !p.fixed)) msgs.push(`<div class="notice notice-warn">Dogs over 8 months old must be spayed or neutered to attend daycare.</div>`);
      if (b.service === 'boarding') {
        const suite = getSuite(s, b.suite);
        if (b.share && b.pets.length > 1 && suite.rates[b.pets.length - 1] == null) msgs.push(`<div class="notice notice-bad">The ${esc(suite.name)} fits up to ${suite.rates.filter(r => r != null).length} dogs sharing. Choose a bigger suite or separate suites.</div>`);
      }
      if (cat && b.share && b.pets.length > 2) msgs.push(`<div class="notice notice-bad">Up to 2 cats can share a Cat Condo. Untick “share one suite” to price separate condos.</div>`);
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
          <p class="small muted" style="margin-top:12px">This is an estimate. Your final price is confirmed when The Pampered Paw approves your booking.</p>
          ${bookButtons(s)}`;
      } else {
        sum.innerHTML = `<h2>Estimate</h2><p class="muted small">Choose your dates to see a price estimate.</p>${bookButtons(s)}`;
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

    form.addEventListener('submit', e => e.preventDefault());

    update();
  }

  function bookButtons(s) {
    return `
      <div class="stack" style="margin-top:16px">
        <a class="btn" style="width:100%" href="${esc(s.portalUrl)}" target="_blank" rel="noopener">Book in the Customer Portal</a>
        <a class="btn btn-ghost" style="width:100%" href="${telHref(s.phone)}">Call ${esc(s.phone)}</a>
      </div>
      <p class="small muted" style="margin-top:12px">New clients: create your profile, add your pets, sign waivers and upload shot records in the portal. All requests are approved by our team.</p>`;
  }

  function renderNotFound() {
    $app.innerHTML = `<div class="card" style="text-align:center"><h1>Page not found</h1><p><a href="#/">Go home</a></p></div>`;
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
          <p><a href="#/faq">FAQ</a> · <a href="#/estimate">Price estimator</a></p>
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
    const [page] = path.split('#')[0].split('/').filter(Boolean);
    if (!(page === 'services' && raw.includes('#'))) window.scrollTo(0, 0);

    if (!page) return renderHome();
    if (page === 'services') return renderServices();
    if (page === 'faq') return renderFaq();
    if (page === 'estimate' || page === 'book') return renderBook(params);
    renderNotFound();
  }

  window.addEventListener('hashchange', route);
  applyBranding();
  route();
})();
