/**
 * connection.js
 * ─────────────────────────────────────────────────────────
 * Manages the data connection layer. Two modes:
 *
 *  POLLING MODE (default / fallback)
 *    Calls refreshData() (from simulator.js) on a timer.
 *    Interval is controlled by state.refresh (ms).
 *    Used when no WebSocket endpoint is configured.
 *
 *  WEBSOCKET MODE (real hardware)
 *    Connects to a ws:// or wss:// endpoint.
 *    On success: stops polling and merges incoming JSON.
 *    On error/close: falls back to polling automatically.
 *
 * Expected WebSocket message format (JSON):
 * {
 *   "power_w": 2340,           // optional: net power in watts
 *   "devices": [               // optional: array of device updates
 *     { "id": "heatpump", "on": true, "watts": 1820, "status": "on" }
 *   ]
 * }
 * Any fields not present are left unchanged.
 */

/** Start polling mode — calls refreshData() every state.refresh ms. */
function startPolling() {
  stopPolling();
  state.pollTimer = setInterval(refreshData, state.refresh);
  setBanner('polling', '🔄', `Polling every ${state.refresh / 1000}s · Simulated data`);
}

/** Stop polling (e.g. when WebSocket connects). */
function stopPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

/**
 * Attempt to open a WebSocket connection.
 * Falls back to polling if it fails or closes.
 */
function connectWebSocket(url) {
  if (state.ws) state.ws.close();

  try {
    state.ws = new WebSocket(url);

    state.ws.onopen = () => {
      setBanner('connected', '🟢', `WebSocket connected · ${url}`);
      document.getElementById('set-mode-label').textContent = 'WebSocket';
      stopPolling();   // real data is flowing — no need to simulate
    };

    state.ws.onmessage = event => {
      try {
        const data = JSON.parse(event.data);
        mergeWebSocketData(data);
      } catch (e) {
        console.warn('[HEMS] Could not parse WebSocket message:', event.data);
      }
    };

    state.ws.onerror = () => {
      setBanner('disconnected', '🔴', 'WebSocket error · falling back to polling');
    };

    state.ws.onclose = () => {
      setBanner('polling', '🔄', 'WebSocket closed · polling');
      document.getElementById('set-mode-label').textContent = 'Simulation';
      startPolling();  // resume simulation when connection drops
    };

  } catch (e) {
    setBanner('polling', '🔄', 'Invalid WebSocket URL · polling');
    startPolling();
  }
}

/**
 * Merges a WebSocket message into state and re-renders.
 * Only updates the fields that are present in the message.
 */
function mergeWebSocketData(data) {
  if (data.power_w !== undefined) {
    state.currentPower = data.power_w;
  }

  if (Array.isArray(data.devices)) {
    data.devices.forEach(src => {
      const device = state.devices.find(d => d.id === src.id);
      if (device) Object.assign(device, src);
    });
  }

  // Append to history
  state.history24h.push({ t: new Date(), v: Math.max(0, state.currentPower / 1000) });
  if (state.history24h.length > 289) state.history24h.shift();

  renderDashboard();
  renderDevices();
  renderCosts();
  updateCharts();
}

/**
 * Updates the connection banner at the top of the Dashboard view.
 * @param {'connected'|'polling'|'disconnected'} cssClass
 */
function setBanner(cssClass, icon, text) {
  const banner = document.getElementById('conn-banner');
  banner.className = `conn-banner ${cssClass}`;
  banner.innerHTML = `<span>${icon}</span><span>${text}</span>`;

  // Also update the badge in the top bar
  const label = document.getElementById('conn-label');
  label.textContent = cssClass === 'connected' ? 'LIVE' : cssClass === 'polling' ? 'POLL' : '—';
}
