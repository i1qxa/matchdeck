'use strict'
const $ = s => document.querySelector(s)
const {matches, teams, tours, updated} = data
const paths = {
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 star:'<path d="m12 2 3.1 6.5 7.1 1-5.1 5 1.2 7.1-6.3-3.4-6.3 3.4 1.2-7.1-5.1-5 7.1-1Z"/>',
 next:'<path d="m9 6 6 6-6 6"/>',prev:'<path d="m15 6-6 6 6 6"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 all:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 dota2:'<path stroke="none" fill="#ff644b" fill-rule="evenodd" d="M1 2 6 1l3 .7L22 1l1 19-2 3-14-.6-5 .6-1-11Zm3 2 2 5 11 11 4 1-1-4L9 5Zm9 1 6 5V5ZM5 13v6l6-1Z"/>',
 valorant:'<path stroke="none" fill="#ff465b" d="M1 3 15 20H8L1 12Zm22 0v9l-3 4h-7Z"/>',
 lol:'<circle stroke="#c59646" cx="12" cy="12" r="9"/><path stroke="none" fill="#e5bb6d" d="M5 1h8l-1.7 2v16H19l-2 4H5l1.6-2V3Z"/>',
 csgo:'<path fill="#ffad42" stroke="none" d="M1 4h22v16H1z"/><path stroke="#16181d" stroke-width="1.8" d="M10 9H6v6h4m3-6h5v3h-5v3h5"/>',
 trophy:'<path d="M6 3h12v6a6 6 0 0 1-12 0Zm0 2H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 3v5m-5 1h10"/>'
}
const icon = k => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>'
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const games = {all:'Все игры',csgo:'CS2',dota2:'Dota 2',lol:'LoL',valorant:'Valorant'}
const states = {all:'Все',running:'Live',not_started:'Расписание',finished:'Результаты'}
const tabs = {matches:'Матчи',tours:'Турниры',teams:'Команды',saved:'Избранное'}
const fmt = (s,opts) => new Date(s).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',...opts}).replace(/ г\.$/,'').replaceAll('.','')
const day = (s,year=false) => fmt(s,{day:'numeric',month:'short',...(year?{year:'numeric'}:{})})
const time = s => fmt(s,{hour:'2-digit',minute:'2-digit'})
const stage = t => ({Playoffs:'Плей-офф','Group Stage':'Групповой этап','Regular Season':'Регулярный сезон'}[t.stage] || esc(t.stage).replace(/^Group /,'Группа '))
const tourDates = t => t.start && t.end ? day(t.start)+' — '+day(t.end,true) : t.start ? day(t.start,true) : 'Дата уточняется'
const title = t => esc(t.name.trim())
const names = m => m.ids.map(k=>teams[k].name).join(' — ')
const byDate = (a,b) => Date.parse(a.date)-Date.parse(b.date)
const featureIDs = [22557,22556,22643,22612]
const highlights = [1868378,1847966,1871179,1864372,1853478,1872321,1711021,1871180,1864371]
const tourList = Object.values(tours).filter(t=>matches.some(m=>m.tour===t.id))
const rank = (id,order) => order.includes(id)?order.indexOf(id):order.length
tourList.sort((a,b)=>rank(a.id,featureIDs)-rank(b.id,featureIDs)||Date.parse(b.start)-Date.parse(a.start))
const features = tourList.slice(0,4)
let saved = new Set()
try { saved = new Set(JSON.parse(localStorage.getItem('md:saved')||'[]')) } catch {}
let page='matches', game='all', statusFilter='all', tournament=null, limit=12, slide=0
const input = $('input'), modal = $('dialog')
$('#glass').innerHTML=$('[data-search]').innerHTML=icon('search')
$('.stamp').innerHTML=icon('clock')+'<span>Демо · '+day(updated)+', '+time(updated)+' МСК</span>'

function hero(){
 const t=features[slide]
 const season=esc(t.season).replace(/^Season /,'Сезон ').replace(/ 20\d\d$/,'')
 $('#hero').innerHTML=`<div class="art" style="--hue:${[0,49,-54,160][slide]}deg"></div>
   <div class="copy"><div class="eyebrow">${icon(t.game)}${t.game==='lol'?'League of Legends':games[t.game]}<i></i>${season}</div>
   <h2 class="${t.name.length>17?'long':''}">${title(t)}</h2>
   <div class="dates">${icon('calendar')}${tourDates(t)}<i></i>${stage(t)}</div>
   <button class="primary" data-tour="${t.id}">Матчи турнира ${icon('arrow')}</button></div>
   <div class="slides"><div class="dots">${features.map((v,i)=>`<button data-slide="${i}" aria-label="${title(v)}" aria-pressed="${i===slide}"></button>`).join('')}</div>
   <button class="icon" aria-label="Предыдущий турнир" data-step="-1">${icon('prev')}</button><button class="icon" aria-label="Следующий турнир" data-step="1">${icon('next')}</button></div>`
}
const logo = id => {
 const t=teams[id]
 return `<span class="logo"><b>${esc(t.short.slice(0,3))}</b>${t.logo?`<img src="${esc(t.logo)}" alt="">`:''}</span>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.logo img'))e.target.remove()},true)
function star(m){
 const yes=saved.has(m.id)
 return `<button class="icon star" data-save="${m.id}" aria-label="${yes?'Убрать из избранного':'В избранное'} · ${esc(names(m))}" aria-pressed="${yes}">${icon('star')}</button>`
}
function faceoff(m,links=false){
 const side=i=>links?`<button class="team teamLink" data-team="${m.ids[i]}" data-event="${m.tour}">${logo(m.ids[i])}<strong>${esc(teams[m.ids[i]].name)} ${icon("next")}</strong></button>`:`<span class="team">${logo(m.ids[i])}<strong>${esc(teams[m.ids[i]].name)}</strong></span>`
 let score = m.status==='finished' ? m.scores.map((n,i)=>`<b class="${m.winner===m.ids[i]?'won':''}">${n??'–'}</b>`).join('<em>:</em>') : m.status==='running'?'<span class="vs">VS</span>':time(m.date)
 return `<span class="versus">${side(0)}<span class="middle"><span class="score">${score}</span><small>BO${m.bo}</small></span>${side(1)}</span>`
}
function card(m){
 const t=tours[m.tour]
 const label = {running:'Live',finished:'Завершён',not_started:'По расписанию'}[m.status]
 return `<article><button class="card" data-match="${m.id}">
 <span class="cardtop">${icon(t.game)}<span>${title(t)}</span></span>
 ${faceoff(m)}
 <span class="cardfoot"><span class="${m.status}">${label}</span><span>${day(m.date)}${m.status==='not_started'?'':', '+time(m.date)}</span></span>
 </button>${star(m)}</article>`
}
function tourCard(t){
 return `<button class="tour card" data-tour="${t.id}"><span class="cardtop">${icon(t.game)}${games[t.game]} · ${stage(t)}</span>
 <strong>${title(t)}</strong><span>${esc(t.season)}</span><span class="cardfoot">${tourDates(t)}${icon('arrow')}</span></button>`
}
const query = () => input.value.trim().toLowerCase()
const tourText=t=>[t.name,t.season,t.stage,games[t.game]].join(' ').toLowerCase()
function filtered(){
 return matches.filter(m=>{
 const t=tours[m.tour]
 return (page!=='saved'||saved.has(m.id))&&(!tournament||m.tour===tournament)&&(game==='all'||t.game===game)
 &&(statusFilter==='all'||m.status===statusFilter)&&(!query()||[tourText(t),names(m),...m.ids.map(k=>teams[k].short)].join(' ').toLowerCase().includes(query()))
 }).sort((a,b)=>{
 if(tournament)return byDate(a,b)
 if(statusFilter==='all'){
 const priority=rank(a.id,highlights)-rank(b.id,highlights)
 if(priority)return priority
 }
 const order=['running','not_started','finished']
 return order.indexOf(a.status)-order.indexOf(b.status)||(a.status==='finished'?-1:1)*byDate(a,b)
 })
}
function render(){
 if(renderProfile())return
 const isTour=page==='tours'
 $('#hero').hidden=page!=='matches'||!!tournament||!!query()
 $('.heading h1').textContent=tabs[page]
 $('#count').textContent=matches.filter(m=>saved.has(m.id)).length||''
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===page?'page':'false'))
 $('#games').innerHTML=Object.entries(games).map(([k,v])=>`<button data-game="${k}" aria-pressed="${game===k}">${icon(k)}${v}</button>`).join('')
 $('#games').hidden=!!tournament
 $('#status').hidden=isTour
 $('#status').innerHTML=Object.entries(states).map(([k,v])=>`<button data-status="${k}" aria-pressed="${statusFilter===k}">${k==='running'?'<b></b>':''}${v}</button>`).join('')
 if(page==='teams')return directory()
 const items=filtered()
 const list=isTour?tourList.filter(t=>items.some(m=>t.id===m.tour)):items
 const t=tours[tournament]
 $('#selection').innerHTML=t?`<button class="chip" data-reset>${icon(t.game)}${title(t)} · ${esc(t.season)} · ${stage(t)} ${icon('close')}</button>`:''
 if(t)$('#selection').innerHTML+=eventPanel(t)
 if(query() && page==='matches' && !t){
  $('#selection').innerHTML=quickSearch()
  if(!list.length && $('#selection').childElementCount)$('#grid').hidden=true
 }
 const empty=page==='saved'&&!matches.some(m=>saved.has(m.id))
 $('#grid').innerHTML=list.length?list.slice(0,limit).map(isTour?tourCard:card).join(''):`<div class="empty">${icon(empty?'star':'search')}<h2>${empty?'Здесь будут избранные матчи':'Ничего не найдено'}</h2><p>${empty?'Нажмите на звезду в карточке матча, чтобы сохранить его на этом устройстве.':'Попробуйте другую игру, команду или статус матча.'}</p><button class="primary" ${empty?'data-tab="matches"':'data-clear'}>${empty?'К матчам':'Сбросить фильтры'}</button></div>`
 $('#more').hidden=list.length<=limit||$('#grid').hidden
 $('#more').textContent='Показать ещё · '+Math.max(0,list.length-limit)
}
function show(content){
 $('#inside').innerHTML=`<button class="icon close" aria-label="Закрыть" data-close>${icon('close')}</button>`+content
 if(!modal.open)modal.showModal()
}
function detail(m){
 modal.dataset.match=m.id
 const t=tours[m.tour]
 const row=(k,v)=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`
 show(`<div class="eyebrow">${icon(t.game)}${games[t.game]}</div><h2 id="dialogTitle">${title(t)}</h2><p>${esc(t.season)}</p>
 ${faceoff(m,true)}
 ${row('Дата',day(m.date,true)+', '+time(m.date)+' МСК')}
 ${row('Стадия',stage(t))}
 ${m.round?row('Раунд',esc(m.round)):''}
 ${row('Формат',m.bo%2===0?'BO'+m.bo:'До '+(Math.floor(m.bo/2)+1)+' '+(m.bo===1?'победы':'побед'))}
 ${m.winner?row('Победитель',esc(teams[m.winner]?.name)):row('Статус при обновлении',m.status==='running'?'В игре':m.status==='finished'?'Завершён':'В расписании')}
 <div class="actions"><button class="primary" data-tour="${t.id}">Матчи турнира ${icon('arrow')}</button>${star(m)}</div>`)
}
function info(){
 delete modal.dataset.match
 show(`<div class="eyebrow">${icon('clock')} PandaScore</div><h2 id="dialogTitle">О демо</h2>
 <p>Снимок данных на ${day(updated,true)}, ${time(updated)} МСК. Статус Live означает, что матч шёл в момент выгрузки. Автоматического обновления нет.</p>
 <p>В подборке ${matches.length} матчей. Для каждого турнира показана часть встреч и заявок. В профилях собраны доступные на момент выгрузки данные. История матчей неполная. Время московское. Избранное хранится в этом браузере.</p>
 <a href="https://developers.pandascore.co/docs/getting-started" target="_blank" rel="noopener">Документация PandaScore ↗</a>`)
}
function clear(){
 leaveProfile()
 statusFilter='all'
 game='all'
 input.value=''
 tournament=null
 limit=12
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button)return
 const d=button.dataset
 if('slide'in d||'step'in d){
 slide='slide'in d?+d.slide:(slide+features.length+Number(d.step))%features.length
 hero()
 return
 }
 if(profileAction(d,button))return
 if('match'in d)return detail(matches.find(m=>m.id===+d.match))
 if('info'in d)return info()
 if('close'in d)return modal.close()
 if('search'in d){
 $('.head').classList.toggle('searching')
 if($('.head').classList.contains('searching'))input.focus()
 else {input.value='';render()}
 return
 }
 if('save'in d){
 const id=+d.save
 if(saved.has(id))saved.delete(id)
 else saved.add(id)
 try{localStorage.setItem('md:saved',JSON.stringify([...saved]))}catch{}
 if(modal.open)detail(matches.find(m=>m.id===id))
 render()
 return
 }
 limit=button.id==='more'?limit+12:12
 if('tab'in d||'tour'in d||'reset'in d||'clear'in d){
 clear()
 if(modal.open)modal.close()
 $('.head').classList.remove('searching')
 if(d.tab){page=d.tab; mode='teams'; if(page==='teams')history.replaceState(null,'','#teams')}
 if(d.tour){page='matches';tournament=+d.tour}
 window.scrollTo(0,0)
 }
 if(d.game)game=d.game
 if(d.status)statusFilter=d.status
 render()
 if(d.game && $('#games').scrollWidth>$('#games').clientWidth)$('#games [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
})
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()})
input.addEventListener('input',()=>{
 if(!$('#profile').hidden){leaveProfile();page='matches';game='all';tournament=null;statusFilter='all'}
 if(query() && tournament)tournament=null
 limit=12
 render()
})
document.addEventListener('keydown',e=>{
 if(modal.open)return
 if(e.key==='/'&&e.target!==input){
 e.preventDefault()
 $('.head').classList.add('searching')
 input.focus()
 }
 if(e.key==='Escape'){
 input.value=''
 input.blur()
 $('.head').classList.remove('searching')
 render()
 }
})
const {clubs, players, events, historyGames} = profiles
const regions = new Intl.DisplayNames('ru',{type:'region'})
const languages = {lol:'League of Legends',dota2:'Dota 2',valorant:'Valorant',csgo:'Counter-Strike 2'}
const roleName = p => esc((p.game==='dota2' && {1:'Керри',2:'Мид',3:'Офлейн',4:'Саппорт',5:'Полная поддержка'}[p.role]) ||
 ({top:'Верхняя линия',jun:'Лес',jungle:'Лес',mid:'Средняя линия',adc:'Стрелок',sup:'Поддержка',support:'Поддержка',bot:'Нижняя линия'}[p.role]) || p.role)
const place = code => /^[A-Z]{2}$/.test(code)?esc(regions.of(code)):''
const meta = (...values) => values.filter(Boolean).join(' · ')
const members = ids => (ids||[]).map(id=>players[id]).filter(Boolean)
const teamText = c=>[teams[c.id].name,teams[c.id].short,c.country,place(c.country),languages[c.game]].join(' ').toLowerCase()
const playerText = p=>[p.nick,p.full,place(p.country),roleName(p),teams[p.team]?.name].join(' ').toLowerCase()
const order=[1647,137073,...highlights.flatMap(id=>matches.find(m=>m.id===id)?.ids||[])]
const orderedClubs=Object.values(clubs).sort((a,b)=>rank(a.id,order)-rank(b.id,order)||teams[a.id].name.localeCompare(teams[b.id].name))
const orderedPlayers=[...new Set([...orderedClubs.flatMap(c=>members(c.current)),...Object.values(players)])]
let mode='teams', eventView='matches'
function portrait(p){
 return `<span class="portrait"><b>${esc(p.nick.slice(0,2).toUpperCase())}</b>${p.photo?`<img loading="lazy" alt="" src="${esc(p.photo)}">`:''}</span>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.portrait img'))e.target.remove()},true)
function playerCard(p){
 return `<button data-player="${p.id}" class="person">${portrait(p)}<span class="bio"><strong>${esc(p.nick)}</strong><small>${meta(roleName(p),place(p.country))||games[p.game]}</small></span>${icon('next')}</button>`
}
function teamCard(c){
 return `<button data-team="${c.id}" class="person">${logo(c.id)}<span class="bio"><strong>${esc(teams[c.id].name)}</strong><small>${meta(games[c.game],place(c.country))}</small></span>${icon('next')}</button>`
}
function findProfiles(isPlayer){
 const list=isPlayer?orderedPlayers:orderedClubs
 return list.filter(v=>(game==='all'||game===v.game)&&(!query()||(isPlayer?playerText(v):teamText(v)).includes(query())))
}
function directory(){
 const isPlayer=mode==='players'
 const list=findProfiles(isPlayer)
 $('.heading h1').textContent=isPlayer?'Игроки':'Команды'
 $('#status').innerHTML=`<button data-mode="teams" aria-pressed="${!isPlayer}">Команды</button><button data-mode="players" aria-pressed="${isPlayer}">Игроки</button>`
 $('#selection').innerHTML=''
 $('#grid').innerHTML=list.slice(0,limit).map(isPlayer?playerCard:teamCard).join('')||`<div class="empty"><h2>Ничего не найдено</h2><p>Проверьте имя или выберите другую дисциплину.</p><button class="primary" data-clear>Сбросить фильтры</button></div>`
 $('#more').hidden=list.length<=limit
 $('#more').textContent='Показать ещё · '+(list.length-limit)
}
function quickSearch(){
 const people=findProfiles(true).filter(p=>[p.nick,p.full].join(' ').toLowerCase().includes(query()))
 const found=[...findProfiles(false).slice(0,3).map(teamCard),...people.slice(0,3).map(playerCard)]
 return found.length?`<div class="quick">${found.join('')}</div>`:''
}
function eventPanel(t){
 const info=events[t.id]
 if(!info)return ''
 const options={matches:'Матчи'}
 if(Object.keys(info.rosters).length)options.squads='Составы'
 if(info.table?.length)options.table='Таблица'
 if(info.bracket?.length)options.bracket='Сетка'
 if(!options[eventView])eventView='matches'
 const extra=eventView!=='matches'
 $('#grid').hidden=extra
 $('#filters').hidden=extra
 const buttons=Object.entries(options).map(([k,v])=>`<button data-view="${k}" aria-pressed="${eventView===k}">${v}</button>`).join('')
 let panel=''
 if(eventView==='squads')panel=Object.keys(info.rosters).map(id=>`<button class="person" data-team="${id}" data-event="${t.id}">${logo(id)}<span class="bio"><strong>${esc(teams[id].name)}</strong><small>В заявке · ${info.rosters[id].length}</small></span>${icon('next')}</button>`).join('')
 if(eventView==='table')panel=info.table.map(r=>{
  const label='<b>'+esc(r.rank)+'</b><span>'+esc(r.team)+'</span><small>'+esc(r.stats)+'</small>'
  return clubs[r.id]?`<button class="line" data-team="${r.id}" data-event="${t.id}">${label}${icon('next')}</button>`: '<div class="line">'+label+'</div>'
 }).join('')
 if(eventView==='bracket')panel=info.bracket.map(r=>`<div class="line"><small>${esc(r.round)}</small><span>${esc(r.name)}</span><b>${esc(r.result)}</b></div>`).join('')
 return `<div class="switch">${buttons}</div>${eventView==="squads"?'<p class="note">Заявки команд из подборки матчей</p>':""}<div class="eventList ${eventView}">${panel}</div>`
}
function profileAction(d,button){
 if(d.view){eventView=d.view;render();return true}
 if(d.mode){if(location.hash)history.replaceState(null,'','#'+d.mode);mode=d.mode;limit=12;render();return true}
 if(d.roster){
  const current=d.roster==='now'
  history.replaceState({...history.state,roster:d.roster},'')
  document.querySelectorAll('[data-roster]').forEach(b=>b.setAttribute('aria-pressed',b===button))
  $('#current').hidden=!current
  $('#squad').hidden=current
  return true
 }
 if('back'in d){
  if(history.state?.profile)history.back()
  else {clear();page='teams';render();window.scrollTo(0,0)}
  return true
 }
 if(!d.team&&!d.player)return false
 const route=d.player?'player/'+d.player:'team/'+d.team+(d.event?'/'+d.event:'')
 const oldMatch=modal.open?modal.dataset.match:null
 history.replaceState({...history.state,oldMatch,y:window.scrollY,q:input.value},'')
 history.pushState({profile:true},'','#'+route)
 if(modal.open)modal.close()
 input.value=''
 $('.head').classList.remove('searching')
 render()
 window.scrollTo(0,0)
 return true
}
function leaveProfile(){
 if(location.hash||history.state?.oldMatch)history.replaceState(null,'',location.pathname+location.search)
 eventView='matches'
}
window.addEventListener('popstate',()=>{
 if(modal.open)modal.close()
 input.value=history.state?.q||''
 render()
 window.scrollTo(0,history.state?.y||0)
 const m=matches.find(m=>m.id===Number(history.state?.oldMatch))
 if(m)detail(m)
})
function panel(title,html){
 return `<section class="block"><h2>${title}</h2>${html}</section>`
}
function matchList(list){
 return list.map(m=>`<button class="result" data-match="${m.id}"><span><small>${day(m.date,true)} · ${title(tours[m.tour])}</small><strong>${esc(names(m))}</strong></span><b>${m.status==='finished'?m.scores.join(' : '):m.status==='running'?'Live':time(m.date)}</b>${icon('next')}</button>`).join('')
}
function historyList(list){
 return list.map(id=>historyGames[id]).filter(Boolean).map(m=>`<div class="result"><span><small>${day(m.date,true)} · ${esc(m.league)}</small><strong>${esc(m.names)}</strong></span><b>${esc(m.score)}</b></div>`).join('')
}
function cover(item,heading,sub,art,fields){
 return `<div class="cover">${art}<div><div class="eyebrow">${icon(item.game)}${languages[item.game]}</div><h1>${heading}</h1><div class="sub">${sub}</div>
 <div class="facts">${fields.filter(f=>f[1]).map(([key,value])=>`<span><small>${key}</small>${value}</span>`).join('')}</div></div></div>`
}
function emptyNote(text){return `<div class="note">${text}</div>`}
function clubPage(c,event){
 const t=teams[c.id]
 const played=matches.filter(m=>m.ids.includes(c.id)).sort(byDate)
 const stages=[...new Set(played.map(m=>m.tour).concat(Object.keys(events).filter(e=>events[e].rosters[c.id]).map(Number)))]
 const preferCurrent=history.state?.roster?history.state.roster==='now':!event && !!c.current.length
 if(!event)event=stages.find(id=>events[id]?.rosters[c.id])
 const specific=events[event]?.rosters[c.id]
 const top=cover(c,esc(t.name),esc(t.short),logo(c.id),[['Страна',place(c.country)],['В составе',c.current.length||null],['Турниры в демо',stages.length]])
 const now=members(c.current).map(playerCard).join('')||emptyNote('PandaScore пока не указал текущий состав.')
 const squad=specific?.length?`<div class="switch"><button data-roster="event" aria-pressed="${!preferCurrent}">На турнире</button><button data-roster="now" aria-pressed="${preferCurrent}">Сейчас</button></div><div id="squad" ${preferCurrent?"hidden":""}><p>${title(tours[event])} · ${esc(tours[event].season)}</p>${members(specific).map(playerCard).join('')}</div>`:''
 const roster=panel('Состав команды',squad+`<div id="current" ${squad&&!preferCurrent?'hidden':''}>${now}</div>`)
 const future=matchList(played.filter(m=>m.status!=='finished'))
 const results=historyList(c.history)||matchList(played.filter(m=>m.status==='finished').reverse())
 const ts=stages.map(id=>`<button class="result" data-tour="${id}">${icon('trophy')}<span><strong>${title(tours[id])}</strong><small>${esc(tours[id].season)} · ${stage(tours[id])}</small></span>${icon('next')}</button>`).join('')
 return top+`<div class="columns"><div>${roster}</div><div>${future?panel('Расписание',future):''}${panel('История матчей',results||emptyNote('В подборке пока нет завершённых матчей команды.'))}${panel('Турниры',ts)}</div></div>`
}
function playerPage(p){
 const top=cover(p,esc(p.nick),esc(p.full),portrait(p),[['Страна',place(p.country)],['Возраст',p.age],['Роль',roleName(p)]])
 const club=clubs[p.team]
 const current=club?teamCard(club):emptyNote(esc(p.clubName)||'Текущая команда не указана в подборке.')
 const teammates=club?members(club.current).filter(v=>v.id!==p.id).map(playerCard).join(''):''
 const played=matches.filter(m=>p.matches.includes(m.id)).sort((a,b)=>byDate(b,a))
 const additional=p.history.filter(id=>!p.matches.includes(id)).map(id=>({id,date:historyGames[id].date,extra:true}))
 const results=[...played,...additional].sort((a,b)=>byDate(b,a)).map(m=>m.extra?historyList([m.id]):matchList([m])).join('')
 const eventsPlayed=Object.entries(events).flatMap(([id,e])=>Object.keys(e.rosters).filter(k=>e.rosters[k].includes(p.id)).map(k=>`<button class="result" data-team="${k}" data-event="${id}"><span><strong>${title(tours[id])} · ${esc(tours[id].season)}</strong><small>${esc(teams[k].name)} · ${stage(tours[id])}</small></span>${icon('next')}</button>`)).join('')
 return top+`<div class="columns playerColumns"><div>${panel('Текущая команда',current)}${teammates?panel('Партнёры по команде',teammates):''}</div><div>${panel('История матчей',results||emptyNote('В подборке нет подтверждённых матчей игрока.'))}${eventsPlayed?panel('Заявки на турниры',eventsPlayed):''}</div></div>`
}
function renderProfile(){
 if(location.hash==='#teams'||location.hash==='#players'){
  page='teams'
  mode=location.hash.slice(1)
 }
 const route=location.hash.match(/^#(team|player)\/(\d+)(?:\/(\d+))?$/)
 const item=route&&(route[1]==='team'?clubs:players)[route[2]]
 $('#profile').hidden=!item
 for(const el of document.querySelectorAll('main > :not(#profile)'))el.hidden=!!item
 if(!item){
  $('#profile').replaceChildren()
  document.title='Matchdeck — киберспортивные матчи и турниры'
  return false
 }
 document.title=(item.nick||teams[item.id].name)+' · '+games[item.game]+' · Matchdeck'
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab==='teams'?'page':'false'))
 $('#profile').innerHTML=`<button data-back>${icon('prev')}${history.state?.profile?'Назад':'Все команды'}</button>`+(route[1]==='team'?clubPage(item,+route[3]):playerPage(item))
 return true
}
hero()
render()
