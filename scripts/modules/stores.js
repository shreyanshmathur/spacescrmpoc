/* global StoresModule */
'use strict';

const StoresModule = (() => {
  let chartCompare = null;
  let activeCity = 'all';

  function getFilters() {
    return {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: document.getElementById('filterCategory')?.value || 'all',
    };
  }

  function renderStoreDetail(storeId) {
    const s = CUBE.store(storeId);
    const f = { ...getFilters(), storeId };
    const sales   = CUBE.filterSales(f);
    const cats    = CUBE.categoryPerformance({ ...f });
    const skus    = CUBE.skuPerformance({ ...f }).slice(0,8);
    const trend   = CUBE.monthlyTrend(f);
    const inv     = CUBE.inventorySummary(f);

    const drawerContent = document.getElementById('drawerContent');
    const drawerTitle   = document.getElementById('drawerTitle');
    if (!drawerContent) return;

    drawerTitle.textContent = s.name;

    drawerContent.innerHTML = `
      <div class="grid-3" style="gap:8px;margin-bottom:16px">
        <div class="kpi-card"><div class="kpi-label">Revenue</div><div class="kpi-value" style="font-size:1.4rem">${METRICS.fmtINR(METRICS.netSales(sales))}</div></div>
        <div class="kpi-card"><div class="kpi-label">Margin%</div><div class="kpi-value" style="font-size:1.4rem">${METRICS.marginPct(sales).toFixed(1)}%</div></div>
        <div class="kpi-card"><div class="kpi-label">Stockout Risk</div><div class="kpi-value" style="font-size:1.4rem">${inv.critical} SKUs</div></div>
      </div>
      <div class="section-title">Category Mix</div>
      ${cats.map(c=>`
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <span style="width:120px;font-size:var(--text-sm);font-weight:500">${c.category}</span>
          <div class="mini-bar" style="flex:1;height:6px"><div class="mini-bar-fill" style="width:${cats[0]?.revenue?(c.revenue/cats[0].revenue*100):0}%"></div></div>
          <span style="font-size:var(--text-sm);font-weight:600;width:60px;text-align:right">${METRICS.fmtINR(c.revenue)}</span>
        </div>`).join('')}
      <div class="section-title" style="margin-top:16px">Top SKUs</div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>#</th><th>SKU</th><th class="num">Units</th><th class="num">Revenue</th><th class="num">Margin%</th></tr></thead>
          <tbody>${skus.map((r,i)=>`
            <tr><td class="rank-num">${i+1}</td>
              <td><strong>${r.product.name.substring(0,30)}</strong><br><span class="text-mute text-xs">${r.product.subcategory}</span></td>
              <td class="num">${METRICS.fmtNum(r.units)}</td>
              <td class="num">${METRICS.fmtINR(r.revenue)}</td>
              <td class="num">${r.margin_pct.toFixed(1)}%</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    document.getElementById('drillDrawer')?.classList.add('open');
    document.getElementById('drawerOverlay')?.classList.add('active');
  }

  function render(container) {
    if (chartCompare) { chartCompare.destroy(); chartCompare = null; }
    const f = getFilters();
    const stores = CUBE.storePerformance(f);
    const cities = ['all', ...DIMENSIONS.CITIES.filter(c=>c!=='Online')];

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Store Performance</h1>
          <p class="module-subtitle">${stores.length} stores · Ranked by net revenue</p>
        </div>
      </div>

      <div class="section" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <div class="tab-bar" id="cityTabs">
          ${cities.map(c=>`<button class="tab-btn${c===activeCity?' active':''}" data-city="${c}">${c==='all'?'All Cities':c}</button>`).join('')}
        </div>
      </div>

      <div class="grid-2-1 section" id="storesMain">
        <div class="card">
          <div class="card-header">
            <span class="card-title">Store Rankings</span>
            <span class="card-sub">${stores.length} stores</span>
          </div>
          <div class="data-table-wrap">
            <table class="data-table" id="storeTable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Store</th>
                  <th class="num">Revenue</th>
                  <th class="num">Units</th>
                  <th class="num">Margin%</th>
                  <th class="num">Sell-thru%</th>
                  <th class="num">Disc%</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody id="storeTableBody">
                ${renderTableRows(stores)}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Revenue Comparison</span></div>
          <div class="chart-wrap" style="height:340px"><canvas id="chartCompare"></canvas></div>
          <p class="text-xs text-mute" style="margin-top:8px">Top 8 stores by net revenue</p>
        </div>
      </div>`;

    // City tab filtering
    document.getElementById('cityTabs')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-city]');
      if (!btn) return;
      activeCity = btn.dataset.city;
      document.querySelectorAll('#cityTabs .tab-btn').forEach(b=>b.classList.toggle('active', b===btn));
      const filtered = activeCity === 'all' ? stores : stores.filter(r=>r.store.city===activeCity);
      document.getElementById('storeTableBody').innerHTML = renderTableRows(filtered);
      bindRowClicks(filtered);
    });

    // Store row click for drawer
    bindRowClicks(stores);

    // Chart
    const ctx = document.getElementById('chartCompare')?.getContext('2d');
    if (ctx) {
      const top8 = stores.slice(0,8);
      chartCompare = new Chart(ctx, {
        type:'bar',
        data:{
          labels: top8.map(r=>r.store.name.replace('SPACES ','')),
          datasets:[
            { label:'Revenue',   data:top8.map(r=>r.revenue),  backgroundColor:'rgba(217,70,239,0.85)', borderRadius:4 },
            { label:'Margin ₹',  data:top8.map(r=>r.revenue*r.margin_pct/100), backgroundColor:'rgba(167,139,250,0.75)', borderRadius:4 },
          ]
        },
        options:{
          indexAxis:'y',
          responsive:true, maintainAspectRatio:false,
          plugins:{legend:{position:'top',labels:{font:{size:11},boxWidth:10}},tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${METRICS.fmtINR(ctx.raw)}`}}},
          scales:{
            x:{grid:{color:'rgba(250,250,250,0.08)'},ticks:{font:{size:10},color:'#A1A1AA',callback:v=>METRICS.fmtINR(v)}},
            y:{grid:{display:false},ticks:{font:{size:10},color:'#D4D4D8'}},
          }
        }
      });
    }
  }

  function renderTableRows(rows) {
    return rows.map((r,i)=>`
      <tr data-store="${r.store.id}" style="cursor:pointer">
        <td class="rank-num">${i+1}</td>
        <td>
          <strong>${r.store.name}</strong>
          <br><span class="text-mute text-xs">${r.store.city} · ${r.store.format}</span>
        </td>
        <td class="num">${METRICS.fmtINR(r.revenue)}</td>
        <td class="num">${METRICS.fmtNum(r.units)}</td>
        <td class="num">${r.margin_pct.toFixed(1)}%</td>
        <td class="num">${r.sell_through.toFixed(0)}%</td>
        <td class="num">${r.discount_pct.toFixed(1)}%</td>
        <td><span class="stock-pill ${r.wos<4?'critical':r.wos<8?'low':'ok'}">${r.wos}w</span></td>
      </tr>`).join('');
  }

  function bindRowClicks(rows) {
    document.querySelectorAll('#storeTableBody tr[data-store]').forEach(row=>{
      row.addEventListener('click', () => renderStoreDetail(row.dataset.store));
    });
  }

  return { render };
})();
