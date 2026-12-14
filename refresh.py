from pathlib import Path
import json, re
from datetime import datetime,timezone
from urllib.request import Request,urlopen

root=Path(__file__).resolve().parent
dest=root/'docs'
teams={}
tours={}
games=[]
def team(t):
    if not t: return None
    url=t.get('dark_mode_image_url') or t.get('image_url') or ''
    teams[t['id']]={'name':t['name'].strip('\u2060 '),'short':t.get('acronym') or t['name'][:3],
                    'logo':url if url.startswith('https://cdn-api.pandascore.co/') else ''}
    return t['id']

def tournament(t,game,league,serie,ref):
    tid=t['id']
    tours[tid]=dict(id=tid,game=game,name=league['name'],season=serie.get('full_name') or '',
        stage=t.get('name'),start=t.get('begin_at'),end=t.get('end_at'),ref=ref)
    return tid

def add(m,tid,ids):
    if m['status'] not in ['finished','not_started','running'] or not m.get('begin_at'):return
    scores={r.get('team_id'):r.get('score') for r in m.get('results',[])}
    games.append(dict(id=m['id'],tour=tid,date=m['begin_at'],status=m['status'],
        ids=ids,bo=m['number_of_games'],winner=m.get('winner_id'),
        scores=[scores.get(i) for i in ids] if m['status']=='finished' else [],
        round=m['name'].split(': ')[0] if ': ' in m['name'] else ''))


def save(stamp):
    games[:] = [m for m in games if m['status']!='not_started' or datetime.fromisoformat(m['date'].replace('Z','+00:00'))>=datetime.fromisoformat(stamp)]
    for k,t in teams.items():
        if (dest/'logos'/f'{k}.webp').is_file():t['logo']=f'logos/{k}.webp'
    for tid in list(tours):
        if not any(m['tour']==tid for m in games):del tours[tid]
    data=dict(updated=stamp,teams=teams,tours=tours,matches=games)
    path=dest/'snapshot.js'
    tmp=path.with_suffix('.tmp')
    tmp.write_text('const data = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n')
    tmp.replace(path)
    print(len(games),'matches,',len(tours),'tournaments')

if __name__=='__main__':
    token=next((l.partition('=')[2].strip() for l in (root/'.env').read_text().splitlines() if l.startswith('PANDASCORE_TOKEN=')), '')
    if not re.fullmatch('[A-Za-z0-9._-]+',token):raise SystemExit('Проверьте PANDASCORE_TOKEN в .env')
    for g in ['csgo','lol','valorant','dota2']:
        for mode in ['running','upcoming','past']:
            req=Request(f'https://api.pandascore.co/{g}/matches/{mode}?per_page=16',headers={'Authorization':'Bearer '+token})
            with urlopen(req,timeout=25) as f: results=json.load(f)
            for m in results:
                if len(m['opponents'])!=2:continue
                if any(v['id']==m['id'] for v in games):continue
                tid=tournament(m['tournament'],g,m['league'],m['serie'],'get_matches')
                add(m,tid,[team(i['opponent']) for i in m['opponents']])
    if not games:raise SystemExit('Пустой ответ, предыдущий снимок сохранён')
    save(datetime.now(timezone.utc).isoformat())
