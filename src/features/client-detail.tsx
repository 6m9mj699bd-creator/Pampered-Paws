/** A customer's profile, pets and booking history, for the team. */
import { useState } from 'react';
import { Linking } from 'react-native';

import { BookingRow } from '@/features/bookings';
import { PetForm } from '@/features/pet-form';
import { addDays, fmtDate, fmtMoney, todayStr } from '@/lib/dates';
import { balanceDue, paidAmount, vaccineProblems } from '@/lib/pricing';
import { useSession, useStore } from '@/lib/store';
import { Avatar, Badge, Button, Card, Grid, KeyValue, Notice, Row, SectionTitle, Stack, Txt } from '@/ui/kit';
import { petPhoto } from '@/ui/photos';
import { S } from '@/ui/theme';

export function ClientDetail({ id }: { id: string }) {
  const store = useStore();
  const { user: me } = useSession();
  const [editing, setEditing] = useState<string | null>(null);
  const c = store.users.find((u) => u.id === id && u.role === 'customer');
  if (!c || !me) return <Notice tone="warn">Client not found.</Notice>;
  const pets = store.pets.filter((p) => p.ownerId === c.id);
  const bookings = store.bookings.filter((b) => b.customerId === c.id).sort((a, b) => b.start.localeCompare(a.start));
  const spent = bookings.reduce((n, b) => n + paidAmount(b), 0);
  const owed = bookings.filter((b) => ['approved', 'checked-in', 'checked-out'].includes(b.status)).reduce((n, b) => n + balanceDue(b), 0);
  const t = todayStr();

  return (
    <Stack gap={S.lg}>
      <Card>
        <Stack gap={S.md}>
          <Row gap={S.md}>
            <Avatar name={c.name} size={56} />
            <Stack gap={2} style={{ flex: 1 }}>
              <Txt variant="h1">{c.name}</Txt>
              <Txt variant="small">Client since {fmtDate(c.createdAt.slice(0, 10), { year: true })} · {bookings.length} bookings</Txt>
            </Stack>
          </Row>
          <Row gap={S.sm} wrap>
            <Button small icon="call-outline" title={c.phone} onPress={() => Linking.openURL(`tel:${c.phone.replace(/\D/g, '')}`)} />
            <Button small variant="ghost" icon="mail-outline" title={c.email} onPress={() => Linking.openURL(`mailto:${c.email}`)} />
          </Row>
          <Stack gap={6}>
            {c.address ? <KeyValue k="Address" v={c.address} /> : null}
            {c.emergencyContact ? <KeyValue k="Emergency" v={c.emergencyContact} /> : null}
            {c.vet ? <KeyValue k="Vet" v={c.vet} /> : null}
            {me.role === 'owner' ? <KeyValue k="Lifetime paid" v={fmtMoney(spent)} /> : null}
            {owed > 0 ? <KeyValue k="Balance owed" v={<Txt variant="h3">{fmtMoney(owed)}</Txt>} /> : null}
          </Stack>
        </Stack>
      </Card>

      <Stack gap={S.sm}>
        <SectionTitle title="Pets" />
        <Grid min={300} gap={S.md}>
          {pets.map((p) => {
            const vax = vaccineProblems(p, t);
            if (editing === p.id)
              return (
                <Card key={p.id}>
                  <PetForm initial={p} onSave={(x) => { store.savePet(x); setEditing(null); }} onCancel={() => setEditing(null)} />
                </Card>
              );
            return (
              <Card key={p.id}>
                <Stack gap={S.sm}>
                  <Row gap={S.md}>
                    <Avatar photo={petPhoto(p.photo)} name={p.name} size={52} cat={p.species === 'cat'} />
                    <Stack gap={2} style={{ flex: 1 }}>
                      <Txt variant="h3">{p.name}</Txt>
                      <Txt variant="small">{[p.breed, p.age, p.weight ? `${p.weight} lbs` : '', p.sex, p.fixed ? 'fixed' : 'intact'].filter(Boolean).join(' · ')}</Txt>
                    </Stack>
                    <Button small variant="ghost" title="Edit" onPress={() => setEditing(p.id)} />
                  </Row>
                  {p.feeding ? <KeyValue k="Feeding" v={p.feeding} /> : null}
                  {p.medications ? <KeyValue k="Meds" v={p.medications} /> : null}
                  {p.notes ? <KeyValue k="Notes" v={p.notes} /> : null}
                  <Row gap={6} wrap>
                    {(['rabies', 'distemper', 'bordetella'] as const).filter((k) => p.species === 'dog' || k !== 'bordetella').map((k) => {
                      const d = p.vaccines[k];
                      const bad = !d || d < t;
                      const soon = d && !bad && d < addDays(t, 30);
                      return <Badge key={k} tone={bad ? 'bad' : soon ? 'warn' : 'ok'} label={`${k[0].toUpperCase() + k.slice(1)} ${d ? fmtDate(d, { year: true }) : 'missing'}`} />;
                    })}
                  </Row>
                  {vax.length ? <Txt variant="small">Needs records before the next stay: {vax.join(', ')}</Txt> : null}
                </Stack>
              </Card>
            );
          })}
        </Grid>
      </Stack>

      <Stack gap={S.sm}>
        <SectionTitle title="Bookings" />
        {bookings.map((b) => <BookingRow key={b.id} b={b} role={me.role} />)}
      </Stack>
    </Stack>
  );
}

