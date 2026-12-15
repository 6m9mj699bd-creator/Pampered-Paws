import { router } from 'expo-router';
import { useState } from 'react';

import { blankPet } from '@/features/pet-form';
import { StayBuilder } from '@/features/stay-builder';
import type { Pet } from '@/lib/types';
import { Button, Chips, Field, IconButton, Row, Stack, Txt } from '@/ui/kit';
import { PublicPage } from '@/ui/site';
import { C, S } from '@/ui/theme';

/** Public price estimator: quick pets, no account needed. */
export default function Estimate() {
  const [pets, setPets] = useState<Pet[]>([blankPet('guest', 'dog', 'Dog 1'), blankPet('guest', 'cat', 'Cat 1')]);
  const update = (id: string, patch: Partial<Pet>) => setPets((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const editor = (species: 'dog' | 'cat') => {
    const mine = pets.filter((p) => p.species === species);
    const label = species === 'dog' ? 'Dog' : 'Cat';
    return (
      <Stack gap={S.md}>
        {mine.map((p, i) => (
          <Stack key={p.id} gap={S.sm} style={{ padding: S.md, borderRadius: 12, backgroundColor: C.bg }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="label">{label} {i + 1}</Txt>
              {mine.length > 1 ? <IconButton icon="close" label={`Remove ${label} ${i + 1}`} onPress={() => setPets((l) => l.filter((x) => x.id !== p.id))} /> : null}
            </Row>
            {species === 'dog' ? (
              <Row gap={S.md} wrap>
                <Field label="Weight (lbs)" keyboardType="numeric" value={p.weight == null ? '' : String(p.weight)} placeholder="For bath pricing"
                  onChangeText={(v) => { const n = parseFloat(v); update(p.id, { weight: Number.isFinite(n) ? n : null }); }} />
                <Stack gap={6}>
                  <Txt variant="label">Coat</Txt>
                  <Chips value={p.coat} onChange={(coat) => update(p.id, { coat })} options={[{ value: 'short', label: 'Short' }, { value: 'long', label: 'Long' }]} />
                </Stack>
                <Stack gap={6}>
                  <Txt variant="label">Sex</Txt>
                  <Chips value={p.sex || 'male'} onChange={(sex) => update(p.id, { sex })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
                </Stack>
              </Row>
            ) : null}
          </Stack>
        ))}
        {mine.length < 4 ? (
          <Button small variant="soft" icon="add" title={`Add another ${species}`} onPress={() => setPets((l) => [...l, blankPet('guest', species, `${label} ${mine.length + 1}`)])} />
        ) : null}
      </Stack>
    );
  };

  return (
    <PublicPage>
      <Stack gap={S.sm}>
        <Txt variant="eyebrow">Price estimate</Txt>
        <Txt variant="display" style={{ fontSize: 34, lineHeight: 40 }}>What will my pet’s stay cost?</Txt>
        <Txt color={C.muted}>Pick a service and dates to see a live estimate. Ready to book? Create a free account and send your request in the app.</Txt>
      </Stack>
      <StayBuilder
        mode="estimate"
        pets={pets}
        petEditor={editor}
        footer={<Button full icon="calendar" title="Book this stay" onPress={() => router.push('/sign-up')} />}
      />
    </PublicPage>
  );
}
