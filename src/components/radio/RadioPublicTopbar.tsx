import { useRadio } from '@/contexts/RadioContext';
import RadioHeader from '@/components/radio/RadioHeader';
import RadioPlayer from '@/components/radio/RadioPlayer';

const RadioPublicTopbar = () => {
  const { config } = useRadio();

  return (
    <div className="radio-sticky-shell">
      {config.visibilidade_player && <div id="programacao"><RadioPlayer /></div>}
      <RadioHeader />
    </div>
  );
};

export default RadioPublicTopbar;
