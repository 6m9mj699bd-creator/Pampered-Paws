import { router } from 'expo-router';
import { useState } from 'react';

import { fmtMoney } from '@/lib/dates';
import { balanceDue } from '@/lib/pricing';
import { useStore } from '@/lib/store';
import { Avatar, Card, Field, Grid, Ionicons, PageHeader, Row, Screen, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

export default function Clients() {
  const { users, pets, bookings } = useStore();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const clients = users
    .filter((u) => u.role === 'customer')
    .map((u) => ({ u, pets: pets.filter((p) => p.ownerId === u.id), bks: bookings.filter((b) => b.customerId === u.id) }))
    .filter(({ u, pets: ps }) => !needle || `${u.name} ${u.email} ${u.phone} ${ps.map((p) => p.name).join(' ')}`.toLowerCase().includes(needle))
    .sort((a, b) => a.u.name.localeCompare(b.u.name));

  return (
    <Screen>
      <PageHeader eyebrow="Clients" title={`${clients.length} families`} subtitle="Owners, their pets and their history." />
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Name, pet, phone or email" autoCapitalize="none" />
      <Grid min={300} gap={S.md}>
        {clients.map(({ u, pets: ps, bks }) => {
          const owed = bks.filter((b) => ['approved', 'checked-in', 'checked-out'].includes(b.status)).reduce((n, b) => n + balanceDue(b), 0);
          return (
            <Card key={u.id} onPress={() => router.push(`/admin/client/${u.id}`)}>
              <Row gap={S.md}>
                <Avatar name={u.name} size={44} />
                <Stack gap={2} style={{ flex: 1 }}>
                  <Txt variant="h3">{u.name}</Txt>
                  <Txt variant="small" numberOfLines={1}>{ps.map((p) => p.name).join(', ') || 'No pets yet'} · {bks.length} bookings</Txt>
                  {owed > 0 ? <Txt variant="small" color={C.warn}>{fmtMoney(owed)} owed</Txt> : null}
                </Stack>
                <Ionicons name="chevron-forward" size={18} color={C.muted} />
              </Row>
            </Card>
          );
        })}
      </Grid>
    </Screen>
  );
}
