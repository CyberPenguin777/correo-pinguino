create table public.cartas (
 id uuid primary key,
 tema text not null check (tema = 'navidad'),
 para text not null check (length(para) between 1 and 60),
 de text not null check (length(de) between 1 and 60),
 mensaje text not null check (length(mensaje) between 1 and 3000),
 musica boolean not null,
 apertura timestamptz,
 clave text,
 creada timestamptz not null default now()
);
alter table public.cartas enable row level security;
revoke all on public.cartas from public, anon, authenticated;
grant select, insert on public.cartas to service_role;
