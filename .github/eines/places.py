"""Desa a web/data/places.json les places lliures del proper torneig. Al formulari "Actualitza places" s'hi escriuen les OCUPADES."""
import json, os, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

MAXIM = 76  # places per dia
DATA = Path(__file__).resolve().parents[2] / 'web/data'


def llegeix(text, abans):
    """Buit: no canvia. "-": deixa d'ensenyar-ho. "ple" o "complet": 0 places."""
    t = text.strip().lower()
    if not t:
        return abans
    if t == '-':
        return None
    if t in ('ple', 'plena', 'complet', 'completa'):
        return 0
    if t.isascii() and t.isdigit() and int(t) <= MAXIM:
        return MAXIM - int(t)
    sys.exit(f'No entenc "{text}": hi van les places ocupades, de 0 a {MAXIM}, "ple" o un guió.')


def main():
    ara = datetime.now(ZoneInfo('Europe/Madrid'))
    d = json.loads((DATA / f'race{os.environ.get("ANY") or 2027}.json').read_text(encoding='utf-8'))
    tornejos = json.loads((DATA / 'tornejos.json').read_text(encoding='utf-8'))  # "tancat": ja no s'hi pot apuntar ningú
    pendents = [(dt, n) for n, dt, j in zip(d['events'], d['dates'], d['played']) if dt and not j and dt[1] >= ara.date().isoformat() and not tornejos.get(dt[0], {}).get('tancat')]
    if not pendents:
        sys.exit('No hi ha cap torneig pendent amb data al calendari.')
    (inici, _), nom = min(pendents)
    f = DATA / 'places.json'
    tot = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
    abans = tot.get(inici, {})
    tot[inici] = {**abans, 'ds': llegeix(os.environ.get('DISSABTE', ''), abans.get('ds')), 'dg': llegeix(os.environ.get('DIUMENGE', ''), abans.get('dg')), 'hora': ara.isoformat(timespec='minutes')}
    # Torn extra de dissabte a la tarda: només surt si s'hi ha posat mai una xifra; amb un guió es treu.
    tarda = llegeix(os.environ.get('TARDA', ''), (abans.get('tarda') or {}).get('n'))
    tot[inici].pop('tarda', None)
    if tarda is not None:
        tot[inici]['tarda'] = {'hora': '15:00', 'n': tarda}
    f.write_text(json.dumps(tot, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'Places lliures, {nom} ({inici}): dissabte {tot[inici]["ds"]}, dissabte 15 h {tarda}, diumenge {tot[inici]["dg"]}')


main()
