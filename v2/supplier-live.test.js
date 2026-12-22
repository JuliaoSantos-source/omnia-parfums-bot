'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createLiveSupplierSearch}=require('./supplier-live');
const {HOSTS}=require('./supplier-search');
test('composed search verifies exact retail offer on each authorized host',async()=>{
 const product={name:'Mancera French Riviera',concentration:'EDP',ml:100};
 const fetchImpl=async url=>{
 const u=new URL(url);
 assert.ok(Object.values(HOSTS).some(h=>u.hostname===h||u.hostname==='www.'+h));
 const link='https://'+u.hostname+'/mancera-french-riviera';
 const html='<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Mancera French Riviera Eau de Parfum 100 ml',offers:{'@type':'Offer',price:100,priceCurrency:'EUR',availability:'https://schema.org/InStock'}})+'</script>';
 return {ok:true,url,headers:{get:()=> 'text/html'},text:async()=>u.pathname==='/sitemap.xml'?'<urlset><url><loc>'+link+'</loc></url></urlset>':html};
 };
 const offers=await createLiveSupplierSearch({fetchImpl})(product);
 assert.deepEqual(offers.map(o=>o.supplier).sort(),Object.keys(HOSTS).sort());
 assert.ok(offers.every(o=>o.price===100&&o.ml===100&&o.verified));
});
