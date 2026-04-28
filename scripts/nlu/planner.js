/* global NLU_PLANNER */
'use strict';

const NLU_PLANNER = (() => {

  function plan(parsed) {
    const { intents, categories, cities, region, period, topN, store } = parsed;
    const cat  = categories[0] || 'all';
    const city = cities[0]     || null;
    const reg  = region        || 'all';
    const filters = { period, region: reg, category: cat, city };

    const primaryIntent = intents[0];

    switch(primaryIntent) {
      case 'STORE_PERF':
      case 'OVERVIEW': {
        const rows = CUBE.storePerformance(filters);
        const top  = rows.slice(0, topN);
        return { type:'STORE_TABLE', rows: top, filters, title: `Top ${topN} Stores by Revenue`, metric:'revenue' };
      }

      case 'SKU_AVAIL':
      case 'INVENTORY': {
        const recs = CUBE.replenishmentRecs(filters);
        const filtered = city ? recs.filter(r=>r.store.city===city) : recs.slice(0,topN);
        return { type:'REPLENISH_TABLE', rows: filtered.slice(0,topN), filters, title:`Replenishment Priorities${city?` – ${city}`:''}` };
      }

      case 'SLOW_MOVERS': {
        const inv = CUBE.inventorySummary(filters);
        const excess = inv.rows.filter(r=>r.wos>12).map(r=>({
          ...r,
          store: CUBE.store(r.store_id),
          product: CUBE.product(r.sku_id),
        })).sort((a,b)=>b.wos-a.wos).slice(0,topN);
        return { type:'SLOW_MOVERS_TABLE', rows: excess, filters, title:`Slow Movers – Excess Inventory` };
      }

      case 'PROMO_IMPACT': {
        const rows = CUBE.promoImpact();
        return { type:'PROMO_TABLE', rows: rows.slice(0,topN), filters, title:'Promotion Impact Analysis' };
      }

      case 'OPPORTUNITY': {
        const recs = CUBE.replenishmentRecs(filters);
        return { type:'OPPORTUNITY_TABLE', rows: recs.slice(0,topN), filters, title:`Top ${topN} Revenue Uplift Opportunities` };
      }

      case 'FORECAST': {
        // Pick a default SKU + store or from filters
        const p = cat !== 'all' ? DIMENSIONS.PRODUCTS.find(p=>p.category===cat) : DIMENSIONS.PRODUCTS[0];
        const s = store || (city ? DIMENSIONS.STORES.find(st=>st.city===city) : DIMENSIONS.STORES[0]);
        const fc = p && s ? CUBE.demandForecast(p.sku_id, s.id, 8) : [];
        return { type:'FORECAST_CHART', rows: fc, filters, title:`8-Week Demand Forecast`, product:p, store:s };
      }

      case 'CATEGORY_PERF': {
        const rows = CUBE.categoryPerformance(filters);
        return { type:'CATEGORY_TABLE', rows, filters, title:'Category Performance' };
      }

      case 'MARGIN': {
        const rows = CUBE.skuPerformance(filters).sort((a,b)=>b.margin_pct-a.margin_pct).slice(0,topN);
        return { type:'SKU_TABLE', rows, filters, title:`Top SKUs by Margin %` };
      }

      case 'DIAGNOSE': {
        const stRows = CUBE.storePerformance(filters);
        const bottom = stRows.slice(-5);
        return { type:'DIAGNOSE', rows: bottom, filters, title:'Underperforming Stores – Diagnostic' };
      }

      case 'COMPARE': {
        const curr = CUBE.globalKPIs(filters);
        return { type:'KPI_COMPARE', data: curr, filters, title:'Period Comparison' };
      }

      case 'RECOMMENDATION': {
        const recs = [...CUBE.replenishmentRecs(filters), ...CUBE.transferRecs()];
        return { type:'REC_TABLE', rows: recs.slice(0,topN), filters, title:'Recommended Actions' };
      }

      default: {
        const kpis = CUBE.globalKPIs(filters);
        return { type:'KPI_SUMMARY', data: kpis, filters, title:'Business Overview' };
      }
    }
  }

  return { plan };
})();
