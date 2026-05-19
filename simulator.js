/**
 * simulator.js
 * ─────────────────────────────────────────────────────────
 * Generates realistic-looking fake energy data when no
 * real WebSocket backend is connected.
 *
 * How it works:
 *  1. Each device has a time-aware probability of being ON
 *     (e.g. EV charger is more likely on at night; oven at mealtimes).
 *  2. A small random jitter (±7.5%) is applied to wattage each cycle
 *     so the charts look alive rather than flat.
 *  3. History is seeded once from buildHistory24h(), then a new
 *     point is pushed every poll cycle and the oldest is dropped,
 *     keeping a rolling 24-hour window.
 *
 * In production you would DELETE this file and let connection.js
 * receive real data from your MQTT gateway / Home Assistant / etc.
 */

/** Returns an updated device object based on time-of-day probability. */
function simulateDevice(config) {
  const hr = new Date().getHours();

  // Override base probability for time-sensitive devices
  let prob = config.onProb;
  if (config.id === 'ev')         prob = (hr >= 19 || hr < 7)           ? 0.40 : 0.05;
  if (config.id === 'washer')     prob = (hr >= 8  && hr < 20)          ? 0.30 : 0.05;
  if (config.id === 'dishwasher') prob = (hr >= 19 && hr < 23)          ? 0.35 : 0.05;
  if (config.id === 'oven')       prob = ((hr>=11&&hr<13)||(hr>=17&&hr<20)) ? 0.30 : 0.05;
  if (config.id === 'solar')      prob = (hr >= 7  && hr < 20)          ? 0.85 : 0.00;
  if (config.id === 'tv')         prob = (hr >= 17 && hr < 23)          ? 0.75 : 0.10;
  if (config.id === 'pc')         prob = (hr >= 8  && hr < 22)          ? 0.60 : 0.10;

  const on    = Math.random() < prob;
  const sign  = config.baseW < 0 ? -1 : 1;
  const jitter = 1 + (Math.random() - 0.5) * 0.15;
  const watts = on ? Math.round(Math.abs(config.baseW) * jitter) * sign : 0;

  return {
    ...config,
    on,
    watts,
    status: on ? (config.id === 'fridge' || config.id === 'router' ? 'idle' : 'on') : 'off',
  };
}

/**
 * Seeds the 24-hour history array with realistic shaped data.
 * Called once on startup; after that, refreshData() appends live points.
 */
function buildHistory24h() {
  const now  = Date.now();
  const arr  = [];

  for (let i = 288; i >= 0; i--) {
    const t  = new Date(now - i * 5 * 60 * 1000);   // every 5 minutes
    const hr = t.getHours();

    // Base load shape: morning peak → midday → evening peak → night trough
    let base = 1.2;
    if (hr >= 6  && hr < 9)  base = 3.2;
    if (hr >= 11 && hr < 14) base = 2.4;
    if (hr >= 17 && hr < 22) base = 3.8;
    if (hr >= 0  && hr < 5)  base = 0.6;

    // Solar generation dips net consumption during daylight
    const solar = (hr >= 8 && hr < 19) ? -1.8 * (1 - Math.abs(hr - 13.5) / 5.5) : 0;

    const v = Math.max(0.1, base + solar + (Math.random() - 0.5) * 0.4);
    arr.push({ t, v: +v.toFixed(2) });
  }

  return arr;
}

/** Builds per-hour kWh totals for the current day up to the current hour. */
function buildHourlyKwh() {
  const currentHour = new Date().getHours();
  const arr = [];

  for (let h = 0; h <= currentHour; h++) {
    let base = 0.5;
    if (h >= 6  && h < 9)  base = 3.0;
    if (h >= 11 && h < 14) base = 2.2;
    if (h >= 17 && h < 22) base = 3.6;
    if (h >= 0  && h < 5)  base = 0.4;
    arr.push(+(base + (Math.random() - 0.5) * 0.3).toFixed(2));
  }

  return arr;
}

/**
 * Main data refresh — called every N seconds by connection.js.
 * Updates state, then triggers all renderers.
 */
function refreshData() {
  // Re-simulate every device
  state.devices = DEVICES_CONFIG.map(simulateDevice);

  // Net power = sum of all device watts (solar is negative)
  state.currentPower = state.devices.reduce((sum, d) => sum + d.watts, 0);

  // Seed history arrays on first call
  if (state.history24h.length === 0) state.history24h = buildHistory24h();
  if (state.hourlyKwh.length  === 0) state.hourlyKwh  = buildHourlyKwh();

  // Append current reading, keep rolling 24h window (288 × 5min points)
  state.history24h.push({ t: new Date(), v: Math.max(0, state.currentPower / 1000) });
  if (state.history24h.length > 289) state.history24h.shift();

  // Daily kWh is the sum of completed hourly buckets
  state.dailyKwh = state.hourlyKwh.reduce((a, b) => a + b, 0);

  // Trigger UI updates
  renderDashboard();
  renderDevices();
  renderCosts();
  updateCharts();
}
