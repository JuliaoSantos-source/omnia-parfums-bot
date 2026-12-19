'use strict';
const {quote}=require('./quote');
function createConversation({store,interpret,recommend,search,render}){
 for(const f of [interpret,recommend,search,render])if(typeof f!=='function')throw Error('Missing adapter');
 return async function handle(customerId,message){
 let response;
 await store.update(customerId,async state=>{
 const intent=await interpret({message,history:state.history,preferences:state.preferences,product:state.product});
 let result={kind:'clarify'};
 if(intent.kind==='recommend')result={kind:'recommend',candidates:await recommend(intent,state)};
 if(intent.kind==='quote'&&intent.product?.name&&intent.product?.concentration&&Number.isFinite(intent.product.ml)){
 result={kind:'quote',quotation:quote(intent.product,await search(intent.product))};state.product=intent.product;
 }
 if(intent.kind==='order')result={kind:'order_review',product:state.product,quotation:state.lastQuotation||null};
 if(result.kind==='quote')state.lastQuotation=result.quotation;
 if(intent.preferences&&typeof intent.preferences==='object')state.preferences={...state.preferences,...intent.preferences};
 response=await render({intent,result,state});
 state.history=[...state.history,{role:'user',content:message},{role:'assistant',content:response}].slice(-40);
 return state;
 });
 return response;
 };
}
module.exports={createConversation};
// Adapters must enforce sales-policy.md; no live WhatsApp sends or orders here.
