/* global InventoryModule */
'use strict';

const InventoryModule = (() => {
  let chartWos = null;

  function getFilters() {
    return {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: document.getElementById('filterCategory')?.value || 'all',
    };
  }

  function render(container) {
    if (chartWos) { chartWos.destroy(); chartWos = null; }
    const f    = getFilters();
    const inv  = CUBE.inventorySummary(f);
    const recs = CUBE.replenishmentRecs(f);
    const trans = CUBE.transferRecs();

    // Compute worst WoS rows for waterfall
    const worst = [...inv.rows]
      .filter(r=>r.wos < 99 && CUBE.store(r.store_id) && CUBE.product(r.sku_id))
      .sort((a,b)=>a.wos-b.wos).slice(0,10)
      .map(r=>({ ...r, store:CUBE.store(r.store_id), product:CUBE.product(r.sku_id) }));

    const best = [...inv.rows]
      .filter(r=>r.wos<99 && CUBE.store(r.store_id) && CUBE.product(r.sku_id))
      .sort((a,b)=>b.wos-a.wos).slice(0,5)
      .map(r=>({ ...r, store:CUBE.store(r.store_id), product:CUBE.product(r.sku_id) }));

    const risk = (wos) => wos<2?'critical':wos<4?'low':wos<12?'ok':'excess';

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Inventory Health</h1>
          <p class="module-subtitle">Stock cover, stockout risk, and transfer opportunities</p>
        </div>
      </div>

      <!-- KPI Summary -->
      <div class="grid-4 section">
        <div class="kpi-card">
          <div class="kpi-label">Critical Stockout</div>
          <div class="kpi-value" style="color:var(--c-red)">${inv.critical}</div>
          <div class="kpi-footer">SKU-store pairs &lt;2w stock</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Low Stock</div>
          <div class="kpi-value" style="color:var(--c-amber)">${inv.low}</div>
          <div class="kpi-footer">SKU-store pairs 2–4w stock</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Healthy Stock</div>
          <div class="kpi-value" style="color:var(--c-green)">${inv.ok}</div>
          <div class="kpi-footer">SKU-store pairs 4–12w stock</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Excess / Overstock</div>
          <div class="kpi-value" style="color:var(--c-sage)">${inv.excess}</div>
          <div class="kpi-footer">SKU-store pairs &gt;12w stock</div>
        </div>
      </div>

      <!-- WoS + Transfers -->
      <div class="grid-2-1 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Days-of-Stock — Lowest Coverage SKUs</span></div>
          <div class="chart-wrap" style="height:240px"><canvas id="chartWos"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">Stock Health Distribution</span></div>
          <div style="padding:var(--sp-2)">
            ${[
              {label:'Critical (<2w)',color:'var(--c-red)',   count:inv.critical},
              {label:'Low (2–4w)',    color:'var(--c-amber)', count:inv.low},
              {label:'Healthy (4–12w)',color:'var(--c-green)',count:inv.ok},
              {label:'Excess (>12w)', color:'var(--c-sage)',  count:inv.excess},
            ].map(s=>{
              const total = inv.total_sku_store_pairs || 1;
              const pct   = (s.count/total*100).toFixed(1);
              return `<div style="margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;font-size:var(--text-sm);margin-bottom:4px">
                  <span style="font-weight:500;color:var(--c-text2)">${s.label}</span>
                  <span style="font-weight:700;color:${s.color}">${s.count} <span style="color:var(--c-text3);font-weight:400">(${pct}%)</span></span>
                </div>
                <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
              </div>`;
            }).join('')}
            <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--c-border)">
              <div style="font-size:var(--text-xs);color:var(--c-text3);font-weight:600;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Avg Weeks of Stock</div>
              <div style="font-size:var(--text-2xl);font-weight:700">${inv.avg_wos}w</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Transfer Opportunities + Critical SKUs -->
      <div class="grid-2 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Transfer Opportunities</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>SKU</th><th>From</th><th>To</th><th class="num">Qty</th><th class="num">Uplift Est</th></tr></thead>
              <tbody>
                ${trans.slice(0,8).map(r=>`
                  <tr>
                    <td><strong>${r.product.name.substring(0,26)}…</strong><br><span class="text-mute text-xs">${r.product.category}</span></td>
                    <td class="text-xs">${r.from_store.name.replace('SPACES ','')}</td>
                    <td class="text-xs">${r.to_store.name.replace('SPACES ','')}</td>
                    <td class="num">${r.qty}</td>
                    <td class="num text-up">+${METRICS.fmtINR(r.uplift_est)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Critical Stockout — Top SKUs</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>SKU</th><th>Store</th><th class="num">WoS</th><th class="num">Stock</th></tr></thead>
              <tbody>
                ${worst.slice(0,8).map(r=>`
                  <tr>
                    <td><strong>${r.product.name.substring(0,26)}…</strong></td>
                    <td class="text-xs">${r.store.name.replace('SPACES ','')}</td>
                    <td><span class="stock-pill ${risk(r.wos)}">${r.wos}w</span></td>
                    <td class="num">${r.stock_on_hand}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Overstock -->
      <div class="section card">
        <div class="card-header"><span class="card-title">Overstock — Excess Inventory (&gt;12w)</span></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>#</th><th>SKU</th><th>Store</th><th>City</th><th class="num">WoS</th><th class="num">Stock Units</th><th>Action</th></tr></thead>
            <tbody>
              ${best.map((r,i)=>`
                <tr>
                  <td class="rank-num">${i+1}</td>
                  <td><strong>${r.product.name.substring(0,30)}</strong><br><span class="text-mute text-xs">${r.product.category}</span></td>
                  <td>${r.store.name.replace('SPACES ','')}</td>
                  <td class="text-xs">${r.store.city}</td>
                  <td><span class="stock-pill excess">${r.wos}w</span></td>
                  <td class="num">${r.stock_on_hand}</td>
                  <td><button class="btn btn-outline btn-xs" onclick="APP.showToast('Transfer request raised','success')">Transfer</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    // WoS chart
    const ctx = document.getElementById('chartWos')?.getContext('2d');
    if (ctx) {
      chartWos = new Chart(ctx, {
        type:'bar',
        data:{
          labels: worst.map(r=>r.product.name.substring(0,20)+'…'),
          datasets:[{
            label:'Weeks of Stock',
            data: worst.map(r=>r.wos),
            backgroundColor: worst.map(r=> r.wos<2?'rgba(251,113,133,0.85)':r.wos<4?'rgba(251,191,36,0.85)':'rgba(52,211,153,0.75)'),
            borderRadius:4,
          }]
        },
        options:{
          indexAxis:'y', responsive:true, maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${ctx.raw} weeks`}}},
          scales:{
            x:{grid:{color:'rgba(250,250,250,0.08)'},ticks:{font:{size:10},color:'#A1A1AA'}},
            y:{grid:{display:false},ticks:{font:{size:9},color:'#D4D4D8'}},
          }
        }
      });
    }
  }

  return { render };
})();
