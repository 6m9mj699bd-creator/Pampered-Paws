import { RoleStack } from '@/ui/app-shell';

/** Employee app. The owner can open it too. */
export default function StaffLayout() {
  return <RoleStack allow={['staff', 'owner']} />;
}
