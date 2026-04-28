/* global RecommendationsModule */
'use strict';

const RecommendationsModule = (() => {

  function getFilters() {
    return {
      period:   document.getElementById('filterPeriod')?.value   || 'l6m',
      region:   document.getElementById('filterRegion')?.value   || 'all',
      category: document.getElementById('filterCategory')?.value || 'all',
    };
  }

  function priorityClass(i) { return i<2?'p1':i<5?'p2':i<10?'p3':'p4'; }
  function priorityLabel(i) { return i<2?'Critical':i<5?'High':i<10?'Medium':'Low'; }
  function priorityColor(i) { return i<2?'var(--c-red)':i<5?'var(--c-amber)':i<10?'var(--c-blush-dk)':'var(--c-sage)'; }

  function render(container) {
    const f    = getFilters();
    const reps = CUBE.replenishmentRecs(f);
    const trans = CUBE.transferRecs();
    const promos = CUBE.promoImpact();

    // Combine and rank all recs
    const allRecs = [
      ...reps.map(r=>({ ...r, recType:'Replenishment' })),
      ...trans.map(r=>({ ...r, recType:'Transfer', score: r.uplift_est||0 })),
    ].sort((a,b)=>b.score-a.score);

    const totalUplift = allRecs.reduce((a,r)=>a+(r.revenue_uplift||r.uplift_est||0),0);

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Recommendation Centre</h1>
          <p class="module-subtitle">${allRecs.length} actions · Estimated total uplift: <strong style="color:var(--c-green)">${METRICS.fmtINR(totalUplift)}</strong></p>
        </div>
        <div class="module-actions">
          <button class="btn btn-outline btn-sm" onclick="APP.showToast('Exported to CSV','success')">Export CSV</button>
          <button class="btn btn-primary btn-sm" onclick="APP.showToast('Recommendations sent to planning team','success')">Share with Planning</button>
        </div>
      </div>

      <!-- Summary KPIs -->
      <div class="grid-4 section">
        <div class="kpi-card">
          <div class="kpi-label">Critical Actions</div>
          <div class="kpi-value" style="color:var(--c-red)">${allRecs.filter((_,i)=>i<2).length + reps.filter(r=>r.risk==='critical').length}</div>
          <div class="kpi-footer">Immediate replenishment needed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Replenish Actions</div>
          <div class="kpi-value">${reps.length}</div>
          <div class="kpi-footer">Across ${new Set(reps.map(r=>r.store.id)).size} stores</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Transfer Actions</div>
          <div class="kpi-value">${trans.length}</div>
          <div class="kpi-footer">Across ${new Set(trans.map(r=>r.from_store.id)).size} source stores</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Rev Uplift Est.</div>
          <div class="kpi-value" style="color:var(--c-green)">${METRICS.fmtINR(totalUplift)}</div>
          <div class="kpi-footer">If all actions completed</div>
        </div>
      </div>

      <!-- Chip Filters -->
      <div class="section" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="chip active" id="chipAll" onclick="filterRecs('all',this)">All (${allRecs.length})</button>
        <button class="chip" id="chipRep" onclick="filterRecs('Replenishment',this)">Replenishment (${reps.length})</button>
        <button class="chip" id="chipTrans" onclick="filterRecs('Transfer',this)">Transfers (${trans.length})</button>
      </div>

      <!-- Recommendation Cards -->
      <div id="recCards" class="section">
        ${allRecs.map((r,i)=>renderRecCard(r,i)).join('')}
      </div>

      <!-- Promo Impact Section -->
      <div class="section">
        <div class="section-title">Promotion Impact — Revenue vs Margin</div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr>
              <th>#</th><th>Promotion</th><th class="num">Revenue</th>
              <th class="num">Vol Uplift</th><th class="num">Margin%</th><th class="num">Dilution</th>
              <th>Assessment</th>
            </tr></thead>
            <tbody>
              ${promos.slice(0,8).map((r,i)=>`
                <tr>
                  <td class="rank-num">${i+1}</td>
                  <td><strong>${r.promo.name}</strong><br><span class="text-mute text-xs">${r.promo.type} · ${r.promo.depth}% off</span></td>
                  <td class="num">${METRICS.fmtINR(r.promo_revenue)}</td>
                  <td class="num ${r.volume_uplift_pct>0?'text-up':'text-down'}">${r.volume_uplift_pct.toFixed(0)}%</td>
                  <td class="num">${r.promo_margin_pct.toFixed(1)}%</td>
                  <td class="num ${r.margin_dilution>5?'text-down':r.margin_dilution>0?'text-warn':'text-up'}">${r.margin_dilution>0?'-':''}${Math.abs(r.margin_dilution).toFixed(1)}pp</td>
                  <td><span class="badge ${r.margin_dilution>8?'red':r.margin_dilution>4?'amber':'green'}">${r.margin_dilution>8?'Margin Risk':r.margin_dilution>4?'Monitor':'Healthy'}</span></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Chip filter logic
    window.filterRecs = function(type, btn) {
      document.querySelectorAll('[id^="chip"]').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const filtered = type==='all' ? allRecs : allRecs.filter(r=>r.recType===type);
      document.getElementById('recCards').innerHTML = filtered.map((r,i)=>renderRecCard(r,i)).join('');
    };
  }

  function renderRecCard(r, i) {
    const pClass = priorityClass(i);
    const pLabel = priorityLabel(i);
    const isTransfer = r.recType === 'Transfer';
    const uplift  = r.revenue_uplift || r.uplift_est || 0;
    const conf    = r.confidence ? Math.round(r.confidence) : 72;
    const color   = priorityColor(i);

    return `
      <div class="rec-card">
        <div class="rec-priority">
          <div class="rec-priority-num ${pClass}">${i+1}</div>
          <div style="font-size:9px;font-weight:700;color:${color};text-align:center;letter-spacing:.04em;line-height:1.2;margin-top:2px">${pLabel}</div>
        </div>
        <div class="rec-body">
          <div class="rec-title">${r.product?.name||r.sku_id}</div>
          <div class="rec-meta">
            ${isTransfer
              ? `<span class="badge sage">Transfer</span> ${r.from_store?.name} → ${r.to_store?.name}`
              : `<span class="badge blush">Replenish</span> ${r.store?.name} · ${r.store?.city}`}
          </div>
          <div class="rec-reason">${r.reason || 'High demand velocity with insufficient stock cover. Recommend immediate replenishment to prevent stockout and lost sales.'}</div>
          <div class="rec-metrics">
            ${r.wos!==undefined?`<div class="rec-metric"><span class="rec-metric-label">Current WoS</span><span class="rec-metric-value ${r.wos<4?'text-down':''}">${r.wos}w</span></div>`:''}
            ${r.qty?`<div class="rec-metric"><span class="rec-metric-label">Rec. Qty</span><span class="rec-metric-value">${r.qty} units</span></div>`:''}
            <div class="rec-metric"><span class="rec-metric-label">Rev Uplift</span><span class="rec-metric-value text-up">+${METRICS.fmtINR(uplift)}</span></div>
            ${r.margin_uplift?`<div class="rec-metric"><span class="rec-metric-label">Margin Uplift</span><span class="rec-metric-value text-up">+${METRICS.fmtINR(r.margin_uplift)}</span></div>`:''}
            <div class="rec-metric">
              <span class="rec-metric-label">Confidence</span>
              <span class="rec-metric-value">${conf}%</span>
            </div>
          </div>
          <div class="confidence-bar" style="margin-top:8px">
            <div class="confidence-track"><div class="confidence-fill" style="width:${conf}%"></div></div>
            <span class="text-xs text-mute">${conf}%</span>
          </div>
        </div>
        <div class="rec-action">
          <button class="btn btn-primary btn-sm" onclick="APP.showToast('Action raised for approval','success')">Act →</button>
          <button class="btn btn-ghost btn-sm" onclick="APP.showToast('Pinned to dashboard','success')">Pin</button>
        </div>
      </div>`;
  }

  return { render };
})();
