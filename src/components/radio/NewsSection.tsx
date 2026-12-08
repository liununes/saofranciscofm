import { Link } from 'react-router-dom';
import { Newspaper, ArrowRight } from 'lucide-react';
import { useRadio } from '@/contexts/RadioContext';

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const NewsSection = () => {
  const { config } = useRadio();

  return (
    <section className="radio-section radio-news bg-card rounded-2xl p-6">
      <h2 className="font-display font-bold text-xl text-foreground flex items-center gap-2 mb-5">
        <Newspaper className="w-5 h-5 text-secondary" />
        Notícias
      </h2>

      <div className="radio-news__grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {config.noticias.map(n => {
          const cardContent = (
            <>
              <div className="radio-news__image">
                {n.imagem ? (
                  <img src={n.imagem} alt={n.titulo} loading="lazy" />
                ) : (
                  <div className="radio-news__image-placeholder" aria-hidden="true" />
                )}
              </div>

              <div className="radio-news__body">
                <h3 className="font-display font-semibold text-base text-foreground group-hover:text-primary transition-colors mb-1.5 break-words">
                  {n.titulo}
                </h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line break-words">
                  {n.resumo}
                </p>
                {n.created_at && (
                  <p className="radio-news__date text-xs text-muted-foreground mt-2">
                    {formatDateTime(n.created_at)}
                  </p>
                )}
                <span className="radio-news__complete inline-flex items-center gap-1 text-sm text-primary font-medium mt-3">
                  Matéria completa <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </>
          );

          return (
            <article key={n.id} className="radio-news__item">
              {n.link_completo ? (
                <a
                  href={n.link_completo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="radio-news__card-link group"
                  aria-label={`Abrir matéria completa: ${n.titulo}`}
                >
                  {cardContent}
                </a>
              ) : (
                <Link
                  to={`/noticia/${n.id}`}
                  className="radio-news__card-link group"
                  aria-label={`Ler notícia: ${n.titulo}`}
                >
                  {cardContent}
                </Link>
              )}
            </article>
          );
        })}

        {config.noticias.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhuma notícia publicada.
          </p>
        )}
      </div>
    </section>
  );
};

export default NewsSection;
