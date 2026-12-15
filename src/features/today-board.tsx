/** The "Today" board: arrivals, departures, shuttle runs and who's in house. */
import { BookingRow, openBooking } from '@/features/bookings';
import { todayBoard } from '@/features/today';
import { fmtDate, plural, todayStr } from '@/lib/dates';
import { balanceDue } from '@/lib/pricing';
import { useLookups, useSession, useStore } from '@/lib/store';
import { Button, EmptyState, Grid, Notice, SectionTitle, Stack, Stat, Txt } from '@/ui/kit';
import { S } from '@/ui/theme';

export function TodayBoard() {
  const store = useStore();
  const { user: me } = useSession();
  const { petNames, user } = useLookups();
  if (!me) return null;
  const t = todayStr();
  const d = todayBoard(store.bookings, t);
  const role = me.role;
  const petsCount = (list: typeof d.inHouse) => list.reduce((n, b) => n + b.petIds.length, 0);

  return (
    <Stack gap={S.lg}>
      <Grid min={150} gap={S.md}>
        <Stat icon="home-outline" label="In house" value={petsCount(d.inHouse)} />
        <Stat icon="log-in-outline" label="Arriving" value={petsCount(d.arrivals)} tone="warn" />
        <Stat icon="log-out-outline" label="Going home" value={petsCount(d.departures)} tone="ok" />
        <Stat icon="sunny-outline" label="Daycare" value={petsCount(d.daycare)} />
      </Grid>

      <Stack gap={S.sm}>
        <SectionTitle title={`Arrivals · ${d.arrivals.length}`} />
        {d.arrivals.length ? d.arrivals.map((b) => (
          <BookingRow key={b.id} b={b} role={role} showOwner right={
            <Button small icon="log-in-outline" title="Check in" onPress={() => store.setStatus(b.id, 'checked-in', me.id)} />
          } />
        )) : <EmptyState icon="checkmark-done-outline" title="Everyone’s checked in" />}
      </Stack>

      <Stack gap={S.sm}>
        <SectionTitle title={`Going home · ${d.departures.length}`} />
        {d.departures.length ? d.departures.map((b) => {
          const due = balanceDue(b);
          return (
            <BookingRow key={b.id} b={b} role={role} showOwner right={
              due > 0
                ? <Button small variant="soft" icon="storefront-outline" title="Take payment" onPress={() => openBooking(role, b.id)} />
                : <Button small icon="log-out-outline" title="Check out" onPress={() => store.setStatus(b.id, 'checked-out', me.id)} />
            } />
          );
        }) : <EmptyState icon="happy-outline" title="No pick-ups left today" />}
        {d.checkedOutToday.length ? <Txt variant="small">Already went home today: {d.checkedOutToday.map((b) => petNames(b)).join(', ')}</Txt> : null}
      </Stack>

      {d.shuttle.length ? (
        <Stack gap={S.sm}>
          <SectionTitle title="Pet shuttle runs" />
          {d.shuttle.map(({ b, leg }) => {
            const o = user(b.customerId);
            return (
              <Notice key={b.id + leg} tone="brand" icon="car-outline">
                {leg}: {petNames(b)} · {o?.name} · {o?.address ?? 'address on file'} · {o?.phone}
              </Notice>
            );
          })}
        </Stack>
      ) : null}

      <Stack gap={S.sm}>
        <SectionTitle title={`In house · ${plural(petsCount(d.inHouse), 'pet')}`} />
        {d.inHouse.length ? d.inHouse.map((b) => <BookingRow key={b.id} b={b} role={role} showOwner />) : <EmptyState icon="bed-outline" title="No pets in house" />}
      </Stack>
      <Txt variant="small">{fmtDate(t, { long: true, year: true })}</Txt>
    </Stack>
  );
}

