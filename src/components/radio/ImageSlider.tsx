import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Radio, Headphones } from 'lucide-react';
import { useRadio } from '@/contexts/RadioContext';

const SEASON_LABELS: Record<string, string> = {
  summer: 'VERÃO', autumn: 'OUTONO', winter: 'INVERNO', spring: 'PRIMAVERA',
};

const DEFAULT_CHRISTMAS_MESSAGES = [
  { title: 'Que o Natal ilumine cada coração.', description: 'Que a paz, a esperança e o amor estejam presentes em todos os lares.', accent: 'Rádio São Francisco FM — 106,3' },
  { title: 'O melhor presente é estar perto.', description: 'Neste Natal, que não faltem motivos para agradecer, sorrir e compartilhar.', accent: 'Uma rádio, muitas histórias.' },
  { title: 'Que a esperança renasça em cada família.', description: 'A Rádio São Francisco deseja um Natal de união, carinho e momentos especiais.', accent: 'Sintonize 106,3 FM' },
  { title: 'Natal é tempo de renovar a fé e a esperança.', description: 'Que a alegria desta época acompanhe você hoje e durante todo o novo ano.', accent: 'Rádio São Francisco — sempre com você' },
  { title: 'Espalhe amor. Compartilhe bons momentos.', description: 'Que a magia do Natal transforme pequenos gestos em grandes lembranças.', accent: 'Feliz Natal, Itambacuri!' },
];

function getCurrentSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  if ((month === 11 && day >= 21) || month === 0 || month === 1 || (month === 2 && day < 20)) return 'summer';
  if ((month === 2 && day >= 20) || month === 3 || month === 4 || (month === 5 && day < 21)) return 'autumn';
  if ((month === 5 && day >= 21) || month === 6 || month === 7 || (month === 8 && day < 22)) return 'winter';
  return 'spring';
}

const ImageSlider = () => {
  const { config } = useRadio();
  const [currentIndex, setCurrentIndex] = useState(0);
  const visual = config.visual_config || ({} as any);
  const configuredSeason = visual.seasonalTheme || 'auto';
  const season = configuredSeason === 'auto' ? getCurrentSeason() : configuredSeason;
  const textSlides = Array.isArray(visual.promoTextSlides) ? visual.promoTextSlides : [];
  const messages = textSlides.length ? textSlides.filter((slide: any) => slide.active !== false && (slide.title || slide.description)) : DEFAULT_CHRISTMAS_MESSAGES;
  const imageSlides = (config.slide_imagens || []).filter(slide => slide.imagem).sort((a, b) => a.ordem - b.ordem);
  const items = useMemo(() => [
    ...imageSlides.map(slide => ({ type: 'image' as const, id: slide.id, image: slide.imagem })),
    ...messages.map((slide: any, index: number) => ({ type: 'text' as const, id: slide.id || `message-${index}`, ...slide })),
  ], [config.slide_imagens, messages]);
  const active = items.length ? items[currentIndex % items.length] : null;

  useEffect(() => {
    if (items.length < 2) return;
    const timer = window.setInterval(() => setCurrentIndex(index => (index + 1) % items.length), 6500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  useEffect(() => { setCurrentIndex(index => items.length ? index % items.length : 0); }, [items.length]);

  const move = (direction: number) => setCurrentIndex(index => (index + direction + items.length) % items.length);
  if (!active) return null;

  if (active.type === 'image') {
    return (
      <section className="radio-slider" aria-label="Imagens e campanhas da Rádio São Francisco">
        <img src={active.image} alt="Rádio São Francisco FM 106,3" />
        {items.length > 1 && <>
          <button onClick={() => move(-1)} aria-label="Slide anterior" className="radio-slider__arrow radio-slider__arrow--prev"><ChevronLeft /></button>
          <button onClick={() => move(1)} aria-label="Próximo slide" className="radio-slider__arrow radio-slider__arrow--next"><ChevronRight /></button>
          <div className="radio-slider__pagination">{items.map((item, index) => <button key={item.id} onClick={() => setCurrentIndex(index)} className={index === currentIndex ? 'is-active' : ''} aria-label={`Ir para slide ${index + 1}`} />)}</div>
        </>}
      </section>
    );
  }

  return (
    <section className={`radio-promo-slider radio-promo-slider--${season}`} aria-label="Mensagens especiais da Rádio São Francisco">
      <div className="radio-promo-slider__art" aria-hidden="true"><span className="radio-promo-slider__orb radio-promo-slider__orb--one" /><span className="radio-promo-slider__orb radio-promo-slider__orb--two" /><span className="radio-promo-slider__soundwave" /></div>
      <div className="radio-promo-slider__content" key={active.id}>
        <div className="radio-promo-slider__eyebrow"><span className="radio-promo-slider__live-dot" />{active.eyebrow || (season === 'holiday' ? 'MENSAGEM DE NATAL' : `RÁDIO SÃO FRANCISCO • ${SEASON_LABELS[season] || 'NO AR'}`)}</div>
        <div className="radio-promo-slider__brand"><Radio size={17} strokeWidth={2.5} /> RÁDIO SÃO FRANCISCO <span>106,3 FM</span></div>
        <h2>{active.title}</h2>
        {active.description && <p>{active.description}</p>}
        <div className="radio-promo-slider__signature"><Headphones size={16} /> {active.accent || 'Sintonize 106,3 FM'}</div>
      </div>
      <div className="radio-promo-slider__frequency" aria-hidden="true">106,3</div>
      <div className="radio-promo-slider__season-label" aria-hidden="true">{season === 'holiday' ? 'NATAL' : (SEASON_LABELS[season] || 'ESPECIAL')}</div>
      {items.length > 1 && <>
        <button onClick={() => move(-1)} aria-label="Mensagem anterior" className="radio-promo-slider__arrow radio-promo-slider__arrow--prev"><ChevronLeft /></button>
        <button onClick={() => move(1)} aria-label="Próxima mensagem" className="radio-promo-slider__arrow radio-promo-slider__arrow--next"><ChevronRight /></button>
        <div className="radio-promo-slider__pagination">{items.map((item, index) => <button key={item.id} onClick={() => setCurrentIndex(index)} className={index === currentIndex ? 'is-active' : ''} aria-label={`Ir para slide ${index + 1}`} />)}</div>
      </>}
    </section>
  );
};

export default ImageSlider;
