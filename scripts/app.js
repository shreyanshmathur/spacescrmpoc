/* global APP */
'use strict';

const APP = (() => {

  const MODULES = {
    overview:        { render: OverviewModule.render,        label: 'Overview'        },
    stores:          { render: StoresModule.render,           label: 'Stores'          },
    products:        { render: ProductsModule.render,         label: 'Products & SKUs' },
    inventory:       { render: InventoryModule.render,        label: 'Inventory'       },
    forecasts:       { render: ForecastsModule.render,        label: 'Forecasts'       },
    recommendations: { render: RecommendationsModule.render,  label: 'Recommendations' },
    chat:            { render: ChatModule.render,             label: 'Chat Copilot'    },
    admin:           { render: AdminModule.render,            label: 'Admin'           },
  };

  let currentModule = null;

  // ── Router ─────────────────────────────────────────────────
  function navigate(mod) {
    const hash = `#/${mod}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      loadModule(mod);
    }
  }

  function loadModule(mod) {
    if (!MODULES[mod]) mod = 'overview';
    currentModule = mod;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.module === mod);
    });

    // Update breadcrumb
    const bc = document.getElementById('breadcrumb');
    if (bc) bc.textContent = MODULES[mod].label;

    // Render module
    const container = document.getElementById('moduleContainer');
    if (!container) return;

    // Clear any open drawer
    closeDrawer();

    // Destroy lingering Chart.js instances to avoid canvas reuse errors
    if (window.Chart && Chart.instances) {
      Object.values(Chart.instances).forEach(c => c.destroy());
    }

    container.innerHTML = `<div class="loading-state"><div class="loader-ring"></div><p class="loader-text">Loading ${MODULES[mod].label}…</p></div>`;

    // Small delay for smooth transition feel
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          MODULES[mod].render(container);
        } catch(err) {
          console.error('Module render error:', err);
          container.innerHTML = `<div class="empty-state"><p>Something went wrong loading this module. Check the console for details.</p></div>`;
        }
      });
    });
  }

  // ── Hash Router ────────────────────────────────────────────
  function handleHash() {
    const hash = window.location.hash || '#/overview';
    const mod  = hash.replace('#/', '').split('?')[0] || 'overview';
    loadModule(mod);
  }

  // ── Drawer ─────────────────────────────────────────────────
  function openDrawer() {
    document.getElementById('drillDrawer')?.classList.add('open');
    document.getElementById('drawerOverlay')?.classList.add('active');
  }

  function closeDrawer() {
    document.getElementById('drillDrawer')?.classList.remove('open');
    document.getElementById('drawerOverlay')?.classList.remove('active');
  }

  // ── Toast ──────────────────────────────────────────────────
  function showToast(msg, type='info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const colors = { success: 'var(--c-green)', error: 'var(--c-red)', info: 'var(--c-text)' };
    const icons  = { success: '✓', error: '✕', info: 'ℹ' };
    const div = document.createElement('div');
    div.className = 'toast';
    div.style.background = colors[type] || colors.info;
    div.innerHTML = `<span style="font-size:14px">${icons[type]||'ℹ'}</span> ${msg}`;
    container.appendChild(div);
    setTimeout(() => div.remove(), 3000);
  }

  // ── Sidebar Toggle ─────────────────────────────────────────
  function initSidebarToggle() {
    const btn  = document.getElementById('sidebarToggle');
    const side = document.getElementById('sidebar');
    if (!btn || !side) return;
    btn.addEventListener('click', () => side.classList.toggle('open'));
  }

  // ── Global Filters ─────────────────────────────────────────
  function initFilters() {
    ['filterPeriod','filterRegion','filterCategory'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => {
        if (currentModule) loadModule(currentModule);
      });
    });
  }

  // ── Drawer events ──────────────────────────────────────────
  function initDrawer() {
    document.getElementById('drawerClose')?.addEventListener('click', closeDrawer);
    document.getElementById('drawerOverlay')?.addEventListener('click', closeDrawer);
  }

  // ── Alert Button ───────────────────────────────────────────
  function initAlertBtn() {
    document.getElementById('alertBtn')?.addEventListener('click', () => {
      showToast('3 alerts: 2 stockout risks, 1 overstock. Go to Inventory →', 'info');
    });
  }

  // ── Init ───────────────────────────────────────────────────
  function init() {
    // Remove initial loader
    const loader = document.getElementById('initialLoader');
    if (loader) loader.remove();

    // Set data freshness label from latest month in dimension table
    const freshnessEl = document.getElementById('dataFreshnessLabel');
    if (freshnessEl && DIMENSIONS.MONTHS.length) {
      const latest = DIMENSIONS.MONTHS[DIMENSIONS.MONTHS.length - 1];
      freshnessEl.textContent = `Live · ${latest.label}`;
    }

    // Wire up events
    initSidebarToggle();
    initFilters();
    initDrawer();
    initAlertBtn();

    // Wire nav clicks
    document.getElementById('sidebarNav')?.addEventListener('click', e => {
      const item = e.target.closest('[data-module]');
      if (!item) return;
      e.preventDefault();
      navigate(item.dataset.module);
    });

    // Hash routing
    window.addEventListener('hashchange', handleHash);

    // Initial load
    handleHash();
  }

  return { init, navigate, showToast, openDrawer, closeDrawer };
})();

// ── Bootstrap ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try {
    APP.init();
  } catch(err) {
    console.error('App init error:', err);
    const loader = document.getElementById('initialLoader');
    if (loader) loader.innerHTML = `<p style="color:var(--c-red)">Initialisation failed. Check console.</p>`;
  }
});
