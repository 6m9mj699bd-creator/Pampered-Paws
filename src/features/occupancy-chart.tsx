/** Next-14-days suite occupancy: one series, one hue, hover/tap for the exact value. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { addDays, dow, fmtDate, todayStr, WEEKDAYS_SHORT } from '@/lib/dates';
import { suitesUsed } from '@/lib/pricing';
import { useStore } from '@/lib/store';
import { Row, Stack, Txt } from '@/ui/kit';
import { C, S } from '@/ui/theme';

const H = 120;

export function OccupancyChart({ days = 14 }: { days?: number }) {
  const { bookings, settings } = useStore();
  const t = todayStr();
  const capacity = settings.suites.reduce((n, s) => n + s.count, 0);
  const data = Array.from({ length: days }, (_, i) => {
    const d = addDays(t, i);
    const used = settings.suites.reduce((n, s) => n + suitesUsed(bookings, s.id, d), 0);
    return { d, used, pct: capacity ? used / capacity : 0 };
  });
  const [sel, setSel] = useState(0);
  const cur = data[sel];
  const peak = data.reduce((a, b) => (b.used > a.used ? b : a), data[0]);

  return (
    <Stack gap={S.sm}>
      <Row style={{ justifyContent: 'space-between' }} wrap>
        <Txt variant="label">{fmtDate(cur.d)}: {cur.used} of {capacity} suites ({Math.round(cur.pct * 100)}%)</Txt>
        <Txt variant="small">Busiest: {fmtDate(peak.d)} · {peak.used} suites</Txt>
      </Row>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: C.line }}>
        {data.map((x, i) => (
          <Pressable
            key={x.d}
            onPress={() => setSel(i)}
            onHoverIn={() => setSel(i)}
            accessibilityLabel={`${fmtDate(x.d)}: ${x.used} of ${capacity} suites booked`}
            style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
            <View
              style={{
                width: '62%', maxWidth: 22, minHeight: x.used ? 3 : 0,
                height: `${Math.round(x.pct * 100)}%`,
                backgroundColor: i === sel ? C.brandDark : C.brandBright,
                borderTopLeftRadius: 4, borderTopRightRadius: 4,
              }}
            />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {data.map((x, i) => (
          <Txt key={x.d} variant="small" center style={{ flex: 1, fontSize: 10, color: i === sel ? C.ink : C.muted }}>
            {i === 0 ? 'Today' : WEEKDAYS_SHORT[dow(x.d)].slice(0, 2)}
          </Txt>
        ))}
      </View>
    </Stack>
  );
}
