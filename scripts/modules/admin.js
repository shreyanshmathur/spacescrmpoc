/* global AdminModule */
'use strict';

const AdminModule = (() => {

  function render(container) {
    const products = DIMENSIONS.PRODUCTS;
    const stores   = DIMENSIONS.STORES;
    const salesCt  = FACTS.SALES.length;
    const invCt    = FACTS.INVENTORY.length;

    const pipelines = [
      { name:'Sales Transactions',   status:'ok',   records:salesCt, last:'Apr 29, 2026 · 02:00 IST', freq:'Daily'  },
      { name:'Inventory Snapshots',  status:'ok',   records:invCt,   last:'Apr 29, 2026 · 01:30 IST', freq:'Daily'  },
      { name:'Product Master',       status:'ok',   records:products.length, last:'Apr 28, 2026', freq:'Weekly' },
      { name:'Store Master',         status:'ok',   records:stores.length,   last:'Apr 28, 2026', freq:'Weekly' },
      { name:'Promotions',           status:'ok',   records:DIMENSIONS.PROMOTIONS.length, last:'Apr 27, 2026', freq:'Manual'  },
      { name:'Returns',              status:'warn', records:FACTS.RETURNS.length, last:'Apr 28, 2026', freq:'Daily'  },
      { name:'Transfers',            status:'ok',   records:FACTS.TRANSFERS.length, last:'Apr 29, 2026', freq:'Daily'  },
    ];

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Admin &amp; Data Health</h1>
          <p class="module-subtitle">Pipeline status, metric registry, and dimension previews</p>
        </div>
      </div>

      <!-- Pipeline Status -->
      <div class="grid-2 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Data Pipeline Status</span></div>
          ${pipelines.map(p=>`
            <div class="status-row">
              <div style="display:flex;align-items:center;gap:8px;flex:1">
                <div class="status-indicator ${p.status}"></div>
                <div>
                  <div style="font-size:var(--text-sm);font-weight:600">${p.name}</div>
                  <div style="font-size:var(--text-xs);color:var(--c-text3)">Last: ${p.last} · ${p.freq}</div>
                </div>
              </div>
              <div style="text-align:right">
                <div style="font-size:var(--text-sm);font-weight:600">${p.records.toLocaleString('en-IN')}</div>
                <div style="font-size:var(--text-xs);color:var(--c-text3)">records</div>
              </div>
            </div>`).join('')}
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Semantic Layer — Metric Registry</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Metric</th><th>Format</th><th>Description</th></tr></thead>
              <tbody>
                ${SEMANTIC.metrics.map(m=>`
                  <tr>
                    <td><strong>${m.label}</strong></td>
                    <td><span class="badge neutral">${m.format}</span></td>
                    <td class="text-xs" style="white-space:normal">${m.description}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dimension Tables -->
      <div class="grid-3 section">
        <div class="card">
          <div class="card-header"><span class="card-title">Stores Dimension</span><span class="badge neutral">${stores.length} records</span></div>
          <div class="data-table-wrap" style="max-height:240px;overflow-y:auto">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Name</th><th>City</th><th>Region</th></tr></thead>
              <tbody>
                ${stores.map(s=>`
                  <tr>
                    <td class="text-xs">${s.id}</td>
                    <td style="white-space:normal;min-width:120px"><strong>${s.name.replace('SPACES ','')}</strong></td>
                    <td class="text-xs">${s.city}</td>
                    <td><span class="badge neutral">${s.region}</span></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Product Hierarchy</span><span class="badge neutral">${products.length} SKUs</span></div>
          <div style="padding:4px 0">
            ${DIMENSIONS.CATEGORIES.map(cat=>{
              const skus = products.filter(p=>p.category===cat);
              const subs = [...new Set(skus.map(p=>p.subcategory))];
              return `<div style="margin-bottom:8px">
                <div style="font-weight:600;font-size:var(--text-sm);color:var(--c-blush-dk);padding:4px 0;border-bottom:1px solid var(--c-border)">${cat} <span class="badge blush">${skus.length}</span></div>
                ${subs.map(s=>`<div style="font-size:var(--text-xs);color:var(--c-text2);padding:3px 8px">↳ ${s} (${skus.filter(p=>p.subcategory===s).length})</div>`).join('')}
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Cube Hierarchy Map</span></div>
          ${Object.entries(SEMANTIC.hierarchies).map(([name,levels])=>`
            <div style="margin-bottom:12px">
              <div style="font-weight:600;font-size:var(--text-sm);margin-bottom:4px;text-transform:capitalize">${name}</div>
              <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
                ${levels.map((l,i)=>`
                  <span class="badge sage">${l}</span>
                  ${i<levels.length-1?'<span style="color:var(--c-text3);font-size:11px">→</span>':''}`).join('')}
              </div>
            </div>`).join('')}
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--c-border)">
            <div class="section-title" style="font-size:var(--text-xs)">Time Dimension Periods</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              ${DIMENSIONS.MONTHS.slice(-6).map(m=>`<span class="badge neutral">${m.label}</span>`).join('')}
              <span class="badge neutral">…+${DIMENSIONS.MONTHS.length-6} more</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Access Control -->
      <div class="card section">
        <div class="card-header"><span class="card-title">Role-Based Access</span></div>
        <div class="grid-3" style="gap:var(--sp-2)">
          ${[
            { role:'Merchandising Manager', access:['Overview','Products & SKUs','Recommendations','Chat'], color:'blush' },
            { role:'Retail Ops Manager',    access:['Overview','Stores','Inventory','Recommendations'], color:'sage' },
            { role:'Category Head',         access:['Products & SKUs','Inventory','Forecasts','Chat'], color:'amber' },
            { role:'Planning Analyst',      access:['Forecasts','Inventory','Recommendations','Admin'], color:'green' },
            { role:'Leadership',            access:['Overview','Recommendations','Chat'], color:'neutral' },
            { role:'Store Manager',         access:['Stores','Inventory','Chat'], color:'neutral' },
          ].map(r=>`
            <div style="padding:12px;border:1px solid var(--c-border);border-radius:var(--r-md)">
              <div style="font-weight:600;font-size:var(--text-sm);margin-bottom:6px">${r.role}</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px">
                ${r.access.map(a=>`<span class="badge ${r.color}">${a}</span>`).join('')}
              </div>
            </div>`).join('')}
        </div>
      </div>
    `;
  }

  return { render };
})();
