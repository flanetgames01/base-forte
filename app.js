import {catalog,byId,presets,defaultItem} from './catalog.js';
import {empty,weekday,startSession,currentItem,secondsLeft,toggleTimer,clearRest,finishSession,recordSet,validItem} from './model.js';

const key='base-forte-v1';
const app=document.querySelector('#app');
const days=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const clock=seconds=>[Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
const formatDate=date=>date.split('-').reverse().join('/');
let selectedDay=weekday(),category='Todos',query='',noticeTimer;
let state=read();
function read(){
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&saved.plans&&Array.isArray(saved.history)&&['female','male'].includes(saved.model))return saved;
 }catch{ /* The app remains usable when the browser blocks storage. */ }
 return empty();
}
function notify(message){
 const status=document.querySelector('#status');
 status.textContent=message;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>status.textContent='',3600);
}
function save(next,rerender=true){
 state=next;
 try{localStorage.setItem(key,JSON.stringify(state))}catch{notify('O navegador não conseguiu salvar neste dispositivo.');}
 if(rerender)render();
}
const plan=()=>state.plans[selectedDay]||{title:'Meu treino',items:[],rest:false};
const button=(text,action,value='',style='secondary')=>
 `<button type="button" class="${style}" data-action="${action}" data-value="${esc(value)}">${text}</button>`;
const link=(text,target,style='secondary')=>`<a class="${style}" href="#${target}">${text}</a>`;
const heading=(title)=>`<h1>${title}</h1>`;
const photo=(id,model=state.model)=>`./media/${id}-${model}.webp`;
function player(id){
 return `<video class="player" controls playsinline loop muted preload="metadata"
 aria-label="Demonstração em vídeo de ${esc(byId[id].name)}" poster="${photo(id)}"
 src="./media/${id}-${state.model}.mp4"></video>`;
}
function goal(item){return `${item.sets} × ${item.mode==='time'?clock(item.amount):item.amount+' rep.'}`;}
function home(){
 return `${heading('Seu treino')}
 <section class="hero"><div><small>CALISTENIA E ACADEMIA</small><h2>Calistenia<br>em casa</h2>
 ${link('Montar treino <span aria-hidden="true">→</span>','agenda','primary')}</div></section>
 ${state.active?link('Continuar treino em andamento','sessao','primary'):''}
 <section><h2>Qual é o seu objetivo?</h2><div class="objectives">${presets.map((preset,i)=>
 button(`<span class="objective-symbol" aria-hidden="true">${['↗','✦','≋','→'][i]}</span><span><strong>${preset.label}</strong><small>${preset.name}</small></span><span aria-hidden="true">›</span>`,'preset',i,'objective')).join('')}</div></section>`;
}
function libraryRows(){
 const norm=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const term=norm(query.trim());
 const available=catalog.filter(e=>(category==='Todos'||e.type===category)
  &&norm([e.name,e.equipment,...e.muscles].join(' ')).includes(term));
 return available.length?available.map(e=>`<a class="exercise-card" href="#exercicio/${e.id}">
 <img src="${photo(e.id)}" loading="lazy" alt=""><div><small>${e.type}</small><h3>${e.name}</h3>
 <p>${e.equipment} · ${e.level}</p></div><span aria-hidden="true">›</span></a>`).join(''):
 '<p class="empty">Nenhum exercício encontrado.</p>';
}
function library(){
 return `${heading('Biblioteca')}<label class="search"><span>Buscar exercício ou músculo</span><input id="search" type="search" value="${esc(query)}" placeholder="Ex.: peitoral, halteres, trenó"></label>
 <div class="chips" aria-label="Modalidades">${['Todos','Calistenia','Academia','Condicionamento'].map(name=>
 `<button data-action="filter" data-value="${name}" aria-pressed="${name===category}">${name}</button>`).join('')}</div>
 <div id="library-results" class="exercise-grid">${libraryRows()}</div>`;
}
function exerciseView(e){
 return `${link('‹ Biblioteca','biblioteca','back')}${heading(e.name)}${player(e.id)}
 <div class="chips" aria-label="Modelo da demonstração">${['female','male'].map(model=>
 `<button data-action="model" data-value="${model}" aria-pressed="${state.model===model}">${model==='female'?'Modelo feminino':'Modelo masculino'}</button>`).join('')}</div>
 <section><h2>Músculos trabalhados</h2><div class="tags">${e.muscles.map(m=>`<span>${m}</span>`).join('')}</div></section>
 <section class="panel"><h2>Como fazer</h2><p>${e.cue}</p><p>${e.equipment} · ${e.level}</p></section>
 <div class="actions">${button('Iniciar exercício','single',e.id,'primary')}${button('Adicionar ao plano','add',e.id)}</div>`;
}
function planner(){
 const p=plan();
 const blocks=p.items.reduce((sum,item,index)=>sum+(item.mode==='time'?item.sets*item.amount:0)+item.rest*(item.sets-(index===p.items.length-1?1:0)),0);
 return `${heading('Plano semanal')}<div class="week" aria-label="Dia da semana">${days.map((day,i)=>
 `<button data-action="day" data-value="${i}" aria-pressed="${i===selectedDay}">${day}</button>`).join('')}</div>
 <section class="panel"><h2>${esc(p.title)} · ${days[selectedDay]}</h2>
 <p>${p.rest?'Dia de descanso':p.items.length+' exercícios · '+clock(blocks)+' de tempo programado'}</p>
 ${p.rest?'':p.items.map((item,i)=>`<article class="plan-row">
 <img src="${photo(item.id)}" alt=""><div><strong>${byId[item.id].name}</strong><small>${goal(item)} · ${item.rest} s de descanso</small></div>
 <div class="row-tools">${button('Editar','edit',i)}${i?button('↑ <span class="sr-only">Mover para cima</span>','up',i):''}${button('× <span class="sr-only">Remover</span>','remove',i)}</div></article>`).join('')}
 ${!p.rest&&!p.items.length?'<p>Adicione exercícios da biblioteca ou carregue um plano pronto.</p>':''}
 <div class="actions">${state.active?link('Continuar treino','sessao','primary'):p.items.length&&!p.rest?button('Iniciar treino','start','','primary'):''}
 ${!p.rest?link('+ Adicionar exercícios','biblioteca'):''}${button(p.rest?'Reativar treino':'Marcar descanso','rest-day')}</div></section>
 <section><h2>Planos prontos</h2><div class="objectives">${presets.map((preset,i)=>
 button(`<span><strong>${preset.name}</strong><small>${preset.description}</small></span><span aria-hidden="true">›</span>`,'preset',i,'objective')).join('')}</div></section>`;
}
function session(){
 const a=state.active;
 if(!a)return `${heading('Treino')}${link('Montar treino','agenda','primary')}`;
 const item=currentItem(a),e=byId[item.id],rest=a.phase==='rest';
 const left=secondsLeft(a)??item.amount;
 const timed=item.mode==='time';
 return `${heading(rest?'Descanso':'Treino em andamento')}<p class="session-index">Exercício ${a.index+1} de ${a.items.length} · Série ${a.series} de ${item.sets}</p>
 <h2 class="movement">${rest?'A seguir: ':''}${e.name}</h2>${rest?'':player(item.id)}
 <section class="panel instrument">
 ${timed||rest?`<span>${rest?'Tempo de descanso':'Tempo da série'}</span><strong id="countdown">${clock(left)}</strong>`:
 `<label for="actual">Repetições realizadas</label><input id="actual" type="number" min="1" max="999" value="${item.amount}" inputmode="numeric">`}
 </section>
 ${!rest&&e.equipment.includes('Halteres')?`<label class="search"><span>Carga por halter (kg, opcional)</span><input id="load" type="number" min="0" max="1000" step="0.5" inputmode="decimal"></label>`:''}
 <div class="actions">
 ${rest?button(left===0?'Continuar':'Pular descanso','skip','','primary'):
 `${timed&&left>0?button(a.deadline!==null?'Pausar':a.phase==='paused'?'Continuar cronômetro':'Iniciar cronômetro','timer'):''}${button('Concluir série','record','','primary')}`}
 ${button('Encerrar treino','end')}</div>`;
}
function history(){
 const totals=state.history.flatMap(session=>session.entries);
 const reps=totals.filter(e=>e.mode==='reps').reduce((sum,e)=>sum+e.actual,0);
 const time=totals.filter(e=>e.mode==='time').reduce((sum,e)=>sum+e.actual,0);
 return `${heading('Evolução')}<div class="metrics"><div><strong>${state.history.length}</strong><small>Treinos</small></div><div><strong>${totals.length}</strong><small>Séries</small></div><div><strong>${reps}</strong><small>Repetições</small></div><div><strong>${clock(time)}</strong><small>Tempo registrado</small></div></div>
 <section class="panel"><h2>Histórico</h2>${state.history.length?state.history.map(session=>
 `<details><summary>${formatDate(session.date)} · ${esc(session.title)} <small>${session.complete?'Concluído':'Parcial'}</small></summary>
 <ul>${session.entries.map(e=>`<li>${byId[e.id].name} · Série ${e.series} · ${e.mode==='reps'?e.actual+' rep.':clock(e.actual)}${e.load===null?'':' · '+e.load+' kg por halter'}</li>`).join('')}</ul></details>`).join(''):
 '<p>As séries confirmadas aparecerão aqui após o treino.</p>'}</section>`;
}
function guide(){
 return `${heading('Guia de treino')}
 <section class="panel"><h2>Tempo de atividade física</h2><p>Para adultos, a OMS indica de 150 a 300 minutos de atividade aeróbica moderada por semana, ou 75 a 150 minutos de atividade vigorosa, ou uma combinação equivalente. A recomendação também inclui fortalecer os principais grupos musculares em dois ou mais dias por semana.</p><p>Distribuir 30 a 60 minutos de atividade moderada em cinco dias é uma forma de organizar essa meta semanal.</p>
 <a href="https://www.who.int/news-room/fact-sheets/detail/physical-activity" target="_blank" rel="noopener noreferrer">Recomendações da OMS ↗</a></section>
 <section class="panel"><h2>Trenó · 15 a 20 minutos</h2><p>O plano de trenó oferece um exemplo de 16 min 15 s de intervalos programados, com dez blocos de 30 s e nove descansos de 75 s. Ajuste número de blocos, esforço e carga conforme sua experiência. O tempo exibido cobre o bloco principal da sessão.</p>
 ${button('Ver plano de trenó','preset',3)}</section>
 <section class="panel"><h2>Músculo e composição corporal</h2><p>Use as fichas para identificar os músculos que participam de cada exercício. O trabalho de tronco inclui a região lateral do abdômen. Treinar um músculo específico serve para fortalecê-lo. A mudança de gordura corporal é acompanhada de forma geral.</p>
 <a href="https://doi.org/10.5114/hm.2022.110373" target="_blank" rel="noopener noreferrer">Revisão sobre redução de gordura localizada ↗</a></section>`;
}
const views={treino:home,biblioteca:library,agenda:planner,sessao:session,evolucao:history,guia:guide};
function route(){return (location.hash.slice(1)||'treino').split('/')}
function render(){
 const [page,id]=route();
 app.innerHTML=page==='exercicio'&&Object.hasOwn(byId,id)?exerciseView(byId[id]):(Object.hasOwn(views,page)?views[page]:home)();
 const activeTab=['biblioteca','exercicio'].includes(page)?'biblioteca':page==='evolucao'?'evolucao':'treino';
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
function begin(items,title){
 if(!state.active)save(startSession(state,items,title,globalThis.crypto?.randomUUID?.()||String(Date.now())),false);
 location.hash='sessao';
}
function applyPreset(index){
 const preset=presets[index];
 if(!preset)return;
 dialog(preset.name,`<p>${preset.description}</p><label class="search"><span>Dia da semana</span><select name="day">${days.map((day,i)=>
 `<option value="${i}" ${i===selectedDay?'selected':''}>${day}</option>`).join('')}</select></label><p>O plano escolhido substituirá a rotina desse dia.</p>`,values=>{
  selectedDay=Number(values.get('day'));
  savePlan({title:preset.name,rest:false,items:preset.ids.map(defaultItem)});
  location.hash='agenda';
 });
}
const actions={
 filter:value=>{category=value;render()},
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
   if(!p.items.some(item=>item.id===id))savePlan({...p,rest:false,items:[...p.items,defaultItem(id)]});
   location.hash='agenda';
  });
 },
 start:()=>begin(plan().items,plan().title),
 single:id=>begin([defaultItem(id)],byId[id].name),
 timer:()=>save(toggleTimer(state)),
 skip:()=>save(clearRest(state)),
 record:()=>{
  const reps=Number(document.querySelector('#actual')?.value);
  const weight=document.querySelector('#load')?.value;
  const next=recordSet(state,reps,weight?Number(weight):null);
  if(next===state){notify('Confira as repetições, a carga ou o tempo realizado.');return;}
  save(next);
  if(!next.active)location.hash='evolucao';
 },
 end:()=>dialog('Encerrar treino','<p>As séries já confirmadas ficarão no histórico.</p>',()=>{
  save(finishSession(state));location.hash='evolucao';
 })
};
app.addEventListener('click',event=>{
 const target=event.target.closest('button[data-action]');
 if(target&&Object.hasOwn(actions,target.dataset.action))actions[target.dataset.action](target.dataset.value);
});
app.addEventListener('input',event=>{
 if(event.target.id==='search'){
  query=event.target.value;document.querySelector('#library-results').innerHTML=libraryRows();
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
 if(left===0&&state.active.phase==='rest'){save(clearRest(state));return}
 if(left===0&&state.active.phase==='running'){save(toggleTimer(state));return}
 const display=document.querySelector('#countdown');
 if(display)display.textContent=clock(left);
},250);
render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{type:'module'}).catch(()=>{});
