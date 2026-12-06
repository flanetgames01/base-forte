import {catalog,byId,presets,defaultItem} from './catalog.js';
import {empty,weekday,startSession,currentItem,secondsLeft,toggleTimer,clearRest,finishSession,recordSet,validItem,adjustRest,reviewSession,resumeSession,discardSession,undoSet,editResult,deleteWorkout,restoreWorkout,normalize,previousResult,exerciseProgress} from './model.js';

const key='base-forte-v1';
const app=document.querySelector('#app');
const days=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const clock=seconds=>[Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
const formatDate=date=>date.split('-').reverse().join('/');
let selectedDay=weekday(),category='Todos',equipment='',level='',query='',favoritesOnly=false,historyPeriod='all',progressExercise='',progressMetric='reps',noticeTimer,audio;
let state=read();
function read(){
 try{return normalize(JSON.parse(localStorage.getItem(key)))||empty()}
 catch{return empty()}
}
function notify(message){
 const status=document.querySelector('#status');
 status.textContent=message;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>status.textContent='',3600);
}
function save(next,rerender=true){
 state=next;
 try{localStorage.setItem(key,JSON.stringify({...state,active:state.active?.test?null:state.active}))}catch{notify('O navegador não conseguiu salvar neste dispositivo.');}
 if(rerender)render();
}
const plan=()=>state.plans[selectedDay]||{title:'Meu treino',items:[],rest:false};
const button=(text,action,value='',style='secondary')=>
 `<button type="button" class="${style}" data-action="${action}" data-value="${esc(value)}">${text}</button>`;
const link=(text,target,style='secondary')=>`<a class="${style}" href="#${target}">${text}</a>`;
const heading=(title)=>`<h1>${title}</h1>`;
const photo=(id,model=state.model)=>`./media/${id}-${model}.webp`;
function player(id,live=false){
 return `<video class="player" data-video="${id}-${state.model}" controls playsinline muted ${state.settings.loop?'loop':''}
 ${live&&state.settings.autoplay?'autoplay':''} preload="metadata"
 aria-label="Demonstração em vídeo de ${esc(byId[id].name)}" poster="${photo(id)}"
 src="./media/${id}-${state.model}.mp4"></video>`;
}
const goal=item=>`${item.sets} × ${item.mode==='time'?clock(item.amount):item.amount+' rep.'}`;
const configured=id=>({...defaultItem(id),rest:id==='sled'?75:state.settings.rest});
const plannedSeconds=items=>items.reduce((sum,item,i)=>sum+(item.mode==='time'?item.sets*item.amount:0)+item.rest*(item.sets-(i===items.length-1?1:0)),0);
function week(){
 return `<div class="week" aria-label="Dia da semana">${days.map((day,i)=>
 `<button data-action="day" data-value="${i}" aria-pressed="${i===selectedDay}">${day}</button>`).join('')}</div>`;
}
function home(){
 const p=plan(),ready=p.items.length&&!p.rest;
 const start=state.active?link(state.active.test?'Continuar teste':'Continuar treino','sessao','primary'):
  ready?button(state.settings.test?'Iniciar em modo teste':'Iniciar treino','start','','primary'):link('Montar treino','agenda','primary');
 return `<div class="home-view">${heading('Hoje')}${week()}
 <section class="hero today-card"><div><span class="eyebrow">Treino do dia</span>
 <h2>${esc(p.rest?'Dia de descanso':ready?p.title:'Monte seu treino')}</h2>
 ${ready?`<p>${p.items.length} exercícios · ${p.items.reduce((sum,item)=>sum+item.sets,0)} séries</p>`:''}
 ${start}</div></section>
 ${ready?`<section class="today-queue"><h2>Fila de hoje</h2>
 ${p.items.slice(0,3).map(item=>`<a href="#exercicio/${item.id}" class="queue-row">
 <img src="${photo(item.id)}" alt=""><div><strong>${byId[item.id].name}</strong><small>${goal(item)}</small></div><span aria-hidden="true">›</span></a>`).join('')}
 ${link(p.items.length>3?'+ '+(p.items.length-3)+' exercícios · Ver treino completo':'Ver treino completo','agenda','back')}</section>`:''}
 <div class="actions home-actions">${link('Editar plano','agenda')}${button('Modo teste','quick-test')}</div></div>`;
}
function libraryRows(){
 const norm=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const term=norm(query.trim());
 const available=catalog.filter(e=>(category==='Todos'||e.type===category||category==='Trenó'&&e.equipment.includes('Trenó'))
  &&(!favoritesOnly||state.favorites.includes(e.id))&&(!equipment||e.equipment===equipment)&&(!level||e.level===level)
  &&norm([e.name,e.equipment,...e.muscles].join(' ')).includes(term));
 return available.length?available.map(e=>`<article class="exercise-card">
 <a href="#exercicio/${e.id}"><img src="${photo(e.id)}" loading="lazy" alt=""><div><small>${e.type} · ${esc(e.equipment)}</small><h3>${e.name}</h3>
 <p>${e.muscles.join(' · ')}</p></div></a>${favoriteButton(e.id)}</article>`).join(''):
 '<p class="empty">Nenhum exercício encontrado.</p>';
}
function favoriteButton(id){
 const active=state.favorites.includes(id);
 return `<button class="favorite-button" data-action="favorite" data-value="${id}" aria-pressed="${active}"
 aria-label="${active?'Remover favorito':'Favoritar'}: ${esc(byId[id].name)}"><span aria-hidden="true">${active?'★':'☆'}</span></button>`;
}
function options(values,selected,label){
 return `<option value="">${label}</option>`+values.map(value=>`<option ${value===selected?'selected':''}>${esc(value)}</option>`).join('');
}
function library(){
 return `${link('‹ Meu plano','agenda','back')}${heading('Biblioteca')}<label class="search"><span>Buscar exercício ou músculo</span><input id="search" type="search" value="${esc(query)}" placeholder="Ex.: peitoral, halteres, trenó"></label>
 <div class="chips" aria-label="Modalidades">${['Todos','Calistenia','Academia','Condicionamento','Trenó'].map(name=>
 `<button data-action="filter" data-value="${name}" aria-pressed="${name===category}">${name}</button>`).join('')}</div>
 <div class="library-tools"><button class="secondary" data-action="favorites-only" aria-pressed="${favoritesOnly}">Favoritos</button>
 <details id="library-filters" ${equipment||level?'open':''}><summary>Filtros <span id="filter-count">${Number(!!equipment)+Number(!!level)||''}</span></summary>
 <div class="actions"><label class="search"><span>Equipamento</span><select id="equipment">${options([...new Set(catalog.map(e=>e.equipment))],equipment,'Todos')}</select></label>
 <label class="search"><span>Nível</span><select id="level">${options([...new Set(catalog.map(e=>e.level))],level,'Todos')}</select></label></div>
 </details></div><div id="library-results" class="exercise-grid">${libraryRows()}</div>`;
}
function exerciseView(e){
 const cues=e.cue.split(/(?<=[.!?])\s+/);
 return `${link('‹ Biblioteca','biblioteca','back')}<div class="title-row">${heading(e.name)}${favoriteButton(e.id)}</div>
 <div class="chips" aria-label="Modelo da demonstração">${['female','male'].map(model=>
 `<button data-action="model" data-value="${model}" aria-pressed="${state.model===model}">${model==='female'?'Feminino':'Masculino'}</button>`).join('')}</div>
 ${player(e.id)}
 <section class="panel"><h2>Como fazer</h2><ol class="cue-list">${cues.map(cue=>`<li>${esc(cue)}</li>`).join('')}</ol><p>${e.equipment} · ${e.level}</p>
 <div class="tags" aria-label="Músculos trabalhados">${e.muscles.map(m=>`<span>${m}</span>`).join('')}</div></section>
 <div class="actions">${button('Adicionar ao plano','add',e.id,'primary')}${button('Iniciar exercício','single',e.id)}</div>`;
}
function planner(){
 const p=plan();
 return `${heading('Meu plano')}${week()}
 <div class="actions">${link('Biblioteca de exercícios','biblioteca')}${link('Guia de treino','guia')}</div>
 <div class="weekly-summary" aria-label="Resumo semanal">${days.map((day,index)=>{
  const routine=state.plans[index];if(!routine||!routine.rest&&!routine.items.length)return '';
  return button(`<small>${day}</small><strong>${esc(routine.rest?'Descanso':routine.title)}</strong>`,'day',index,index===selectedDay?'secondary selected':'secondary');
 }).join('')}</div><section class="panel"><h2>${days[selectedDay]} · ${esc(p.title)}</h2>
 <p>${p.rest?'Dia de descanso':p.items.length+' exercícios · '+clock(plannedSeconds(p.items))+' de tempo programado'}</p>
 ${p.rest?'':p.items.map((item,i)=>`<article class="plan-row">
 <img src="${photo(item.id)}" alt=""><div><strong>${i+1}. ${byId[item.id].name}</strong><small>${goal(item)} · ${item.rest} s de descanso</small></div>
 <div class="row-tools">${button('Editar','edit',i)}${i?button('↑ <span class="sr-only">Mover para cima</span>','up',i):''}
 ${button('Trocar','swap',i)}${button('× <span class="sr-only">Remover</span>','remove',i)}</div></article>`).join('')}
 ${!p.rest&&!p.items.length?'<p>Adicione exercícios da biblioteca ou escolha um plano pronto.</p>':''}
 <div class="actions">${state.active?link('Continuar treino','sessao','primary'):p.items.length&&!p.rest?button('Iniciar treino','start','','primary'):''}
 ${!p.rest?link('+ Adicionar exercícios','biblioteca'):''}${p.items.length?button('Copiar para outro dia','copy'):''}
 ${button(p.rest?'Reativar treino':'Marcar descanso','rest-day')}</div></section>
 <section><h2>Planos prontos</h2><div class="objectives">${presets.map((preset,i)=>
 button(`<span><strong>${preset.name}</strong><small>${preset.description}</small></span><span aria-hidden="true">›</span>`,'preset',i,'objective')).join('')}</div></section>`;
}
function testBadge(active){
 return active.test?'<p class="test-badge">Modo teste · sessão fora do histórico</p>':'';
}
function undoButton(active){
 return active.undo?button(active.entries.at(-1)?.skipped?'Desfazer série pulada':'Desfazer série marcada','undo'):'';
}
function sessionProgress(active,index,series){
 return `<div class="session-progress" aria-hidden="true">${active.items.map((_,i)=>
 `<span class="${i<=index?'reached':''}"></span>`).join('')}</div>
 <p class="session-index">Exercício ${index+1} de ${active.items.length} · Série ${series} de ${active.items[index].sets}</p>`;
}
function session(){
 const a=state.active;
 if(!a)return `${heading('Treino')}${link('Montar treino','agenda','primary')}`;
 if(a.review)return review(a);
 const item=currentItem(a),e=byId[item.id],rest=a.phase==='rest',timed=item.mode==='time';
 const left=secondsLeft(a)??item.amount;
 if(rest){
  const last=a.entries.at(-1),previousIndex=a.undo?.index??a.index;
  return `${heading(byId[last?.id??item.id].name)}${testBadge(a)}
  ${sessionProgress(a,previousIndex,last?.series??a.series)}${player(last?.id??item.id)}
  <section class="panel rest-panel"><div class="rest-clock" style="--remain:${Math.min(100,left/Math.max(1,a.restTotal??left)*100)}%"></div>
  <h2>Descanso · <strong id="countdown">${clock(left)}</strong></h2>
  <div class="actions">${button('−15 s','rest-adjust',-15)}${button('+15 s','rest-adjust',15)}${left?button(a.deadline===null?'Retomar':'Pausar','rest-pause'):''}</div></section>
  <div class="next-up queue-row"><img src="${photo(item.id)}" alt=""><div><small>A seguir · Série ${a.series} de ${item.sets}</small><strong>${e.name}</strong></div></div>
  <div class="actions session-footer">${undoButton(a)}${button('Iniciar próxima série','skip-rest','','primary')}${button('Revisar treino','review')}</div>`;
 }
 const last=previousResult(state.history,item.id,item.mode);
 return `${heading(e.name)}${testBadge(a)}${sessionProgress(a,a.index,a.series)}${player(item.id,true)}
 ${last?`<div class="last-set"><strong>Última vez</strong><span>${timed?clock(last.actual):last.actual+' rep.'}
 ${last.load==null?'':' × '+last.load.toLocaleString('pt-BR')+' kg'}</span></div>`:''}
 <section class="panel instrument">
 ${timed?`<span>Tempo da série</span><strong id="countdown">${clock(left)}</strong>`:
 `<label for="actual">Repetições realizadas</label><input id="actual" type="number" min="1" max="999" value="${a.reps??item.amount}" inputmode="numeric">`}
 ${e.equipment.includes('Halteres')||item.id==='legPress'?`<label for="load">${item.id==='legPress'?'Carga (kg)':'Carga por halter (kg)'}</label><input id="load" type="number" min="0" max="1000" step="0.5" value="${a.load??''}" inputmode="decimal">`:''}
 </section>
 <div class="actions session-footer">
 ${timed&&left>0?button(a.deadline!==null?'Pausar cronômetro':a.phase==='paused'?'Retomar cronômetro':'Iniciar cronômetro','timer'):''}
 ${button('Marcar série como feita','record','','primary')}
 ${undoButton(a)}${button('Pular série','skip-set')}${button('Revisar treino','review')}</div>`;
}
function resultRows(entries,session='draft'){
 return entries.map((entry,i)=>`<li class="result-row"><span>${byId[entry.id].name} · Série ${entry.series} ·
 ${entry.skipped?'Pulada':entry.mode==='time'?clock(entry.actual):entry.actual+' rep.'}${entry.load==null?'':' · '+entry.load+' kg'}</span>
 ${entry.skipped?'':button('Editar','edit-result',session+':'+i)}</li>`).join('');
}
function review(a){
 return `${heading('Revisar treino')}${testBadge(a)}
 <section class="panel"><h2>${esc(a.title)}</h2><p>${a.entries.filter(e=>!e.skipped).length} séries feitas · ${a.entries.filter(e=>e.skipped).length} puladas</p>
 <ul class="result-list">${resultRows(a.entries)}</ul></section>
 <div class="actions">${a.test?button('Encerrar teste','discard','','primary'):a.entries.some(e=>!e.skipped)?button('Salvar treino','save-workout','','primary'):''}
 ${a.complete?'':button('Voltar ao treino','resume')}${undoButton(a)}
 ${a.test?'':button('Descartar sessão','discard')}</div>`;
}
const metricLabels={load:'Maior carga do dia (kg)',reps:'Maior série do dia (rep.)',time:'Maior tempo da série (s)'};
function progressChart(logs){
 const ids=[...new Set(logs.flatMap(log=>log.entries.filter(e=>!e.skipped).map(e=>e.id)))];
 if(!ids.length)return '';
 const id=ids.includes(progressExercise)?progressExercise:ids[0];
 const metrics=Object.keys(metricLabels).filter(key=>exerciseProgress(logs,id,key).length);
 if(!metrics.length)return '';
 const metric=metrics.includes(progressMetric)?progressMetric:metrics[0];
 const points=exerciseProgress(logs,id,metric);
 const max=Math.max(...points.map(point=>point.value),1);
 const ticks=[max,max/2,0];
 const days=points.map(point=>Date.parse(point.date+'T12:00:00Z'));
 const times=days.every(Number.isFinite)?days:points.map((_,i)=>i);
 const first=times[0],last=times.at(-1);
 const pointList=points.map((p,i)=>({x:first===last?180:51+((times[i]-first)/(last-first))*288,y:120-p.value/max*104,...p}));
 const format=value=>value.toLocaleString('pt-BR',{maximumFractionDigits:2});
 return `<section class="panel chart"><h2>Evolução por exercício</h2><div class="actions">
 <label class="search"><span>Exercício</span><select id="progress-exercise">${ids.map(key=>
 `<option value="${key}" ${key===id?'selected':''}>${byId[key].name}</option>`).join('')}</select></label>
 <label class="search"><span>Métrica</span><select id="progress-metric">${metrics.map(key=>
 `<option value="${key}" ${key===metric?'selected':''}>${metricLabels[key]}</option>`).join('')}</select></label></div>
 <svg viewBox="0 0 360 150" role="img" aria-label="${metricLabels[metric]} · ${byId[id].name}">
 ${ticks.map((value,i)=>`<line x1="48" x2="340" y1="${16+i*52}" y2="${16+i*52}"/>
 <text x="43" y="${20+i*52}" text-anchor="end">${format(value)}</text>`).join('')}
 <polyline points="${pointList.map(point=>point.x+','+point.y).join(' ')}"/>
 ${pointList.map(point=>`<circle cx="${point.x}" cy="${point.y}" r="3"><title>${formatDate(point.date)} · ${format(point.value)}</title></circle>`).join('')}
 <text x="50" y="145">${formatDate(points[0].date).slice(0,5)}</text>
 ${points.length>1?`<text x="340" y="145" text-anchor="end">${formatDate(points.at(-1).date).slice(0,5)}</text>`:''}
 </svg><details><summary>Ver valores do gráfico</summary><table><thead><tr><th>Data</th><th>${metricLabels[metric]}</th></tr></thead>
 <tbody>${points.map(point=>`<tr><td>${formatDate(point.date)}</td><td>${format(point.value)}</td></tr>`).join('')}</tbody></table></details></section>`;
}
function history(){
 const periodDays=historyPeriod==='week'?7:historyPeriod==='month'?30:0;
 const now=new Date();now.setDate(now.getDate()-periodDays+1);
 const from=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const logs=state.history.filter(row=>!periodDays||row.date>=from);
 const totals=logs.flatMap(session=>session.entries);
 const reps=totals.filter(e=>e.mode==='reps').reduce((sum,e)=>sum+e.actual,0);
 const time=totals.filter(e=>e.mode==='time').reduce((sum,e)=>sum+e.actual,0);
 return `${heading('Evolução')}
 <div class="chips period-tabs" aria-label="Período">${[['week','7 dias'],['month','30 dias'],['all','Tudo']].map(([id,label])=>
 `<button data-action="period" data-value="${id}" aria-pressed="${historyPeriod===id}">${label}</button>`).join('')}</div>
 <div class="metrics"><div><strong>${logs.length}</strong><small>Treinos</small></div><div><strong>${totals.length}</strong><small>Séries</small></div><div><strong>${reps}</strong><small>Repetições</small></div><div><strong>${clock(time)}</strong><small>Tempo registrado</small></div></div>
 ${progressChart(logs)}
 ${state.deleted?button('Desfazer exclusão','restore-workout'):''}
 <section class="panel"><h2>Histórico</h2>${logs.length?logs.map(session=>
 `<details><summary>${formatDate(session.date)} · ${esc(session.title)} <small>${session.complete?'Concluído':'Parcial'}</small></summary>
 <ul class="result-list">${resultRows(session.entries,session.id)}</ul>${button('Excluir registro','delete-workout',session.id)}</details>`).join(''):
 '<p>Nenhum treino salvo neste período.</p>'}</section>`;
}
function settings(){
 const toggle=(key,title,detail)=>`<label class="setting-row"><span><strong>${title}</strong><small>${detail}</small></span>
 <input type="checkbox" data-setting="${key}" ${state.settings[key]?'checked':''}></label>`;
 return `${heading('Ajustes')}<section class="panel settings-list"><h2>Treino</h2>
 ${toggle('test','Modo teste','Sessões de teste ficam fora do histórico.')}
 <label class="setting-row"><span><strong>Descanso padrão</strong><small>Aplicado a novos exercícios do plano</small></span><input type="number" min="0" max="900" data-setting="rest" value="${state.settings.rest}" aria-label="Descanso padrão em segundos"></label>
 ${toggle('sound','Som ao terminar','Aviso de fim de descanso e de série por tempo')}
 </section><section class="panel settings-list"><h2>Vídeo</h2>
 ${toggle('autoplay','Iniciar vídeo automaticamente','Abre a série com o vídeo em reprodução.')}
 ${toggle('loop','Repetir demonstração','Reproduz o movimento em sequência.')}
 <label class="setting-row"><span><strong>Modelo da demonstração</strong></span><select data-setting="model">
 <option value="female" ${state.model==='female'?'selected':''}>Feminino</option><option value="male" ${state.model==='male'?'selected':''}>Masculino</option></select></label>
 </section>
 <section class="panel settings-list"><h2>Dados</h2><p>Exporte seu plano, seus ajustes e seu histórico para um arquivo.</p>
 <div class="actions">${button('Exportar backup','export')}${button('Importar backup','import')}${link('Guia de treino','guia')}</div>
 <input id="backup-file" type="file" accept=".json,application/json" hidden></section>`;
}
function guide(){
 return `${heading('Guia de treino')}
 <section class="panel"><h2>Tempo de atividade física</h2><p>Para adultos, a OMS indica de 150 a 300 minutos de atividade aeróbica moderada por semana, ou 75 a 150 minutos de atividade vigorosa, ou uma combinação equivalente. A recomendação também inclui fortalecer os principais grupos musculares em dois ou mais dias por semana.</p><p>Distribuir 30 a 60 minutos de atividade moderada em cinco dias é uma forma de organizar essa meta semanal.</p>
 <a href="https://www.who.int/news-room/fact-sheets/detail/physical-activity" target="_blank" rel="noopener noreferrer">Recomendações da OMS ↗</a></section>
 <section class="panel"><h2>Trenó · 15 a 20 minutos</h2><p>O plano de trenó oferece um exemplo de 16 min 15 s de intervalos programados, com dez blocos de 30 s e nove descansos de 75 s. Ajuste número de blocos, esforço e carga conforme sua experiência. O tempo exibido cobre o bloco principal da sessão.</p>
 ${button('Ver plano de trenó','preset',presets.findIndex(item=>item.name==='Trenó na academia'))}</section>
 <section class="panel"><h2>Músculo e composição corporal</h2><p>Use as fichas para identificar os músculos que participam de cada exercício. O trabalho de tronco inclui a região lateral do abdômen. Treinar um músculo específico serve para fortalecê-lo. A mudança de gordura corporal é acompanhada de forma geral.</p>
 <a href="https://doi.org/10.5114/hm.2022.110373" target="_blank" rel="noopener noreferrer">Revisão sobre redução de gordura localizada ↗</a></section>`;
}

const views={treino:home,biblioteca:library,agenda:planner,sessao:session,evolucao:history,ajustes:settings,guia:guide};
function route(){return (location.hash.slice(1)||'treino').split('/')}
function render(){
 const [page,id]=route();
 const video=page==='sessao'?app.querySelector('video'):null;
 app.innerHTML=page==='exercicio'&&Object.hasOwn(byId,id)?exerciseView(byId[id]):(Object.hasOwn(views,page)?views[page]:home)();
 const replacement=video&&app.querySelector('video');
 if(replacement&&replacement.dataset.video===video.dataset.video){
  replacement.replaceWith(video);
  if(!replacement.autoplay)video.pause();
 }
 document.body.classList.toggle('home-page',page==='treino');
 const activeTab=['agenda','biblioteca','exercicio','sessao'].includes(page)?'agenda':['evolucao','ajustes'].includes(page)?page:'treino';
 document.querySelectorAll('[data-tab]').forEach(anchor=>{
  if(anchor.dataset.tab===activeTab)anchor.setAttribute('aria-current','page');else anchor.removeAttribute('aria-current');
 });
}
function savePlan(next){
 save({...state,plans:{...state.plans,[selectedDay]:next}});
}
function dialog(title,content,onSubmit){
 const node=document.createElement('dialog');
 node.className='modal';
 node.innerHTML=`<form><h2>${title}</h2>${content}<div class="actions"><button class="primary">Confirmar</button><button class="secondary" type="button" data-close>Cancelar</button></div></form>`;
 document.body.append(node);
 node.addEventListener('close',()=>node.remove(),{once:true});
 node.querySelector('[data-close]').onclick=()=>node.close();
 node.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(event.target);
  node.close();onSubmit(values);
 };
 node.showModal();
}
function editItem(index){
 const p=plan(),item=p.items[index];
 if(!item)return;
 const field=(name,label,value,min,max)=>`<label class="search"><span>${label}</span><input required type="number" name="${name}" min="${min}" max="${max}" value="${value}"></label>`;
 dialog(byId[item.id].name,`<label class="search"><span>Tipo de meta</span><select name="mode">
 <option value="reps" ${item.mode==='reps'?'selected':''}>Repetições</option><option value="time" ${item.mode==='time'?'selected':''}>Tempo em segundos</option></select></label>
 ${field('sets','Séries',item.sets,1,30)}${field('amount','Repetições ou segundos por série',item.amount,1,3600)}${field('rest','Descanso em segundos',item.rest,0,900)}`,values=>{
  const next={...item,mode:values.get('mode'),sets:Number(values.get('sets')),amount:Number(values.get('amount')),rest:Number(values.get('rest'))};
  if(!validItem(next)){notify('Confira os valores da série.');return;}
  savePlan({...p,items:p.items.map((other,i)=>i===index?next:other)});
 });
}
function enableAudio(){
 if(!state.settings.sound)return;
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(Context){audio??=new Context();audio.resume().catch(()=>{});}
}
function beep(){
 if(!state.settings.sound||audio?.state!=='running')return;
 const tone=audio.createOscillator(),volume=audio.createGain();
 tone.frequency.value=560;volume.gain.setValueAtTime(.09,audio.currentTime);
 volume.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.35);
 tone.connect(volume).connect(audio.destination);tone.start();tone.stop(audio.currentTime+.36);
}
function begin(items,title,test=state.settings.test){
 enableAudio();
 if(!state.active)save(startSession(state,items,title,globalThis.crypto?.randomUUID?.()||String(Date.now()),undefined,test),false);
 location.hash='sessao';
}
function applyPreset(index){
 const preset=presets[index];
 if(!preset)return;
 dialog(preset.name,`<p>${preset.description}</p><label class="search"><span>Dia da semana</span><select name="day">${days.map((day,i)=>
 `<option value="${i}" ${i===selectedDay?'selected':''}>${day}</option>`).join('')}</select></label><p>O plano escolhido substituirá a rotina desse dia.</p>`,values=>{
  selectedDay=Number(values.get('day'));
  savePlan({title:preset.name,rest:false,items:preset.ids.map(configured)});
  location.hash='agenda';
 });
}
const actions={
 filter:value=>{category=value;render()},
 'favorites-only':()=>{favoritesOnly=!favoritesOnly;render()},
 favorite:id=>{
  if(!Object.hasOwn(byId,id))return;
  const favorites=state.favorites.includes(id)?state.favorites.filter(e=>e!==id):[...state.favorites,id];
  save({...state,favorites});
  app.querySelector(`[data-action="favorite"][data-value="${id}"]`)?.focus();
 },
 period:value=>{historyPeriod=value;render()},
 model:value=>save({...state,model:value}),
 day:value=>{selectedDay=Number(value);render()},
 preset:value=>applyPreset(Number(value)),
 edit:value=>editItem(Number(value)),
 remove:value=>{const p=plan();savePlan({...p,items:p.items.filter((item,i)=>i!==Number(value))})},
 up:value=>{
  const p=plan(),items=p.items.slice(),i=Number(value);
  if(i>0&&items[i]){[items[i-1],items[i]]=[items[i],items[i-1]];savePlan({...p,items})}
 },
 'rest-day':()=>{const p=plan();savePlan({...p,rest:!p.rest})},
 add:id=>{
  dialog('Adicionar '+byId[id].name,`<label class="search"><span>Dia da semana</span><select name="day">${days.map((day,i)=>
  `<option value="${i}" ${i===selectedDay?'selected':''}>${day}</option>`).join('')}</select></label>`,values=>{
   selectedDay=Number(values.get('day'));const p=plan();
   if(!p.items.some(item=>item.id===id))savePlan({...p,rest:false,items:[...p.items,configured(id)]});
   location.hash='agenda';
  });
 },
 start:()=>begin(plan().items,plan().title),
 single:id=>begin([configured(id)],byId[id].name),
 timer:()=>{enableAudio();save(toggleTimer(state))},
 'quick-test':()=>{
  const p=plan();
  if(state.active){
   if(state.active.test)location.hash='sessao';else notify('Revise ou salve o treino em andamento antes de abrir um teste.');
   return;
  }
  if(p.items.length&&!p.rest){begin(p.items,p.title,true);return}
  begin([configured('wall'),configured('deadBug')],'Treino de demonstração',true);
 },
 copy:()=>{
  const p=plan(),from=selectedDay;
  dialog('Copiar rotina',`<p>Substitui o plano do dia escolhido.</p><label class="search"><span>Dia de destino</span>
  <select name="day">${days.map((name,i)=>i===from?'':`<option value="${i}">${name}</option>`).join('')}</select></label>`,values=>{
   selectedDay=Number(values.get('day'));savePlan({...p,items:p.items.map(item=>({...item}))});
  });
 },
 swap:value=>{
  const p=plan(),index=Number(value),item=p.items[index];
  if(!item)return;
  dialog('Trocar exercício',`<label class="search"><span>Substituir ${byId[item.id].name} por</span><select name="id">
  ${catalog.filter(e=>!p.items.some(row=>row.id===e.id)).map(e=>`<option value="${e.id}">${e.name} · ${e.equipment}</option>`).join('')}</select></label>`,values=>{
   const id=values.get('id');if(!Object.hasOwn(byId,id))return;
   savePlan({...p,items:p.items.map((row,i)=>i===index?configured(id):row)});
  });
 },
 'skip-rest':()=>save(clearRest(state)),
 'rest-adjust':value=>{enableAudio();save(adjustRest(state,Number(value)))},
 'rest-pause':()=>{enableAudio();save(adjustRest(state,'pause'))},
 'skip-set':()=>save(recordSet(state,0,null,Date.now(),true)),
 undo:()=>save(undoSet(state)),
 record:()=>{
  enableAudio();
  const reps=Number(document.querySelector('#actual')?.value);
  const weight=document.querySelector('#load')?.value;
  const next=recordSet(state,reps,weight?Number(weight):null);
  if(next===state){notify('Confira as repetições, a carga ou o tempo realizado.');return}
  save(next);
  if(!next.active.review)notify('Série marcada. Use Desfazer para corrigir.');
 },
 review:()=>save(reviewSession(state)),
 resume:()=>save(resumeSession(state)),
 'save-workout':()=>{
  const next=finishSession(state);
  if(next===state)return;
  save(next,false);location.hash='evolucao';notify('Treino salvo.');
 },
 discard:()=>dialog(state.active?.test?'Encerrar teste':'Descartar sessão','<p>Esta sessão será encerrada sem entrar no histórico.</p>',()=>{
  save(discardSession(state),false);location.hash='treino';
 }),
 'edit-result':value=>{
  const split=value.lastIndexOf(':'),key=value.slice(0,split),index=Number(value.slice(split+1));
  const session=key==='draft'?null:key;
  const record=session===null?state.active:state.history.find(row=>row.id===session);
  const entry=record?.entries[index];if(!entry||entry.skipped)return;
  dialog('Corrigir série',`<label class="search"><span>${entry.mode==='time'?'Tempo em segundos':'Repetições'}</span>
  <input required type="number" name="actual" min="1" max="${entry.mode==='time'?3600:999}" value="${entry.actual}"></label>
  ${entry.load!=null||byId[entry.id].equipment.includes('Halteres')||entry.id==='legPress'?`<label class="search"><span>Carga em kg</span>
  <input type="number" step="0.5" name="load" min="0" max="1000" value="${entry.load??''}"></label>`:''}`,data=>{
   const load=data.get('load');
   const next=editResult(state,session,index,Number(data.get('actual')),load?Number(load):null);
   if(next!==state)save(next);
  });
 },
 'delete-workout':id=>dialog('Excluir registro?','<p>Os totais da Evolução serão atualizados.</p>',()=>save(deleteWorkout(state,id))),
 'restore-workout':()=>save(restoreWorkout(state)),
 export:()=>{
  const contents=JSON.stringify({...state,active:null,deleted:null},null,2);
  const href=URL.createObjectURL(new Blob([contents],{type:'application/json'}));
  const anchor=document.createElement('a');anchor.href=href;anchor.download='netgames-pro-fit-backup.json';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
 },
 import:()=>document.querySelector('#backup-file').click()
};
app.addEventListener('click',event=>{
 const target=event.target.closest('button[data-action]');
 if(target&&Object.hasOwn(actions,target.dataset.action))actions[target.dataset.action](target.dataset.value);
});
app.addEventListener('input',event=>{
 if(event.target.id==='search'){
  query=event.target.value;document.querySelector('#library-results').innerHTML=libraryRows();
 }
 if(state.active&&(event.target.id==='actual'||event.target.id==='load')){
  const field=event.target.id==='actual'?'reps':'load';
  const value=event.target.value===''?null:Number(event.target.value);
  state={...state,active:{...state.active,[field]:value}};
 }
});
app.addEventListener('change',async event=>{
 const el=event.target;
 if(el.id==='equipment'||el.id==='level'){
  if(el.id==='equipment')equipment=el.value;else level=el.value;
  document.querySelector('#library-results').innerHTML=libraryRows();
  document.querySelector('#filter-count').textContent=Number(!!equipment)+Number(!!level)||'';
 }
 if(el.id==='progress-exercise'){progressExercise=el.value;render()}
 if(el.id==='progress-metric'){progressMetric=el.value;render()}
 if(el.dataset.setting==='model')save({...state,model:el.value});
 else if(el.dataset.setting){
  const key=el.dataset.setting;
  if(key==='rest'&&(!el.checkValidity()||el.value==='')){notify('Informe um descanso entre 0 e 900 segundos.');render();return}
  const value=key==='rest'?Number(el.value):el.checked;
  save({...state,settings:{...state.settings,[key]:value}});
  if(key==='sound'&&value)enableAudio();
 }
 if(el.id==='backup-file'&&el.files[0]){
  try{
   const file=el.files[0];
   if(file.size>10_000_000)throw Error('size');
   const next=normalize(JSON.parse(await file.text()));
   if(!next)throw Error('format');
   dialog('Restaurar backup','<p>O arquivo substituirá planos, histórico e ajustes deste navegador.</p>',()=>{
    save(next);notify('Backup restaurado.');
   });
  }catch{notify('Arquivo inválido. Os dados atuais foram mantidos.')}
  finally{el.value=''}
 }
});
const menu=document.querySelector('#menu'),menuToggle=document.querySelector('#menu-toggle');
menuToggle.onclick=()=>{menu.hidden=!menu.hidden;menuToggle.setAttribute('aria-expanded',!menu.hidden)};
addEventListener('hashchange',()=>{
 menu.hidden=true;menuToggle.setAttribute('aria-expanded','false');render();window.scrollTo(0,0);app.focus();
});
setInterval(()=>{
 if(route()[0]!=='sessao'||!state.active||state.active.deadline===null)return;
 const left=secondsLeft(state.active);
 if(left===0&&state.active.phase==='rest'){beep();save({...state,active:{...state.active,left:0,deadline:null}});return}
 if(left===0&&state.active.phase==='running'){beep();save(toggleTimer(state));return}
 const display=document.querySelector('#countdown');
 if(display)display.textContent=clock(left);
 const ring=document.querySelector('.rest-clock');
 if(ring)ring.style.setProperty('--remain',100*left/Math.max(1,state.active.restTotal??left)+'%');
},250);
render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{type:'module'}).catch(()=>{});
