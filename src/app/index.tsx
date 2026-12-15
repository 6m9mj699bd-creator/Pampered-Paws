import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { Linking, Platform, View } from 'react-native';

import { HOURS } from '@/lib/business';
import { fmtMoney } from '@/lib/dates';
import { useSession, useStore } from '@/lib/store';
import { Button, Card, Grid, Ionicons, Row, Stack, Txt, useWide } from '@/ui/kit';
import { Photos } from '@/ui/photos';
import { HOME_FOR, PublicPage } from '@/ui/site';
import { C, R, S } from '@/ui/theme';

export default function Home() {
  const { user } = useSession();
  const { settings: s } = useStore();
  const wide = useWide(820);
  // In the phone apps, signed-in people go straight to their own area.
  if (Platform.OS !== 'web' && user) return <Redirect href={HOME_FOR[user.role]} />;

  const minBoard = Math.min(...s.suites.filter((x) => x.species === 'dog').map((x) => x.rates[0] ?? 999));
  const services = [
    { photo: Photos.boarding, title: 'Overnight Boarding', price: `from ${fmtMoney(minBoard)}/night`, text: 'Lots of indoor and outdoor playtime with friends and our staff. Cat condos too!' },
    { photo: Photos.daycare, title: 'Doggie Daycare', price: `${fmtMoney(s.daycare.full)} full · ${fmtMoney(s.daycare.half)} half day`, text: 'A tired dog is a good dog! Socialization and exercise, Monday to Friday.' },
    { photo: Photos.grooming, title: 'Grooming & Spa', price: `baths from ${fmtMoney(s.baths[0].short)}`, text: 'Full grooms for dogs big or small, plus baths, nail trims and ear cleaning.' },
    { photo: Photos.training, title: 'Dog Training', price: '3 & 6 week programs', text: 'One-on-one basic obedience, with videos and homework for you.' },
    { photo: Photos.walking, title: 'Dog Walking', price: `from ${fmtMoney(s.walking.one[0])}/walk`, text: 'Midday walks daily, weekly, or whenever you need us.' },
    { photo: Photos.shuttle, title: 'Pet Shuttle', price: `from ${fmtMoney(s.shuttle.oneWay10)} one way`, text: 'Climate-controlled van pick-up and drop-off.' },
  ];
  const features = [
    { icon: 'calendar-outline' as const, title: 'Book in seconds', text: 'Request boarding or daycare from your phone and get approved fast.' },
    { icon: 'chatbubble-ellipses-outline' as const, title: 'Daily pup updates', text: 'See how meals, playtime and naps are going while you’re away.' },
    { icon: 'card-outline' as const, title: 'Pay your way', text: 'Pay online with Square, or at our front desk kiosk at pick-up.' },
  ];

  return (
    <PublicPage>
      {/* Hero */}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: S.xxl, alignItems: 'center' }}>
        <Stack gap={S.lg} style={{ flex: 1.2 }}>
          <Txt variant="eyebrow">Ada, Oklahoma</Txt>
          <Txt variant="display" style={!wide && { fontSize: 32, lineHeight: 38 }}>A vacation of their own while you’re away.</Txt>
          <Txt color={C.muted} style={{ fontSize: 17, lineHeight: 26 }}>
            {s.tagline} Cozy rooms, friendly staff, and a spacious indoor and outdoor dog park.
          </Txt>
          <Row wrap gap={S.sm}>
            <Button title="Book a stay" icon="calendar" onPress={() => router.push(user ? HOME_FOR[user.role] : '/sign-in')} />
            <Button title="Get a price estimate" variant="ghost" onPress={() => router.push('/estimate')} />
          </Row>
          <Row gap={6}>
            <Ionicons name="call-outline" size={16} color={C.muted} />
            <Txt variant="small">Prefer to talk? Call {s.phone}</Txt>
          </Row>
        </Stack>
        <View style={{ flex: 1, width: '100%' }}>
          <Image source={Photos.hero} style={{ width: '100%', aspectRatio: wide ? 0.95 : 1.25, borderRadius: 24 }} contentFit="cover" accessibilityLabel="Happy dogs at The Pampered Paw" />
        </View>
      </View>

      {/* App features */}
      <Card style={{ backgroundColor: C.brand, borderColor: C.brand }}>
        <Stack gap={S.lg}>
          <Row style={{ justifyContent: 'space-between' }} wrap>
            <Stack gap={S.xs}>
              <Txt variant="eyebrow" color="#CFE6FF">The Pampered Paw app</Txt>
              <Txt variant="h2" color={C.white}>Your pet’s stay, in your pocket</Txt>
            </Stack>
            <Button variant="white" title="Create a free account" onPress={() => router.push('/sign-up')} />
          </Row>
          <Grid min={220}>
            {features.map((f) => (
              <Row key={f.title} gap={S.md} center={false}>
                <View style={{ backgroundColor: 'rgba(255,255,255,.15)', borderRadius: R.md, padding: 10 }}>
                  <Ionicons name={f.icon} size={22} color={C.white} />
                </View>
                <Stack gap={2} style={{ flex: 1 }}>
                  <Txt variant="h3" color={C.white}>{f.title}</Txt>
                  <Txt variant="small" color="#DCEBFB">{f.text}</Txt>
                </Stack>
              </Row>
            ))}
          </Grid>
        </Stack>
      </Card>

      {/* Services */}
      <Stack gap={S.md}>
        <Txt variant="eyebrow">Our services</Txt>
        <Txt variant="h1">Everything your pet needs, under one roof</Txt>
        <Grid min={280}>
          {services.map((x) => (
            <Card key={x.title} padded={false} onPress={() => router.push('/services')} style={{ overflow: 'hidden' }}>
              <Image source={x.photo} style={{ width: '100%', height: 180 }} contentFit="cover" />
              <Stack gap={4} style={{ padding: S.lg }}>
                <Txt variant="eyebrow" color={C.muted}>{x.price}</Txt>
                <Txt variant="h3">{x.title}</Txt>
                <Txt variant="small">{x.text}</Txt>
              </Stack>
            </Card>
          ))}
        </Grid>
      </Stack>

      {/* Story */}
      <Card>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: S.xl, alignItems: 'center' }}>
          <Image source={Photos.story} style={{ width: wide ? 320 : '100%', aspectRatio: 1.04, borderRadius: R.lg }} contentFit="cover" />
          <Stack gap={S.sm} style={{ flex: 1 }}>
            <Txt variant="eyebrow">Our story</Txt>
            <Txt variant="h2">Created by dog lovers, for dog lovers</Txt>
            <Txt>The Pampered Paw was born out of a very simple idea: to provide Ada with the highest level of support and care for their four-legged companions.</Txt>
            <Txt>Founders Dineh and Kinsey Bohan (and their three dogs, Phyllis, Marge and Gilmore) are motivated by a passion for animals and a love for the Ada community.</Txt>
          </Stack>
        </View>
      </Card>

      {/* Gallery */}
      <Stack gap={S.md}>
        <Txt variant="eyebrow">Some fun moments</Txt>
        <Txt variant="h1">These pups are having a blast!</Txt>
        <Grid min={150} gap={S.sm}>
          {(['hero', 'boarding', 'daycare', 'walking', 'shuttle', 'gallery1', 'gallery2', 'gallery3'] as const).map((k) => (
            <Image key={k} source={Photos[k]} style={{ width: '100%', aspectRatio: 1, borderRadius: R.md }} contentFit="cover" />
          ))}
        </Grid>
        <Button small variant="ghost" icon="logo-instagram" title={`@${s.instagram}`} onPress={() => Linking.openURL(`https://www.instagram.com/${s.instagram}/`)} />
      </Stack>

      {/* Visit */}
      <Grid min={320}>
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Before your pet’s first visit</Txt>
            {[
              'Proof from your vet of current Distemper, Rabies and Bordetella vaccines',
              'Create your account and add your pets in the app',
              'Bring enough of your pet’s own food for their stay',
              'Medications with name, dosage and instructions',
              'We recommend a day of daycare before a first boarding stay',
            ].map((t) => (
              <Row key={t} center={false} gap={S.sm}>
                <Ionicons name="checkmark-circle" size={18} color={C.ok} style={{ marginTop: 2 }} />
                <Txt style={{ flex: 1 }}>{t}</Txt>
              </Row>
            ))}
          </Stack>
        </Card>
        <Card>
          <Stack gap={S.sm}>
            <Txt variant="h2">Hours & location</Txt>
            {HOURS.map((h) => (
              <Stack key={h.label} gap={0}>
                <Txt variant="label">{h.label}</Txt>
                <Txt variant="small">{h.value}</Txt>
              </Stack>
            ))}
            <Txt style={{ marginTop: S.sm }}>{s.address}</Txt>
            <Row gap={S.sm} wrap>
              <Button small variant="soft" icon="call" title="Call" onPress={() => Linking.openURL(`tel:${s.phone.replace(/[^\d+]/g, '')}`)} />
              <Button small variant="soft" icon="navigate" title="Directions" onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(s.address)}`)} />
            </Row>
          </Stack>
        </Card>
      </Grid>
    </PublicPage>
  );
}
