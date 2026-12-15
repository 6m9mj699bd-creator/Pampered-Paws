/** Public website chrome: header, footer and page wrapper. */
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession, useStore } from '@/lib/store';
import type { Role } from '@/lib/types';

import { Button, Row, Stack, useWide } from './kit';
import { Logo, LogoWhite } from './photos';
import { C, F, MAX_WIDTH, S } from './theme';

export const HOME_FOR: Record<Role, '/admin' | '/staff' | '/customer'> = { owner: '/admin', staff: '/staff', customer: '/customer' };

export function SiteHeader() {
  const wide = useWide(720);
  const { user } = useSession();
  return (
    <View style={styles.header}>
      <View style={styles.headerInner}>
        <Link href="/" asChild>
          <Pressable accessibilityLabel="The Pampered Paw home">
            <Image source={Logo} style={{ width: wide ? 190 : 150, height: wide ? 41 : 32 }} contentFit="contain" />
          </Pressable>
        </Link>
        <Row gap={wide ? S.xl : S.md}>
          {wide ? (
            <>
              <NavLink href="/services" label="Services" />
              <NavLink href="/estimate" label="Price estimate" />
              <NavLink href="/faq" label="FAQ" />
            </>
          ) : null}
          {user ? (
            <Button small title={user.role === 'customer' ? 'My account' : 'Open app'} icon="person-circle-outline" onPress={() => router.push(HOME_FOR[user.role])} />
          ) : (
            <Row gap={S.sm}>
              {wide ? <Button small variant="ghost" title="Sign in" onPress={() => router.push('/sign-in')} /> : null}
              <Button small title="Book now" onPress={() => router.push('/sign-in')} />
            </Row>
          )}
        </Row>
      </View>
    </View>
  );
}

function NavLink({ href, label }: { href: '/services' | '/faq' | '/estimate'; label: string }) {
  return (
    <Link href={href} style={{ fontFamily: F.medium, fontSize: 15, color: C.ink }}>
      {label}
    </Link>
  );
}

export function SiteFooter() {
  const { settings: s } = useStore();
  const wide = useWide(720);
  const link = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress}>
      <Text style={styles.footLink}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.footer}>
      <View style={[styles.footerInner, { flexDirection: wide ? 'row' : 'column' }]}>
        <Stack gap={S.md} style={{ flex: 1.3 }}>
          <Image source={LogoWhite} style={{ width: 200, height: 41 }} contentFit="contain" />
          <Text style={[styles.footText, { opacity: 0.9 }]}>{s.tagline}</Text>
        </Stack>
        <Stack gap={6} style={{ flex: 1 }}>
          <Text style={styles.footHead}>VISIT</Text>
          {link(s.address, () => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(s.address)}`))}
          {link(s.phone, () => Linking.openURL(`tel:${s.phone.replace(/[^\d+]/g, '')}`))}
          {link(s.email, () => Linking.openURL(`mailto:${s.email}`))}
        </Stack>
        <Stack gap={6} style={{ flex: 1 }}>
          <Text style={styles.footHead}>EXPLORE</Text>
          {link('Services & rates', () => router.push('/services'))}
          {link('Price estimate', () => router.push('/estimate'))}
          {link('FAQ', () => router.push('/faq'))}
          {link('Sign in / create account', () => router.push('/sign-in'))}
          {link(`Instagram @${s.instagram}`, () => Linking.openURL(`https://www.instagram.com/${s.instagram}/`))}
        </Stack>
      </View>
      <Text style={[styles.footText, styles.footBottom]}>© {new Date().getFullYear()} {s.name} {s.subtitle} · Ada, Oklahoma</Text>
    </View>
  );
}

/** A public page: header, centered content, footer. */
export function PublicPage({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.surface }}>
      <SiteHeader />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.content}>{children}</View>
        <SiteFooter />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line },
  headerInner: { maxWidth: MAX_WIDTH + 80, width: '100%', alignSelf: 'center', paddingHorizontal: S.lg, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: S.lg, paddingTop: S.xl, paddingBottom: S.huge, gap: S.xxl, flexGrow: 1 },
  footer: { backgroundColor: C.brand, paddingHorizontal: S.lg, paddingTop: S.xxl, paddingBottom: S.xl },
  footerInner: { maxWidth: MAX_WIDTH, width: '100%', alignSelf: 'center', gap: S.xl },
  footHead: { color: C.white, opacity: 0.75, fontFamily: F.bold, fontSize: 11, letterSpacing: 1.4 },
  footText: { color: C.white, fontFamily: F.body, fontSize: 14, lineHeight: 20 },
  footLink: { color: C.white, fontFamily: F.body, fontSize: 14, lineHeight: 20, textDecorationLine: 'underline' },
  footBottom: { maxWidth: MAX_WIDTH, width: '100%', alignSelf: 'center', marginTop: S.xl, paddingTop: S.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.25)', fontSize: 12, opacity: 0.8 },
});
