/* global METRICS */
'use strict';

const METRICS = {
  // ── Aggregators ───────────────────────────────────────────
  sum(rows, field)  { return rows.reduce((a,r) => a + (r[field]||0), 0); },
  avg(rows, field)  { return rows.length ? METRICS.sum(rows,field)/rows.length : 0; },
  count(rows)       { return rows.length; },

  // ── Core Sales Metrics ────────────────────────────────────
  units(rows)       { return METRICS.sum(rows,'units'); },
  grossSales(rows)  { return METRICS.sum(rows,'gross_sales'); },
  netSales(rows)    { return METRICS.sum(rows,'net_sales'); },
  discountAmt(rows) { return METRICS.sum(rows,'discount_amt'); },
  costAmt(rows)     { return METRICS.sum(rows,'cost_amt'); },
  margin(rows)      { return METRICS.sum(rows,'margin'); },

  asp(rows) {
    const u = METRICS.units(rows);
    return u ? METRICS.netSales(rows)/u : 0;
  },
  discountPct(rows) {
    const g = METRICS.grossSales(rows);
    return g ? METRICS.discountAmt(rows)/g*100 : 0;
  },
  marginPct(rows) {
    const n = METRICS.netSales(rows);
    return n ? METRICS.margin(rows)/n*100 : 0;
  },

  // ── Inventory Metrics ─────────────────────────────────────
  stockOnHand(invRows) { return METRICS.sum(invRows,'stock_on_hand'); },
  avgWoS(invRows)      {
    const r = invRows.filter(r=>r.wos < 99);
    return r.length ? Math.round(METRICS.avg(r,'wos')) : 99;
  },
  stockoutRate(invRows) {
    const critical = invRows.filter(r=>r.stockout_risk==='critical').length;
    return invRows.length ? critical/invRows.length*100 : 0;
  },
  sellThrough(salesRows, invRows) {
    const sold  = METRICS.units(salesRows);
    const stock = METRICS.stockOnHand(invRows);
    const total = sold + stock;
    return total ? sold/total*100 : 0;
  },

  // ── Period Comparison ─────────────────────────────────────
  vsoPct(current, prior) {
    if (!prior) return null;
    return (current - prior) / prior * 100;
  },

  // ── Lost Sales Estimate ───────────────────────────────────
  lostSalesEst(invRows, avgAsp) {
    const stockouts = invRows.filter(r=>r.stockout_risk==='critical');
    return stockouts.length * avgAsp * 2; // Rough: 2 weeks of lost demand
  },

  // ── Formatters ────────────────────────────────────────────
  fmtINR(v) {
    if (v >= 10000000) return `₹${(v/10000000).toFixed(1)}Cr`;
    if (v >= 100000)   return `₹${(v/100000).toFixed(1)}L`;
    if (v >= 1000)     return `₹${(v/1000).toFixed(1)}K`;
    return `₹${Math.round(v).toLocaleString('en-IN')}`;
  },
  fmtNum(v) {
    if (v >= 1000000) return `${(v/1000000).toFixed(1)}M`;
    if (v >= 1000)    return `${(v/1000).toFixed(1)}K`;
    return Math.round(v).toLocaleString('en-IN');
  },
  fmtPct(v) { return `${v>=0?'+':''}${v.toFixed(1)}%`; },
  fmtDelta(v) {
    if (v === null || v === undefined) return '—';
    const sign = v >= 0 ? '+' : '';
    return `${sign}${v.toFixed(1)}%`;
  },
  deltaClass(v) {
    if (v === null) return 'neutral';
    return v > 0 ? 'up' : v < 0 ? 'down' : 'neutral';
  },
};
