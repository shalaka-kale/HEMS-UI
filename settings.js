/**
 * settings.js
 * ─────────────────────────────────────────────────────────
 * Binds the Settings view form inputs to the app state.
 *
 * Each input is wired up so that changes immediately:
 *   1. Update the relevant field in `state`
 *   2. Persist the new value to localStorage (via saveSettings)
 *   3. Trigger a re-render so the UI reflects the change instantly
 *
 * The WebSocket URL field triggers a connection attempt rather
 * than a re-render.
 */

function bindSettings() {
  // ── Electricity price ──
  const priceInput = document.getElementById('set-price');
  priceInput.value = state.price;   // restore persisted value
  priceInput.addEventListener('input', e => {
    state.price = parseFloat(e.target.value) || 0.28;
    saveSettings();
    renderDashboard();
    renderCosts();
  });

  // ── Currency symbol ──
  const currencySelect = document.getElementById('set-currency');
  currencySelect.value = state.currency;
  currencySelect.addEventListener('change', e => {
    state.currency = e.target.value;
    saveSettings();
    renderDashboard();
    renderCosts();
  });

  // ── Power unit (kW / W) ──
  const unitSelect = document.getElementById('set-unit');
  unitSelect.value = state.unit;
  unitSelect.addEventListener('change', e => {
    state.unit = e.target.value;
    saveSettings();
    renderDashboard();
  });

  // ── Polling refresh rate ──
  const refreshSelect = document.getElementById('set-refresh');
  refreshSelect.value = state.refresh;
  refreshSelect.addEventListener('change', e => {
    state.refresh = parseInt(e.target.value);
    saveSettings();
    startPolling();   // restart timer with new interval
  });

  // ── WebSocket endpoint ──
  document.getElementById('set-ws').addEventListener('change', e => {
    const url = e.target.value.trim();
    if (url) connectWebSocket(url);
  });
}
