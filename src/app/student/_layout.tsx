import { RoleTabs } from '@/components/screens';
export default function StudentLayout() {
  return <RoleTabs tabs={[
    { name: 'home', title: 'Home', icon: 'home' }, { name: 'calendar', title: 'Calendar', icon: 'calendar' },
    { name: 'courses', title: 'Courses', icon: 'book' }, { name: 'societies', title: 'Societies', icon: 'groups' },
    { name: 'profile', title: 'Profile', icon: 'person' },
  ]} />;
}
