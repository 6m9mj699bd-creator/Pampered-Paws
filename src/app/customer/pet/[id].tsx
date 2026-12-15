import { router, useLocalSearchParams } from 'expo-router';

import { blankPet, PetForm } from '@/features/pet-form';
import { useSession, useStore } from '@/lib/store';
import { DetailScreen } from '@/ui/app-shell';
import { Card, confirm, Notice } from '@/ui/kit';

export default function EditPet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { user } = useSession();
  if (!user) return null;
  const existing = store.pets.find((p) => p.id === id && p.ownerId === user.id);
  const isNew = id === 'new';
  const done = () => (router.canGoBack() ? router.back() : router.replace('/customer/pets'));
  const booked = existing && store.bookings.some((b) => b.petIds.includes(existing.id) && ['requested', 'approved', 'checked-in'].includes(b.status));

  return (
    <DetailScreen title={isNew ? 'Add a pet' : existing?.name ?? 'Pet'}>
      {!isNew && !existing ? (
        <Notice tone="warn">Pet not found.</Notice>
      ) : (
        <Card>
          <PetForm
            key={id}
            initial={existing ?? blankPet(user.id)}
            onSave={(p) => { store.savePet(p); done(); }}
            onCancel={done}
            onDelete={existing && !booked ? () => confirm(`Remove ${existing.name}?`, 'Their profile will be deleted.', () => { store.deletePet(existing.id); done(); }, 'Remove') : undefined}
          />
        </Card>
      )}
    </DetailScreen>
  );
}
