/**
 * router.js
 * ─────────────────────────────────────────────────────────
 * Client-side tab router.
 *
 * The app has four "views" (Dashboard, Devices, Costs, Settings).
 * Each is a <div class="view"> with an id like "view-dashboard".
 * Only one view is visible at a time (via the .active class).
 *
 * showView() is called from onclick attributes in index.html.
 * Charts are redrawn when switching to a tab that contains them,
 * because canvas dimensions can change while the element is hidden.
 */

/**
 * Switch the active view.
 * @param {string} id   — e.g. 'dashboard', 'devices', 'costs', 'settings'
 * @param {Element} btn — the tab button element that was clicked
 */
function showView(id, btn) {
  // Hide all views and deactivate all tabs
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t  => t.classList.remove('active'));

  // Activate the selected view and tab
  document.getElementById('view-' + id).classList.add('active');
  btn.classList.add('active');

  // Redraw charts after a short delay (canvas needs to be visible
  // to measure its rendered width correctly)
  if (id === 'dashboard' || id === 'costs') {
    setTimeout(updateCharts, 50);
  }
}
