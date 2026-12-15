import { router } from 'expo-router';

import { todayStr } from '@/lib/dates';
import { vaccineProblems } from '@/lib/pricing';
import { useSession, useStore } from '@/lib/store';
import { Avatar, Badge, Button, Card, EmptyState, Grid, PageHeader, Row, Screen, Stack, Txt } from '@/ui/kit';
import { petPhoto } from '@/ui/photos';
import { S } from '@/ui/theme';

export default function Pets() {
  const { pets } = useStore();
  const { user } = useSession();
  if (!user) return null;
  const mine = pets.filter((p) => p.ownerId === user.id);
  const add = <Button icon="add" title="Add a pet" onPress={() => router.push('/customer/pet/new')} />;
  return (
    <Screen>
      <PageHeader eyebrow="My Pets" title="Your family" subtitle="Keep feeding, medication and vaccine details current so our team always has them." right={mine.length ? add : undefined} />
      {mine.length ? (
        <Grid min={300} gap={S.md}>
          {mine.map((p) => {
            const vax = vaccineProblems(p, todayStr());
            return (
              <Card key={p.id} onPress={() => router.push(`/customer/pet/${p.id}`)}>
                <Row gap={S.md}>
                  <Avatar photo={petPhoto(p.photo)} name={p.name} size={64} cat={p.species === 'cat'} />
                  <Stack gap={4} style={{ flex: 1 }}>
                    <Txt variant="h2">{p.name}</Txt>
                    <Txt variant="small">{[p.breed, p.age, p.weight ? `${p.weight} lbs` : ''].filter(Boolean).join(' · ')}</Txt>
                    {vax.length ? <Badge tone="warn" icon="medkit-outline" label={`Update: ${vax.join(', ')}`} /> : <Badge tone="ok" icon="checkmark-circle" label="Vaccines current" />}
                  </Stack>
                </Row>
              </Card>
            );
          })}
        </Grid>
      ) : (
        <EmptyState icon="paw-outline" title="No pets yet" text="Add your dog or cat to start booking." action={add} />
      )}
    </Screen>
  );
}
