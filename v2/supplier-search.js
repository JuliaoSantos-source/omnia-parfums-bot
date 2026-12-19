'use strict';
const HOSTS={druni:'druni.pt',perfumeria:'perfumeria.com',beautinow:'beautinow.com','perfumes-e-companhia':'perfumesecompanhia.pt'};
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function createSupplierSearch({discover,verify,timeoutMs=10000}){
 if(typeof discover!=='function'||typeof verify!=='function')throw Error('Discovery and verification adapters required');
 async function timed(fn){const c=new AbortController();let timer;try{return await Promise.race([Promise.resolve().then(()=>fn(c.signal)),new Promise((_,reject)=>{timer=setTimeout(()=>{c.abort();reject(Error('timeout'));},timeoutMs);})]);}finally{clearTimeout(timer);}}
 function allowed(url,host){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&(u.hostname===host||u.hostname==='www.'+host);}catch{return false;}}
 return async function search(product){
 const batches=await Promise.all(Object.entries(HOSTS).map(async ([supplier,host])=>{
 try{
 const urls=await timed(signal=>discover({supplier,host,product,signal}));
 const results=await Promise.allSettled([...new Set(urls)].filter(u=>allowed(u,host)).slice(0,3).map(url=>timed(signal=>verify({supplier,url,product,signal}))));
 return results.filter(r=>r.status==='fulfilled').map(r=>r.value).filter(o=>o&&allowed(o.url,host)&&o.verified===true&&o.inStock===true&&o.currency==='EUR'&&o.format==='retail'&&Number.isFinite(o.price)&&o.price>0&&normalize(o.name)===normalize(product.name)&&normalize(o.concentration)===normalize(product.concentration)&&o.ml===product.ml).map(o=>({...o,supplier}));
 }catch{return [];}
 }));
 // One verified retail offer per supplier; use the lowest available price.
 return batches.flatMap(offers=>offers.length?[offers.reduce((best,o)=>o.price<best.price?o:best)]:[]);
 };
}
module.exports={createSupplierSearch,HOSTS};
