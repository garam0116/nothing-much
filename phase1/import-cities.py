"""python phase1/import-cities.py geonamescache-3.0.2-py3-none-any.whl"""
import json, re, sys, zipfile, unicodedata
from pathlib import Path
with zipfile.ZipFile(sys.argv[1]) as wheel:
    def read(key):
        return json.loads(wheel.read(f'geonamescache/data/{key}.json'))
    cities = read('cities5000')
    countries = read('countries')
zones = sorted({r['timezone'] for r in cities.values()})
rows = []
for r in sorted(cities.values(), key=lambda r: -r['population']):
    name = r['name']
    aliases = r['alternatenames']
    ko = next((s for s in aliases if re.fullmatch('[가-힣 ]+',s)), '')
    if name == 'Cambridge':
        ko = '케임브리지'
    scripts = {'JP':'ぁ-ヿ一-鿿','CN':'一-鿿','TW':'一-鿿','GR':'Α-ω','TH':'ก-๙','IN':'अ-ह','IL':'א-ת','UA':'а-я','RU':'а-я'}
    script = scripts.get(r['countrycode'], 'ء-ي' if countries[r['countrycode']]['languages'].startswith('ar') else '')
    local = next((s for s in aliases if script and re.search('['+script+']',s) and len(s)<40), '')
    ascii_name = ''.join(c for c in unicodedata.normalize('NFD',name) if not unicodedata.combining(c))
    names = list(dict.fromkeys(s.replace(',', ' ') for s in (ko,name,ascii_name,local) if s))
    rows.append([r['countrycode'],r['admin1code'],zones.index(r['timezone']),int(r['latitude']),*names])
with Path(__file__).with_name('cities.mjs').open('w') as out:
    out.write('// GeoNames via geonamescache 3.0.2 · CC BY 4.0 · https://www.geonames.org/\n')
    for key,data in [('regionNames',{k:v['name'] for k,v in countries.items()}),('zoneNames',zones),('cityRows',rows)]:
        out.write('const '+key+'='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+'\n')
    out.write('export {regionNames,zoneNames,cityRows}\n')
