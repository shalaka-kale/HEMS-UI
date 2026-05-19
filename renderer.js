/**
 * renderer.js
 * ─────────────────────────────────────────────────────────
 * Every function that writes data into the DOM lives here.
 * Nothing in this file fetches data or mutates state —
 * it only reads from `state` and updates HTML.
 *
 * Functions:
 *   renderDashboard()   — updates the 4 stat cards + top consumers
 *   renderDevices()     — rebuilds the full device grid
 *   renderCosts()       — updates cost cards + device breakdown bars
 *   deviceCardHTML()    — returns HTML string for a single device card
 *   toggleDevice()      — handles the manual ON/OFF toggle (user action)
 */

function renderDashboard() {
  const kw   = state.currentPower / 1000;
  const sign = kw < 0 ? '↓ feeding in' : '↑ consuming';
  const cls  = kw < 0 ? 'delta-down'   : 'delta-up';

  // Current power stat
  document.getElementById('stat-now').innerHTML =
    `${Math.abs(kw).toFixed(2)}<small>${state.unit}</small>`;
  const nowDelta = document.getElementById('stat-now-d');
  nowDelta.className = `stat-delta ${cls}`;
  nowDelta.textContent = sign;

  // Daily energy and cost
  const costDay = (state.dailyKwh * state.price).toFixed(2);
  document.getElementById('stat-today').innerHTML =
    `${state.dailyKwh.toFixed(1)}<small>kWh</small>`;
  document.getElementById('stat-cost-day').innerHTML =
    `${costDay}<small>${state.currency}</small>`;
  document.getElementById('stat-price-label').textContent =
    state.price.toFixed(2);

  // Monthly projection (simple: today × 30)
  const monthEst = (parseFloat(costDay) * 30).toFixed(0);
  document.getElementById('stat-month').innerHTML =
    `${monthEst}<small>${state.currency}</small>`;

  // Top consumers section (up to 4 active devices, highest wattage first)
  const top = state.devices
    .filter(d => d.on && d.watts > 0)
    .sort((a, b) => b.watts - a.watts)
    .slice(0, 4);

  document.getElementById('top-consumers').innerHTML =
    top.map(d => deviceCardHTML(d, false)).join('');
}


function renderDevices() {
  document.getElementById('device-count').textContent = state.devices.length;
  document.getElementById('device-list').innerHTML =
    state.devices.map(d => deviceCardHTML(d, true)).join('');
}


function renderCosts() {
  // Summary cards
  const costHour  = (state.currentPower / 1000 * state.price).toFixed(3);
  const costDay   = (state.dailyKwh * state.price).toFixed(2);
  const costMonth = (parseFloat(costDay) * 30).toFixed(0);

  document.getElementById('c-hour').innerHTML  = `${costHour}<small>${state.currency}</small>`;
  document.getElementById('c-day').innerHTML   = `${costDay}<small>${state.currency}</small>`;
  document.getElementById('c-month').innerHTML = `${costMonth}<small>${state.currency}</small>`;

  // Per-device cost breakdown
  const items = state.devices
    .filter(d => d.on && d.watts > 0)
    .map(d => ({ ...d, costDay: d.watts / 1000 * 24 * state.price }))
    .sort((a, b) => b.costDay - a.costDay);

  const maxCost = items[0]?.costDay || 1;

  document.getElementById('device-costs').innerHTML = items.map(d => `
    <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px 16px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:.85rem;font-weight:600;">${d.icon} ${d.name}</span>
        <span style="font-family:var(--font-mono);font-size:.78rem;color:var(--accent3)">
          ${state.currency}${d.costDay.toFixed(2)}/day
        </span>
      </div>
      <div style="height:4px;background:var(--bg-deep);border-radius:2px;overflow:hidden;">
        <div style="height:100%;width:${(d.costDay / maxCost * 100).toFixed(1)}%;background:var(--accent3);border-radius:2px;transition:width .5s ease;"></div>
      </div>
    </div>`).join('');
}


/**
 * Returns the HTML string for a single device card.
 * @param {object}  device      — device object from state.devices
 * @param {boolean} withToggle  — show the ON/OFF toggle switch
 */
function deviceCardHTML(device, withToggle = false) {
  const statusClass = device.status === 'on'   ? 'status-on'
                    : device.status === 'idle'  ? 'status-idle'
                    : 'status-off';

  const toggleHTML = withToggle ? `
    <label class="toggle" title="Toggle ${device.name}">
      <input type="checkbox" ${device.on ? 'checked' : ''}
             onchange="toggleDevice('${device.id}', this.checked)">
      <div class="toggle-track"></div>
      <div class="toggle-thumb"></div>
    </label>` : '';

  const wattsDisplay = device.on
    ? `${Math.abs(device.watts)}W ${device.watts < 0 ? '<span style="color:var(--accent2)">⬇ export</span>' : ''}`
    : '—';

  return `
    <div class="device-card ${device.on ? 'on' : ''}">
      <div class="device-icon">${device.icon}</div>
      <div class="device-name">${device.name}</div>
      <div class="device-watts">${wattsDisplay}</div>
      <div class="device-footer">
        <span class="device-status ${statusClass}">${device.status}</span>
        ${toggleHTML}
      </div>
    </div>`;
}


/**
 * Called when the user flips a device toggle.
 * Directly mutates the device in state, then re-renders.
 */
function toggleDevice(id, checked) {
  const device = state.devices.find(d => d.id === id);
  if (!device) return;

  device.on     = checked;
  device.status = checked ? 'on' : 'off';
  device.watts  = checked
    ? Math.round(Math.abs(device.baseW) * (1 + (Math.random() - 0.5) * 0.1)) * (device.baseW < 0 ? -1 : 1)
    : 0;

  // Recalculate net power and re-render affected views
  state.currentPower = state.devices.reduce((sum, d) => sum + d.watts, 0);
  renderDashboard();
  renderDevices();
}
