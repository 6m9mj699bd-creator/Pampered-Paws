import { router } from 'expo-router';
import { fmtMoney } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { Button, Card, Grid, Row, Stack, Txt } from '@/ui/kit';
import { PriceTable } from '@/ui/price-table';
import { PublicPage } from '@/ui/site';
import { C, S } from '@/ui/theme';

export default function Services() {
  const { settings: s } = useStore();
  const money = (n: number | null | undefined) => (n == null ? '—' : fmtMoney(n));
  const dogSuites = s.suites.filter((x) => x.species === 'dog');
  const cat = s.suites.find((x) => x.species === 'cat');
  const b = s.baths;
  const bathLabel = (i: number) => (b[i].upTo == null ? `${b[i - 1].upTo}+ lbs` : `${i === 0 ? 0 : b[i - 1].upTo}–${b[i].upTo} lbs`);

  return (
    <PublicPage>
      <Stack gap={S.sm}>
        <Txt variant="eyebrow">Services & rates</Txt>
        <Txt variant="display" style={{ fontSize: 34, lineHeight: 40 }}>Boarding, Grooming, Daycare & Training</Txt>
        <Txt color={C.muted}>All requests are approved by our team. We fill up fast for weekends and holidays, so book ahead!</Txt>
        <Row gap={S.sm} wrap style={{ marginTop: S.sm }}>
          <Button title="Book in the app" icon="calendar" onPress={() => router.push('/sign-in')} />
          <Button variant="ghost" title="Get a price estimate" onPress={() => router.push('/estimate')} />
        </Row>
      </Stack>

      <Card>
        <Stack gap={S.md}>
          <Txt variant="h2">Overnight boarding</Txt>
          <Txt>Most boarding facilities only let your dog out twice a day with little interaction. At The Pampered Paw, play is built into every stay at no extra cost.</Txt>
          <PriceTable
            head={['Suite (per night)', '1 dog', '2 dogs', '3 dogs', '4 dogs']}
            rows={dogSuites.flatMap((x) => [
              [{ label: x.name, sub: x.blurb }, ...[0, 1, 2, 3].map((i) => money(x.rates[i]))],
              [{ label: '', sub: 'Holiday season' }, ...[0, 1, 2, 3].map((i) => money(x.high[i]))],
            ])}
          />
          {cat ? (
            <PriceTable head={['Cat boarding (per night)', '1 cat', '2 cats']} rows={[[{ label: cat.name, sub: cat.blurb }, money(cat.rates[0]), money(cat.rates[1])]]} />
          ) : null}
          <Txt variant="small">
            Multiple pets sharing a suite get the shared rate. In-house food {fmtMoney(s.foodPerCup)}/cup if your pet runs out. Females in heat {fmtMoney(s.heatFee)}/day.
          </Txt>
        </Stack>
      </Card>

      <Grid min={320}>
        <Card>
          <Stack gap={S.md}>
            <Txt variant="h2">Doggie daycare</Txt>
            <Txt variant="small">Monday–Friday, 7:30 am–5:45 pm. Dogs over 8 months must be spayed or neutered.</Txt>
            <PriceTable rows={[
              ['Full day (5+ hours)', fmtMoney(s.daycare.full)],
              ['Half day (under 5 hours)', fmtMoney(s.daycare.half)],
              ['10-day package', `${fmtMoney(s.daycare.pack10)}`],
              ['20-day package', `${fmtMoney(s.daycare.pack20)}`],
            ]} />
          </Stack>
        </Card>
        <Card>
          <Stack gap={S.md}>
            <Txt variant="h2">Grooming & spa</Txt>
            <Txt variant="small">Full grooms include haircut or brush out, nails, sanitary trim, ears, glands and a bath. Call {s.phone} for a grooming quote.</Txt>
            <PriceTable rows={[
              ...b.map((t, i) => [`Bath · ${bathLabel(i)}`, t.short === t.long ? fmtMoney(t.short) : `${fmtMoney(t.short)} / ${fmtMoney(t.long)} long`]),
              ['Nail trim', fmtMoney(s.spa.nails)],
              ['Ear cleaning', fmtMoney(s.spa.ears)],
              ['Anal glands (with bath)', fmtMoney(s.spa.glands)],
              ['Nail Club (unlimited, 1 year)', fmtMoney(s.spa.nailClub)],
            ]} />
          </Stack>
        </Card>
      </Grid>

      <Grid min={280}>
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Dog training</Txt>
            <Txt variant="small">3-week and 6-week basic obedience, training-only or play-and-train. One-on-one work with videos and homework for you.</Txt>
            <PriceTable rows={[['30-min add-on session', fmtMoney(s.training.addon30)], ['15-min add-on session', fmtMoney(s.training.addon15)]]} />
          </Stack>
        </Card>
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Dog walking</Txt>
            <PriceTable head={['Walk', '1 dog', '2 dogs']} rows={['15 min', '25 min', '50 min'].map((l, i) => [l, fmtMoney(s.walking.one[i]), fmtMoney(s.walking.two[i])])} />
            <Txt variant="small">Starts with a free consultation.</Txt>
          </Stack>
        </Card>
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Pet shuttle</Txt>
            <PriceTable head={['Distance', 'One way', 'Round']} rows={[
              ['Within 10 mi', fmtMoney(s.shuttle.oneWay10), fmtMoney(s.shuttle.round10)],
              ['10–15 mi', fmtMoney(s.shuttle.oneWay15), fmtMoney(s.shuttle.round15)],
            ]} />
            <Txt variant="small">Mon–Fri, 7:45–9:30 am & 3:00–4:30 pm. Over 15 miles: call for a quote.</Txt>
          </Stack>
        </Card>
      </Grid>
    </PublicPage>
  );
}
