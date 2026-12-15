import { router } from 'expo-router';
import { useState } from 'react';

import { BookingRow } from '@/features/bookings';
import { fmtMoney } from '@/lib/dates';
import { balanceDue } from '@/lib/pricing';
import { useSession, useStore } from '@/lib/store';
import { Button, Card, Chips, EmptyState, Field, Grid, Notice, PageHeader, Row, Screen, SectionTitle, Stack, Txt } from '@/ui/kit';
import { S } from '@/ui/theme';

export default function Account() {
  const store = useStore();
  const { user, signOut } = useSession();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [form, setForm] = useState(user);
  const [saved, setSaved] = useState(false);
  if (!user || !form) return null;

  const mine = store.bookings.filter((b) => b.customerId === user.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = mine.filter((b) => ['requested', 'approved', 'checked-in'].includes(b.status));
  const past = mine.filter((b) => !upcoming.includes(b));
  const due = mine.filter((b) => ['approved', 'checked-in'].includes(b.status)).reduce((n, b) => n + balanceDue(b), 0);
  const list = tab === 'upcoming' ? upcoming : past;
  const set = (k: 'name' | 'phone' | 'address' | 'emergencyContact' | 'vet', v: string) => { setForm({ ...form, [k]: v }); setSaved(false); };

  return (
    <Screen>
      <PageHeader eyebrow="Account" title={user.name} subtitle={user.email}
        right={<Button variant="ghost" icon="log-out-outline" title="Sign out" onPress={() => { signOut(); router.replace('/'); }} />} />

      {due > 0 ? (
        <Notice tone="brand" icon="card-outline">You have {fmtMoney(due)} due on upcoming stays. Pay online from the booking, or at the front desk kiosk at pick-up.</Notice>
      ) : null}

      <Stack gap={S.sm}>
        <SectionTitle title="Bookings & payments" action={<Chips value={tab} onChange={setTab} options={[{ value: 'upcoming', label: `Upcoming (${upcoming.length})` }, { value: 'past', label: `Past (${past.length})` }]} />} />
        {list.length ? list.map((b) => <BookingRow key={b.id} b={b} role="customer" />) : <EmptyState icon="calendar-outline" title={tab === 'upcoming' ? 'No upcoming bookings' : 'No past stays yet'} />}
      </Stack>

      <Stack gap={S.sm}>
        <SectionTitle title="Your details" />
        <Card>
          <Stack gap={S.md}>
            <Grid min={260} gap={S.md}>
              <Field label="Name" value={form.name} onChangeText={(v) => set('name', v)} />
              <Field label="Phone" value={form.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" />
              <Field label="Home address (for the pet shuttle)" value={form.address ?? ''} onChangeText={(v) => set('address', v)} />
              <Field label="Emergency contact" value={form.emergencyContact ?? ''} onChangeText={(v) => set('emergencyContact', v)} placeholder="Name and phone" />
              <Field label="Veterinarian" value={form.vet ?? ''} onChangeText={(v) => set('vet', v)} />
            </Grid>
            <Row gap={S.sm}>
              <Button icon="save-outline" title="Save details" onPress={() => { store.saveUser(form); setSaved(true); }} />
              {saved ? <Txt variant="small">Saved ✓</Txt> : null}
            </Row>
          </Stack>
        </Card>
      </Stack>
    </Screen>
  );
}
