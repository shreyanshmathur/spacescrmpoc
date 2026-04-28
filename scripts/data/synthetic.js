/* global SYNTHETIC */
'use strict';

const SYNTHETIC = (() => {
  // Seeded PRNG (Mulberry32)
  function mkRng(seed) {
    let s = seed >>> 0;
    return () => {
      s += 0x6D2B79F5;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const rng = mkRng(20260429);

  // Seasonal index per category per month-of-year (1=Jan…12=Dec)
  // Values > 1 = above average; < 1 = below average
  const SEASON_IDX = {
    Bath:               [0.85,0.85,0.90,1.05,1.20,1.25,1.30,1.20,1.10,1.10,1.15,1.00],
    Bed:                [1.20,1.00,0.90,0.85,0.80,0.80,0.80,0.90,1.00,1.20,1.30,1.25],
    Mattress:           [0.95,0.90,1.00,1.05,0.95,0.90,0.90,1.00,1.00,1.15,1.20,1.10],
    Rugs:               [0.90,0.90,0.95,0.90,0.85,0.85,0.90,0.95,1.00,1.30,1.35,1.20],
    Gifting:            [0.70,1.10,1.00,0.80,0.75,0.75,0.75,0.85,1.00,1.50,1.60,1.20],
    'Cushions & Throws':[1.10,1.00,0.95,0.85,0.80,0.80,0.85,0.90,0.95,1.20,1.25,1.20],
  };

  // Store demand multiplier (higher = more revenue)
  const STORE_MUL = {
    S01:1.35, S02:1.00, S03:1.30, S04:0.90,
    S05:1.25, S06:1.05, S07:0.95, S08:1.20,
    S09:1.20, S10:1.00, S11:0.85, S12:1.15,
    S13:0.80, S14:0.85,
    S15:0.90, S16:0.88,
    S17:0.80, S18:0.82,
    S19:1.50, S20:1.10,
  };

  // Category-level base monthly units per store
  const CAT_BASE = {
    Bath:60, Bed:40, Mattress:6, Rugs:12, Gifting:20, 'Cushions & Throws':35,
  };

  // YoY growth trend (per year from 2024 baseline)
  const GROWTH = { 2024:1.0, 2025:1.12, 2026:1.18 };

  // Which categories each store excels at (multiplier)
  const STORE_CAT = {
    S01: { Bath:1.4, Bed:1.2 },
    S02: { Bath:1.1 },
    S03: { Bath:1.3, Gifting:1.4 },
    S04: { Bath:1.0 },
    S05: { Bed:1.4, Rugs:1.5 },
    S06: { Bed:1.2, 'Cushions & Throws':1.3 },
    S07: { Mattress:1.2 },
    S08: { Bed:1.5, Gifting:1.3, Rugs:1.2 },
    S09: { Bath:1.2, Rugs:1.1 },
    S10: { Bath:1.1, Bed:1.1 },
    S11: { Mattress:1.1, Bed:1.0 },
    S12: { Rugs:1.4, 'Cushions & Throws':1.3, Gifting:1.2 },
    S13: { Bath:0.9, Bed:0.9 },
    S14: { Gifting:1.2, 'Cushions & Throws':1.1 },
    S15: { Bath:1.0, Rugs:1.1 },
    S16: { Mattress:1.1, Bed:1.0 },
    S17: { Bath:0.95, Bed:0.95 },
    S18: { Gifting:1.1 },
    S19: { Bath:1.8, Bed:1.6, Rugs:1.3, Gifting:1.5 },
    S20: { Bath:1.2, Bed:1.0, Rugs:0.9 },
  };

  function promotionActive(monthKey) {
    return DIMENSIONS.PROMOTIONS.filter(p => p.months.includes(monthKey));
  }

  function promotionDiscount(promos, category) {
    if (!promos.length) return 0;
    // Pick the deepest applicable promo
    let best = 0;
    for (const p of promos) {
      if (p.type === 'Category') {
        // Bath Week etc – only applies to Bath
        if (p.name.includes('Bath') && category !== 'Bath') continue;
        if (p.name.includes('Rug')  && category !== 'Rugs')  continue;
        if (p.name.includes('Bed')  && category !== 'Bed')   continue;
      }
      if (p.depth > best) best = p.depth;
    }
    return best / 100;
  }

  function generateSalesFacts() {
    const facts = [];
    const { STORES, PRODUCTS, MONTHS } = DIMENSIONS;

    for (const store of STORES) {
      for (const month of MONTHS) {
        const promos   = promotionActive(month.key);
        const promoDsc = promotionDiscount(promos, '');
        const promoId  = promos.length ? promos[0].id : null;

        for (const product of PRODUCTS) {
          const seasonIdx   = SEASON_IDX[product.category][month.month - 1];
          const storeMul    = STORE_MUL[store.id] || 1;
          const catBase     = CAT_BASE[product.category] || 30;
          const storeCatMul = (STORE_CAT[store.id] || {})[product.category] || 1.0;
          const growth      = GROWTH[month.year] || 1;

          // Promo uplift: 15-40% volume boost
          const catPromoDsc = promotionDiscount(promos, product.category);
          const promoUplift = catPromoDsc > 0 ? 1 + catPromoDsc * 1.4 : 1;
          const discountPct = catPromoDsc + (rng() * 0.03); // small everyday discount

          // Base expected units
          const expectedUnits = catBase * seasonIdx * storeMul * storeCatMul * growth * promoUplift / PRODUCTS.filter(p=>p.category===product.category).length;

          // Add noise
          const noise = 0.6 + rng() * 0.8;
          let units = Math.round(expectedUnits * noise);

          // Stockout: ~12% of cases, units = 0
          if (rng() < 0.12) units = 0;
          if (units < 0) units = 0;

          // Skip zero-sales records to keep dataset lean
          if (units === 0) continue;

          const asp      = product.mrp * (1 - discountPct);
          const revenue  = asp * units;
          const cost     = product.cost * units;
          const margin   = revenue - cost;

          facts.push({
            store_id:    store.id,
            sku_id:      product.sku_id,
            month_key:   month.key,
            year:        month.year,
            month:       month.month,
            q:           month.q,
            season:      month.season,
            units,
            gross_sales: Math.round(product.mrp * units),
            discount_amt:Math.round(discountPct * product.mrp * units),
            net_sales:   Math.round(revenue),
            cost_amt:    Math.round(cost),
            margin:      Math.round(margin),
            discount_pct:Math.round(discountPct * 100),
            promo_id:    promoId,
            is_promo:    promos.length > 0,
          });
        }
      }
    }
    return facts;
  }

  function generateInventoryFacts(salesFacts) {
    const facts = [];
    const { STORES, PRODUCTS, MONTHS } = DIMENSIONS;

    // Build a lookup of sales by store-sku-month for stock calculation
    const salesLookup = {};
    for (const f of salesFacts) {
      salesLookup[`${f.store_id}|${f.sku_id}|${f.month_key}`] = f.units;
    }

    for (const store of STORES) {
      for (const product of PRODUCTS) {
        // Starting stock
        let stock = Math.round(20 + rng() * 60);

        for (const month of MONTHS) {
          const soldUnits = salesLookup[`${store.id}|${product.sku_id}|${month.key}`] || 0;

          // Replenishment: happens most months
          const replenish = rng() < 0.75 ? Math.round(10 + rng() * 40) : 0;
          stock = Math.max(0, stock - soldUnits + replenish);

          // Some stores chronically overstock certain categories
          if (['S07','S11','S13'].includes(store.id) && product.category === 'Mattress') {
            stock = Math.round(stock * 1.4);
          }

          // Stockout risk scenarios
          if (['S01','S03','S05','S08'].includes(store.id) && product.category === 'Bath' && month.month >= 4 && month.month <= 7) {
            stock = Math.max(0, Math.round(stock * 0.5));
          }

          const dailySales  = soldUnits / 30;
          const wos         = dailySales > 0 ? Math.round(stock / dailySales / 7) : 99;
          const stockoutRisk= wos < 2 ? 'critical' : wos < 4 ? 'low' : wos < 12 ? 'ok' : 'excess';

          facts.push({
            store_id:     store.id,
            sku_id:       product.sku_id,
            month_key:    month.key,
            year:         month.year,
            month:        month.month,
            stock_on_hand:stock,
            sold_units:   soldUnits,
            wos,
            stockout_risk:stockoutRisk,
          });
        }
      }
    }
    return facts;
  }

  function generateReturnsFacts(salesFacts) {
    return salesFacts
      .filter(() => rng() < 0.05)
      .map(f => ({
        store_id:  f.store_id,
        sku_id:    f.sku_id,
        month_key: f.month_key,
        year:      f.year,
        month:     f.month,
        units:     Math.max(1, Math.round(f.units * (0.03 + rng() * 0.05))),
        value:     Math.round(f.net_sales * 0.04),
        reason:    ['Size issue','Quality concern','Changed mind','Damaged','Wrong item'][Math.floor(rng()*5)],
      }));
  }

  function generateTransfersFacts() {
    const facts = [];
    const { STORES, PRODUCTS } = DIMENSIONS;
    const months = ['2026-01','2026-02','2026-03','2026-04'];

    // Pre-defined transfer opportunities
    const scenarios = [
      { from:'S07', to:'S01', cat:'Bath',    reason:'Excess stock in Vasant Kunj; high demand Bandra' },
      { from:'S11', to:'S09', cat:'Bed',     reason:'Excess in Whitefield; understocked Indiranagar' },
      { from:'S13', to:'S03', cat:'Mattress',reason:'Slow-moving in FC Road; High velocity Lower Parel' },
      { from:'S16', to:'S15', cat:'Rugs',    reason:'Overstock Jubilee Hills; OOS risk Banjara Hills' },
      { from:'S18', to:'S17', cat:'Bath',    reason:'Excess T Nagar; better conversion Anna Nagar' },
    ];

    for (const sc of scenarios) {
      const skus = PRODUCTS.filter(p => p.category === sc.cat).slice(0, 3);
      for (const sku of skus) {
        facts.push({
          from_store:  sc.from,
          to_store:    sc.to,
          sku_id:      sku.sku_id,
          month_key:   months[Math.floor(rng()*months.length)],
          qty:         Math.round(5 + rng() * 20),
          reason:      sc.reason,
          uplift_est:  Math.round(sku.mrp * (5 + rng()*20) * 0.7),
        });
      }
    }
    return facts;
  }

  return { generateSalesFacts, generateInventoryFacts, generateReturnsFacts, generateTransfersFacts };
})();
