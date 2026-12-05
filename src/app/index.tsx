import { Redirect } from 'expo-router';
import { useApp } from '@/store/app';
import { ROLE_HOME } from '@/data/mock';

export default function Index() {
  const { user } = useApp();
  return <Redirect href={(user ? ROLE_HOME[user.role] : '/welcome') as never} />;
}
