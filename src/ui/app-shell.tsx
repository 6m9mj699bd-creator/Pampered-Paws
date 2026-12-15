/** Shell shared by the customer, employee and owner apps:
 *  bottom tabs on phones, a branded sidebar on tablets and desktop web. */
import { Image } from 'expo-image';
import { Redirect, router, Stack } from 'expo-router';
import { BottomTabBar, type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/lib/store';
import type { Role } from '@/lib/types';

import { Avatar, IconName, Ionicons, Screen, Txt, useWide } from './kit';
import { Logo } from './photos';
import { HOME_FOR } from './site';
import { C, F, S } from './theme';

/** Stack for a role's area, with a sign-in guard. Detail screens push on top of the tabs. */
export function RoleStack({ allow }: { allow: Role[] }) {
  const { user } = useSession();
  if (!user) return <Redirect href="/sign-in" />;
  if (!allow.includes(user.role)) return <Redirect href={HOME_FOR[user.role]} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: C.bg },
      }}
    />
  );
}

export interface TabDef {
  name: string;
  title: string;
  icon: IconName;
  badge?: number;
}

export function RoleTabs({ tabs, area }: { tabs: TabDef[]; area: string }) {
  const wide = useWide(900);
  return (
    <Tabs
      tabBar={(props) => (wide ? <Sidebar {...props} area={area} /> : <BottomTabBar {...props} />)}
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontFamily: F.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarBadge: t.badge ? t.badge : undefined,
            tabBarBadgeStyle: { backgroundColor: C.bad, fontSize: 10 },
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons name={(focused ? t.icon.replace('-outline', '') : t.icon) as IconName} size={size - 2} color={color as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

function Sidebar({ state, descriptors, navigateToTab, area }: BottomTabBarProps & { area: string }) {
  const { user } = useSession();
  return (
    <SafeAreaView edges={['top', 'bottom', 'left']} style={styles.sidebar}>
      <Pressable onPress={() => router.push('/')} accessibilityLabel="Website home">
        <Image source={Logo} style={{ width: 176, height: 38 }} contentFit="contain" />
      </Pressable>
      <Text style={styles.area}>{area}</Text>
      <View style={{ gap: 4, marginTop: S.md }}>
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const color = focused ? C.brand : C.ink;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              onPress={() => navigateToTab(route.key)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.item,
                focused && { backgroundColor: C.brandSoft },
                !focused && (hovered || pressed) && { backgroundColor: C.bg },
              ]}>
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              <Text style={[styles.itemText, { color, fontFamily: focused ? F.semibold : F.medium }]}>{options.title}</Text>
              {options.tabBarBadge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{options.tabBarBadge}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      {user ? (
        <View style={styles.me}>
          <Avatar name={user.name} size={34} />
          <View style={{ flex: 1 }}>
            <Txt variant="label" numberOfLines={1}>{user.name}</Txt>
            <Txt variant="small" numberOfLines={1}>{user.title ?? (user.role === 'customer' ? 'Customer' : user.role)}</Txt>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Detail screens pushed on the stack: a back bar plus scrolling content. */
export function DetailScreen({ title, right, children, maxWidth = 760 }: { title: string; right?: ReactNode; children: ReactNode; maxWidth?: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: C.surface }}>
        <DetailHeader title={title} right={right} />
      </SafeAreaView>
      <Screen edges={[]} maxWidth={maxWidth}>
        {children}
      </Screen>
    </View>
  );
}

function DetailHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.detailBar}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} style={styles.back} accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={22} color={C.brand} />
        <Text style={{ color: C.brand, fontFamily: F.semibold, fontSize: 15 }}>Back</Text>
      </Pressable>
      <Text style={styles.detailTitle} numberOfLines={1}>{title}</Text>
      <View style={{ minWidth: 70, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 240, backgroundColor: C.surface, borderRightWidth: 1, borderRightColor: C.line, paddingHorizontal: S.md, paddingVertical: S.lg },
  area: { fontFamily: F.bold, fontSize: 11, letterSpacing: 1.4, color: C.muted, textTransform: 'uppercase', marginTop: S.md, marginLeft: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
  itemText: { fontSize: 15, flex: 1 },
  badge: { backgroundColor: C.bad, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: C.white, fontFamily: F.bold, fontSize: 11 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: S.sm, borderTopWidth: 1, borderTopColor: C.line, paddingTop: S.md },
  detailBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.md, paddingVertical: 10, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { flexDirection: 'row', alignItems: 'center', minWidth: 70 },
  detailTitle: { fontFamily: F.semibold, fontSize: 16, color: C.ink, flex: 1, textAlign: 'center' },
});
