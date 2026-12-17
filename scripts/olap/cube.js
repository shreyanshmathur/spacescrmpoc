/* global CUBE */
'use strict';

const CUBE = (() => {
  // ── Helpers ────────────────────────────────────────────────
  const store  = id => DIMENSIONS.STORES.find(s=>s.id===id);
  const product = id => DIMENSIONS.PRODUCTS.find(p=>p.sku_id===id);
  const month  = key => DIMENSIONS.MONTHS.find(m=>m.key===key);

  // ── Period Filter ──────────────────────────────────────────
  function periodKeys(period) {
    const all = DIMENSIONS.MONTHS.map(m=>m.key);
    const latest = DIMENSIONS.MONTHS[DIMENSIONS.MONTHS.length - 1].key;
    const idx = all.indexOf(latest);
    switch(period) {
      case 'month':   return all.slice(idx, idx+1);
      case 'quarter': return all.slice(Math.max(0,idx-2), idx+1);
      case 'ytd':     return all.filter(k=>k.startsWith('2026'));
      case 'l3m':     return all.slice(Math.max(0,idx-2), idx+1);
      case 'l6m':     return all.slice(Math.max(0,idx-5), idx+1);
      case 'l12m':    return all.slice(Math.max(0,idx-11), idx+1);
      default:        return all.slice(Math.max(0,idx-5), idx+1);
    }
  }

  function priorKeys(period) {
    const curr = periodKeys(period);
    const all  = DIMENSIONS.MONTHS.map(m=>m.key);
    const firstIdx = all.indexOf(curr[0]);
    const len = curr.length;
    const startIdx = Math.max(0, firstIdx - len);
    return all.slice(startIdx, firstIdx);
  }

  // ── Core Filter ────────────────────────────────────────────
  function filterSales({ period='l6m', region='all', category='all', storeId=null, skuId=null, city=null } = {}) {
    const keys = periodKeys(period);
    return FACTS.SALES.filter(f => {
      if (!keys.includes(f.month_key)) return false;
      if (storeId && f.store_id !== storeId) return false;
      if (skuId   && f.sku_id   !== skuId)   return false;
      const s = store(f.store_id);
      if (region !== 'all' && s.region !== region) return false;
      if (city   && s.city !== city) return false;
      const p = product(f.sku_id);
      if (category !== 'all' && p.category !== category) return false;
      return true;
    });
  }

  function filterInventory({ period='l6m', region='all', category='all', storeId=null, skuId=null } = {}) {
    const keys = periodKeys(period);
    return FACTS.INVENTORY.filter(f => {
      if (!keys.includes(f.month_key)) return false;
      if (storeId && f.store_id !== storeId) return false;
      if (skuId   && f.sku_id   !== skuId)   return false;
      const s = store(f.store_id);
      if (region !== 'all' && s.region !== region) return false;
      const p = product(f.sku_id);
      if (category !== 'all' && p.category !== category) return false;
      return true;
    });
  }

  // ── Roll-up by dimension ───────────────────────────────────
  function rollup(rows, groupFn) {
    const map = new Map();
    for (const r of rows) {
      const key = groupFn(r);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return map;
  }

  // ── Store Performance ──────────────────────────────────────
  function storePerformance(filters={}) {
    const sales = filterSales(filters);
    const inv   = filterInventory(filters);

    const bySt  = rollup(sales, r=>r.store_id);
    const byStI = rollup(inv,   r=>r.store_id);

    // Latest month in period for point-in-time stock metrics
    const latestKey = inv.reduce((mx, r) => r.month_key > mx ? r.month_key : mx, '');

    return DIMENSIONS.STORES.map(s => {
      const sRows   = bySt.get(s.id) || [];
      const iRows   = byStI.get(s.id) || [];
      const iLatest = iRows.filter(r => r.month_key === latestKey);

      return {
        store: s,
        revenue:      METRICS.netSales(sRows),
        units:        METRICS.units(sRows),
        margin_pct:   METRICS.marginPct(sRows),
        asp:          METRICS.asp(sRows),
        discount_pct: METRICS.discountPct(sRows),
        wos:          METRICS.avgWoS(iLatest),
        stockout_rate:METRICS.stockoutRate(iLatest),
        sell_through: METRICS.sellThrough(sRows, iLatest),
      };
    }).sort((a,b) => b.revenue - a.revenue);
  }

  // ── SKU Performance ────────────────────────────────────────
  function skuPerformance(filters={}) {
    const sales = filterSales(filters);
    const inv   = filterInventory(filters);
    const bySku  = rollup(sales, r=>r.sku_id);
    const bySkuI = rollup(inv,   r=>r.sku_id);

    // Latest month within the period for point-in-time stock snapshot
    const latestKey = inv.reduce((mx, r) => r.month_key > mx ? r.month_key : mx, '');

    return DIMENSIONS.PRODUCTS.map(p => {
      const sRows     = bySku.get(p.sku_id) || [];
      const iRows     = bySkuI.get(p.sku_id) || [];
      // Use only the latest-month stock for sell-through denominator so
      // the metric doesn't grow artificially when the period window widens
      const iLatest   = iRows.filter(r => r.month_key === latestKey);
      return {
        product: p,
        revenue: METRICS.netSales(sRows),
        units:   METRICS.units(sRows),
        margin:  METRICS.margin(sRows),
        margin_pct: METRICS.marginPct(sRows),
        asp:        METRICS.asp(sRows),
        discount_pct:METRICS.discountPct(sRows),
        wos:        METRICS.avgWoS(iLatest),
        stockout_rate: METRICS.stockoutRate(iLatest),
        sell_through: METRICS.sellThrough(sRows, iLatest),
      };
    }).sort((a,b) => b.revenue - a.revenue);
  }

  // ── Category Performance ───────────────────────────────────
  function categoryPerformance(filters={}) {
    const sales = filterSales(filters);
    const byCat = rollup(sales, r => product(r.sku_id).category);
    return DIMENSIONS.CATEGORIES.map(cat => {
      const rows = byCat.get(cat) || [];
      return {
        category: cat,
        revenue: METRICS.netSales(rows),
        units:   METRICS.units(rows),
        margin:  METRICS.margin(rows),
        margin_pct: METRICS.marginPct(rows),
        discount_pct: METRICS.discountPct(rows),
      };
    }).sort((a,b)=>b.revenue-a.revenue);
  }

  // ── Monthly Trend ──────────────────────────────────────────
  function monthlyTrend(filters={}, metric='net_sales') {
    const allSales = filterSales({ ...filters, period:'l12m' });
    const byMonth  = rollup(allSales, r=>r.month_key);
    const keys = DIMENSIONS.MONTHS.map(m=>m.key);
    const l12  = keys.slice(-12);
    return l12.map(k => {
      const rows = byMonth.get(k) || [];
      return { month: k, label: (DIMENSIONS.MONTHS.find(m=>m.key===k)||{}).label||k,
        value: metric==='units' ? METRICS.units(rows) : METRICS.netSales(rows) };
    });
  }

  // ── Top N ──────────────────────────────────────────────────
  function topN(arr, field, n=5, dir='desc') {
    return [...arr].sort((a,b)=> dir==='desc' ? b[field]-a[field] : a[field]-b[field]).slice(0,n);
  }

  // ── Store × SKU Matrix ─────────────────────────────────────
  function storeSkuMatrix(filters={}) {
    const sales = filterSales(filters);
    const map = {};
    for (const r of sales) {
      const key = `${r.store_id}|${r.sku_id}`;
      if (!map[key]) map[key] = { store_id:r.store_id, sku_id:r.sku_id, units:0, revenue:0, margin:0 };
      map[key].units   += r.units;
      map[key].revenue += r.net_sales;
      map[key].margin  += r.margin;
    }
    return Object.values(map);
  }

  // ── Inventory Summary ──────────────────────────────────────
  function inventorySummary(filters={}) {
    const inv = filterInventory(filters);
    // Latest month within the filtered period for point-in-time counts
    const latestKey = inv.reduce((mx, r) => r.month_key > mx ? r.month_key : mx, '');
    const latest = inv.filter(r => r.month_key === latestKey);

    return {
      total_sku_store_pairs: latest.length,
      critical: latest.filter(r=>r.stockout_risk==='critical').length,
      low:      latest.filter(r=>r.stockout_risk==='low').length,
      ok:       latest.filter(r=>r.stockout_risk==='ok').length,
      excess:   latest.filter(r=>r.stockout_risk==='excess').length,
      // avg_wos averaged across ALL months in the period so it moves with the filter
      avg_wos:  METRICS.avgWoS(inv),
      rows:     latest,
    };
  }

  // ── Global KPIs ────────────────────────────────────────────
  function globalKPIs(filters={}) {
    const sales   = filterSales(filters);
    const prKeys  = priorKeys(filters.period||'l6m');
    const prFilts = { ...filters, period:'_prior' };
    const prior   = FACTS.SALES.filter(f => {
      if (!prKeys.includes(f.month_key)) return false;
      const s = store(f.store_id); const p = product(f.sku_id);
      if (filters.region && filters.region!=='all' && s.region!==filters.region) return false;
      if (filters.category && filters.category!=='all' && p.category!==filters.category) return false;
      return true;
    });

    const rev  = METRICS.netSales(sales);
    const pRev = METRICS.netSales(prior);
    const mgn  = METRICS.margin(sales);
    const pMgn = METRICS.margin(prior);
    const u    = METRICS.units(sales);
    const pU   = METRICS.units(prior);
    const inv  = inventorySummary(filters);

    return {
      revenue:      rev,
      revenue_delta: METRICS.vsoPct(rev, pRev),
      margin:       mgn,
      margin_pct:   METRICS.marginPct(sales),
      margin_delta:  METRICS.vsoPct(mgn, pMgn),
      units:        u,
      units_delta:   METRICS.vsoPct(u, pU),
      asp:          METRICS.asp(sales),
      discount_pct: METRICS.discountPct(sales),
      stockout_rate: inv.critical / (inv.total_sku_store_pairs||1) * 100,
      avg_wos:      inv.avg_wos,
    };
  }

  // ── Replenishment Recommendations ─────────────────────────
  function replenishmentRecs(filters={}) {
    const _latestKey = DIMENSIONS.MONTHS[DIMENSIONS.MONTHS.length - 1].key;
    const latest = FACTS.INVENTORY.filter(r=>r.month_key===_latestKey);
    const sales6m = filterSales({ ...filters, period:'l6m' });
    const salesByKey = {};
    for (const r of sales6m) {
      const k = `${r.store_id}|${r.sku_id}`;
      if (!salesByKey[k]) salesByKey[k] = 0;
      salesByKey[k] += r.units;
    }

    const recs = [];
    for (const inv of latest) {
      if (inv.wos > 4) continue; // Only surface low-stock
      const s = store(inv.store_id);
      const p = product(inv.sku_id);
      if (!s || !p) continue;
      const velocity = (salesByKey[`${inv.store_id}|${inv.sku_id}`]||0) / 26; // weekly avg
      const score = (velocity * p.mrp * ((6-Math.min(inv.wos,6))/6));
      const qty   = Math.round(velocity * 8); // 8 weeks of cover
      if (qty < 1) continue;
      recs.push({
        sku_id:   inv.sku_id,
        store_id: inv.store_id,
        store:    s,
        product:  p,
        wos:      inv.wos,
        risk:     inv.stockout_risk,
        qty,
        score,
        revenue_uplift: Math.round(qty * p.mrp * 0.7),
        margin_uplift:  Math.round(qty * (p.mrp - p.cost) * 0.65),
        confidence:     Math.min(95, 55 + score/1000),
        type: 'replenish',
      });
    }
    return recs.sort((a,b)=>b.score-a.score).slice(0,20);
  }

  // ── Transfer Recommendations ───────────────────────────────
  function transferRecs() {
    return FACTS.TRANSFERS.map(t => {
      const fs = store(t.from_store), ts = store(t.to_store), p = product(t.sku_id);
      if (!fs||!ts||!p) return null;
      return {
        from_store: fs, to_store: ts, product: p,
        qty: t.qty, reason: t.reason, uplift_est: t.uplift_est,
        type: 'transfer', score: t.uplift_est,
        confidence: 72 + Math.random()*15,
      };
    }).filter(Boolean).sort((a,b)=>b.score-a.score);
  }

  // ── Promo Impact ───────────────────────────────────────────
  function promoImpact() {
    const results = [];
    for (const promo of DIMENSIONS.PROMOTIONS) {
      const promoRows  = FACTS.SALES.filter(r=>r.promo_id===promo.id);
      const normalRows = FACTS.SALES.filter(r=>!r.is_promo && promo.months.some(m=>r.month_key.slice(0,7)===m.slice(0,7)));
      if (!promoRows.length) continue;
      results.push({
        promo,
        promo_revenue:  METRICS.netSales(promoRows),
        promo_units:    METRICS.units(promoRows),
        promo_margin_pct: METRICS.marginPct(promoRows),
        promo_discount: METRICS.discountPct(promoRows),
        baseline_margin_pct: METRICS.marginPct(normalRows),
        volume_uplift_pct: normalRows.length ? (METRICS.units(promoRows)/METRICS.units(normalRows)-1)*100 : 0,
        margin_dilution: METRICS.marginPct(normalRows) - METRICS.marginPct(promoRows),
      });
    }
    return results.sort((a,b)=>b.promo_revenue-a.promo_revenue);
  }

  // Seasonal index per category per month-of-year (mirrors synthetic.js SEASON_IDX)
  const _SEASON_IDX = {
    Bath:               [0.85,0.85,0.90,1.05,1.20,1.25,1.30,1.20,1.10,1.10,1.15,1.00],
    Bed:                [1.20,1.00,0.90,0.85,0.80,0.80,0.80,0.90,1.00,1.20,1.30,1.25],
    Mattress:           [0.95,0.90,1.00,1.05,0.95,0.90,0.90,1.00,1.00,1.15,1.20,1.10],
    Rugs:               [0.90,0.90,0.95,0.90,0.85,0.85,0.90,0.95,1.00,1.30,1.35,1.20],
    Gifting:            [0.70,1.10,1.00,0.80,0.75,0.75,0.75,0.85,1.00,1.50,1.60,1.20],
    'Cushions & Throws':[1.10,1.00,0.95,0.85,0.80,0.80,0.85,0.90,0.95,1.20,1.25,1.20],
  };

  // ── Demand Forecast (trend + seasonal extrapolation) ───────
  // storeIds: one store id, an array of ids, or null for every store.
  // A single SKU at a single store sells 1 or 2 units a week, which rounds to a
  // flat line, so the forecast screen passes the stores in the current filter.
  function demandForecast(skuId, storeIds, weeksAhead=8) {
    const ids = storeIds == null ? null : new Set([].concat(storeIds));
    const sales = FACTS.SALES.filter(r=>r.sku_id===skuId && (!ids || ids.has(r.store_id)));
    if (!sales.length) return [];

    const p = product(skuId);
    const catIdx = p ? (_SEASON_IDX[p.category] || null) : null;

    // Group by month, then use the last 3 months of actuals for the base rate
    const byMonth = {};
    for (const r of sales) (byMonth[r.month_key.slice(0,7)] ||= []).push(r);
    const recent = Object.keys(byMonth).sort().slice(-3).map(k => byMonth[k]);
    const avgMonthly = recent.reduce((t, rows) => t + METRICS.units(rows), 0) / recent.length;
    const avgWeekly  = avgMonthly / 4.33;
    if (avgWeekly < 0.01) return [];

    // Deseasonalise: strip current month's seasonal factor so future months
    // are projected from a neutral base and reseasonalised correctly
    const latestMonthObj  = DIMENSIONS.MONTHS[DIMENSIONS.MONTHS.length - 1];
    const currentMonthIdx = latestMonthObj.month - 1; // 0-based
    const currentSeasonIdx = catIdx ? catIdx[currentMonthIdx] : 1;
    const baseWeekly = avgWeekly / currentSeasonIdx;

    // ~5.4% YoY growth (2025→2026 delta from synthetic data growth coefficients)
    const weeklyGrowth = Math.pow(1.054, 1 / 52);

    const result = [];
    for (let w = 1; w <= weeksAhead; w++) {
      // Calendar month this forecast week falls in
      const futureMonthIdx = (currentMonthIdx + Math.floor((w - 1) / 4.33)) % 12;
      const seasonIdx = catIdx ? catIdx[futureMonthIdx] : 1;
      const base = baseWeekly * seasonIdx * Math.pow(weeklyGrowth, w);
      result.push({
        week: w,
        forecast: Math.max(0, Math.round(base)),
        lower:    Math.max(0, Math.round(base * 0.75)),
        upper:    Math.round(base * 1.3),
      });
    }
    return result;
  }

  return {
    periodKeys, priorKeys,
    filterSales, filterInventory,
    storePerformance, skuPerformance, categoryPerformance,
    monthlyTrend, topN, storeSkuMatrix,
    inventorySummary, globalKPIs,
    replenishmentRecs, transferRecs,
    promoImpact, demandForecast,
    store, product, month,
  };
})();
