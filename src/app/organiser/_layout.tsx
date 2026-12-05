import { RoleTabs } from '@/components/screens';
export default function OrganiserLayout() {
  return <RoleTabs tabs={[{ name: 'home', title: 'My society', icon: 'groups' }, { name: 'profile', title: 'Profile', icon: 'person' }]} />;
}
