-- Paso 4 (PROPUESTA, NO EJECUTADA): registro estructurado de pagos por PO.
-- Idempotente. Las columnas anticipo1_fecha_pago, anticipo2_momento y anticipo2_fecha_pago NO se borran: la app deja de mostrarlas y el registro las reemplaza.
--
-- Cada pago de la lista `pagos` (jsonb) tiene esta forma:
--   { "fecha": "2026-09-25",              -- fecha de pago (aaaa-mm-dd)
--     "concepto": "Anticipo 1",           -- 'Anticipo 1' | 'Anticipo 2 / Saldo' | 'Pago 100%' | 'Otro'
--     "valor": 1500.00,                   -- opcional: número (USD o %, según "unidad")
--     "unidad": "USD",                    -- 'USD' | '%'  (null si no hay valor)
--     "nota": "texto opcional",
--     "fuente": "manual",                 -- opcional: de dónde salió la fecha (como las columnas *_fuente)
--     "po": "1883" }                      -- opcional: PO original de la que viene (solo en consolidadas)

-- 1) Columna nueva
alter table public.importaciones
  add column if not exists pagos jsonb not null default '[]'::jsonb;
comment on column public.importaciones.pagos is 'Registro de pagos de la PO: lista de {fecha, concepto, valor, unidad, nota, fuente, po}.';

-- 2) Migración de datos: anticipo1_fecha_pago y anticipo2_fecha_pago pasan al registro (solo POs con registro vacío).
--    Anticipo 1 → «Anticipo 1», salvo en condiciones de pago 100% (100, 100 anticipado, 100 BL), donde es el «Pago 100%».
--    Anticipo 2 → «Anticipo 2 / Saldo» (el momento Despacho / Contra BL queda en la nota).
update public.importaciones i
set pagos =
  coalesce((select jsonb_agg(x order by x->>'fecha') from (
    select jsonb_strip_nulls(jsonb_build_object(
             'fecha', i.anticipo1_fecha_pago,
             'concepto', case when lower(btrim(coalesce(i.condicion_pago, ''))) in ('100', '100 anticipado', '100 bl') then 'Pago 100%' else 'Anticipo 1' end,
             'nota', 'Migrado de anticipo1_fecha_pago',
             'fuente', i.anticipo1_fecha_pago_fuente)) as x
    where i.anticipo1_fecha_pago is not null
    union all
    select jsonb_strip_nulls(jsonb_build_object(
             'fecha', i.anticipo2_fecha_pago,
             'concepto', 'Anticipo 2 / Saldo',
             'nota', 'Migrado de anticipo2_fecha_pago' || case when i.anticipo2_momento is not null then ' (momento: ' || i.anticipo2_momento || ')' else '' end,
             'fuente', i.anticipo2_fecha_pago_fuente)) as x
    where i.anticipo2_fecha_pago is not null
  ) t), '[]'::jsonb)
where jsonb_array_length(i.pagos) = 0
  and (i.anticipo1_fecha_pago is not null or i.anticipo2_fecha_pago is not null);

-- 3) La vista expone la columna nueva (al final, como exige CREATE OR REPLACE VIEW).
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
    i.pagos
   FROM importaciones i
     JOIN proveedores_impo p ON p.id = i.proveedor_id
     LEFT JOIN responsables r ON r.id = i.responsable_id;
alter view public.v_importaciones_metricas set (security_invoker = on);   -- CREATE OR REPLACE VIEW quita la opcion; se restablece
