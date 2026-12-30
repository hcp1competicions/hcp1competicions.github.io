"""Desa a web/data/temps.json la previsió dels dies de torneig (de 8 a 18 h) si falten 8 dies o menys.
Dades de MET Norway (CC BY 4.0), que arriben a uns 9 dies. Una sola consulta cada vegada, amb les coordenades del camp."""
import datetime as dt, json, os, urllib.request
from zoneinfo import ZoneInfo
OUT, TZ = 'web/data/temps.json', ZoneInfo('Europe/Madrid')
avui = dt.datetime.now(TZ).date()
race = json.load(open('web/data/race2027.json'))
dies = set()
for (a, b), jugat in zip(race['dates'], race['played']):
    d, fi = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
    while d <= fi:
        if not jugat and 0 <= (d - avui).days <= 8: dies.add(d)
        d += dt.timedelta(1)
out = {}
if dies:
    req = urllib.request.Request('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=41.5751&lon=2.4952', headers={'User-Agent': 'hcp1competicions.github.io (https://github.com/hcp1competicions/hcp1competicions.github.io)'})
    serie = json.load(urllib.request.urlopen(req, timeout=30))['properties']['timeseries']
    for d in sorted(dies):
        hs = [(dt.datetime.fromisoformat(x['time'].replace('Z', '+00:00')).astimezone(TZ), x['data']) for x in serie]
        hs = [(t, x) for t, x in hs if t.date() == d and 7 <= t.hour <= 18]
        if len(hs) < 2: continue
        if len(hs) > 6: hs = [p for p in hs if p[0].hour >= 8]  # amb dades cada hora, de 8 a 18 exactes
        det = [x['instant']['details'] for _, x in hs]
        temps = [v['air_temperature'] for v in det]
        for _, x in hs:
            s = x.get('next_6_hours', {}).get('details', {}) if 'next_1_hours' not in x else {}
            temps += [s[k] for k in ('air_temperature_max',) if k in s]
        vent = max(det, key=lambda v: v['wind_speed'])
        # Fins a uns dos dies hi ha dades cada hora; després, cada sis.
        pas = [(x.get('next_1_hours') or x.get('next_6_hours')) for t, x in hs if t.hour < 18]
        pas = [p for p in pas if p]
        mig = min(hs, key=lambda p: abs(p[0].hour - 12) + (0 if 'next_1_hours' in p[1] or 'next_6_hours' in p[1] else 99))[1]
        sim = (mig.get('next_6_hours') or mig.get('next_1_hours'))['summary']['symbol_code'].split('_')[0]
        prob = [p['details'].get('probability_of_precipitation') for p in pas]
        out[d.isoformat()] = {'min': round(min(temps)), 'max': round(max(temps)), 'vent': round(vent['wind_speed'] * 3.6), 'dir': round(vent.get('wind_from_direction', 0)),
                              'pluja': round(sum(p['details'].get('precipitation_amount', 0) for p in pas), 1), 'prob': round(max([v for v in prob if v is not None], default=0)), 'sim': sim}
vell = json.load(open(OUT)) if os.path.exists(OUT) else {}
# Amb torneig a la vista es desa sempre, perquè l'hora de la web sigui la de l'última consulta.
if not out and not vell.get('dies'): print('Sense canvis')
else:
    json.dump({'dies': out, 'hora': dt.datetime.now(TZ).isoformat(timespec='minutes')}, open(OUT, 'w'), indent=1)
print(json.dumps(out))
