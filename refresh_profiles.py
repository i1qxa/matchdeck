"""Collect player and tournament information associated with the current demo snapshot."""
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from tempfile import TemporaryDirectory
from pathlib import Path
import json
import time

root=Path(__file__).resolve().parent
docs=root/'docs'
snap=json.loads((docs/'snapshot.js').read_text().split(' = ',1)[1].strip()[:-1])
work=TemporaryDirectory()
cache=Path(work.name)
token=next((line.partition('=')[2].strip() for line in (root/'.env').read_text().splitlines() if line.startswith('PANDASCORE_TOKEN=')), '')
if not token:
    raise SystemExit('Добавьте PANDASCORE_TOKEN в .env')

def load(key):
    file=cache/key.replace('/','_')
    if file.exists():
        return json.loads(file.read_bytes())
    for attempt in range(3):
        time.sleep(1.1)
        req=Request('https://api.pandascore.co/'+key,headers={'Authorization':'Bearer '+token})
        try:
            with urlopen(req,timeout=25) as response:
                result=json.load(response)
            file.write_text(json.dumps(result))
            return result
        except HTTPError as exc:
            if exc.code==404:
                return None
            if exc.code!=429 or attempt==2:
                raise
            delay=max(10,int(exc.headers.get('Retry-After',60)))
            if delay>90:
                raise
            time.sleep(delay)

ids=sorted({k for m in snap['matches'] for k in m['ids']})
for pos in range(0,len(ids),25):
    chunk=','.join(map(str,ids[pos:pos+25]))
    load('teams?filter%5Bid%5D='+chunk+'&per_page=100')
for tid,t in snap['tours'].items():
    load(f'tournaments/{tid}/rosters')
    load(f'tournaments/{tid}/standings')
    if t['stage']=='Playoffs':
        load(f'tournaments/{tid}/brackets')
for m in snap['matches']:
    if m['status']=='finished':
        load(f"matches/{m['id']}/opponents")
teams=snap['teams']
players={}
clubs={}
events={}
hist={}
def read(key,default=None):
    f=cache/key.replace('/','_')
    return json.loads(f.read_bytes()) if f.exists() else default
def asset(path):
    return path if path and path.startswith('https://cdn-api.pandascore.co/') else ''
def club(k,game):
    return clubs.setdefault(k,dict(id=k,game=game,current=[],country='',history=[]))
def roster(t,g,current=False,match=None):
    c=club(t['id'],g)
    c['country']=t.get('location') or c['country']
    ids=[]
    for p in t.get('players') or []:
        pid=p['id']
        if not p.get('name'):continue
        if pid not in players:
            name=' '.join(x for x in [p.get('first_name'),p.get('last_name')] if x)
            photo=asset(p.get('image_url'))
            if (docs/f'photos/{pid}.webp').exists():photo=f'photos/{pid}.webp'
            players[pid]=dict(id=pid,nick=p['name'],full=name,country=p.get('nationality'),role=p.get('role') or '',
                 age=p.get('age'),game=g,team=None,photo=photo,matches=[],history=[])
        info=players[pid]
        if current:info['team']=c['id']
        if match and match not in info['matches']:info['matches'].append(match)
        ids.append(pid)
    if g=='dota2':ids.sort(key=lambda i:players[i]['role'] or '9')
    if current:c['current']=ids
    return ids
for m in snap['matches']:
    for k in m['ids']:club(k,snap['tours'][str(m['tour'])]['game'])
for f in (cache).glob('teams?filter*'):
    for t in json.loads(f.read_text()):
        if t['id'] in clubs:roster(t,clubs[t['id']]['game'],True)
for k,c in list(clubs.items()):
    t=read('teams/'+str(k))
    if t:roster(t,c['game'],True)
for tid,tour in snap['tours'].items():
    e=events[tid]=dict(rosters={},table=[],bracket=[])
    for t in read('tournaments/'+tid+'/rosters',{}).get('rosters',[]):
        if str(t['id']) not in teams:continue
        ids=roster(t,tour['game'])
        if ids:e['rosters'][t['id']]=ids
for m in snap['matches']:
    if m['status']!='finished':continue
    for t in read('matches/%s/opponents'%m['id'],{}).get('opponents',[]):
        if t['id'] in m['ids']:roster(t,clubs[t['id']]['game'],False,m['id'])
for tid,e in events.items():
    for r in read(f'tournaments/{tid}/standings',[]):
        if not r.get('team'):continue
        stats=f"{r['wins']} В · {r['losses']} П · {r.get('ties',0)} Н" if 'wins' in r else ''
        e['table'].append(dict(id=r['team']['id'],rank=r['rank'],team=r['team']['name'],stats=stats))
    for m in read(f'tournaments/{tid}/brackets',[]):
        ts=[v['opponent'] for v in m['opponents'] if v.get('opponent')]
        names=' — '.join(v['name'] for v in ts) if len(ts)==2 else m['name'].split(': ')[-1].replace('TBD','?')
        scores={r.get('team_id'):r.get('score') for r in m.get('results',[])}
        score=' : '.join(str(scores.get(v['id'],'–')) for v in ts) if m['status']=='finished' else '–'
        e['bracket'].append(dict(round=m['name'].split(': ')[0] if ': ' in m['name'] else 'Матч',name=names,result=score))
history_key='matches?filter%5Bstatus%5D=finished&per_page=4'
for k in clubs:
    if not any(k in m['ids'] and m['status']=='finished' for m in snap['matches']):
        recent=load(f'teams/{k}/{history_key}') or []
        if recent:
            load('matches/'+str(recent[0]['id'])+'/opponents')
for k in [1647,137073,134536,132795,130152]:
    for pid in clubs.get(k,{}).get('current',[]):
        load(f'players/{pid}/{history_key}')

def append_history(i,p):
    group='players' if 'nick' in p else 'teams'
    for m in read(f'{group}/{i}/matches?filter%5Bstatus%5D=finished&per_page=4',[]):
        if m['status']!='finished' or not m['begin_at'] or len(m['opponents'])!=2:continue
        ids=[v['opponent']['id'] for v in m['opponents']]
        scores={r.get('team_id'):r['score'] for r in m['results']}
        hist[m['id']]=dict(date=m['begin_at'],league=m['league']['name'],names=' — '.join(v['opponent']['name'] for v in m['opponents']),score=' : '.join(str(scores.get(k,'–')) for k in ids))
        if m['id'] not in p['history']:p['history'].append(m['id'])
for i,p in [*players.items(),*clubs.items()]:append_history(i,p)
# Extend player history only from match-specific participants, never from current team membership.
for c in clubs.values():
    for mid in c['history']:
        for team in read(f'matches/{mid}/opponents',{}).get('opponents',[]):
            for item in team.get('players') or []:
                p=players.get(item['id'])
                if p and mid not in p['history'] and mid not in p['matches']:
                    p['history'].append(mid)
for p in players.values():
    p['history'].sort(key=lambda i:hist[i]['date'],reverse=True)
# Query individual records for players missing from the match sample.
for pid,p in players.items():
    if not p['history'] and not p['matches']:
        load(f'players/{pid}/{history_key}')
        append_history(pid,p)
data=dict(clubs=clubs,players=players,events=events,historyGames=hist)
tmp=docs/'profiles.tmp'
tmp.write_text('const profiles = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
tmp.replace(docs/'profiles.js')
work.cleanup()
print(len(clubs),sum(bool(c['current']) for c in clubs.values()),'players',len(players),'photos',sum(bool(p['photo']) for p in players.values()),'with matches',sum(bool(p['matches'] or p['history']) for p in players.values()))
