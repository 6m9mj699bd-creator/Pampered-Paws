import { RoleTabs } from '@/ui/app-shell';

export default function CustomerTabs() {
  return (
    <RoleTabs
      area="My account"
      tabs={[
        { name: 'index', title: 'Home', icon: 'home-outline' },
        { name: 'book', title: 'Book', icon: 'calendar-outline' },
        { name: 'pets', title: 'My Pets', icon: 'paw-outline' },
        { name: 'account', title: 'Account', icon: 'person-circle-outline' },
      ]}
    />
  );
}
