import SpinPage from '@/pages/SpinPage';
import AdminDashboard from '@/components/AdminDashboard';
import SoundToggle from '@/components/SoundToggle';
import { useRoute } from '@/hooks/useRoute';

export default function App() {
  const [route, navigate] = useRoute();

  return (
    <>
      {route === 'admin' ? (
        <AdminDashboard onExit={() => navigate('spin')} />
      ) : (
        <SpinPage onOpenAdmin={() => navigate('admin')} />
      )}
      <SoundToggle />
    </>
  );
}
