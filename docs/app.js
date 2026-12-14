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
const tabs = {matches:'Матчи',tours:'Турниры',saved:'Избранное'}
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
function faceoff(m){
 const side=i=>`<span class="team">${logo(m.ids[i])}<strong>${esc(teams[m.ids[i]].name)}</strong></span>`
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
 const isTour=page==='tours'
 $('#hero').hidden=page!=='matches'||!!tournament||!!query()
 $('h1').textContent=tabs[page]
 $('#count').textContent=matches.filter(m=>saved.has(m.id)).length||''
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===page?'page':'false'))
 $('#games').innerHTML=Object.entries(games).map(([k,v])=>`<button data-game="${k}" aria-pressed="${game===k}">${icon(k)}${v}</button>`).join('')
 $('#games').hidden=!!tournament
 $('#status').hidden=isTour
 $('#status').innerHTML=Object.entries(states).map(([k,v])=>`<button data-status="${k}" aria-pressed="${statusFilter===k}">${k==='running'?'<b></b>':''}${v}</button>`).join('')
 const items=filtered()
 const list=isTour?tourList.filter(t=>items.some(m=>t.id===m.tour)):items
 const t=tours[tournament]
 $('#selection').innerHTML=t?`<button class="chip" data-reset>${icon(t.game)}${title(t)} · ${esc(t.season)} · ${stage(t)} ${icon('close')}</button>`:''
 const empty=page==='saved'&&!matches.some(m=>saved.has(m.id))
 $('#grid').innerHTML=list.length?list.slice(0,limit).map(isTour?tourCard:card).join(''):`<div class="empty">${icon(empty?'star':'search')}<h2>${empty?'Здесь будут избранные матчи':'Ничего не найдено'}</h2><p>${empty?'Нажмите на звезду в карточке матча, чтобы сохранить его на этом устройстве.':'Попробуйте другую игру, команду или статус матча.'}</p><button class="primary" ${empty?'data-tab="matches"':'data-clear'}>${empty?'К матчам':'Сбросить фильтры'}</button></div>`
 $('#more').hidden=list.length<=limit
 $('#more').textContent='Показать ещё · '+Math.max(0,list.length-limit)
}
function show(content){
 $('#inside').innerHTML=`<button class="icon close" aria-label="Закрыть" data-close>${icon('close')}</button>`+content
 if(!modal.open)modal.showModal()
}
function detail(m){
 const t=tours[m.tour]
 const row=(k,v)=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`
 show(`<div class="eyebrow">${icon(t.game)}${games[t.game]}</div><h2 id="dialogTitle">${title(t)}</h2><p>${esc(t.season)}</p>
 ${faceoff(m)}
 ${row('Дата',day(m.date,true)+', '+time(m.date)+' МСК')}
 ${row('Стадия',stage(t))}
 ${m.round?row('Раунд',esc(m.round)):''}
 ${row('Формат',m.bo%2===0?'BO'+m.bo:'До '+(Math.floor(m.bo/2)+1)+' '+(m.bo===1?'победы':'побед'))}
 ${m.winner?row('Победитель',esc(teams[m.winner]?.name)):row('Статус при обновлении',m.status==='running'?'В игре':m.status==='finished'?'Завершён':'В расписании')}
 <div class="actions"><button class="primary" data-tour="${t.id}">Матчи турнира ${icon('arrow')}</button>${star(m)}</div>`)
}
function info(){
 show(`<div class="eyebrow">${icon('clock')} PandaScore</div><h2 id="dialogTitle">О демо</h2>
 <p>Снимок данных на ${day(updated,true)}, ${time(updated)} МСК. Статус Live означает, что матч шёл в момент выгрузки. Автоматического обновления нет.</p>
 <p>В подборке ${matches.length} матчей. Для каждого турнира показана часть встреч. Время московское. Избранное хранится в этом браузере.</p>
 <a href="https://developers.pandascore.co/docs/getting-started" target="_blank" rel="noopener">Документация PandaScore ↗</a>`)
}
function clear(){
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
 if(d.tab)page=d.tab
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
hero()
render()
