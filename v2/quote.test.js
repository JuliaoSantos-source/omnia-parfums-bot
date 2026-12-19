'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {quote}=require('./quote');
const p={name:'Loewe 7 Cobalt',concentration:'EDP',ml:50};
const offers=[['druni','druni.pt',58.95],['perfumeria','perfumeria.com',76.95],['perfumes-e-companhia','perfumesecompanhia.pt',75.1]].map(([supplier,host,price])=>({...p,supplier,url:'https://'+host+'/test',price,currency:'EUR',verified:true,inStock:true,format:'retail'}));
test('median and markup',()=>{const r=quote(p,offers);assert.equal(r.priceKz,154612);assert.equal(r.grossProfitKz,56998);});
for(const [name,change] of Object.entries({volume:{ml:100},identity:{name:'Mancera'},stock:{inStock:false},verification:{verified:false},tester:{format:'tester'},currency:{currency:'USD'},domain:{url:'https://example.com/test'}})){
test('reject '+name,()=>assert.equal(quote(p,[offers[0],{...offers[1],...change}]).status,'manual_review'));
}
test('duplicate supplier is not independent evidence',()=>assert.equal(quote(p,[offers[0],{...offers[0],price:50}]).status,'manual_review'));
