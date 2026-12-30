#!/bin/bash
# Corre las pruebas de la consolidación multi-proveedor contra un servidor local (datos de prueba; no toca Supabase).
set -e
cd "$(dirname "$0")"
PORT=${PORT:-8052}
python3 mock_server.py > /tmp/mock_consolidacion.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$PORT/api/config" && break; sleep 0.3; done
BASE="http://127.0.0.1:$PORT/" node consolidacion_multiproveedor.test.js
BASE="http://127.0.0.1:$PORT/" node fechas_por_original.test.js
BASE="http://127.0.0.1:$PORT/" node pagos_parciales_y_100.test.js
BASE="http://127.0.0.1:$PORT/" node consolidacion_canada_air.test.js
BASE="http://127.0.0.1:$PORT/" node nacionalizaciones_parciales.test.js
BASE="http://127.0.0.1:$PORT/" node lotes_materiales.test.js

BASE="http://127.0.0.1:$PORT/" node fecha_vaciado.test.js
BASE="http://127.0.0.1:$PORT/" node desconsolidar.test.js
