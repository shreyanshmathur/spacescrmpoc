/* global NLU_EXPLAINER */
'use strict';

const NLU_EXPLAINER = (() => {

  function renderAudit(result) {
    const f = result.filters || {};
    const tags = [
      `Period: ${f.period||'l6m'}`,
      f.category && f.category!=='all' ? `Category: ${f.category}` : 'All Categories',
      f.region   && f.region!=='all'   ? `Region: ${f.region}`     : 'All Regions',
      f.city     ? `City: ${f.city}` : null,
      `Source: OLAP Cube`,
      `Confidence: High`,
    ].filter(Boolean);
    return `<div class="chat-audit">${tags.map(t=>`<span class="audit-tag">${t}</span>`).join('')}</div>`;
  }

  function renderStoreTable(result) {
    const rows = result.rows;
    if (!rows.length) return '<p class="text-mute">No data for current filters.</p>';
    const body = rows.map((r,i)=>`
      <tr>
        <td class="rank-num">${i+1}</td>
        <td><strong>${r.store.name}</strong><br><span class="text-mute text-xs">${r.store.city} · ${r.store.format}</span></td>
        <td class="num">${METRICS.fmtINR(r.revenue)}</td>
        <td class="num">${METRICS.fmtNum(r.units)}</td>
        <td class="num">${r.margin_pct.toFixed(1)}%</td>
        <td class="num">${r.sell_through.toFixed(0)}%</td>
        <td><span class="stock-pill ${r.wos<4?'critical':r.wos<8?'low':'ok'}">${r.wos}w</span></td>
      </tr>`).join('');
    return `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>#</th><th>Store</th><th class="num">Revenue</th>
            <th class="num">Units</th><th class="num">Margin%</th>
            <th class="num">Sell-thru</th><th>Stock</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function renderReplenishTable(result) {
    const rows = result.rows;
    if (!rows.length) return '<p class="text-mute">No replenishment urgencies found.</p>';
    const body = rows.map((r,i)=>`
      <tr>
        <td class="rank-num">${i+1}</td>
        <td><strong>${r.product.name}</strong><br><span class="text-mute text-xs">${r.product.category}</span></td>
        <td>${r.store.name}<br><span class="text-mute text-xs">${r.store.city}</span></td>
        <td><span class="stock-pill ${r.risk}">${r.wos}w</span></td>
        <td class="num">${r.qty} units</td>
        <td class="num text-up">+${METRICS.fmtINR(r.revenue_uplift)}</td>
      </tr>`).join('');
    return `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>#</th><th>SKU</th><th>Store</th>
            <th>WoS</th><th class="num">Reorder Qty</th><th class="num">Rev Uplift</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function renderPromoTable(result) {
    const rows = result.rows;
    const body = rows.map((r,i)=>`
      <tr>
        <td class="rank-num">${i+1}</td>
        <td><strong>${r.promo.name}</strong><br><span class="text-mute text-xs">${r.promo.type} · ${r.promo.depth}% off</span></td>
        <td class="num">${METRICS.fmtINR(r.promo_revenue)}</td>
        <td class="num ${r.volume_uplift_pct>0?'text-up':'text-down'}">${r.volume_uplift_pct.toFixed(0)}%</td>
        <td class="num">${r.promo_margin_pct.toFixed(1)}%</td>
        <td class="num ${r.margin_dilution>0?'text-down':'text-up'}">${r.margin_dilution>0?'-':''}${Math.abs(r.margin_dilution).toFixed(1)}pp</td>
      </tr>`).join('');
    return `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>#</th><th>Promotion</th><th class="num">Revenue</th>
            <th class="num">Vol Uplift</th><th class="num">Margin%</th><th class="num">Dilution</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function renderCategoryTable(result) {
    const rows = result.rows;
    const total = rows.reduce((a,r)=>a+r.revenue,0);
    const body  = rows.map((r,i)=>`
      <tr>
        <td class="rank-num">${i+1}</td>
        <td><strong>${r.category}</strong></td>
        <td class="num">${METRICS.fmtINR(r.revenue)}</td>
        <td class="num">${METRICS.fmtNum(r.units)}</td>
        <td class="num">${r.margin_pct.toFixed(1)}%</td>
        <td class="num">${total?(r.revenue/total*100).toFixed(1):0}%</td>
      </tr>`).join('');
    return `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr>
            <th>#</th><th>Category</th><th class="num">Revenue</th>
            <th class="num">Units</th><th class="num">Margin%</th><th class="num">Mix%</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function renderSlowMovers(result) {
    const rows = result.rows;
    if (!rows.length) return '<p class="text-mute">No excess inventory found.</p>';
    const body = rows.map((r,i)=>`
      <tr>
        <td>${r.product?.name||r.sku_id}</td>
        <td>${r.store?.name||r.store_id}</td>
        <td class="num"><span class="stock-pill excess">${r.wos}w</span></td>
        <td class="num">${r.stock_on_hand}</td>
      </tr>`).join('');
    return `<div class="data-table-wrap"><table class="data-table">
      <thead><tr><th>SKU</th><th>Store</th><th class="num">Weeks Stock</th><th class="num">Units</th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  }

  function renderKpiSummary(result) {
    const d = result.data;
    return `
      <div class="grid-4" style="gap:var(--sp-1);margin-bottom:var(--sp-2)">
        <div class="kpi-card"><div class="kpi-label">Revenue</div><div class="kpi-value">${METRICS.fmtINR(d.revenue)}</div><span class="kpi-delta ${METRICS.deltaClass(d.revenue_delta)}">${METRICS.fmtDelta(d.revenue_delta)}</span></div>
        <div class="kpi-card"><div class="kpi-label">Units</div><div class="kpi-value">${METRICS.fmtNum(d.units)}</div><span class="kpi-delta ${METRICS.deltaClass(d.units_delta)}">${METRICS.fmtDelta(d.units_delta)}</span></div>
        <div class="kpi-card"><div class="kpi-label">Margin %</div><div class="kpi-value">${d.margin_pct.toFixed(1)}%</div></div>
        <div class="kpi-card"><div class="kpi-label">Stockout Rate</div><div class="kpi-value">${d.stockout_rate.toFixed(1)}%</div></div>
      </div>`;
  }

  function renderRecTable(result) {
    const rows = result.rows;
    if (!rows.length) return '<p class="text-mute">No recommendations available.</p>';
    return rows.slice(0,5).map((r,i)=>`
      <div class="rec-card" style="margin-bottom:8px">
        <div class="rec-priority"><div class="rec-priority-num p${i<2?1:i<4?2:3}">${i+1}</div></div>
        <div class="rec-body">
          <div class="rec-title">${r.product?.name||r.sku_id}</div>
          <div class="rec-meta">${r.type==='transfer'?`Transfer: ${r.from_store?.name} → ${r.to_store?.name}`:`Replenish at ${r.store?.name}`}</div>
          <div class="rec-reason">${r.reason||'Demand-velocity and stock-cover analysis'}</div>
          <div class="rec-metrics">
            <div class="rec-metric"><span class="rec-metric-label">Uplift</span><span class="rec-metric-value text-up">+${METRICS.fmtINR(r.revenue_uplift||r.uplift_est||0)}</span></div>
            ${r.confidence?`<div class="rec-metric"><span class="rec-metric-label">Confidence</span><span class="rec-metric-value">${Math.round(r.confidence)}%</span></div>`:''}
          </div>
        </div>
      </div>`).join('');
  }

  function renderForecast(result) {
    const rows = result.rows;
    if (!rows.length) return '<p class="text-mute">No forecast data available.</p>';
    const maxF = Math.max(...rows.map(r=>r.upper));
    const bars = rows.map(r=>{
      const pct = maxF ? (r.forecast/maxF*100) : 0;
      return `<div style="text-align:center;flex:1">
        <div style="font-size:10px;color:var(--c-text3);margin-bottom:4px">W${r.week}</div>
        <div style="height:60px;display:flex;align-items:flex-end;justify-content:center">
          <div style="width:20px;background:var(--c-blush);border-radius:3px 3px 0 0;height:${pct}%;opacity:0.85"></div>
        </div>
        <div style="font-size:10px;font-weight:600;color:var(--c-text);margin-top:3px">${r.forecast}</div>
      </div>`;
    }).join('');
    const p = result.product; const s = result.store;
    return `<p style="font-size:var(--text-sm);color:var(--c-text2);margin-bottom:12px">${p?p.name:''} ${s?'@ '+s.name:''}</p>
      <div style="display:flex;gap:4px;align-items:flex-end">${bars}</div>
      <p style="font-size:var(--text-xs);color:var(--c-text3);margin-top:8px">Forecast based on 6-month trailing demand, seasonality, and trend extrapolation. Confidence interval: ±25%.</p>`;
  }

  function summaryText(parsed, result) {
    const { intents, categories, cities } = parsed;
    const cat  = categories[0] || 'all categories';
    const city = cities[0]     || '';
    switch(result.type) {
      case 'STORE_TABLE':     return `Here are the top stores${cat!=='all'?' for '+cat:''} by net revenue${city?' in '+city:''}. Store rankings are based on last 6 months of sales data.`;
      case 'REPLENISH_TABLE': return `These SKUs are at high stockout risk${city?' in '+city:''}. Replenishment quantities are calculated from 8 weeks of demand coverage at current velocity.`;
      case 'PROMO_TABLE':     return `Promotion impact analysis across ${result.rows.length} campaigns. Note the margin dilution column — several high-volume promotions eroded margin significantly.`;
      case 'CATEGORY_TABLE':  return `Category breakdown by revenue contribution. Bath and Bed consistently drive the highest volumes; Mattress delivers the strongest margin percentage.`;
      case 'SLOW_MOVERS_TABLE': return `These SKU-store pairs have more than 12 weeks of stock on hand. Consider redistribution or markdowns to free up working capital.`;
      case 'OPPORTUNITY_TABLE': return `Ranked by expected revenue uplift from improved availability. These are the highest-impact replenishment opportunities in the current period.`;
      case 'FORECAST_CHART':  return `8-week demand forecast with ±25% confidence band. Driven by trailing 6-month velocity and seasonal patterns.`;
      case 'KPI_SUMMARY':     return `Here's the business overview for the selected period. Revenue and units trends are compared to the prior equivalent period.`;
      case 'REC_TABLE':       return `Here are the top recommended actions ranked by business impact. Each recommendation includes a confidence score and estimated revenue uplift.`;
      default:                return `Analysis complete. Here are the results based on ${cat !== 'all' ? cat + ' category' : 'all categories'}.`;
    }
  }

  function followUps(result) {
    const suggestions = {
      'STORE_TABLE':     ['Which categories are driving revenue in top stores?','Show SKUs to replenish in these stores','Compare to last quarter'],
      'REPLENISH_TABLE': ['Which stores have excess stock to transfer?','Show demand forecast for these SKUs','What is the margin uplift potential?'],
      'PROMO_TABLE':     ['Which promotions should be discontinued?','Show store performance during Diwali Sale','How did the End of Season sale affect margin?'],
      'CATEGORY_TABLE':  ['Drill down into Bath SKU performance','Show city-wise category mix','Which category has the most stockout risk?'],
      'SLOW_MOVERS_TABLE':['Suggest redistribution opportunities','Which stores have high demand for these SKUs?','Show transfer recommendations'],
      'OPPORTUNITY_TABLE':['Show replenishment detail for top opportunity','What is the stockout risk if no action taken?'],
      'KPI_SUMMARY':     ['Which stores drove most of this revenue?','Show SKU-level margin breakdown','What are the top opportunities this week?'],
      'REC_TABLE':       ['Show confidence breakdown for these recommendations','Which stores benefit most?'],
    };
    return (suggestions[result.type] || ['Show store performance','Which SKUs should be replenished?','Show slow movers by city']).slice(0,3);
  }

  function explain(parsed, result) {
    let content = '';
    switch(result.type) {
      case 'STORE_TABLE':      content = renderStoreTable(result); break;
      case 'REPLENISH_TABLE':  content = renderReplenishTable(result); break;
      case 'PROMO_TABLE':      content = renderPromoTable(result); break;
      case 'CATEGORY_TABLE':   content = renderCategoryTable(result); break;
      case 'SLOW_MOVERS_TABLE':content = renderSlowMovers(result); break;
      case 'OPPORTUNITY_TABLE':content = renderReplenishTable(result); break;
      case 'FORECAST_CHART':   content = renderForecast(result); break;
      case 'KPI_SUMMARY':
      case 'KPI_COMPARE':      content = renderKpiSummary(result); break;
      case 'REC_TABLE':        content = renderRecTable(result); break;
      case 'DIAGNOSE':         content = renderStoreTable(result); break;
      default:                 content = renderKpiSummary(result);
    }

    const summary = summaryText(parsed, result);
    const suggestions = followUps(result);
    const audit = renderAudit(result);

    return { summary, content, audit, suggestions };
  }

  return { explain };
})();
