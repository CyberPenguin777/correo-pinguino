alter table public.cartas add column envio uuid unique, add column huella text;

create table public.cuotas (
  grupo text not null,
  instante timestamptz not null,
  intento uuid,
  unique(grupo, intento)
);
create index cuotas_tiempo on public.cuotas(grupo, instante);
alter table public.cuotas enable row level security;
revoke all on public.cuotas from public, anon, authenticated;
grant select, insert on public.cuotas to service_role;

-- Cada grupo se serializa para que dos funciones de Vercel no consuman la última plaza a la vez.
create function public.reservar_cuota(grupo_id text, maximo integer, segundos integer, operacion uuid)
returns integer language plpgsql security invoker set search_path='' as $$
declare
  ahora timestamptz;
  primero timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(grupo_id, 0));
  ahora := clock_timestamp();
  if operacion is not null and exists(select 1 from public.cuotas where grupo=grupo_id and intento=operacion) then
    return 0;
  end if;
  select instante into primero from public.cuotas
    where grupo=grupo_id and instante > ahora-make_interval(secs=>segundos)
    order by instante desc offset (maximo-1) limit 1;
  if found then
    return greatest(1,ceil(segundos-extract(epoch from ahora-primero))::integer);
  end if;
  -- Una creación consume ambas cuotas o ninguna.
  if operacion is not null then
    select instante into primero from public.cuotas
      where grupo=grupo_id and instante > ahora-interval '60 seconds'
      order by instante desc offset 4 limit 1;
    if found then
      return greatest(1,ceil(60-extract(epoch from ahora-primero))::integer);
    end if;
  end if;
  insert into public.cuotas(grupo,instante,intento) values(grupo_id,ahora,operacion);
  return 0;
end;
$$;
revoke all on function public.reservar_cuota(text,integer,integer,uuid) from public, anon, authenticated;
grant execute on function public.reservar_cuota(text,integer,integer,uuid) to service_role;
select cron.schedule('limpiar-cuotas','*/5 * * * *',
 $$delete from public.cuotas where instante < now()-interval '1 hour'$$);
