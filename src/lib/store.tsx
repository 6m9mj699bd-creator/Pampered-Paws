/** App state for the demo: everything lives on the device (AsyncStorage).
 *  Every change goes through an action here, so swapping in Supabase later means
 *  re-implementing these actions against the tables in supabase/schema.sql. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { BusinessSettings, DEFAULT_BUSINESS } from './business';
import { todayStr } from './dates';
import { quote, StayDraft } from './pricing';
import { bookingRef, DemoData, makeSeed, uid } from './seed';
import type { Booking, BookingStatus, CareKind, Payment, PaymentMethod, Pet, PetUpdate, StaffTask, User } from './types';

const STORAGE_KEY = 'pamperedpaw.demo.v1';

interface State extends DemoData {
  settings: BusinessSettings;
  sessionUserId: string | null;
}

function freshState(): State {
  return { ...makeSeed(), settings: JSON.parse(JSON.stringify(DEFAULT_BUSINESS)), sessionUserId: null };
}

/** Make sure today's recurring checklist exists. */
function withTodaysTasks(s: State): State {
  const t = todayStr();
  if (s.tasks.some((x) => x.date === t)) return s;
  const staff = s.users.filter((u) => u.role === 'staff');
  const made: StaffTask[] = s.dailyTaskTemplates.map((title, i) => ({
    id: uid('t'), title, date: t, assigneeId: staff.length ? staff[i % staff.length].id : null, done: false, createdBy: 'system',
  }));
  return { ...s, tasks: [...s.tasks, ...made] };
}

function useStoreValue() {
  const [state, setState] = useState<State | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => (raw ? (JSON.parse(raw) as State) : freshState()))
      .catch(() => freshState())
      .then((s) => {
        loaded.current = true;
        setState(withTodaysTasks(s));
      });
  }, []);

  useEffect(() => {
    if (state && loaded.current) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => setState((s) => (s ? fn(s) : s)), []);
  const now = () => new Date().toISOString();

  const actions = useMemo(
    () => ({
      // Session
      signIn: (userId: string) => update((s) => ({ ...s, sessionUserId: userId })),
      signOut: () => update((s) => ({ ...s, sessionUserId: null })),
      signUp: (u: Pick<User, 'name' | 'email' | 'phone'>) => {
        const user: User = { ...u, id: uid('c'), role: 'customer', createdAt: now() };
        update((s) => ({ ...s, users: [...s.users, user], sessionUserId: user.id }));
        return user;
      },
      saveUser: (user: User) => update((s) => ({ ...s, users: s.users.some((u) => u.id === user.id) ? s.users.map((u) => (u.id === user.id ? user : u)) : [...s.users, user] })),
      addStaff: (u: Pick<User, 'name' | 'email' | 'phone' | 'title'>) =>
        update((s) => ({ ...s, users: [...s.users, { ...u, id: uid('u'), role: 'staff', createdAt: now() }] })),
      removeUser: (id: string) => update((s) => ({ ...s, users: s.users.filter((u) => u.id !== id) })),

      // Pets
      savePet: (pet: Pet) => update((s) => ({ ...s, pets: s.pets.some((p) => p.id === pet.id) ? s.pets.map((p) => (p.id === pet.id ? pet : p)) : [...s.pets, pet] })),
      deletePet: (id: string) => update((s) => ({ ...s, pets: s.pets.filter((p) => p.id !== id) })),

      // Bookings
      /** `pets` and `settings` price the request; the booking is returned straight away. */
      requestBooking: (customerId: string, pets: Pet[], draft: StayDraft, notes: string, settings: BusinessSettings): Booking => {
        const made: Booking = {
          ...draft, id: uid('b'), ref: bookingRef(), customerId, petIds: pets.map((p) => p.id), notes, status: 'requested',
          total: quote(draft, pets, settings).total, payments: [], staffNotes: '', createdAt: now(),
        };
        update((s) => ({ ...s, bookings: [...s.bookings, made] }));
        return made;
      },
      setStatus: (id: string, status: BookingStatus, by: string) =>
        update((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, status, decidedBy: ['approved', 'declined'].includes(status) ? by : b.decidedBy } : b)),
        })),
      patchBooking: (id: string, patch: Partial<Booking>) => update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
      recordPayment: (id: string, amount: number, method: PaymentMethod, note: string, by: string) =>
        update((s) => ({
          ...s,
          bookings: s.bookings.map((b) => {
            if (b.id !== id) return b;
            const p: Payment = { id: uid('pay'), amount: Math.round(amount * 100) / 100, method, note, at: now(), recordedBy: by };
            return { ...b, payments: [...b.payments, p] };
          }),
        })),

      // Care
      toggleCare: (bookingId: string, petId: string, kind: CareKind, by: string) =>
        update((s) => {
          const t = todayStr();
          const existing = s.careLogs.find((c) => c.bookingId === bookingId && c.petId === petId && c.kind === kind && c.date === t);
          if (existing) return { ...s, careLogs: s.careLogs.filter((c) => c !== existing) };
          return { ...s, careLogs: [...s.careLogs, { id: uid('c'), bookingId, petId, kind, date: t, at: now(), by }] };
        }),
      postUpdate: (u: Omit<PetUpdate, 'id' | 'at'>) => update((s) => ({ ...s, updates: [...s.updates, { ...u, id: uid('up'), at: now() }] })),

      // Tasks
      addTask: (t: Omit<StaffTask, 'id' | 'done'>) => update((s) => ({ ...s, tasks: [...s.tasks, { ...t, id: uid('t'), done: false }] })),
      toggleTask: (id: string, by: string) =>
        update((s) => ({
          ...s,
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneBy: !t.done ? by : undefined, doneAt: !t.done ? now() : undefined } : t)),
        })),
      deleteTask: (id: string) => update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) })),
      setDailyTemplates: (list: string[]) => update((s) => ({ ...s, dailyTaskTemplates: list })),

      // Settings
      saveSettings: (settings: BusinessSettings) => update((s) => ({ ...s, settings })),

      resetDemo: () => setState(withTodaysTasks(freshState())),
    }),
    [update],
  );

  return { state, actions };
}

type StoreValue = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** State + actions. Only call below <StoreProvider> once loaded (the root layout waits for it). */
export function useStore() {
  const v = useContext(StoreContext);
  if (!v || !v.state) throw new Error('Store not ready');
  return { ...v.state, ...v.actions };
}
export function useStoreReady() {
  return !!useContext(StoreContext)?.state;
}

export function useSession() {
  const s = useStore();
  const user = s.users.find((u) => u.id === s.sessionUserId) ?? null;
  return { user, signIn: s.signIn, signOut: s.signOut };
}

/** Lookup helpers. */
export function useLookups() {
  const s = useStore();
  return useMemo(
    () => ({
      user: (id: string | null | undefined) => s.users.find((u) => u.id === id),
      pet: (id: string) => s.pets.find((p) => p.id === id),
      petsOf: (b: Booking) => b.petIds.map((id) => s.pets.find((p) => p.id === id)).filter(Boolean) as Pet[],
      petNames: (b: Booking) => b.petIds.map((id) => s.pets.find((p) => p.id === id)?.name ?? 'Pet').join(' & '),
    }),
    [s.users, s.pets],
  );
}
