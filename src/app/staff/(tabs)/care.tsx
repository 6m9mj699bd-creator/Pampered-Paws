import { CareBoard } from '@/features/care-board';
import { PageHeader, Screen } from '@/ui/kit';

export default function StaffCare() {
  return (
    <Screen>
      <PageHeader eyebrow="Care" title="Pets in house" subtitle="Tap each item as you do it. Owners see meals, potty breaks and playtime live in their app." />
      <CareBoard />
    </Screen>
  );
}
