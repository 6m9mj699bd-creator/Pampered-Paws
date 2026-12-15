import { Link, router } from 'expo-router';
import { useState } from 'react';

import { useSession, useStore } from '@/lib/store';
import type { User } from '@/lib/types';
import { Avatar, Button, Card, Divider, Field, Ionicons, Notice, Row, Stack, Txt } from '@/ui/kit';
import { HOME_FOR, PublicPage } from '@/ui/site';
import { C, S } from '@/ui/theme';

export default function SignIn() {
  const { users } = useStore();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const go = (u: User) => {
    signIn(u.id);
    router.replace(HOME_FOR[u.role]);
  };
  const submit = () => {
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) return setError('We couldn’t find that email. Try a demo account below, or create an account.');
    go(u);
  };

  const demo = (id: string, blurb: string) => {
    const u = users.find((x) => x.id === id);
    if (!u) return null;
    return (
      <Card key={id} onPress={() => go(u)} style={{ paddingVertical: S.md }}>
        <Row gap={S.md}>
          <Avatar name={u.name} size={40} />
          <Stack gap={2} style={{ flex: 1 }}>
            <Txt variant="h3">{u.role === 'owner' ? 'Owner / admin' : u.name}</Txt>
            <Txt variant="small">{blurb}</Txt>
          </Stack>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Row>
      </Card>
    );
  };

  return (
    <PublicPage>
      <Stack gap={S.xl} style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <Stack gap={S.sm}>
          <Txt variant="eyebrow">Welcome back</Txt>
          <Txt variant="display" style={{ fontSize: 32, lineHeight: 38 }}>Sign in</Txt>
        </Stack>
        <Card>
          <Stack gap={S.md}>
            <Field label="Email" value={email} onChangeText={(v) => { setEmail(v); setError(''); }} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
            <Txt variant="small">Demo: no password needed. In the live app this sends a one-time sign-in link by email.</Txt>
            {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
            <Button full title="Continue" onPress={submit} />
            <Divider />
            <Row gap={6} style={{ justifyContent: 'center' }}>
              <Txt variant="small">New to The Pampered Paw?</Txt>
              <Link href="/sign-up" style={{ color: C.brand, fontWeight: '600' }}>Create an account</Link>
            </Row>
          </Stack>
        </Card>

        <Stack gap={S.sm}>
          <Txt variant="h3">Try the demo as…</Txt>
          {demo('c_sarah', 'Customer · book stays, manage pets, see updates, pay')}
          {demo('u_maddie', 'Employee · Kennel Lead · today’s board, care checklist, tasks')}
          {demo('u_tyler', 'Employee · Kennel Tech')}
          {demo('u_owner', 'Approve bookings, payments, clients, team and prices')}
        </Stack>
      </Stack>
    </PublicPage>
  );
}
