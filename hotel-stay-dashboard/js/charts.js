/* ==========================================================================
   Editorial Interactive SVG Visualization Engine (Zero External Dependencies)
   - Stacked Bar, Squarified Treemap, Sunburst, Sankey Flow
   - Monthly Timeline & 1-12 Seasonal Stacked Bar
   - GitHub-Style Annual Calendar Heatmap
   - Weekday/Weekend & Purpose/Payment Split Panels
   ========================================================================== */

(function (global) {
  'use strict';

  const esc = (s) => global.ArchiveIcons.esc(s);

  /* ---------- Shared Floating Tooltip Controller ---------- */

  let tooltipEl = null;

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.getElementById('chart-tooltip');
    }
    return tooltipEl;
  }

  function showTooltip(evt, html) {
    const el = ensureTooltip();
    if (!el) return;
    el.innerHTML = html;
    el.classList.add('visible');
    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    const el = ensureTooltip();
    if (!el || !el.classList.contains('visible')) return;
    const pad = 14;
    const rect = el.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY + pad;
    if (x + rect.width > window.innerWidth - 10) {
      x = evt.clientX - rect.width - pad;
    }
    if (y + rect.height > window.innerHeight - 10) {
      y = evt.clientY - rect.height - pad;
    }
    el.style.left = Math.max(8, x) + 'px';
    el.style.top = Math.max(8, y) + 'px';
  }

  function hideTooltip() {
    const el = ensureTooltip();
    if (!el) return;
    el.classList.remove('visible');
  }

  function bindTooltipHandlers(container) {
    container.querySelectorAll('[data-tooltip]').forEach(node => {
      node.addEventListener('mouseenter', (e) => {
        showTooltip(e, node.getAttribute('data-tooltip'));
      });
      node.addEventListener('mousemove', moveTooltip);
      node.addEventListener('mouseleave', hideTooltip);
    });
  }

  /* ---------- Color Shade Helper (Muted Editorial Tonal Gradations) ---------- */

  function hexToRgb(hex) {
    const clean = String(hex || '#78736B').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function tintColor(hex, idx, total) {
    if (total <= 1) return hex;
    const { r, g, b } = hexToRgb(hex);
    // Subtle editorial lightness progression from rich anchor to airy tint
    const t = (idx / Math.max(1, total - 1)) * 0.42;
    const nr = Math.round(r + (245 - r) * t);
    const ng = Math.round(g + (242 - g) * t);
    const nb = Math.round(b + (236 - b) * t);
    return `rgb(${nr},${ng},${nb})`;
  }

  function shortBrandLabel(name) {
    const map = {
      'Marriott Hotels & Resorts': 'Marriott',
      'Westin Hotels & Resorts': 'Westin',
      'Autograph Collection': 'Autograph',
      'Hampton by Hilton': 'Hampton',
      'Mandarin Oriental': 'M.O.',
      'InterContinental': 'InterCont.',
      'Midtown Richardson': 'Midtown',
      'The Grand Hotel': 'Grand Hotel'
    };
    return map[name] || name;
  }

  /* ---------- 1A. Hierarchy View: Stacked Horizontal Bar ---------- */

  function renderHierarchyStackedBar(container, store, hierarchy) {
    if (!hierarchy.groups.length || hierarchy.grandTotal <= 0) {
      container.innerHTML = '';
      return;
    }

    const groups = hierarchy.groups;
    const maxVal = Math.max(...groups.map(g => g.value), 1);
    const rowH = 44;
    const padTop = 10;
    const padBottom = 18;
    const leftW = 148;
    const rightW = 108;
    const W = 760;
    const barMaxW = W - leftW - rightW;
    const H = padTop + groups.length * rowH + padBottom;

    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    // Subtle vertical hairlines
    [0.25, 0.5, 0.75, 1].forEach(frac => {
      const gx = leftW + barMaxW * frac;
      svg += `<line x1="${gx.toFixed(1)}" y1="${padTop}" x2="${gx.toFixed(1)}" y2="${H - padBottom}" stroke="var(--border-hairline)" stroke-dasharray="2 3"/>`;
    });

    groups.forEach((g, gi) => {
      const y = padTop + gi * rowH;
      const barY = y + 8;
      const barH = 26;
      const totalBarW = Math.max(4, (g.value / maxVal) * barMaxW);
      const isSelected = store.state.filters.group === g.group;

      // Group label on left (clickable)
      svg += `<g class="chart-interactive" data-filter-group="${esc(g.group)}">`;
      svg += `<text x="${leftW - 12}" y="${barY + 13}" text-anchor="end" fill="var(--ink-primary)" font-size="12.5" font-weight="${isSelected ? 700 : 500}">${esc(g.group)}</text>`;
      svg += `<text x="${leftW - 12}" y="${barY + 25}" text-anchor="end" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">${g.brands.length} 品牌 · ${(g.share * 100).toFixed(0)}%</text>`;
      svg += `</g>`;

      // Background subtle track
      svg += `<rect x="${leftW}" y="${barY}" width="${barMaxW}" height="${barH}" rx="4" fill="var(--bg-surface-alt)" fill-opacity="0.55"/>`;

      // Brand segments inside the group bar
      let cursorX = leftW;
      g.brands.forEach((b, bi) => {
        const segW = Math.max(2, (b.value / g.value) * totalBarW);
        const fill = tintColor(g.color, bi, g.brands.length);
        const tt = `<div class="tt-title">${esc(b.brand)}</div>` +
          `<div class="tt-sub">${esc(g.group)} · ${esc(b.tier)}</div>` +
          `<div class="tt-row"><span>晚数 Nights</span><strong>${b.nights} 晚</strong></div>` +
          `<div class="tt-row"><span>花费 Spend</span><strong>${esc(store.formatCurrency(b.spend))}</strong></div>` +
          `<div class="tt-row"><span>入住 Stays</span><strong>${b.stays} 次</strong></div>` +
          `<div class="tt-row"><span>占总比 Share</span><strong>${(b.share * 100).toFixed(1)}%</strong></div>`;

        const rx = g.brands.length === 1 ? 4 : 1.5;
        const drawW = Math.max(1.5, segW - (g.brands.length > 1 ? 1.5 : 0));
        svg += `<rect class="chart-interactive" data-filter-group="${esc(g.group)}" data-tooltip="${esc(tt)}" x="${cursorX.toFixed(1)}" y="${barY}" width="${drawW.toFixed(1)}" height="${barH}" rx="${rx}" fill="${fill}" stroke="var(--bg-surface)" stroke-width="0.8"/>`;

        // Inline brand caption if wide enough
        if (drawW >= 46) {
          const cleanName = drawW < 110 ? shortBrandLabel(b.brand) : b.brand;
          const maxChars = Math.max(3, Math.floor((drawW - 8) / 6.6));
          const shortName = cleanName.length > maxChars ? cleanName.slice(0, maxChars - 1) + '…' : cleanName;
          svg += `<text x="${(cursorX + drawW / 2).toFixed(1)}" y="${barY + 16.5}" text-anchor="middle" fill="#FAF7F0" font-size="10" font-weight="500" pointer-events="none">${esc(shortName)}</text>`;
        }
        cursorX += segW;
      });

      // Metric value readout on right
      svg += `<text x="${(leftW + totalBarW + 10).toFixed(1)}" y="${barY + 17}" fill="var(--ink-primary)" font-size="12" font-family="var(--font-mono)" font-weight="600">${esc(store.formatMetricValue(g.value, null, false))}</text>`;
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);
    container.querySelectorAll('[data-filter-group]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter('group', el.getAttribute('data-filter-group')));
    });
  }

  /* ---------- 1B. Hierarchy View: Squarified Treemap ---------- */

  function squarify(items, x, y, w, h) {
    const rects = [];
    const total = items.reduce((a, b) => a + b.value, 0);
    if (total <= 0 || w <= 0 || h <= 0) return rects;

    const scaled = items
      .filter(it => it.value > 0)
      .sort((a, b) => b.value - a.value)
      .map(it => Object.assign({}, it, { area: (it.value / total) * w * h }));

    function worstAspect(row, sideLen) {
      if (!row.length || sideLen <= 0) return Infinity;
      const sum = row.reduce((a, b) => a + b.area, 0);
      const maxA = Math.max(...row.map(r => r.area));
      const minA = Math.min(...row.map(r => r.area));
      const s2 = sum * sum;
      const side2 = sideLen * sideLen;
      return Math.max((side2 * maxA) / s2, s2 / (side2 * minA));
    }

    let rx = x, ry = y, rw = w, rh = h;
    let remaining = scaled.slice();

    while (remaining.length) {
      const horizontal = rw >= rh;
      const side = horizontal ? rh : rw;
      const row = [remaining.shift()];
      while (remaining.length) {
        const candidate = remaining[0];
        if (worstAspect(row.concat(candidate), side) <= worstAspect(row, side)) {
          row.push(remaining.shift());
        } else {
          break;
        }
      }
      const rowArea = row.reduce((a, b) => a + b.area, 0);
      const thickness = side > 0 ? rowArea / side : 0;
      let offset = 0;
      row.forEach(item => {
        const len = thickness > 0 ? item.area / thickness : 0;
        if (horizontal) {
          rects.push(Object.assign({}, item, { x: rx, y: ry + offset, w: thickness, h: len }));
        } else {
          rects.push(Object.assign({}, item, { x: rx + offset, y: ry, w: len, h: thickness }));
        }
        offset += len;
      });
      if (horizontal) {
        rx += thickness;
        rw -= thickness;
      } else {
        ry += thickness;
        rh -= thickness;
      }
    }
    return rects;
  }

  function renderHierarchyTreemap(container, store, hierarchy) {
    if (!hierarchy.groups.length || hierarchy.grandTotal <= 0) {
      container.innerHTML = '';
      return;
    }

    const W = 760;
    const H = 310;
    const pad = 4;
    const groupRects = squarify(hierarchy.groups, 0, 0, W, H);

    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    groupRects.forEach(gr => {
      const gx = gr.x + pad / 2;
      const gy = gr.y + pad / 2;
      const gw = Math.max(0, gr.w - pad);
      const gh = Math.max(0, gr.h - pad);
      if (gw < 4 || gh < 4) return;

      const headerH = gh > 54 && gw > 72 ? 22 : 0;
      // Outer Group Container Frame
      svg += `<rect x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" width="${gw.toFixed(1)}" height="${gh.toFixed(1)}" rx="7" fill="${gr.color}" fill-opacity="0.16" stroke="${gr.color}" stroke-opacity="0.55" stroke-width="1"/>`;

      if (headerH > 0) {
        const labelText = `${gr.group} · ${(gr.share * 100).toFixed(0)}%`;
        const maxChars = Math.max(4, Math.floor((gw - 12) / 6.5));
        const clipped = labelText.length > maxChars ? labelText.slice(0, maxChars - 1) + '…' : labelText;
        svg += `<text class="chart-interactive" data-filter-group="${esc(gr.group)}" x="${(gx + 8).toFixed(1)}" y="${(gy + 15).toFixed(1)}" fill="var(--ink-primary)" font-size="10.5" font-weight="600" letter-spacing="0.02em">${esc(clipped)}</text>`;
      }

      // Inner Brand Tiles
      const innerX = gx + 3;
      const innerY = gy + headerH + 3;
      const innerW = Math.max(0, gw - 6);
      const innerH = Math.max(0, gh - headerH - 6);
      const brandRects = squarify(gr.brands, innerX, innerY, innerW, innerH);

      brandRects.forEach((br, bi) => {
        const bx = br.x + 1.2;
        const by = br.y + 1.2;
        const bw = Math.max(0, br.w - 2.4);
        const bh = Math.max(0, br.h - 2.4);
        if (bw < 2 || bh < 2) return;

        const fill = tintColor(gr.color, bi, Math.max(2, brandRects.length));
        const tt = `<div class="tt-title">${esc(br.brand)}</div>` +
          `<div class="tt-sub">${esc(gr.group)} · ${esc(br.tier)}</div>` +
          `<div class="tt-row"><span>晚数 Nights</span><strong>${br.nights} 晚</strong></div>` +
          `<div class="tt-row"><span>花费 Spend</span><strong>${esc(store.formatCurrency(br.spend))}</strong></div>` +
          `<div class="tt-row"><span>入住 Stays</span><strong>${br.stays} 次</strong></div>` +
          `<div class="tt-row"><span>占比 Share</span><strong>${(br.share * 100).toFixed(1)}%</strong></div>`;

        svg += `<rect class="chart-interactive" data-filter-group="${esc(gr.group)}" data-tooltip="${esc(tt)}" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${fill}"/>`;

        if (bw >= 56 && bh >= 28) {
          const maxC = Math.max(4, Math.floor((bw - 10) / 6.8));
          const shortBrand = br.brand.length > maxC ? br.brand.slice(0, maxC - 1) + '…' : br.brand;
          svg += `<text x="${(bx + 7).toFixed(1)}" y="${(by + 16).toFixed(1)}" fill="#FAF7F0" font-size="10.5" font-weight="600" pointer-events="none">${esc(shortBrand)}</text>`;
          if (bh >= 44) {
            svg += `<text x="${(bx + 7).toFixed(1)}" y="${(by + 30).toFixed(1)}" fill="rgba(250,247,240,0.84)" font-size="9.5" font-family="var(--font-mono)" pointer-events="none">${esc(store.formatMetricValue(br.value, null, true))}</text>`;
          }
        }
      });
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);
    container.querySelectorAll('[data-filter-group]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter('group', el.getAttribute('data-filter-group')));
    });
  }

  /* ---------- 1C. Hierarchy View: Interactive Sunburst ---------- */

  function polarToCartesian(cx, cy, r, angleRad) {
    return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
  }

  function arcPath(cx, cy, rInner, rOuter, startAngle, endAngle) {
    const delta = endAngle - startAngle;
    // Full circle safeguard
    const safeEnd = delta >= Math.PI * 1.999 ? startAngle + Math.PI * 1.998 : endAngle;
    const largeArc = safeEnd - startAngle > Math.PI ? 1 : 0;
    const p1 = polarToCartesian(cx, cy, rOuter, startAngle);
    const p2 = polarToCartesian(cx, cy, rOuter, safeEnd);
    const p3 = polarToCartesian(cx, cy, rInner, safeEnd);
    const p4 = polarToCartesian(cx, cy, rInner, startAngle);
    return [
      `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  function renderHierarchySunburst(container, store, hierarchy) {
    if (!hierarchy.groups.length || hierarchy.grandTotal <= 0) {
      container.innerHTML = '';
      return;
    }

    const W = 760;
    const H = 315;
    const cx = 240;
    const cy = 158;
    const r0 = 56;
    const r1 = 104;
    const r2 = 144;

    let angle = -Math.PI / 2;
    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    hierarchy.groups.forEach(g => {
      const gSpan = (g.value / hierarchy.grandTotal) * Math.PI * 2;
      const gStart = angle;
      const gEnd = angle + gSpan;

      const gTT = `<div class="tt-title">${esc(g.group)}</div>` +
        `<div class="tt-sub">${g.brands.length} 个品牌 · 点击联动筛选</div>` +
        `<div class="tt-row"><span>晚数 Nights</span><strong>${g.nights} 晚</strong></div>` +
        `<div class="tt-row"><span>花费 Spend</span><strong>${esc(store.formatCurrency(g.spend))}</strong></div>` +
        `<div class="tt-row"><span>入住 Stays</span><strong>${g.stays} 次</strong></div>` +
        `<div class="tt-row"><span>占比 Share</span><strong>${(g.share * 100).toFixed(1)}%</strong></div>`;

      svg += `<path class="chart-interactive sunburst-arc" data-filter-group="${esc(g.group)}" data-center-label="${esc(g.group)}" data-center-val="${esc(store.formatMetricValue(g.value, null, true))}" data-center-sub="${(g.share * 100).toFixed(1)}%" data-tooltip="${esc(gTT)}" d="${arcPath(cx, cy, r0, r1, gStart, gEnd)}" fill="${g.color}" stroke="var(--bg-surface)" stroke-width="1.8"/>`;

      // Outer ring: brands
      let bAngle = gStart;
      g.brands.forEach((b, bi) => {
        const bSpan = (b.value / hierarchy.grandTotal) * Math.PI * 2;
        const bStart = bAngle;
        const bEnd = bAngle + bSpan;
        const bFill = tintColor(g.color, bi + 1, g.brands.length + 2);

        const bTT = `<div class="tt-title">${esc(b.brand)}</div>` +
          `<div class="tt-sub">${esc(g.group)} · ${esc(b.tier)}</div>` +
          `<div class="tt-row"><span>晚数 Nights</span><strong>${b.nights} 晚</strong></div>` +
          `<div class="tt-row"><span>花费 Spend</span><strong>${esc(store.formatCurrency(b.spend))}</strong></div>` +
          `<div class="tt-row"><span>入住 Stays</span><strong>${b.stays} 次</strong></div>`;

        svg += `<path class="chart-interactive sunburst-arc" data-filter-group="${esc(g.group)}" data-center-label="${esc(b.brand)}" data-center-val="${esc(store.formatMetricValue(b.value, null, true))}" data-center-sub="${(b.share * 100).toFixed(1)}%" data-tooltip="${esc(bTT)}" d="${arcPath(cx, cy, r1 + 2, r2, bStart, bEnd)}" fill="${bFill}" stroke="var(--bg-surface)" stroke-width="1.4"/>`;
        bAngle = bEnd;
      });

      angle = gEnd;
    });

    // Center Medallion
    const defaultVal = store.formatMetricValue(hierarchy.grandTotal, null, true);
    const defaultLabel = store.state.metric === 'nights' ? '总晚数' : store.state.metric === 'spend' ? '总花费' : '总入住';
    svg += `<circle cx="${cx}" cy="${cy}" r="${r0 - 2}" fill="var(--bg-surface)"/>`;
    svg += `<text id="sb-center-val" x="${cx}" y="${cy + 3}" text-anchor="middle" fill="var(--ink-primary)" font-family="var(--font-serif)" font-size="18" font-weight="500">${esc(defaultVal)}</text>`;
    svg += `<text id="sb-center-lbl" x="${cx}" y="${cy + 20}" text-anchor="middle" fill="var(--ink-muted)" font-size="9.5">${esc(defaultLabel)}</text>`;
    svg += `<text id="sb-center-sub" x="${cx}" y="${cy - 18}" text-anchor="middle" fill="var(--accent-brass)" font-family="var(--font-mono)" font-size="9">100%</text>`;

    // Right Editorial Breakdown Table inside SVG
    const lx = 432;
    let ly = 36;
    svg += `<text x="${lx}" y="18" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5" letter-spacing="0.12em">INNER: GROUP · OUTER: BRAND</text>`;
    hierarchy.groups.slice(0, 8).forEach(g => {
      svg += `<g class="chart-interactive" data-filter-group="${esc(g.group)}">`;
      svg += `<rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2.5" fill="${g.color}"/>`;
      svg += `<text x="${lx + 18}" y="${ly}" fill="var(--ink-primary)" font-size="12" font-weight="600">${esc(g.group)}</text>`;
      svg += `<text x="${W - 14}" y="${ly}" text-anchor="end" fill="var(--ink-primary)" font-family="var(--font-mono)" font-size="11.5" font-weight="600">${esc(store.formatMetricValue(g.value, null, false))} <tspan fill="var(--ink-muted)" font-weight="400">(${(g.share * 100).toFixed(0)}%)</tspan></text>`;
      const topBrands = g.brands.slice(0, 3).map(b => b.brand).join(' · ');
      const clipped = topBrands.length > 42 ? topBrands.slice(0, 41) + '…' : topBrands;
      svg += `<text x="${lx + 18}" y="${ly + 14}" fill="var(--ink-muted)" font-size="9.5">${esc(clipped)}</text>`;
      svg += `</g>`;
      ly += 34;
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);

    const valEl = container.querySelector('#sb-center-val');
    const lblEl = container.querySelector('#sb-center-lbl');
    const subEl = container.querySelector('#sb-center-sub');

    container.querySelectorAll('.sunburst-arc').forEach(arc => {
      arc.addEventListener('mouseenter', () => {
        if (valEl) valEl.textContent = arc.getAttribute('data-center-val');
        if (lblEl) {
          const txt = arc.getAttribute('data-center-label') || '';
          lblEl.textContent = txt.length > 14 ? txt.slice(0, 13) + '…' : txt;
        }
        if (subEl) subEl.textContent = arc.getAttribute('data-center-sub');
      });
      arc.addEventListener('mouseleave', () => {
        if (valEl) valEl.textContent = defaultVal;
        if (lblEl) lblEl.textContent = defaultLabel;
        if (subEl) subEl.textContent = '100%';
      });
    });

    container.querySelectorAll('[data-filter-group]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter('group', el.getAttribute('data-filter-group')));
    });
  }

  /* ---------- 1D. Hierarchy View: Interactive 3-Column Sankey Flow ---------- */

  function renderHierarchySankey(container, store, sankey) {
    const hasNodes = sankey.cols.every(c => c.length > 0);
    if (!hasNodes) {
      container.innerHTML = '';
      return;
    }

    const W = 760;
    const H = 335;
    const padTop = 30;
    const padBottom = 14;
    const usableH = H - padTop - padBottom;
    const nodeW = 14;
    const colXs = [108, 368, 610];
    const nodePos = new Map();

    // Position nodes cleanly inside each column
    sankey.cols.forEach((colNodes, ci) => {
      const total = colNodes.reduce((a, n) => a + n.value, 0);
      const gap = colNodes.length > 10 ? 5 : colNodes.length > 6 ? 8 : 11;
      const totalGap = gap * Math.max(0, colNodes.length - 1);
      const availH = Math.max(40, usableH - totalGap);
      let y = padTop;

      colNodes.forEach(n => {
        const h = Math.max(6, (n.value / total) * availH);
        nodePos.set(n.id, {
          node: n,
          x: colXs[ci],
          y,
          h,
          outCursor: y,
          inCursor: y
        });
        y += h + gap;
      });
    });

    // Sort links cleanly by source then target y so ribbons minimize crossings
    const sortedLinks = sankey.links.slice().sort((a, b) => {
      const sa = nodePos.get(a.source);
      const sb = nodePos.get(b.source);
      if (sa.y !== sb.y) return sa.y - sb.y;
      return nodePos.get(a.target).y - nodePos.get(b.target).y;
    });

    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    // Column headers
    sankey.headers.forEach((hText, ci) => {
      const anchor = ci === 0 ? 'start' : ci === 2 ? 'end' : 'middle';
      const hx = ci === 0 ? colXs[0] : ci === 2 ? colXs[2] + nodeW : colXs[1] + nodeW / 2;
      svg += `<text x="${hx}" y="15" text-anchor="${anchor}" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5" letter-spacing="0.08em">${esc(hText)}</text>`;
    });

    // Draw smooth cubic Bézier ribbons
    sortedLinks.forEach((lk, li) => {
      const src = nodePos.get(lk.source);
      const tgt = nodePos.get(lk.target);
      if (!src || !tgt) return;

      const srcThick = Math.max(1.8, (lk.value / src.node.value) * src.h);
      const tgtThick = Math.max(1.8, (lk.value / tgt.node.value) * tgt.h);

      const x0 = src.x + nodeW;
      const y0Top = src.outCursor;
      const y0Bot = y0Top + srcThick;
      src.outCursor += srcThick;

      const x1 = tgt.x;
      const y1Top = tgt.inCursor;
      const y1Bot = y1Top + tgtThick;
      tgt.inCursor += tgtThick;

      const mx = (x0 + x1) / 2;
      const d = `M ${x0} ${y0Top.toFixed(1)} C ${mx} ${y0Top.toFixed(1)}, ${mx} ${y1Top.toFixed(1)}, ${x1} ${y1Top.toFixed(1)} L ${x1} ${y1Bot.toFixed(1)} C ${mx} ${y1Bot.toFixed(1)}, ${mx} ${y0Bot.toFixed(1)}, ${x0} ${y0Bot.toFixed(1)} Z`;

      const tt = `<div class="tt-title">${esc(src.node.name)} → ${esc(tgt.node.name)}</div>` +
        `<div class="tt-row"><span>当前度量</span><strong>${esc(store.formatMetricValue(lk.value, null, false))}</strong></div>`;

      svg += `<path class="sankey-link" data-src="${esc(lk.source)}" data-tgt="${esc(lk.target)}" data-tooltip="${esc(tt)}" d="${d}" fill="${lk.color}" fill-opacity="0.28" stroke="${lk.color}" stroke-opacity="0.16" stroke-width="0.5"/>`;
    });

    // Draw node bars & labels
    nodePos.forEach(p => {
      const n = p.node;
      const filterAttr = n.filterKey ? `data-filter-key="${esc(n.filterKey)}" data-filter-val="${esc(n.name)}"` : '';
      const tt = `<div class="tt-title">${esc(n.name)}</div>` +
        `<div class="tt-row"><span>合计</span><strong>${esc(store.formatMetricValue(n.value, null, false))}</strong></div>` +
        (n.filterKey ? `<div class="tt-sub" style="margin-top:4px;margin-bottom:0;">点击按此维度联动筛选</div>` : '');

      svg += `<rect class="chart-interactive sankey-node" data-node-id="${esc(n.id)}" ${filterAttr} data-tooltip="${esc(tt)}" x="${p.x}" y="${p.y.toFixed(1)}" width="${nodeW}" height="${p.h.toFixed(1)}" rx="3" fill="${n.color}"/>`;

      const midY = p.y + p.h / 2 + 3.5;
      if (n.col === 0) {
        const lbl = n.name.length > 15 ? n.name.slice(0, 14) + '…' : n.name;
        svg += `<text x="${p.x - 8}" y="${midY.toFixed(1)}" text-anchor="end" fill="var(--ink-primary)" font-size="11" font-weight="500">${esc(lbl)}</text>`;
      } else if (n.col === 2) {
        const lbl = n.name.length > 21 ? n.name.slice(0, 20) + '…' : n.name;
        svg += `<text x="${p.x + nodeW + 8}" y="${midY.toFixed(1)}" text-anchor="start" fill="var(--ink-primary)" font-size="10.5">${esc(lbl)}</text>`;
      } else if (p.h >= 12) {
        const lbl = n.name.length > 18 ? n.name.slice(0, 17) + '…' : n.name;
        svg += `<text x="${p.x + nodeW + 6}" y="${midY.toFixed(1)}" text-anchor="start" fill="var(--ink-secondary)" font-size="10">${esc(lbl)}</text>`;
      }
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);

    // Interactive ribbon highlighting on node hover
    const links = container.querySelectorAll('.sankey-link');
    container.querySelectorAll('.sankey-node').forEach(nodeEl => {
      const nid = nodeEl.getAttribute('data-node-id');
      nodeEl.addEventListener('mouseenter', () => {
        links.forEach(l => {
          const match = l.getAttribute('data-src') === nid || l.getAttribute('data-tgt') === nid;
          l.setAttribute('fill-opacity', match ? '0.62' : '0.08');
        });
      });
      nodeEl.addEventListener('mouseleave', () => {
        links.forEach(l => l.setAttribute('fill-opacity', '0.28'));
      });
      const fk = nodeEl.getAttribute('data-filter-key');
      const fv = nodeEl.getAttribute('data-filter-val');
      if (fk && fv) {
        nodeEl.addEventListener('click', () => store.toggleFilter(fk, fv));
      }
    });
  }

  /* ---------- 2. Monthly Timeline & 1-12 Seasonal Stacked Chart ---------- */

  function renderMonthlyStackedChart(container, store, series) {
    const items = series.items;
    if (!items.length || items.every(i => i.total <= 0)) {
      container.innerHTML = '';
      return;
    }

    const W = 680;
    const H = 250;
    const padL = 48;
    const padR = 14;
    const padT = 22;
    const padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const maxVal = Math.max(...items.map(i => i.total), 1);

    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    // Horizontal hairline gridlines
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const frac = t / ticks;
      const y = padT + chartH * (1 - frac);
      const tickVal = maxVal * frac;
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border-hairline)" ${t === 0 ? '' : 'stroke-dasharray="2 3"'}/>`;
      const label = store.state.metric === 'spend'
        ? (tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : `${Math.round(tickVal)}`)
        : `${Math.round(tickVal)}`;
      svg += `<text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5">${label}</text>`;
    }

    const slotW = chartW / items.length;
    const barW = Math.min(36, Math.max(10, slotW * 0.58));

    items.forEach((bucket, idx) => {
      const x = padL + idx * slotW + (slotW - barW) / 2;
      let yCursor = padT + chartH;

      const entries = Object.entries(bucket.byGroup).sort((a, b) => b[1] - a[1]);
      entries.forEach(([grp, val]) => {
        const segH = (val / maxVal) * chartH;
        if (segH <= 0) return;
        yCursor -= segH;
        const color = store.getGroupColor(grp);
        const tt = `<div class="tt-title">${esc(bucket.key)} · ${esc(grp)}</div>` +
          `<div class="tt-row"><span>${store.state.metric === 'nights' ? '晚数' : store.state.metric === 'spend' ? '花费' : '入住'}</span><strong>${esc(store.formatMetricValue(val, null, false))}</strong></div>` +
          `<div class="tt-row"><span>当月合计</span><strong>${esc(store.formatMetricValue(bucket.total, null, false))}</strong></div>`;

        svg += `<rect class="chart-interactive" data-filter-group="${esc(grp)}" data-tooltip="${esc(tt)}" x="${x.toFixed(1)}" y="${yCursor.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1.5, segH).toFixed(1)}" rx="2" fill="${color}" stroke="var(--bg-surface)" stroke-width="0.7"/>`;
      });

      if (bucket.total > 0) {
        const topLabel = store.state.metric === 'spend'
          ? (bucket.total >= 1000 ? `${(bucket.total / 1000).toFixed(1)}k` : Math.round(bucket.total))
          : Math.round(bucket.total);
        svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(yCursor - 5).toFixed(1)}" text-anchor="middle" fill="var(--ink-secondary)" font-family="var(--font-mono)" font-size="9">${topLabel}</text>`;
      }

      // X-axis label
      svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5">${esc(bucket.label)}</text>`;
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);
    container.querySelectorAll('[data-filter-group]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter('group', el.getAttribute('data-filter-group')));
    });
  }

  /* ---------- 3. Annual GitHub-Style Calendar Heatmap ---------- */

  function renderCalendarHeatmap(container, store, yearStr, nightData, onSelectStay) {
    const year = Number(yearStr) || 2026;
    const jan1 = new Date(year, 0, 1);
    const dec31 = new Date(year, 11, 31);
    const startDow = jan1.getDay(); // 0 = Sun

    const cell = 13.5;
    const gap = 3;
    const step = cell + gap;
    const leftPad = 34;
    const topPad = 24;

    const totalDays = Math.round((dec31 - jan1) / 86400000) + 1;
    const totalWeeks = Math.ceil((startDow + totalDays) / 7);
    const W = leftPad + totalWeeks * step + 12;
    const H = topPad + 7 * step + 8;

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const daysLbl = { 1: 'Mon', 3: 'Wed', 5: 'Fri' };

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="min-width:740px;">`;

    // Day-of-week labels
    Object.entries(daysLbl).forEach(([dow, lbl]) => {
      const y = topPad + Number(dow) * step + cell * 0.78;
      svg += `<text x="0" y="${y.toFixed(1)}" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5">${lbl}</text>`;
    });

    // Month labels & Day cells
    const seenMonth = new Set();
    let activeNightsInYear = 0;

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(year, 0, 1 + i);
      const m = d.getMonth();
      const dow = d.getDay();
      const weekIdx = Math.floor((startDow + i) / 7);
      const x = leftPad + weekIdx * step;
      const y = topPad + dow * step;

      if (!seenMonth.has(m)) {
        seenMonth.add(m);
        svg += `<text x="${x.toFixed(1)}" y="14" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="10">${months[m]}</text>`;
      }

      const iso = store.formatISODateLocal(d);
      const entries = nightData.byDate.get(iso);

      if (entries && entries.length > 0) {
        activeNightsInYear += entries.length;
        const primary = entries[0];
        const color = store.getGroupColor(primary.stay.group);
        const ttLines = entries.map(e =>
          `<div class="tt-title">${esc(e.stay.hotelName)}</div>` +
          `<div class="tt-sub">${esc(iso)} · ${esc(e.stay.city)}, ${esc(e.stay.country)}</div>` +
          `<div class="tt-row"><span>品牌</span><strong>${esc(e.stay.brand)}</strong></div>` +
          `<div class="tt-row"><span>晚均价 ADR</span><strong>${esc(store.formatCurrency(e.nightlyRate))}/晚</strong></div>` +
          `<div class="tt-row"><span>第 ${e.nightIndex}/${e.totalNights} 晚</span><strong>点击查看档案</strong></div>`
        ).join('<hr style="border:none;border-top:1px solid var(--border-hairline);margin:6px 0;"/>');

        svg += `<rect class="heatmap-cell" data-stay-id="${esc(primary.stay.id)}" data-tooltip="${esc(ttLines)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${color}"/>`;
      } else {
        const isWknd = dow === 5 || dow === 6;
        const emptyFill = isWknd ? 'var(--border-hairline)' : 'var(--bg-surface-alt)';
        const tt = `<div class="tt-sub" style="margin:0;">${esc(iso)} · 无入住记录</div>`;
        svg += `<rect class="heatmap-cell" data-tooltip="${esc(tt)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.5" fill="${emptyFill}"/>`;
      }
    }

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);
    container.querySelectorAll('[data-stay-id]').forEach(el => {
      el.addEventListener('click', () => {
        if (onSelectStay) onSelectStay(el.getAttribute('data-stay-id'));
      });
    });

    return activeNightsInYear;
  }

  /* ---------- 4. Group / Property Efficiency Quadrant Chart ---------- */

  function renderEfficiencyQuadrant(container, store, filtered, mode, onSelectStay) {
    if (!filtered || !filtered.length) {
      container.innerHTML = '';
      return;
    }

    let points = [];
    if (mode === 'property') {
      const map = new Map();
      filtered.forEach(s => {
        if (!map.has(s.hotelName)) {
          map.set(s.hotelName, {
            id: s.id,
            label: s.hotelName,
            sub: `${s.city} · ${s.brand}`,
            group: s.group,
            color: store.getGroupColor(s.group),
            nights: 0,
            stays: 0,
            spend: 0
          });
        }
        const p = map.get(s.hotelName);
        p.nights += Number(s.nights) || 0;
        p.stays += 1;
        p.spend += store.convertAmount(s.costCash, s.currency, store.state.displayCurrency);
      });
      points = Array.from(map.values()).map(p => Object.assign(p, {
        adr: p.nights > 0 ? p.spend / p.nights : 0
      }));
    } else {
      const map = new Map();
      filtered.forEach(s => {
        const g = s.group || 'Independent & Regional';
        if (!map.has(g)) {
          map.set(g, {
            id: g,
            label: g,
            sub: store.getGroupNameZh(g),
            group: g,
            color: store.getGroupColor(g),
            nights: 0,
            stays: 0,
            spend: 0,
            pointsEarned: 0
          });
        }
        const p = map.get(g);
        p.nights += Number(s.nights) || 0;
        p.stays += 1;
        p.spend += store.convertAmount(s.costCash, s.currency, store.state.displayCurrency);
        p.pointsEarned += (Number(s.basePointsEarned) || 0) + (Number(s.bonusPointsEarned) || 0) + (Number(s.extraPointsEarned) || 0);
      });
      points = Array.from(map.values()).map(p => Object.assign(p, {
        adr: p.nights > 0 ? p.spend / p.nights : 0
      }));
    }

    const W = 740;
    const H = 310;
    const padL = 56;
    const padR = 26;
    const padT = 26;
    const padB = 40;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;

    const totalNights = points.reduce((a, p) => a + p.nights, 0);
    const totalSpend = points.reduce((a, p) => a + p.spend, 0);
    const avgADR = totalNights > 0 ? totalSpend / totalNights : 0;
    const avgY = points.length > 0 ? points.reduce((a, p) => a + (store.state.metric === 'stays' ? p.stays : p.nights), 0) / points.length : 1;

    const yKey = store.state.metric === 'stays' ? 'stays' : 'nights';
    const yAxisLabel = yKey === 'stays' ? '入住次数 (Stays)' : '累计晚数 (Nights)';

    const maxADR = Math.max(...points.map(p => p.adr), avgADR * 1.4, 500) * 1.16;
    const maxYVal = Math.max(...points.map(p => p[yKey]), avgY * 1.4, 2) * 1.22;
    const maxSpend = Math.max(...points.map(p => p.spend), 1);

    const sx = (v) => padL + (v / maxADR) * chartW;
    const sy = (v) => padT + chartH - (v / maxYVal) * chartH;

    const crossX = sx(avgADR);
    const crossY = sy(avgY);

    let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    // Subtle 4-quadrant tint fills
    svg += `<rect x="${padL}" y="${padT}" width="${Math.max(0, crossX - padL).toFixed(1)}" height="${Math.max(0, crossY - padT).toFixed(1)}" fill="var(--accent-jade)" fill-opacity="0.04"/>`;
    svg += `<rect x="${crossX.toFixed(1)}" y="${padT}" width="${Math.max(0, W - padR - crossX).toFixed(1)}" height="${Math.max(0, crossY - padT).toFixed(1)}" fill="var(--accent-brass)" fill-opacity="0.06"/>`;
    svg += `<rect x="${crossX.toFixed(1)}" y="${crossY.toFixed(1)}" width="${Math.max(0, W - padR - crossX).toFixed(1)}" height="${Math.max(0, padT + chartH - crossY).toFixed(1)}" fill="var(--accent-brass)" fill-opacity="0.03"/>`;

    // Outer hairline plot frame & gridlines
    svg += `<rect x="${padL}" y="${padT}" width="${chartW}" height="${chartH}" fill="none" stroke="var(--border-hairline)"/>`;
    [0.25, 0.5, 0.75, 1].forEach(f => {
      const gx = padL + chartW * f;
      const gy = padT + chartH * (1 - f);
      const xVal = maxADR * f;
      const yVal = maxYVal * f;
      svg += `<line x1="${gx.toFixed(1)}" y1="${padT}" x2="${gx.toFixed(1)}" y2="${padT + chartH}" stroke="var(--border-hairline)" stroke-dasharray="2 3"/>`;
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="var(--border-hairline)" stroke-dasharray="2 3"/>`;
      svg += `<text x="${gx.toFixed(1)}" y="${padT + chartH + 16}" text-anchor="middle" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5">${esc(store.formatCurrency(Math.round(xVal)))}</text>`;
      svg += `<text x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" fill="var(--ink-muted)" font-family="var(--font-mono)" font-size="9.5">${yVal.toFixed(yVal < 4 ? 1 : 0)}</text>`;
    });

    // Crosshair reference lines (Mean ADR & Mean Nights/Stays)
    svg += `<line x1="${crossX.toFixed(1)}" y1="${padT}" x2="${crossX.toFixed(1)}" y2="${padT + chartH}" stroke="var(--accent-brass)" stroke-width="1.15" stroke-dasharray="4 3" stroke-opacity="0.72"/>`;
    svg += `<line x1="${padL}" y1="${crossY.toFixed(1)}" x2="${W - padR}" y2="${crossY.toFixed(1)}" stroke="var(--accent-brass)" stroke-width="1.15" stroke-dasharray="4 3" stroke-opacity="0.72"/>`;

    // Crosshair labels
    svg += `<text x="${Math.min(W - padR - 4, crossX + 5).toFixed(1)}" y="${padT + 12}" fill="var(--accent-brass)" font-family="var(--font-mono)" font-size="9">均价 ${esc(store.formatCurrency(Math.round(avgADR)))}</text>`;
    svg += `<text x="${W - padR - 5}" y="${Math.max(padT + 14, crossY - 5).toFixed(1)}" text-anchor="end" fill="var(--accent-brass)" font-family="var(--font-mono)" font-size="9">均值 ${avgY.toFixed(1)}</text>`;

    // Editorial Quadrant Corner Captions
    svg += `<text x="${padL + 8}" y="${padT + 14}" fill="var(--ink-muted)" font-size="9.5" font-weight="600">高效主力 · 性价比基石</text>`;
    svg += `<text x="${W - padR - 8}" y="${padT + 14}" text-anchor="end" fill="var(--ink-muted)" font-size="9.5" font-weight="600">旗舰核心 · 高奢常驻</text>`;
    svg += `<text x="${padL + 8}" y="${padT + chartH - 7}" fill="var(--ink-muted)" font-size="9.5">轻量补充 · 实用过渡</text>`;
    svg += `<text x="${W - padR - 8}" y="${padT + chartH - 7}" text-anchor="end" fill="var(--ink-muted)" font-size="9.5">奢华精选 · 标杆打卡</text>`;

    // Axis titles
    svg += `<text x="${padL + chartW / 2}" y="${H - 5}" text-anchor="middle" fill="var(--ink-secondary)" font-size="10">晚均单价 ADR (${esc(store.state.displayCurrency)} / 晚) →</text>`;
    svg += `<text x="14" y="${padT + chartH / 2}" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" transform="rotate(-90 14 ${padT + chartH / 2})">${esc(yAxisLabel)} →</text>`;

    // Sort larger bubbles first so smaller bubbles remain clickable on top
    const ordered = points.slice().sort((a, b) => b.spend - a.spend);
    const placedLabels = [];

    ordered.forEach(p => {
      const cx = sx(p.adr);
      const cy = sy(p[yKey]);
      const r = mode === 'property'
        ? Math.max(6, Math.min(18, 5 + Math.sqrt(p.spend / maxSpend) * 13))
        : Math.max(9, Math.min(26, 8 + Math.sqrt(p.spend / maxSpend) * 18));

      const isSelected = mode === 'group' && store.state.filters.group === p.group;
      const tt = `<div class="tt-title">${esc(p.label)}</div>` +
        `<div class="tt-sub">${esc(p.sub)}${mode === 'group' ? ' · 点击联动筛选' : ' · 点击打开详情'}</div>` +
        `<div class="tt-row"><span>晚均 ADR</span><strong>${esc(store.formatCurrency(Math.round(p.adr)))}/晚</strong></div>` +
        `<div class="tt-row"><span>总晚数 Nights</span><strong>${p.nights} 晚</strong></div>` +
        `<div class="tt-row"><span>入住次数 Stays</span><strong>${p.stays} 次</strong></div>` +
        `<div class="tt-row"><span>现金总花费</span><strong>${esc(store.formatCurrency(Math.round(p.spend)))}</strong></div>`;

      const actionAttr = mode === 'group'
        ? `data-q-group="${esc(p.group)}"`
        : `data-q-stay="${esc(p.id)}"`;

      svg += `<g class="chart-interactive" ${actionAttr} data-tooltip="${esc(tt)}">`;
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.color}" fill-opacity="${isSelected ? 0.92 : 0.76}" stroke="${isSelected ? 'var(--ink-primary)' : 'var(--bg-surface)'}" stroke-width="${isSelected ? 2.2 : 1.6}"/>`;

      // Smart non-overlapping label placement (in property mode, label top 6 standout properties cleanly; all others show full rich tooltip on hover)
      const shouldLabel = mode === 'group' || (ordered.indexOf(p) < 6 && placedLabels.length < 6);
      if (shouldLabel) {
        const shortLbl = p.label.length > 18 ? p.label.slice(0, 17) + '…' : p.label;
        const estW = shortLbl.length * 6.4;
        const rightSide = cx + r + estW + 10 < W - padR;
        let lx = rightSide ? cx + r + 6 : cx - r - 6;
        let ly = cy + 3.5;
        const anchor = rightSide ? 'start' : 'end';

        // Keep clear of top/bottom quadrant corner captions
        const minY = padT + 26;
        const maxY = padT + chartH - 22;
        ly = Math.max(minY, Math.min(maxY, ly));

        // Iterative vertical separation against previously placed labels
        for (let pass = 0; pass < 4; pass++) {
          let moved = false;
          for (const prev of placedLabels) {
            const xOverlap = Math.abs(prev.cx - (anchor === 'start' ? lx + estW / 2 : lx - estW / 2)) < (prev.w + estW) / 2 + 8;
            if (xOverlap && Math.abs(prev.y - ly) < 15) {
              ly = ly <= prev.y ? prev.y - 16 : prev.y + 16;
              ly = Math.max(minY, Math.min(maxY, ly));
              moved = true;
            }
          }
          if (!moved) break;
        }
        placedLabels.push({ cx: anchor === 'start' ? lx + estW / 2 : lx - estW / 2, w: estW, y: ly });

        svg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="var(--ink-primary)" font-size="${mode === 'group' ? 11 : 9.5}" font-weight="${mode === 'group' ? 600 : 500}">${esc(shortLbl)}</text>`;
      }
      svg += `</g>`;
    });

    svg += `</svg>`;
    container.innerHTML = svg;
    bindTooltipHandlers(container);

    container.querySelectorAll('[data-q-group]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter('group', el.getAttribute('data-q-group')));
    });
    container.querySelectorAll('[data-q-stay]').forEach(el => {
      el.addEventListener('click', () => {
        if (onSelectStay) onSelectStay(el.getAttribute('data-q-stay'));
      });
    });
  }

  global.ArchiveCharts = {
    renderHierarchyStackedBar,
    renderHierarchyTreemap,
    renderHierarchySunburst,
    renderHierarchySankey,
    renderMonthlyStackedChart,
    renderCalendarHeatmap,
    renderEfficiencyQuadrant,
    showTooltip,
    hideTooltip
  };
})(window);
