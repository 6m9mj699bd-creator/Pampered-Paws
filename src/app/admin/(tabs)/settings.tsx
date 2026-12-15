import { router } from 'expo-router';
import { useState } from 'react';

import type { BusinessSettings } from '@/lib/business';
import { useSession, useStore } from '@/lib/store';
import { Button, Card, confirm, DateField, Divider, Field, Grid, IconButton, Notice, PageHeader, Row, Screen, SectionTitle, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export default function Settings() {
  const store = useStore();
  const { signOut } = useSession();
  const [s, setS] = useState<BusinessSettings>(store.settings);
  const dirty = JSON.stringify(s) !== JSON.stringify(store.settings);
  const patch = (p: Partial<BusinessSettings>) => setS((x) => ({ ...x, ...p }));
  const setSuite = (id: string, fn: (x: BusinessSettings['suites'][number]) => BusinessSettings['suites'][number]) =>
    patch({ suites: s.suites.map((x) => (x.id === id ? fn(x) : x)) });
  const rateFields = (id: string, key: 'rates' | 'high', list: (number | null)[], pet: string) => (
    <Row gap={S.sm} wrap>
      {list.map((v, i) => (v == null ? null : (
        <Field key={i} label={`${i + 1} ${pet}${i ? 's' : ''} $`} value={String(v)} keyboardType="numeric"
          onChangeText={(t) => setSuite(id, (x) => ({ ...x, [key]: x[key].map((r, j) => (j === i ? num(t) : r)) }))} />
      )))}
    </Row>
  );

  return (
    <Screen>
      <PageHeader eyebrow="Settings" title="Business settings" subtitle="Prices and capacity used by the website, booking app and estimates."
        right={<Button icon="save-outline" title={dirty ? 'Save changes' : 'Saved'} disabled={!dirty} onPress={() => store.saveSettings(s)} />} />
      {dirty ? <Notice tone="warn" icon="alert-circle">You have unsaved changes.</Notice> : null}

      <SectionTitle title="Suites & nightly rates" />
      <Card>
        <Stack gap={S.md}>
          <Txt variant="small">Rate per night by number of pets sharing. The holiday row applies on high-season nights.</Txt>
          {s.suites.map((x) => (
            <Stack key={x.id} gap={S.sm}>
              <Row gap={S.md} wrap style={{ alignItems: 'flex-end' }}>
                <Txt variant="h3" style={{ flex: 1, minWidth: 160 }}>{x.name}</Txt>
                <Field label="How many suites" value={String(x.count)} keyboardType="numeric" onChangeText={(t) => setSuite(x.id, (y) => ({ ...y, count: Math.max(0, Math.round(num(t))) }))} />
              </Row>
              <Txt variant="label" color={C.muted}>Regular nights</Txt>
              {rateFields(x.id, 'rates', x.rates, x.species === 'cat' ? 'cat' : 'dog')}
              <Txt variant="label" color={C.muted}>Holiday nights</Txt>
              {rateFields(x.id, 'high', x.high, x.species === 'cat' ? 'cat' : 'dog')}
              <Divider />
            </Stack>
          ))}
        </Stack>
      </Card>

      <SectionTitle title="Daycare" />
      <Card>
        <Grid min={160} gap={S.md}>
          <Field label="Full day $" value={String(s.daycare.full)} keyboardType="numeric" onChangeText={(t) => patch({ daycare: { ...s.daycare, full: num(t) } })} />
          <Field label="Half day $" value={String(s.daycare.half)} keyboardType="numeric" onChangeText={(t) => patch({ daycare: { ...s.daycare, half: num(t) } })} />
          <Field label="Dogs per day (max)" value={String(s.daycare.capacity)} keyboardType="numeric" onChangeText={(t) => patch({ daycare: { ...s.daycare, capacity: Math.round(num(t)) } })} />
          <Field label="10-day pack $" value={String(s.daycare.pack10)} keyboardType="numeric" onChangeText={(t) => patch({ daycare: { ...s.daycare, pack10: num(t) } })} />
          <Field label="20-day pack $" value={String(s.daycare.pack20)} keyboardType="numeric" onChangeText={(t) => patch({ daycare: { ...s.daycare, pack20: num(t) } })} />
        </Grid>
      </Card>

      <SectionTitle title="Spa & extras" />
      <Card>
        <Grid min={160} gap={S.md}>
          <Field label="Nail trim $" value={String(s.spa.nails)} keyboardType="numeric" onChangeText={(t) => patch({ spa: { ...s.spa, nails: num(t) } })} />
          <Field label="Ear cleaning $" value={String(s.spa.ears)} keyboardType="numeric" onChangeText={(t) => patch({ spa: { ...s.spa, ears: num(t) } })} />
          <Field label="Anal glands $" value={String(s.spa.glands)} keyboardType="numeric" onChangeText={(t) => patch({ spa: { ...s.spa, glands: num(t) } })} />
          <Field label="In-heat fee $/day" value={String(s.heatFee)} keyboardType="numeric" onChangeText={(t) => patch({ heatFee: num(t) })} />
          <Field label="House food $/cup" value={String(s.foodPerCup)} keyboardType="numeric" onChangeText={(t) => patch({ foodPerCup: num(t) })} />
          <Field label="Shuttle one-way ≤10 mi $" value={String(s.shuttle.oneWay10)} keyboardType="numeric" onChangeText={(t) => patch({ shuttle: { ...s.shuttle, oneWay10: num(t) } })} />
          <Field label="Shuttle one-way 10–15 mi $" value={String(s.shuttle.oneWay15)} keyboardType="numeric" onChangeText={(t) => patch({ shuttle: { ...s.shuttle, oneWay15: num(t) } })} />
          <Field label="Shuttle round trip ≤10 mi $" value={String(s.shuttle.round10)} keyboardType="numeric" onChangeText={(t) => patch({ shuttle: { ...s.shuttle, round10: num(t) } })} />
          <Field label="Shuttle round trip 10–15 mi $" value={String(s.shuttle.round15)} keyboardType="numeric" onChangeText={(t) => patch({ shuttle: { ...s.shuttle, round15: num(t) } })} />
        </Grid>
      </Card>

      <SectionTitle title="Holiday season" action={
        <Button small variant="soft" icon="add" title="Add dates" onPress={() => patch({ highSeason: [...s.highSeason, { start: '', end: '', label: 'Holiday' }] })} />
      } />
      <Card>
        <Stack gap={S.md}>
          <Txt variant="small">Holiday rates apply to nights inside these ranges.</Txt>
          {s.highSeason.map((h, i) => {
            const set = (p: Partial<typeof h>) => patch({ highSeason: s.highSeason.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            return (
              <Row key={i} gap={S.md} wrap style={{ alignItems: 'flex-end' }}>
                <Field label="Name" value={h.label} onChangeText={(label) => set({ label })} />
                <DateField label="From" value={h.start} onChange={(start) => set({ start })} />
                <DateField label="To" value={h.end} min={h.start || undefined} onChange={(end) => set({ end })} />
                <IconButton icon="trash-outline" label={`Remove ${h.label}`} color={C.muted} onPress={() => patch({ highSeason: s.highSeason.filter((_, j) => j !== i) })} />
              </Row>
            );
          })}
        </Stack>
      </Card>

      <SectionTitle title="Contact details" />
      <Card>
        <Grid min={260} gap={S.md}>
          <Field label="Phone" value={s.phone} onChangeText={(phone) => patch({ phone })} />
          <Field label="Email" value={s.email} onChangeText={(email) => patch({ email })} autoCapitalize="none" />
          <Field label="Address" value={s.address} onChangeText={(address) => patch({ address })} />
          <Field label="Instagram" value={s.instagram} onChangeText={(instagram) => patch({ instagram })} autoCapitalize="none" />
        </Grid>
      </Card>

      <SectionTitle title="Demo" />
      <Card>
        <Stack gap={S.sm}>
          <Txt variant="small">This demo keeps its data on this device. Reset to start the walkthrough again with fresh sample bookings.</Txt>
          <Row gap={S.sm} wrap>
            <Button variant="danger" icon="refresh" title="Reset demo data" onPress={() => confirm('Reset demo data?', 'All changes will be lost.', () => { store.resetDemo(); router.replace('/'); }, 'Reset')} />
            <Button variant="ghost" icon="log-out-outline" title="Sign out" onPress={() => { signOut(); router.replace('/'); }} />
          </Row>
        </Stack>
      </Card>
    </Screen>
  );
}
