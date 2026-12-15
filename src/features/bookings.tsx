/** Booking list rows, pet updates and the booking detail shared by all three apps. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SQUARE_NOTE_KIOSK, SQUARE_NOTE_ONLINE } from '@/lib/business';
import { fmtDate, fmtMoney, fmtRange, fmtTime, todayStr } from '@/lib/dates';
import { balanceDue, getSuite, isStay, paidAmount, quote, SERVICE_NAMES, vaccineProblems } from '@/lib/pricing';
import { useLookups, useSession, useStore } from '@/lib/store';
import type { Booking, CareKind, PetUpdate, Role } from '@/lib/types';
import { Avatar, Badge, Button, Card, confirm, Divider, Field, Ionicons, KeyValue, Notice, notify, Row, Stack, StatusBadge, Txt, type IconName } from '@/ui/kit';
import { petPhoto } from '@/ui/photos';
import { C, S } from '@/ui/theme';

export const CARE_KINDS: { kind: CareKind; label: string; icon: IconName }[] = [
  { kind: 'breakfast', label: 'Breakfast', icon: 'sunny-outline' },
  { kind: 'potty', label: 'Potty break', icon: 'leaf-outline' },
  { kind: 'play', label: 'Playtime', icon: 'tennisball-outline' },
  { kind: 'dinner', label: 'Dinner', icon: 'moon-outline' },
  { kind: 'meds', label: 'Medication', icon: 'medkit-outline' },
];

export const MOODS: Record<PetUpdate['mood'], { label: string; icon: IconName; tone: 'ok' | 'brand' | 'warn' }> = {
  great: { label: 'Having a blast', icon: 'happy-outline', tone: 'ok' },
  good: { label: 'Doing well', icon: 'thumbs-up-outline', tone: 'brand' },
  settling: { label: 'Settling in', icon: 'heart-outline', tone: 'warn' },
};

const AREA: Record<Role, string> = { customer: '/customer', staff: '/staff', owner: '/admin' };

export function openBooking(role: Role, id: string) {
  router.push(`${AREA[role]}/booking/${id}` as never);
}

/** Compact booking card for lists. */
export function BookingRow({ b, role, showOwner, right }: { b: Booking; role: Role; showOwner?: boolean; right?: React.ReactNode }) {
  const { petsOf, user } = useLookups();
  const pets = petsOf(b);
  const owner = user(b.customerId);
  const due = balanceDue(b);
  return (
    <Card onPress={() => openBooking(role, b.id)} style={{ paddingVertical: S.md }}>
      <Row gap={S.md}>
        <View style={{ flexDirection: 'row' }}>
          {pets.slice(0, 3).map((p, i) => (
            <View key={p.id} style={{ marginLeft: i ? -14 : 0, borderWidth: 2, borderColor: C.surface, borderRadius: 30 }}>
              <Avatar photo={petPhoto(p.photo)} name={p.name} size={40} cat={p.species === 'cat'} />
            </View>
          ))}
        </View>
        <Stack gap={2} style={{ flex: 1 }}>
          <Txt variant="h3" numberOfLines={1}>{pets.map((p) => p.name).join(' & ') || 'Pets'}{showOwner && owner ? <Txt variant="small"> · {owner.name}</Txt> : null}</Txt>
          <Txt variant="small" numberOfLines={1}>{SERVICE_NAMES[b.service]} · {fmtRange(b.start, b.end)}</Txt>
        </Stack>
        <Stack gap={4} style={{ alignItems: 'flex-end' }}>
          {right ?? <StatusBadge status={b.status} />}
          {due > 0 && !['declined', 'cancelled'].includes(b.status) ? <Txt variant="small">{fmtMoney(due)} due</Txt> : null}
        </Stack>
      </Row>
    </Card>
  );
}

export function UpdateCard({ u }: { u: PetUpdate }) {
  const { pet, user } = useLookups();
  const p = pet(u.petId);
  const m = MOODS[u.mood];
  return (
    <Card>
      <Stack gap={S.sm}>
        <Row gap={S.sm}>
          <Avatar photo={petPhoto(p?.photo)} name={p?.name ?? 'Pet'} size={36} cat={p?.species === 'cat'} />
          <Stack gap={0} style={{ flex: 1 }}>
            <Txt variant="h3">{p?.name}</Txt>
            <Txt variant="small">{fmtDate(u.at.slice(0, 10))} · {fmtTime(u.at)} · from {user(u.by)?.name.split(' ')[0] ?? 'the team'}</Txt>
          </Stack>
          <Badge label={m.label} tone={m.tone} icon={m.icon} />
        </Row>
        <Txt>{u.text}</Txt>
      </Stack>
    </Card>
  );
}

/** Full booking view. Actions depend on who is looking. */
export function BookingDetail({ id }: { id: string }) {
  const store = useStore();
  const { user: me } = useSession();
  const { petsOf, user } = useLookups();
  const b = store.bookings.find((x) => x.id === id);
  const [amount, setAmount] = useState('');
  const [staffNotes, setStaffNotes] = useState(b?.staffNotes ?? '');
  if (!b || !me) return <Notice tone="warn" icon="alert-circle">This booking could not be found.</Notice>;
  if (me.role === 'customer' && b.customerId !== me.id) return <Notice tone="bad">You don’t have access to this booking.</Notice>;

  const role = me.role;
  const team = role !== 'customer';
  const pets = petsOf(b);
  const owner = user(b.customerId);
  const q = quote(b, pets, store.settings);
  const due = balanceDue(b);
  const t = todayStr();
  const active = !['declined', 'cancelled'].includes(b.status);
  const suite = getSuite(store.settings, b.suite);
  const updates = store.updates.filter((u) => u.bookingId === b.id).sort((a, z) => z.at.localeCompare(a.at));
  const careToday = store.careLogs.filter((c) => c.bookingId === b.id && c.date === t);

  const payOnline = () =>
    confirm('Pay with Square', `Charge ${fmtMoney(due)} to your card through Square’s secure checkout? (Demo: no real charge.)`, () => {
      store.recordPayment(b.id, due, 'online', SQUARE_NOTE_ONLINE, me.id);
      notify('Payment received', `Thank you! ${fmtMoney(due)} paid. A receipt is on its way to ${owner?.email}.`);
    }, `Pay ${fmtMoney(due)}`);
  const recordKiosk = () => {
    const n = amount ? parseFloat(amount) : due;
    if (!Number.isFinite(n) || n <= 0) return notify('Enter an amount', 'Type the amount charged on the Square kiosk.');
    store.recordPayment(b.id, n, 'in-person', SQUARE_NOTE_KIOSK, me.id);
    setAmount('');
  };

  return (
    <Stack gap={S.lg}>
      <Card>
        <Stack gap={S.md}>
          <Row style={{ justifyContent: 'space-between' }} wrap>
            <Stack gap={2}>
              <Txt variant="eyebrow">{SERVICE_NAMES[b.service]} · {b.ref}</Txt>
              <Txt variant="h1">{fmtRange(b.start, b.end)}</Txt>
            </Stack>
            <StatusBadge status={b.status} />
          </Row>
          {b.status === 'requested' ? (
            <Notice tone="warn" icon="time-outline">{team ? 'Waiting for approval.' : 'Request sent! We’ll confirm it shortly and let you know here.'}</Notice>
          ) : null}
          {b.status === 'declined' ? <Notice tone="bad" icon="close-circle">{team ? 'Declined.' : 'Sorry, we couldn’t fit this one in. Please call us at ' + store.settings.phone + ' and we’ll try to help.'}</Notice> : null}
          {pets.map((p) => {
            const vax = vaccineProblems(p, b.end);
            const open = () => router.push((team ? `${AREA[role]}/client/${b.customerId}` : `/customer/pet/${p.id}`) as never);
            return (
              <Card key={p.id} onPress={open} style={{ backgroundColor: C.bg, borderColor: C.bg }}>
                <Row gap={S.md} center={false}>
                  <Avatar photo={petPhoto(p.photo)} name={p.name} size={52} cat={p.species === 'cat'} />
                  <Stack gap={4} style={{ flex: 1 }}>
                    <Row gap={S.sm} wrap>
                      <Txt variant="h3">{p.name}</Txt>
                      <Txt variant="small">{p.breed}{p.weight ? ` · ${p.weight} lbs` : ''}</Txt>
                      {b.inHeat.includes(p.id) ? <Badge label="In heat" tone="warn" /> : null}
                    </Row>
                    {p.feeding ? <Txt variant="small"><Txt variant="label">Food: </Txt>{p.feeding}</Txt> : null}
                    {p.medications ? <Txt variant="small" color={C.bad}><Txt variant="label" color={C.bad}>Meds: </Txt>{p.medications}</Txt> : null}
                    {p.notes ? <Txt variant="small">{p.notes}</Txt> : null}
                    {vax.length && active ? <Badge tone="bad" icon="medkit-outline" label={`Vaccines needed: ${vax.join(', ')}`} /> : null}
                  </Stack>
                </Row>
              </Card>
            );
          })}
          <Stack gap={6}>
            {team && owner ? <KeyValue k="Owner" v={`${owner.name} · ${owner.phone}`} /> : null}
            {isStay(b) && suite ? <KeyValue k="Suite" v={`${suite.name}${b.petIds.length > 1 ? (b.share ? ' (shared)' : ' (separate suites)') : ''}`} /> : null}
            {b.service === 'daycare' ? <KeyValue k="Daycare" v={b.daycareType === 'full' ? 'Full day' : 'Half day'} /> : null}
            {b.shuttle.type !== 'none' ? <KeyValue k="Shuttle" v={{ to: 'Pick up from home', from: 'Drop off at home', round: 'Round trip' }[b.shuttle.type]} /> : null}
            {b.houseFood ? <KeyValue k="Food" v="Using The Pampered Paw’s food" /> : null}
            {b.notes ? <KeyValue k="Notes" v={b.notes} /> : null}
          </Stack>
        </Stack>
      </Card>

      {team ? <TeamActions b={b} /> : <CustomerActions b={b} />}

      {b.status === 'checked-in' ? (
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Today’s care</Txt>
            {pets.map((p) => (
              <Row key={p.id} gap={S.sm} wrap>
                <Txt variant="label" style={{ minWidth: 70 }}>{p.name}</Txt>
                {CARE_KINDS.filter((k) => k.kind !== 'meds' || p.medications).map((k) => {
                  const log = careToday.find((c) => c.petId === p.id && c.kind === k.kind);
                  return team ? (
                    <Button key={k.kind} small variant={log ? 'primary' : 'ghost'} icon={log ? 'checkmark' : k.icon} title={k.label} onPress={() => store.toggleCare(b.id, p.id, k.kind, me.id)} />
                  ) : (
                    <Badge key={k.kind} tone={log ? 'ok' : 'muted'} icon={log ? 'checkmark' : k.icon} label={log ? `${k.label} ${fmtTime(log.at)}` : k.label} />
                  );
                })}
              </Row>
            ))}
          </Stack>
        </Card>
      ) : null}

      {updates.length ? (
        <Stack gap={S.sm}>
          <Txt variant="h2">Updates</Txt>
          {updates.map((u) => <UpdateCard key={u.id} u={u} />)}
        </Stack>
      ) : null}

      <Card>
        <Stack gap={S.sm}>
          <Txt variant="h2">Price & payment</Txt>
          {q.lines.map((l) => (
            <Row key={l.label} style={{ justifyContent: 'space-between' }} center={false}>
              <Txt variant="small" color={C.ink} style={{ flex: 1, marginRight: S.sm }}>{l.label}</Txt>
              <Txt variant="label">{fmtMoney(l.amount)}</Txt>
            </Row>
          ))}
          <Divider />
          <KeyValue k="Total" v={<Txt variant="h3">{fmtMoney(b.total)}</Txt>} />
          {b.payments.map((p) => (
            <Row key={p.id} gap={S.sm}>
              <Ionicons name={p.method === 'online' ? 'card-outline' : 'storefront-outline'} size={16} color={C.ok} />
              <Txt variant="small" style={{ flex: 1 }}>{p.note} · {fmtDate(p.at.slice(0, 10))}{team ? ` · ${user(p.recordedBy)?.name ?? ''}` : ''}</Txt>
              <Txt variant="label" color={C.ok}>−{fmtMoney(p.amount)}</Txt>
            </Row>
          ))}
          <KeyValue k={due > 0 ? 'Balance due' : 'Paid in full'} v={<Txt variant="h3" color={due > 0 ? C.ink : C.ok}>{fmtMoney(due)}</Txt>} />
          {active && due > 0 && b.status !== 'requested' ? (
            team ? (
              <Stack gap={S.sm}>
                <Txt variant="small">Charged on the Square kiosk at the front desk? Record it here so everyone sees it’s paid.</Txt>
                <Row gap={S.sm} wrap>
                  <Field label="Amount" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder={due.toFixed(2)} />
                  <Button icon="storefront-outline" title="Record kiosk payment" onPress={recordKiosk} style={{ alignSelf: 'flex-end' }} />
                </Row>
              </Stack>
            ) : (
              <Stack gap={S.sm}>
                <Button full icon="card-outline" title={`Pay ${fmtMoney(due)} online`} onPress={payOnline} />
                <Txt variant="small" center>Secure checkout by Square. Or pay at the front desk kiosk at pick-up.</Txt>
              </Stack>
            )
          ) : null}
          {b.status === 'requested' && !team ? <Txt variant="small">You can pay online once we approve your request, or at the front desk.</Txt> : null}
          {paidAmount(b) > b.total ? <Notice tone="warn">Overpaid by {fmtMoney(paidAmount(b) - b.total)}. Refund through Square.</Notice> : null}
        </Stack>
      </Card>

      {team ? (
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Team notes</Txt>
            <Txt variant="small">Only the team can see these.</Txt>
            <Field label="Notes" value={staffNotes} onChangeText={setStaffNotes} multiline placeholder="Belongings dropped off, special requests…" />
            <Button small variant="soft" icon="save-outline" title="Save notes" disabled={staffNotes === b.staffNotes} onPress={() => store.patchBooking(b.id, { staffNotes })} />
          </Stack>
        </Card>
      ) : null}
    </Stack>
  );
}

function CustomerActions({ b }: { b: Booking }) {
  const store = useStore();
  const { user: me } = useSession();
  if (!me || !['requested', 'approved'].includes(b.status) || b.start < todayStr()) return null;
  return (
    <Row gap={S.sm} wrap>
      <Button variant="danger" icon="close" title={b.status === 'requested' ? 'Withdraw request' : 'Cancel booking'}
        onPress={() => confirm('Cancel this booking?', 'Your spot will be released.', () => store.setStatus(b.id, 'cancelled', me.id), 'Cancel booking')} />
    </Row>
  );
}

function TeamActions({ b }: { b: Booking }) {
  const store = useStore();
  const { user: me } = useSession();
  if (!me) return null;
  const t = todayStr();
  const isOwner = me.role === 'owner';
  const buttons: React.ReactNode[] = [];
  if (b.status === 'requested' && isOwner) {
    buttons.push(<Button key="a" icon="checkmark-circle" title="Approve" onPress={() => store.setStatus(b.id, 'approved', me.id)} />);
    buttons.push(<Button key="d" variant="danger" icon="close-circle" title="Decline" onPress={() => confirm('Decline this request?', 'The customer will be notified.', () => store.setStatus(b.id, 'declined', me.id), 'Decline')} />);
  }
  if (b.status === 'approved' && b.start <= t) buttons.push(<Button key="in" icon="log-in-outline" title="Check in" onPress={() => store.setStatus(b.id, 'checked-in', me.id)} />);
  if (b.status === 'checked-in')
    buttons.push(<Button key="out" icon="log-out-outline" title="Check out" onPress={() => {
      const due = balanceDue(b);
      const go = () => store.setStatus(b.id, 'checked-out', me.id);
      if (due > 0) confirm('Balance still due', `${fmtMoney(due)} hasn’t been paid. Check out anyway? (Record the kiosk payment below first if they paid.)`, go, 'Check out');
      else go();
    }} />);
  if (isOwner && ['approved'].includes(b.status)) buttons.push(<Button key="c" variant="ghost" title="Cancel booking" onPress={() => confirm('Cancel this booking?', '', () => store.setStatus(b.id, 'cancelled', me.id), 'Cancel booking')} />);
  if (b.status === 'requested' && !isOwner) return <Notice tone="muted" icon="information-circle">The owner approves new requests.</Notice>;
  if (!buttons.length) return null;
  return <Row gap={S.sm} wrap>{buttons}</Row>;
}
