/* global SEMANTIC */
'use strict';

// Semantic layer: named hierarchies and metric catalogue
const SEMANTIC = {
  hierarchies: {
    time:      ['year','q','month','season'],
    geography: ['region','state','city','store'],
    product:   ['category','subcategory','collection','sku_id'],
    promotion: ['promo_id','type'],
  },
  metrics: [
    { id:'revenue',      label:'Net Revenue',       format:'inr',  description:'Net sales after discounts' },
    { id:'units',        label:'Units Sold',         format:'num',  description:'Total units transacted' },
    { id:'margin',       label:'Gross Margin',       format:'inr',  description:'Revenue minus cost of goods' },
    { id:'margin_pct',   label:'Margin %',           format:'pct',  description:'Gross margin as % of net revenue' },
    { id:'asp',          label:'Avg Selling Price',  format:'inr',  description:'Net revenue per unit sold' },
    { id:'discount_pct', label:'Discount %',         format:'pct',  description:'Discount as % of MRP' },
    { id:'sell_through', label:'Sell-through %',     format:'pct',  description:'Units sold / (units sold + ending stock)' },
    { id:'wos',          label:'Weeks of Stock',     format:'num',  description:'Weeks of inventory at current demand rate' },
    { id:'stockout_rate',label:'Stockout Rate',      format:'pct',  description:'% of SKU-store combos in critical stock position' },
  ],
  // Lookup metric metadata
  getMeta(id) { return this.metrics.find(m=>m.id===id) || { id, label:id, format:'num' }; },
  fmt(val, fmt) {
    switch(fmt) {
      case 'inr': return METRICS.fmtINR(val);
      case 'pct': return `${val.toFixed(1)}%`;
      default:    return METRICS.fmtNum(val);
    }
  },
};
