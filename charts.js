/**
 * charts.js
 * ─────────────────────────────────────────────────────────
 * Draws two charts onto <canvas> elements using the
 * native Canvas 2D API (no external library needed).
 *
 *  • drawLineChart()  — 24-hour power trend (Dashboard tab)
 *  • drawBarChart()   — hourly cost bars (Costs tab)
 *
 * Both functions are called by updateCharts() which is
 * invoked after every data refresh and on window resize.
 *
 * Why raw Canvas instead of Chart.js?
 *   Keeps the bundle zero-dependency and gives full
 *   control over the dark theme rendering.
 */

/** Called once on startup to grab canvas contexts. */
function initCharts() {
  // Contexts are stored on plain objects so updateCharts()
  // can reach them without querying the DOM every frame.
  window._chart24ctx   = document.getElementById('chart24').getContext('2d');
  window._chartCostCtx = document.getElementById('chart-cost').getContext('2d');
}

/** Re-draws both charts with latest state data. */
function updateCharts() {
  const powerValues = state.history24h.map(p => p.v);
  const costValues  = state.hourlyKwh.map(k => (k * state.price).toFixed(3));

  drawLineChart(window._chart24ctx,   powerValues, '#63d9ff');
  drawBarChart (window._chartCostCtx, costValues);
}

/**
 * drawLineChart
 * Renders a filled area line chart with:
 *   • horizontal grid lines + Y-axis labels
 *   • gradient fill under the line
 *   • animated "live" dot at the rightmost point
 *   • hour labels on the X-axis
 */
function drawLineChart(ctx, data, strokeColor) {
  const W   = ctx.canvas.offsetWidth || 600;
  const H   = 180;
  ctx.canvas.width  = W;
  ctx.canvas.height = H;

  const pad = { top: 10, right: 10, bottom: 30, left: 40 };
  const cw  = W - pad.left - pad.right;
  const ch  = H - pad.top  - pad.bottom;

  ctx.clearRect(0, 0, W, H);

  const max   = Math.max(...data, 0.1);
  const scaleY = v => pad.top + ch - (v / max) * ch;
  const scaleX = i => pad.left + (i / (data.length - 1 || 1)) * cw;

  // ── Grid lines & Y labels ──
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth   = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + ch * (i / 4);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + cw, y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(139,168,196,0.6)';
    ctx.font      = '10px monospace';
    ctx.fillText((max * (1 - i / 4)).toFixed(1), 2, y + 4);
  }

  // ── Gradient fill ──
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = scaleX(i), y = scaleY(v);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.lineTo(scaleX(data.length - 1), H - pad.bottom);
  ctx.lineTo(pad.left, H - pad.bottom);
  ctx.closePath();

  const fillGrad = ctx.createLinearGradient(0, 0, 0, H);
  fillGrad.addColorStop(0, 'rgba(99,217,255,0.15)');
  fillGrad.addColorStop(1, 'rgba(99,217,255,0)');
  ctx.fillStyle = fillGrad;
  ctx.fill();

  // ── Line ──
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = scaleX(i), y = scaleY(v);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth   = 2;
  ctx.lineJoin    = 'round';
  ctx.stroke();

  // ── Live dot at latest reading ──
  if (data.length > 0) {
    const lx = scaleX(data.length - 1);
    const ly = scaleY(data[data.length - 1]);

    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();

    // Outer ring (glow effect)
    ctx.beginPath();
    ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(99,217,255,0.3)';
    ctx.lineWidth   = 2;
    ctx.stroke();
  }

  // ── X-axis hour labels ──
  ctx.fillStyle = 'rgba(139,168,196,0.6)';
  ctx.font      = '10px monospace';
  const total = data.length;
  [-24, -18, -12, -6, 0].forEach(hourOffset => {
    // Each data point = 5 min, so 12 points/hour
    const idx = total - 1 + Math.round(hourOffset * 12);
    if (idx < 0 || idx >= total) return;
    const x = scaleX(idx);
    const h = new Date(Date.now() + hourOffset * 3_600_000).getHours();
    ctx.fillText(`${String(h).padStart(2, '0')}:00`, x - 14, H - 8);
  });
}

/**
 * drawBarChart
 * Renders a vertical bar chart with gradient fills and
 * optional hour labels when 12 or fewer bars are shown.
 */
function drawBarChart(ctx, data) {
  const W = ctx.canvas.offsetWidth || 600;
  const H = 180;
  ctx.canvas.width  = W;
  ctx.canvas.height = H;

  const pad = { top: 10, right: 10, bottom: 30, left: 40 };
  const cw  = W - pad.left  - pad.right;
  const ch  = H - pad.top   - pad.bottom;

  ctx.clearRect(0, 0, W, H);

  const vals = data.map(Number);
  const max  = Math.max(...vals, 0.01);
  const gap  = cw / Math.max(vals.length, 1);
  const bw   = gap * 0.7;

  // ── Grid lines & Y labels ──
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth   = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + ch * (i / 4);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + cw, y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(139,168,196,0.6)';
    ctx.font      = '10px monospace';
    ctx.fillText((max * (1 - i / 4)).toFixed(2), 2, y + 4);
  }

  // ── Bars ──
  vals.forEach((v, i) => {
    const x  = pad.left + i * gap + gap * 0.15;
    const bh = (v / max) * ch;
    const y  = pad.top + ch - bh;

    const barGrad = ctx.createLinearGradient(0, y, 0, y + bh);
    barGrad.addColorStop(0, 'rgba(247,194,94,0.8)');
    barGrad.addColorStop(1, 'rgba(247,194,94,0.2)');
    ctx.fillStyle = barGrad;

    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, [3, 3, 0, 0]);
    ctx.fill();

    // Hour label (only when few enough bars to fit)
    if (vals.length <= 12) {
      ctx.fillStyle = 'rgba(139,168,196,0.6)';
      ctx.font      = '9px monospace';
      ctx.fillText(`${i}h`, x + bw / 2 - 7, H - 8);
    }
  });
}
