import { useStore } from '@/lib/store';
import { RoleTabs } from '@/ui/app-shell';

export default function AdminTabs() {
  const { bookings } = useStore();
  const requests = bookings.filter((b) => b.status === 'requested').length;
  return (
    <RoleTabs
      area="Owner"
      tabs={[
        { name: 'index', title: 'Dashboard', icon: 'speedometer-outline' },
        { name: 'bookings', title: 'Bookings', icon: 'calendar-outline', badge: requests },
        { name: 'clients', title: 'Clients', icon: 'people-outline' },
        { name: 'team', title: 'Team', icon: 'id-card-outline' },
        { name: 'settings', title: 'Settings', icon: 'settings-outline' },
      ]}
    />
  );
}
