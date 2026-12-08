import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import RadioPublicTopbar from '@/components/radio/RadioPublicTopbar';
import RadioFooter from '@/components/radio/RadioFooter';
import WhatsAppButton from '@/components/radio/WhatsAppButton';

const Sobre = () => {
  const [pagina, setPagina] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadPage = async () => {
      const { data, error } = await supabase.from('paginas').select('*').eq('slug', 'sobre').single();
      if (!mounted) return;
      if (error) {
        console.error('[Sobre] Não foi possível carregar a página:', error);
        setLoading(false);
        return;
      }
      setPagina(data);
      setLoading(false);
    };

    void loadPage();
    const interval = window.setInterval(() => void loadPage(), 30000);
    const handleRefresh = () => void loadPage();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'sao-francisco-fm:data-updated') void loadPage();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void loadPage();
    };
    window.addEventListener('sao-francisco-fm:data-updated', handleRefresh);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      window.removeEventListener('sao-francisco-fm:data-updated', handleRefresh);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background">Carregando...</div>;

  return (
    <div className="radio-page min-h-screen bg-background">
      <RadioPublicTopbar />
      <main className="radio-page__main radio-article radio-about container mx-auto px-4 py-8 max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-primary hover:underline mb-6">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>
        {pagina?.imagem_url && (
          <img src={pagina.imagem_url} alt={pagina.titulo} className="radio-about__image w-full h-64 object-cover rounded-xl mb-6" />
        )}
        <h1 className="radio-content__heading font-display font-bold text-2xl text-foreground mb-4">{pagina?.titulo || 'Sobre'}</h1>
        <div className="radio-about__body prose prose-sm max-w-none text-foreground whitespace-pre-wrap">
          {pagina?.conteudo || ''}
        </div>
      </main>
      <RadioFooter />
      <WhatsAppButton />
    </div>
  );
};

export default Sobre;
