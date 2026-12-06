import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,byId,defaultItem,presets} from '../catalog.js';
import {empty,startSession,currentItem,toggleTimer,secondsLeft,clearRest,recordSet,finishSession,validItem,weekday,localDate,reviewSession,undoSet,normalize,adjustRest,editResult,deleteWorkout,restoreWorkout} from '../model.js';

test('catálogo e planos prontos têm IDs únicos e metas válidas',()=>{
 assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length);
 for(const preset of presets)for(const id of preset.ids){
  assert(byId[id]);assert(validItem(defaultItem(id)));
 }
 assert(!validItem({...defaultItem('pushup'),sets:0}));
 assert(!validItem({...defaultItem('pushup'),amount:1000}));
});
test('rotina é copiada e séries são registradas com carga real',()=>{
 const item={...defaultItem('flatPress'),sets:2};
 let state=startSession(empty(),[item,defaultItem('squat')],'Treino','test');
 item.amount=1;
 assert.equal(currentItem(state.active).amount,10);
 assert.equal(startSession(state,[item],'Outro','second'),state);
 assert.equal(recordSet(state,0),state);
 assert.equal(recordSet(state,10,1001),state);
 state=recordSet(state,9,12.5,1000);
 assert.equal(state.active.phase,'rest');
 assert.equal(secondsLeft(state.active,2000),59);
 assert.equal(recordSet(state,4),state);
 state=recordSet(clearRest(state),8,12.5,1000);
 assert.equal(currentItem(state.active).id,'squat');
 state=finishSession(reviewSession(state));
 assert.equal(state.active,null);
 assert.equal(state.history[0].complete,false);
 assert.deepEqual(state.history[0].entries.map(e=>e.actual),[9,8]);
});
test('cronômetro retoma após serialização e conclui um treino uma vez',()=>{
 const item={...defaultItem('sled'),sets:1};
 let state=startSession(empty(),[item],'Trenó','sled-test','2026-12-06');
 assert.equal(recordSet(state,null,null,1000),state);
 state=toggleTimer(state,1000);
 state=toggleTimer(JSON.parse(JSON.stringify(state)),11000);
 assert.equal(secondsLeft(state.active,99999),20);
 state=toggleTimer(state,2000);
 assert.equal(secondsLeft(state.active,25000),0);
 state=recordSet(state,null,null,25000);
 assert.equal(state.history.length,0);
 assert.equal(state.active.review,true);
 state=finishSession(state);
 assert.equal(state.history[0].entries[0].actual,30);
 assert.equal(state.history[0].complete,true);
 assert.equal(finishSession(state),state);
});
test('datas locais e início da semana',()=>{
 const monday=new Date(2026,11,7,0,15);
 assert.equal(weekday(monday),0);
 assert.equal(localDate(monday),'2026-12-07');
});

test('desfazer restaura série, repetições e carga após reabrir',()=>{
 let state=startSession(empty(),[defaultItem('curl')],'Braços','undo');
 state=recordSet(state,8,5,1000);
 assert.equal(state.active.phase,'rest');
 state=normalize(JSON.parse(JSON.stringify(state)));
 state=adjustRest(state,'pause',6000);
 assert.equal(secondsLeft(state.active,9999),55);
 state=adjustRest(state,15,6000);
 assert.equal(secondsLeft(state.active),70);
 state=undoSet(state);
 assert.equal(state.active.entries.length,0);
 assert.equal(state.active.series,1);
 assert.equal(state.active.deadline,null);
 assert.equal(state.active.reps,8);
 assert.equal(state.active.load,5);
 state=recordSet(state,9,5,7000);
 assert.equal(state.active.entries[0].actual,9);
});

test('modo teste e sessões descartadas ficam fora do histórico',()=>{
 let state=startSession(empty(),[{...defaultItem('curl'),sets:1}],'Teste','demo','2026-12-06',true);
 state=recordSet(state,8,4);
 assert.equal(state.active.review,true);
 assert.equal(normalize(state).active,null);
 assert.equal(finishSession(state).history.length,0);
});

test('revisão corrige, salva parcial e restaura exclusão de um registro antigo',()=>{
 const item={...defaultItem('curl'),sets:2,rest:0};
 let state=startSession(empty(),[item],'Treino','old','2026-12-06');
 state=recordSet(state,8,5);
 state=recordSet(state,0,null,Date.now(),true);
 state=editResult(state,null,0,7,4);
 assert.equal(state.active.entries[0].actual,7);
 state=finishSession(state);
 assert.equal(state.history[0].complete,false);
 assert.equal(state.history[0].entries.length,1);
 state=deleteWorkout(state,'old');
 assert.equal(state.history.length,0);
 state=restoreWorkout(normalize(state));
 assert.equal(state.history[0].entries[0].actual,7);
 assert.equal(state.deleted,null);
});

test('dados v1 permanecem acessíveis ao migrar',()=>{
 const item=defaultItem('pushup');
 const restored=normalize({plans:{0:{title:'Segunda',items:[item],rest:false}},active:null,
  model:'male',history:[{id:'v1',date:'2026-12-06',title:'Flexões',complete:true,
   entries:[{id:'pushup',series:1,mode:'reps',actual:6,load:null}]}]});
 assert.equal(restored.model,'male');
 assert.equal(restored.plans[0].items[0].id,'pushup');
 assert.equal(restored.history[0].entries[0].actual,6);
 assert.equal(restored.settings.rest,60);
 assert.equal(normalize({...restored,plans:{0:{items:[{id:'invalid'}]}}}),null);
});

test('evolução usa dados registrados e separa carga, repetições e tempo', async()=>{
 const {previousResult,exerciseProgress}=await import('../model.js');
 const history=[
  {date:'2026-12-06',entries:[{id:'row',mode:'reps',actual:12,load:10},{id:'row',mode:'reps',actual:10,load:12}]},
  {date:'2026-12-04',entries:[{id:'row',mode:'reps',actual:8,load:9},{id:'sled',mode:'time',actual:20,load:null}]},
  {date:'2026-12-06',entries:[{id:'row',mode:'reps',actual:15,load:null}]}
 ];
 assert.equal(previousResult(history,'row','reps').load,12);
 assert.equal(previousResult(history,'row','time'),null);
 assert.deepEqual(exerciseProgress(history,'row','load').map(p=>p.value),[9,12]);
 assert.deepEqual(exerciseProgress(history,'row','reps').map(p=>p.value),[8,15]);
 assert.deepEqual(exerciseProgress(history,'sled','time').map(p=>p.value),[20]);
 assert.deepEqual(normalize({...empty(),favorites:['row','row','inexistente']}).favorites,['row']);
});
