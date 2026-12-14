-- ETA dinámica (PRUEBA, NO EJECUTADA EN PRODUCCIÓN). Idempotente.
-- Catalina (14/12/2026): la ETA Firplak (eta_estimada_fpk) siempre se calcula; no hay ETA manual.
-- Campos nuevos:
--   eta_puerto            fecha estimada de llegada al puerto/aeropuerto de Colombia (naviera o Magnum), con su fuente.
--   fecha_estimada_salida fecha estimada de salida de origen.
-- No se borra ni se cambia ninguna columna existente. eta_estimada_fpk se sigue guardando (la app escribe el valor calculado al guardar).

-- 1) Columnas nuevas
alter table public.importaciones add column if not exists eta_puerto date;
alter table public.importaciones add column if not exists eta_puerto_fuente text;
alter table public.importaciones add column if not exists fecha_estimada_salida date;
alter table public.importaciones add column if not exists fecha_estimada_salida_fuente text;
comment on column public.importaciones.eta_puerto is 'ETA al puerto/aeropuerto de Colombia (naviera o Magnum). Base de la ETA Firplak en LCL/FCL China, LCL USA, Aéreo USA y LCL Alemania.';
comment on column public.importaciones.eta_puerto_fuente is 'De dónde salió eta_puerto: manual, correo:<id>, magnum:<…>.';
comment on column public.importaciones.fecha_estimada_salida_fuente is 'De dónde salió fecha_estimada_salida: manual, observaciones, Magnum aviso dd/mm…';
comment on column public.importaciones.fecha_estimada_salida is 'Fecha estimada de salida de origen. Base de la ETA Firplak en Express/Aéreo (si aún no hay embarque real).';

-- 2) Historial: eta_puerto, fecha_estimada_salida y eta_estimada_fpk quedan registradas como las demás fechas.
--    La fuente de eta_estimada_fpk es 'calculada' (guardado desde la app) o la que fije recalcular_eta_firplak() con app.eta_fuente ('recalculo diario').
CREATE OR REPLACE FUNCTION public.fn_importaciones_historial()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text; v_old text; v_new text; n jsonb := to_jsonb(NEW); o jsonb;
begin
  if TG_OP = 'UPDATE' then o := to_jsonb(OLD); else o := '{}'::jsonb; end if;
  foreach c in array array['fecha_bodega_origen', 'fecha_embarque', 'fecha_llegada_puerto', 'fecha_pago_impuestos', 'fecha_levante', 'fecha_salida_puerto', 'fecha_llegada_firplak', 'fecha_entrega_conteo', 'fecha_liquidacion', 'fecha_traslado', 'anticipo1_fecha_pago', 'anticipo2_fecha_pago', 'factura_radicada_fecha', 'factura_radicada', 'eta_puerto', 'fecha_estimada_salida', 'eta_estimada_fpk'] loop
    v_old := o ->> c; v_new := n ->> c;
    if v_new is distinct from v_old and not (TG_OP = 'INSERT' and v_new is null) then
      insert into public.importaciones_historial(importacion_id, campo, valor_anterior, valor_nuevo, fuente)
      values (NEW.id, c, v_old, v_new, coalesce(case when c = 'eta_estimada_fpk' then coalesce(nullif(current_setting('app.eta_fuente', true), ''), 'calculada') else n ->> (c || '_fuente') end, 'manual'));
    end if;
  end loop;
  return NEW;
end $function$;

-- 3) La vista expone las columnas nuevas (al final, como exige CREATE OR REPLACE VIEW)
create or replace view public.v_importaciones_metricas as
 SELECT i.id,
    i.proveedor_id,
    i.prioridad,
    i.numero_po,
    i.responsable_id,
    i.fecha_envio_oc,
    i.eta_segun_oc,
    i.eta_estimada_fpk,
    i.estado_eta,
    i.condicion_pago,
    i.valor_po,
    i.anticipo1_fecha_pago,
    i.anticipo2_momento,
    i.anticipo2_fecha_pago,
    i.factura_radicada,
    i.embarcador,
    i.tipo_carga,
    i.cant_bultos,
    i.peso_kg,
    i.volumen_m3,
    i.fecha_bodega_origen,
    i.fecha_embarque,
    i.fecha_llegada_puerto,
    i.fecha_pago_impuestos,
    i.fecha_salida_puerto,
    i.fecha_llegada_firplak,
    i.fecha_liquidacion,
    i.fecha_traslado,
    i.consolidada_con,
    i.leadtime_real_dias,
    i.observaciones,
    i.created_at,
    i.updated_at,
    p.nombre AS proveedor,
    p.pais,
    r.nombre AS responsable,
        CASE
            WHEN i.fecha_llegada_firplak IS NULL OR i.eta_segun_oc IS NULL THEN NULL::boolean
            ELSE i.fecha_llegada_firplak <= i.eta_segun_oc
        END AS llego_a_tiempo,
        CASE
            WHEN i.fecha_llegada_firplak IS NULL OR i.eta_segun_oc IS NULL THEN NULL::integer
            ELSE i.fecha_llegada_firplak - i.eta_segun_oc
        END AS dias_vs_eta_oc,
        CASE
            WHEN (i.estado_eta <> ALL (ARRAY['Terminada'::text, 'Cancelada'::text])) AND i.fecha_llegada_firplak IS NULL AND COALESCE(i.eta_estimada_fpk, i.eta_segun_oc) < CURRENT_DATE THEN true
            ELSE false
        END AS vencida,
    i.materiales,
    i.fecha_levante,
    i.factura_radicada_fecha,
    i.fecha_bodega_origen_fuente,
    i.fecha_embarque_fuente,
    i.fecha_llegada_puerto_fuente,
    i.fecha_pago_impuestos_fuente,
    i.fecha_levante_fuente,
    i.fecha_salida_puerto_fuente,
    i.fecha_llegada_firplak_fuente,
    i.fecha_liquidacion_fuente,
    i.fecha_traslado_fuente,
    i.anticipo1_fecha_pago_fuente,
    i.anticipo2_fecha_pago_fuente,
    i.factura_radicada_fecha_fuente,
    i.fecha_entrega_conteo,
    i.fecha_entrega_conteo_fuente,
    i.pagos,
    i.eta_puerto,
    i.eta_puerto_fuente,
    i.fecha_estimada_salida,
    i.fecha_estimada_salida_fuente
   FROM importaciones i
     JOIN proveedores_impo p ON p.id = i.proveedor_id
     LEFT JOIN responsables r ON r.id = i.responsable_id;
alter view public.v_importaciones_metricas set (security_invoker = on);   -- CREATE OR REPLACE VIEW quita la opción; se restablece
notify pgrst, 'reload schema';
