import { todayStr } from '@/lib/dates';
import { useSession, useStore } from '@/lib/store';
import { RoleTabs } from '@/ui/app-shell';

export default function StaffTabs() {
  const { tasks } = useStore();
  const { user } = useSession();
  const t = todayStr();
  const open = tasks.filter((x) => x.date === t && !x.done && (x.assigneeId === user?.id || x.assigneeId === null)).length;
  return (
    <RoleTabs
      area="Team"
      tabs={[
        { name: 'index', title: 'Today', icon: 'today-outline' },
        { name: 'care', title: 'Care', icon: 'heart-outline' },
        { name: 'tasks', title: 'Tasks', icon: 'checkbox-outline', badge: open },
        { name: 'me', title: 'Me', icon: 'person-circle-outline' },
      ]}
    />
  );
}
