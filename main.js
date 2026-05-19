/**
 * main.js
 * ─────────────────────────────────────────────────────────
 * Application entry point. Runs after all other scripts
 * have loaded (it is the last <script> tag in index.html).
 *
 * Boot sequence:
 *   1. initCharts()    — grab canvas contexts (charts.js)
 *   2. bindSettings()  — wire form inputs to state (settings.js)
 *   3. refreshData()   — run first simulation tick (simulator.js)
 *   4. startPolling()  — start the refresh timer (connection.js)
 *
 * Also attaches a resize listener so charts redraw correctly
 * when the browser window changes size.
 */

// Boot
initCharts();
bindSettings();
refreshData();
startPolling();

// Redraw charts on resize (canvas width changes with the viewport)
window.addEventListener('resize', () => {
  const onDashboard = document.getElementById('view-dashboard').classList.contains('active');
  const onCosts     = document.getElementById('view-costs').classList.contains('active');
  if (onDashboard || onCosts) updateCharts();
});
