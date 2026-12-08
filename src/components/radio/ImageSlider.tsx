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
const DEFAULT_RADIO_MESSAGES = [
  { id: 'radio-1', eyebrow: 'A SUA COMPANHIA', title: 'Tem sempre um bom motivo para ficar na sintonia da São Francisco.', description: 'No trabalho, em casa ou pelo caminho, a Rádio São Francisco FM acompanha você com música, informação e alegria.' },
  { id: 'radio-2', eyebrow: 'MÚSICA QUE APROXIMA', title: 'A trilha sonora dos seus melhores momentos está aqui.', description: 'De uma canção especial a uma lembrança inesquecível, a música tem o poder de aproximar pessoas e tocar corações.' },
  { id: 'radio-3', eyebrow: 'INFORMAÇÃO E CREDIBILIDADE', title: 'Informação que chega até você, com a atenção que a comunidade merece.', description: 'Acompanhar os acontecimentos é fazer parte da vida da nossa cidade. Informação, prestação de serviço e compromisso com o ouvinte.' },
  { id: 'radio-4', eyebrow: 'PERTINHO DE VOCÊ', title: 'Uma rádio feita de vozes, histórias e pessoas.', description: 'A Rádio São Francisco valoriza a comunidade, abre espaço para boas conversas e mantém viva a conexão com quem nos acompanha.' },
  { id: 'radio-5', eyebrow: 'SINTONIA COM A ALEGRIA', title: 'Ligue o rádio, aumente o sorriso e aproveite o momento.', description: 'Tem música para todos os gostos, companhia para todos os dias e uma programação pensada para estar ao seu lado.' },
  { id: 'radio-6', eyebrow: 'RÁDIO SÃO FRANCISCO FM 106,3', title: 'Nossa frequência é estar cada vez mais perto de você.', description: 'Obrigado por fazer parte da nossa história. É por você e para você que seguimos no ar, todos os dias.' },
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
      const defaults = themeId === 'christmas' ? DEFAULT_CHRISTMAS_MESSAGES : themeId === 'newyear' ? DEFAULT_NEWYEAR_MESSAGES : themeId === 'radio' ? DEFAULT_RADIO_MESSAGES : [];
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
    radio: 'RÁDIO SÃO FRANCISCO',
  };
  const themeTitle = themeTitles[season] || active.title || 'RÁDIO SÃO FRANCISCO';

  return (
    <section className={`radio-promo-slider radio-promo-slider--${season} radio-promo-slider--${active.id}`} aria-label={themeTitle}>
      <div className="radio-promo-slider__art" aria-hidden="true">
        <span className="radio-promo-slider__orb radio-promo-slider__orb--one" />
        <span className="radio-promo-slider__orb radio-promo-slider__orb--two" />
        <span className="radio-promo-slider__soundwave" />
        <span className="radio-promo-slider__particles" />
        <div className="radio-promo-slider__decor" aria-hidden="true">
          <span className={"radio-promo-slider__hero-illustration" + (active.id === "natal-6" ? " radio-promo-slider__hero-illustration--nativity" : "")} key={active.id}>
            {active.id === "natal-6" ? (
              <svg className="radio-nativity-scene" viewBox="0 0 600 500" role="img" aria-label="Presépio com o Menino Jesus na manjedoura, Maria, José, um boi, um jumento e uma ovelha">
                <defs>
                  <radialGradient id="nativityGlow"><stop offset="0" stopColor="#ffe9a6" stopOpacity=".95"/><stop offset="1" stopColor="#ffe9a6" stopOpacity="0"/></radialGradient>
                  <linearGradient id="nativityWood" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a86b3e"/><stop offset="1" stopColor="#56351f"/></linearGradient>
                  <linearGradient id="nativityBlue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8fc8ed"/><stop offset="1" stopColor="#285b91"/></linearGradient>
                  <linearGradient id="nativityRed" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b9794d"/><stop offset="1" stopColor="#713b2b"/></linearGradient>
                </defs>
                <ellipse cx="300" cy="260" rx="270" ry="225" fill="url(#nativityGlow)"/>
                <path d="M300 25l12 27 29 3-22 19 7 29-26-15-26 15 7-29-22-19 29-3z" fill="#ffe7a0"/>
                <path d="M105 180L300 48l195 132" fill="none" stroke="#5a3825" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M128 177v220M472 177v220" stroke="#795033" strokeWidth="17" strokeLinecap="round"/>
                <path d="M150 178L300 78l150 100" fill="none" stroke="#c18a52" strokeWidth="9" strokeLinecap="round"/>
                <path d="M165 185h270" stroke="#d5a66c" strokeWidth="7"/>
                <path d="M190 392q-18-75 35-112 45-31 83 7 20 22 12 105z" fill="url(#nativityBlue)"/>
                <circle cx="256" cy="232" r="35" fill="#dca879"/>
                <path d="M218 236q-10-65 39-72 52 6 48 66-25-25-48-25-18 0-39 31" fill="#315c86"/>
                <path d="M220 260q37 27 73 0" fill="none" stroke="#f1c99e" strokeWidth="7" strokeLinecap="round"/>
                <path d="M355 392q-9-84 37-112 42-24 73 10 19 22 13 102z" fill="url(#nativityRed)"/>
                <circle cx="407" cy="231" r="34" fill="#c98e61"/>
                <path d="M373 225q-2-52 36-59 43 0 48 59-24-15-43-15-20 0-41 15" fill="#55402f"/>
                <path d="M390 264q19 13 39 0" fill="none" stroke="#e6b58a" strokeWidth="6" strokeLinecap="round"/>
                <path d="M263 355q37-45 75 0l-10 46h-58z" fill="#f2dfb5"/>
                <path d="M280 358q18-19 37 0l-5 26h-27z" fill="#e5b56d"/>
                <circle cx="299" cy="337" r="24" fill="#e9b982"/>
                <path d="M278 335q3-31 24-31 23 2 23 31-21-10-47 0" fill="#c58c58"/>
                <path d="M265 379l-22 27h113l-22-27" fill="none" stroke="#a87543" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M250 405h100l-14 23h-72z" fill="url(#nativityWood)"/>
                <path d="M260 402l-22 35m104-35 22 35" stroke="#d2a06a" strokeWidth="9" strokeLinecap="round"/>
                <ellipse cx="149" cy="383" rx="47" ry="31" fill="#b4ad92"/>
                <path d="M110 390q-5-43 29-56 35-13 57 15l-4 48h-78z" fill="#8d8b78"/>
                <path d="M122 348l-13-28 25 12m39 8 20-23-1 36" fill="#8d8b78" stroke="#6c6b5c" strokeWidth="8" strokeLinejoin="round"/>
                <circle cx="177" cy="355" r="5" fill="#26231f"/>
                <path d="M125 409v18m48-18v18" stroke="#6c6252" strokeWidth="9" strokeLinecap="round"/>
                <ellipse cx="458" cy="389" rx="58" ry="36" fill="#5e5142"/>
                <path d="M418 366q-13-38 12-49 23 0 26 32m17 1q13-37 35-26 15 19-3 43" fill="#756453" stroke="#4c4035" strokeWidth="7"/>
                <circle cx="483" cy="373" r="5" fill="#f5d7a0"/>
                <path d="M430 416v15m54-15v15" stroke="#44392e" strokeWidth="9" strokeLinecap="round"/>
                <ellipse cx="300" cy="452" rx="75" ry="22" fill="#e6d8bd"/>
                <path d="M245 448q-22-32 6-49 25-15 43 8 17-27 43-11 26 19 7 51" fill="#f4ead5" stroke="#d4c5aa" strokeWidth="5"/>
                <circle cx="281" cy="414" r="4" fill="#4d443a"/><circle cx="323" cy="414" r="4" fill="#4d443a"/>
                <path d="M294 430q8 8 16 0" fill="none" stroke="#9b8065" strokeWidth="4" strokeLinecap="round"/>
                <path d="M80 452h440" stroke="#e8c88d" strokeOpacity=".55" strokeWidth="3"/>
              </svg>
            ) : (() => {
              const seasonSlides = messages.filter((slide: any) => slide.season === season);
              const slideIndex = Math.max(0, seasonSlides.findIndex((slide: any) => slide.id === active.id));
              const illustrations: Record<string, string[]> = {
                christmas: ['🎅', '🎄', '🎁', '🔔', '🎀', ''],
                newyear: ['🎆', '🥂', '🎇', '✨', '🎊'],
                summer: ['☀️', '🏖️', '🌴', '🍉', '🌊'],
                autumn: ['🍂', '🍁', '🌳', '🧣', '🍃'],
                winter: ['⛄', '❄️', '🧤', '☕', '🏔️'],
                spring: ['🌷', '🌻', '🦋', '🌸', '🌼'],
                radio: ['📻', '🎙️', '🎧', '🎶', '📡', '🎵'],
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
