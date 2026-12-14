-- Nueva regla de ETA vencida (Catalina, 14/12/2026: «manejémoslo así por ahora»). PRUEBA hasta publicar. Idempotente.
-- Caso: hay llegada a puerto real, no hay llegada a Firplak y la ETA calculada por la regla ya pasó. Antes: ETA = hoy. Ahora:
--   con fecha_salida_puerto            → ETA = hoy + 1                              (alerta «Retraso en llegada a Firplak»)
--   sin fecha_levante                  → ETA = hoy + 5 (levante→salida 4 + salida→Firplak 1)   (alerta «Retraso en puerto»)
--   con levante y sin salida de puerto → ETA = mayor(levante + 5, hoy + 1)          (alerta «Retraso en puerto»)
--   N de la alerta = hoy − ETA calculada originalmente. Si hay salida de puerto manda sobre el levante.
-- Debe ir igual que etaDinamica() de public/app.js. Reemplaza la función de 20261214_eta_recalculo_diario.sql.
-- 1) Cálculo (solo lectura): una fila por PO con la ETA que le corresponde hoy. No escribe nada.
drop function if exists public.eta_firplak_calculo(date);   -- cambia la lista de columnas que devuelve
create function public.eta_firplak_calculo(p_hoy date default (now() at time zone 'America/Bogota')::date)
returns table (id uuid, numero_po text, cerrada boolean, eta_actual date, eta_calculada date, base text, base_fecha date, dias int,
               regla text, grupo text, retraso int, retraso_txt text, retraso_caso text, sin_regla boolean, consolidada_de text)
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
           case when c.id is not null then c.fecha_levante         else i.fecha_levante         end as f_levante,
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
    select b.*, (b.grupo_ is null) as sin_regla_, (b.base_fecha_ + b.dias_) as fecha_regla,
           -- vencida: hay llegada a puerto real, no hay llegada a Firplak y la ETA calculada ya pasó
           (b.grupo_ is not null and b.grupo_ <> 'real' and b.f_llegada_puerto is not null and (b.base_fecha_ + b.dias_) < p_hoy) as vencida_
    from b
  )
  select c1.id, c1.numero_po, c1.cerrada, c1.eta_actual,
    case when c1.sin_regla_ then c1.eta_actual
         when c1.vencida_ then
           case when c1.f_salida_puerto is not null then p_hoy + 1                          -- ya salió de puerto
                when c1.f_levante is null then p_hoy + 5                                    -- sin levante: levante→salida 4 + salida→Firplak 1
                else greatest(c1.f_levante + 5, p_hoy + 1) end                              -- con levante, sin salida
         else c1.fecha_regla end as eta_calculada,
    c1.base_ as base, c1.base_fecha_ as base_fecha, case when c1.sin_regla_ then null else c1.dias_ end as dias,
    case when c1.sin_regla_ then 'sin regla / falta dato'
         when c1.grupo_ = 'real' then 'real'
         else c1.combo || ' +' || c1.dias_ || ' d' || case when c1.grupo_ = 'embarque' then ' (estimada por embarque)' else '' end end as regla,
    c1.grupo_ as grupo,
    case when c1.vencida_ then p_hoy - c1.fecha_regla end as retraso,
    case when c1.vencida_ then case when c1.f_salida_puerto is not null then 'Retraso en llegada a Firplak' else 'Retraso en puerto' end end as retraso_txt,
    case when c1.vencida_ then case when c1.f_salida_puerto is not null then 'salio' when c1.f_levante is null then 'sin_levante' else 'con_levante' end end as retraso_caso,
    c1.sin_regla_ as sin_regla, c1.consolidada_de
  from c1
$fn$;

-- (recalcular_eta_firplak() no cambia: usa eta_calculada / cerrada de esta función)
-- La función nueva nace con permisos abiertos: se cierran igual que antes (solo dueño de la base y pg_cron).
revoke all on function public.eta_firplak_calculo(date) from public, anon, authenticated;
