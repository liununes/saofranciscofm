import { useLocation } from 'react-router-dom';
import { useRadio } from '@/contexts/RadioContext';
import RadioPlayer from '@/components/radio/RadioPlayer';

const RadioPersistentPlayer = () => {
  const { pathname } = useLocation();
  const { config } = useRadio();
  const privateRoute = pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/reset-password');

  if (privateRoute || !config.visibilidade_player) return null;

  return (
    <>
      <div className="radio-player-fixed">
        <div id="radio-player-top"><RadioPlayer /></div>
      </div>
      <div className="radio-player-spacer" aria-hidden="true" />
    </>
  );
};

export default RadioPersistentPlayer;
