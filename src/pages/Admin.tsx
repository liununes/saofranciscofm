import { useState, useEffect, useCallback, useRef } from 'react';
import { useRadio } from '@/contexts/RadioContext';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Radio, Music, Newspaper, Image, Users, MessageCircle, Palette, Trash2, Plus, Save, Mic, CalendarClock, Shield, LogOut, Eye, EyeOff, User, FileText, Globe, Phone, ToggleLeft, Megaphone, LayoutDashboard, Menu, Ticket, Sparkles, Copy, AlertTriangle, ChevronDown } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import ImageUpload from '@/components/admin/ImageUpload';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSupabaseErrorMessage, normalizeStreamingUrl } from '@/lib/supabaseUtils';

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const PERMISSIONS = [
  { key: 'editar_programacao', label: 'Programação' },
  { key: 'editar_locutores', label: 'Locutores' },
  { key: 'editar_noticias', label: 'Notícias' },
  { key: 'editar_patrocinadores', label: 'Patrocinadores' },
  { key: 'editar_slides', label: 'Slides' },
  { key: 'editar_streaming', label: 'Streaming' },
  { key: 'editar_cores_layout', label: 'Cores/Layout' },
  { key: 'editar_musicas', label: 'Músicas' },
  { key: 'editar_whatsapp', label: 'WhatsApp' },
  { key: 'editar_geral', label: 'Geral' },
  { key: 'editar_paginas', label: 'Páginas' },
  { key: 'gerenciar_usuarios', label: 'Gerenciar Usuários' },
];

const POSICOES_PATROCINADOR = [
  { value: 'topo', label: 'Topo' },
  { value: 'barra_centro_em_cima', label: 'Barra Central (Header)' },
  { value: 'centro', label: 'Centro' },
  { value: 'esquerda', label: 'Esquerda' },
  { value: 'direita', label: 'Direita' },
  { value: 'rodape', label: 'Rodapé' },
];

const SOCIAL_ICONS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'smartphone', label: 'Google Play' },
  { value: 'apple', label: 'App Store' },
  { value: 'globe', label: 'Site' },
  { value: 'link', label: 'Link' },
];

const ImageHint = ({ text }: { text: string }) => (
  <p className="text-[10px] text-muted-foreground mt-1">📐 {text} • 📦 Máx. 2MB</p>
);

function useDebouncedSave(saveFn: (id: string, updates: any) => Promise<void>, delay = 600) {
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  return useCallback((id: string, updates: any) => {
    const key = `${id}-${Object.keys(updates).join(',')}`;
    if (timers.current[key]) clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => {
      void saveFn(id, updates).catch((error) => {
        toast.error(getSupabaseErrorMessage(error));
      });
      delete timers.current[key];
    }, delay);
  }, [saveFn, delay]);
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  permission?: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'geral', label: 'Geral', icon: Radio, permission: 'editar_geral' },
  { id: 'locutores', label: 'Locutores', icon: Mic, permission: 'editar_locutores' },
  { id: 'programas', label: 'Programas', icon: CalendarClock, permission: 'editar_programacao' },
  { id: 'musicas', label: 'Músicas', icon: Music, permission: 'editar_musicas' },
  { id: 'noticias', label: 'Notícias', icon: Newspaper, permission: 'editar_noticias' },
  { id: 'promocoes', label: 'Promoções', icon: Ticket, permission: 'editar_noticias' },
  { id: 'patrocinadores', label: 'Patrocinadores', icon: Users, permission: 'editar_patrocinadores' },
  { id: 'slides', label: 'Slides', icon: Image, permission: 'editar_slides' },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, permission: 'editar_whatsapp' },
  { id: 'aparencia', label: 'Aparência', icon: Palette, permission: 'editar_cores_layout' },
  { id: 'paginas', label: 'Páginas', icon: FileText, permission: 'editar_paginas' },
  { id: 'redes_sociais', label: 'Redes Sociais', icon: Globe, permission: 'editar_geral' },
  { id: 'visibilidade', label: 'Visibilidade', icon: ToggleLeft, permission: 'editar_geral' },
  { id: 'anuncios', label: 'Anúncios', icon: Megaphone, permission: 'editar_geral' },
  { id: 'usuarios', label: 'Usuários', icon: Shield, adminOnly: true },
  { id: 'perfil', label: 'Perfil', icon: User },
];

const notifyPublicDataUpdated = () => {
  const eventName = 'sao-francisco-fm:data-updated';
  window.dispatchEvent(new Event(eventName));
  try {
    window.localStorage.setItem('sao-francisco-fm:data-updated', String(Date.now()));
  } catch (error) {
    console.warn('[Admin] Não foi possível registrar o aviso de atualização pública:', error);
  }
};

const AdminPanel = () => {
  const { refreshData } = useRadio();
  const { user, isAdmin, permissions, signOut, updatePassword } = useAuth();

  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [rc, setRc] = useState<any>({});
  const [locutores, setLocutores] = useState<any[]>([]);
  const [programas, setProgramas] = useState<any[]>([]);
  const [musicas, setMusicas] = useState<any[]>([]);
  const [noticias, setNoticias] = useState<any[]>([]);
  const [patrocinadores, setPatrocinadores] = useState<any[]>([]);
  const [slides, setSlides] = useState<any[]>([]);
  const [expandedSlideIds, setExpandedSlideIds] = useState<string[]>([]);
  const [expandedThemeIds, setExpandedThemeIds] = useState<string[]>([]);
  const [paginas, setPaginas] = useState<any[]>([]);
  const [socialLinks, setSocialLinks] = useState<any[]>([]);
  const [publicidades, setPublicidades] = useState<any[]>([]);
  const [promocoes, setPromocoes] = useState<any[]>([]);
  const [prorrogacoes, setProrrogacoes] = useState<Record<string, string>>({});
  const [stats, setStats] = useState({ today: 0, total: 0 });
  const [saving, setSaving] = useState(false);
  const [aiSourceTitle, setAiSourceTitle] = useState('');
  const [aiSourceName, setAiSourceName] = useState('');
  const [aiSourceUrl, setAiSourceUrl] = useState('');
  const [aiSourceText, setAiSourceText] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiDraft, setAiDraft] = useState<any>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPerms, setNewUserPerms] = useState<string[]>([]);

  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const isMasterAccount = user?.email === 'liununes06@gmail.com';
  const hasPermission = (perm: string) => isAdmin || isMasterAccount || permissions.includes(perm);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const [rcRes, locRes, progRes, musRes, notRes, patRes, slidRes, pagRes, socialRes, promoRes] = await Promise.allSettled([
        supabase.from('radio_config').select('*').limit(1).single(),
        supabase.from('locutores').select('*').order('created_at'),
        supabase.from('programas').select('*, locutores(*)').order('horario_inicio'),
        supabase.from('musicas_recentes').select('*').order('created_at', { ascending: false }),
        supabase.from('noticias').select('*').order('created_at', { ascending: false }),
        supabase.from('patrocinadores').select('*').order('created_at'),
        supabase.from('slide_imagens').select('*').order('ordem'),
        supabase.from('paginas').select('*').order('slug'),
        supabase.from('social_links').select('*').order('ordem'),
        supabase.from('promocoes').select('*').order('created_at', { ascending: false }),
      ]);

      const results = [rcRes, locRes, progRes, musRes, notRes, patRes, slidRes, pagRes, socialRes, promoRes];
      const errors = results
        .filter(result => result.status === 'fulfilled' && result.value.error)
        .map(result => result.status === 'fulfilled' ? result.value.error : null)
        .filter(Boolean);

      if (errors.length > 0) {
        console.error('[Admin] Erros ao carregar dados:', errors);
        toast.error(getSupabaseErrorMessage(errors[0], 'Não foi possível carregar os dados do painel.'));
      }

      setRc(rcRes.status === 'fulfilled' ? rcRes.value.data || {} : {});
      setLocutores(locRes.status === 'fulfilled' ? locRes.value.data || [] : []);
      setProgramas(progRes.status === 'fulfilled' ? progRes.value.data || [] : []);
      setMusicas(musRes.status === 'fulfilled' ? musRes.value.data || [] : []);
      setNoticias(notRes.status === 'fulfilled' ? notRes.value.data || [] : []);
      setPatrocinadores(patRes.status === 'fulfilled' ? patRes.value.data || [] : []);
      setSlides(slidRes.status === 'fulfilled' ? slidRes.value.data || [] : []);
      setPaginas(pagRes.status === 'fulfilled' ? pagRes.value.data || [] : []);
      setSocialLinks(socialRes.status === 'fulfilled' ? socialRes.value.data || [] : []);
      setPromocoes(promoRes.status === 'fulfilled' ? promoRes.value.data || [] : []);

      setStats({ total: 0, today: 0 });

      if (isAdmin || permissions.includes('gerenciar_usuarios')) {
        try {
          const { data: profiles, error: profilesError } = await supabase.from('profiles').select('*');
          if (profilesError) throw profilesError;
          if (profiles) {
            const usersWithRoles = await Promise.all(profiles.map(async (p) => {
              const { data: roles, error: rolesError } = await supabase.from('user_roles').select('role').eq('user_id', p.user_id);
              const { data: perms, error: permsError } = await supabase.from('user_permissions').select('permission').eq('user_id', p.user_id);
              if (rolesError) throw rolesError;
              if (permsError) throw permsError;
              return { ...p, roles: roles || [], permissions: perms?.map(pp => pp.permission) || [] };
            }));
            setUsers(usersWithRoles);
          }
        } catch (error) {
          console.error('[Admin] Erro ao carregar usuários:', error);
          setUsers([]);
          toast.error(getSupabaseErrorMessage(error, 'Não foi possível carregar os usuários.'));
        }
      }
    } catch (error) {
      console.error('[Admin] Erro ao carregar dados do painel:', error);
      toast.error(getSupabaseErrorMessage(error, 'Não foi possível carregar os dados do painel.'));
    }
  };

  const saveConfig = async () => {
    if (!user) {
      toast.error('Sua sessão expirou. Entre novamente para salvar.');
      return;
    }

    let streamingUrl: string;
    let backupStreamingUrl: string | null = null;
    try {
      streamingUrl = normalizeStreamingUrl(String(rc.streaming_url || ''), { allowHttpOnHttps: true });
      if (!streamingUrl) throw new Error('Informe a URL do streaming principal antes de salvar.');
      const rawBackupUrl = String(rc.streaming_url_backup || '').trim();
      if (rawBackupUrl) backupStreamingUrl = normalizeStreamingUrl(rawBackupUrl, { allowHttpOnHttps: true });
      if (rc.streaming_backup_enabled && !backupStreamingUrl) {
        throw new Error('Informe a URL da fonte reserva ou desative a reserva.');
      }
    } catch (error) {
      toast.error(getSupabaseErrorMessage(error));
      return;
    }

    setSaving(true);
    const payload = {
      nome_radio: rc.nome_radio,
      logo_principal: rc.logo_principal,
      logo_extra: rc.logo_extra,
      logo_extra_posicao: rc.logo_extra_posicao,
      streaming_url: streamingUrl,
      streaming_url_backup: backupStreamingUrl,
      streaming_backup_enabled: Boolean(rc.streaming_backup_enabled && backupStreamingUrl),
      streaming_failover_mode: rc.streaming_failover_mode === 'automatic' ? 'automatic' : 'manual',
      streaming_active_source: rc.streaming_active_source === 'backup' && backupStreamingUrl ? 'backup' : 'primary',
      player_posicao: rc.player_posicao,
      logo_posicao: rc.logo_posicao,
      logo_tamanho: rc.logo_tamanho,
      patrocinador_alinhamento: rc.patrocinador_alinhamento,
      tema: rc.tema,
      visual_config: rc.visual_config || { enabled: true, style: 'ice', quantity: 14, speed: 18, size: 16, intensity: 75, radio_details: true },
      musica_atual: rc.musica_atual,
      whatsapp_numero: rc.whatsapp_numero,
      whatsapp_mensagem: rc.whatsapp_mensagem,
      cor_primaria: rc.cor_primaria,
      cor_secundaria: rc.cor_secundaria,
      cor_texto: rc.cor_texto,
      cor_fundo: rc.cor_fundo,
      imagem_fundo: rc.imagem_fundo,
      imagem_fundo_modo: rc.imagem_fundo_modo,
      telefone_contato: rc.telefone_contato,
      telefone_link: rc.telefone_link || '',
      visibilidade_logo: rc.visibilidade_logo,
      visibilidade_noticias: rc.visibilidade_noticias,
      visibilidade_musicas: rc.visibilidade_musicas,
      visibilidade_player: rc.visibilidade_player,
      visibilidade_patrocinadores: rc.visibilidade_patrocinadores,
      visibilidade_slides: rc.visibilidade_slides,
      visibilidade_mapa: rc.visibilidade_mapa,
      visibilidade_telefone: rc.visibilidade_telefone,
      visibilidade_destaque: rc.visibilidade_destaque,
      visibilidade_proximo_programa: rc.visibilidade_proximo_programa,
      visibilidade_participacao: rc.visibilidade_participacao,
      visibilidade_premium: rc.visibilidade_premium,
      telefone_posicao: rc.telefone_posicao,
      ads_topo_codigo: rc.ads_topo_codigo,
      ads_topo_ativo: rc.ads_topo_ativo,
      ads_meio_codigo: rc.ads_meio_codigo,
      ads_meio_ativo: rc.ads_meio_ativo,
      ads_rodape_codigo: rc.ads_rodape_codigo,
      ads_rodape_ativo: rc.ads_rodape_ativo,
      noticias_posicao: rc.noticias_posicao || 'centro',
    };

    try {
      if (rc?.id) {
        const { data, error } = await supabase
          .from('radio_config')
          .update(payload)
          .eq('id', rc.id)
          .select('*');
        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error('Nenhuma configuração foi atualizada. Verifique se sua conta possui a role admin e se o registro existe.');
        }
        setRc(data[0]);
      } else {
        const { data, error } = await supabase
          .from('radio_config')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        if (data) setRc(data);
      }

      toast.success('Configuração salva com sucesso!');
      notifyPublicDataUpdated();
      await refreshData();
    } catch (error) {
      console.error('[Admin] Erro ao salvar configuração:', error);
      toast.error(getSupabaseErrorMessage(error, 'Não foi possível salvar a configuração.'));
    } finally {
      setSaving(false);
    }
  };

  // --- Debounced DB persistence ---
  const persistLocutor = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('locutores').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSaveLocutor = useDebouncedSave(persistLocutor);

  const persistPrograma = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('programas').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSavePrograma = useDebouncedSave(persistPrograma);

  const persistMusica = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('musicas_recentes').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSaveMusica = useDebouncedSave(persistMusica);

  const persistNoticia = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('noticias').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSaveNoticia = useDebouncedSave(persistNoticia);

  const persistPatrocinador = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('patrocinadores').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSavePatrocinador = useDebouncedSave(persistPatrocinador);

  const persistSlide = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('slide_imagens').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSaveSlide = useDebouncedSave(persistSlide);

  const persistPagina = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('paginas').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSavePagina = useDebouncedSave(persistPagina);

  const updateLocutor = (id: string, updates: any) => { setLocutores(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l)); debouncedSaveLocutor(id, updates); };
  const updateLocutorImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('locutores').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar locutor: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setLocutores(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
    notifyPublicDataUpdated();
  };
  const updatePrograma = (id: string, updates: any) => { setProgramas(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p)); debouncedSavePrograma(id, updates); };
  const updateProgramaImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('programas').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar programa: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setProgramas(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    notifyPublicDataUpdated();
  };
  const updateMusica = (id: string, updates: any) => { setMusicas(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m)); debouncedSaveMusica(id, updates); };
  const updateNoticia = (id: string, updates: any) => { setNoticias(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n)); debouncedSaveNoticia(id, updates); };
  const updateNoticiaImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('noticias').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar notícia: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setNoticias(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
    notifyPublicDataUpdated();
    await refreshData();
  };
  const updatePatrocinador = (id: string, updates: any) => { setPatrocinadores(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p)); debouncedSavePatrocinador(id, updates); };
  const updatePatrocinadorImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('patrocinadores').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar patrocinador: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setPatrocinadores(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    notifyPublicDataUpdated();
  };
  const updateSlide = (id: string, updates: any) => { setSlides(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s)); debouncedSaveSlide(id, updates); };
  const updateSlideImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('slide_imagens').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar slide: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setSlides(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    notifyPublicDataUpdated();
  };
  const updatePagina = (id: string, updates: any) => { setPaginas(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p)); debouncedSavePagina(id, updates); };
  const updatePaginaImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('paginas').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar página: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setPaginas(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    notifyPublicDataUpdated();
  };

  const addLocutor = async () => {
    try {
      const { data, error } = await supabase.from('locutores').insert({ nome: 'Novo Locutor' }).select().single();
      if (error) throw error;
      if (data) setLocutores(prev => [...prev, data]);
      notifyPublicDataUpdated();
      toast.success('Locutor criado.');
    } catch (error) { toast.error(`Erro ao criar locutor: ${getSupabaseErrorMessage(error)}`); }
  };
  const deleteLocutor = async (id: string) => {
    try {
      const { error } = await supabase.from('locutores').delete().eq('id', id);
      if (error) throw error;
      setLocutores(prev => prev.filter(l => l.id !== id));
      notifyPublicDataUpdated();
      toast.success('Locutor removido.');
    } catch (error) { toast.error(`Erro ao remover locutor: ${getSupabaseErrorMessage(error)}`); }
  };
  const addPrograma = async () => {
    try {
      const { data, error } = await supabase.from('programas').insert({ nome: 'Novo Programa', horario_inicio: '06:00', horario_fim: '10:00', dias_semana: [1, 2, 3, 4, 5] }).select('*, locutores(*)').single();
      if (error) throw error;
      if (data) setProgramas(prev => [...prev, data]);
      notifyPublicDataUpdated();
      toast.success('Programa criado.');
    } catch (error) { toast.error(`Erro ao criar programa: ${getSupabaseErrorMessage(error)}`); }
  };
  const deletePrograma = async (id: string) => {
    try {
      const { error } = await supabase.from('programas').delete().eq('id', id);
      if (error) throw error;
      setProgramas(prev => prev.filter(p => p.id !== id));
      notifyPublicDataUpdated();
      toast.success('Programa removido.');
    } catch (error) { toast.error(`Erro ao remover programa: ${getSupabaseErrorMessage(error)}`); }
  };
  const addMusica = async () => {
    try {
      const { data, error } = await supabase.from('musicas_recentes').insert({ titulo: 'Nova música', artista: 'Artista', hora_execucao: '' }).select().single();
      if (error) throw error;
      if (data) setMusicas(prev => [data, ...prev]);
      notifyPublicDataUpdated();
      toast.success('Música criada.');
    } catch (error) { toast.error(`Erro ao criar música: ${getSupabaseErrorMessage(error)}`); }
  };
  const deleteMusica = async (id: string) => {
    try {
      const { error } = await supabase.from('musicas_recentes').delete().eq('id', id);
      if (error) throw error;
      setMusicas(prev => prev.filter(m => m.id !== id));
      notifyPublicDataUpdated();
      toast.success('Música removida.');
    } catch (error) { toast.error(`Erro ao remover música: ${getSupabaseErrorMessage(error)}`); }
  };
  const generateAiNews = async () => {
    if (!aiSourceTitle.trim() || !aiSourceName.trim() || !aiSourceUrl.trim() || aiSourceText.trim().length < 120) {
      toast.error('Preencha título, fonte, link e pelo menos 120 caracteres do material original.');
      return;
    }
    setAiGenerating(true);
    setAiDraft(null);
    try {
      const { data, error } = await supabase.functions.invoke('gemini-news-draft', {
        body: {
          title: aiSourceTitle,
          source: aiSourceName,
          sourceUrl: aiSourceUrl,
          sourceText: aiSourceText,
        },
      });
      if (error) throw error;
      if (!data?.success || !data?.draft) throw new Error(data?.error || 'Não foi possível gerar a prévia.');
      setAiDraft(data.draft);
      toast.success('Prévia gerada. Revise o conteúdo antes de utilizá-lo.');
    } catch (error: any) {
      let userMessage = error?.message || 'Falha ao gerar a matéria com IA.';
      if (error?.context instanceof Response) {
        try {
          const details = await error.context.clone().json();
          if (typeof details?.error === 'string' && details.error.trim()) userMessage = details.error;
        } catch {
          // Mantém a mensagem original quando a resposta não vier em JSON.
        }
      }
      console.error('[Admin] Erro ao gerar notícia com Gemini:', error);
      toast.error(userMessage);
    } finally {
      setAiGenerating(false);
    }
  };

  const copyAiDraft = async () => {
    if (!aiDraft) return;
    const text = `${aiDraft.titulo}\n\n${aiDraft.resumo}\n\n${aiDraft.conteudo}\n\nFonte: ${aiDraft.fonte} — ${aiDraft.link_fonte}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Prévia copiada.');
    } catch {
      toast.error('Não foi possível copiar automaticamente. Selecione e copie o texto.');
    }
  };

  const addNoticia = async () => {
    try {
      const { data, error } = await supabase.from('noticias').insert({ titulo: 'Nova notícia', resumo: '', link_completo: '' }).select().single();
      if (error) throw error;
      if (data) setNoticias(prev => [data, ...prev]);
      notifyPublicDataUpdated();
      toast.success('Notícia criada.');
    } catch (error) { toast.error(`Erro ao criar notícia: ${getSupabaseErrorMessage(error)}`); }
  };
  const deleteNoticia = async (id: string) => {
    try {
      const { error } = await supabase.from('noticias').delete().eq('id', id);
      if (error) throw error;
      setNoticias(prev => prev.filter(n => n.id !== id));
      notifyPublicDataUpdated();
      toast.success('Notícia removida.');
    } catch (error) { toast.error(`Erro ao remover notícia: ${getSupabaseErrorMessage(error)}`); }
  };
  const addPatrocinador = async () => {
    try {
      const { data, error } = await supabase.from('patrocinadores').insert({ nome: 'Novo patrocinador', tipo: 'normal', posicao: 'rodape' }).select().single();
      if (error) throw error;
      if (data) setPatrocinadores(prev => [...prev, data]);
      notifyPublicDataUpdated();
      toast.success('Patrocinador criado.');
    } catch (error) { toast.error(`Erro ao criar patrocinador: ${getSupabaseErrorMessage(error)}`); }
  };
  const deletePatrocinador = async (id: string) => {
    try {
      const { error } = await supabase.from('patrocinadores').delete().eq('id', id);
      if (error) throw error;
      setPatrocinadores(prev => prev.filter(p => p.id !== id));
      notifyPublicDataUpdated();
      toast.success('Patrocinador removido.');
    } catch (error) { toast.error(`Erro ao remover patrocinador: ${getSupabaseErrorMessage(error)}`); }
  };
  const addSlide = async () => {
    try {
      const { data, error } = await supabase.from('slide_imagens').insert({ imagem_url: '', ordem: slides.length, ativo: true }).select().single();
      if (error) throw error;
      if (data) {
        setSlides(prev => [...prev, data]);
        setExpandedSlideIds(prev => [...prev, data.id]);
      }
      notifyPublicDataUpdated();
      toast.success('Slide criado.');
    } catch (error) { toast.error(`Erro ao criar slide: ${getSupabaseErrorMessage(error)}`); }
  };
  const deleteSlide = async (id: string) => {
    try {
      const { error } = await supabase.from('slide_imagens').delete().eq('id', id);
      if (error) throw error;
      setSlides(prev => prev.filter(s => s.id !== id));
      notifyPublicDataUpdated();
      toast.success('Slide removido.');
    } catch (error) { toast.error(`Erro ao remover slide: ${getSupabaseErrorMessage(error)}`); }
  };

  const addSocialLink = async () => {
    try {
      const { data, error } = await supabase.from('social_links').insert({ nome: 'Novo Link', url: '', icone: 'link', ordem: socialLinks.length, ativo: false }).select().single();
      if (error) throw error;
      if (data) setSocialLinks(prev => [...prev, data]);
      notifyPublicDataUpdated();
      toast.success('Link criado.');
    } catch (error) { toast.error(`Erro ao criar link: ${getSupabaseErrorMessage(error)}`); }
  };
  const deleteSocialLink = async (id: string) => {
    try {
      const { error } = await supabase.from('social_links').delete().eq('id', id);
      if (error) throw error;
      setSocialLinks(prev => prev.filter(s => s.id !== id));
      notifyPublicDataUpdated();
      toast.success('Link removido.');
    } catch (error) { toast.error(`Erro ao remover link: ${getSupabaseErrorMessage(error)}`); }
  };
  const persistSocialLink = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('social_links').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);
  const debouncedSaveSocialLink = useDebouncedSave(persistSocialLink);
  const updateSocialLink = (id: string, updates: any) => { setSocialLinks(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s)); debouncedSaveSocialLink(id, updates); };
  const updateSocialLinkImmediate = async (id: string, updates: any) => {
    const { error } = await supabase.from('social_links').update(updates).eq('id', id);
    if (error) { toast.error(`Erro ao salvar link: ${getSupabaseErrorMessage(error)}`); await loadAll(); return; }
    setSocialLinks(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    notifyPublicDataUpdated();
  };

  const createUser = async () => {
    if (!newUserEmail || !newUserPassword) { toast.error('Preencha e-mail e senha.'); return; }
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: newUserEmail, password: newUserPassword,
      options: { data: { display_name: newUserName || newUserEmail } },
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Usuário criado! (Verifique o e-mail para confirmar)');
    if (signUpData?.user && newUserPerms.length > 0) {
      const permsToInsert = newUserPerms.map(p => ({ user_id: signUpData.user!.id, permission: p }));
      await supabase.from('user_permissions').insert(permsToInsert);
    }
    setNewUserEmail(''); setNewUserPassword(''); setNewUserName(''); setNewUserPerms([]);
    setTimeout(loadAll, 2000);
  };

  const toggleUserRole = async (userId: string, currentIsAdmin: boolean) => {
    if (currentIsAdmin) { await supabase.from('user_roles').delete().eq('user_id', userId).eq('role', 'admin'); }
    else { await supabase.from('user_roles').insert({ user_id: userId, role: 'admin' }); }
    loadAll();
  };

  const toggleUserPermission = async (userId: string, perm: string, has: boolean) => {
    if (has) { await supabase.from('user_permissions').delete().eq('user_id', userId).eq('permission', perm); }
    else { await supabase.from('user_permissions').insert({ user_id: userId, permission: perm }); }
    loadAll();
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 6) { toast.error('Senha deve ter pelo menos 6 caracteres.'); return; }
    const { error } = await updatePassword(newPassword);
    if (error) toast.error('Erro ao alterar senha.');
    else { toast.success('Senha alterada com sucesso!'); setNewPassword(''); }
  };

  const filteredNavItems = NAV_ITEMS.filter(item => {
    if (item.adminOnly) return isAdmin || hasPermission('gerenciar_usuarios');
    if (item.permission) return hasPermission(item.permission);
    return true;
  });

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return renderDashboard();
      case 'geral': return renderGeral();
      case 'locutores': return renderLocutores();
      case 'programas': return renderProgramas();
      case 'musicas': return renderMusicas();
      case 'noticias': return renderNoticias();
      case 'promocoes': return renderPromocoes();
      case 'patrocinadores': return renderPatrocinadores();
      case 'slides': return renderSlides();
      case 'whatsapp': return renderWhatsApp();
      case 'aparencia': return renderAparencia();
      case 'paginas': return renderPaginas();
      case 'redes_sociais': return renderRedesSociais();
      case 'visibilidade': return renderVisibilidade();
      case 'anuncios': return renderAnuncios();
      case 'usuarios': return renderUsuarios();
      case 'perfil': return renderPerfil();
      default: return renderDashboard();
    }
  };

  // =================== RENDER SECTIONS ===================

  const renderDashboard = () => (
    <div className="space-y-6">
      <h2 className="font-display font-bold text-xl text-foreground">Dashboard</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('noticias')}>
          <CardContent className="pt-6 text-center">
            <Newspaper className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold text-foreground">{noticias.length}</p>
            <p className="text-xs text-muted-foreground">Notícias</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('programas')}>
          <CardContent className="pt-6 text-center">
            <CalendarClock className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold text-foreground">{programas.length}</p>
            <p className="text-xs text-muted-foreground">Programas</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('locutores')}>
          <CardContent className="pt-6 text-center">
            <Mic className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold text-foreground">{locutores.length}</p>
            <p className="text-xs text-muted-foreground">Locutores</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('patrocinadores')}>
          <CardContent className="pt-6 text-center">
            <Users className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold text-foreground">{patrocinadores.length}</p>
            <p className="text-xs text-muted-foreground">Patrocinadores</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm">Últimas Notícias</CardTitle></CardHeader>
          <CardContent>
            {noticias.slice(0, 5).map(n => (
              <div key={n.id} className="flex items-center gap-2 py-2 border-b last:border-0">
                {n.destaque && <span className="text-xs">⭐</span>}
                <p className="text-sm text-foreground truncate flex-1">{n.titulo || '(sem título)'}</p>
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{n.created_at ? new Date(n.created_at).toLocaleDateString('pt-BR') : ''}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm">Programação Ativa</CardTitle></CardHeader>
          <CardContent>
            {programas.filter(p => p.ativo).slice(0, 5).map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <p className="text-sm text-foreground">{p.nome}</p>
                <span className="text-xs text-muted-foreground">{(p.horario_inicio || '').substring(0, 5)} - {(p.horario_fim || '').substring(0, 5)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderGeral = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Configurações Gerais</h2>
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Nome da Rádio</Label><Input value={rc.nome_radio || ''} onChange={e => setRc({ ...rc, nome_radio: e.target.value })} /></div>
            <div><Label>URL do Streaming Principal</Label><Input value={rc.streaming_url || ''} onChange={e => setRc({ ...rc, streaming_url: e.target.value })} placeholder="https://stm28.srvaudio.com.br:10884/" /></div>
            <div>
              <Label>URL do Streaming Reserva</Label>
              <Input value={rc.streaming_url_backup || ''} onChange={e => setRc({ ...rc, streaming_url_backup: e.target.value })} placeholder="http://streaming.liurecord.com.br:8015/" />
              <p className="text-[11px] text-muted-foreground mt-1">A reserva fica cadastrada, mas começa desativada para não interromper a fonte principal.</p>
            </div>
            <div>
              <Label>Fonte ativa</Label>
              <Select value={rc.streaming_active_source || 'primary'} onValueChange={v => setRc({ ...rc, streaming_active_source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="primary">Principal</SelectItem>
                  <SelectItem value="backup" disabled={!rc.streaming_backup_enabled}>Reserva</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Modo de troca</Label>
              <Select value={rc.streaming_failover_mode || 'manual'} onValueChange={v => setRc({ ...rc, streaming_failover_mode: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual</SelectItem>
                  <SelectItem value="automatic">Automático em caso de falha</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch checked={Boolean(rc.streaming_backup_enabled)} onCheckedChange={checked => setRc({ ...rc, streaming_backup_enabled: checked, streaming_active_source: checked ? (rc.streaming_active_source || 'primary') : 'primary' })} />
              <div>
                <Label>Ativar fonte reserva</Label>
                <p className="text-[11px] text-muted-foreground">Permite uso manual e/ou failover automático.</p>
              </div>
            </div>
            <div>
              <Label>Logo Principal</Label>
              <ImageHint text="Recomendado: 300×120 px (PNG/JPG)" />
              <ImageUpload value={rc.logo_principal} onChange={url => setRc({ ...rc, logo_principal: url })} folder="logos" />
            </div>
            <div>
              <Label>Logo Extra</Label>
              <ImageHint text="Recomendado: 300×120 px (PNG/JPG)" />
              <ImageUpload value={rc.logo_extra} onChange={url => setRc({ ...rc, logo_extra: url })} folder="logos" />
            </div>
            <div>
              <Label>Posição da Logo Extra</Label>
              <Select value={rc.logo_extra_posicao || 'right'} onValueChange={v => setRc({ ...rc, logo_extra_posicao: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Esquerda do Player</SelectItem>
                  <SelectItem value="right">Direita do Player</SelectItem>
                  <SelectItem value="above">Centralizada Acima</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Posição da Logo</Label>
              <Select value={rc.logo_posicao || 'left'} onValueChange={v => setRc({ ...rc, logo_posicao: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Esquerda do Player</SelectItem>
                  <SelectItem value="right">Direita do Player</SelectItem>
                  <SelectItem value="above">Centralizada Acima</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Tamanho da Logo (px)</Label><Input type="number" min={40} max={200} value={rc.logo_tamanho || 80} onChange={e => setRc({ ...rc, logo_tamanho: parseInt(e.target.value) || 80 })} /></div>
            <div>
              <Label>Posição do Player</Label>
              <Select value={rc.player_posicao || 'center'} onValueChange={v => setRc({ ...rc, player_posicao: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Esquerda</SelectItem>
                  <SelectItem value="center">Centro</SelectItem>
                  <SelectItem value="right">Direita</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Música Atual</Label><Input value={rc.musica_atual || ''} onChange={e => setRc({ ...rc, musica_atual: e.target.value })} /></div>
          </div>
        </CardContent>
      </Card>

      {/* Phone Contact Section */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm flex items-center gap-2"><Phone className="w-4 h-4" /> Telefone de Contato</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Número exibido</Label><Input value={rc.telefone_contato || ''} onChange={e => setRc({ ...rc, telefone_contato: e.target.value })} placeholder="3511-2000" /></div>
            <div><Label>Link ao clicar (URL ou tel:)</Label><Input value={rc.telefone_link || ''} onChange={e => setRc({ ...rc, telefone_link: e.target.value })} placeholder="https://wa.me/553335112000 ou tel:+553335112000" /></div>
            <div>
              <Label>Posição do Telefone</Label>
              <Select value={rc.telefone_posicao || 'player'} onValueChange={v => setRc({ ...rc, telefone_posicao: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="player">Ao lado do Player</SelectItem>
                  <SelectItem value="header">Cabeçalho (Header)</SelectItem>
                  <SelectItem value="topo">Barra acima do Player</SelectItem>
                  <SelectItem value="centro">Centro do conteúdo</SelectItem>
                  <SelectItem value="meio-esquerda">Meio - Esquerda</SelectItem>
                  <SelectItem value="meio-direita">Meio - Direita</SelectItem>
                  <SelectItem value="rodape">Rodapé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Se o link estiver vazio, será usado <code>tel:</code> + o número informado.</p>
        </CardContent>
      </Card>
    </div>
  );

  const renderLocutores = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Locutores</h2>
        <Button onClick={addLocutor} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>
      <div className="space-y-3">
        {locutores.map(l => (
          <Card key={l.id}>
            <CardContent className="pt-4 flex items-start gap-3">
              <div>
                <ImageUpload value={l.imagem_url} onChange={url => updateLocutorImmediate(l.id, { imagem_url: url })} folder="locutores" />
                <ImageHint text="400×400 px (quadrada)" />
              </div>
              <div className="flex-1"><Input placeholder="Nome do locutor" value={l.nome} onChange={e => updateLocutor(l.id, { nome: e.target.value })} /></div>
              <Button variant="ghost" size="icon" onClick={() => deleteLocutor(l.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderProgramas = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Programação</h2>
        <Button onClick={addPrograma} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>
      <div className="space-y-4">
        {programas.map(p => (
          <Card key={p.id}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-start gap-2">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input placeholder="Nome do programa" value={p.nome} onChange={e => updatePrograma(p.id, { nome: e.target.value })} />
                  <Select value={p.locutor_id || ''} onValueChange={v => updateProgramaImmediate(p.id, { locutor_id: v || null })}>
                    <SelectTrigger><SelectValue placeholder="Selecionar locutor" /></SelectTrigger>
                    <SelectContent>{locutores.map(l => <SelectItem key={l.id} value={l.id}>{l.nome}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="time" value={(p.horario_inicio || '').substring(0, 5)} onChange={e => updateProgramaImmediate(p.id, { horario_inicio: e.target.value })} />
                  <Input type="time" value={(p.horario_fim || '').substring(0, 5)} onChange={e => updateProgramaImmediate(p.id, { horario_fim: e.target.value })} />
                </div>
                <Button variant="ghost" size="icon" onClick={() => deletePrograma(p.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {DIAS_SEMANA.map((dia, i) => (
                  <label key={i} className="flex items-center gap-1 text-xs">
                    <Checkbox checked={(p.dias_semana || []).includes(i)} onCheckedChange={checked => {
                      const dias = checked ? [...(p.dias_semana || []), i] : (p.dias_semana || []).filter((d: number) => d !== i);
                      updateProgramaImmediate(p.id, { dias_semana: dias });
                    }} />
                    {dia}
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderMusicas = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Últimas Músicas Tocadas</h2>
        <Button onClick={addMusica} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>
      <div className="space-y-3">
        {musicas.map(m => (
          <Card key={m.id}>
            <CardContent className="pt-4 flex items-center gap-3">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input placeholder="Título" value={m.titulo} onChange={e => updateMusica(m.id, { titulo: e.target.value })} />
                <Input placeholder="Artista" value={m.artista} onChange={e => updateMusica(m.id, { artista: e.target.value })} />
                <Input type="time" value={m.hora_execucao} onChange={e => updateMusica(m.id, { hora_execucao: e.target.value })} />
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteMusica(m.id)} className="text-destructive flex-shrink-0"><Trash2 className="w-4 h-4" /></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderNoticias = () => (
    <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-display font-bold text-xl text-foreground">Notícias</h2>
        <Button onClick={addNoticia} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="w-5 h-5 text-primary" /> Gerar matéria com Gemini</CardTitle>
          <p className="text-sm text-muted-foreground">Cole o material de uma fonte confiável. A IA cria uma versão autoral para revisão. Nada é salvo ou publicado automaticamente.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Título original</Label><Input value={aiSourceTitle} onChange={e => setAiSourceTitle(e.target.value)} placeholder="Título da notícia na fonte" /></div>
            <div className="space-y-1"><Label>Nome da fonte</Label><Input value={aiSourceName} onChange={e => setAiSourceName(e.target.value)} placeholder="Ex.: Defesa Civil, Agência Brasil..." /></div>
          </div>
          <div className="space-y-1"><Label>Link da notícia original</Label><Input value={aiSourceUrl} onChange={e => setAiSourceUrl(e.target.value)} placeholder="https://..." /></div>
          <div className="space-y-1"><Label>Texto ou informações da fonte</Label><Textarea value={aiSourceText} onChange={e => setAiSourceText(e.target.value)} rows={7} placeholder="Cole aqui o texto ou os dados confirmados que servirão de base para a matéria (mínimo de 120 caracteres)." /></div>
          <Button onClick={generateAiNews} disabled={aiGenerating} className="gap-2">
            <Sparkles className="w-4 h-4" />{aiGenerating ? 'Gerando prévia...' : 'Gerar matéria com IA'}
          </Button>
          {aiDraft && (
            <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="w-4 h-4 text-primary" /> Prévia gerada — não publicada</div>
                <span className="text-xs text-muted-foreground">Consistência estimada: {aiDraft.confidence}%</span>
              </div>
              {aiDraft.needs_review && <div className="flex gap-2 rounded-md bg-amber-500/10 p-3 text-sm text-amber-700"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /><span>Esta matéria exige revisão editorial antes de ser utilizada.</span></div>}
              <div className="space-y-1"><p className="text-xs font-semibold uppercase text-muted-foreground">Título</p><p className="font-semibold text-foreground">{aiDraft.titulo}</p></div>
              <div className="space-y-1"><p className="text-xs font-semibold uppercase text-muted-foreground">Resumo</p><p className="text-sm text-foreground">{aiDraft.resumo}</p></div>
              <div className="space-y-1"><p className="text-xs font-semibold uppercase text-muted-foreground">Matéria</p><div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{aiDraft.conteudo}</div></div>
              {aiDraft.warnings?.length > 0 && <div className="space-y-1"><p className="text-xs font-semibold uppercase text-muted-foreground">Pontos de atenção</p><ul className="list-disc pl-5 text-sm text-muted-foreground">{aiDraft.warnings.map((warning: string, index: number) => <li key={index}>{warning}</li>)}</ul></div>}
              {aiDraft.facts_used?.length > 0 && <div className="space-y-1"><p className="text-xs font-semibold uppercase text-muted-foreground">Fatos utilizados</p><ul className="list-disc pl-5 text-sm text-muted-foreground">{aiDraft.facts_used.map((fact: string, index: number) => <li key={index}>{fact}</li>)}</ul></div>}
              <p className="text-xs text-muted-foreground">Fonte: {aiDraft.fonte} · <a href={aiDraft.link_fonte} target="_blank" rel="noreferrer" className="underline break-all">Consultar material original</a></p>
              <Button variant="outline" size="sm" onClick={copyAiDraft} className="gap-2"><Copy className="w-4 h-4" /> Copiar prévia</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Posição das notícias */}
      <Card>
        <CardContent className="pt-4">
          <Label>Posição das Notícias no Site</Label>
          <Select value={rc.noticias_posicao || 'centro'} onValueChange={v => setRc({ ...rc, noticias_posicao: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="centro">Centro (principal)</SelectItem>
              <SelectItem value="esquerda">Lateral Esquerda</SelectItem>
              <SelectItem value="direita">Lateral Direita</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-[10px] text-muted-foreground mt-1">Quando centralizada e sem outros blocos, as notícias aparecem lado a lado.</p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {noticias.map(n => (
          <Card key={n.id}>
            <CardContent className="pt-4 space-y-2">
              <div className="flex items-start gap-2">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <Input placeholder="Título" value={n.titulo} onChange={e => updateNoticia(n.id, { titulo: e.target.value })} className="flex-1" />
                    <label className="flex items-center gap-2 ml-3 whitespace-nowrap text-xs">
                      <Switch checked={n.destaque || false} onCheckedChange={checked => updateNoticiaImmediate(n.id, { destaque: checked })} />
                      ⭐ Destaque
                    </label>
                  </div>
                  <Textarea placeholder="Resumo (exibido no card)" value={n.resumo || ''} onChange={e => updateNoticia(n.id, { resumo: e.target.value })} rows={2} />
                  <Textarea placeholder="Conteúdo completo da matéria (separe parágrafos com linhas em branco)" value={n.conteudo || ''} onChange={e => updateNoticia(n.id, { conteudo: e.target.value })} rows={8} />
                  <Input placeholder="Link externo (opcional - ex: Acesse a matéria completa)" value={n.link_completo || ''} onChange={e => updateNoticia(n.id, { link_completo: e.target.value })} />

                  <div>
                    <ImageUpload value={n.imagem_url} onChange={url => updateNoticiaImmediate(n.id, { imagem_url: url })} folder="noticias" />
                    <ImageHint text="1200×630 px (paisagem)" />
                  </div>
                  {n.created_at && (
                    <p className="text-xs text-muted-foreground">
                      Publicado: {new Date(n.created_at).toLocaleDateString('pt-BR')}
                      {n.updated_at && n.updated_at !== n.created_at && (
                        <> · Atualizado: {new Date(n.updated_at).toLocaleDateString('pt-BR')}</>
                      )}
                    </p>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteNoticia(n.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  // Promoções CRUD helpers
  const addPromocao = async () => {
    const { data, error } = await supabase
      .from('promocoes')
      .insert({ nome: 'Nova Promoção', texto: '', ativo: true })
      .select()
      .maybeSingle();

    if (error) {
      toast.error(`Erro ao criar promoção: ${getSupabaseErrorMessage(error)}`);
      return;
    }

    if (!data) {
      toast.error('A promoção não foi criada porque o banco não retornou o registro.');
      return;
    }

    setPromocoes(prev => [data, ...prev]);
    notifyPublicDataUpdated();
    toast.success('Promoção criada!');
  };

  const deletePromocao = async (id: string) => {
    const { error } = await supabase.from('promocoes').delete().eq('id', id);
    if (error) {
      toast.error(`Erro ao remover promoção: ${getSupabaseErrorMessage(error)}`);
      return;
    }
    setPromocoes(prev => prev.filter(p => p.id !== id));
    notifyPublicDataUpdated();
    toast.success('Promoção removida.');
  };

  const persistPromocao = useCallback(async (id: string, updates: any) => {
    const { error } = await supabase.from('promocoes').update(updates).eq('id', id);
    if (error) throw error;
    notifyPublicDataUpdated();
  }, []);

  const debouncedSavePromocao = useDebouncedSave(persistPromocao);

  const updatePromocao = (id: string, updates: any) => {
    setPromocoes(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    debouncedSavePromocao(id, updates);
  };

  const updatePromocaoImmediate = async (id: string, updates: any) => {
    setPromocoes(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    const { error } = await supabase.from('promocoes').update(updates).eq('id', id);
    if (error) {
      toast.error(`Erro ao salvar promoção: ${getSupabaseErrorMessage(error)}`);
      await loadAll();
      return;
    }
    notifyPublicDataUpdated();
  };

  const renderPromocoes = () => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-foreground flex items-center gap-2"><Ticket className="w-5 h-5 text-primary" /> Promoções</h2>
          <Button onClick={addPromocao} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
        </div>
        <p className="text-sm text-muted-foreground">Gestão simplificada de promoções. Basta ativar para exibir no site.</p>

        <div className="space-y-4">
          {promocoes.map((p) => (
            <Card key={p.id}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <Input placeholder="Nome da promoção" value={p.nome || ''} onChange={(e) => updatePromocao(p.id, { nome: e.target.value })} className="flex-1 min-w-[220px]" />
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium">{p.ativo ? '✅ Ativa' : '❌ Inativa'}</span>
                        <label className="flex items-center gap-2 whitespace-nowrap text-xs">
                          <Switch checked={p.ativo ?? true} onCheckedChange={(checked) => updatePromocaoImmediate(p.id, { ativo: checked })} />
                          {p.ativo ? 'Ativa' : 'Inativa'}
                        </label>
                      </div>
                    </div>

                    <Textarea placeholder="Texto curto da promoção" value={p.texto || ''} onChange={(e) => updatePromocao(p.id, { texto: e.target.value })} rows={2} />
                    <Textarea placeholder="Descrição detalhada" value={p.descricao || ''} onChange={(e) => updatePromocao(p.id, { descricao: e.target.value })} rows={3} />
                    <Input placeholder="Link da promoção (opcional)" value={p.link || ''} onChange={(e) => updatePromocao(p.id, { link: e.target.value })} />

                    <div>
                      <Label className="text-xs">Imagem</Label>
                      <p className="text-[11px] text-muted-foreground mb-1">Tamanho recomendado: 800×400px (proporção 2:1). Formatos: JPG ou PNG. Máx. 2MB.</p>
                      <ImageUpload value={p.imagem_url} onChange={(url) => updatePromocaoImmediate(p.id, { imagem_url: url })} folder="promocoes" />
                    </div>
                  </div>

                  <Button variant="ghost" size="icon" onClick={() => deletePromocao(p.id)} className="text-destructive flex-shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {promocoes.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhuma promoção cadastrada.</p>
          )}
        </div>
      </div>
    );
  };

  const renderPatrocinadores = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Patrocinadores</h2>
        <Button onClick={addPatrocinador} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>
      <div className="space-y-3">
        {patrocinadores.map(p => (
          <Card key={p.id}>
            <CardContent className="pt-4 flex items-start gap-3">
              <div>
                <ImageUpload value={p.imagem_url} onChange={url => updatePatrocinadorImmediate(p.id, { imagem_url: url })} folder="patrocinadores" />
                <ImageHint text={p.tipo === 'premium' ? '400×200 px (premium)' : '200×120 px (normal)'} />
              </div>
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input placeholder="Nome" value={p.nome} onChange={e => updatePatrocinador(p.id, { nome: e.target.value })} />
                <Input placeholder="Link" value={p.link || ''} onChange={e => updatePatrocinador(p.id, { link: e.target.value })} />
                <Select value={p.tipo || 'normal'} onValueChange={v => updatePatrocinadorImmediate(p.id, { tipo: v })}>
                  <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={p.posicao || 'rodape'} onValueChange={v => {
                  if (v === 'topo' && p.tipo !== 'premium') { toast.error('Apenas patrocinadores premium podem ficar no topo.'); return; }
                  updatePatrocinadorImmediate(p.id, { posicao: v });
                }}>
                  <SelectTrigger><SelectValue placeholder="Posição" /></SelectTrigger>
                  <SelectContent>{POSICOES_PATROCINADOR.map(pos => <SelectItem key={pos.value} value={pos.value}>{pos.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deletePatrocinador(p.id)} className="text-destructive flex-shrink-0"><Trash2 className="w-4 h-4" /></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const DEFAULT_CHRISTMAS_MESSAGES = [
    { id: 'natal-1', eyebrow: 'PAZ E ESPERANÇA', title: 'Que a luz do Natal renove a esperança em cada coração.', description: 'Que a paz encontre espaço em nossos lares e que o amor seja o maior presente compartilhado.', active: true },
    { id: 'natal-2', eyebrow: 'AMOR E UNIÃO', title: 'O verdadeiro sentido do Natal está em estar presente.', description: 'Mais do que presentes, que possamos oferecer carinho, compreensão e tempo a quem amamos.', active: true },
    { id: 'natal-3', eyebrow: 'FÉ E GRATIDÃO', title: 'Que a fé seja a luz que ilumina novos caminhos.', description: 'Que a gratidão pelas pequenas bênçãos transforme este Natal em um momento de paz e renovação.', active: true },
    { id: 'natal-4', eyebrow: 'ALEGRIA EM FAMÍLIA', title: 'Que nunca faltem motivos para reunir quem faz bem.', description: 'São os gestos simples, os abraços sinceros e a união que tornam esta época inesquecível.', active: true },
    { id: 'natal-5', eyebrow: 'TEMPO DE RENOVAR', title: 'Natal é tempo de espalhar bondade e recomeçar.', description: 'Que a mensagem de amor desta data permaneça viva em nossas atitudes durante todo o ano.', active: true },
    { id: 'natal-6', eyebrow: 'O NASCIMENTO DE JESUS', title: 'Que o Menino Jesus renasça em nossos corações e ilumine cada família com amor e esperança.', description: 'No presépio simples de Belém nasceu a maior mensagem de amor. Que Jesus seja presença viva em nossos lares, guiando nossos passos na fé, na paz e na união.', active: true },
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
    { id: 'ano-novo-1', eyebrow: 'NOVOS SONHOS', title: 'Que o novo ano traga coragem para realizar novos sonhos.', description: 'Que cada dia seja uma oportunidade de recomeçar com fé, esperança e determinação.', active: true },
    { id: 'ano-novo-2', eyebrow: 'NOVAS CONQUISTAS', title: 'Um novo ciclo começa com a força de acreditar.', description: 'Que os desafios se transformem em aprendizado e cada conquista seja motivo de gratidão.', active: true },
    { id: 'ano-novo-3', eyebrow: 'PAZ E PROSPERIDADE', title: 'Que a paz seja presença constante em todos os lares.', description: 'Desejamos um ano de saúde, união, trabalho digno e prosperidade compartilhada.', active: true },
    { id: 'ano-novo-4', eyebrow: 'ESPERANÇA RENOVADA', title: 'Todo amanhecer carrega a possibilidade de fazer diferente.', description: 'Que a esperança renove as forças e nos inspire a construir dias melhores, juntos.', active: true },
    { id: 'ano-novo-5', eyebrow: 'UM NOVO COMEÇO', title: 'Que o futuro encontre em nós disposição para fazer o bem.', description: 'Que seja um ano de escolhas conscientes, gestos generosos e motivos verdadeiros para sorrir.', active: true },
  ];
  const DEFAULT_SEASONAL_MESSAGES: Record<string, any[]> = {
    summer: [
      { id: 'verao-1', eyebrow: 'NOVOS HORIZONTES', title: 'Que o verão traga novos motivos para sorrir.', description: 'Dias mais leves, encontros especiais e a oportunidade de renovar a esperança tornam cada momento ainda mais valioso.' },
      { id: 'verao-2', eyebrow: 'VALORIZE O PRESENTE', title: 'A vida também acontece nos pequenos momentos.', description: 'Um encontro, um abraço, uma boa conversa ou um amanhecer bonito podem transformar o nosso dia.' },
      { id: 'verao-3', eyebrow: 'LUZ E ALEGRIA', title: 'Deixe o sol iluminar também os seus sonhos.', description: 'Que esta estação inspire novos começos, boas histórias e a alegria de aproveitar as coisas simples da vida.' },
    ],
    autumn: [
      { id: 'outono-1', eyebrow: 'TEMPO DE RENOVAR', title: 'Algumas mudanças são necessárias para florescer de novo.', description: 'Assim como as folhas seguem seu ciclo, também podemos deixar para trás o que passou e abrir espaço para novas possibilidades.' },
      { id: 'outono-2', eyebrow: 'O VALOR DO ESSENCIAL', title: 'A vida fica mais bonita quando aprendemos a valorizar o essencial.', description: 'Que o outono nos ensine a desacelerar, reconhecer as pequenas alegrias e agradecer pelo que realmente importa.' },
      { id: 'outono-3', eyebrow: 'CADA FASE TEM SUA BELEZA', title: 'Toda estação tem sua beleza. Toda fase tem seu propósito.', description: 'As mudanças fazem parte da caminhada e podem trazer aprendizados, amadurecimento e novos caminhos.' },
    ],
    winter: [
      { id: 'inverno-1', eyebrow: 'CALOR HUMANO', title: 'Que nunca falte calor onde a vida pede carinho.', description: 'A gentileza, uma palavra amiga e a presença de quem amamos aquecem até os dias mais frios.' },
      { id: 'inverno-2', eyebrow: 'ESPERANÇA VIVA', title: 'Mesmo nos dias mais frios, a esperança continua viva.', description: 'Com serenidade, paciência e fé, encontramos forças para seguir. Nenhuma estação dura para sempre.' },
      { id: 'inverno-3', eyebrow: 'ACOLHIMENTO', title: 'O melhor abrigo da vida é o carinho de quem está por perto.', description: 'Que não faltem cuidado, afeto e solidariedade para tornar a caminhada de todos mais acolhedora.' },
    ],
    spring: [
      { id: 'primavera-1', eyebrow: 'TEMPO DE FLORESCER', title: 'Que a vida floresça em cada novo amanhecer.', description: 'Que esta estação renove os sonhos, fortaleça a esperança e nos inspire a cultivar o que faz bem.' },
      { id: 'primavera-2', eyebrow: 'NO SEU TEMPO', title: 'Não tenha medo de florescer no seu próprio tempo.', description: 'Cada pessoa tem seu caminho e seu ritmo. O importante é continuar crescendo e acreditando nas possibilidades.' },
      { id: 'primavera-3', eyebrow: 'RECOMEÇOS', title: 'Depois de cada inverno, a vida encontra um jeito de florescer.', description: 'Sempre existe espaço para renovar a coragem, espalhar gentileza e descobrir novas razões para viver.' },
    ],
  };
  const defaultSlidesForTheme = (id: string) =>
    id === 'christmas' ? DEFAULT_CHRISTMAS_MESSAGES :
    id === 'newyear' ? DEFAULT_NEWYEAR_MESSAGES :
    id === 'radio' ? DEFAULT_RADIO_MESSAGES :
    DEFAULT_SEASONAL_MESSAGES[id] || [];

  const THEME_DEFINITIONS = [
    { id: 'christmas', label: 'Natal', description: 'Feliz Natal, paz, amor e união' },
    { id: 'newyear', label: 'Ano Novo', description: 'Feliz Ano Novo, esperança e novas conquistas' },
    { id: 'summer', label: 'Verão', description: 'Mensagens para a estação do verão' },
    { id: 'autumn', label: 'Outono', description: 'Mensagens para a estação do outono' },
    { id: 'winter', label: 'Inverno', description: 'Mensagens para a estação do inverno' },
    { id: 'spring', label: 'Primavera', description: 'Mensagens para a estação da primavera' },
    { id: 'radio', label: 'Rádio São Francisco', description: 'Mensagens institucionais da emissora, independentes das datas e estações' },
  ];
  const savedThemes = rc.visual_config?.seasonalThemes || {};
  const getTheme = (id: string) => {
    const saved = savedThemes[id];
    return {
      enabled: saved ? Boolean(saved.enabled) : id === 'christmas' || id === 'newyear',
      slides: saved?.slides?.length ? (id === 'christmas' && !saved.slides.some((slide: any) => slide.id === 'natal-6') ? [...saved.slides, DEFAULT_CHRISTMAS_MESSAGES[5]] : saved.slides) : defaultSlidesForTheme(id),
    };
  };
  const updateTheme = (id: string, updates: any) => {
    const current = getTheme(id);
    setRc((prev: any) => {
      const existingThemes = prev.visual_config?.seasonalThemes || {};
      const initializedThemes = Object.fromEntries(THEME_DEFINITIONS.map(def => [
        def.id,
        existingThemes[def.id] ? {
          ...existingThemes[def.id],
          slides: existingThemes[def.id].slides?.length ? (def.id === 'christmas' && !existingThemes[def.id].slides.some((slide: any) => slide.id === 'natal-6') ? [...existingThemes[def.id].slides, DEFAULT_CHRISTMAS_MESSAGES[5]] : existingThemes[def.id].slides) : defaultSlidesForTheme(def.id),
        } : {
          enabled: def.id === 'christmas' || def.id === 'newyear',
          slides: defaultSlidesForTheme(def.id),
        },
      ]));
      return {
        ...prev,
        visual_config: {
          ...(prev.visual_config || {}),
          seasonalThemes: {
            ...initializedThemes,
            [id]: { ...current, ...updates },
          },
        },
      };
    });
  };
  const updateThemeSlides = (id: string, next: any[]) => updateTheme(id, { slides: next });
  const addThemeSlide = (id: string) => {
    const theme = getTheme(id);
    updateThemeSlides(id, [...(theme.slides || []), {
      id: `${id}-${Date.now()}`,
      eyebrow: id === 'christmas' ? 'PAZ E ESPERANÇA' : id === 'newyear' ? 'NOVOS SONHOS' : 'SUBTEMA',
      title: '',
      active: true,
    }]);
  };
  const renderSlides = () => (
    <div className="space-y-6">
      <Card><CardContent className="pt-5 space-y-2">
        <h2 className="font-display font-bold text-xl text-foreground">Temas especiais e sazonais</h2>
        <p className="text-sm text-muted-foreground">Ative cada tema de forma independente. O tema Rádio São Francisco é permanente e pode ser ligado ou desligado a qualquer momento, sem depender das datas comemorativas ou das estações do ano.</p>
      </CardContent></Card>
      {THEME_DEFINITIONS.map(themeDef => {
        const theme = getTheme(themeDef.id);
        const themeSlides = theme.slides || [];
        const expanded = expandedThemeIds.includes(themeDef.id);
        return (
          <Card key={themeDef.id} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setExpandedThemeIds(prev => expanded ? prev.filter(id => id !== themeDef.id) : [...prev, themeDef.id])} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-3 text-left rounded-md hover:bg-muted/50 transition-colors">
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  <span className="min-w-0"><span className="block font-display font-bold text-lg">{themeDef.label}</span><span className="block text-xs text-muted-foreground mt-1">{themeDef.description} · {themeSlides.length} mensagem(ns)</span></span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-semibold ${theme.enabled ? 'text-green-600' : 'text-muted-foreground'}`}>{theme.enabled ? 'ATIVADO' : 'DESATIVADO'}</span>
                  <Switch checked={Boolean(theme.enabled)} onCheckedChange={enabled => updateTheme(themeDef.id, { enabled })} />
                </div>
              </div>
            </CardHeader>
            {expanded && <CardContent className="space-y-4 pt-0">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">Mensagens deste tema</p>
                <Button onClick={() => addThemeSlide(themeDef.id)} size="sm" variant="outline" className="gap-1"><Plus className="w-4 h-4" /> Nova mensagem</Button>
              </div>
              {themeSlides.length === 0 && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">Nenhuma mensagem cadastrada neste tema. Ele não exibirá conteúdo até receber mensagens.</p>}
              {themeSlides.map((slide: any, index: number) => (
                <div key={slide.id || index} className="rounded-lg border border-border p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-sm">Mensagem {index + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground"><Checkbox checked={slide.active !== false} onCheckedChange={v => updateThemeSlides(themeDef.id, themeSlides.map((item: any, i: number) => i === index ? { ...item, active: Boolean(v) } : item))} /> Exibir</label>
                      <Button variant="ghost" size="icon" onClick={() => updateThemeSlides(themeDef.id, themeSlides.filter((_: any, i: number) => i !== index))} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                  <div><Label>Subtema</Label><Input value={slide.eyebrow || ''} onChange={e => updateThemeSlides(themeDef.id, themeSlides.map((item: any, i: number) => i === index ? { ...item, eyebrow: e.target.value } : item))} placeholder="Ex.: PAZ E ESPERANÇA" /></div>
                  <div><Label>Frase principal</Label><Textarea value={slide.title || ''} onChange={e => updateThemeSlides(themeDef.id, themeSlides.map((item: any, i: number) => i === index ? { ...item, title: e.target.value } : item))} rows={2} placeholder="Escreva a mensagem principal" /></div>
                  <div><Label>Frase de fechamento / reflexão</Label><Textarea value={slide.description || ''} onChange={e => updateThemeSlides(themeDef.id, themeSlides.map((item: any, i: number) => i === index ? { ...item, description: e.target.value } : item))} rows={2} placeholder="Escreva uma reflexão para concluir a mensagem" /></div>
                </div>
              ))}
            </CardContent>}
          </Card>
        );
      })}
      <Card><CardContent className="pt-5 space-y-3">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-display font-bold text-xl text-foreground">Slides de imagem</h2><p className="text-sm text-muted-foreground">As imagens continuam ocupando toda a área do banner, sem textos ou artes sobrepostas.</p></div><Button onClick={addSlide} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar imagem</Button></div>
        <ImageHint text="Imagem horizontal 1920×600 px ou 1600×500 px; será exibida preenchendo todo o banner" />
        <div className="space-y-3">{slides.map((s, i) => {
          const expanded = expandedSlideIds.includes(s.id);
          return <Card key={s.id} className="overflow-hidden">
            <div className="flex items-center gap-3 p-3">
              <button type="button" onClick={() => setExpandedSlideIds(prev => expanded ? prev.filter(id => id !== s.id) : [...prev, s.id])} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-3 text-left rounded-md hover:bg-muted/50 transition-colors">
                <span className="text-sm font-bold text-muted-foreground w-6 shrink-0">{i + 1}</span>
                {s.imagem_url ? <img src={s.imagem_url} alt={`Prévia do slide ${i + 1}`} className="h-12 w-20 shrink-0 rounded object-cover bg-muted" /> : <span className="h-12 w-20 shrink-0 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">Sem imagem</span>}
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Slide {i + 1}</span><span className="block text-xs text-muted-foreground">{s.ativo !== false ? "Visível no site" : "Oculto no site"} · {s.imagem_url ? "Imagem cadastrada" : "Adicionar imagem"}</span></span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
              <Button variant="ghost" size="icon" onClick={() => deleteSlide(s.id)} className="text-destructive shrink-0" aria-label={`Excluir slide ${i + 1}`}><Trash2 className="w-4 h-4" /></Button>
            </div>
            {expanded && <CardContent className="pt-0 pb-4 space-y-3">
              <ImageUpload value={s.imagem_url} onChange={url => updateSlideImmediate(s.id, { imagem_url: url })} folder="slides" />
              <label className="flex items-center gap-2 text-sm text-muted-foreground"><Switch checked={s.ativo !== false} onCheckedChange={ativo => updateSlideImmediate(s.id, { ativo })} /><span>{s.ativo !== false ? "Exibir no site" : "Oculto no site"}</span></label>
            </CardContent>}
          </Card>;
        })}</div>
      </CardContent></Card>
    </div>
  );

  const renderWhatsApp = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Pedidos via WhatsApp</h2>
      <Card>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Número do WhatsApp</Label><Input value={rc.whatsapp_numero || ''} onChange={e => setRc({ ...rc, whatsapp_numero: e.target.value })} placeholder="553335112000" /></div>
          <div><Label>Mensagem Padrão</Label><Input value={rc.whatsapp_mensagem || ''} onChange={e => setRc({ ...rc, whatsapp_mensagem: e.target.value })} /></div>
        </CardContent>
      </Card>
    </div>
  );

  const renderAparencia = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Personalização</h2>
      <Card>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Tema do Site</Label>
            <Select value={rc.tema || 'claro'} onValueChange={v => setRc({ ...rc, tema: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="claro">Claro</SelectItem>
                <SelectItem value="escuro">Escuro</SelectItem>
                <SelectItem value="moderno">Moderno</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2 rounded-xl border border-border bg-muted/30 p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div><h3 className="font-semibold text-foreground">Efeitos visuais do site</h3><p className="text-sm text-muted-foreground">Escolha um cenário visual completo. Os efeitos aparecem em todas as páginas públicas; o painel fica sem decoração.</p></div>
              <Switch checked={rc.visual_config?.enabled ?? true} onCheckedChange={v => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), enabled: v } })} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Tema visual</Label><Select value={rc.visual_config?.style || 'christmas-radio'} onValueChange={v => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), style: v } })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="christmas">Natal iluminado</SelectItem><SelectItem value="christmas-radio">Natal + identidade de rádio</SelectItem><SelectItem value="radio">Rádio moderna</SelectItem><SelectItem value="ice">Natal iluminado (configuração anterior)</SelectItem><SelectItem value="blue">Azul cristal (configuração anterior)</SelectItem><SelectItem value="classic">Natal clássico (legado)</SelectItem><SelectItem value="gold">Dourado elegante (legado)</SelectItem><SelectItem value="snow">Neve (legado)</SelectItem></SelectContent></Select></div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3"><div><Label>Elementos de rádio</Label><p className="text-xs text-muted-foreground">Ondas, frequências e sinais animados</p></div><Switch checked={rc.visual_config?.radio_details ?? true} onCheckedChange={v => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), radio_details: v } })} /></div>
              <div className="space-y-2"><Label>Cor principal dos efeitos</Label><div className="flex items-center gap-2"><input type="color" value={rc.visual_config?.primary_color || '#168de8'} onChange={e => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), primary_color: e.target.value } })} className="h-10 w-12 rounded border-0 cursor-pointer" /><span className="text-sm text-muted-foreground">{rc.visual_config?.primary_color || '#168de8'}</span></div></div>
              <div className="space-y-2"><Label>Cor de destaque</Label><div className="flex items-center gap-2"><input type="color" value={rc.visual_config?.accent_color || '#ffc94b'} onChange={e => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), accent_color: e.target.value } })} className="h-10 w-12 rounded border-0 cursor-pointer" /><span className="text-sm text-muted-foreground">{rc.visual_config?.accent_color || '#ffc94b'}</span></div></div>
              {[
                { key: 'quantity', label: 'Quantidade de elementos', min: 4, max: 28, suffix: '', fallback: 18 },
                { key: 'speed', label: 'Ritmo das animações', min: 8, max: 36, suffix: '', fallback: 18 },
                { key: 'size', label: 'Tamanho dos elementos', min: 8, max: 32, suffix: ' px', fallback: 18 },
                { key: 'intensity', label: 'Intensidade / brilho', min: 20, max: 100, suffix: '%', fallback: 85 },
              ].map(item => (<div key={item.key} className="space-y-2"><div className="flex items-center justify-between gap-2"><Label>{item.label}</Label><span className="text-sm font-semibold tabular-nums">{rc.visual_config?.[item.key] ?? item.fallback}{item.suffix}</span></div><input type="range" min={item.min} max={item.max} value={rc.visual_config?.[item.key] ?? item.fallback} onChange={e => setRc({ ...rc, visual_config: { ...(rc.visual_config || {}), [item.key]: Number(e.target.value) } })} className="w-full accent-primary" /></div>))}
            </div>
            <p className="text-xs text-muted-foreground">As configurações são aplicadas somente ao site público. O painel administrativo permanece limpo.</p>
          </div>
          <div>
            <Label>Alinhamento dos Patrocinadores</Label>
            <Select value={rc.patrocinador_alinhamento || 'center'} onValueChange={v => setRc({ ...rc, patrocinador_alinhamento: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Esquerda</SelectItem>
                <SelectItem value="center">Centro</SelectItem>
                <SelectItem value="right">Direita</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {['cor_primaria', 'cor_secundaria', 'cor_texto', 'cor_fundo'].map(key => {
            const labels: Record<string, string> = { cor_primaria: 'Cor Primária', cor_secundaria: 'Cor Secundária', cor_texto: 'Cor do Texto', cor_fundo: 'Cor de Fundo' };
            const defaults: Record<string, string> = { cor_primaria: '#005BBB', cor_secundaria: '#FFA500', cor_texto: '#1a1a2e', cor_fundo: '#f5f7fa' };
            return (
              <div key={key}>
                <Label>{labels[key]}</Label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={rc[key] || defaults[key]} onChange={e => setRc({ ...rc, [key]: e.target.value })} className="w-10 h-10 rounded cursor-pointer border-0" />
                  <Input value={rc[key] || ''} onChange={e => setRc({ ...rc, [key]: e.target.value })} />
                </div>
              </div>
            );
          })}
          <div>
            <Label>Imagem de Fundo</Label>
            <ImageUpload value={rc.imagem_fundo} onChange={url => setRc({ ...rc, imagem_fundo: url })} folder="backgrounds" />
          </div>
          <div>
            <Label>Modo da Imagem de Fundo</Label>
            <Select value={rc.imagem_fundo_modo || 'cover'} onValueChange={v => setRc({ ...rc, imagem_fundo_modo: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cover">Preencher (cover)</SelectItem>
                <SelectItem value="contain">Conter/ajustar</SelectItem>
                <SelectItem value="left">Alinhar à esquerda</SelectItem>
                <SelectItem value="right">Alinhar à direita</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPaginas = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Páginas</h2>
        <Button onClick={async () => {
          const slug = `pagina-${Date.now()}`;
          const { data, error } = await supabase.from('paginas').insert({ slug, titulo: 'Nova Página', conteudo: '' }).select().single();
          if (error) {
            toast.error(`Erro ao criar página: ${getSupabaseErrorMessage(error)}`);
            return;
          }
          if (data) {
            setPaginas(prev => [...prev, data]);
            notifyPublicDataUpdated();
            toast.success('Página criada!');
          }
        }} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Nova Página</Button>
      </div>
      <div className="space-y-4">
        {paginas.map(p => (
          <Card key={p.id}>
            <CardContent className="pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-mono">/{p.slug}</p>
                <Button variant="ghost" size="icon" onClick={async () => {
                  const { error } = await supabase.from('paginas').delete().eq('id', p.id);
                  if (error) {
                    toast.error(`Erro ao remover página: ${getSupabaseErrorMessage(error)}`);
                    return;
                  }
                  setPaginas(prev => prev.filter(pg => pg.id !== p.id));
                  notifyPublicDataUpdated();
                  toast.success('Página removida.');
                }} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
              </div>
              <Input placeholder="Slug (URL)" value={p.slug} onChange={e => updatePagina(p.id, { slug: e.target.value })} />
              <Input placeholder="Título" value={p.titulo} onChange={e => updatePagina(p.id, { titulo: e.target.value })} />
              <Textarea placeholder="Conteúdo" value={p.conteudo || ''} onChange={e => updatePagina(p.id, { conteudo: e.target.value })} rows={6} />
              <div>
                <ImageUpload value={p.imagem_url} onChange={url => updatePaginaImmediate(p.id, { imagem_url: url })} folder="paginas" />
                <ImageHint text="1200×630 px" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderRedesSociais = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">Redes Sociais</h2>
        <Button onClick={addSocialLink} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Adicionar</Button>
      </div>
      <p className="text-sm text-muted-foreground">Gerencie os ícones sociais do cabeçalho. Ative apenas os que possuem link.</p>
      <div className="space-y-3">
        {socialLinks.map(s => (
          <Card key={s.id}>
            <CardContent className="pt-4 flex items-center gap-3">
              <Switch checked={s.ativo} onCheckedChange={checked => updateSocialLinkImmediate(s.id, { ativo: checked })} />
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input placeholder="Nome" value={s.nome} onChange={e => updateSocialLink(s.id, { nome: e.target.value })} />
                <Input placeholder="URL" value={s.url || ''} onChange={e => updateSocialLink(s.id, { url: e.target.value })} />
                <Select value={s.icone || 'link'} onValueChange={v => updateSocialLinkImmediate(s.id, { icone: v })}>
                  <SelectTrigger><SelectValue placeholder="Ícone" /></SelectTrigger>
                  <SelectContent>{SOCIAL_ICONS.map(icon => <SelectItem key={icon.value} value={icon.value}>{icon.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteSocialLink(s.id)} className="text-destructive flex-shrink-0"><Trash2 className="w-4 h-4" /></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderVisibilidade = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Controle de Visibilidade</h2>
      <p className="text-sm text-muted-foreground">Ative ou desative seções. As alterações são aplicadas ao salvar.</p>
      <Card>
        <CardContent className="pt-6 space-y-3">
          {[
            { key: 'visibilidade_logo', label: 'Logo Principal' },
            { key: 'visibilidade_player', label: 'Player de Áudio' },
            { key: 'visibilidade_telefone', label: 'Telefone de Contato' },
            { key: 'visibilidade_noticias', label: 'Notícias' },
            { key: 'visibilidade_musicas', label: 'Últimas Músicas' },
            { key: 'visibilidade_patrocinadores', label: 'Patrocinadores' },
            { key: 'visibilidade_slides', label: 'Imagens / Slides' },
            { key: 'visibilidade_destaque', label: '📰 Módulo: Notícia em Destaque' },
            { key: 'visibilidade_proximo_programa', label: '⏰ Módulo: Próximo Programa' },
            { key: 'visibilidade_participacao', label: '🎤 Módulo: Participação do Ouvinte' },
            { key: 'visibilidade_premium', label: '⭐ Módulo: Patrocinador Premium' },
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="font-medium text-sm text-foreground">{item.label}</span>
              <Switch checked={rc[item.key] ?? true} onCheckedChange={checked => setRc({ ...rc, [item.key]: checked })} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const renderAnuncios = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Espaços para Google Ads</h2>
      <p className="text-sm text-muted-foreground">Cole o código do Google Ads em cada espaço e ative para exibir.</p>
      {[
        { codigoKey: 'ads_topo_codigo', ativoKey: 'ads_topo_ativo', label: 'Topo do Site' },
        { codigoKey: 'ads_meio_codigo', ativoKey: 'ads_meio_ativo', label: 'Meio do Conteúdo' },
        { codigoKey: 'ads_rodape_codigo', ativoKey: 'ads_rodape_ativo', label: 'Rodapé' },
      ].map(ad => (
        <Card key={ad.codigoKey}>
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm text-foreground">{ad.label}</span>
              <Switch checked={rc[ad.ativoKey] ?? false} onCheckedChange={checked => setRc({ ...rc, [ad.ativoKey]: checked })} />
            </div>
            <Textarea placeholder="Cole o código do Google Ads..." value={rc[ad.codigoKey] || ''} onChange={e => setRc({ ...rc, [ad.codigoKey]: e.target.value })} rows={4} className="font-mono text-xs" />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const renderUsuarios = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Gerenciar Usuários</h2>
      <Card>
        <CardContent className="pt-6 space-y-3">
          <h3 className="font-semibold text-sm text-foreground">Criar Novo Usuário</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input placeholder="Nome" value={newUserName} onChange={e => setNewUserName(e.target.value)} />
            <Input placeholder="E-mail" type="email" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} />
            <Input placeholder="Senha" type="password" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-1">Permissões iniciais:</p>
            <div className="flex flex-wrap gap-2">
              {PERMISSIONS.filter(p => p.key !== 'gerenciar_usuarios' || isAdmin).map(perm => (
                <label key={perm.key} className="flex items-center gap-1 text-xs">
                  <Checkbox checked={newUserPerms.includes(perm.key)} onCheckedChange={checked => {
                    setNewUserPerms(prev => checked ? [...prev, perm.key] : prev.filter(k => k !== perm.key));
                  }} />
                  {perm.label}
                </label>
              ))}
            </div>
          </div>
          <Button onClick={createUser} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Criar</Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {users.map(u => {
          const uIsAdmin = u.roles?.some((r: any) => r.role === 'admin');
          const isSelf = u.user_id === user?.id;
          return (
            <Card key={u.id}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-foreground">{u.display_name || u.email} {isSelf && <span className="text-xs text-muted-foreground">(você)</span>}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </div>
                  {isAdmin && !isSelf && (
                    <label className="flex items-center gap-2 text-xs">
                      <Checkbox checked={uIsAdmin} onCheckedChange={() => toggleUserRole(u.user_id, uIsAdmin)} />
                      Admin
                    </label>
                  )}
                  {isSelf && uIsAdmin && (
                    <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-1 rounded">Admin</span>
                  )}
                </div>
                {!uIsAdmin && !isSelf && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Permissões:</p>
                    <div className="flex flex-wrap gap-2">
                      {PERMISSIONS.filter(perm => perm.key !== 'gerenciar_usuarios' || isAdmin).map(perm => (
                        <label key={perm.key} className="flex items-center gap-1 text-xs">
                          <Checkbox checked={u.permissions?.includes(perm.key)} onCheckedChange={() => toggleUserPermission(u.user_id, perm.key, u.permissions?.includes(perm.key))} />
                          {perm.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );

  const renderPerfil = () => (
    <div className="space-y-4">
      <h2 className="font-display font-bold text-xl text-foreground">Meu Perfil</h2>
      <Card>
        <CardContent className="pt-6 space-y-4">
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <div className="max-w-sm space-y-3">
            <Label>Alterar Senha</Label>
            <div className="relative">
              <Input type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Nova senha (min. 6 caracteres)" />
              <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <Button onClick={handlePasswordChange} size="sm">Alterar Senha</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="radio-admin min-h-screen bg-muted flex">
      {/* Sidebar */}
      <aside className={`radio-admin__sidebar ${sidebarOpen ? 'w-56' : 'w-14'} bg-card border-r border-border flex-shrink-0 transition-all duration-200 hidden md:flex flex-col`}>
        <div className="p-3 border-b border-border flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="flex-shrink-0">
            <Menu className="w-5 h-5" />
          </Button>
          {sidebarOpen && <span className="font-display font-bold text-sm text-foreground truncate">Admin</span>}
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {filteredNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-primary/10 text-primary font-medium border-r-2 border-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-2 border-t border-border">
          <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive">
            <LogOut className="w-4 h-4" />
            {sidebarOpen && <span>Sair</span>}
          </Button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="radio-admin__topbar gradient-primary sticky top-0 z-50">
          <div className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-3">
              {/* Mobile menu */}
              <select
                value={activeSection}
                onChange={e => setActiveSection(e.target.value)}
                className="md:hidden bg-primary-foreground/10 text-primary-foreground text-sm rounded px-2 py-1 border-0"
              >
                {filteredNavItems.map(item => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
              <Link to="/" className="p-2 rounded-lg bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground"><ArrowLeft className="w-5 h-5" /></Link>
              <h1 className="font-display font-bold text-lg text-primary-foreground hidden sm:block">Painel Administrativo</h1>
            </div>
            <Button onClick={saveConfig} disabled={saving} className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Save className="w-4 h-4" />{saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </header>

        <main className="radio-admin__content flex-1 p-4 md:p-6 overflow-y-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

const AdminLogin = () => {
  const { signIn, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  if (!isSupabaseConfigured) {
    return (
      <div className="radio-auth min-h-screen gradient-hero flex items-center justify-center px-4">
        <div className="bg-card rounded-xl shadow-elevated p-8 w-full max-w-md text-center space-y-3">
          <Radio className="w-10 h-10 text-primary mx-auto" />
          <h1 className="font-display font-bold text-xl text-foreground">Banco de dados não configurado</h1>
          <p className="text-sm text-muted-foreground">
            Configure VITE_SUPABASE_PUBLISHABLE_KEY no ambiente do deploy e reinicie o serviço para habilitar o acesso administrativo.
          </p>
        </div>
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    const { error } = await signIn(email, password);
    setFormLoading(false);
    if (error) toast.error('E-mail ou senha incorretos.');
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { toast.error('Informe seu e-mail.'); return; }
    setFormLoading(true);
    const { error } = await resetPassword(email);
    setFormLoading(false);
    if (error) toast.error('Erro ao enviar link de recuperação.');
    else { toast.success('Link enviado!'); setForgotMode(false); }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center px-4">
      <div className="radio-auth__card bg-card rounded-xl shadow-elevated p-8 w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Radio className="w-8 h-8 text-primary" />
          <h1 className="font-display font-bold text-xl text-foreground">Acesso Administrativo</h1>
        </div>
        {forgotMode ? (
          <form onSubmit={handleForgot} className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">Recuperação de senha</p>
            <div><Label>E-mail</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? 'Enviando...' : 'Enviar link'}</Button>
            <button type="button" onClick={() => setForgotMode(false)} className="text-sm text-primary w-full text-center">Voltar</button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div><Label>E-mail</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
            <div>
              <Label>Senha</Label>
              <div className="relative">
                <Input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? 'Entrando...' : 'Entrar'}</Button>
            <button type="button" onClick={() => setForgotMode(true)} className="text-sm text-primary w-full text-center">Esqueci a senha</button>
          </form>
        )}
      </div>
    </div>
  );
};

const Admin = () => {
  const { user, loading, isAdmin, signOut } = useAuth();

  const isMasterAccount = user?.email === 'liununes06@gmail.com';

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background">Carregando painel...</div>;
  if (!user) return <AdminLogin />;

  if (!isAdmin && !isMasterAccount) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background space-y-4">
        <Shield className="w-16 h-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold">Acesso Restrito</h1>
        <p className="text-muted-foreground text-center max-w-md">
          Sua conta (<strong>{user.email}</strong>) está autenticada, mas não possui privilégios de administrador.
        </p>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => signOut()}>Sair / Trocar Conta</Button>
          <Button asChild><Link to="/">Voltar ao Início</Link></Button>
        </div>
      </div>
    );
  }

  return <AdminPanel />;
};

export default Admin;
