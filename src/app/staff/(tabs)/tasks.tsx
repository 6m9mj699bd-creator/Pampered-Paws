import { TaskList } from '@/features/task-list';
import { PageHeader, Screen } from '@/ui/kit';

export default function StaffTasks() {
  return (
    <Screen maxWidth={760}>
      <PageHeader eyebrow="Tasks" title="Today’s checklist" subtitle="Daily chores plus anything the owner assigns." />
      <TaskList />
    </Screen>
  );
}
