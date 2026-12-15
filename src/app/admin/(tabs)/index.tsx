import { router } from 'expo-router';

import { BookingRow } from '@/features/bookings';
import { OccupancyChart } from '@/features/occupancy-chart';
import { todayBoard } from '@/features/today';
import { addDays, fmtDate, fmtMoney, todayStr, toStr } from '@/lib/dates';
import { balanceDue, capacityProblem, vaccineProblems } from '@/lib/pricing';
import { useLookups, useSession, useStore } from '@/lib/store';
import { Button, Card, EmptyState, Grid, Notice, PageHeader, Row, Screen, SectionTitle, Stack, Stat, Txt } from '@/ui/kit';
import { S } from '@/ui/theme';

export default function Dashboard() {
  const store = useStore();
  const { user: me } = useSession();
  const { petsOf } = useLookups();
  if (!me) return null;
  const t = todayStr();
  const board = todayBoard(store.bookings, t);
  const requests = store.bookings.filter((b) => b.status === 'requested').sort((a, b) => a.start.localeCompare(b.start));

  // Money in the last 30 days, by how it was paid.
  const since = addDays(t, -30);
  const payments = store.bookings.flatMap((b) => b.payments).filter((p) => toStr(new Date(p.at)) >= since);
  const online = payments.filter((p) => p.method === 'online').reduce((n, p) => n + p.amount, 0);
  const kiosk = payments.filter((p) => p.method === 'in-person').reduce((n, p) => n + p.amount, 0);
  const outstanding = store.bookings.filter((b) => ['approved', 'checked-in', 'checked-out'].includes(b.status)).reduce((n, b) => n + balanceDue(b), 0);

  // Vaccines that will lapse during an upcoming or current stay.
  const vaxAlerts = store.bookings
    .filter((b) => ['requested', 'approved', 'checked-in'].includes(b.status))
    .flatMap((b) => petsOf(b).map((p) => ({ b, p, v: vaccineProblems(p, b.end) })))
    .filter((x) => x.v.length);

  const tasksToday = store.tasks.filter((x) => x.date === t);
  const tasksDone = tasksToday.filter((x) => x.done).length;

  return (
    <Screen>
      <PageHeader eyebrow="Owner dashboard" title={store.settings.name} subtitle="Everything happening at the resort, at a glance."
        right={<Button variant="ghost" icon="today-outline" title="Open team view" onPress={() => router.push('/staff')} />} />

      <Grid min={170} gap={S.md}>
        <Stat icon="mail-unread-outline" label="Requests to review" value={requests.length} tone={requests.length ? 'warn' : 'ok'} onPress={() => router.push('/admin/bookings')} />
        <Stat icon="bed-outline" label="Pets staying tonight" value={board.tonight.reduce((n, b) => n + b.petIds.length, 0)} />
        <Stat icon="log-in-outline" label="Arrivals today" value={board.arrivals.reduce((n, b) => n + b.petIds.length, 0)} onPress={() => router.push('/staff')} />
        <Stat icon="checkbox-outline" label="Team tasks done" value={`${tasksDone}/${tasksToday.length}`} onPress={() => router.push('/admin/team')} />
      </Grid>

      <Stack gap={S.sm}>
        <SectionTitle title={`Needs your approval · ${requests.length}`} />
        {requests.length ? requests.map((b) => {
          const clash = capacityProblem(b, store.bookings, store.settings, b.id);
          return (
            <Stack key={b.id} gap={6}>
              <BookingRow b={b} role="owner" showOwner right={
                <Row gap={6}>
                  <Button small icon="checkmark" title="Approve" onPress={() => store.setStatus(b.id, 'approved', me.id)} />
                  <Button small variant="danger" title="Decline" onPress={() => store.setStatus(b.id, 'declined', me.id)} />
                </Row>
              } />
              {clash ? <Notice tone="warn" icon="alert-circle">Approving this would overbook on {fmtDate(clash)}.</Notice> : null}
            </Stack>
          );
        }) : <EmptyState icon="checkmark-done-outline" title="You’re all caught up" />}
      </Stack>

      <Grid min={340} gap={S.md}>
        <Card>
          <Stack gap={S.md}>
            <Txt variant="h2">Suite occupancy · next 14 days</Txt>
            <OccupancyChart />
          </Stack>
        </Card>
        <Card>
          <Stack gap={S.md}>
            <Txt variant="h2">Payments · last 30 days</Txt>
            <Txt variant="display" style={{ fontSize: 36 }}>{fmtMoney(online + kiosk)}</Txt>
            <Grid min={150} gap={S.sm}>
              <Stat icon="card-outline" label="Paid online" value={fmtMoney(online)} />
              <Stat icon="storefront-outline" label="Front desk kiosk" value={fmtMoney(kiosk)} />
            </Grid>
            <Txt variant="small">All payments run through Square, either online checkout in the app or the kiosk at the front desk. Still owed on approved and current stays: {fmtMoney(outstanding)}</Txt>
          </Stack>
        </Card>
      </Grid>

      {vaxAlerts.length ? (
        <Stack gap={S.sm}>
          <SectionTitle title="Vaccine records needed" />
          {vaxAlerts.map(({ b, p, v }) => (
            <Row key={b.id + p.id} gap={S.sm}>
              <Stack style={{ flex: 1 }}>
                <Notice tone="warn" icon="medkit-outline">{p.name}: {v.join(', ')} missing or expiring before the stay ending {fmtDate(b.end)}.</Notice>
              </Stack>
              <Button small variant="ghost" title="View client" onPress={() => router.push(`/admin/client/${b.customerId}`)} />
            </Row>
          ))}
        </Stack>
      ) : null}
    </Screen>
  );
}
