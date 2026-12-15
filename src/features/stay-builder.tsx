/** Service, dates, pets and extras, with a live price. Used by the public
 *  estimator and the customer's booking screen so prices always agree. */
import { ReactNode, useState } from 'react';
import { View } from 'react-native';

import { addDays, fmtDate, fmtMoney, fmtRange, isWeekend, todayStr } from '@/lib/dates';
import { billedDates, capacityProblem, getSuite, hoursNotes, isHighSeason, isStay, quote, SERVICE_NAMES, StayDraft } from '@/lib/pricing';
import { useStore } from '@/lib/store';
import type { Pet, ServiceType, Shuttle, SpaAddOns } from '@/lib/types';
import { Avatar, Button, Card, Check, Chips, DateField, Divider, Field, Notice, Row, Stack, Txt, useWide } from '@/ui/kit';
import { petPhoto } from '@/ui/photos';
import { C, S } from '@/ui/theme';

export interface StayBuilderProps {
  pets: Pet[];
  mode: 'estimate' | 'book';
  initialService?: ServiceType;
  /** Estimate mode: parent edits the pets list; every pet of the service's species is priced. */
  petEditor?: (species: 'dog' | 'cat') => ReactNode;
  onSubmit?: (draft: StayDraft, pets: Pet[], notes: string) => void;
  footer?: ReactNode;
}

export function StayBuilder({ pets, mode, initialService = 'boarding', petEditor, onSubmit, footer }: StayBuilderProps) {
  const { settings: s, bookings } = useStore();
  const wide = useWide(900);
  const [service, setService] = useState<ServiceType>(initialService);
  const [suite, setSuite] = useState('4x4');
  const [share, setShare] = useState(true);
  const [daycareType, setDaycareType] = useState<'full' | 'half'>('full');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [spa, setSpa] = useState<Record<string, SpaAddOns>>({});
  const [inHeat, setInHeat] = useState<string[]>([]);
  const [shuttle, setShuttle] = useState<Shuttle>({ type: 'none', distance: '10' });
  const [houseFood, setHouseFood] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const species = service === 'cat' ? 'cat' : 'dog';
  const eligible = pets.filter((p) => p.species === species);
  const chosen = mode === 'estimate' ? eligible : eligible.filter((p) => picked.includes(p.id));
  const stay = isStay({ service });
  const effectiveEnd = service === 'daycare' && !end ? start : end;

  const draft: StayDraft = {
    service, suite: service === 'cat' ? 'cat' : service === 'boarding' ? suite : null,
    share: stay && share, daycareType, start, end: effectiveEnd, spa, inHeat: inHeat.filter((id) => chosen.some((p) => p.id === id)), shuttle, houseFood,
  };
  const q = quote(draft, chosen, s);
  const dates = billedDates(draft);

  const notices: { tone: 'brand' | 'warn' | 'bad'; text: string }[] = [];
  if (start && effectiveEnd && !dates.length) notices.push({ tone: 'bad', text: stay ? 'Pick-up must be after drop-off.' : 'Daycare is open Monday–Friday. Please pick a weekday.' });
  if (dates.length) {
    if (mode === 'book' && chosen.length) {
      const clash = capacityProblem({ ...draft, petIds: chosen.map((p) => p.id) }, bookings, s);
      if (clash) notices.push({ tone: 'warn', text: `We’re nearly full around ${fmtDate(clash)}. Send your request anyway and we’ll do our best or add you to the waitlist.` });
    }
    if (stay && dates.some((d) => isHighSeason(d, s))) notices.push({ tone: 'brand', text: 'Some nights fall in our holiday season, so holiday rates apply.' });
    notices.push({ tone: 'brand', text: hoursNotes(draft).join(' ') });
    if (shuttle.type !== 'none' && (isWeekend(start) || isWeekend(effectiveEnd))) notices.push({ tone: 'warn', text: 'The pet shuttle runs Monday–Friday only.' });
  }
  if (service === 'daycare' && chosen.some((p) => !p.fixed)) notices.push({ tone: 'warn', text: 'Dogs over 8 months old must be spayed or neutered to attend daycare.' });
  const suiteObj = getSuite(s, draft.suite);
  if (stay && share && chosen.length > 1 && suiteObj && suiteObj.rates[chosen.length - 1] == null)
    notices.push({ tone: 'bad', text: `The ${suiteObj.name} fits up to ${suiteObj.rates.filter((r) => r != null).length} pets sharing. Choose a bigger suite or separate suites.` });

  const toggleSpa = (petId: string, key: keyof SpaAddOns, on: boolean) =>
    setSpa((cur) => {
      const next = { ...(cur[petId] || {}), [key]: on };
      if (key === 'glands' && on) next.bath = true; // anal glands require a bath
      if (key === 'bath' && !on) next.glands = false;
      return { ...cur, [petId]: next };
    });

  const submit = () => {
    const errs: string[] = [];
    if (!chosen.length) errs.push(`Choose at least one ${species}.`);
    if (!dates.length) errs.push(stay ? 'Choose drop-off and pick-up dates.' : 'Choose a weekday for daycare.');
    if (start && start < todayStr()) errs.push('Dates can’t be in the past.');
    notices.filter((n) => n.tone === 'bad').forEach((n) => errs.push(n.text));
    if (chosen.some((p) => spa[p.id]?.bath && !p.weight)) errs.push('Add a weight to each pet getting a bath (in My Pets) so we can price it.');
    setErrors(errs);
    if (!errs.length) onSubmit?.(draft, chosen, notes);
  };

  const form = (
    <Stack gap={S.lg} style={{ flex: 1.6 }}>
      <Card>
        <Stack gap={S.md}>
          <Txt variant="h3">Service</Txt>
          <Chips<ServiceType>
            value={service}
            onChange={(v) => { setService(v); setErrors([]); }}
            options={[
              { value: 'boarding', label: 'Dog boarding', icon: 'moon-outline' },
              { value: 'daycare', label: 'Daycare', icon: 'sunny-outline' },
              { value: 'cat', label: 'Cat boarding', icon: 'paw-outline' },
            ]}
          />
          {service === 'boarding' ? (
            <Stack gap={S.sm}>
              <Txt variant="label">Suite</Txt>
              <Chips value={suite} onChange={setSuite} options={s.suites.filter((x) => x.species === 'dog').map((x) => ({ value: x.id, label: `${x.name} · from ${fmtMoney(x.rates[0] ?? 0)}` }))} />
              <Txt variant="small">{suiteObj?.blurb}</Txt>
            </Stack>
          ) : null}
          {service === 'daycare' ? (
            <Chips value={daycareType} onChange={setDaycareType} options={[
              { value: 'full', label: `Full day (5+ hrs) · ${fmtMoney(s.daycare.full)}` },
              { value: 'half', label: `Half day · ${fmtMoney(s.daycare.half)}` },
            ]} />
          ) : null}
          <Row gap={S.md} wrap>
            <DateField label={stay ? 'Drop-off' : 'First day'} value={start} onChange={(d) => { setStart(d); if (end && end <= d && stay) setEnd(''); }} />
            <DateField label={stay ? 'Pick-up' : 'Last day (optional)'} value={end} min={start ? (stay ? addDays(start, 1) : start) : undefined} onChange={setEnd} />
          </Row>
        </Stack>
      </Card>

      <Card>
        <Stack gap={S.md}>
          <Txt variant="h3">{species === 'cat' ? 'Your cats' : 'Your dogs'}</Txt>
          {petEditor?.(species)}
          {mode === 'book' ? (
            eligible.length ? (
              <Row wrap gap={S.sm}>
                {eligible.map((p) => {
                  const on = picked.includes(p.id);
                  return (
                    <Button key={p.id} small variant={on ? 'primary' : 'ghost'} icon={on ? 'checkmark-circle' : 'ellipse-outline'} title={p.name}
                      onPress={() => setPicked((cur) => (on ? cur.filter((x) => x !== p.id) : [...cur, p.id]))} />
                  );
                })}
              </Row>
            ) : (
              <Notice tone="warn" icon="paw">Add a {species} in My Pets first.</Notice>
            )
          ) : null}
          {stay && chosen.length > 1 ? <Check label={`My ${species === 'cat' ? 'cats' : 'dogs'} will share one suite`} value={share} onChange={setShare} /> : null}

          {species === 'dog' && chosen.length ? (
            <Stack gap={S.md}>
              <Divider />
              <Txt variant="label">Spa add-ons (done before pick-up)</Txt>
              {chosen.map((p) => (
                <Stack key={p.id} gap={4}>
                  <Row gap={S.sm}>
                    <Avatar photo={petPhoto(p.photo)} name={p.name} size={28} />
                    <Txt variant="h3">{p.name}</Txt>
                  </Row>
                  <Row wrap gap={S.lg}>
                    <Check label="Bath" value={!!spa[p.id]?.bath} onChange={(v) => toggleSpa(p.id, 'bath', v)} />
                    <Check label="Nail trim" value={!!spa[p.id]?.nails} onChange={(v) => toggleSpa(p.id, 'nails', v)} />
                    <Check label="Ears" value={!!spa[p.id]?.ears} onChange={(v) => toggleSpa(p.id, 'ears', v)} />
                    <Check label="Anal glands" value={!!spa[p.id]?.glands} onChange={(v) => toggleSpa(p.id, 'glands', v)} />
                    {p.sex === 'female' ? (
                      <Check label="In heat" value={inHeat.includes(p.id)} onChange={(v) => setInHeat((cur) => (v ? [...cur, p.id] : cur.filter((x) => x !== p.id)))} />
                    ) : null}
                  </Row>
                </Stack>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Card>

      <Card>
        <Stack gap={S.md}>
          <Txt variant="h3">Extras</Txt>
          <Txt variant="label">Pet shuttle</Txt>
          <Chips value={shuttle.type} onChange={(type) => setShuttle((x) => ({ ...x, type }))} options={[
            { value: 'none', label: 'No thanks' },
            { value: 'to', label: 'Pick up from home' },
            { value: 'from', label: 'Drop off at home' },
            { value: 'round', label: 'Round trip' },
          ]} />
          {shuttle.type !== 'none' ? (
            <Chips value={shuttle.distance} onChange={(distance) => setShuttle((x) => ({ ...x, distance }))} options={[
              { value: '10', label: 'Within 10 mi' },
              { value: '15', label: '10–15 mi' },
              { value: 'far', label: '15+ mi' },
            ]} />
          ) : null}
          <Check label={`Use The Pampered Paw’s food (${fmtMoney(s.foodPerCup)}/cup)`} value={houseFood} onChange={setHouseFood} />
          {mode === 'book' ? <Field label="Anything else we should know?" value={notes} onChangeText={setNotes} multiline placeholder="First stay, special routines, who's picking up…" /> : null}
        </Stack>
      </Card>
    </Stack>
  );

  const summary = (
    <Stack gap={S.md} style={{ flex: 1 }}>
      <Card style={{ borderColor: C.brandSoft }}>
        <Stack gap={S.sm}>
          <Txt variant="h2">{mode === 'book' ? 'Your request' : 'Estimate'}</Txt>
          <Txt variant="small">{SERVICE_NAMES[service]}{dates.length ? ` · ${fmtRange(start, effectiveEnd)}` : ''}</Txt>
          {dates.length && chosen.length ? (
            <>
              {q.lines.map((l) => (
                <Row key={l.label} style={{ justifyContent: 'space-between' }} center={false}>
                  <Txt variant="small" color={C.ink} style={{ flex: 1, marginRight: S.sm }}>{l.label}</Txt>
                  <Txt variant="label">{fmtMoney(l.amount)}</Txt>
                </Row>
              ))}
              <Divider />
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt variant="h3">Estimated total</Txt>
                <Txt variant="h2">{fmtMoney(q.total)}</Txt>
              </Row>
              {q.notes.map((n) => <Txt key={n} variant="small">• {n}</Txt>)}
            </>
          ) : (
            <Txt variant="small">{!chosen.length ? `Choose your ${species === 'cat' ? 'cats' : 'dogs'}` : 'Choose your dates'} to see the price.</Txt>
          )}
          {notices.map((n) => <Notice key={n.text} tone={n.tone} icon={n.tone === 'brand' ? 'information-circle' : 'alert-circle'}>{n.text}</Notice>)}
          {errors.length ? <Notice tone="bad" icon="alert-circle">{errors.join('\n')}</Notice> : null}
          {mode === 'book' ? <Button full icon="send" title="Send booking request" onPress={submit} /> : null}
          {footer}
        </Stack>
      </Card>
    </Stack>
  );

  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: S.lg, alignItems: 'flex-start' }}>
      <View style={{ flex: wide ? 1.6 : undefined, width: wide ? undefined : '100%' }}>{form}</View>
      <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%' }}>{summary}</View>
    </View>
  );
}
