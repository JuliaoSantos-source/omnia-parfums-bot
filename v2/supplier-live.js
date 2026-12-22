'use strict';
const {createDiscovery}=require('./supplier-discovery');
const {createAdapters}=require('./supplier-adapters');
const {createSupplierSearch}=require('./supplier-search');
function createLiveSupplierSearch({fetchImpl=globalThis.fetch,timeoutMs=10000}={}){
 const findUrls=createDiscovery({fetchImpl});
 return createSupplierSearch({...createAdapters({findUrls,fetchImpl}),timeoutMs});
}
module.exports={createLiveSupplierSearch};
