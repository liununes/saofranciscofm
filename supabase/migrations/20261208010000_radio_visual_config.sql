alter table public.radio_config
  add column if not exists visual_config jsonb not null default '{"enabled": true, "style": "ice", "quantity": 14, "speed": 18, "size": 16, "intensity": 75, "radio_details": true}'::jsonb;
comment on column public.radio_config.visual_config is 'Configurações dos efeitos visuais públicos e elementos gráficos de identidade de rádio.';
