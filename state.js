/**
 * state.js
 * ─────────────────────────────────────────────────────────
 * Single shared state object for the entire app.
 *
 * All JavaScript modules read from and write to this object.
 * This is intentionally simple (no reactive framework) —
 * each module calls the renderer explicitly after mutations.
 *
 * User-configurable fields (price, currency, etc.) are
 * persisted to localStorage and restored on load.
 */

const state = {
  /* ── User settings (persisted) ── */
  price:    parseFloat(localStorage.getItem('hems_price'))    || 0.28,
  currency: localStorage.getItem('hems_currency')             || '€',
  unit:     localStorage.getItem('hems_unit')                 || 'kW',
  refresh:  parseInt(localStorage.getItem('hems_refresh'))    || 5000,

  /* ── Live energy data ── */
  currentPower: 0,      // net watts right now (negative = exporting)
  dailyKwh:     0,      // kWh consumed since midnight

  /* ── Historical data arrays ── */
  history24h: [],       // [{ t: Date, v: kW }] — one point per 5 min, 24 h window
  hourlyKwh:  [],       // [kWh] — one entry per hour since midnight

  /* ── Device list ── */
  devices: [],          // array of live device objects (built from DEVICES_CONFIG)

  /* ── Connection handles ── */
  ws:        null,      // active WebSocket instance (null = not connected)
  pollTimer: null,      // setInterval handle for polling mode
};

/** Persist a subset of settings to localStorage so they survive page reloads. */
function saveSettings() {
  localStorage.setItem('hems_price',    state.price);
  localStorage.setItem('hems_currency', state.currency);
  localStorage.setItem('hems_unit',     state.unit);
  localStorage.setItem('hems_refresh',  state.refresh);
}
