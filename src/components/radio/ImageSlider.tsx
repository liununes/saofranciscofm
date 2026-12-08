import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Radio, Headphones, Sun, Leaf, Snowflake, Flower2 } from 'lucide-react';

const seasonalCampaigns = [
  {
    id: 'summer',
    name: 'VERÃO',
    eyebrow: 'VERÃO NA NOSSA REGIÃO',
    title: 'O seu verão tem trilha sonora.',
    description: 'Dias de sol, bons momentos e a companhia de quem está sempre com você.',
    accent: 'Sintonize 106,3 FM',
    icon: Sun,
  },
  {
    id: 'autumn',
    name: 'OUTONO',
    eyebrow: 'OUTONO COM A GENTE',
    title: 'Toda estação fica melhor com música.',
    description: 'A boa companhia, a informação e a música que fazem parte do seu dia.',
    accent: 'Rádio São Francisco — 106,3 FM',
    icon: Leaf,
  },
  {
    id: 'winter',
    name: 'INVERNO',
    eyebrow: 'INVERNO NA SINTONIA',
    title: 'Aqueça seus dias com boa música.',
    description: 'Mesmo nos dias mais frios, a Rádio São Francisco está perto de você.',
    accent: 'Fique na nossa sintonia',
    icon: Snowflake,
  },
  {
    id: 'spring',
    name: 'PRIMAVERA',
    eyebrow: 'PRIMAVERA NO AR',
    title: 'Novas cores, novas histórias. A mesma companhia.',
    description: 'A primavera chegou. Compartilhe essa estação com música e boas notícias.',
    accent: 'Sintonize 106,3 FM',
    icon: Flower2,
  },
];

function getCurrentSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  // Estações do Hemisfério Sul, considerando as datas usuais de início.
  if ((month === 11 && day >= 21) || month === 0 || month === 1 || (month === 2 && day < 20)) return 'summer';
  if ((month === 2 && day >= 20) || month === 3 || month === 4 || (month === 5 && day < 21)) return 'autumn';
  if ((month === 5 && day >= 21) || month === 6 || month === 7 || (month === 8 && day < 22)) return 'winter';
  return 'spring';
}

const ImageSlider = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [season, setSeason] = useState(() => getCurrentSeason());

  useEffect(() => {
    const timer = window.setInterval(() => setSeason(getCurrentSeason()), 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentIndex(index => (index + 1) % seasonalCampaigns.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const activeCampaign = seasonalCampaigns[(seasonalCampaigns.findIndex(item => item.id === season) + currentIndex) % seasonalCampaigns.length];
  const ActiveIcon = activeCampaign.icon;

  const seasonIndex = seasonalCampaigns.findIndex(item => item.id === season);
  const move = (direction: number) => {
    setCurrentIndex(index => (index + direction + seasonalCampaigns.length) % seasonalCampaigns.length);
  };

  return (
    <section className={`radio-promo-slider radio-promo-slider--${activeCampaign.id}`} aria-label="Campanhas sazonais da Rádio São Francisco FM">
      <div className="radio-promo-slider__art" aria-hidden="true">
        <span className="radio-promo-slider__orb radio-promo-slider__orb--one" />
        <span className="radio-promo-slider__orb radio-promo-slider__orb--two" />
        <span className="radio-promo-slider__season-icon"><ActiveIcon /></span>
        <span className="radio-promo-slider__soundwave" />
      </div>
      <div className="radio-promo-slider__content" key={activeCampaign.id}>
        <div className="radio-promo-slider__eyebrow"><span className="radio-promo-slider__live-dot" />{activeCampaign.eyebrow}</div>
        <div className="radio-promo-slider__brand"><Radio size={17} strokeWidth={2.5} /> RÁDIO SÃO FRANCISCO <span>106,3 FM</span></div>
        <h2>{activeCampaign.title}</h2>
        <p>{activeCampaign.description}</p>
        <div className="radio-promo-slider__signature"><Headphones size={16} /> {activeCampaign.accent}</div>
      </div>
      <div className="radio-promo-slider__frequency" aria-hidden="true">106,3</div>
      <div className="radio-promo-slider__season-label" aria-hidden="true">{activeCampaign.name}</div>
      <button onClick={() => move(-1)} aria-label="Tema anterior" className="radio-promo-slider__arrow radio-promo-slider__arrow--prev"><ChevronLeft /></button>
      <button onClick={() => move(1)} aria-label="Próximo tema" className="radio-promo-slider__arrow radio-promo-slider__arrow--next"><ChevronRight /></button>
      <div className="radio-promo-slider__pagination">
        {seasonalCampaigns.map((item, index) => (
          <button
            key={item.id}
            onClick={() => setCurrentIndex((index - seasonIndex + seasonalCampaigns.length) % seasonalCampaigns.length)}
            aria-label={`Mostrar tema de ${item.name.toLowerCase()}`}
            aria-current={item.id === activeCampaign.id ? 'true' : undefined}
            className={item.id === activeCampaign.id ? 'is-active' : ''}
          />
        ))}
      </div>
    </section>
  );
};

export default ImageSlider;
