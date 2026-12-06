import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,byId,defaultItem,presets} from '../catalog.js';
import {empty,startSession,currentItem,toggleTimer,secondsLeft,clearRest,recordSet,finishSession,validItem,weekday,localDate} from '../model.js';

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
 state=finishSession(state);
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
 assert.equal(state.history[0].entries[0].actual,30);
 assert.equal(state.history[0].complete,true);
 assert.equal(finishSession(state),state);
});
test('datas locais e início da semana',()=>{
 const monday=new Date(2026,11,7,0,15);
 assert.equal(weekday(monday),0);
 assert.equal(localDate(monday),'2026-12-07');
});
