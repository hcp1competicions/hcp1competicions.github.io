"""Desa a web/data/temps.json la previsió dels dies de torneig si falten 8 dies o menys.
Font: AEMET, previsió oficial per al municipi del camp (Sant Vicenç de Montalt), uns 7 dies. Si falla, MET Norway (CC BY 4.0)."""
import datetime as dt, json, os, urllib.request
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo
OUT, TZ = 'web/data/temps.json', ZoneInfo('Europe/Madrid')
UA = {'User-Agent': 'hcp1competicions.github.io (https://github.com/hcp1competicions/hcp1competicions.github.io)'}
GRAUS = {'N': 0, 'NE': 45, 'E': 90, 'SE': 135, 'S': 180, 'SO': 225, 'O': 270, 'NO': 315}
CEL = {1: 'Cel serè', 2: 'Poc ennuvolat', 3: 'Intervals de núvols', 4: 'Ennuvolat', 5: 'Molt ennuvolat', 6: 'Cobert', 7: 'Núvols alts'}
FENOMEN = {2: ('pluja', 'rain'), 3: ('neu', 'snow'), 4: ('pluja feble', 'lightrain'), 5: ('tempesta', 'thunder'), 6: ('tempesta', 'thunder'), 7: ('neu feble', 'snow')}


def cel(codi):
    """Codi de cel de l'AEMET -> text en català i dibuix."""
    c = int(''.join(ch for ch in codi if ch.isdigit()))
    if c > 80: return {81: 'Boira', 82: 'Boirina'}.get(c, 'Calitja'), 'fog'
    base, fen = CEL[c % 10], FENOMEN.get(c // 10)
    if fen: return f'{base} i {fen[0]}', fen[1]
    return base, {1: 'clearsky', 2: 'fair', 3: 'partlycloudy', 7: 'partlycloudy'}.get(c % 10, 'cloudy')


def de_dia(dia, etiqueta):
    """Els trams que toquen les hores de joc (de 8 a 18 h), els més curts que hi hagi; si no n'hi ha, el de tot el dia."""
    els = [(e.get('periodo') or '00-24', e) for e in dia.findall(etiqueta)]
    els = [(int(p[3:]) - int(p[:2]), int(p[:2]), int(p[3:]), e) for p, e in els if (e.text or '').strip() or len(e)]
    els = [x for x in els if x[1] < 18 and x[2] > 8]
    curt = min((x[0] for x in els), default=0)
    return [x[3] for x in els if x[0] == curt]


def aemet(dies):
    arrel = ET.fromstring(urllib.request.urlopen(urllib.request.Request('https://www.aemet.es/xml/municipios/localidad_08264.xml', headers=UA), timeout=30).read())
    out = {}
    for dia in arrel.find('prediccion').findall('dia'):
        if dia.get('fecha') not in {d.isoformat() for d in dies}: continue
        cels = [e.text.strip() for e in de_dia(dia, 'estado_cielo') if (e.text or '').strip()]
        vents = [(int(e.findtext('velocidad') or 0), e.findtext('direccion') or 'C') for e in de_dia(dia, 'viento')]
        prob = [int(e.text) for e in de_dia(dia, 'prob_precipitacion') if (e.text or '').strip()]
        tmax, tmin = dia.findtext('temperatura/maxima'), dia.findtext('temperatura/minima')
        if not (cels and vents and prob and tmax and tmin): continue
        # Amb més d'un tram, mana el que porta pluja; si no, el més ennuvolat.
        text, sim = cel(max(cels, key=lambda c: (int(c.rstrip('n')) // 10 in FENOMEN, int(c.rstrip('n')))))
        v, dr = max(vents)
        out[dia.get('fecha')] = {'min': int(tmin), 'max': int(tmax), 'vent': v, 'dir': GRAUS.get(dr), 'prob': max(prob), 'sim': sim, 'text': text}
    if not out: raise ValueError('AEMET no porta els dies del torneig')
    return out


def met(dies):
    serie = json.load(urllib.request.urlopen(urllib.request.Request('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=41.5751&lon=2.4952', headers=UA), timeout=30))['properties']['timeseries']
    tot = [(dt.datetime.fromisoformat(x['time'].replace('Z', '+00:00')).astimezone(TZ), x['data']) for x in serie]
    out = {}
    for d in sorted(dies):
        hs = [(t, x) for t, x in tot if t.date() == d and 7 <= t.hour <= 18]
        if len(hs) < 2: continue
        if len(hs) > 6: hs = [p for p in hs if p[0].hour >= 8]  # amb dades cada hora, de 8 a 18 exactes
        det = [x['instant']['details'] for _, x in hs]
        temps = [v['air_temperature'] for v in det]
        temps += [x['next_6_hours']['details']['air_temperature_max'] for _, x in hs if 'next_1_hours' not in x and 'air_temperature_max' in x.get('next_6_hours', {}).get('details', {})]
        vent = max(det, key=lambda v: v['wind_speed'])
        # Fins a uns dos dies hi ha dades cada hora; després, cada sis.
        pas = [p for p in ((x.get('next_1_hours') or x.get('next_6_hours')) for t, x in hs if t.hour < 18) if p]
        mig = min(hs, key=lambda p: abs(p[0].hour - 12) + (0 if 'next_1_hours' in p[1] or 'next_6_hours' in p[1] else 99))[1]
        out[d.isoformat()] = {'min': round(min(temps)), 'max': round(max(temps)), 'vent': round(vent['wind_speed'] * 3.6), 'dir': round(vent.get('wind_from_direction', 0)),
                              'pluja': round(sum(p['details'].get('precipitation_amount', 0) for p in pas), 1), 'sim': (mig.get('next_6_hours') or mig.get('next_1_hours'))['summary']['symbol_code'].split('_')[0]}
    return out


def dies_de_torneig():
    avui, race, dies = dt.datetime.now(TZ).date(), json.load(open('web/data/race2027.json')), set()
    for (a, b), jugat in zip(race['dates'], race['played']):
        d, fi = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
        while d <= fi:
            if not jugat and 0 <= (d - avui).days <= 8: dies.add(d)
            d += dt.timedelta(1)
    return dies


def main():
    dies, out, font = dies_de_torneig(), {}, ''
    if dies:
        try: out, font = aemet(dies), 'AEMET'
        except Exception as e:
            print('::warning::AEMET ha fallat, es fa servir MET Norway:', repr(e))
            out, font = met(dies), 'MET'
    vell = json.load(open(OUT)) if os.path.exists(OUT) else {}
    # Amb torneig a la vista es desa sempre, perquè l'hora de la web sigui la de l'última consulta.
    if not out and not vell.get('dies'): print('Sense canvis')
    else:
        json.dump({'dies': out, 'font': font, 'hora': dt.datetime.now(TZ).isoformat(timespec='minutes')}, open(OUT, 'w'), indent=1, ensure_ascii=False)
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__': main()
