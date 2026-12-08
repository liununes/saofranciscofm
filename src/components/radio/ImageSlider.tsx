import { useState, useEffect } from 'react';
import { useRadio } from '@/contexts/RadioContext';
import { ChevronLeft, ChevronRight, Radio, Headphones } from 'lucide-react';
import slide1 from '@/assets/slide-1.jpg';
import slide2 from '@/assets/slide-2.jpg';

const ImageSlider = () => {
  const { config } = useRadio();
  const [currentIndex, setCurrentIndex] = useState(0);

  const images = config.slide_imagens.length > 0
    ? [...config.slide_imagens].sort((a, b) => a.ordem - b.ordem).map(s => s.imagem).filter(Boolean)
    : [slide1, slide2];

  const month = new Date().getMonth();
  const isChristmasSeason = month === 10 || month === 11 || month === 0;
  const campaign = isChristmasSeason
    ? { eyebrow: 'ESPECIAL DE FIM DE ANO', title: 'O seu Natal tem trilha sonora.', description: 'Celebre os melhores momentos com a companhia da Rádio São Francisco.', accent: 'Boas festas!' }
    : { eyebrow: 'A RÁDIO DA NOSSA REGIÃO', title: 'A sua companhia em todos os momentos.', description: 'Música, informação e alegria, todos os dias com você.', accent: 'Sintonize 106,3 FM' };

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % images.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [images.length]);

  useEffect(() => {
    if (currentIndex >= images.length) setCurrentIndex(0);
  }, [currentIndex, images.length]);

  const prev = () => setCurrentIndex(i => (i - 1 + images.length) % images.length);
  const next = () => setCurrentIndex(i => (i + 1) % images.length);

  if (images.length === 0) return null;

  return (
    <section className={`radio-promo-slider ${isChristmasSeason ? 'radio-promo-slider--holiday' : ''}`} aria-label="Campanhas e chamadas da Rádio São Francisco FM">
      <div className="radio-promo-slider__media">
        {images.map((img, i) => (
          <img
            key={i}
            src={img}
            alt={`Campanha promocional ${i + 1} da Rádio São Francisco FM`}
            className={`radio-promo-slider__image ${i === currentIndex ? 'is-active' : ''}`}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      <div className="radio-promo-slider__shade" />
      <div className="radio-promo-slider__content" key={isChristmasSeason ? 'holiday' : 'regular'}>
        <div className="radio-promo-slider__eyebrow"><span className="radio-promo-slider__live-dot" />{campaign.eyebrow}</div>
        <div className="radio-promo-slider__brand"><Radio size={17} strokeWidth={2.5} /> RÁDIO SÃO FRANCISCO <span>106,3 FM</span></div>
        <h2>{campaign.title}</h2>
        <p>{campaign.description}</p>
        <div className="radio-promo-slider__signature"><Headphones size={16} /> {campaign.accent}</div>
      </div>
      <div className="radio-promo-slider__frequency" aria-hidden="true">106,3</div>
      {isChristmasSeason && <div className="radio-promo-slider__sparkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i></div>}

      {images.length > 1 && (
        <>
          <button onClick={prev} aria-label="Slide anterior" className="radio-promo-slider__arrow radio-promo-slider__arrow--prev"><ChevronLeft /></button>
          <button onClick={next} aria-label="Próximo slide" className="radio-promo-slider__arrow radio-promo-slider__arrow--next"><ChevronRight /></button>
          <div className="radio-promo-slider__pagination">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                aria-label={`Ir para a campanha ${i + 1}`}
                aria-current={i === currentIndex ? 'true' : undefined}
                className={i === currentIndex ? 'is-active' : ''}
              />
            ))}
          </div>
        </>
      )}
      <div className="radio-promo-slider__bottom-line" />
    </section>
  );
};

export default ImageSlider;
