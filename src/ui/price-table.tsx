import { View } from 'react-native';

import { Row, Txt } from './kit';
import { C } from './theme';

/** A simple price table that works the same on phones and the web. */
export function PriceTable({ head, rows }: { head?: string[]; rows: (string | { label: string; sub?: string })[][] }) {
  return (
    <View>
      {head ? (
        <Row style={{ borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 8 }}>
          {head.map((h, i) => (
            <Txt key={h + i} variant="eyebrow" color={C.muted} style={{ flex: i === 0 ? 2.2 : 1, textAlign: i === 0 ? 'left' : 'right', fontSize: 10 }}>{h}</Txt>
          ))}
        </Row>
      ) : null}
      {rows.map((r, ri) => (
        <Row key={ri} style={{ borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 9 }} center={false}>
          {r.map((cell, i) => (
            <View key={i} style={{ flex: i === 0 ? 2.2 : 1 }}>
              {typeof cell === 'string' ? (
                <Txt style={{ textAlign: i === 0 ? 'left' : 'right' }}>{cell}</Txt>
              ) : (
                <>
                  <Txt variant="label">{cell.label}</Txt>
                  {cell.sub ? <Txt variant="small">{cell.sub}</Txt> : null}
                </>
              )}
            </View>
          ))}
        </Row>
      ))}
    </View>
  );
}
