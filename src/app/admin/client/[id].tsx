import { useLocalSearchParams } from 'expo-router';

import { ClientDetail } from '@/features/client-detail';
import { DetailScreen } from '@/ui/app-shell';

export default function AdminClient() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <DetailScreen title="Client" maxWidth={960}>
      <ClientDetail id={id} />
    </DetailScreen>
  );
}
