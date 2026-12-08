import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRadio } from '@/contexts/RadioContext';

const DEFAULT_CHRISTMAS_MESSAGES = [
  { id: 'natal-1', eyebrow: 'PAZ E ESPERANÇA', title: 'Que a luz do Natal renove a esperança em cada coração.', description: 'Que a paz encontre espaço em nossos lares e que o amor seja o maior presente compartilhado.' },
  { id: 'natal-2', eyebrow: 'AMOR E UNIÃO', title: 'O verdadeiro sentido do Natal está em estar presente.', description: 'Mais do que presentes, que possamos oferecer carinho, compreensão e tempo a quem amamos.' },
  { id: 'natal-3', eyebrow: 'FÉ E GRATIDÃO', title: 'Que a fé seja a luz que ilumina novos caminhos.', description: 'Que a gratidão pelas pequenas bênçãos transforme este Natal em um momento de paz e renovação.' },
  { id: 'natal-4', eyebrow: 'ALEGRIA EM FAMÍLIA', title: 'Que nunca faltem motivos para reunir quem faz bem.', description: 'São os gestos simples, os abraços sinceros e a união que tornam esta época inesquecível.' },
  { id: 'natal-5', eyebrow: 'TEMPO DE RENOVAR', title: 'Natal é tempo de espalhar bondade e recomeçar.', description: 'Que a mensagem de amor desta data permaneça viva em nossas atitudes durante todo o ano.' },
  { id: 'natal-6', eyebrow: 'O NASCIMENTO DE JESUS', title: 'Que o Menino Jesus renasça em nossos corações e ilumine cada família com amor e esperança.', description: 'No presépio simples de Belém nasceu a maior mensagem de amor. Que Jesus seja presença viva em nossos lares, guiando nossos passos na fé, na paz e na união.' },
];
const DEFAULT_NEWYEAR_MESSAGES = [
  { id: 'ano-novo-1', eyebrow: 'NOVOS SONHOS', title: 'Que o novo ano traga coragem para realizar novos sonhos.', description: 'Que cada dia seja uma oportunidade de recomeçar com fé, esperança e determinação.' },
  { id: 'ano-novo-2', eyebrow: 'NOVAS CONQUISTAS', title: 'Um novo ciclo começa com a força de acreditar.', description: 'Que os desafios se transformem em aprendizado e cada conquista seja motivo de gratidão.' },
  { id: 'ano-novo-3', eyebrow: 'PAZ E PROSPERIDADE', title: 'Que a paz seja presença constante em todos os lares.', description: 'Desejamos um ano de saúde, união, trabalho digno e prosperidade compartilhada.' },
  { id: 'ano-novo-4', eyebrow: 'ESPERANÇA RENOVADA', title: 'Todo amanhecer carrega a possibilidade de fazer diferente.', description: 'Que a esperança renove as forças e nos inspire a construir dias melhores, juntos.' },
  { id: 'ano-novo-5', eyebrow: 'UM NOVO COMEÇO', title: 'Que o futuro encontre em nós disposição para fazer o bem.', description: 'Que seja um ano de escolhas conscientes, gestos generosos e motivos verdadeiros para sorrir.' },
];

const ImageSlider = () => {
  const { config } = useRadio();
  const [currentIndex, setCurrentIndex] = useState(0);
  const visual = config.visual_config || ({} as any);
  const seasonalThemes = visual.seasonalThemes || {};
  const legacyChristmasSlides = Array.isArray(visual.promoTextSlides) ? visual.promoTextSlides : [];
  const enabledThemes = Object.entries(seasonalThemes)
    .filter(([, theme]: [string, any]) => theme?.enabled === true)
    .flatMap(([themeId, theme]: [string, any]) => {
      const defaults = themeId === 'christmas' ? DEFAULT_CHRISTMAS_MESSAGES : themeId === 'newyear' ? DEFAULT_NEWYEAR_MESSAGES : [];
      return (Array.isArray(theme.slides) ? theme.slides : [])
        .filter((slide: any) => slide.active !== false && (slide.title || slide.description || slide.eyebrow))
        .map((slide: any, index: number) => {
          const legacyTitle = slide.title === 'FELIZ NATAL' || slide.title === 'FELIZ ANO NOVO';
          const fallback = legacyTitle ? defaults[index % Math.max(defaults.length, 1)] : undefined;
          return { ...fallback, ...slide, title: legacyTitle ? fallback?.title : slide.title, description: legacyTitle && !slide.description ? fallback?.description : slide.description, season: themeId, id: slide.id || `${themeId}-${index}` };
        });
    });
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
  if (config.visibilidade_slides === false || !active) return null;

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
      <div className="radio-promo-slider__art" aria-hidden="true">
        <span className="radio-promo-slider__orb radio-promo-slider__orb--one" />
        <span className="radio-promo-slider__orb radio-promo-slider__orb--two" />
        <span className="radio-promo-slider__soundwave" />
        <span className="radio-promo-slider__particles" />
        <div className="radio-promo-slider__decor" aria-hidden="true">
          <span className="radio-promo-slider__hero-illustration" key={active.id}>
            {(() => {
              const seasonSlides = messages.filter((slide: any) => slide.season === season);
              const slideIndex = Math.max(0, seasonSlides.findIndex((slide: any) => slide.id === active.id));
              const illustrations: Record<string, string[]> = {
                christmas: ['🎅', '🎄', '🎁', '🔔', '🎀', '👶'],
                newyear: ['🎆', '🥂', '🎇', '✨', '🎊'],
                summer: ['☀️', '🏖️', '🌴', '🍉', '🌊'],
                autumn: ['🍂', '🍁', '🌳', '🧣', '🍃'],
                winter: ['⛄', '❄️', '🧤', '☕', '🏔️'],
                spring: ['🌷', '🌻', '🦋', '🌸', '🌼'],
              };
              return illustrations[season]?.[slideIndex % illustrations[season].length] || '✨';
            })()}
          </span>
        </div>
      </div>
      <div className="radio-promo-slider__content" key={active.id}>
        <div className="radio-promo-slider__eyebrow">{themeTitle} · {active.eyebrow || 'MENSAGEM ESPECIAL'}</div>
        <h2>{active.title || themeTitle}</h2>
        {active.description && <p className="radio-promo-slider__closing">{active.description}</p>}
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
