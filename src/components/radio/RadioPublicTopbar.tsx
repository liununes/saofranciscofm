import { useRadio } from '@/contexts/RadioContext';
import RadioHeader from '@/components/radio/RadioHeader';
import RadioPlayer from '@/components/radio/RadioPlayer';

const RadioPublicTopbar = () => {
  const { config } = useRadio();

  return (
    <>
      {config.visibilidade_player && (
        <>
          <div className="radio-player-fixed">
            <div id="radio-player-top"><RadioPlayer /></div>
          </div>
          <div className="radio-player-spacer" aria-hidden="true" />
        </>
      )}
      <RadioHeader />
    </>
  );
};

export default RadioPublicTopbar;
