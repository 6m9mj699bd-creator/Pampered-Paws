import { useLocalSearchParams } from 'expo-router';

import { BookingDetail } from '@/features/bookings';
import { DetailScreen } from '@/ui/app-shell';

export default function CustomerBooking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <DetailScreen title="Booking">
      <BookingDetail id={id} />
    </DetailScreen>
  );
}
