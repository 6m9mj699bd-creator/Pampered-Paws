import { router } from 'expo-router';

import { openBooking } from '@/features/bookings';
import { StayBuilder } from '@/features/stay-builder';
import { useSession, useStore } from '@/lib/store';
import { Button, PageHeader, Screen } from '@/ui/kit';

export default function Book() {
  const store = useStore();
  const { user } = useSession();
  if (!user) return null;
  const myPets = store.pets.filter((p) => p.ownerId === user.id);
  return (
    <Screen>
      <PageHeader eyebrow="New booking" title="Book a stay" subtitle="Choose your service, dates and pets. Our team confirms every request, usually within a few hours."
        right={<Button small variant="ghost" icon="paw-outline" title="Manage pets" onPress={() => router.push('/customer/pets')} />} />
      <StayBuilder
        mode="book"
        pets={myPets}
        onSubmit={(draft, pets, notes) => {
          const b = store.requestBooking(user.id, pets, draft, notes, store.settings);
          openBooking('customer', b.id);
        }}
      />
    </Screen>
  );
}
