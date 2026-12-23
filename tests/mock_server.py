# Servidor de prueba SOLO LOCAL para la consolidación multi-proveedor.
# Sirve public/ del repo y responde /api con un subconjunto de datos de prueba (fixtures/) (solo lectura en Supabase).
# Las escrituras (POST/PATCH) se aplican SOLO en memoria. Nunca toca Supabase.
import json, os, copy, uuid, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')
PUB = os.environ.get('PUB', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public'))
PORT = int(os.environ.get('PORT', '8052'))
BASE = json.load(open(os.path.join(D, 'v_importaciones.json')))
RESP = json.load(open(os.path.join(D, 'responsables.json')))
PROV = json.load(open(os.path.join(D, 'proveedores.json')))
ST = {'V': copy.deepcopy(BASE)}
WRITES = []
NACF = os.path.join(D, 'nacionalizaciones.json')
NAC_BASE = json.load(open(NACF)) if os.path.exists(NACF) else []
NAC = {'L': copy.deepcopy(NAC_BASE)}

def recalc(r):
    p = next((p for p in PROV if p['id'] == r.get('proveedor_id')), None)
    if p:
        r['proveedor'] = p['nombre']; r['pais'] = p['pais']

class H(SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=PUB, **k)
    def log_message(s, *a): pass
    def j(s, o, c=200):
        b = json.dumps(o).encode(); s.send_response(c); s.send_header('Content-Type', 'application/json')
        s.send_header('Content-Length', str(len(b))); s.send_header('Cache-Control', 'no-store'); s.end_headers(); s.wfile.write(b)
    def body(s):
        n = int(s.headers.get('Content-Length') or 0); return json.loads(s.rfile.read(n) or b'{}')
    def do_GET(s):
        u = urllib.parse.urlparse(s.path)
        if u.path == '/api/config': return s.j({'authRequired': False})
        if u.path == '/api/v_importaciones_metricas': return s.j(ST['V'])
        if u.path == '/api/responsables': return s.j(RESP)
        if u.path == '/api/proveedores_impo': return s.j(PROV)
        if u.path == '/api/importaciones_historial': return s.j([])
        if u.path == '/api/importaciones_nacionalizaciones':
            q = urllib.parse.parse_qs(u.query); f = q.get('importacion_id', [''])[0].replace('eq.', '')
            return s.j([l for l in NAC['L'] if not f or l['importacion_id'] == f])
        if u.path == '/__nac': return s.j(NAC['L'])
        if u.path == '/__writes': return s.j(WRITES)
        if u.path == '/__data': return s.j(ST['V'])
        if u.path == '/__reset':
            ST['V'] = copy.deepcopy(BASE); NAC['L'] = copy.deepcopy(NAC_BASE); WRITES.clear(); return s.j({'ok': True})
        if u.path.startswith('/api/'): return s.j([], 200)
        return super().do_GET()
    def do_POST(s):
        u = urllib.parse.urlparse(s.path)
        if u.path == '/api/importaciones_nacionalizaciones':
            b = s.body(); row = dict(b); row['id'] = 'nac-' + uuid.uuid4().hex[:12]; NAC['L'].append(row)
            WRITES.append({'method': 'POST', 'tabla': 'importaciones_nacionalizaciones', 'body': b, 'id': row['id']}); return s.j([row], 201)
        if u.path != '/api/importaciones': return s.j({'message': 'no permitido'}, 405)
        b = s.body(); row = dict(b); row['id'] = 'test-' + uuid.uuid4().hex[:12]; recalc(row)
        ST['V'].append(row); WRITES.append({'method': 'POST', 'body': b, 'id': row['id']})
        pass
        return s.j([row], 201)
    def do_PATCH(s):
        u = urllib.parse.urlparse(s.path); q = urllib.parse.parse_qs(u.query)
        if u.path == '/api/importaciones_nacionalizaciones':
            q = urllib.parse.parse_qs(u.query); i = q.get('id', [''])[0].replace('eq.', ''); b = s.body()
            rows = [l for l in NAC['L'] if l['id'] == i]
            for l in rows: l.update(b)
            WRITES.append({'method': 'PATCH', 'tabla': 'importaciones_nacionalizaciones', 'id': i, 'body': b}); return s.j(rows)
        if not u.path.startswith('/api/importaciones'): return s.j({'message': 'no permitido'}, 405)
        i = q.get('id', [''])[0].replace('eq.', ''); b = s.body()
        rows = [r for r in ST['V'] if r['id'] == i]
        for r in rows: r.update(b); recalc(r)
        WRITES.append({'method': 'PATCH', 'id': i, 'numero_po': rows[0]['numero_po'] if rows else None, 'body': b})
        pass
        return s.j(rows)
ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
