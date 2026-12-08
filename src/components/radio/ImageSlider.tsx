import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRadio } from '@/contexts/RadioContext';

const DEFAULT_CHRISTMAS_MESSAGES = [
  { id: 'natal-1', eyebrow: 'PAZ E ESPERANÇA', title: 'FELIZ NATAL' },
  { id: 'natal-2', eyebrow: 'AMOR E UNIÃO', title: 'FELIZ NATAL' },
  { id: 'natal-3', eyebrow: 'FÉ E GRATIDÃO', title: 'FELIZ NATAL' },
  { id: 'natal-4', eyebrow: 'ALEGRIA EM FAMÍLIA', title: 'FELIZ NATAL' },
  { id: 'natal-5', eyebrow: 'TEMPO DE RENOVAR', title: 'FELIZ NATAL' },
];
const DEFAULT_NEWYEAR_MESSAGES = [
  { id: 'ano-novo-1', eyebrow: 'NOVOS SONHOS', title: 'FELIZ ANO NOVO' },
  { id: 'ano-novo-2', eyebrow: 'NOVAS CONQUISTAS', title: 'FELIZ ANO NOVO' },
  { id: 'ano-novo-3', eyebrow: 'PAZ E PROSPERIDADE', title: 'FELIZ ANO NOVO' },
  { id: 'ano-novo-4', eyebrow: 'ESPERANÇA RENOVADA', title: 'FELIZ ANO NOVO' },
  { id: 'ano-novo-5', eyebrow: 'UM NOVO COMEÇO', title: 'FELIZ ANO NOVO' },
];

const ImageSlider = () => {
  const { config } = useRadio();
  const [currentIndex, setCurrentIndex] = useState(0);
  const visual = config.visual_config || ({} as any);
  const seasonalThemes = visual.seasonalThemes || {};
  const legacyChristmasSlides = Array.isArray(visual.promoTextSlides) ? visual.promoTextSlides : [];
  const enabledThemes = Object.entries(seasonalThemes)
    .filter(([, theme]: [string, any]) => theme?.enabled === true)
    .flatMap(([themeId, theme]: [string, any]) =>
      (Array.isArray(theme.slides) ? theme.slides : [])
        .filter((slide: any) => slide.active !== false && (slide.title || slide.description))
        .map((slide: any, index: number) => ({ ...slide, season: themeId, id: slide.id || `${themeId}-${index}` })),
    );
  const hasSeasonalConfig = Object.keys(seasonalThemes).length > 0;
  const legacyMessages = !hasSeasonalConfig && legacyChristmasSlides.length
    ? legacyChristmasSlides.filter((slide: any) => slide.active !== false && (slide.title || slide.description))
      .map((slide: any, index: number) => ({ ...slide, season: 'christmas', id: slide.id || `legacy-${index}` }))
    : [];
  const defaultChristmas = !hasSeasonalConfig && legacyChristmasSlides.length === 0
    ? DEFAULT_CHRISTMAS_MESSAGES.map(slide => ({ ...slide, season: 'christmas' }))
    : [];
  const defaultNewYear = !hasSeasonalConfig && legacyChristmasSlides.length === 0
    ? DEFAULT_NEWYEAR_MESSAGES.map(slide => ({ ...slide, season: 'newyear' }))
    : [];
  const messages = [...enabledThemes, ...legacyMessages, ...defaultChristmas, ...defaultNewYear];
  const imageSlides = (config.slide_imagens || []).filter(slide => slide.imagem && slide.ativo !== false).sort((a, b) => a.ordem - b.ordem);
  const items = useMemo(() => [
    ...imageSlides.map(slide => ({ type: 'image' as const, id: slide.id, image: slide.imagem })),
    ...messages.map((slide: any) => ({ type: 'text' as const, ...slide })),
  ], [config.slide_imagens, visual.seasonalThemes, visual.promoTextSlides]);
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

  const season = active.season || 'christmas';
  const themeTitles: Record<string, string> = {
    christmas: 'FELIZ NATAL',
    newyear: 'FELIZ ANO NOVO',
    summer: 'VERÃO',
    autumn: 'OUTONO',
    winter: 'INVERNO',
    spring: 'PRIMAVERA',
  };
  const themeTitle = themeTitles[season] || active.title || 'RÁDIO SÃO FRANCISCO';

  return (
    <section className={`radio-promo-slider radio-promo-slider--${season}`} aria-label={themeTitle}>
      <div className="radio-promo-slider__art" aria-hidden="true"><span className="radio-promo-slider__orb radio-promo-slider__orb--one" /><span className="radio-promo-slider__orb radio-promo-slider__orb--two" /><span className="radio-promo-slider__soundwave" /><span className="radio-promo-slider__particles" /></div>
      <div className="radio-promo-slider__content" key={active.id}>
        <div className="radio-promo-slider__eyebrow">{active.eyebrow || 'MENSAGEM ESPECIAL'}</div>
        <h2>{themeTitle}</h2>
      </div>
      {items.length > 1 && <>
        <button onClick={() => move(-1)} aria-label="Mensagem anterior" className="radio-promo-slider__arrow radio-promo-slider__arrow--prev"><ChevronLeft /></button>
        <button onClick={() => move(1)} aria-label="Próxima mensagem" className="radio-promo-slider__arrow radio-promo-slider__arrow--next"><ChevronRight /></button>
        <div className="radio-promo-slider__pagination">{items.map((item, index) => <button key={item.id} onClick={() => setCurrentIndex(index)} className={index === currentIndex ? 'is-active' : ''} aria-label={`Ir para slide ${index + 1}`} />)}</div>
      </>}
    </section>
  );
};

export default ImageSlider;
