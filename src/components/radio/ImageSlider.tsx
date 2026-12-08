import { useState, useEffect } from 'react';
import { useRadio } from '@/contexts/RadioContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import slide1 from '@/assets/slide-1.jpg';
import slide2 from '@/assets/slide-2.jpg';

const ImageSlider = () => {
  const { config } = useRadio();
  const [currentIndex, setCurrentIndex] = useState(0);

  const images = config.slide_imagens.length > 0
    ? [...config.slide_imagens].sort((a, b) => a.ordem - b.ordem).map(s => s.imagem).filter(Boolean)
    : [slide1, slide2];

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
    <section className="radio-promo-slider" aria-label="Campanhas e chamadas da Rádio São Francisco FM">
      <div className="radio-promo-slider__media">
        {images.map((img, i) => (
          <img
            key={i}
            src={img}
            alt={`Slide promocional ${i + 1} da Rádio São Francisco FM`}
            className={`radio-promo-slider__image ${i === currentIndex ? 'is-active' : ''}`}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button onClick={prev} aria-label="Slide anterior" className="radio-promo-slider__arrow radio-promo-slider__arrow--prev"><ChevronLeft /></button>
          <button onClick={next} aria-label="Próximo slide" className="radio-promo-slider__arrow radio-promo-slider__arrow--next"><ChevronRight /></button>
          <div className="radio-promo-slider__pagination">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                aria-label={`Ir para o slide ${i + 1}`}
                aria-current={i === currentIndex ? 'true' : undefined}
                className={i === currentIndex ? 'is-active' : ''}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default ImageSlider;
