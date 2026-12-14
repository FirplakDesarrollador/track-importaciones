-- Carga de fechas estimadas (PRUEBA, NO EJECUTADA EN PRODUCCIÓN). Requiere 20261214_eta_dinamica.sql y 20261214_eta_recalculo_diario.sql ya ejecutadas.
-- Llena eta_puerto / fecha_estimada_salida SOLO si hoy están vacías (null); si ya tienen valor no se tocan.
-- Fuente: 'observaciones' (lo que dicen las observaciones de la PO) o 'Magnum aviso 12/12' (correo de Magnum).
-- El trigger trg_importaciones_historial deja cada cambio en importaciones_historial con esa fuente.
-- Si algún número de PO no existe (o está repetido) la carga se cancela completa; no queda nada a medias.
do $carga$
declare r record; n int;
begin
  for r in select * from (values
    ('1892',       'eta_puerto',            '2026-12-20', 'observaciones'),
    ('1907-1912',  'eta_puerto',            '2026-12-31', 'observaciones'),
    ('1917',       'fecha_estimada_salida', '2026-11-27', 'observaciones'),
    ('1917',       'eta_puerto',            '2027-01-05', 'observaciones'),
    ('1935',       'fecha_estimada_salida', '2026-12-19', 'observaciones'),
    ('1935',       'eta_puerto',            '2027-01-07', 'observaciones'),
    ('1913-1 LCL', 'fecha_estimada_salida', '2026-12-12', 'observaciones'),
    ('1886-1',     'fecha_estimada_salida', '2026-12-07', 'Magnum aviso 12/12'),
    ('1886-1',     'eta_puerto',            '2027-01-14', 'Magnum aviso 12/12'),
    ('1904',       'fecha_estimada_salida', '2026-12-07', 'Magnum aviso 12/12'),
    ('1904',       'eta_puerto',            '2027-01-14', 'Magnum aviso 12/12'),
    ('1930-1934',  'eta_puerto',            '2027-01-14', 'Magnum aviso 12/12')
  ) as t(po, campo, valor, fuente) loop
    select count(*) into n from public.importaciones where numero_po = r.po;
    if n <> 1 then raise exception 'PO %: se esperaba 1 fila y hay %. Carga cancelada.', r.po, n; end if;
    if r.campo = 'eta_puerto' then
      update public.importaciones set eta_puerto = r.valor::date, eta_puerto_fuente = r.fuente, updated_at = now()
      where numero_po = r.po and eta_puerto is null;
    else
      update public.importaciones set fecha_estimada_salida = r.valor::date, fecha_estimada_salida_fuente = r.fuente, updated_at = now()
      where numero_po = r.po and fecha_estimada_salida is null;
    end if;
    get diagnostics n = row_count;
    if n = 0 then raise notice 'PO % / %: ya tenía valor, no se tocó.', r.po, r.campo; end if;
  end loop;
end $carga$;

-- Recalcula la ETA Firplak de las POs activas con las fechas recién cargadas (devuelve cuántas POs cambiaron de ETA).
select public.recalcular_eta_firplak() as pos_con_eta_actualizada;

-- Revisión rápida de las POs afectadas
select numero_po, tipo_carga, fecha_estimada_salida, fecha_estimada_salida_fuente, eta_puerto, eta_puerto_fuente, eta_estimada_fpk
from public.importaciones
where numero_po in ('1892','1907-1912','1917','1935','1913-1 LCL','1886-1','1904','1930-1934')
order by numero_po;
