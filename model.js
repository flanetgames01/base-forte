import {byId} from './catalog.js';
export const empty = () => ({plans:{},history:[],active:null,model:'female'});
export const weekday = (date=new Date()) => (date.getDay()+6)%7;
export function localDate(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function startSession(state, items, title, id, date=localDate()){
 if(state.active||!items.length)return state;
 return {...state,active:{items:items.map(item=>({...item})),title,id,date,index:0,series:1,entries:[],phase:'ready',deadline:null,left:null}};
}
export function currentItem(active){return active.items[active.index]}
export function secondsLeft(active, now=Date.now()){
 return active.deadline===null?active.left:Math.max(0,Math.ceil((active.deadline-now)/1000));
}
export function toggleTimer(state, now=Date.now()){
 const active=state.active;
 if(!active||active.phase==='rest'||currentItem(active).mode!=='time')return state;
 const left=secondsLeft(active,now)??currentItem(active).amount;
 if(active.deadline!==null)return {...state,active:{...active,deadline:null,left,phase:'paused'}};
 if(!left)return state;
 return {...state,active:{...active,deadline:now+left*1000,left:null,phase:'running'}};
}
export function clearRest(state){
 if(state.active?.phase!=='rest')return state;
 return {...state,active:{...state.active,phase:'ready',deadline:null,left:null}};
}
export function finishSession(state,complete=false){
 if(!state.active)return state;
 const {id,title,date,entries}=state.active;
 return {...state,active:null,history:entries.length?[{id,title,date,entries,complete},...state.history]:state.history};
}
export function recordSet(state, reps, load=null, now=Date.now()){
 const a=state.active;
 if(!a||a.phase==='rest')return state;
 const item=currentItem(a);
 const actual=item.mode==='time'?item.amount-(secondsLeft(a,now)??item.amount):reps;
 if(!Number.isInteger(actual)||actual<1||actual>(item.mode==='time'?item.amount:999))return state;
 if(load!==null&&(!Number.isFinite(load)||load<0||load>1000))return state;
 const entries=[...a.entries,{id:item.id,series:a.series,mode:item.mode,actual,load}];
 const last=a.series===item.sets;
 if(last&&a.index===a.items.length-1)return finishSession({...state,active:{...a,entries}},true);
 return {...state,active:{...a,entries,index:a.index+(last?1:0),series:last?1:a.series+1,
  phase:item.rest?'rest':'ready',deadline:item.rest?now+item.rest*1000:null,left:null}};
}
export function validItem(item){
 return item&&Object.hasOwn(byId,item.id)&&['time','reps'].includes(item.mode)
  &&Number.isInteger(item.amount)&&item.amount>=1&&item.amount<=(item.mode==='time'?3600:999)
  &&Number.isInteger(item.sets)&&item.sets>=1&&item.sets<=30
  &&Number.isInteger(item.rest)&&item.rest>=0&&item.rest<=900;
}
