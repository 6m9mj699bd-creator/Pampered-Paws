import { TodayBoard } from '@/features/today-board';
import { useSession } from '@/lib/store';
import { PageHeader, Screen } from '@/ui/kit';

export default function StaffToday() {
  const { user } = useSession();
  return (
    <Screen>
      <PageHeader eyebrow="Today" title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${user?.name.split(' ')[0] ?? ''}`} subtitle="Check pets in and out, and see who’s riding the shuttle." />
      <TodayBoard />
    </Screen>
  );
}
