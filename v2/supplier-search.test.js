'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createSupplierSearch,HOSTS}=require('./supplier-search');
const {extract}=require('./supplier-adapters');
const product={name:'Loewe 7 Cobalt',concentration:'EDP',ml:50};
const offer=(url,price)=>({...product,url,price,verified:true,inStock:true,currency:'EUR',format:'retail'});
test('one lowest valid offer per authorized supplier',async()=>{
 const search=createSupplierSearch({
 discover:async({host})=>['https://'+host+'/a','https://'+host+'/b','https://'+host+'/c','https://example.com/a'],
 verify:async({url})=>{assert.notEqual(new URL(url).hostname,'example.com');return url.endsWith('/c')?{...offer(url,1),ml:100}:offer(url,url.endsWith('/a')?80:60);}
 });
 const result=await search(product);
 assert.equal(result.length,4);
 assert.deepEqual(result.map(x=>x.supplier),Object.keys(HOSTS));
 assert.ok(result.every(x=>x.price===60));
});
test('supplier failure does not suppress other suppliers',async()=>{
 const search=createSupplierSearch({discover:async({supplier,host})=>{if(supplier==='druni')throw Error('offline');return ['https://'+host+'/a'];},verify:async({url})=>offer(url,80)});
 assert.equal((await search(product)).length,3);
});
const url='https://druni.pt/a';
const node={ '@type':'Product',name:'Loewe 7 Cobalt Eau de Parfum 50 ml',offers:{'@type':'Offer',priceCurrency:'EUR',price:'58.95',availability:'https://schema.org/InStock'}};
const html=n=>'<script type="application/ld+json">'+JSON.stringify(n)+'</script>';
test('extract only exact retail variant with stock',()=>{
 assert.equal(extract(html(node),url,product).price,58.95);
 for(const name of ['Loewe 7 Cobalt Eau de Parfum 100 ml','Loewe 7 Cobalt Eau de Parfum 50 ml Tester','Mancera Eau de Parfum 50 ml'])assert.equal(extract(html({...node,name}),url,product),null);
 assert.equal(extract(html({...node,offers:{...node.offers,availability:'https://schema.org/OutOfStock'}}),url,product),null);
 assert.equal(extract(html([node,node]),url,product),null);
});

test('reject localized refill descriptions even with exact retail title',()=>{
 for(const description of ['Recarga 50 ml','Recambio 50 ml','Recharge 50 ml'])assert.equal(extract(html({...node,description}),url,product),null);
 assert.equal(extract(html({...node,description:'Frasco recarregável'}),url,product).price,58.95);
});
