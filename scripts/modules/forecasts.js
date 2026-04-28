/* global ForecastsModule */
'use strict';

const ForecastsModule = (() => {
  let chartFc = null, chartAccuracy = null;

  function render(container) {
    if (chartFc) { chartFc.destroy(); chartFc = null; }
    if (chartAccuracy) { chartAccuracy.destroy(); chartAccuracy = null; }

    const f = {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: document.getElementById('filterCategory')?.value || 'all',
    };

    // Pick a few SKU-store combos for demo forecasts
    const demoSkus   = [DIMENSIONS.PRODUCTS[0], DIMENSIONS.PRODUCTS[2], DIMENSIONS.PRODUCTS[10], DIMENSIONS.PRODUCTS[20]];
    const demoStores = [DIMENSIONS.STORES[0], DIMENSIONS.STORES[4], DIMENSIONS.STORES[8]];

    const fc = CUBE.demandForecast(demoSkus[0].sku_id, demoStores[0].id, 8);
    const fc2 = CUBE.demandForecast(demoSkus[2].sku_id, demoStores[1].id, 8);

    // Stockout risk table
    const inv = CUBE.inventorySummary(f);
    const riskRows = inv.rows
      .filter(r=>r.wos<6 && CUBE.store(r.store_id) && CUBE.product(r.sku_id))
      .sort((a,b)=>a.wos-b.wos)
      .slice(0,12)
      .map(r=>({ ...r, store:CUBE.store(r.store_id), product:CUBE.product(r.sku_id) }));

    // Simulated accuracy by category
    const accuracy = [
      { cat:'Bath',              mape:12.4 },
      { cat:'Bed',               mape:14.1 },
      { cat:'Mattress',          mape:18.7 },
      { cat:'Rugs',              mape:21.3 },
      { cat:'Gifting',           mape:24.8 },
      { cat:'Cushions & Throws', mape:16.2 },
    ];

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Demand Forecasts</h1>
          <p class="module-subtitle">8-week forward demand estimates with stockout risk prediction</p>
        </div>
      </div>

      <!-- Forecast Charts -->
      <div class="grid-2 section">
        <div class="card forecast-card">
          <div class="card-header">
            <div>
              <div class="card-title">${demoSkus[0].name}</div>
              <div class="card-sub">${demoStores[0].name} · 8-week forecast</div>
            </div>
            <span class="badge blush">+${((fc[fc.length-1]?.forecast/fc[0]?.forecast-1)*100).toFixed(0)}% trend</span>
          </div>
          <div class="chart-wrap" style="height:200px"><canvas id="chartFc"></canvas></div>
        </div>

        <div class="card forecast-card">
          <div class="card-header">
            <div>
              <div class="card-title">${demoSkus[2].name}</div>
              <div class="card-sub">${demoStores[1].name} · 8-week forecast</div>
            </div>
            <span class="badge sage">Stable</span>
          </div>
          <div class="chart-wrap" style="height:200px"><canvas id="chartFc2"></canvas></div>
        </div>
      </div>

      <!-- Stockout Risk + Accuracy -->
      <div class="grid-2-1 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Stockout Risk — Next 4 Weeks</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr>
                <th>SKU</th><th>Store</th><th class="num">WoS Now</th>
                <th class="num">Risk 2w</th><th class="num">Risk 4w</th>
                <th>Status</th>
              </tr></thead>
              <tbody>
                ${riskRows.map(r=>{
                  const r2w = r.wos < 2 ? 'High' : r.wos < 4 ? 'Med' : 'Low';
                  const r4w = r.wos < 4 ? 'High' : r.wos < 6 ? 'Med' : 'Low';
                  const cls2 = r2w==='High'?'red':r2w==='Med'?'amber':'green';
                  const cls4 = r4w==='High'?'red':r4w==='Med'?'amber':'green';
                  return `<tr>
                    <td><strong>${r.product.name.substring(0,28)}…</strong></td>
                    <td class="text-xs">${r.store.name.replace('SPACES ','')}<br><span class="text-mute">${r.store.city}</span></td>
                    <td><span class="stock-pill ${r.wos<2?'critical':r.wos<4?'low':'ok'}">${r.wos}w</span></td>
                    <td><span class="badge ${cls2}">${r2w}</span></td>
                    <td><span class="badge ${cls4}">${r4w}</span></td>
                    <td><button class="btn btn-outline btn-xs" onclick="APP.navigate('recommendations')">Replenish →</button></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Forecast Accuracy by Category</span></div>
          <div style="padding:8px 0">
            ${accuracy.map(a=>`
              <div style="margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;font-size:var(--text-sm);margin-bottom:4px">
                  <span style="font-weight:500">${a.cat}</span>
                  <span style="font-weight:700;color:${a.mape<15?'var(--c-green)':a.mape<20?'var(--c-amber)':'var(--c-red)'}">${a.mape.toFixed(1)}% MAPE</span>
                </div>
                <div class="mini-bar"><div class="mini-bar-fill ${a.mape<15?'green':a.mape<20?'':a.mape<25?'amber':'red'}" style="width:${100-a.mape}%;${a.mape>20?'background:var(--c-amber)':''}"></div></div>
              </div>`).join('')}
            <p class="text-xs text-mute" style="margin-top:16px">MAPE = Mean Absolute Percentage Error. Lower is better. Target: &lt;15%.</p>
          </div>
        </div>
      </div>

      <!-- Model Info -->
      <div class="card section">
        <div class="card-header"><span class="card-title">Forecast Model Details</span></div>
        <div class="grid-3" style="gap:var(--sp-2)">
          <div>
            <div class="section-title" style="font-size:var(--text-xs)">Model Type</div>
            <p class="text-sm">Exponential trend extrapolation with seasonal adjustment. Holiday and promotional uplifts applied using historical campaign multipliers.</p>
          </div>
          <div>
            <div class="section-title" style="font-size:var(--text-xs)">Inputs</div>
            <p class="text-sm">6-month trailing weekly demand · Seasonality index by category · Promotional calendar · Store growth trajectory</p>
          </div>
          <div>
            <div class="section-title" style="font-size:var(--text-xs)">Confidence</div>
            <p class="text-sm">±25% confidence band. Higher uncertainty for Gifting (festive-driven) and Rugs (interior design cyclical). Refreshed weekly.</p>
          </div>
        </div>
      </div>`;

    // Forecast Chart 1
    const ctx = document.getElementById('chartFc')?.getContext('2d');
    if (ctx && fc.length) {
      chartFc = new Chart(ctx, {
        type:'line',
        data:{
          labels: fc.map(r=>`W${r.week}`),
          datasets:[
            { label:'Forecast', data:fc.map(r=>r.forecast), borderColor:'#C8977A', borderWidth:2.5, fill:false, tension:0.4, pointRadius:4, pointBackgroundColor:'#C8977A' },
            { label:'Upper',    data:fc.map(r=>r.upper),    borderColor:'rgba(200,151,122,0.25)', borderWidth:1, borderDash:[4,4], fill:'+1', tension:0.4, pointRadius:0 },
            { label:'Lower',    data:fc.map(r=>r.lower),    borderColor:'rgba(200,151,122,0.25)', borderWidth:1, borderDash:[4,4], backgroundColor:'rgba(200,151,122,0.07)', fill:false, tension:0.4, pointRadius:0 },
          ]
        },
        options:{
          responsive:true, maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${ctx.raw} units`}}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:10},color:'#A8A29E'}},
            y:{grid:{color:'#F0EBE6'},ticks:{font:{size:10},color:'#A8A29E'}},
          }
        }
      });
    }

    // Forecast Chart 2
    const ctx2 = document.getElementById('chartFc2')?.getContext('2d');
    if (ctx2 && fc2.length) {
      new Chart(ctx2, {
        type:'line',
        data:{
          labels: fc2.map(r=>`W${r.week}`),
          datasets:[
            { label:'Forecast', data:fc2.map(r=>r.forecast), borderColor:'#6B7F6E', borderWidth:2.5, fill:false, tension:0.4, pointRadius:4, pointBackgroundColor:'#6B7F6E' },
            { label:'Upper',    data:fc2.map(r=>r.upper),    borderColor:'rgba(107,127,110,0.2)', borderWidth:1, borderDash:[4,4], fill:'+1', tension:0.4, pointRadius:0 },
            { label:'Lower',    data:fc2.map(r=>r.lower),    borderColor:'rgba(107,127,110,0.2)', borderWidth:1, borderDash:[4,4], backgroundColor:'rgba(107,127,110,0.06)', fill:false, tension:0.4, pointRadius:0 },
          ]
        },
        options:{
          responsive:true, maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${ctx.raw} units`}}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:10},color:'#A8A29E'}},
            y:{grid:{color:'#F0EBE6'},ticks:{font:{size:10},color:'#A8A29E'}},
          }
        }
      });
    }
  }

  return { render };
})();
