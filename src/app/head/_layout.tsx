import { RoleTabs } from '@/components/screens';
export default function HeadLayout() {
  return <RoleTabs tabs={[{ name: 'home', title: 'Approvals', icon: 'shield' }, { name: 'timetable', title: 'Timetable', icon: 'calendar' }, { name: 'profile', title: 'Profile', icon: 'person' }]} />;
}
