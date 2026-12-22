'use strict';
const {quote}=require('./quote');
const sameProduct=(a,b)=>Boolean(a&&b&&a.name===b.name&&a.concentration===b.concentration&&a.ml===b.ml);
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
 if(intent.kind==='quote'&&result.kind!=='quote'){state.product=null;state.lastQuotation=null;}
 if(intent.kind==='recommend'){state.product=null;state.lastQuotation=null;}
 if(intent.kind==='order'){
 const product=intent.product||state.product;
 const q=state.lastQuotation;
 result={kind:'order_review',product,quotation:q?.status==='indicative'&&sameProduct(product,q.product)?q:null};
 }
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
