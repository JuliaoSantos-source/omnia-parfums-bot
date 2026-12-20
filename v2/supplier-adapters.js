'use strict';
const {HOSTS}=require('./supplier-search');
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function allowed(url,host){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&[host,'www.'+host].includes(u.hostname);}catch{return false;}}
function extract(html,url,product){
 const nodes=[];
 function visit(n){if(Array.isArray(n))return n.forEach(visit);if(!n||typeof n!=='object')return;if([n['@type']].flat().includes('Product'))nodes.push(n);if(n['@graph'])visit(n['@graph']);if(n.hasVariant)visit(n.hasVariant);}
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){try{visit(JSON.parse(m[1]));}catch{}}
 const concentration={edp:'eau de parfum',edt:'eau de toilette',edc:'eau de cologne',parfum:'parfum',extrait:'extrait de parfum'}[norm(product.concentration)]||norm(product.concentration);
 const expected=[norm(product.name+' '+concentration+' '+product.ml+' ml'),norm(product.name+' '+product.concentration+' '+product.ml+' ml')];
 const matches=[];
 for(const n of nodes){
 const title=norm(n.name).replace(/(\d)ml\b/g,'$1 ml');
 if(!expected.includes(title)||/\b(tester|sample|amostra|decant|refill|recargas?|recambios?|recharges?)\b/i.test(String(n.name)+' '+String(n.description||'')))continue;
 const offers=[n.offers].flat().filter(Boolean);
 if(offers.length!==1)continue;
 const o=offers[0];
 if(o['@type']!=='Offer'||o.priceCurrency!=='EUR'||!['https://schema.org/InStock','http://schema.org/InStock','InStock'].includes(o.availability)||!/^\d+(\.\d+)?$/.test(String(o.price)))continue;
 if(o.url&&new URL(o.url,url).href!==new URL(url).href)continue;
 const price=Number(o.price);if(!Number.isFinite(price)||price<=0)continue;
 matches.push({...product,url,price,currency:'EUR',verified:true,inStock:true,format:'retail'});
 }
 return matches.length===1?matches[0]:null;
}
function createAdapters({findUrls,fetchImpl=globalThis.fetch}){
 if(typeof findUrls!=='function'||typeof fetchImpl!=='function')throw Error('Missing discovery or fetch');
 return {
 async discover({supplier,host,product,signal}){if(HOSTS[supplier]!==host)return [];const urls=await findUrls({host,query:product.name+' '+product.concentration+' '+product.ml+' ml',signal});return Array.isArray(urls)?urls.filter(u=>allowed(u,host)):[];},
 async verify({supplier,url,product,signal}){const host=HOSTS[supplier];if(!host||!allowed(url,host))return null;const r=await fetchImpl(url,{signal,redirect:'error',headers:{Accept:'text/html'}});if(!r.ok||!allowed(r.url||url,host)||!String(r.headers.get('content-type')).includes('text/html'))return null;const html=await r.text();if(html.length>3000000)return null;return extract(html,url,product);}
 };
}
module.exports={createAdapters,extract};
