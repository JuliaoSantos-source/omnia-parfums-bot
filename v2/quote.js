'use strict';
// Pure quotation engine. Supplier adapters must provide verified offers.
const SUPPLIERS = new Set(['druni','perfumeria','beautinow','perfumes-e-companhia']);
const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function quote(product, offers, config = {}) {
  const { transport = 15, exchange = 1320, markup = .30 } = config;
  if (![transport, exchange, markup].every(Number.isFinite) || transport < 0 || exchange <= 0 || markup < 0) throw new Error('Invalid pricing configuration');
  if (!product || !product.name || !product.concentration || !Number.isFinite(product.ml) || product.ml <= 0) throw new Error('Incomplete product identity');
  const valid = new Map();
  for (const o of offers) {
    if (!SUPPLIERS.has(o.supplier) || o.inStock !== true || o.currency !== 'EUR' || o.verified !== true || !Number.isFinite(o.price) || o.price <= 0 || !o.url || normalize(o.name) !== normalize(product.name) || normalize(o.concentration) !== normalize(product.concentration) || o.ml !== product.ml || o.format !== 'retail') continue;
    let u; try { u = new URL(o.url); } catch { continue; }
    const hosts = {druni:'druni.pt',perfumeria:'perfumeria.com',beautinow:'beautinow.com','perfumes-e-companhia':'perfumesecompanhia.pt'};
    const h = hosts[o.supplier];
    if (u.protocol !== 'https:' || !(u.hostname === h || u.hostname === 'www.'+h)) continue;
    if (!valid.has(o.supplier) || valid.get(o.supplier).price > o.price) valid.set(o.supplier,o);
  }
  const matched = [...valid.values()].sort((a,b)=>a.price-b.price);
  if (matched.length < 2) return {status:'manual_review',reason:'insufficient_verified_offers',offers:matched};
  const n=matched.length, mid=Math.floor(n/2);
  const median=n%2?matched[mid].price:(matched[mid-1].price+matched[mid].price)/2;
  const priceKz=Math.round((median+transport)*exchange*(1+markup));
  const costKz=Math.round((matched[0].price+transport)*exchange);
  return {status:'indicative',product,medianEUR:median,priceKz,costKz,grossProfitKz:priceKz-costKz,bestOffer:matched[0],offers:matched,config:{transport,exchange,markup}};
}
module.exports={quote};
