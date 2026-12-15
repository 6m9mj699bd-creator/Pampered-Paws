import { Link, router } from 'expo-router';
import { useState } from 'react';

import { useStore } from '@/lib/store';
import { Button, Card, Divider, Field, Notice, Row, Stack, Txt } from '@/ui/kit';
import { PublicPage } from '@/ui/site';
import { C, S } from '@/ui/theme';

export default function SignUp() {
  const { users, signUp } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const e = email.trim().toLowerCase();
    if (!name.trim() || !e || !phone.trim()) return setError('Please fill in your name, email and phone.');
    if (!/^\S+@\S+\.\S+$/.test(e)) return setError('That email doesn’t look right.');
    if (users.some((u) => u.email.toLowerCase() === e)) return setError('There’s already an account with that email. Sign in instead.');
    signUp({ name: name.trim(), email: e, phone: phone.trim() });
    router.replace('/customer/pets');
  };

  return (
    <PublicPage>
      <Stack gap={S.xl} style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <Stack gap={S.sm}>
          <Txt variant="eyebrow">Create your account</Txt>
          <Txt variant="display" style={{ fontSize: 32, lineHeight: 38 }}>Join The Pampered Paw family</Txt>
          <Txt color={C.muted}>Book stays, keep your pets’ records in one place, get photo updates while they’re with us, and pay online or at the front desk.</Txt>
        </Stack>
        <Card>
          <Stack gap={S.md}>
            <Field label="Your name" value={name} onChangeText={setName} placeholder="Jordan Smith" />
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
            <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="580-555-0123" />
            {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
            <Button full title="Create account" onPress={submit} />
            <Txt variant="small">Next you’ll add your pets and their vaccination dates.</Txt>
            <Divider />
            <Row gap={6} style={{ justifyContent: 'center' }}>
              <Txt variant="small">Already have an account?</Txt>
              <Link href="/sign-in" style={{ color: C.brand, fontWeight: '600' }}>Sign in</Link>
            </Row>
          </Stack>
        </Card>
      </Stack>
    </PublicPage>
  );
}
