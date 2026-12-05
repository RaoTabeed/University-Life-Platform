import { RoleTabs } from '@/components/screens';
export default function TeacherLayout() {
  return <RoleTabs tabs={[{ name: 'home', title: 'Classes', icon: 'book' }, { name: 'profile', title: 'Profile', icon: 'person' }]} />;
}
