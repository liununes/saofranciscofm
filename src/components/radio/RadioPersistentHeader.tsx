import { useLocation } from 'react-router-dom';
import RadioHeader from '@/components/radio/RadioHeader';

const RadioPersistentHeader = () => {
  const { pathname } = useLocation();
  const privateRoute = pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/reset-password');

  if (privateRoute) return null;
  return <RadioHeader />;
};

export default RadioPersistentHeader;
