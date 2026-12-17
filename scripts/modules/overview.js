/* global OverviewModule */
'use strict';

const OverviewModule = (() => {
  let chartRevTrend=null, chartCatMix=null, chartTopStores=null;

  function getFilters() {
    return {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: document.getElementById('filterCategory')?.value || 'all',
    };
  }

  function destroyCharts() {
    [chartRevTrend, chartCatMix, chartTopStores].forEach(c=>c&&c.destroy());
    chartRevTrend=chartCatMix=chartTopStores=null;
  }

  function render(container) {
    destroyCharts();
    const f = getFilters();
    const kpis   = CUBE.globalKPIs(f);
    const trend  = CUBE.monthlyTrend(f);
    const cats   = CUBE.categoryPerformance(f);
    const stores = CUBE.storePerformance(f);
    const recs   = CUBE.replenishmentRecs(f);
    const inv    = CUBE.inventorySummary(f);

    // Alerts
    const criticalCount = inv.critical;
    const slowMovers    = inv.rows.filter(r=>r.wos>12).length;

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Business Overview</h1>
          <p class="module-subtitle">Executive summary · ${new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</p>
        </div>
        <div class="module-actions">
          <button class="btn btn-outline btn-sm" onclick="APP.showToast('Export initiated','success')">Export PDF</button>
        </div>
      </div>

      <!-- Alert Ribbon -->
      <div class="alert-ribbon">
        <span class="alert-ribbon-label">Alerts</span>
        ${criticalCount>0?`<div class="alert-item risk"><div class="alert-dot"></div>${criticalCount} SKU-store combos at critical stockout risk</div>`:''}
        ${slowMovers>0?`<div class="alert-item warn"><div class="alert-dot"></div>${slowMovers} SKU-store combos overstocked (&gt;12w)</div>`:''}
        ${recs.length>0?`<div class="alert-item warn"><div class="alert-dot"></div>${recs.length} replenishment actions recommended</div>`:''}
        <div class="alert-item good"><div class="alert-dot"></div>Data refreshed · Apr 29, 2026</div>
      </div>

      <!-- KPI Cards -->
      <div class="grid-4 section">
        <div class="kpi-card">
          <div class="kpi-row"><span class="kpi-label">Net Revenue</span><div class="kpi-icon blush"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 2v16M6 6l4-4 4 4M6 14l4 4 4-4"/></svg></div></div>
          <div class="kpi-value">${METRICS.fmtINR(kpis.revenue)}</div>
          <span class="kpi-delta ${METRICS.deltaClass(kpis.revenue_delta)}">${METRICS.fmtDelta(kpis.revenue_delta)} vs prior</span>
          <div class="kpi-footer">Gross: ${METRICS.fmtINR(kpis.revenue/0.82)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-row"><span class="kpi-label">Units Sold</span><div class="kpi-icon sage"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/></svg></div></div>
          <div class="kpi-value">${METRICS.fmtNum(kpis.units)}</div>
          <span class="kpi-delta ${METRICS.deltaClass(kpis.units_delta)}">${METRICS.fmtDelta(kpis.units_delta)} vs prior</span>
          <div class="kpi-footer">ASP: ${METRICS.fmtINR(kpis.asp)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-row"><span class="kpi-label">Gross Margin %</span><div class="kpi-icon green"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="8"/><path d="M10 6v4l3 3"/></svg></div></div>
          <div class="kpi-value">${kpis.margin_pct.toFixed(1)}%</div>
          <span class="kpi-delta ${METRICS.deltaClass(kpis.margin_delta)}">${METRICS.fmtDelta(kpis.margin_delta)} vs prior</span>
          <div class="kpi-footer">Discount: ${kpis.discount_pct.toFixed(1)}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-row"><span class="kpi-label">Stockout Rate</span><div class="kpi-icon ${kpis.stockout_rate>15?'red':'amber'}"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3l7 14H3L10 3z"/><path d="M10 8v4M10 14h.01"/></svg></div></div>
          <div class="kpi-value">${kpis.stockout_rate.toFixed(1)}%</div>
          <span class="kpi-delta ${kpis.stockout_rate>15?'down':'up'}">${kpis.stockout_rate>15?'High risk':'Manageable'}</span>
          <div class="kpi-footer">Avg stock cover: ${kpis.avg_wos}w</div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid-2-1 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Revenue Trend (Last 12 Months)</span></div>
          <div class="chart-wrap" style="height:220px"><canvas id="chartRevTrend"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">Category Mix</span></div>
          <div class="chart-wrap" style="height:220px"><canvas id="chartCatMix"></canvas></div>
        </div>
      </div>

      <!-- Tables Row -->
      <div class="grid-2 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Top Stores by Revenue</span><button class="btn btn-ghost btn-xs" onclick="APP.navigate('stores')">View all →</button></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>#</th><th>Store</th><th class="num">Revenue</th><th class="num">Margin%</th><th class="num">Stock</th></tr></thead>
              <tbody>${stores.slice(0,6).map((r,i)=>`
                <tr onclick="APP.navigate('stores')">
                  <td class="rank-num">${i+1}</td>
                  <td><strong>${r.store.name}</strong><br><span class="text-mute text-xs">${r.store.city}</span></td>
                  <td class="num">${METRICS.fmtINR(r.revenue)}</td>
                  <td class="num">${r.margin_pct.toFixed(1)}%</td>
                  <td><span class="stock-pill ${r.wos<4?'critical':r.wos<8?'low':'ok'}">${r.wos}w</span></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Top Replenishment Priorities</span><button class="btn btn-ghost btn-xs" onclick="APP.navigate('recommendations')">View all →</button></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>#</th><th>SKU</th><th>Store</th><th class="num">WoS</th><th class="num">Uplift</th></tr></thead>
              <tbody>${recs.slice(0,6).map((r,i)=>`
                <tr>
                  <td class="rank-num">${i+1}</td>
                  <td><strong>${r.product.name.substring(0,28)}…</strong></td>
                  <td class="text-xs">${r.store.city}</td>
                  <td><span class="stock-pill ${r.risk}">${r.wos}w</span></td>
                  <td class="num text-up">+${METRICS.fmtINR(r.revenue_uplift)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Category Performance -->
      <div class="section">
        <div class="card">
          <div class="card-header"><span class="card-title">Category Performance Snapshot</span></div>
          <div style="height:180px"><canvas id="chartTopStores"></canvas></div>
        </div>
      </div>
    `;

    // Chart: Revenue Trend
    const ctx1 = document.getElementById('chartRevTrend')?.getContext('2d');
    if (ctx1) {
      chartRevTrend = new Chart(ctx1, {
        type:'line',
        data:{
          labels: trend.map(t=>t.label),
          datasets:[{
            label:'Net Revenue',
            data: trend.map(t=>t.value),
            borderColor:'#D946EF',
            backgroundColor:'rgba(217,70,239,0.08)',
            borderWidth:2.5,
            fill:true,
            tension:0.4,
            pointRadius:3,
            pointBackgroundColor:'#D946EF',
          }]
        },
        options:{
          responsive:true, maintainAspectRatio:false,
          plugins:{ legend:{display:false}, tooltip:{callbacks:{label:ctx=>`${METRICS.fmtINR(ctx.raw)}`}}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:10},color:'#A1A1AA',maxRotation:45}},
            y:{grid:{color:'rgba(250,250,250,0.08)'},ticks:{font:{size:10},color:'#A1A1AA',callback:v=>METRICS.fmtINR(v)}},
          }
        }
      });
    }

    // Chart: Category Donut
    const ctx2 = document.getElementById('chartCatMix')?.getContext('2d');
    if (ctx2) {
      chartCatMix = new Chart(ctx2, {
        type:'doughnut',
        data:{
          labels: cats.map(c=>c.category),
          datasets:[{ data: cats.map(c=>c.revenue),
            backgroundColor:['#D946EF','#A78BFA','#34D399','#A1A1AA','#F0ABFC','#52525B'],
            borderWidth:0, hoverOffset:8 }]
        },
        options:{
          responsive:true, maintainAspectRatio:false,
          cutout:'68%',
          plugins:{
            legend:{position:'right',labels:{font:{size:11},color:'#D4D4D8',boxWidth:12,padding:10}},
            tooltip:{callbacks:{label:ctx=>`${ctx.label}: ${METRICS.fmtINR(ctx.raw)}`}},
          }
        }
      });
    }

    // Chart: Category bar
    const ctx3 = document.getElementById('chartTopStores')?.getContext('2d');
    if (ctx3) {
      chartTopStores = new Chart(ctx3, {
        type:'bar',
        data:{
          labels: cats.map(c=>c.category),
          datasets:[
            { label:'Revenue', data:cats.map(c=>c.revenue), backgroundColor:'rgba(217,70,239,0.85)', borderRadius:4 },
            { label:'Margin', data:cats.map(c=>c.margin),  backgroundColor:'rgba(167,139,250,0.85)', borderRadius:4 },
          ]
        },
        options:{
          responsive:true, maintainAspectRatio:false,
          plugins:{ legend:{position:'top',labels:{font:{size:11},color:'#D4D4D8',boxWidth:10}}, tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${METRICS.fmtINR(ctx.raw)}`}}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:11},color:'#A1A1AA'}},
            y:{grid:{color:'rgba(250,250,250,0.08)'},ticks:{font:{size:10},color:'#A1A1AA',callback:v=>METRICS.fmtINR(v)}},
          }
        }
      });
    }
  }

  return { render };
})();
