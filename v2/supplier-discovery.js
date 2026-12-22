'use strict';
const {HOSTS}=require('./supplier-search');
// Discovery is intentionally limited to public, supplier-owned sitemap URLs.
// No customer identifiers, paid search API or checkout operations.
function createDiscovery({fetchImpl=globalThis.fetch,maxMaps=12,maxUrls=3}={}){
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const allowed=(value,host)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&[host,'www.'+host].includes(u.hostname);}catch{return false;}};
 return async function findUrls({host,query,product,signal}){
 if(!Object.values(HOSTS).includes(host))return [];
 const term=query??product?.name;
 if(typeof term!=='string'||!term.trim())return [];
 const tokens=norm(product?.name??term.replace(/\b\d+\s*ml\b/gi,'')).split(' ').filter(t=>(t.length>2||/^\d+$/.test(t))&&!['eau','parfum','toilette','extrait','edp','edt','edc'].includes(t));
 if(!tokens.length)return [];
 const queue=['https://'+host+'/sitemap.xml','https://www.'+host+'/sitemap.xml'],seen=new Set(),matches=new Set();
 while(queue.length&&seen.size<maxMaps&&matches.size<maxUrls){
 const url=queue.shift();if(seen.has(url)||!allowed(url,host))continue;seen.add(url);
 if(signal?.aborted)throw Error('aborted');
 try{
 const res=await fetchImpl(url,{signal,redirect:'error',headers:{Accept:'application/xml,text/xml'}});
 if(!res.ok||!allowed(res.url||url,host))continue;
 const xml=await res.text();if(xml.length>5000000)continue;
 const index=/<(?:\w+:)?sitemapindex\b/i.test(xml);
 for(const m of xml.matchAll(/<(?:\w+:)?loc\s*>([^<]+)<\/(?:\w+:)?loc>/gi)){
 const link=m[1].trim().replace(/&amp;/g,'&');if(!allowed(link,host))continue;
 if(index){if(queue.length<maxMaps*4&&!seen.has(link))queue.push(link);continue;}
 const path=norm(decodeURIComponent(new URL(link).pathname));
 if(tokens.every(t=>path.split(' ').includes(t)))matches.add(link);
 if(matches.size>=maxUrls)break;
 }
 }catch(e){if(signal?.aborted)throw e;}
 }
 return [...matches];
 };
}
module.exports={createDiscovery};
