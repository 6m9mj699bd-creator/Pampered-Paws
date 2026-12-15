import { router } from 'expo-router';
import { Linking } from 'react-native';

import { BookingRow, UpdateCard } from '@/features/bookings';
import { todayStr } from '@/lib/dates';
import { vaccineProblems } from '@/lib/pricing';
import { useSession, useStore } from '@/lib/store';
import { Button, Card, EmptyState, Grid, Notice, PageHeader, Row, Screen, SectionTitle, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

export default function CustomerHome() {
  const { bookings, pets, updates, settings } = useStore();
  const { user } = useSession();
  if (!user) return null;
  const t = todayStr();
  const mine = bookings.filter((b) => b.customerId === user.id);
  const myPets = pets.filter((p) => p.ownerId === user.id);
  const here = mine.filter((b) => b.status === 'checked-in');
  const upcoming = mine.filter((b) => ['requested', 'approved'].includes(b.status) && b.end >= t).sort((a, b) => a.start.localeCompare(b.start));
  const myUpdates = updates.filter((u) => mine.some((b) => b.id === u.bookingId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  const vaxAlerts = myPets.map((p) => ({ p, v: vaccineProblems(p, upcoming[0]?.end ?? t) })).filter((x) => x.v.length);

  return (
    <Screen>
      <PageHeader eyebrow={settings.name} title={`Hi, ${user.name.split(' ')[0]}!`} subtitle={here.length ? 'Your pets are with us right now. Here’s how they’re doing.' : 'Welcome back.'}
        right={<Button icon="add" title="Book a stay" onPress={() => router.push('/customer/book')} />} />

      {!myPets.length ? (
        <Notice tone="brand" icon="paw">Start by adding your pets and their vaccination dates. Then you can book in a couple of taps.</Notice>
      ) : null}
      {vaxAlerts.map(({ p, v }) => (
        <Notice key={p.id} tone="warn" icon="medkit-outline">
          {p.name} needs up-to-date {v.join(', ')} records{upcoming.length ? ' before the next stay' : ''}. Update them in My Pets or email them to {settings.email}.
        </Notice>
      ))}

      {here.length ? (
        <Stack gap={S.sm}>
          <SectionTitle title="Staying with us now" />
          {here.map((b) => <BookingRow key={b.id} b={b} role="customer" />)}
        </Stack>
      ) : null}

      {myUpdates.length ? (
        <Stack gap={S.sm}>
          <SectionTitle title="Latest updates" />
          <Grid min={300} gap={S.md}>
            {myUpdates.map((u) => <UpdateCard key={u.id} u={u} />)}
          </Grid>
        </Stack>
      ) : null}

      <Stack gap={S.sm}>
        <SectionTitle title="Upcoming" />
        {upcoming.length ? (
          upcoming.map((b) => <BookingRow key={b.id} b={b} role="customer" />)
        ) : (
          <EmptyState icon="calendar-outline" title="Nothing booked yet" text="Boarding, daycare and cat condos, all in one place."
            action={<Button title="Book a stay" onPress={() => router.push('/customer/book')} />} />
        )}
      </Stack>

      <Card style={{ backgroundColor: C.brand, borderColor: C.brand }}>
        <Row gap={S.md} wrap style={{ justifyContent: 'space-between' }}>
          <Stack gap={4} style={{ flex: 1, minWidth: 220 }}>
            <Txt variant="h3" color={C.white}>Questions? We’re here.</Txt>
            <Txt variant="small" color={C.white}>Call {settings.phone} or message us on Instagram @{settings.instagram}.</Txt>
          </Stack>
          <Button variant="white" icon="call-outline" title="Call us" onPress={() => Linking.openURL(`tel:${settings.phone.replace(/\D/g, '')}`)} />
        </Row>
      </Card>
    </Screen>
  );
}
