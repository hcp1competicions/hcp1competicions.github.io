"""Actualitza web/data/handicaps.json amb la consulta pública de pitch.cat.
Les llicències venen del secret LLICENCIES ({"llicència": ["id", "Nom COGNOM"]}) i no surten mai al registre ni a la web.
Només accepta la resposta si el nom quadra, o les inicials quan la llicència no és activa."""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
OUT = 'web/data/handicaps.json'
people = json.loads(os.environ['LLICENCIES'])
norm = lambda s: re.sub('[^A-Z ]', '', unicodedata.normalize('NFD', s.upper()).encode('ascii', 'ignore').decode()).split()

def same(text, name):
    a, t = norm(name), re.search(r'Inicials:([^<]*)', text)
    if t:
        b = norm(t[1])
        return bool(b) and b[0] == a[0][0] and a[-1][0] in b[1:]
    return a[-1] in norm(text) and any(w.startswith(a[0][:5]) for w in norm(text))  # només l'inici: a la web hi ha noms habituals (Puri)

def ask(licence, name):
    body = urllib.parse.urlencode({'LOGIN': licence, 'action': 'consultar'}).encode()
    page = urllib.request.urlopen('https://pitch.cat/handicap.php', body, timeout=30).read().decode('latin1')
    who = re.search(r'missat_ok">(.*?)</p>', page, re.S)
    m = re.search(r'Handicap exacte: <strong>\s*(\(\+\))?\s*([\d,.]+)', page)
    if not who or not m or not same(re.sub('<[^>]+>', ' ', who[1]), name): return None
    v = float(m[2].replace(',', '.'))
    return -v if m[1] else v

old = json.load(open(OUT)).get('hcp', {})
new, ok, skipped, failed = dict(old), 0, 0, 0
for licence, (pid, name) in people.items():
    try:
        v = ask(licence, name)
        if v is None: skipped += 1
        else: new[pid] = v; ok += 1
    except OSError: failed += 1
    if failed > 20 and not ok: sys.exit('pitch.cat no respon: no es canvia res.')
    time.sleep(1.5)
json.dump({'date': time.strftime('%Y-%m-%d'), 'hcp': new}, open(OUT, 'w'))
print(f'{ok} actualitzats, {sum(new.get(k) != old.get(k) for k in new)} amb canvi, {skipped} que no quadren, {failed} sense resposta')
