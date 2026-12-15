import { RoleStack } from '@/ui/app-shell';

export default function AdminLayout() {
  return <RoleStack allow={['owner']} />;
}
