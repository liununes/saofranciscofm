import { useMemo, useState } from 'react';
import { useRadio } from '@/contexts/RadioContext';
import RadioFooter from '@/components/radio/RadioFooter';
import WhatsAppButton from '@/components/radio/WhatsAppButton';
import { Clock, Mic, Radio } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const DIAS_SEMANA = [
  { curto: 'Dom', nome: 'Domingo' },
  { curto: 'Seg', nome: 'Segunda' },
  { curto: 'Ter', nome: 'Terça' },
  { curto: 'Qua', nome: 'Quarta' },
  { curto: 'Qui', nome: 'Quinta' },
  { curto: 'Sex', nome: 'Sexta' },
  { curto: 'Sáb', nome: 'Sábado' },
];

const Programacao = () => {
  const { programas, currentPrograma } = useRadio();
  const [diaSelecionado, setDiaSelecionado] = useState(() => new Date().getDay());

  const programasDoDia = useMemo(
    () => programas
      .filter(prog => prog.dias_semana?.includes(diaSelecionado))
      .sort((a, b) => a.horario_inicio.localeCompare(b.horario_inicio)),
    [programas, diaSelecionado],
  );

  const diasComProgramacao = useMemo(
    () => new Set(programas.flatMap(prog => prog.dias_semana ?? [])),
    [programas],
  );

  return (
    <div className="radio-page min-h-screen bg-background">
      <main className="radio-page__main container mx-auto px-4 py-8">
        <div className="radio-schedule__heading flex items-center gap-3 mb-6">
          <Radio className="w-8 h-8 text-primary" />
          <h1 className="font-display font-bold text-2xl text-foreground">Programação</h1>
        </div>

        {programas.length === 0 ? (
          <p className="text-muted-foreground text-center py-12">Nenhum programa cadastrado.</p>
        ) : (
          <>
            <nav
              aria-label="Dias da programação"
              className="flex gap-2 overflow-x-auto pb-3 mb-6 border-b border-border"
            >
              {DIAS_SEMANA.map((dia, indice) => {
                const selecionado = diaSelecionado === indice;
                const temProgramacao = diasComProgramacao.has(indice);

                return (
                  <button
                    key={dia.curto}
                    type="button"
                    onClick={() => setDiaSelecionado(indice)}
                    aria-pressed={selecionado}
                    className={`relative shrink-0 min-w-[76px] px-4 py-3 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                      selecionado
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {dia.curto}
                    {temProgramacao && (
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                          selecionado ? 'bg-primary-foreground' : 'bg-secondary'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display font-bold text-lg text-foreground">
                {DIAS_SEMANA[diaSelecionado].nome}
              </h2>
              <span className="text-xs text-muted-foreground">Grade do dia</span>
            </div>

            {programasDoDia.length === 0 ? (
              <p className="text-muted-foreground text-center py-12">
                Não há programas cadastrados para {DIAS_SEMANA[diaSelecionado].nome.toLowerCase()}.
              </p>
            ) : (
              <div className="grid gap-4">
                {programasDoDia.map(prog => {
                  const isCurrent = currentPrograma?.id === prog.id;
                  return (
                    <div
                      key={prog.id}
                      className={`radio-schedule__item flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-primary/10 border-primary shadow-md'
                          : 'bg-card border-border hover:shadow-card'
                      }`}
                    >
                      {prog.locutor?.imagem_url ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <img
                              src={prog.locutor.imagem_url}
                              alt={prog.locutor.nome}
                              className="w-14 h-14 rounded-full object-cover border-2 border-secondary cursor-pointer hover:opacity-80 transition-opacity"
                            />
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden bg-transparent border-none shadow-none">
                            <DialogHeader className="sr-only">
                              <DialogTitle>{prog.locutor.nome}</DialogTitle>
                            </DialogHeader>
                            <div className="relative flex items-center justify-center">
                              <img
                                src={prog.locutor.imagem_url}
                                alt={prog.locutor.nome}
                                className="max-w-full max-h-[80vh] object-contain rounded-lg"
                              />
                            </div>
                            <div className="absolute bottom-4 left-0 right-0 text-center">
                              <span className="bg-black/60 text-white px-4 py-2 rounded-full backdrop-blur-sm font-display font-medium">
                                {prog.locutor.nome}
                              </span>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                          <Mic className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display font-bold text-foreground break-words whitespace-normal">
                            {prog.nome}
                          </h3>
                          {isCurrent && (
                            <span className="text-[10px] font-bold uppercase bg-primary text-primary-foreground px-2 py-0.5 rounded-full animate-pulse">
                              AO VIVO
                            </span>
                          )}
                        </div>
                        {prog.locutor && (
                          <p className="text-sm text-muted-foreground">{prog.locutor.nome}</p>
                        )}
                        <span className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Clock className="w-3 h-3" />
                          {prog.horario_inicio.substring(0, 5)} – {prog.horario_fim.substring(0, 5)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      <RadioFooter />
      <WhatsAppButton />
    </div>
  );
};

export default Programacao;
