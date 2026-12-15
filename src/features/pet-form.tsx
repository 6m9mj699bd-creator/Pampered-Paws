/** Pet profile form, used by customers (My Pets) and the team (client detail). */
import { useState } from 'react';

import { uid } from '@/lib/seed';
import type { Pet, Species } from '@/lib/types';
import { Button, Check, Chips, DateField, Divider, Field, Notice, Row, Stack, Txt } from '@/ui/kit';
import { S } from '@/ui/theme';

export function blankPet(ownerId: string, species: Species = 'dog', name = ''): Pet {
  return {
    id: uid('p'), ownerId, name, species, breed: '', age: '', weight: null, sex: '', fixed: true, coat: 'short',
    feeding: '', medications: '', notes: '', vaccines: { rabies: null, distemper: null, bordetella: null },
  };
}

export function PetForm({ initial, onSave, onCancel, onDelete }: { initial: Pet; onSave: (p: Pet) => void; onCancel?: () => void; onDelete?: () => void }) {
  const [p, setP] = useState<Pet>(initial);
  const [error, setError] = useState('');
  const set = <K extends keyof Pet>(k: K, v: Pet[K]) => setP((x) => ({ ...x, [k]: v }));
  const setVax = (k: keyof Pet['vaccines'], v: string) => setP((x) => ({ ...x, vaccines: { ...x.vaccines, [k]: v || null } }));

  const save = () => {
    if (!p.name.trim()) return setError('Please add a name.');
    setError('');
    onSave({ ...p, name: p.name.trim() });
  };

  return (
    <Stack gap={S.md}>
      <Chips<Species> value={p.species} onChange={(v) => set('species', v)} options={[{ value: 'dog', label: 'Dog', icon: 'paw' }, { value: 'cat', label: 'Cat', icon: 'paw-outline' }]} />
      <Row gap={S.md} wrap>
        <Field label="Name" value={p.name} onChangeText={(v) => set('name', v)} placeholder="Biscuit" />
        <Field label="Breed" value={p.breed} onChangeText={(v) => set('breed', v)} placeholder="Golden Retriever" />
      </Row>
      <Row gap={S.md} wrap>
        <Field label="Age" value={p.age} onChangeText={(v) => set('age', v)} placeholder="3 years" />
        <Field label="Weight (lbs)" value={p.weight == null ? '' : String(p.weight)} keyboardType="numeric"
          onChangeText={(v) => { const n = parseFloat(v); set('weight', Number.isFinite(n) ? n : null); }} placeholder="55" />
      </Row>
      <Txt variant="label">Sex</Txt>
      <Chips value={p.sex || 'unknown'} onChange={(v) => set('sex', v === 'unknown' ? '' : v)} options={[
        { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'unknown', label: 'Not set' },
      ]} />
      <Check label="Spayed / neutered" value={p.fixed} onChange={(v) => set('fixed', v)} />
      {p.species === 'dog' ? (
        <>
          <Txt variant="label">Coat (for bath pricing)</Txt>
          <Chips value={p.coat} onChange={(v) => set('coat', v)} options={[{ value: 'short', label: 'Short coat' }, { value: 'long', label: 'Long / double coat' }]} />
        </>
      ) : null}
      <Divider />
      <Field label="Feeding instructions" value={p.feeding} onChangeText={(v) => set('feeding', v)} multiline placeholder="1 cup morning and evening, own food" />
      <Field label="Medications" value={p.medications} onChangeText={(v) => set('medications', v)} multiline placeholder="None" />
      <Field label="Notes for our team" value={p.notes} onChangeText={(v) => set('notes', v)} multiline placeholder="Loves tennis balls, nervous with thunder…" />
      <Divider />
      <Txt variant="h3">Vaccinations</Txt>
      <Txt variant="small">Enter the date each vaccine expires. We need rabies, distemper{p.species === 'dog' ? ' and bordetella' : ''} to be current for the whole stay.</Txt>
      <Row gap={S.md} wrap>
        <DateField label="Rabies expires" value={p.vaccines.rabies ?? ''} onChange={(v) => setVax('rabies', v)} />
        <DateField label={p.species === 'cat' ? 'FVRCP expires' : 'Distemper expires'} value={p.vaccines.distemper ?? ''} onChange={(v) => setVax('distemper', v)} />
        {p.species === 'dog' ? <DateField label="Bordetella expires" value={p.vaccines.bordetella ?? ''} onChange={(v) => setVax('bordetella', v)} /> : null}
      </Row>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      <Row gap={S.sm} wrap>
        <Button icon="checkmark" title="Save pet" onPress={save} />
        {onCancel ? <Button variant="ghost" title="Cancel" onPress={onCancel} /> : null}
        {onDelete ? <Button variant="danger" icon="trash-outline" title="Remove" onPress={onDelete} /> : null}
      </Row>
    </Stack>
  );
}
