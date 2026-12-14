-- Recalculo diario de la ETA Firplak dentro de la base (PRUEBA, NO EJECUTADA EN PRODUCCIÓN). Idempotente.
-- Requiere antes 20261214_eta_dinamica.sql (columnas eta_puerto, fecha_estimada_salida y el historial de eta_estimada_fpk).
-- Aplica EXACTAMENTE las mismas reglas que etaDinamica()/filaEta() de public/app.js (commit 8ec08cd + corrección «Retraso en llegada a Firplak»).
--   a) Por puerto: base = llegada a puerto real; si no, ETA puerto. China LCL +12, China FCL +10, USA LCL +10, USA Aéreo +8, Alemania LCL +10.
--      Sin ninguna de las dos pero con embarque (o salida estimada): China LCL/FCL +50, USA LCL +15, Alemania LCL +30, USA Aéreo +10 («estimada por embarque»).
--   b) Por salida de origen: base = embarque real; si no, salida estimada. China Express +6, China Aéreo +12, USA Express +3, Canadá Aéreo +6, Canadá Express +5, Taiwán Express +6.
--   c) Otra combinación o sin fecha base: sin regla → se deja la ETA guardada.
--   d) Hay llegada a puerto real, no hay llegada a Firplak y la ETA calculada ya pasó → ETA = hoy (Bogotá) y alerta:
--        «Retraso en llegada a Firplak» si ya hay fecha_salida_puerto, «Retraso en puerto» si no.
--   e) Con fecha_llegada_firplak manda la fecha real.
--   g) Las originales marcadas «Consolidada en N» usan las fechas (y tipo de carga) de la fila N.

-- 1) Cálculo (solo lectura): una fila por PO con la ETA que le corresponde hoy. No escribe nada.
create or replace function public.eta_firplak_calculo(p_hoy date default (now() at time zone 'America/Bogota')::date)
returns table (id uuid, numero_po text, cerrada boolean, eta_actual date, eta_calculada date, base text, base_fecha date, dias int,
               regla text, grupo text, retraso int, retraso_txt text, sin_regla boolean, consolidada_de text)
language sql stable security definer set search_path to 'public'
as $fn$
  with cfg_puerto(pais, tipo, dias, dias_emb) as (values
      ('china','LCL',12,50), ('china','FCL',10,50), ('usa','LCL',10,15), ('usa','Air',8,10), ('alemania','LCL',10,30)),
  cfg_salida(pais, tipo, dias) as (values
      ('china','Express',6), ('china','Air',12), ('usa','Express',3), ('canada','Air',6), ('canada','Express',5), ('taiwan','Express',6)),
  txt_pais(pais, txt) as (values ('china','China'), ('usa','USA'), ('alemania','Alemania'), ('canada','Canadá'), ('taiwan','Taiwán')),
  txt_tipo(tipo, txt) as (values ('LCL','LCL'), ('FCL','FCL'), ('Air','Aéreo'), ('Express','Express')),
  -- fila efectiva (filaEta): las originales «Consolidada en N» toman las fechas y el tipo de carga de la consolidada N
  f as (
    select i.id, i.numero_po, i.eta_estimada_fpk as eta_actual, p.pais as pais_raw,
           (i.estado_eta in ('Terminada','Cancelada') or i.fecha_traslado is not null) as cerrada,
           case when c.id is not null then c.fecha_llegada_firplak else i.fecha_llegada_firplak end as f_llegada_firplak,
           case when c.id is not null then c.fecha_llegada_puerto  else i.fecha_llegada_puerto  end as f_llegada_puerto,
           case when c.id is not null then c.fecha_salida_puerto   else i.fecha_salida_puerto   end as f_salida_puerto,
           case when c.id is not null then c.eta_puerto            else i.eta_puerto            end as f_eta_puerto,
           case when c.id is not null then c.fecha_embarque        else i.fecha_embarque        end as f_embarque,
           case when c.id is not null then c.fecha_estimada_salida else i.fecha_estimada_salida end as f_salida_est,
           case when c.id is not null then c.tipo_carga            else i.tipo_carga            end as f_tipo_raw,
           c.numero_po as consolidada_de
    from public.importaciones i
    join public.proveedores_impo p on p.id = i.proveedor_id
    left join lateral (
      select x.* from public.importaciones x
      where lower(btrim(coalesce(i.consolidada_con, ''))) like 'consolidada en %'
        and lower(btrim(coalesce(x.numero_po, ''))) = lower(btrim(split_part(substr(btrim(i.consolidada_con), 16), ' | ', 1)))
      order by x.created_at, x.id limit 1) c on true
  ),
  n as (
    select f.*,
      nullif(translate(lower(btrim(coalesce(f.pais_raw, ''))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou'), '') as k,
      case when nullif(btrim(coalesce(f.f_tipo_raw, '')), '') is null then null
           when btrim(f.f_tipo_raw) ~* '^FCL' then 'FCL'
           when btrim(f.f_tipo_raw) ~* '^(air|a[eé]reo)$' then 'Air'
           when btrim(f.f_tipo_raw) ~* '^express$' then 'Express'
           when btrim(f.f_tipo_raw) ~* '^LCL$' then 'LCL'
           else btrim(f.f_tipo_raw) end as t
    from f
  ),
  r as (
    select n.*, cp.dias as d_puerto, cp.dias_emb as d_emb, cs.dias as d_salida,
      coalesce(tp.txt, n.pais_raw, '¿país?') || ' ' || coalesce(tt.txt, n.t, '¿tipo de carga?') as combo
    from n
    left join cfg_puerto cp on cp.pais = n.k and cp.tipo = n.t
    left join cfg_salida cs on cs.pais = n.k and cs.tipo = n.t
    left join txt_pais tp on tp.pais = n.k
    left join txt_tipo tt on tt.tipo = n.t
  ),
  -- base elegida (null = sin regla)
  b as (
    select r.*,
      case when r.f_llegada_firplak is not null then 'real'
           when r.k is null or r.t is null then null
           when r.d_puerto is not null then
             case when r.f_llegada_puerto is not null then 'puerto'
                  when r.f_eta_puerto is not null then 'puerto'
                  when coalesce(r.f_embarque, r.f_salida_est) is not null then 'embarque' end
           when r.d_salida is not null then
             case when r.f_embarque is not null or r.f_salida_est is not null then 'salida' end
      end as grupo_,
      case when r.f_llegada_firplak is not null then 'Llegada real a Firplak'
           when r.k is null or r.t is null then null
           when r.d_puerto is not null then
             case when r.f_llegada_puerto is not null then 'Llegada a puerto (real)'
                  when r.f_eta_puerto is not null then 'ETA puerto'
                  when r.f_embarque is not null then 'Embarque (real)'
                  when r.f_salida_est is not null then 'Salida estimada' end
           when r.d_salida is not null then
             case when r.f_embarque is not null then 'Embarque (real)'
                  when r.f_salida_est is not null then 'Salida estimada' end
      end as base_,
      case when r.f_llegada_firplak is not null then r.f_llegada_firplak
           when r.k is null or r.t is null then null
           when r.d_puerto is not null then coalesce(r.f_llegada_puerto, r.f_eta_puerto, r.f_embarque, r.f_salida_est)
           when r.d_salida is not null then coalesce(r.f_embarque, r.f_salida_est)
      end as base_fecha_,
      case when r.f_llegada_firplak is not null then 0
           when r.k is null or r.t is null then null
           when r.d_puerto is not null then
             case when r.f_llegada_puerto is not null or r.f_eta_puerto is not null then r.d_puerto
                  when coalesce(r.f_embarque, r.f_salida_est) is not null then r.d_emb end
           when r.d_salida is not null then r.d_salida
      end as dias_
    from r
  ),
  c1 as (
    select b.*, (b.grupo_ is null) as sin_regla_, (b.base_fecha_ + b.dias_) as fecha_regla from b
  )
  select c1.id, c1.numero_po, c1.cerrada, c1.eta_actual,
    case when c1.sin_regla_ then c1.eta_actual
         when c1.grupo_ <> 'real' and c1.f_llegada_puerto is not null and c1.fecha_regla < p_hoy then p_hoy
         else c1.fecha_regla end as eta_calculada,
    c1.base_ as base, c1.base_fecha_ as base_fecha, case when c1.sin_regla_ then null else c1.dias_ end as dias,
    case when c1.sin_regla_ then 'sin regla / falta dato'
         when c1.grupo_ = 'real' then 'real'
         else c1.combo || ' +' || c1.dias_ || ' d' || case when c1.grupo_ = 'embarque' then ' (estimada por embarque)' else '' end end as regla,
    c1.grupo_ as grupo,
    case when not c1.sin_regla_ and c1.grupo_ <> 'real' and c1.f_llegada_puerto is not null and c1.fecha_regla < p_hoy then p_hoy - c1.fecha_regla end as retraso,
    case when not c1.sin_regla_ and c1.grupo_ <> 'real' and c1.f_llegada_puerto is not null and c1.fecha_regla < p_hoy
         then case when c1.f_salida_puerto is not null then 'Retraso en llegada a Firplak' else 'Retraso en puerto' end end as retraso_txt,
    c1.sin_regla_ as sin_regla, c1.consolidada_de
  from c1
$fn$;

-- 2) Recalculo: actualiza eta_estimada_fpk SOLO en las POs no cerradas (ni Terminada/Cancelada, ni con traslado) y SOLO si el valor cambia.
--    Cada cambio queda en importaciones_historial (fuente «recalculo diario») por el trigger trg_importaciones_historial, que solo registra columnas que cambiaron.
create or replace function public.recalcular_eta_firplak(p_hoy date default (now() at time zone 'America/Bogota')::date)
returns integer
language plpgsql security definer set search_path to 'public'
as $fn$
declare n integer;
begin
  perform set_config('app.eta_fuente', 'recalculo diario', true);   -- fuente que lee fn_importaciones_historial (solo esta transacción)
  with cambios as (
    select c.id, c.eta_calculada from public.eta_firplak_calculo(p_hoy) c
    where not c.cerrada and c.eta_calculada is not null and c.eta_calculada is distinct from c.eta_actual
  )
  update public.importaciones i set eta_estimada_fpk = cambios.eta_calculada, updated_at = now()
  from cambios where i.id = cambios.id;
  get diagnostics n = row_count;
  perform set_config('app.eta_fuente', '', true);
  return n;
end $fn$;

-- Solo el dueño de la base y pg_cron las ejecutan; no se exponen por la API (anon / authenticated).
revoke all on function public.eta_firplak_calculo(date) from public, anon, authenticated;
revoke all on function public.recalcular_eta_firplak(date) from public, anon, authenticated;

-- 3) Programación diaria 6:00 a.m. Bogotá = 11:00 UTC (Colombia no tiene horario de verano). Requiere pg_cron.
do $cron$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise exception 'pg_cron no está disponible en esta base: no se programó el recalculo diario. Alternativa: GitHub Actions / Vercel Cron llamando a recalcular_eta_firplak() por RPC.';
  end if;
  create extension if not exists pg_cron with schema pg_catalog;
  if exists (select 1 from cron.job where jobname = 'recalcular-eta-firplak') then
    perform cron.unschedule('recalcular-eta-firplak');
  end if;
  perform cron.schedule('recalcular-eta-firplak', '0 11 * * *', 'select public.recalcular_eta_firplak()');
end $cron$;
