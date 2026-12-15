import { router } from 'expo-router';

import { todayStr } from '@/lib/dates';
import { useSession, useStore } from '@/lib/store';
import { Avatar, Button, Card, KeyValue, PageHeader, Row, Screen, Stack, Txt } from '@/ui/kit';
import { S } from '@/ui/theme';

export default function StaffMe() {
  const store = useStore();
  const { user, signOut } = useSession();
  if (!user) return null;
  const t = todayStr();
  const doneToday = store.tasks.filter((x) => x.date === t && x.doneBy === user.id).length;
  const careToday = store.careLogs.filter((c) => c.date === t && c.by === user.id).length;
  const updates = store.updates.filter((u) => u.by === user.id).length;
  return (
    <Screen maxWidth={760}>
      <PageHeader eyebrow="Me" title="Your profile" />
      <Card>
        <Stack gap={S.md}>
          <Row gap={S.md}>
            <Avatar name={user.name} size={56} />
            <Stack gap={2}>
              <Txt variant="h2">{user.name}</Txt>
              <Txt variant="small">{user.title ?? 'Team member'} · {store.settings.name}</Txt>
            </Stack>
          </Row>
          <KeyValue k="Email" v={user.email} />
          <KeyValue k="Phone" v={user.phone} />
          <KeyValue k="Today" v={`${doneToday} tasks · ${careToday} care checks`} />
          <KeyValue k="Updates sent" v={String(updates)} />
        </Stack>
      </Card>
      <Row gap={S.sm} wrap>
        {user.role === 'owner' ? <Button icon="speedometer-outline" title="Back to owner dashboard" onPress={() => router.replace('/admin')} /> : null}
        <Button variant="ghost" icon="log-out-outline" title="Sign out" onPress={() => { signOut(); router.replace('/'); }} />
      </Row>
    </Screen>
  );
}
