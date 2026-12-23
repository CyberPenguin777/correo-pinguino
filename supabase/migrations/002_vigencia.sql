create extension if not exists pg_cron;
create index cartas_entrega_idx on public.cartas ((coalesce(apertura, creada)));
select cron.schedule('eliminar-cartas-vencidas','*/5 * * * *',
  $$delete from public.cartas where coalesce(apertura, creada) <= now() - interval '168 hours'$$);
