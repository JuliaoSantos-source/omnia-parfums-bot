'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {SessionStore}=require('./session-store');
const {createConversation}=require('./conversation');
test('recommendations preserve preferences across restart and isolate customers',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'omnia-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const make=()=>createConversation({
 store:new SessionStore(dir),
 interpret:async ({message,preferences})=>({kind:'recommend',preferences:message==='fresco'?{family:'fresh'}:preferences}),
 recommend:async (intent,state)=>[intent.preferences.family||'unknown'],
 search:async()=>{throw Error('Unexpected search');},
 render:async ({result})=>result.candidates[0]
 });
 assert.equal(await make()('a','fresco'),'fresh');
 assert.equal(await make()('a','mais opções'),'fresh');
 assert.equal(await make()('b','mais opções'),'unknown');
 assert.equal((await new SessionStore(dir).read('a')).history.length,4);
});
test('ambiguous quote does not search and order remains review only',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'omnia-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const handle=createConversation({store:new SessionStore(dir),
 interpret:async ({message})=>message==='order'?{kind:'order'}:{kind:'quote',product:{name:'Loewe'}},
 recommend:async()=>[],search:async()=>{throw Error('Unexpected search');},
 render:async ({result})=>JSON.stringify(result)});
 assert.equal(JSON.parse(await handle('a','foto')).kind,'clarify');
 const order=JSON.parse(await handle('a','order'));
 assert.equal(order.kind,'order_review');assert.equal(order.quotation,null);
});
