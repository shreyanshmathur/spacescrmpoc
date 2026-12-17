/* global ProductsModule */
'use strict';

const ProductsModule = (() => {
  let chartSkuBar = null;
  let activeCategory = 'all';

  function getFilters() {
    return {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: activeCategory,
    };
  }

  function render(container) {
    if (chartSkuBar) { chartSkuBar.destroy(); chartSkuBar = null; }
    const f = getFilters();
    const allSkus = CUBE.skuPerformance(f);
    const cats    = CUBE.categoryPerformance({ ...f, category:'all' });

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Products &amp; SKUs</h1>
          <p class="module-subtitle">SKU-level performance and sell-through analysis</p>
        </div>
      </div>

      <!-- Category Filter -->
      <div class="section" style="display:flex;gap:8px;flex-wrap:wrap">
        <div class="tab-bar" id="catTabs">
          <button class="tab-btn${activeCategory==='all'?' active':''}" data-cat="all">All</button>
          ${DIMENSIONS.CATEGORIES.map(c=>`<button class="tab-btn${activeCategory===c?' active':''}" data-cat="${c}">${c}</button>`).join('')}
        </div>
      </div>

      <!-- Category KPI Row -->
      <div class="grid-3 section" id="catKpiRow">
        ${cats.slice(0,6).map(c=>`
          <div class="kpi-card" style="cursor:pointer" onclick="ProductsModule.setCategory('${c.category}')">
            <div class="kpi-label">${c.category}</div>
            <div class="kpi-value" style="font-size:var(--text-xl)">${METRICS.fmtINR(c.revenue)}</div>
            <div style="display:flex;gap:8px;margin-top:4px">
              <span class="badge neutral">${METRICS.fmtNum(c.units)} units</span>
              <span class="badge ${c.margin_pct>45?'green':'amber'}">${c.margin_pct.toFixed(0)}% mgn</span>
            </div>
          </div>`).join('')}
      </div>

      <!-- SKU Table + Chart -->
      <div class="grid-2-1 section">
        <div class="card">
          <div class="card-header">
            <span class="card-title">SKU Scorecard${activeCategory!=='all'?' — '+activeCategory:''}</span>
            <span class="card-sub">${allSkus.length} SKUs</span>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr>
                <th>#</th><th>SKU</th><th class="num">Revenue</th>
                <th class="num">Units</th><th class="num">ASP</th>
                <th class="num">Margin%</th><th class="num">Disc%</th>
                <th class="num">Sell-thru</th><th>Stock</th>
              </tr></thead>
              <tbody>
                ${allSkus.slice(0,20).map((r,i)=>`
                  <tr>
                    <td class="rank-num">${i+1}</td>
                    <td>
                      <strong>${r.product.name.substring(0,32)}</strong>
                      <br><span class="text-mute text-xs">${r.product.subcategory} · ${r.product.price_band}</span>
                    </td>
                    <td class="num">${METRICS.fmtINR(r.revenue)}</td>
                    <td class="num">${METRICS.fmtNum(r.units)}</td>
                    <td class="num">${METRICS.fmtINR(r.asp)}</td>
                    <td class="num"><span class="badge ${r.margin_pct>45?'green':r.margin_pct>30?'amber':'red'}">${r.margin_pct.toFixed(1)}%</span></td>
                    <td class="num">${r.discount_pct.toFixed(1)}%</td>
                    <td class="num">${r.sell_through.toFixed(0)}%</td>
                    <td><span class="stock-pill ${r.wos<4?'critical':r.wos<8?'low':'ok'}">${r.wos}w</span></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Top SKUs by Margin ₹</span></div>
          <div class="chart-wrap" style="height:380px"><canvas id="chartSkuBar"></canvas></div>
        </div>
      </div>`;

    // Category tab switching
    document.getElementById('catTabs')?.addEventListener('click', e=>{
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      document.querySelectorAll('#catTabs .tab-btn').forEach(b=>b.classList.toggle('active',b===btn));
      render(container);
    });

    // Chart
    const ctx = document.getElementById('chartSkuBar')?.getContext('2d');
    if (ctx) {
      const top10 = [...allSkus].sort((a,b)=>b.margin-a.margin).slice(0,10);
      chartSkuBar = new Chart(ctx, {
        type:'bar',
        data:{
          labels: top10.map(r=>r.product.name.substring(0,22)+'…'),
          datasets:[
            { label:'Margin ₹', data:top10.map(r=>r.margin), backgroundColor:'rgba(167,139,250,0.85)', borderRadius:4 },
            { label:'Revenue',  data:top10.map(r=>r.revenue), backgroundColor:'rgba(217,70,239,0.6)', borderRadius:4 },
          ]
        },
        options:{
          indexAxis:'y', responsive:true, maintainAspectRatio:false,
          plugins:{legend:{position:'top',labels:{font:{size:10},boxWidth:10}},tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${METRICS.fmtINR(ctx.raw)}`}}},
          scales:{
            x:{grid:{color:'rgba(250,250,250,0.08)'},ticks:{font:{size:10},color:'#A1A1AA',callback:v=>METRICS.fmtINR(v)}},
            y:{grid:{display:false},ticks:{font:{size:9},color:'#D4D4D8'}},
          }
        }
      });
    }
  }

  function setCategory(cat) {
    activeCategory = cat;
    const container = document.getElementById('moduleContainer');
    if (container) render(container);
  }

  return { render, setCategory };
})();
