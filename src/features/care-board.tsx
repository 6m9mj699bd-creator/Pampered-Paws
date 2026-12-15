/** Per-pet care checklist for everyone in house, plus photo-style updates to owners. */
import { useState } from 'react';

import { CARE_KINDS, MOODS } from '@/features/bookings';
import { fmtTime, todayStr, toStr } from '@/lib/dates';
import { useLookups, useSession, useStore } from '@/lib/store';
import type { Booking, Pet, PetUpdate } from '@/lib/types';
import { Avatar, Badge, Button, Card, Chips, EmptyState, Field, Grid, Row, Stack, Txt } from '@/ui/kit';
import { petPhoto } from '@/ui/photos';
import { C, S } from '@/ui/theme';

export function CareBoard() {
  const store = useStore();
  const { petsOf } = useLookups();
  const inHouse = store.bookings.filter((b) => b.status === 'checked-in');
  const t = todayStr();
  const items = inHouse.flatMap((b) => petsOf(b).map((p) => ({ b, p })));
  const kindsFor = (p: Pet) => CARE_KINDS.filter((k) => k.kind !== 'meds' || p.medications);
  const total = items.reduce((n, { p }) => n + kindsFor(p).length, 0);
  const done = store.careLogs.filter((c) => c.date === t && items.some((i) => i.b.id === c.bookingId && i.p.id === c.petId)).length;

  if (!items.length) return <EmptyState icon="bed-outline" title="No pets in house right now" />;
  return (
    <Stack gap={S.md}>
      <Card>
        <Stack gap={S.sm}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="h3">Today’s care progress</Txt>
            <Txt variant="label">{done} / {total}</Txt>
          </Row>
          <Row style={{ height: 10, borderRadius: 5, backgroundColor: C.brandSoft, overflow: 'hidden' }}>
            <Row style={{ height: 10, width: `${total ? Math.round((done / total) * 100) : 0}%`, backgroundColor: C.ok }}>{null}</Row>
          </Row>
        </Stack>
      </Card>
      <Grid min={340} gap={S.md}>
        {items.map(({ b, p }) => <PetCare key={b.id + p.id} b={b} p={p} kinds={kindsFor(p)} />)}
      </Grid>
    </Stack>
  );
}

function PetCare({ b, p, kinds }: { b: Booking; p: Pet; kinds: typeof CARE_KINDS }) {
  const store = useStore();
  const { user: me } = useSession();
  const { user } = useLookups();
  const [composing, setComposing] = useState(false);
  const [mood, setMood] = useState<PetUpdate['mood']>('great');
  const [text, setText] = useState('');
  if (!me) return null;
  const t = todayStr();
  const logs = store.careLogs.filter((c) => c.bookingId === b.id && c.petId === p.id && c.date === t);
  const updatedToday = store.updates.some((u) => u.bookingId === b.id && u.petId === p.id && toStr(new Date(u.at)) === t);

  return (
    <Card>
      <Stack gap={S.sm}>
        <Row gap={S.md}>
          <Avatar photo={petPhoto(p.photo)} name={p.name} size={48} cat={p.species === 'cat'} />
          <Stack gap={2} style={{ flex: 1 }}>
            <Txt variant="h3">{p.name} <Txt variant="small">· {user(b.customerId)?.name}</Txt></Txt>
            <Txt variant="small" numberOfLines={2}>{p.feeding || 'No feeding notes'}</Txt>
          </Stack>
          {b.end === t ? <Badge label="Going home" tone="ok" /> : null}
        </Row>
        {p.medications ? <Badge tone="bad" icon="medkit-outline" label={p.medications} /> : null}
        {p.notes ? <Txt variant="small">{p.notes}</Txt> : null}
        <Row gap={6} wrap>
          {kinds.map((k) => {
            const log = logs.find((c) => c.kind === k.kind);
            return (
              <Button key={k.kind} small variant={log ? 'primary' : 'ghost'} icon={log ? 'checkmark' : k.icon}
                title={log ? `${k.label} · ${fmtTime(log.at)}` : k.label}
                onPress={() => store.toggleCare(b.id, p.id, k.kind, me.id)} />
            );
          })}
        </Row>
        {composing ? (
          <Stack gap={S.sm}>
            <Chips value={mood} onChange={setMood} options={(Object.keys(MOODS) as PetUpdate['mood'][]).map((m) => ({ value: m, label: MOODS[m].label, icon: MOODS[m].icon }))} />
            <Field label={`Update for ${user(b.customerId)?.name.split(' ')[0] ?? 'the owner'}`} value={text} onChangeText={setText} multiline placeholder={`What has ${p.name} been up to?`} />
            <Row gap={S.sm}>
              <Button small icon="send" title="Send update" disabled={!text.trim()} onPress={() => {
                store.postUpdate({ bookingId: b.id, petId: p.id, by: me.id, mood, text: text.trim() });
                setText(''); setComposing(false);
              }} />
              <Button small variant="ghost" title="Cancel" onPress={() => setComposing(false)} />
            </Row>
          </Stack>
        ) : (
          <Button small variant="soft" icon="chatbubble-ellipses-outline" title={updatedToday ? 'Send another update' : 'Send owner an update'} onPress={() => setComposing(true)} />
        )}
      </Stack>
    </Card>
  );
}
