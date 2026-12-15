/** Shared building blocks for the website and all three apps. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { ComponentProps, ReactNode, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addDays, monthTitle, todayStr, toStr, WEEKDAYS_SHORT, fmtDate } from '@/lib/dates';
import { STATUS_LABELS } from '@/lib/pricing';
import type { BookingStatus } from '@/lib/types';

import { C, F, MAX_WIDTH, R, S, shadow } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export { Ionicons };

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------
type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'eyebrow';
const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: F.head, fontSize: 40, lineHeight: 46, color: C.ink, letterSpacing: -0.5 },
  h1: { fontFamily: F.head, fontSize: 28, lineHeight: 34, color: C.ink, letterSpacing: -0.3 },
  h2: { fontFamily: F.head, fontSize: 21, lineHeight: 27, color: C.ink },
  h3: { fontFamily: F.bold, fontSize: 16, lineHeight: 22, color: C.ink },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
  label: { fontFamily: F.semibold, fontSize: 13, lineHeight: 18, color: C.ink },
  eyebrow: { fontFamily: F.bold, fontSize: 11, lineHeight: 14, color: C.brand, letterSpacing: 1.4, textTransform: 'uppercase' },
};

export function Txt({
  variant = 'body', color, style, children, numberOfLines, center,
}: { variant?: Variant; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; center?: boolean }) {
  return (
    <Text numberOfLines={numberOfLines} style={[variants[variant], color ? { color } : null, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
export function useWide(min = 760) {
  return useWindowDimensions().width >= min;
}

/** Scrollable page with safe-area padding and a centered max width. */
export function Screen({ children, scroll = true, maxWidth = MAX_WIDTH, edges = ['top'] }: {
  children: ReactNode; scroll?: boolean; maxWidth?: number; edges?: ('top' | 'bottom')[];
}) {
  const inner = <View style={[styles.container, { maxWidth }]}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: C.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: S.huge }} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

export function Stack({ gap = S.md, children, style }: { gap?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}
export function Row({ gap = S.sm, children, style, wrap, center = true }: { gap?: number; children: ReactNode; style?: StyleProp<ViewStyle>; wrap?: boolean; center?: boolean }) {
  return <View style={[{ flexDirection: 'row', gap, alignItems: center ? 'center' : 'flex-start' }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}
/** Responsive grid: items wrap at `min` width. */
export function Grid({ children, min = 260, gap = S.lg }: { children: ReactNode; min?: number; gap?: number }) {
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(windowWidth, MAX_WIDTH) - S.lg * 2);
  const cols = Math.max(1, Math.floor((width + gap) / (min + gap)));
  const itemWidth = (width - gap * (cols - 1)) / cols;
  const items = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {items.map((child, i) => (
        <View key={i} style={{ width: Math.floor(itemWidth) }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const body = [styles.card, padded && { padding: S.lg }, style];
  if (!onPress) return <View style={body}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [body, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      {children}
    </Pressable>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line, marginVertical: S.sm }} />;
}

export function PageHeader({ eyebrow, title, subtitle, right }: { eyebrow?: string; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }} wrap>
      <Stack gap={S.xs} style={{ flexShrink: 1, flexGrow: 1 }}>
        {eyebrow ? <Txt variant="eyebrow">{eyebrow}</Txt> : null}
        <Txt variant="h1">{title}</Txt>
        {subtitle ? <Txt variant="small">{subtitle}</Txt> : null}
      </Stack>
      {right}
    </Row>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: S.md }}>
      <Txt variant="h2">{title}</Txt>
      {action}
    </Row>
  );
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
type BtnVariant = 'primary' | 'ghost' | 'danger' | 'soft' | 'white';
export function Button({ title, onPress, variant = 'primary', small, icon, disabled, full, style }: {
  title: string; onPress?: () => void; variant?: BtnVariant; small?: boolean; icon?: IconName; disabled?: boolean; full?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = {
    primary: { bg: C.brand, fg: C.white, border: C.brand },
    ghost: { bg: C.surface, fg: C.ink, border: C.line },
    danger: { bg: C.surface, fg: C.bad, border: '#F0C7C3' },
    soft: { bg: C.brandSoft, fg: C.brandDark, border: C.brandSoft },
    white: { bg: C.white, fg: C.brand, border: C.white },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: v.bg, borderColor: v.border, paddingVertical: small ? 8 : 12, paddingHorizontal: small ? 14 : 20 },
        full && { alignSelf: 'stretch' },
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={small ? 15 : 18} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontFamily: F.semibold, fontSize: small ? 13 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = C.ink }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

export type Tone = 'brand' | 'ok' | 'warn' | 'bad' | 'muted';
const tones: Record<Tone, { bg: string; fg: string }> = {
  brand: { bg: C.brandSoft, fg: C.brandDark },
  ok: { bg: C.okSoft, fg: C.ok },
  warn: { bg: C.warnSoft, fg: C.warn },
  bad: { bg: C.badSoft, fg: C.bad },
  muted: { bg: '#EDF1F6', fg: C.muted },
};
export function Badge({ label, tone = 'brand', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={t.fg} /> : null}
      <Text style={{ color: t.fg, fontFamily: F.semibold, fontSize: 12 }}>{label}</Text>
    </View>
  );
}
const STATUS_TONE: Record<BookingStatus, Tone> = {
  requested: 'warn', approved: 'brand', declined: 'bad', 'checked-in': 'ok', 'checked-out': 'muted', cancelled: 'bad',
};
export function StatusBadge({ status }: { status: BookingStatus }) {
  return <Badge label={STATUS_LABELS[status]} tone={STATUS_TONE[status]} />;
}

export function Notice({ tone = 'brand', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  const t = tones[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg }]}>
      {icon ? <Ionicons name={icon} size={18} color={t.fg} style={{ marginTop: 1 }} /> : null}
      <Text style={{ color: t.fg, fontFamily: F.body, fontSize: 14, lineHeight: 20, flex: 1 }}>{children}</Text>
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void }) {
  return (
    <Row wrap gap={S.sm}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }}
            style={[styles.chip, on && { backgroundColor: C.brand, borderColor: C.brand }]}>
            {o.icon ? <Ionicons name={o.icon} size={15} color={on ? C.white : C.ink} /> : null}
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: on ? C.white : C.ink }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, secure, hint, autoCapitalize }: {
  label: string; value: string; onChangeText: (s: string) => void; placeholder?: string; multiline?: boolean;
  keyboardType?: ComponentProps<typeof TextInput>['keyboardType']; secure?: boolean; hint?: string;
  autoCapitalize?: ComponentProps<typeof TextInput>['autoCapitalize'];
}) {
  return (
    <View style={{ gap: 6, flexGrow: 1, flexBasis: 180 }}>
      <Txt variant="label">{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8C99AB"
        multiline={multiline}
        keyboardType={keyboardType}
        secureTextEntry={secure}
        autoCapitalize={autoCapitalize}
        accessibilityLabel={label}
        style={[styles.input, multiline && { minHeight: 84, textAlignVertical: 'top' }]}
      />
      {hint ? <Txt variant="small">{hint}</Txt> : null}
    </View>
  );
}

export function Check({ label, value, onChange, sub }: { label: string; value: boolean; onChange: (v: boolean) => void; sub?: string }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="checkbox" accessibilityState={{ checked: value }} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 4 }}>
      <View style={[styles.box, value && { backgroundColor: C.brand, borderColor: C.brand }]}>
        {value ? <Ionicons name="checkmark" size={15} color={C.white} /> : null}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Txt>{label}</Txt>
        {sub ? <Txt variant="small">{sub}</Txt> : null}
      </View>
    </Pressable>
  );
}

export function Avatar({ photo, name, size = 44, cat }: { photo?: number | null; name: string; size?: number; cat?: boolean }) {
  if (photo) return <Image source={photo} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
      {cat !== undefined ? <Ionicons name="paw" size={size * 0.45} color={C.brand} /> : <Text style={{ fontFamily: F.bold, color: C.brand, fontSize: size * 0.4 }}>{name.slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

export function Stat({ label, value, icon, tone = 'brand', onPress }: { label: string; value: string | number; icon: IconName; tone?: Tone; onPress?: () => void }) {
  const t = tones[tone];
  return (
    <Card onPress={onPress} style={{ flexGrow: 1 }}>
      <Row gap={S.md}>
        <View style={{ backgroundColor: t.bg, borderRadius: R.md, padding: 10 }}>
          <Ionicons name={icon} size={22} color={t.fg} />
        </View>
        <Stack gap={0}>
          <Txt variant="h1" style={{ fontSize: 26, lineHeight: 30 }}>{String(value)}</Txt>
          <Txt variant="small">{label}</Txt>
        </Stack>
      </Row>
    </Card>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S.xl, gap: S.sm }}>
      <View style={{ backgroundColor: C.brandSoft, borderRadius: R.pill, padding: 14 }}>
        <Ionicons name={icon} size={26} color={C.brand} />
      </View>
      <Txt variant="h3" center>{title}</Txt>
      {text ? <Txt variant="small" center>{text}</Txt> : null}
      {action}
    </View>
  );
}

export function KeyValue({ k, v }: { k: string; v: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }} center={false}>
      <Txt variant="small" style={{ flexShrink: 0, marginRight: S.md }}>{k}</Txt>
      {typeof v === 'string' || typeof v === 'number' ? <Txt style={{ textAlign: 'right', flexShrink: 1 }}>{v}</Txt> : v}
    </Row>
  );
}

// ---------------------------------------------------------------------------
// Date picker (same on every platform)
// ---------------------------------------------------------------------------
export function DateField({ label, value, onChange, min, placeholder = 'Choose a date' }: { label: string; value: string; onChange: (d: string) => void; min?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1, flexBasis: 160 }}>
      <Txt variant="label">{label}</Txt>
      <Pressable onPress={() => setOpen(true)} style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]} accessibilityRole="button" accessibilityLabel={label}>
        <Text style={{ fontFamily: F.body, fontSize: 15, color: value ? C.ink : '#8C99AB' }}>{value ? fmtDate(value, { year: true }) : placeholder}</Text>
        <Ionicons name="calendar-outline" size={18} color={C.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.card, { padding: S.lg, width: 340, maxWidth: '92%' }]} onPress={() => {}}>
            <Txt variant="h3" style={{ marginBottom: S.sm }}>{label}</Txt>
            <Calendar value={value} min={min ?? todayStr()} onPick={(d) => { onChange(d); setOpen(false); }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Calendar({ value, min, onPick, marks }: { value?: string; min?: string; onPick: (d: string) => void; marks?: Record<string, Tone> }) {
  const start = value || min || todayStr();
  const [ym, setYm] = useState({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 });
  const first = toStr(new Date(Date.UTC(ym.y, ym.m, 1)));
  const lead = new Date(Date.UTC(ym.y, ym.m, 1)).getUTCDay();
  const days = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => addDays(first, i))];
  const t = todayStr();
  const shift = (n: number) => setYm(({ y, m }) => { const d = new Date(Date.UTC(y, m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => shift(-1)} />
        <Txt variant="h3">{monthTitle(ym.y, ym.m)}</Txt>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => shift(1)} />
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {WEEKDAYS_SHORT.map((d) => (
          <View key={d} style={styles.calCell}><Txt variant="small" style={{ fontSize: 11 }}>{d}</Txt></View>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={styles.calCell} />;
          const disabled = !!min && d < min;
          const sel = d === value;
          const mark = marks?.[d];
          return (
            <Pressable key={d} disabled={disabled} onPress={() => onPick(d)} style={styles.calCell} accessibilityLabel={fmtDate(d, { year: true })}>
              <View style={[styles.calDay, sel && { backgroundColor: C.brand }, !sel && d === t && { borderWidth: 1, borderColor: C.brand }, !sel && mark && { backgroundColor: tones[mark].bg }]}>
                <Text style={{ fontFamily: sel ? F.bold : F.body, color: sel ? C.white : disabled ? '#B7C2D0' : C.ink, fontSize: 14 }}>{+d.slice(8)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Dialogs
// ---------------------------------------------------------------------------
export function confirm(title: string, message: string, onYes: () => void, yesLabel = 'Yes') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [{ text: 'Not now', style: 'cancel' }, { text: yesLabel, onPress: onYes }]);
}
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

const styles = StyleSheet.create({
  container: { width: '100%', alignSelf: 'center', paddingHorizontal: S.lg, paddingTop: S.lg, gap: S.lg },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, ...(shadow as object) },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: R.pill, borderWidth: 1, alignSelf: 'flex-start' },
  iconBtn: { padding: 6, borderRadius: R.pill },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: R.md, padding: S.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.pill, paddingVertical: 8, paddingHorizontal: 14 },
  input: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 11, fontFamily: F.body, fontSize: 15, color: C.ink },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#AFC0D4', alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,25,45,.45)', alignItems: 'center', justifyContent: 'center' },
  calCell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', paddingVertical: 3 },
  calDay: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
