import {byId} from './catalog.js';

export const defaults={test:false,rest:60,sound:false,autoplay:false,loop:true};
export const empty=()=>({plans:{},history:[],active:null,deleted:null,favorites:[],model:'female',settings:{...defaults}});
export const weekday=(date=new Date())=>(date.getDay()+6)%7;

export function localDate(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function startSession(state,items,title,id,date=localDate(),test=state.settings?.test??false){
 if(state.active||!items.length)return state;
 return {...state,active:{items:items.map(item=>({...item})),title,id,date,test,index:0,series:1,entries:[],
  phase:'ready',deadline:null,left:null,review:false,undo:null}};
}
export function currentItem(active){return active.items[active.index]}
export function secondsLeft(active,now=Date.now()){
 return active.deadline==null?active.left:Math.max(0,Math.ceil((active.deadline-now)/1000));
}
export function toggleTimer(state,now=Date.now()){
 const a=state.active;
 if(!a||a.review||a.phase==='rest'||currentItem(a).mode!=='time')return state;
 const left=secondsLeft(a,now)??currentItem(a).amount;
 if(a.deadline!==null)return {...state,active:{...a,deadline:null,left,phase:'paused'}};
 if(!left)return state;
 return {...state,active:{...a,deadline:now+left*1000,left:null,phase:'running'}};
}
export function adjustRest(state,operation,now=Date.now()){
 const a=state.active;
 if(a?.phase!=='rest'||a.review)return state;
 const left=secondsLeft(a,now)??0;
 if(operation==='pause')return {...state,active:{...a,deadline:a.deadline===null?now+left*1000:null,left}};
 const next=Math.min(900,Math.max(0,left+operation));
 return {...state,active:{...a,deadline:a.deadline===null?null:now+next*1000,left:next,restTotal:Math.max(a.restTotal??left,next)}};
}
export function clearRest(state){
 if(state.active?.phase!=='rest'||state.active.review)return state;
 return {...state,active:{...state.active,phase:'ready',deadline:null,left:null}};
}
export function reviewSession(state,now=Date.now()){
 const a=state.active;
 if(!a||a.review)return state;
 return {...state,active:{...a,review:true,deadline:null,left:secondsLeft(a,now),phase:a.phase==='running'?'paused':a.phase}};
}
export function resumeSession(state){
 const a=state.active;
 if(!a?.review||a.complete)return state;
 return {...state,active:{...a,review:false}};
}
export const discardSession=state=>({...state,active:null});
export function finishSession(state){
 const a=state.active;
 if(!a?.review)return state;
 const {id,title,date,test,entries,complete}=a;
 const completed=entries.filter(entry=>!entry.skipped);
 if(test||!completed.length)return discardSession(state);
 return {...state,active:null,history:[{id,title,date,entries:completed,complete:!!complete&&!entries.some(e=>e.skipped)},...state.history]};
}
export function recordSet(state,reps,load=null,now=Date.now(),skip=false){
 const a=state.active;
 if(!a||a.review||a.phase==='rest')return state;
 const item=currentItem(a);
 const actual=skip?0:item.mode==='time'?item.amount-(secondsLeft(a,now)??item.amount):reps;
 if(!skip&&!validActual(item.mode,actual,load))return state;
 if(item.mode==='time'&&actual>item.amount)return state;
 const entries=[...a.entries,{id:item.id,series:a.series,mode:item.mode,actual,load:skip?null:load,skipped:skip}];
 const last=a.series===item.sets;
 const complete=last&&a.index===a.items.length-1;
 const undo={index:a.index,series:a.series,phase:item.mode==='time'?'paused':'ready',
  left:item.mode==='time'?item.amount-actual:null,reps:item.mode==='reps'&&!skip?actual:null,load};
 return {...state,active:{...a,entries,undo,review:complete,complete,
  index:complete?a.index:a.index+Number(last),series:complete?a.series:last?1:a.series+1,
  phase:!complete&&!skip&&item.rest?'rest':'ready',
  deadline:!complete&&!skip&&item.rest?now+item.rest*1000:null,restTotal:!complete&&!skip?item.rest:0,left:null,reps:null,load:null}};
}
export function undoSet(state){
 const a=state.active;
 if(!a?.undo||!a.entries.length)return state;
 return {...state,active:{...a,...a.undo,entries:a.entries.slice(0,-1),undo:null,deadline:null,review:false,complete:false}};
}
export function validActual(mode,actual,load){
 return ['time','reps'].includes(mode)&&Number.isInteger(actual)&&actual>=1
  &&actual<=(mode==='time'?3600:999)&&(load===null||Number.isFinite(load)&&load>=0&&load<=1000);
}
export function validItem(item){
 return item&&Object.hasOwn(byId,item.id)&&['time','reps'].includes(item.mode)
  &&Number.isInteger(item.amount)&&item.amount>=1&&item.amount<=(item.mode==='time'?3600:999)
  &&Number.isInteger(item.sets)&&item.sets>=1&&item.sets<=30
  &&Number.isInteger(item.rest)&&item.rest>=0&&item.rest<=900;
}
export function editResult(state,session,index,actual,load){
 const record=session===null?state.active:state.history.find(row=>row.id===session);
 const entry=record?.entries[index];
 if(!entry||entry.skipped||!validActual(entry.mode,actual,load))return state;
 const updated={...record,entries:record.entries.map((row,i)=>i===index?{...row,actual,load}:row)};
 return session===null?{...state,active:updated}:
  {...state,history:state.history.map(row=>row.id===session?updated:row)};
}
export function deleteWorkout(state,id){
 const index=state.history.findIndex(row=>row.id===id);
 if(index<0)return state;
 return {...state,history:state.history.filter((_,i)=>i!==index),deleted:{index,record:state.history[index]}};
}
export function restoreWorkout(state){
 if(!state.deleted)return state;
 const {index,record}=state.deleted;
 const history=state.history.slice();
 history.splice(index,0,record);
 return {...state,deleted:null,history};
}
function validUndo(a){
 const u=a.undo,item=a.items[u?.index];
 return !!(item&&Number.isInteger(u.index)&&Number.isInteger(u.series)&&u.series>=1&&u.series<=item.sets
  &&['ready','paused'].includes(u.phase)&&(u.left===null||Number.isInteger(u.left)&&u.left>=0&&u.left<=item.amount)
  &&(u.reps===null||Number.isInteger(u.reps)&&u.reps>=1&&u.reps<=999)
  &&(u.load===null||Number.isFinite(u.load)&&u.load>=0&&u.load<=1000));
}
export function normalize(saved){
 if(!saved||typeof saved!=='object'||!saved.plans||Array.isArray(saved.plans)||!Array.isArray(saved.history))return null;
 const validEntries=entries=>Array.isArray(entries)&&entries.every(e=>e&&Object.hasOwn(byId,e.id)
  &&Number.isInteger(e.series)&&e.series>=1&&(e.skipped===true?e.actual===0:validActual(e.mode,e.actual,e.load??null)));
 const validRecord=r=>r&&typeof r.id==='string'&&typeof r.title==='string'
  &&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&validEntries(r.entries);
 if(!Object.entries(saved.plans).every(([day,p])=>/^[0-6]$/.test(day)&&p&&typeof p.title==='string'
  &&Array.isArray(p.items)&&p.items.every(validItem))||!saved.history.every(validRecord))return null;
 const active=saved.active;
 if(active&&(!validRecord(active)||!Array.isArray(active.items)||!active.items.every(validItem)
  ||!Number.isInteger(active.index)||!active.items[active.index]||!Number.isInteger(active.series)||active.series<1
  ||active.series>active.items[active.index].sets||!['ready','rest','paused','running'].includes(active.phase)
  ||(active.deadline!=null&&!Number.isFinite(active.deadline))||(active.left!=null&&!Number.isInteger(active.left))))return null;
 const raw=saved.settings||{};
 const settings={...defaults};
 for(const key of ['test','sound','autoplay','loop'])if(typeof raw[key]==='boolean')settings[key]=raw[key];
 if(Number.isInteger(raw.rest)&&raw.rest>=0&&raw.rest<=900)settings.rest=raw.rest;
 return {...empty(),plans:saved.plans,history:saved.history,
  favorites:Array.isArray(saved.favorites)?[...new Set(saved.favorites.filter(id=>Object.hasOwn(byId,id)))]:[],
  active:active&&!active.test?{...active,undo:validUndo(active)?active.undo:null}:null,model:saved.model==='male'?'male':'female',settings,
  deleted:saved.deleted&&Number.isInteger(saved.deleted.index)&&saved.deleted.index>=0&&validRecord(saved.deleted.record)?saved.deleted:null};
}

export function previousResult(history,id,mode){
 const recent=history.filter(log=>log.entries.some(e=>e.id===id&&e.mode===mode&&!e.skipped))
  .sort((a,b)=>b.date.localeCompare(a.date))[0];
 return recent?.entries.findLast(e=>e.id===id&&e.mode===mode&&!e.skipped)||null;
}

export function exerciseProgress(history,id,metric){
 const points=new Map();
 for(const log of history){
  for(const entry of log.entries){
   if(entry.id!==id||entry.skipped)continue;
   const value=metric==='load'?entry.load:entry.mode===metric?entry.actual:null;
   if(Number.isFinite(value))points.set(log.date,Math.max(points.get(log.date)??value,value));
  }
 }
 return [...points].sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value}));
}
