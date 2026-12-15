import { useState } from 'react';

import { BookingRow } from '@/features/bookings';
import { todayStr } from '@/lib/dates';
import { useLookups, useStore } from '@/lib/store';
import type { Booking } from '@/lib/types';
import { Chips, EmptyState, Field, PageHeader, Screen, Stack } from '@/ui/kit';
import { S } from '@/ui/theme';

type View = 'requests' | 'upcoming' | 'in-house' | 'past' | 'all';

export default function AdminBookings() {
  const { bookings } = useStore();
  const { petNames, user } = useLookups();
  const requestCount = bookings.filter((b) => b.status === 'requested').length;
  const [view, setView] = useState<View>(requestCount ? 'requests' : 'upcoming');
  const [q, setQ] = useState('');
  const t = todayStr();
  const match: Record<View, (b: Booking) => boolean> = {
    requests: (b) => b.status === 'requested',
    upcoming: (b) => b.status === 'approved' && b.end >= t,
    'in-house': (b) => b.status === 'checked-in',
    past: (b) => ['checked-out', 'declined', 'cancelled'].includes(b.status) || (b.end < t && b.status === 'approved'),
    all: () => true,
  };
  const needle = q.trim().toLowerCase();
  const list = bookings
    .filter(match[view])
    .filter((b) => !needle || `${petNames(b)} ${user(b.customerId)?.name ?? ''} ${b.ref}`.toLowerCase().includes(needle))
    .sort((a, b) => (view === 'past' || view === 'all' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start)));

  return (
    <Screen>
      <PageHeader eyebrow="Bookings" title="All bookings" subtitle="Approve requests, check details and record front-desk payments." />
      <Stack gap={S.md}>
        <Chips value={view} onChange={setView} options={[
          { value: 'requests', label: `Requests (${requestCount})` },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'in-house', label: 'In house' },
          { value: 'past', label: 'Past' },
          { value: 'all', label: 'All' },
        ]} />
        <Field label="Search" value={q} onChangeText={setQ} placeholder="Pet, owner or booking ref" autoCapitalize="none" />
        {list.length ? list.map((b) => <BookingRow key={b.id} b={b} role="owner" showOwner />) : <EmptyState icon="calendar-outline" title="No bookings here" />}
      </Stack>
    </Screen>
  );
}
