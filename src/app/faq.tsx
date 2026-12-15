import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { fmtMoney } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { Card, Ionicons, Row, Stack, Txt } from '@/ui/kit';
import { PublicPage } from '@/ui/site';
import { C, S } from '@/ui/theme';

export default function Faq() {
  const { settings: s } = useStore();
  const qa: [string, string][] = [
    ['How do I book boarding or daycare?', 'Create a free account in the app or on this website, add your pets and their vaccine records, then request a stay. Our team approves every request and you’ll get a notification once it’s confirmed. You can also call us or stop by.'],
    ['How do I book grooming?', `Call ${s.phone} for full grooms. Baths, nail trims and ear cleaning can be added to any boarding or daycare booking in the app.`],
    ['How do I pay?', 'Pay online in the app with Square any time before pick-up, or pay at our front desk kiosk when you collect your pet. Either way, your receipt shows in the app.'],
    ['What vaccinations are required?', 'Current, age-appropriate Distemper and Rabies vaccines, plus Bordetella (canine cough) every year, with proof from your vet. Puppies too young for Rabies need at least two rounds of vaccines (10 weeks old) and are only grouped with dogs vaccinated for Rabies.'],
    ['What should I bring?', `Your pet’s own food with feeding times and amounts, plus any medications with name, purpose, dosage and instructions. We have bowls, beds and blankets. If your pet runs out of food we can feed ours for ${fmtMoney(s.foodPerCup)} per cup.`],
    ['Does my dog have to be spayed or neutered?', 'Not for boarding or grooming. For daycare, dogs must be spayed or neutered once they reach 8 months old. Unaltered males and females are kept in separate play groups.'],
    ['Can my female dog come while she’s in heat?', `We prefer not to board dogs in heat. If your pup arrives in heat or comes into heat during her stay, there is an extra ${fmtMoney(s.heatFee)} per day fee.`],
    ['Do you have breed restrictions?', 'Nope! All breeds are welcome here, including Pit Bulls, German Shepherds, Rottweilers, Dobermans, Staffies and Akitas.'],
    ['Does my dog stay in their suite all day?', 'No! Play is built into boarding at no extra cost. On their first visit we assess your dog’s play style, then introduce them to a group at their own pace.'],
    ['Do you board cats?', 'Yes! Cats stay in two-level Cat Condos in a separate room away from the dogs. We can also board small caged animals; call us to arrange.'],
    ['What about canine cough?', 'We require the Bordetella vaccine and follow strict cleaning protocols, but vaccinated dogs can still catch canine cough, much like a cold. Please keep sick pets home. If a dog shows symptoms in our care, we isolate them and call you.'],
  ];
  return (
    <PublicPage>
      <Stack gap={S.sm} style={{ maxWidth: 760, width: '100%', alignSelf: 'center' }}>
        <Txt variant="eyebrow">FAQ</Txt>
        <Txt variant="display" style={{ fontSize: 34, lineHeight: 40 }}>Got questions? We’ve got answers.</Txt>
        <Card style={{ marginTop: S.md }}>
          {qa.map(([q, a], i) => <Item key={q} q={q} a={a} last={i === qa.length - 1} />)}
        </Card>
        <Txt variant="small">Still have questions? Call {s.phone} or email {s.email}.</Txt>
      </Stack>
    </PublicPage>
  );
}

function Item({ q, a, last }: { q: string; a: string; last: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line, paddingVertical: S.md }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="h3" style={{ flex: 1 }}>{q}</Txt>
          <Ionicons name={open ? 'remove' : 'add'} size={20} color={C.brand} />
        </Row>
      </Pressable>
      {open ? <Txt color={C.muted} style={{ marginTop: S.sm }}>{a}</Txt> : null}
    </View>
  );
}
