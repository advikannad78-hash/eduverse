/* ============================================================
   StudentHub Admin — charts.js
   Minimal, dependency-free SVG bar chart renderer.
   ============================================================ */

const Charts = (() => {
  function barChart(data, opts = {}) {
    const width = opts.width || 640;
    const height = opts.height || 140;
    const padding = { top: 10, right: 6, bottom: 20, left: 6 };
    const innerW = width - padding.left - padding.right;
    const innerH = height - padding.top - padding.bottom;
    const max = Math.max(1, ...data.map((d) => d.count));
    const barGap = 4;
    const barW = innerW / data.length - barGap;

    const bars = data.map((d, i) => {
      const h = Math.max(2, (d.count / max) * innerH);
      const x = padding.left + i * (barW + barGap);
      const y = padding.top + (innerH - h);
      const label = new Date(d.date).getDate();
      const showLabel = i % Math.ceil(data.length / 7) === 0;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2">
          <title>${d.date}: ${d.count}</title>
        </rect>
        ${showLabel ? `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 4}" text-anchor="middle">${label}</text>` : ''}
      `;
    }).join('');

    return `
      <svg class="mini-bar-chart" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <line class="axis-line" x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}"/>
        ${bars}
      </svg>`;
  }

  function barList(items, opts = {}) {
    const max = Math.max(1, ...items.map((i) => i.count));
    return items.map((item) => `
      <div class="bar-list-row">
        <div class="bar-list-label" title="${item.name}">${item.name}</div>
        <div class="bar-list-track"><div class="bar-list-fill" style="width:${Math.max(4, (item.count / max) * 100)}%;"></div></div>
        <div class="bar-list-value">${item.count}</div>
      </div>`).join('') || `<div class="text-muted" style="font-size:12.5px;">No data yet.</div>`;
  }

  return { barChart, barList };
})();
