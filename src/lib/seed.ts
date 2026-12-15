/** Demo data, generated relative to today so the demo always looks current.
 *  All people here are fictional. */
import { DEFAULT_BUSINESS } from './business';
import { addDays, todayStr } from './dates';
import { quote } from './pricing';
import type { Booking, CareLog, Pet, PetUpdate, StaffTask, User } from './types';

export interface DemoData {
  users: User[];
  pets: Pet[];
  bookings: Booking[];
  careLogs: CareLog[];
  updates: PetUpdate[];
  tasks: StaffTask[];
  dailyTaskTemplates: string[];
}

export const DEFAULT_DAILY_TASKS = [
  'Morning yard check & clean-up',
  'Disinfect empty suites',
  'Wash bedding & towels',
  'Refresh all water bowls (midday)',
  'Evening potty round',
  'Sweep & mop lobby',
];

let counter = 0;
export function uid(prefix: string) {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${counter}`;
}
export function bookingRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'PP-';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function makeSeed(): DemoData {
  const t = todayStr();
  const iso = (dayOffset: number, hour: number, min = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  };
  const created = iso(-5, 10);
  const vax = (months: number) => addDays(t, months * 30);

  const users: User[] = [
    { id: 'u_owner', role: 'owner', name: 'Pampered Paw Owner', email: 'owner@demo.pamperedpaw', phone: '580-279-2959', title: 'Owner', createdAt: created },
    { id: 'u_maddie', role: 'staff', name: 'Maddie Carter', email: 'maddie@demo.pamperedpaw', phone: '580-555-0140', title: 'Kennel Lead', createdAt: created },
    { id: 'u_tyler', role: 'staff', name: 'Tyler Nguyen', email: 'tyler@demo.pamperedpaw', phone: '580-555-0141', title: 'Kennel Tech', createdAt: created },
    { id: 'u_riley', role: 'staff', name: 'Riley Brooks', email: 'riley@demo.pamperedpaw', phone: '580-555-0142', title: 'Groomer', createdAt: created },
    { id: 'c_sarah', role: 'customer', name: 'Sarah Johnson', email: 'sarah@demo.pamperedpaw', phone: '580-555-0101', address: '214 E 12th St, Ada, OK', emergencyContact: 'Mark Johnson 580-555-0199', vet: 'Ada Animal Hospital', createdAt: created },
    { id: 'c_mike', role: 'customer', name: 'Mike Chen', email: 'mike@demo.pamperedpaw', phone: '580-555-0102', address: '88 Oak Ave, Ada, OK', vet: 'Ada Animal Hospital', createdAt: created },
    { id: 'c_priya', role: 'customer', name: 'Priya Patel', email: 'priya@demo.pamperedpaw', phone: '580-555-0103', address: '412 E Main St, Ada, OK', vet: 'Countryside Vet Clinic', createdAt: created },
    { id: 'c_tom', role: 'customer', name: 'Tom Rivera', email: 'tom@demo.pamperedpaw', phone: '580-555-0104', vet: 'Ada Animal Hospital', createdAt: created },
    { id: 'c_hannah', role: 'customer', name: 'Hannah Lee', email: 'hannah@demo.pamperedpaw', phone: '580-555-0107', vet: 'Countryside Vet Clinic', createdAt: created },
    { id: 'c_emma', role: 'customer', name: 'Emma Wilson', email: 'emma@demo.pamperedpaw', phone: '580-555-0105', vet: 'Ada Animal Hospital', createdAt: created },
    { id: 'c_james', role: 'customer', name: 'James Brown', email: 'james@demo.pamperedpaw', phone: '580-555-0106', vet: 'Ada Animal Hospital', createdAt: created },
  ];

  const dog = (id: string, ownerId: string, name: string, breed: string, age: string, weight: number, sex: Pet['sex'], extra: Partial<Pet> = {}): Pet => ({
    id, ownerId, name, species: 'dog', breed, age, weight, sex, fixed: true, coat: 'short',
    feeding: '', medications: '', notes: '',
    vaccines: { rabies: vax(10), distemper: vax(8), bordetella: vax(5) },
    ...extra,
  });
  const pets: Pet[] = [
    dog('p_biscuit', 'c_sarah', 'Biscuit', 'Golden Retriever', '4 years', 70, 'male', { coat: 'long', feeding: '2 cups kibble, 7am & 5pm', notes: 'Loves fetch. Gentle with small dogs.', photo: 'hero' }),
    dog('p_luna', 'c_mike', 'Luna', 'Border Collie', '2 years', 38, 'female', { feeding: '1.5 cups, twice daily', notes: 'High energy, extra play please', photo: 'daycare' }),
    dog('p_pepper', 'c_mike', 'Pepper', 'Beagle', '6 years', 25, 'female', { feeding: 'Grain-free only, 1 cup twice daily', notes: 'Will steal Luna’s food, feed apart', photo: 'gallery3' }),
    dog('p_max', 'c_priya', 'Max', 'French Bulldog', '3 years', 24, 'male', { feeding: '1 cup, 8am & 6pm', medications: 'Trazodone 50 mg with dinner (anxiety)', notes: 'Anxious at night, has his own blanket', photo: 'walking' }),
    dog('p_daisy', 'c_tom', 'Daisy', 'Labradoodle', '1 year', 45, 'female', { coat: 'long', notes: 'Puppy energy! Loves the pool', photo: 'boarding' }),
    { id: 'p_mochi', ownerId: 'c_hannah', name: 'Mochi', species: 'cat', breed: 'Domestic Shorthair', age: '5 years', weight: 10, sex: 'female', fixed: true, coat: 'short', feeding: '1/4 cup dry twice daily + wet at night', medications: '', notes: 'Shy, likes high perches', vaccines: { rabies: vax(9), distemper: vax(9), bordetella: null } },
    { id: 'p_sushi', ownerId: 'c_hannah', name: 'Sushi', species: 'cat', breed: 'Siamese', age: '3 years', weight: 9, sex: 'male', fixed: true, coat: 'short', feeding: 'Same as Mochi', medications: '', notes: 'Talkative', vaccines: { rabies: vax(9), distemper: vax(9), bordetella: null } },
    dog('p_rocky', 'c_emma', 'Rocky', 'German Shepherd', '5 years', 80, 'male', { notes: 'Not good with small dogs', photo: 'shuttle' }),
    dog('p_coco', 'c_james', 'Coco', 'Cavalier King Charles', '8 years', 18, 'female', { coat: 'long', medications: 'Heart medication with breakfast', photo: 'gallery1', vaccines: { rabies: vax(6), distemper: vax(6), bordetella: addDays(t, 4) } }),
    dog('p_bear', 'c_sarah', 'Bear', 'Lab mix', '7 years', 62, 'male', { notes: 'Senior, slow on stairs', photo: 'gallery2' }),
  ];
  const petById = (id: string) => pets.find((p) => p.id === id)!;

  const mk = (o: Partial<Booking> & Pick<Booking, 'customerId' | 'petIds' | 'status' | 'start' | 'end'>): Booking => {
    const b: Booking = {
      id: uid('b'), ref: bookingRef(), service: 'boarding', suite: '4x4', share: true, daycareType: 'full',
      spa: {}, inHeat: [], shuttle: { type: 'none', distance: '10' }, houseFood: false, notes: '',
      total: 0, payments: [], staffNotes: '', createdAt: created, ...o,
    };
    b.total = quote(b, b.petIds.map(petById), DEFAULT_BUSINESS).total;
    return b;
  };
  const paid = (b: Booking, method: 'online' | 'in-person', dayOffset: number) => {
    b.payments.push({
      id: uid('pay'), amount: b.total, method, at: iso(dayOffset, 11),
      note: method === 'online' ? 'Square online checkout' : 'Square kiosk at front desk',
      recordedBy: method === 'online' ? b.customerId : 'u_maddie',
    });
    return b;
  };

  const bookings: Booking[] = [
    mk({ customerId: 'c_sarah', petIds: ['p_biscuit'], status: 'checked-in', suite: '4x6', start: addDays(t, -2), end: addDays(t, 2), spa: { p_biscuit: { bath: true, nails: true } }, decidedBy: 'u_owner' }),
    paid(mk({ customerId: 'c_mike', petIds: ['p_luna', 'p_pepper'], status: 'checked-in', suite: '4x4', start: addDays(t, -3), end: t, decidedBy: 'u_owner' }), 'online', -6),
    mk({ customerId: 'c_priya', petIds: ['p_max'], status: 'approved', suite: '2x3', start: t, end: addDays(t, 5), shuttle: { type: 'to', distance: '10' }, decidedBy: 'u_owner' }),
    mk({ customerId: 'c_tom', petIds: ['p_daisy'], status: 'approved', service: 'daycare', suite: null, share: false, start: t, end: t, decidedBy: 'u_owner' }),
    paid(mk({ customerId: 'c_hannah', petIds: ['p_mochi', 'p_sushi'], status: 'approved', service: 'cat', suite: 'cat', start: addDays(t, 1), end: addDays(t, 4), decidedBy: 'u_owner' }), 'online', -2),
    mk({ customerId: 'c_emma', petIds: ['p_rocky'], status: 'requested', suite: '4x6', start: addDays(t, 7), end: addDays(t, 14), notes: 'First time boarding with you!', createdAt: iso(-1, 19) }),
    mk({ customerId: 'c_james', petIds: ['p_coco'], status: 'requested', suite: '4x4', start: addDays(t, 10), end: addDays(t, 12), houseFood: true, spa: { p_coco: { bath: true } }, createdAt: iso(0, 7, 40) }),
    mk({ customerId: 'c_sarah', petIds: ['p_bear'], status: 'approved', service: 'daycare', suite: null, share: false, start: addDays(t, 9), end: addDays(t, 9), decidedBy: 'u_owner' }),
  ];
  // A few more families booked over the coming days, so the calendar looks like a real week.
  const more: [string, string, string, string, number, number, number, string][] = [
    // customer id, name, dog id, dog name, start offset, nights, weight, suite
    ['c_olivia', 'Olivia Martin', 'p_ziggy', 'Ziggy', 2, 5, 30, '4x4'],
    ['c_noah', 'Noah Davis', 'p_duke', 'Duke', 3, 9, 88, '4x6'],
    ['c_ava', 'Ava Thompson', 'p_peanut', 'Peanut', 4, 4, 12, '2x3'],
    ['c_liam', 'Liam Garcia', 'p_scout', 'Scout', 5, 7, 52, '4x4'],
    ['c_mia', 'Mia Robinson', 'p_honey', 'Honey', 6, 6, 41, '4x4'],
    ['c_ethan', 'Ethan Clark', 'p_moose', 'Moose', 6, 10, 95, '4x6'],
  ];
  more.forEach(([cid, name, pid, dogName, s0, n, w, suite], i) => {
    users.push({ id: cid, role: 'customer', name, email: `${name.split(' ')[0].toLowerCase()}@demo.pamperedpaw`, phone: `580-555-01${20 + i}`, vet: 'Ada Animal Hospital', createdAt: created });
    pets.push(dog(pid, cid, dogName, ['Australian Shepherd', 'Great Dane mix', 'Chihuahua', 'Boxer', 'Golden Retriever', 'Newfoundland'][i], `${2 + i} years`, w, i % 2 ? 'male' : 'female'));
    const b = mk({ customerId: cid, petIds: [pid], status: 'approved', suite, start: addDays(t, s0), end: addDays(t, s0 + n), decidedBy: 'u_owner' });
    bookings.push(i % 3 === 0 ? paid(b, 'online', -1) : b);
  });

  // Past stays, for history and the revenue chart.
  const past: [string, string[], number, number, string, 'online' | 'in-person'][] = [
    ['c_sarah', ['p_biscuit', 'p_bear'], -30, -26, '4x6', 'in-person'],
    ['c_priya', ['p_max'], -21, -18, '2x3', 'online'],
    ['c_emma', ['p_rocky'], -19, -16, '4x6', 'in-person'],
    ['c_mike', ['p_luna'], -14, -12, '4x4', 'in-person'],
    ['c_james', ['p_coco'], -11, -8, '4x4', 'online'],
    ['c_tom', ['p_daisy'], -9, -6, '4x4', 'in-person'],
    ['c_sarah', ['p_biscuit'], -7, -5, '4x6', 'online'],
  ];
  past.forEach(([c, p, s, e, suite, method]) =>
    bookings.push(paid(mk({ customerId: c, petIds: p, status: 'checked-out', suite, start: addDays(t, s), end: addDays(t, e), decidedBy: 'u_owner', createdAt: iso(s - 7, 9) }), method, e)),
  );
  [-4, -3, -1].forEach((d) =>
    bookings.push(paid(mk({ customerId: 'c_tom', petIds: ['p_daisy'], status: 'checked-out', service: 'daycare', suite: null, share: false, start: addDays(t, d), end: addDays(t, d), decidedBy: 'u_owner' }), 'in-person', d)),
  );

  const biscuit = bookings[0];
  const lunaStay = bookings[1];
  const careLogs: CareLog[] = [
    { id: uid('c'), bookingId: biscuit.id, petId: 'p_biscuit', date: t, kind: 'breakfast', at: iso(0, 7, 5), by: 'u_maddie' },
    { id: uid('c'), bookingId: biscuit.id, petId: 'p_biscuit', date: t, kind: 'potty', at: iso(0, 7, 20), by: 'u_maddie' },
    { id: uid('c'), bookingId: lunaStay.id, petId: 'p_luna', date: t, kind: 'breakfast', at: iso(0, 7, 10), by: 'u_tyler' },
  ];
  const updates: PetUpdate[] = [
    { id: uid('up'), bookingId: biscuit.id, petId: 'p_biscuit', at: iso(-1, 16, 30), by: 'u_maddie', mood: 'great', text: 'Biscuit played fetch for most of the afternoon and made a new best friend. Ate all his dinner!' },
    { id: uid('up'), bookingId: biscuit.id, petId: 'p_biscuit', at: iso(-2, 18), by: 'u_tyler', mood: 'settling', text: 'Settling in nicely. A little whiny at drop-off but happy once he saw the yard.' },
    { id: uid('up'), bookingId: lunaStay.id, petId: 'p_luna', at: iso(-1, 15), by: 'u_tyler', mood: 'great', text: 'Luna ran agility laps with the big-dog group. Pepper napped in the sun.' },
  ];

  const tasks: StaffTask[] = DEFAULT_DAILY_TASKS.map((title, i) => ({
    id: uid('t'), title, date: t, assigneeId: i % 2 === 0 ? 'u_maddie' : 'u_tyler',
    done: i === 0, doneBy: i === 0 ? 'u_maddie' : undefined, doneAt: i === 0 ? iso(0, 7, 30) : undefined, createdBy: 'u_owner',
  }));
  tasks.push({ id: uid('t'), title: 'Call James Brown about Coco’s Bordetella (expires soon)', date: t, assigneeId: 'u_maddie', done: false, createdBy: 'u_owner' });
  tasks.push({ id: uid('t'), title: 'Bath & nails for Biscuit before Wednesday pick-up', date: t, assigneeId: 'u_riley', done: false, createdBy: 'u_owner' });

  return { users, pets, bookings, careLogs, updates, tasks, dailyTaskTemplates: DEFAULT_DAILY_TASKS };
}
