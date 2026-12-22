const test=require('node:test');
const assert=require('node:assert/strict');
const {createDiscovery}=require('./supplier-discovery');
test('traverses supplier sitemap and rejects external URLs',async()=>{
 const calls=[];
 const find=createDiscovery({fetchImpl:async url=>{calls.push(url);return {ok:true,url,text:async()=>url.endsWith('/sitemap.xml')?'<sitemapindex><sitemap><loc>https://beautinow.com/products.xml</loc></sitemap><sitemap><loc>https://example.org/products.xml</loc></sitemap></sitemapindex>':'<urlset><url><loc>https://beautinow.com/product/mancera-french-riviera</loc></url><url><loc>https://example.org/mancera-french-riviera</loc></url></urlset>'};}});
 assert.deepEqual(await find({host:'beautinow.com',query:'Mancera French Riviera EDP 100 ml'}),['https://beautinow.com/product/mancera-french-riviera']);
 assert.ok(calls.every(u=>new URL(u).hostname.endsWith('beautinow.com')));
 assert.deepEqual(await find({host:'example.org',query:'Mancera'}),[]);
});

test('accepts product object from supplier search',async()=>{
 const find=createDiscovery({fetchImpl:async url=>({ok:true,url,text:async()=>'<urlset><url><loc>https://beautinow.com/product/mancera-french-riviera</loc></url></urlset>'})});
 assert.deepEqual(await find({host:'beautinow.com',product:{name:'Mancera French Riviera',ml:100,concentration:'EDP'}}),['https://beautinow.com/product/mancera-french-riviera']);
 assert.deepEqual(await find({host:'beautinow.com'}),[]);
});
