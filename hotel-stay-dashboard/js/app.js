/* ==========================================================================
   Personal Hotel Stay Archive — Main Interactive Application (v2 Editorial)
   ========================================================================== */

(function (global) {
  'use strict';

  const Icons = global.ArchiveIcons;
  const Charts = global.ArchiveCharts;
  const esc = Icons.esc;

  const store = global.createArchiveStore();
  const ghSync = typeof global.createGitHubSync === 'function'
    ? global.createGitHubSync(store, { onToast: showToast })
    : null;

  store.subscribePersistError((err) => {
    const isQuota = err && (err.name === 'QuotaExceededError' || err.code === 22);
    if (isQuota) {
      showToast('本地存储空间已满（5MB 上限）！请绑定「GitHub 同步」直传图片或导出后清理大图');
    } else {
      showToast('浏览器拒绝写入本地存储（可能处于无痕/受限模式），请绑定「GitHub 同步」保存数据');
    }
  });

  function resolveIconUrl(url) {
    if (!url) return null;
    return ghSync ? ghSync.resolveDisplayUrl(url) : url;
  }

  function resolveIconMap(mapObj) {
    if (!mapObj || !ghSync) return mapObj || {};
    const out = {};
    Object.keys(mapObj).forEach(k => {
      out[k] = ghSync.resolveDisplayUrl(mapObj[k]);
    });
    return out;
  }

  let drawerState = { open: false, mode: null, stayId: null, hotelName: null, wishId: null, brandId: null, fanId: null, propId: null };
  let activeModal = null;
  let lastRenderedTab = null;

  /* ---------- Toast Notification ---------- */

  function showToast(msg) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function slugify(s) {
    return String(s || 'brand').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
  }

  /* ---------- Unified Dual-Layer Emblem Helper (compact vs full) ---------- */

  function renderEmblemForHotel(hotelName, brandId, brandName, groupId, size, isLit, variant) {
    const resolved = store.resolveBrand(brandId, brandName);
    const color = store.getGroupColor(groupId || (resolved && resolved.groupId) || 'Independent & Regional');
    const bid = (resolved && resolved.id) || brandId || slugify(brandName || hotelName);
    const customCompact = resolveIconUrl((store.state.customIcons.brands && store.state.customIcons.brands[bid]) || null);
    const customFull = resolveIconUrl((store.state.customIcons.brandFull && store.state.customIcons.brandFull[bid]) || null) || customCompact || null;

    return Icons.renderBrandBadgeSVG(resolved, {
      size: size || 38,
      isLit: isLit !== false,
      variant: variant || 'compact',
      color,
      brandId: bid,
      customUrl: customCompact,
      customFullUrl: customFull,
      hotelName,
      brandName,
      moFanRegistry: store.moFanRegistry,
      customMoFans: resolveIconMap(store.state.customIcons.moFans),
      moFanManifest: store.moFanManifest,
      logoManifest: store.logoManifest
    });
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 200);
  }

  /* ---------- Header & Filter Bar Rendering ---------- */

  function renderHeader() {
    const s = store.state;
    const opts = store.getFilterOptions();
    const filtered = store.getFilteredStays();
    const passport = store.computeBrandPassport();

    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.innerHTML = s.theme === 'dark' ? Icons.UI_ICONS.sun : Icons.UI_ICONS.moon;
      themeBtn.title = s.theme === 'dark' ? '切换至浅色杂志模式' : '切换至深色奢华模式';
    }

    document.querySelectorAll('.nav-pill[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === s.activeTab);
    });
    const cntLedger = document.getElementById('nav-count-ledger');
    if (cntLedger) cntLedger.textContent = `${filtered.length}`;
    const cntBrands = document.getElementById('nav-count-brands');
    if (cntBrands) cntBrands.textContent = `${passport.totalLit}/${passport.totalItems}`;

    document.querySelectorAll('.metric-btn[data-metric]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-metric') === s.metric);
    });

    const currSel = document.getElementById('currency-select');
    if (currSel && currSel.value !== s.displayCurrency) currSel.value = s.displayCurrency;

    const filterMeta = [
      { id: 'filter-year', key: 'year', allLabel: '全部年份', list: opts.years },
      { id: 'filter-group', key: 'group', allLabel: '全部集团', list: opts.groups },
      { id: 'filter-tier', key: 'tier', allLabel: '全部档次', list: opts.tiers },
      { id: 'filter-city', key: 'city', allLabel: '全部城市', list: opts.cities },
      { id: 'filter-payment', key: 'payment', allLabel: '全部支付', list: opts.payments },
      { id: 'filter-purpose', key: 'purpose', allLabel: '全部目的', list: opts.purposes }
    ];

    filterMeta.forEach(fm => {
      const sel = document.getElementById(fm.id);
      if (!sel) return;
      const current = s.filters[fm.key];
      sel.innerHTML = [`<option value="ALL">${fm.allLabel}</option>`]
        .concat(fm.list.map(v => `<option value="${esc(v)}"${v === current ? ' selected' : ''}>${esc(v)}</option>`))
        .join('');
      sel.value = current;
      const wrap = sel.closest('.filter-group');
      if (wrap) wrap.classList.toggle('has-value', current !== 'ALL');
    });

    const chipsRow = document.getElementById('active-filters-row');
    if (chipsRow) {
      const labels = { year: '年份', group: '集团', tier: '档次', city: '城市', payment: '支付', purpose: '目的' };
      const chips = Object.entries(s.filters)
        .filter(([, v]) => v !== 'ALL')
        .map(([k, v]) => `<span class="filter-chip">${labels[k]}: ${esc(v)} <button type="button" data-clear-filter="${k}" aria-label="清除筛选">${Icons.UI_ICONS.close}</button></span>`);
      if (chips.length) {
        chips.push(`<button type="button" class="reset-filter-btn" id="btn-reset-filters">${Icons.UI_ICONS.reset} 重置筛选</button>`);
        chipsRow.innerHTML = chips.join('');
        chipsRow.querySelectorAll('[data-clear-filter]').forEach(b => {
          b.addEventListener('click', () => store.setFilter(b.getAttribute('data-clear-filter'), 'ALL'));
        });
        const rb = document.getElementById('btn-reset-filters');
        if (rb) rb.addEventListener('click', () => store.resetFilters());
      } else {
        chipsRow.innerHTML = `<span style="font-size:0.74rem;color:var(--ink-muted);">显示全部 <strong class="mono" style="color:var(--ink-primary);">${filtered.length}</strong> 条入住档案</span>`;
      }
    }
  }

  function renderEmptyState(title, desc) {
    return `<div class="empty-state">
      <div style="color:var(--accent-brass);">${Icons.UI_ICONS.compass}</div>
      <h4>${esc(title || '当前筛选条件下暂无住宿记录')}</h4>
      <p>${esc(desc || '可尝试调整顶部多维筛选条件，或一键重置恢复完整住宿档案。')}</p>
      <button type="button" class="icon-btn primary" data-action="reset-filters">${Icons.UI_ICONS.reset} 重置全部筛选</button>
    </div>`;
  }

  /* ---------- VIEW 1: Overview Editorial Bento Dashboard ---------- */

  function renderOverview(root) {
    const filtered = store.getFilteredStays();
    const kpi = store.computeKPIs(filtered);
    const m = store.state.metric;

    const kpiHtml = `
      <div class="kpi-strip">
        <div class="kpi-card ${m === 'nights' ? 'is-primary-metric' : ''}">
          <div class="kpi-head">
            <span class="kpi-label">总入住晚数 · Nights</span>
            ${m === 'nights' ? '<span class="kpi-tag">ACTIVE</span>' : ''}
          </div>
          <div class="kpi-value">${kpi.totalNights}</div>
          <div class="kpi-sub">均住 <strong class="mono">${kpi.alos.toFixed(2)}</strong> 晚/次${kpi.upcomingCount ? ` · 含 ${kpi.upcomingCount} 待入住` : ''}</div>
        </div>

        <div class="kpi-card ${m === 'spend' ? 'is-primary-metric' : ''}">
          <div class="kpi-head">
            <span class="kpi-label">现金总花费 · Spend</span>
            ${m === 'spend' ? '<span class="kpi-tag">ACTIVE</span>' : ''}
          </div>
          <div class="kpi-value">${esc(store.formatCurrency(Math.round(kpi.totalSpend)))}</div>
          <div class="kpi-sub">晚均 ADR <strong class="mono">${esc(store.formatCurrency(Math.round(kpi.adr)))}</strong></div>
        </div>

        <div class="kpi-card ${m === 'stays' ? 'is-primary-metric' : ''}">
          <div class="kpi-head">
            <span class="kpi-label">入住段数 · Stays</span>
            ${m === 'stays' ? '<span class="kpi-tag">ACTIVE</span>' : ''}
          </div>
          <div class="kpi-value">${kpi.totalStays}</div>
          <div class="kpi-sub">覆盖 <strong class="mono">${kpi.uniqueHotels}</strong> 家酒店 · ${kpi.uniqueBrands} 品牌</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head"><span class="kpi-label">足迹版图 · Footprint</span></div>
          <div class="kpi-value">${kpi.uniqueCities} <span style="font-size:1rem;color:var(--ink-muted);">城</span></div>
          <div class="kpi-sub">跨越 <strong class="mono">${kpi.uniqueCountries}</strong> 个国家 / 地区</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head"><span class="kpi-label">权威榜单 · Honors</span></div>
          <div class="kpi-value">${kpi.awardedCount} <span style="font-size:1rem;color:var(--ink-muted);">家</span></div>
          <div class="kpi-sub">已核实米其林钥匙 / 福布斯上榜</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head"><span class="kpi-label">回血积分 · Earned</span></div>
          <div class="kpi-value">${kpi.totalPointsEarned.toLocaleString('en-US')}</div>
          <div class="kpi-sub">基础 + 精英奖励 + 额外活动分</div>
        </div>
      </div>
    `;

    if (!filtered.length) {
      root.innerHTML = `<div class="view-section">${kpiHtml}${renderEmptyState()}</div>`;
      bindResetButtons(root);
      return;
    }

    const hierarchy = store.computeGroupHierarchy(filtered);
    const topHotels = store.computeTopHotels(filtered);
    const nightData = store.computeNightByNightData(filtered);
    const monthly = store.computeMonthlySeries(filtered, store.state.monthlyMode);

    const allYears = store.getFilterOptions().years;
    if (store.state.filters.year !== 'ALL') {
      store.state.heatmapYear = store.state.filters.year;
    } else if (allYears.length && !allYears.includes(store.state.heatmapYear)) {
      store.state.heatmapYear = allYears.includes('2026') ? '2026' : allYears[0];
    }

    const metricLabelZh = m === 'nights' ? '晚数 (Nights)' : m === 'spend' ? `现金花费 (${store.state.displayCurrency})` : '入住段数 (Stays)';

    root.innerHTML = `
      <div class="view-section">
        ${kpiHtml}

        <div class="bento-grid">
          <!-- 01. Group Hierarchy Master Card (8 cols) -->
          <section class="bento-card span-8">
            <div class="card-header">
              <div>
                <div class="card-kicker">01 · PORTFOLIO HIERARCHY</div>
                <h2 class="card-title">集团与品牌层级分布</h2>
                <p class="card-subtitle">当前度量：${esc(metricLabelZh)} · 点击任意集团色块/节点触发全局联动筛选</p>
              </div>
              <div class="seg-tabs" role="tablist">
                <button class="seg-btn ${store.state.hierarchyView === 'bar' ? 'active' : ''}" data-hview="bar">堆叠条形图</button>
                <button class="seg-btn ${store.state.hierarchyView === 'treemap' ? 'active' : ''}" data-hview="treemap">矩形树图</button>
                <button class="seg-btn ${store.state.hierarchyView === 'sunburst' ? 'active' : ''}" data-hview="sunburst">旭日图</button>
                <button class="seg-btn ${store.state.hierarchyView === 'sankey' ? 'active' : ''}" data-hview="sankey">桑基流向图</button>
              </div>
            </div>

            ${store.state.hierarchyView === 'sankey' ? `
              <div class="sankey-subbar">
                <span>流向路径选择：</span>
                <div class="seg-tabs">
                  <button class="seg-btn ${store.state.sankeyMode === 'group-brand-purpose' ? 'active' : ''}" data-smode="group-brand-purpose">集团 → 品牌 → 支付/目的</button>
                  <button class="seg-btn ${store.state.sankeyMode === 'year-group-city' ? 'active' : ''}" data-smode="year-group-city">年份 → 集团 → 城市</button>
                </div>
              </div>
            ` : ''}

            <div class="chart-stage" id="hierarchy-chart-stage"></div>

            <div class="chart-legend" id="hierarchy-legend">
              ${hierarchy.groups.map(g => `
                <button type="button" class="legend-item ${store.state.filters.group === g.group ? 'is-selected' : ''}" data-legend-group="${esc(g.group)}">
                  <span class="legend-swatch" style="background:${g.color};"></span>
                  <span>${esc(g.group)}</span>
                  <span class="mono" style="color:var(--ink-muted);">${esc(store.formatMetricValue(g.value, null, true))}</span>
                </button>
              `).join('')}
            </div>
          </section>

          <!-- 02. Top Highlight Properties Leaderboard (4 cols) -->
          <section class="bento-card span-4">
            <div class="card-header">
              <div>
                <div class="card-kicker">02 · HIGHLIGHT PROPERTIES</div>
                <h2 class="card-title">高光单店榜单</h2>
                <p class="card-subtitle">按 ${esc(metricLabelZh)} 排序 · 点击查看完整档案</p>
              </div>
            </div>
            <div class="leaderboard-list" id="top-hotels-list">
              ${topHotels.slice(0, 6).map((h, i) => {
                const aw = store.state.awards[h.hotelName];
                const emblem = renderEmblemForHotel(h.hotelName, h.brandId, h.brand, h.group, 38, true, 'compact');
                const subMetric = m === 'spend'
                  ? `${h.nights} 晚 · ${h.stays} 次`
                  : `${store.formatCurrency(Math.round(h.spend))} · ${h.stays} 次`;
                return `
                  <div class="leader-row" data-open-stay="${esc(h.latestStayId)}">
                    <div class="leader-rank">${String(i + 1).padStart(2, '0')}</div>
                    <div>${emblem}</div>
                    <div class="leader-info">
                      <div class="leader-name" title="${esc(h.hotelName)}">${esc(h.hotelName)}</div>
                      <div class="leader-meta">
                        <span>${esc(h.city)}</span>
                        <span>·</span>
                        <span>${esc(h.brand)}</span>
                        ${aw && (aw.michelinKeys || aw.forbesRating || aw.worlds50BestRank) ? Icons.renderAwardBadgesHTML(aw, { compact: true }) : ''}
                      </div>
                    </div>
                    <div class="leader-metric">
                      <div class="leader-metric-val">${esc(store.formatMetricValue(h.metricValue, null, true))}</div>
                      <div class="leader-metric-sub">${esc(subMetric)}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <!-- 03. Group Efficiency Quadrant (12 cols) -->
          <section class="bento-card span-12">
            <div class="card-header">
              <div>
                <div class="card-kicker">03 · GROUP EFFICIENCY QUADRANT</div>
                <h2 class="card-title">集团效率象限图（晚均单价 ADR × 规模频次 × 气泡=总花费）</h2>
                <p class="card-subtitle">虚线标示整体加权均价（${esc(store.formatCurrency(Math.round(kpi.adr)))}/晚）与均值线，直观区分「高效主力 / 旗舰核心 / 奢华精选 / 轻量补充」四象限</p>
              </div>
              <div class="seg-tabs">
                <button class="seg-btn ${store.state.quadrantMode === 'group' ? 'active' : ''}" data-qmode="group">按集团视图</button>
                <button class="seg-btn ${store.state.quadrantMode === 'property' ? 'active' : ''}" data-qmode="property">按单店分布</button>
              </div>
            </div>
            <div class="quadrant-layout">
              <div class="chart-stage" id="quadrant-chart-stage" style="min-height:290px;"></div>
              <div class="quadrant-ledger">
                <div class="card-kicker" style="margin-bottom:2px;">EFFICIENCY LEDGER · 点击集团联动筛选</div>
                ${renderQuadrantLedgerHTML(hierarchy, kpi.adr)}
              </div>
            </div>
          </section>

          <!-- 04. Monthly Stacked Trend & Seasonal 1-12 View (7 cols) -->
          <section class="bento-card span-7">
            <div class="card-header">
              <div>
                <div class="card-kicker">04 · TEMPORAL CADENCE</div>
                <h2 class="card-title">月度堆叠趋势与季节规律</h2>
                <p class="card-subtitle">${store.state.monthlyMode === 'seasonal' ? '聚合多年 1–12 月分布，洞察淡旺季出行节奏' : '按真实时间轴展示各集团月度分布'}</p>
              </div>
              <div class="seg-tabs">
                <button class="seg-btn ${store.state.monthlyMode === 'timeline' ? 'active' : ''}" data-mmode="timeline">时间轴视图</button>
                <button class="seg-btn ${store.state.monthlyMode === 'seasonal' ? 'active' : ''}" data-mmode="seasonal">1–12月合并季节性</button>
              </div>
            </div>
            <div class="chart-stage" id="monthly-chart-stage" style="min-height:240px;"></div>
          </section>

          <!-- 04B. Weekday/Weekend & Purpose/Payment Rhythm (5 cols) -->
          <section class="bento-card span-5">
            <div class="card-header">
              <div>
                <div class="card-kicker">04B · STAY RHYTHM & MIX</div>
                <h2 class="card-title">周中/周末与出行结构</h2>
                <p class="card-subtitle">逐晚精算周五/周六（周末）与周日–周四（周中）节奏</p>
              </div>
            </div>
            <div class="rhythm-stack" id="rhythm-panel">
              ${renderRhythmBlocksHTML(nightData, filtered)}
            </div>
          </section>

          <!-- 05. Annual Calendar Heatmap (12 cols) -->
          <section class="bento-card span-12">
            <div class="card-header">
              <div>
                <div class="card-kicker">05 · ANNUAL FOOTPRINT HEATMAP</div>
                <h2 class="card-title">年度入住日历热力图</h2>
                <p class="card-subtitle">按酒店集团着色逐晚点亮 · 悬停查看当日下榻酒店，点击直达详情抽屉</p>
              </div>
              <div class="seg-tabs">
                ${allYears.map(y => `<button class="seg-btn ${store.state.heatmapYear === y ? 'active' : ''}" data-hmyear="${esc(y)}">${esc(y)}</button>`).join('')}
              </div>
            </div>
            <div class="heatmap-scroll" id="heatmap-stage"></div>
            <div class="heatmap-footer">
              <span id="heatmap-summary"></span>
              <span>色块代表对应酒店集团 · 较深灰格为周五/周六</span>
            </div>
          </section>

          <!-- 06. Authoritative Lists & Honors — 3 SEPARATE DEDICATED COLUMNS (12 cols) -->
          <section class="bento-card span-12">
            <div class="card-header">
              <div>
                <div class="card-kicker">06 · AUTHORITATIVE LISTS & HONORS</div>
                <h2 class="card-title">权威榜单与荣誉徽章（三大体系独立拆列）</h2>
                <p class="card-subtitle">源自独立配置 <code class="mono">data/awardsRegistry.json</code> · 米其林钥匙、World's 50/100 Best、福布斯旅游指南三大榜单各自独立呈现，未核实酒店单独归档绝不编造</p>
              </div>
              <div class="seg-tabs">
                <button class="seg-btn ${store.state.awardsStatusFilter === 'all' ? 'active' : ''}" data-awstat="all">全部状态</button>
                <button class="seg-btn ${store.state.awardsStatusFilter === 'stayed' ? 'active' : ''}" data-awstat="stayed">仅已入住</button>
                <button class="seg-btn ${store.state.awardsStatusFilter === 'unvisited' ? 'active' : ''}" data-awstat="unvisited">心愿单 / 推荐未住</button>
              </div>
            </div>
            ${renderHonorsTriptychHTML()}
          </section>
        </div>
      </div>
    `;

    // Render SVG Charts
    const hStage = document.getElementById('hierarchy-chart-stage');
    if (store.state.hierarchyView === 'bar') Charts.renderHierarchyStackedBar(hStage, store, hierarchy);
    else if (store.state.hierarchyView === 'treemap') Charts.renderHierarchyTreemap(hStage, store, hierarchy);
    else if (store.state.hierarchyView === 'sunburst') Charts.renderHierarchySunburst(hStage, store, hierarchy);
    else Charts.renderHierarchySankey(hStage, store, store.computeSankeyData(filtered, store.state.sankeyMode));

    Charts.renderEfficiencyQuadrant(
      document.getElementById('quadrant-chart-stage'),
      store,
      filtered,
      store.state.quadrantMode,
      (stayId) => openStayDrawer(stayId)
    );

    Charts.renderMonthlyStackedChart(document.getElementById('monthly-chart-stage'), store, monthly);

    const hmStage = document.getElementById('heatmap-stage');
    const nightsInYear = Charts.renderCalendarHeatmap(hmStage, store, store.state.heatmapYear, nightData, (stayId) => openStayDrawer(stayId));
    const hmSum = document.getElementById('heatmap-summary');
    if (hmSum) {
      hmSum.innerHTML = `<strong class="mono" style="color:var(--ink-primary);">${esc(store.state.heatmapYear)}</strong> 年共点亮 <strong class="mono" style="color:var(--accent-brass);">${nightsInYear}</strong> 个入住晚`;
    }

    // Bind Interactive Events
    root.querySelectorAll('[data-hview]').forEach(b => b.addEventListener('click', () => { store.state.hierarchyView = b.getAttribute('data-hview'); store.notify(); }));
    root.querySelectorAll('[data-smode]').forEach(b => b.addEventListener('click', () => { store.state.sankeyMode = b.getAttribute('data-smode'); store.notify(); }));
    root.querySelectorAll('[data-qmode]').forEach(b => b.addEventListener('click', () => { store.state.quadrantMode = b.getAttribute('data-qmode'); store.notify(); }));
    root.querySelectorAll('[data-legend-group]').forEach(b => b.addEventListener('click', () => store.toggleFilter('group', b.getAttribute('data-legend-group'))));
    root.querySelectorAll('[data-mmode]').forEach(b => b.addEventListener('click', () => { store.state.monthlyMode = b.getAttribute('data-mmode'); store.notify(); }));
    root.querySelectorAll('[data-hmyear]').forEach(b => b.addEventListener('click', () => { store.state.heatmapYear = b.getAttribute('data-hmyear'); store.notify(); }));
    root.querySelectorAll('[data-awstat]').forEach(b => b.addEventListener('click', () => { store.state.awardsStatusFilter = b.getAttribute('data-awstat'); store.notify(); }));
    root.querySelectorAll('[data-open-stay]').forEach(el => el.addEventListener('click', () => openStayDrawer(el.getAttribute('data-open-stay'))));
    root.querySelectorAll('[data-open-award-hotel]').forEach(el => {
      el.addEventListener('click', () => {
        const hName = el.getAttribute('data-open-award-hotel');
        const matchingStay = store.state.stays.find(st => st.hotelName === hName);
        if (matchingStay) openStayDrawer(matchingStay.id);
        else openAwardDrawer(hName);
      });
    });
    root.querySelectorAll('[data-rhythm-filter]').forEach(el => {
      el.addEventListener('click', () => store.toggleFilter(el.getAttribute('data-rhythm-filter'), el.getAttribute('data-rhythm-val')));
    });
  }

  function renderQuadrantLedgerHTML(hierarchy, portfolioADR) {
    const groups = hierarchy.groups;
    const avgN = groups.length > 0 ? groups.reduce((a, g) => a + g.nights, 0) / groups.length : 1;
    return groups.map(g => {
      const highADR = g.adr >= portfolioADR;
      const highScale = g.nights >= avgN;
      const role = highADR && highScale
        ? '旗舰核心 · 高奢常驻'
        : !highADR && highScale
          ? '高效主力 · 性价比基石'
          : highADR && !highScale
            ? '奢华精选 · 标杆打卡'
            : '轻量补充 · 实用过渡';
      const isSelected = store.state.filters.group === g.group;
      return `
        <div class="quadrant-row ${isSelected ? 'is-selected' : ''}" data-legend-group="${esc(g.group)}">
          <span class="legend-swatch" style="background:${g.color};height:24px;width:4px;border-radius:3px;"></span>
          <div style="min-width:0;">
            <div style="font-size:0.83rem;font-weight:600;color:var(--ink-primary);">${esc(g.group)}</div>
            <div class="quadrant-tag">${esc(role)} · ${g.nights}晚/${g.stays}次</div>
          </div>
          <div style="text-align:right;">
            <div class="mono" style="font-size:0.82rem;font-weight:600;color:var(--ink-primary);">${esc(store.formatCurrency(Math.round(g.adr)))}<span style="font-size:0.68rem;color:var(--ink-muted);">/晚</span></div>
            <div class="mono" style="font-size:0.68rem;color:var(--ink-muted);">共 ${esc(store.formatCurrency(Math.round(g.spend)))}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderHonorsTriptychHTML() {
    const stFilter = store.state.awardsStatusFilter;
    const stayedSet = new Set(store.state.stays.map(s => s.hotelName));
    const wishlistMap = new Map(store.state.wishlist.map(w => [w.hotelName, w]));

    const allEntries = Object.entries(store.state.awards).map(([hotelName, aw]) => {
      const liveStatus = stayedSet.has(hotelName) ? 'stayed' : wishlistMap.has(hotelName) ? 'wishlist' : (aw.status || 'recommended');
      return Object.assign({ hotelName, liveStatus }, aw);
    });

    // Include any wishlist hotel not yet in awardsRegistry in the unverified tray
    store.state.wishlist.forEach(w => {
      if (!store.state.awards[w.hotelName]) {
        allEntries.push({
          hotelName: w.hotelName, liveStatus: 'wishlist', city: w.city, country: w.country,
          group: w.group, brand: w.brand, michelinKeys: null, worlds50BestRank: null, forbesRating: null, verificationStatus: 'unverified'
        });
      }
    });

    const matchStatus = (e) => {
      if (stFilter === 'stayed') return e.liveStatus === 'stayed';
      if (stFilter === 'unvisited') return e.liveStatus !== 'stayed';
      return true;
    };

    const michelinList = allEntries
      .filter(e => e.michelinKeys && Number(e.michelinKeys) > 0 && matchStatus(e))
      .sort((a, b) => (b.michelinKeys - a.michelinKeys) || ((b.liveStatus === 'stayed') - (a.liveStatus === 'stayed')));

    const w50bList = allEntries
      .filter(e => e.worlds50BestRank && Number(e.worlds50BestRank) > 0 && matchStatus(e))
      .sort((a, b) => a.worlds50BestRank - b.worlds50BestRank);

    const forbesWeight = (r) => r === 'Five-Star' ? 3 : r === 'Four-Star' ? 2 : r === 'Recommended' ? 1 : 0;
    const forbesList = allEntries
      .filter(e => e.forbesRating && matchStatus(e))
      .sort((a, b) => (forbesWeight(b.forbesRating) - forbesWeight(a.forbesRating)) || ((b.liveStatus === 'stayed') - (a.liveStatus === 'stayed')));

    const unverifiedList = allEntries
      .filter(e => !e.michelinKeys && !e.worlds50BestRank && !e.forbesRating && matchStatus(e));

    const renderStatusPill = (liveStatus) => liveStatus === 'stayed'
      ? '<span class="status-pill stayed">已入住</span>'
      : liveStatus === 'wishlist'
        ? '<span class="status-pill wishlist">心愿单</span>'
        : '<span class="status-pill recommended">推荐未住</span>';

    const renderColItems = (list, sysKey, emptyMsg) => {
      if (!list.length) {
        return `<div style="padding:26px 12px;text-align:center;font-size:0.78rem;color:var(--ink-muted);">${esc(emptyMsg)}</div>`;
      }
      return list.map(e => {
        const emblem = renderEmblemForHotel(e.hotelName, null, e.brand, e.group, 34, true, 'compact');
        return `
          <div class="honor-item-row" data-open-award-hotel="${esc(e.hotelName)}">
            ${emblem}
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <div style="font-size:0.82rem;font-weight:600;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(e.hotelName)}">${esc(e.hotelName)}</div>
                ${renderStatusPill(e.liveStatus)}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;flex-wrap:wrap;">
                <span style="font-size:0.7rem;color:var(--ink-muted);">${esc(e.city || '')}</span>
                ${Icons.renderAwardBadgesHTML(e, { compact: true, system: sysKey })}
              </div>
            </div>
          </div>
        `;
      }).join('');
    };

    const mStayed = michelinList.filter(x => x.liveStatus === 'stayed').length;
    const wStayed = w50bList.filter(x => x.liveStatus === 'stayed').length;
    const fStayed = forbesList.filter(x => x.liveStatus === 'stayed').length;

    return `
      <div class="honors-triptych">
        <!-- Column 1: MICHELIN Keys -->
        <div class="honor-column sys-michelin">
          <div class="honor-col-head">
            <div class="honor-col-title" style="color:var(--accent-michelin);">${Icons.UI_ICONS.key} <span>MICHELIN Keys · 米其林钥匙</span></div>
            <span class="mono" style="font-size:0.7rem;color:var(--ink-muted);">${mStayed} 已住 / ${michelinList.length}</span>
          </div>
          <div class="honor-col-list">
            ${renderColItems(michelinList, 'michelin', '当前状态下暂无已核实米其林钥匙酒店')}
          </div>
        </div>

        <!-- Column 2: The World's 50 / 100 Best Hotels -->
        <div class="honor-column sys-w50b">
          <div class="honor-col-head">
            <div class="honor-col-title">${Icons.UI_ICONS.trophy} <span>The World's 50 / 100 Best</span></div>
            <span class="mono" style="font-size:0.7rem;color:var(--ink-muted);">${wStayed} 已住 / ${w50bList.length}</span>
          </div>
          <div class="honor-col-list">
            ${renderColItems(w50bList, 'worlds50Best', '当前状态下暂无已核实 50 Best 上榜酒店（点击任意酒店可手动核实录入）')}
          </div>
        </div>

        <!-- Column 3: Forbes Travel Guide -->
        <div class="honor-column sys-forbes">
          <div class="honor-col-head">
            <div class="honor-col-title" style="color:var(--accent-brass);">${Icons.UI_ICONS.star} <span>Forbes Travel Guide · 福布斯</span></div>
            <span class="mono" style="font-size:0.7rem;color:var(--ink-muted);">${fStayed} 已住 / ${forbesList.length}</span>
          </div>
          <div class="honor-col-list">
            ${renderColItems(forbesList, 'forbes', '当前状态下暂无已核实福布斯星级酒店')}
          </div>
        </div>
      </div>

      ${unverifiedList.length ? `
        <div class="unverified-tray">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.76rem;font-weight:600;color:var(--ink-secondary);">待核实 / 暂未收录奖项酒店（${unverifiedList.length} 家）</span>
            <span style="font-size:0.71rem;color:var(--ink-muted);">严禁编造奖项 · 点击任意酒店可在右侧抽屉手动核实并保存</span>
          </div>
          <div class="unverified-pills">
            ${unverifiedList.map(e => `
              <button type="button" class="unverified-pill-btn" data-open-award-hotel="${esc(e.hotelName)}">
                <span>${esc(e.hotelName)}</span>
                ${renderStatusPill(e.liveStatus)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderRhythmBlocksHTML(nightData, filtered) {
    const totN = nightData.weekdayNights + nightData.weekendNights;
    const wkndPct = totN > 0 ? Math.round((nightData.weekendNights / totN) * 100) : 0;
    const wkdyPct = 100 - wkndPct;
    const totP = nightData.leisureVal + nightData.businessVal;
    const leisPct = totP > 0 ? Math.round((nightData.leisureVal / totP) * 100) : 0;
    const busPct = totP > 0 ? 100 - leisPct : 0;

    const tierMap = new Map();
    let tierSum = 0;
    filtered.forEach(s => {
      const v = store.getStayMetricValue(s);
      tierSum += v;
      tierMap.set(s.tier, (tierMap.get(s.tier) || 0) + v);
    });
    const tierPalette = { 'Ultra-Luxury': '#2E5E52', 'Luxury': '#7A3E48', 'Upper Upscale': '#9E7B43', 'Upscale': '#3B5978', 'Midscale & Upper Midscale': '#8B8378' };
    const tiersSorted = Array.from(tierMap.entries()).sort((a, b) => b[1] - a[1]);
    const pmTotal = nightData.payments.reduce((a, p) => a + p.value, 0);
    const pmColors = ['#9E7B43', '#2E5E52', '#3B5978', '#7A3E48'];

    return `
      <div class="split-block">
        <div class="split-block-head">
          <span class="split-block-title">周中 vs 周末入住节奏</span>
          <span class="split-block-note">Fri–Sat = 周末 · 共 ${totN} 晚</span>
        </div>
        <div class="split-bar-track">
          <div class="split-bar-seg" style="width:${wkndPct}%;background:var(--accent-brass);"></div>
          <div class="split-bar-seg" style="width:${wkdyPct}%;background:var(--ink-muted);"></div>
        </div>
        <div class="split-stats-row">
          <span class="split-stat"><span class="legend-swatch" style="background:var(--accent-brass);"></span>周末 Fri–Sat <strong>${nightData.weekendNights} 晚 (${wkndPct}%)</strong></span>
          <span class="split-stat"><span class="legend-swatch" style="background:var(--ink-muted);"></span>周中 Sun–Thu <strong>${nightData.weekdayNights} 晚 (${wkdyPct}%)</strong></span>
        </div>
      </div>

      <div class="split-block">
        <div class="split-block-head">
          <span class="split-block-title">休闲 vs 商务出行目的</span>
          <span class="split-block-note">点击条段联动筛选</span>
        </div>
        <div class="split-bar-track">
          ${leisPct > 0 ? `<div class="split-bar-seg" data-rhythm-filter="purpose" data-rhythm-val="Leisure" style="width:${leisPct}%;background:#2E5E52;"></div>` : ''}
          ${busPct > 0 ? `<div class="split-bar-seg" data-rhythm-filter="purpose" data-rhythm-val="Business" style="width:${busPct}%;background:#3B5978;"></div>` : ''}
        </div>
        <div class="split-stats-row">
          <span class="split-stat" style="cursor:pointer;" data-rhythm-filter="purpose" data-rhythm-val="Leisure"><span class="legend-swatch" style="background:#2E5E52;"></span>休闲 Leisure <strong>${leisPct}%</strong></span>
          <span class="split-stat" style="cursor:pointer;" data-rhythm-filter="purpose" data-rhythm-val="Business"><span class="legend-swatch" style="background:#3B5978;"></span>商务 Business <strong>${busPct}%</strong></span>
        </div>
      </div>

      <div class="split-block">
        <div class="split-block-head">
          <span class="split-block-title">酒店档次与支付结构</span>
          <span class="split-block-note">点击档次筛选</span>
        </div>
        <div class="split-bar-track">
          ${tiersSorted.map(([t, v]) => `<div class="split-bar-seg" data-rhythm-filter="tier" data-rhythm-val="${esc(t)}" style="width:${(tierSum > 0 ? (v / tierSum) * 100 : 0).toFixed(1)}%;background:${tierPalette[t] || '#78736B'};"></div>`).join('')}
        </div>
        <div class="split-stats-row" style="gap:6px 12px;">
          ${tiersSorted.map(([t, v]) => `<span class="split-stat" style="cursor:pointer;font-size:0.71rem;" data-rhythm-filter="tier" data-rhythm-val="${esc(t)}"><span class="legend-swatch" style="background:${tierPalette[t] || '#78736B'};"></span>${esc(t.replace(' & Upper Midscale', ''))} <strong>${tierSum > 0 ? Math.round((v / tierSum) * 100) : 0}%</strong></span>`).join('')}
        </div>
        <div style="margin-top:9px;padding-top:8px;border-top:1px solid var(--border-hairline);display:flex;gap:10px;flex-wrap:wrap;">
          ${nightData.payments.map((p, idx) => `<span class="split-stat" style="cursor:pointer;font-size:0.71rem;" data-rhythm-filter="payment" data-rhythm-val="${esc(p.method)}"><span class="legend-swatch" style="background:${pmColors[idx % pmColors.length]};"></span>支付: ${esc(p.method)} <strong>${pmTotal > 0 ? Math.round((p.value / pmTotal) * 100) : 0}%</strong></span>`).join('')}
        </div>
      </div>
    `;
  }

  /* ---------- VIEW 2: Brand Explorer (Tier-Layered & Global Property Collections) ---------- */

  function renderBrandExplorer(root) {
    const passport = store.computeBrandPassport();
    const bgFilter = store.state.brandGroupFilter;
    const btFilter = store.state.brandTierFilter;

    const visibleGroups = bgFilter === 'ALL'
      ? passport.groups
      : passport.groups.filter(g => g.id === bgFilter);

    const tierOpts = (store.brandMatrix._meta && store.brandMatrix._meta.tiers) || [];
    const penGroup = passport.groups.find(g => g.id === 'The Peninsula');
    const rwGroup = passport.groups.find(g => g.id === 'Rosewood');
    const ghaGroup = passport.groups.find(g => g.id === 'GHA Discovery');

    root.innerHTML = `
      <div class="view-section">
        <div class="explorer-hero">
          <div>
            <div class="card-kicker">TIER-LAYERED BRAND MATRIX & GLOBAL PROPERTY PASSPORT</div>
            <h2 class="card-title" style="font-size:1.5rem;">九大酒店集团分层矩阵墙</h2>
            <p class="card-subtitle" style="max-width:650px;">万豪、希尔顿、洲际、凯悦、雅高与 GHA（61 品牌）严格按<strong>档次等级分层</strong>陈列；文华东方（全球 47 家一店一折扇）、半岛（全球 12 家）、瑰丽（全球 38 家）按<strong>单独门店</strong>分区点亮。所有 Logo 统一尺寸封装，点击可自定义 URL/本地图标或手动打卡。</p>
          </div>
          <div class="explorer-stats-pills">
            <div class="explorer-stat-box">
              <div class="num tabular">${passport.totalBrandsLit} <span style="font-size:0.88rem;color:var(--ink-muted);">/ ${passport.totalBrandsOnly}</span></div>
              <div class="lbl">六大联盟品牌点亮</div>
            </div>
            <div class="explorer-stat-box">
              <div class="num tabular" style="color:var(--accent-jade);">${passport.moFansLitCount} <span style="font-size:0.88rem;color:var(--ink-muted);">/ ${passport.moFans.length}</span></div>
              <div class="lbl">文华东方全球折扇</div>
            </div>
            <div class="explorer-stat-box">
              <div class="num tabular">${(penGroup ? penGroup.litCount : 0) + (rwGroup ? rwGroup.litCount : 0)} <span style="font-size:0.88rem;color:var(--ink-muted);">/ ${(penGroup ? penGroup.totalCount : 12) + (rwGroup ? rwGroup.totalCount : 38)}</span></div>
              <div class="lbl">半岛(12) & 瑰丽(38) 门店</div>
            </div>
            <div class="explorer-stat-box">
              <div class="num tabular">${ghaGroup ? ghaGroup.litCount : 0} <span style="font-size:0.88rem;color:var(--ink-muted);">/ ${ghaGroup ? ghaGroup.totalCount : 61}</span></div>
              <div class="lbl">GHA 成员品牌</div>
            </div>
          </div>
        </div>

        <div class="group-tabs-bar">
          <button class="group-tab-pill ${bgFilter === 'ALL' ? 'active' : ''}" data-bgfilter="ALL">全部 9 大集团</button>
          ${passport.groups.map(g => `
            <button class="group-tab-pill ${bgFilter === g.id ? 'active' : ''}" data-bgfilter="${esc(g.id)}">
              <span class="legend-swatch" style="background:${g.activeColor};"></span>
              <span>${esc(g.name)}</span>
              <span class="mono" style="opacity:0.75;font-size:0.72rem;">${g.litCount}/${g.totalCount}</span>
            </button>
          `).join('')}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:10px;flex-wrap:wrap;">
          <div class="seg-tabs">
            <button class="seg-btn ${btFilter === 'ALL' ? 'active' : ''}" data-btfilter="ALL">全部档次</button>
            ${tierOpts.map(t => `
              <button class="seg-btn ${btFilter === t ? 'active' : ''}" data-btfilter="${esc(t)}">${esc(t.replace(' & Upper Midscale', '').replace(' & Apartments', '').replace(' & Resorts', ''))}</button>
            `).join('')}
          </div>
        </div>

        ${visibleGroups.map(g => renderGroupMatrixSectionHTML(g, btFilter)).join('')}
      </div>
    `;

    root.querySelectorAll('[data-bgfilter]').forEach(b => b.addEventListener('click', () => { store.state.brandGroupFilter = b.getAttribute('data-bgfilter'); store.notify(); }));
    root.querySelectorAll('[data-btfilter]').forEach(b => b.addEventListener('click', () => { store.state.brandTierFilter = b.getAttribute('data-btfilter'); store.notify(); }));
    root.querySelectorAll('[data-open-brand]').forEach(el => el.addEventListener('click', () => openBrandDrawer(el.getAttribute('data-open-brand'))));
    root.querySelectorAll('[data-open-fan]').forEach(el => el.addEventListener('click', () => openFanDrawer(el.getAttribute('data-open-fan'))));
    root.querySelectorAll('[data-open-prop]').forEach(el => el.addEventListener('click', () => openPropertyDrawer(el.getAttribute('data-open-prop'))));
  }

  function renderGroupMatrixSectionHTML(g, tierFilter) {
    // Mode 1: Mandarin Oriental — Global 47 Properties Fan Passport layered by Region
    if (g.matrixMode === 'mo-properties-47') {
      if (tierFilter !== 'ALL' && tierFilter !== 'Ultra-Luxury') return '';
      return `
        <section class="group-section-card">
          ${renderGroupCardHeaderHTML(g)}
          ${g.moRegions.map(reg => `
            <div class="tier-band">
              <div class="tier-band-head">
                <span class="tier-band-label"><span class="tier-band-dot" style="background:${g.activeColor};"></span>${esc(reg.regionZh)} · ${esc(reg.region)}</span>
                <span class="tier-band-count">${reg.litCount} / ${reg.totalCount} 把折扇</span>
              </div>
              <div class="mo-fan-grid">
                ${reg.properties.map(fan => {
                  const fanSvg = Icons.renderMOFanSVG(fan, {
                    size: 56,
                    isLit: fan.isLit,
                    variant: 'compact',
                    customUrl: resolveIconUrl((store.state.customIcons.moFans && store.state.customIcons.moFans[fan.id]) || null),
                    localManifestPath: (store.moFanManifest && store.moFanManifest[fan.id]) || null
                  });
                  return `
                    <div class="mo-fan-card ${fan.isLit ? 'is-lit' : 'is-unlit'}" data-open-fan="${esc(fan.id)}">
                      ${fanSvg}
                      <div class="mo-fan-hotel">${esc(fan.hotelName)}</div>
                      <div class="mo-fan-title">${esc(fan.fanTitle)}</div>
                      <div class="mo-fan-desc">${esc(fan.city)}, ${esc(fan.country)} · Est. ${fan.opened}</div>
                      <div style="margin-top:auto;padding-top:4px;">
                        ${fan.isLit
                          ? `<span class="status-pill stayed">${fan.isManualOnly ? '已手动点亮' : `已点亮 · ${fan.nights}晚`}</span>`
                          : `<span class="status-pill recommended">待解锁</span>`}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </section>
      `;
    }

    // Mode 2: Property Collection (The Peninsula 12 & Rosewood 38) layered by Region
    if (g.matrixMode === 'property-collection') {
      if (tierFilter !== 'ALL' && tierFilter !== 'Ultra-Luxury') return '';
      return `
        <section class="group-section-card">
          ${renderGroupCardHeaderHTML(g)}
          ${g.regions.map(reg => `
            <div class="tier-band">
              <div class="tier-band-head">
                <span class="tier-band-label"><span class="tier-band-dot" style="background:${g.activeColor};"></span>${esc(reg.regionZh)} · ${esc(reg.region)}</span>
                <span class="tier-band-count">${reg.litCount} / ${reg.totalCount} 家门店</span>
              </div>
              <div class="brand-matrix-grid">
                ${reg.properties.map(p => {
                  const emblem = Icons.renderBrandBadgeSVG(g.brandIcon, {
                    size: 38,
                    isLit: p.isLit,
                    variant: 'compact',
                    color: g.activeColor,
                    brandId: g.brandIcon && g.brandIcon.id,
                    brandName: g.name,
                    customUrl: resolveIconUrl((store.state.customIcons.brands && g.brandIcon && store.state.customIcons.brands[g.brandIcon.id]) || null),
                    logoManifest: store.logoManifest
                  });
                  return `
                    <div class="brand-stamp-card ${p.isLit ? 'is-lit' : 'is-unlit'}" style="--stamp-color:${g.activeColor};" data-open-prop="${esc(p.id)}">
                      <div class="brand-stamp-top">
                        ${emblem}
                        ${p.inWishlist && !p.isLit ? '<span class="wishlist-corner-tag">WISHLIST</span>' : ''}
                        ${p.isLit ? `<span class="stamp-lit-badge">${p.isManualOnly ? 'STAMPED' : `${p.nights}N`}</span>` : ''}
                      </div>
                      <div>
                        <div class="brand-stamp-name">${esc(p.name)}</div>
                        <div class="brand-stamp-tier">${esc(p.city)}, ${esc(p.country)}${p.opened ? ` · ${p.opened}` : ''}</div>
                      </div>
                      <div class="brand-stamp-foot">
                        ${p.isLit
                          ? `<span style="color:var(--accent-jade);font-weight:500;">已点亮门店</span>`
                          : p.inWishlist
                            ? `<span style="color:var(--accent-brass);">心愿单 · 点击查看</span>`
                            : `<span style="color:var(--ink-muted);">待解锁 · 点击打卡</span>`}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </section>
      `;
    }

    // Mode 3: Tier-Layered Brand Group (Marriott 30, Hilton 20, IHG 19, Hyatt 19, Accor 26, GHA 61)
    const visibleBands = tierFilter === 'ALL'
      ? g.tierBands
      : g.tierBands.filter(tb => tb.tier === tierFilter);
    if (!visibleBands.length) return '';

    return `
      <section class="group-section-card">
        ${renderGroupCardHeaderHTML(g)}
        ${visibleBands.map(tb => `
          <div class="tier-band">
            <div class="tier-band-head">
              <span class="tier-band-label"><span class="tier-band-dot" style="background:${g.activeColor};"></span>${esc(tb.tierLabelZh)}</span>
              <span class="tier-band-count">${tb.litCount} / ${tb.totalCount} 品牌</span>
            </div>
            <div class="brand-matrix-grid">
              ${tb.brands.map(b => {
                const emblem = Icons.renderBrandBadgeSVG(b, {
                  size: 38,
                  isLit: b.isLit,
                  variant: 'compact',
                  color: g.activeColor,
                  brandId: b.id,
                  customUrl: resolveIconUrl((store.state.customIcons.brands && store.state.customIcons.brands[b.id]) || null),
                  moFanRegistry: store.moFanRegistry,
                  customMoFans: resolveIconMap(store.state.customIcons.moFans),
                  moFanManifest: store.moFanManifest,
                  logoManifest: store.logoManifest
                });
                return `
                  <div class="brand-stamp-card ${b.isLit ? 'is-lit' : 'is-unlit'}" style="--stamp-color:${g.activeColor};" data-open-brand="${esc(b.id)}">
                    <div class="brand-stamp-top">
                      ${emblem}
                      ${b.inWishlist && !b.isLit ? '<span class="wishlist-corner-tag">WISHLIST</span>' : ''}
                      ${b.isLit ? `<span class="stamp-lit-badge">${b.isManualOnly ? 'MANUAL' : `${b.nights}N · ${b.stays}S`}</span>` : ''}
                    </div>
                    <div>
                      <div class="brand-stamp-name">${esc(b.name)}</div>
                    </div>
                    <div class="brand-stamp-foot">
                      ${b.isLit
                        ? `<span style="color:var(--ink-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${b.hotels.length ? esc(b.hotels[0]) : '手动点亮印章'}</span>`
                        : `<span style="color:var(--ink-muted);">尚未入住 · 点击管理</span>`}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </section>
    `;
  }

  function renderGroupCardHeaderHTML(g) {
    return `
      <div class="group-section-header">
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="width:10px;height:38px;border-radius:4px;background:${g.activeColor};display:block;flex-shrink:0;"></span>
          <div>
            <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;">
              <h3 class="card-title" style="font-size:1.24rem;">${esc(g.name)} · ${esc(g.nameZh)}</h3>
              <span class="mono" style="font-size:0.72rem;color:var(--ink-muted);">${esc(g.loyaltyProgram)}</span>
            </div>
            <p class="card-subtitle">${esc(g.tagline)}</p>
          </div>
        </div>
        <div class="group-progress-wrap">
          <div class="group-progress-top">
            <span style="color:var(--ink-secondary);font-weight:500;">收集进度（${esc(g.unitLabel || '项')}）</span>
            <span class="mono" style="color:var(--ink-primary);font-weight:600;">${g.litCount} / ${g.totalCount} (${g.pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${g.pct}%;background:${g.activeColor};"></div>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- VIEW 3: Stay Ledger Table ---------- */

  function renderLedger(root, animate) {
    if (!root.querySelector('#ledger-shell')) {
      root.innerHTML = `
        <div class="view-section ${animate ? 'animate-enter' : ''}" id="ledger-shell">
          <section class="bento-card">
            <div class="card-header">
              <div>
                <div class="card-kicker">STAY ARCHIVE LEDGER</div>
                <h2 class="card-title">入住明细总账表</h2>
                <p class="card-subtitle">支持关键词检索、多列排序与顶部多维筛选实时联动 · 点击任意行打开右侧详情抽屉编辑</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <button type="button" class="icon-btn primary" id="ledger-add-btn">${Icons.UI_ICONS.plus} 新增入住</button>
              </div>
            </div>

            <div class="ledger-toolbar">
              <div class="search-input-wrap">
                ${Icons.UI_ICONS.search}
                <input id="ledger-search-input" class="search-input" type="search" placeholder="搜索酒店名、品牌、城市、房号、备注..." value="${esc(store.state.ledgerSearch)}" />
              </div>
              <div style="display:flex;align-items:center;gap:10px;font-size:0.78rem;color:var(--ink-muted);">
                <span id="ledger-count-text"></span>
                <select id="ledger-pagesize" class="currency-select" style="height:32px;line-height:30px;">
                  <option value="10">10 条/页</option>
                  <option value="25">25 条/页</option>
                  <option value="100">全部展示</option>
                </select>
              </div>
            </div>

            <div id="ledger-table-container"></div>
          </section>
        </div>
      `;

      document.getElementById('ledger-search-input').addEventListener('input', (e) => {
        store.state.ledgerSearch = e.target.value;
        store.state.ledgerPage = 1;
        renderLedgerTableBody();
      });
      document.getElementById('ledger-pagesize').addEventListener('change', (e) => {
        store.state.ledgerPageSize = Number(e.target.value);
        store.state.ledgerPage = 1;
        renderLedgerTableBody();
      });
      document.getElementById('ledger-add-btn').addEventListener('click', () => openModal('addStay'));
    }

    const searchEl = document.getElementById('ledger-search-input');
    if (searchEl && document.activeElement !== searchEl && searchEl.value !== store.state.ledgerSearch) searchEl.value = store.state.ledgerSearch;
    const psEl = document.getElementById('ledger-pagesize');
    if (psEl) psEl.value = String(store.state.ledgerPageSize);

    renderLedgerTableBody();
  }

  function renderLedgerTableBody() {
    const container = document.getElementById('ledger-table-container');
    if (!container) return;

    const filtered = store.getFilteredStays();
    const q = (store.state.ledgerSearch || '').trim().toLowerCase();
    const today = store.getTodayISO();

    let rows = filtered.filter(s => {
      if (!q) return true;
      return [s.hotelName, s.brand, s.group, s.originalChain, s.city, s.country, s.tier, s.roomNumber, s.notes, s.loyaltyProgram]
        .some(v => String(v || '').toLowerCase().includes(q));
    });

    const { field, dir } = store.state.ledgerSort;
    const mul = dir === 'asc' ? 1 : -1;
    rows = rows.slice().sort((a, b) => {
      let va, vb;
      if (field === 'adr') {
        va = a.nights > 0 ? store.convertAmount(a.costCash, a.currency, store.state.displayCurrency) / a.nights : 0;
        vb = b.nights > 0 ? store.convertAmount(b.costCash, b.currency, store.state.displayCurrency) / b.nights : 0;
      } else if (field === 'costCash') {
        va = store.convertAmount(a.costCash, a.currency, store.state.displayCurrency);
        vb = store.convertAmount(b.costCash, b.currency, store.state.displayCurrency);
      } else if (field === 'nights' || field === 'overallRating') {
        va = Number(a[field]) || 0;
        vb = Number(b[field]) || 0;
      } else {
        return String(a[field] || '').localeCompare(String(b[field] || '')) * mul;
      }
      return (va - vb) * mul;
    });

    const pageSize = store.state.ledgerPageSize;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (store.state.ledgerPage > totalPages) store.state.ledgerPage = totalPages;
    const startIdx = (store.state.ledgerPage - 1) * pageSize;
    const pageRows = rows.slice(startIdx, startIdx + pageSize);

    const countEl = document.getElementById('ledger-count-text');
    if (countEl) countEl.innerHTML = `共 <strong class="mono" style="color:var(--ink-primary);">${rows.length}</strong> 条匹配记录`;

    const sortArrow = (f) => field === f ? (dir === 'asc' ? ' ↑' : ' ↓') : '';

    if (!rows.length) {
      container.innerHTML = renderEmptyState('未找到匹配的入住明细', '可清空搜索词或重置上方筛选器查看全部记录。');
      bindResetButtons(container);
      return;
    }

    container.innerHTML = `
      <div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th class="sortable" data-sort="checkInDate">入住${sortArrow('checkInDate')}</th>
              <th class="sortable" data-sort="hotelName">酒店 / 品牌 / 荣誉${sortArrow('hotelName')}</th>
              <th class="sortable" data-sort="group">集团 / 档次${sortArrow('group')}</th>
              <th class="sortable" data-sort="city">城市${sortArrow('city')}</th>
              <th class="sortable" data-sort="nights" style="text-align:right;">晚数${sortArrow('nights')}</th>
              <th class="sortable" data-sort="costCash" style="text-align:right;">花费 (${esc(store.state.displayCurrency)})${sortArrow('costCash')}</th>
              <th class="sortable" data-sort="adr" style="text-align:right;">ADR${sortArrow('adr')}</th>
              <th>支付/目的</th>
              <th class="sortable" data-sort="overallRating">评分${sortArrow('overallRating')}</th>
            </tr>
          </thead>
          <tbody>
            ${pageRows.map(s => {
              const emblem = renderEmblemForHotel(s.hotelName, s.brandId, s.brand, s.group, 36, true, 'compact');
              const aw = store.state.awards[s.hotelName];
              const convSpend = store.convertAmount(s.costCash, s.currency, store.state.displayCurrency);
              const adr = s.nights > 0 ? convSpend / s.nights : 0;
              const isUpcoming = s.checkInDate && s.checkInDate > today;
              const gCol = store.getGroupColor(s.group);
              return `
                <tr data-open-stay="${esc(s.id)}">
                  <td class="mono" style="white-space:nowrap;font-size:0.76rem;">
                    <div>${esc(s.checkInDate || '—')}</div>
                    <div style="font-size:0.66rem;color:var(--ink-muted);">${isUpcoming ? '<span class="status-pill upcoming">待入住</span>' : esc(s.checkOutDate || '')}</div>
                  </td>
                  <td>
                    <div class="hotel-cell">
                      ${emblem}
                      <div style="min-width:0;">
                        <div class="hotel-cell-name">${esc(s.hotelName)}</div>
                        <div class="hotel-cell-sub">
                          <span>${esc(s.brand)}</span>
                          ${s.roomNumber ? `<span class="mono">#${esc(s.roomNumber)}</span>` : ''}
                          ${s.roomType === 'Suite' ? `<span class="tier-pill" style="border-color:var(--border-accent);color:var(--accent-brass);">Suite</span>` : ''}
                          ${aw && (aw.michelinKeys || aw.forbesRating || aw.worlds50BestRank) ? Icons.renderAwardBadgesHTML(aw, { compact: true }) : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style="white-space:nowrap;">
                    <div class="group-dot-pill">
                      <span class="legend-swatch" style="background:${gCol};"></span>
                      <span>${esc(s.group === 'Independent & Regional' && s.originalChain ? s.originalChain : s.group)}</span>
                    </div>
                    <div style="margin-top:3px;"><span class="tier-pill">${esc(s.tier.replace(' & Upper Midscale', ''))}</span></div>
                  </td>
                  <td style="white-space:nowrap;">
                    <div>${esc(s.city)}</div>
                    <div style="font-size:0.69rem;color:var(--ink-muted);">${esc(s.country)}</div>
                  </td>
                  <td class="mono" style="text-align:right;font-weight:600;">${s.nights}</td>
                  <td class="mono" style="text-align:right;font-weight:600;">${esc(store.formatCurrency(convSpend))}</td>
                  <td class="mono" style="text-align:right;color:var(--ink-secondary);">${esc(store.formatCurrency(Math.round(adr)))}</td>
                  <td style="white-space:nowrap;font-size:0.73rem;color:var(--ink-secondary);">
                    <div>${esc(s.paymentMethod)}</div>
                    <div style="color:var(--ink-muted);">${esc(s.purpose)}</div>
                  </td>
                  <td class="mono" style="white-space:nowrap;color:var(--accent-brass);font-size:0.76rem;">
                    ${s.overallRating > 0 ? '★ ' + Number(s.overallRating).toFixed(1) : '<span style="color:var(--ink-faint);">未评</span>'}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="pagination-bar">
        <span>显示第 ${startIdx + 1}–${Math.min(rows.length, startIdx + pageSize)} 条，共 ${rows.length} 条</span>
        <div class="page-btns">
          <button class="icon-btn" id="page-prev" ${store.state.ledgerPage <= 1 ? 'disabled style="opacity:0.4;pointer-events:none;"' : ''}>上一页</button>
          <span class="icon-btn" style="pointer-events:none;">${store.state.ledgerPage} / ${totalPages}</span>
          <button class="icon-btn" id="page-next" ${store.state.ledgerPage >= totalPages ? 'disabled style="opacity:0.4;pointer-events:none;"' : ''}>下一页</button>
        </div>
      </div>
    `;

    container.querySelectorAll('th.sortable[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const f = th.getAttribute('data-sort');
        if (store.state.ledgerSort.field === f) store.state.ledgerSort.dir = store.state.ledgerSort.dir === 'asc' ? 'desc' : 'asc';
        else store.state.ledgerSort = { field: f, dir: 'desc' };
        renderLedgerTableBody();
      });
    });
    container.querySelectorAll('tr[data-open-stay]').forEach(tr => tr.addEventListener('click', () => openStayDrawer(tr.getAttribute('data-open-stay'))));
    const prev = document.getElementById('page-prev');
    if (prev) prev.addEventListener('click', () => { store.state.ledgerPage--; renderLedgerTableBody(); });
    const next = document.getElementById('page-next');
    if (next) next.addEventListener('click', () => { store.state.ledgerPage++; renderLedgerTableBody(); });
  }

  /* ---------- Slide-Over Detail Drawer (Stay / Award / Brand / MO Fan / Property) ---------- */

  function openStayDrawer(stayId) { drawerState = { open: true, mode: 'stay', stayId }; renderDrawer(); }
  function openAwardDrawer(hotelName) {
    const wish = store.state.wishlist.find(w => w.hotelName === hotelName);
    drawerState = { open: true, mode: 'award', hotelName, wishId: wish ? wish.id : null };
    renderDrawer();
  }
  function openBrandDrawer(brandId) { drawerState = { open: true, mode: 'brand', brandId }; renderDrawer(); }
  function openFanDrawer(fanId) { drawerState = { open: true, mode: 'fan', fanId }; renderDrawer(); }
  function openPropertyDrawer(propId) { drawerState = { open: true, mode: 'property', propId }; renderDrawer(); }

  function closeDrawer() {
    drawerState.open = false;
    const bd = document.getElementById('drawer-backdrop');
    const dr = document.getElementById('detail-drawer');
    if (bd) bd.classList.remove('open');
    if (dr) dr.classList.remove('open');
  }

  function renderDrawer() {
    const bd = document.getElementById('drawer-backdrop');
    const dr = document.getElementById('detail-drawer');
    if (!bd || !dr) return;
    if (!drawerState.open) { bd.classList.remove('open'); dr.classList.remove('open'); return; }
    bd.classList.add('open');
    dr.classList.add('open');

    if (drawerState.mode === 'stay') renderStayDrawerContent(dr);
    else if (drawerState.mode === 'award') renderAwardDrawerContent(dr);
    else if (drawerState.mode === 'brand') renderBrandDrawerContent(dr);
    else if (drawerState.mode === 'fan') renderFanDrawerContent(dr);
    else if (drawerState.mode === 'property') renderPropertyDrawerContent(dr);
  }

  function renderStarPickerHTML(field, val, label) {
    const cur = Math.round(Number(val) || 0);
    return `
      <div class="rating-row">
        <span style="font-size:0.78rem;color:var(--ink-secondary);">${esc(label)}</span>
        <div class="star-picker" data-star-field="${esc(field)}">
          ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${n <= cur ? 'filled' : ''}" data-star-val="${n}" title="${n} 星">${Icons.UI_ICONS.star}</button>`).join('')}
          <span class="mono" style="font-size:0.74rem;color:var(--ink-muted);margin-left:6px;min-width:22px;text-align:right;">${cur > 0 ? cur + '.0' : '—'}</span>
        </div>
      </div>
    `;
  }

  function renderIconCustomizerHTML(title, previewHtml, localPathHint, currentCustomUrl, isDualLayer, hasResettableCustom) {
    const showReset = hasResettableCustom !== undefined ? hasResettableCustom : Boolean(currentCustomUrl);
    return `
      <div class="drawer-section">
        <div class="drawer-section-title">${esc(title)}</div>
        <div class="emblem-customizer" style="flex-direction:column;align-items:stretch;gap:10px;">
          <div style="display:flex;align-items:center;gap:14px;">
            ${previewHtml}
            <div style="flex:1;min-width:0;">
              <div style="font-size:0.79rem;font-weight:600;color:var(--ink-primary);">支持直连图片 URL 或本地上传 PNG / SVG</div>
              <div class="mono" style="font-size:0.67rem;color:var(--ink-muted);margin-top:2px;word-break:break-all;">本地槽位：${esc(localPathHint)}</div>
            </div>
          </div>

          ${isDualLayer ? `
            <div style="display:flex;align-items:center;gap:8px;font-size:0.73rem;">
              <span style="color:var(--ink-muted);">目标图层：</span>
              <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="radio" name="icon-layer" value="compact" checked /> 主页面 (compactLogo)</label>
              <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="radio" name="icon-layer" value="full" /> 详情页 (fullLogo)</label>
            </div>
          ` : ''}

          <div style="display:flex;gap:6px;">
            <input type="url" id="drawer-icon-url" class="form-control mono" style="flex:1;height:32px;font-size:0.73rem;" placeholder="粘贴 SVG/PNG 直链 (https://...)" value="${esc(currentCustomUrl && !currentCustomUrl.startsWith('data:') ? currentCustomUrl : '')}" />
            <button type="button" class="icon-btn" id="drawer-icon-url-apply" style="height:32px;font-size:0.74rem;">${Icons.UI_ICONS.link} 应用链接</button>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="icon-btn" style="height:30px;font-size:0.74rem;">
              ${Icons.UI_ICONS.image} 上传本地图片
              <input type="file" id="drawer-icon-upload" accept="image/*" style="display:none;" />
            </label>
            ${showReset ? `<button type="button" class="icon-btn" id="drawer-icon-reset" style="height:30px;font-size:0.74rem;">恢复默认图标</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function bindIconCustomizerHandlers(container, iconType, iconKey, isDualLayer) {
    const getLayerType = () => {
      if (!isDualLayer) return iconType;
      const sel = container.querySelector('input[name="icon-layer"]:checked');
      return sel && sel.value === 'full' ? 'brandFull' : 'brands';
    };

    const urlInput = container.querySelector('#drawer-icon-url');
    if (isDualLayer && urlInput) {
      container.querySelectorAll('input[name="icon-layer"]').forEach(radio => {
        radio.addEventListener('change', () => {
          const layer = getLayerType();
          const cur = (store.state.customIcons[layer] && store.state.customIcons[layer][iconKey]) || '';
          urlInput.value = cur && !cur.startsWith('data:') ? cur : '';
        });
      });
    }

    const urlBtn = container.querySelector('#drawer-icon-url-apply');
    if (urlBtn) {
      urlBtn.addEventListener('click', () => {
        const val = (urlInput ? urlInput.value : '').trim();
        if (!val) { showToast('请输入有效的图片 URL'); return; }
        store.setCustomIcon(getLayerType(), iconKey, val);
        showToast(ghSync && ghSync.isConnected() ? '自定义图标已应用，正在自动同步到 GitHub...' : '自定义图标已保存到当前浏览器（绑定 GitHub 同步可永久写入仓库）');
        renderDrawer();
      });
    }

    const inp = container.querySelector('#drawer-icon-upload');
    if (inp) {
      inp.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const layerType = getLayerType();
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = reader.result;
          if (ghSync && ghSync.isConnected()) {
            try {
              showToast('正在上传图标文件到 GitHub 仓库...');
              const layerSuffix = layerType === 'brandFull' ? '-full' : (layerType === 'moFans' ? '-fan' : '');
              const uploaded = await ghSync.uploadImageAsset(file, `${iconKey}${layerSuffix}`, dataUrl);
              store.setCustomIcon(layerType, iconKey, uploaded.relUrl);
              showToast('图标已上传至 GitHub 并自动同步档案');
              renderDrawer();
              return;
            } catch (err) {
              showToast(`图标上传仓库失败：${err.message || err}`);
              return;
            }
          }
          if (file.size > 400 * 1024) {
            showToast('提示：图片较大，建议绑定「GitHub 同步」直传仓库避免占满本地缓存');
          }
          store.setCustomIcon(layerType, iconKey, dataUrl);
          showToast('本地图标已应用（绑定 GitHub 同步可永久保存至仓库）');
          renderDrawer();
        };
        reader.readAsDataURL(file);
      });
    }

    const resetBtn = container.querySelector('#drawer-icon-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        store.setCustomIcon(iconType, iconKey, null);
        if (isDualLayer) store.setCustomIcon('brandFull', iconKey, null);
        showToast(ghSync && ghSync.isConnected() ? '已恢复默认图标并同步到 GitHub' : '已恢复默认官方/矢量图标');
        renderDrawer();
      });
    }
  }

  function renderAwardsEditorSection(hotelName) {
    const aw = store.state.awards[hotelName] || {
      michelinKeys: null, worlds50BestRank: null, worlds50BestYear: 2026,
      forbesRating: null, verificationStatus: 'unverified'
    };
    return `
      <div class="drawer-section">
        <div class="drawer-section-title">权威榜单荣誉（可手动核实编辑）</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">${Icons.renderAwardBadgesHTML(aw)}</div>
        <div class="form-grid">
          <div class="form-field">
            <label>MICHELIN Keys (米其林钥匙)</label>
            <select class="form-control" id="ed-aw-michelin">
              <option value="" ${!aw.michelinKeys ? 'selected' : ''}>无 / 留空</option>
              <option value="1" ${aw.michelinKeys === 1 ? 'selected' : ''}>1 Key</option>
              <option value="2" ${aw.michelinKeys === 2 ? 'selected' : ''}>2 Keys</option>
              <option value="3" ${aw.michelinKeys === 3 ? 'selected' : ''}>3 Keys</option>
            </select>
          </div>
          <div class="form-field">
            <label>Forbes Travel Guide (福布斯)</label>
            <select class="form-control" id="ed-aw-forbes">
              <option value="" ${!aw.forbesRating ? 'selected' : ''}>无 / 留空</option>
              <option value="Five-Star" ${aw.forbesRating === 'Five-Star' ? 'selected' : ''}>Five-Star (五星)</option>
              <option value="Four-Star" ${aw.forbesRating === 'Four-Star' ? 'selected' : ''}>Four-Star (四星)</option>
              <option value="Recommended" ${aw.forbesRating === 'Recommended' ? 'selected' : ''}>Recommended (推荐)</option>
            </select>
          </div>
          <div class="form-field">
            <label>World's 50 / 100 Best 排名</label>
            <input type="number" min="1" max="100" class="form-control mono" id="ed-aw-w50b" placeholder="如 1 或留空" value="${aw.worlds50BestRank || ''}" />
          </div>
          <div class="form-field">
            <label>核实状态</label>
            <select class="form-control" id="ed-aw-status">
              <option value="verified" ${aw.verificationStatus === 'verified' ? 'selected' : ''}>已核实 Verified</option>
              <option value="unverified" ${aw.verificationStatus !== 'verified' ? 'selected' : ''}>待核实 Unverified</option>
            </select>
          </div>
        </div>
      </div>
    `;
  }

  function renderStayDrawerContent(dr) {
    const s = store.state.stays.find(x => x.id === drawerState.stayId);
    if (!s) { closeDrawer(); return; }

    const resolved = store.resolveBrand(s.brandId, s.brand);
    const isMO = s.group === 'Mandarin Oriental' || (s.brand || '').toLowerCase().includes('mandarin oriental');
    const fanEntry = isMO ? Icons.findMOFanEntry(s.hotelName, store.moFanRegistry) : null;
    // FULL LOGO in spacious Detail Drawer hero!
    const heroLogo = renderEmblemForHotel(s.hotelName, s.brandId, s.brand, s.group, 64, true, 'full');
    const convSpend = store.convertAmount(s.costCash, s.currency, store.state.displayCurrency);
    const adr = s.nights > 0 ? convSpend / s.nights : 0;
    const ptsEarned = (Number(s.basePointsEarned) || 0) + (Number(s.bonusPointsEarned) || 0) + (Number(s.extraPointsEarned) || 0);

    const groupOpts = (store.brandMatrix.groups || []).map(g => g.id).concat(['Independent & Regional']);
    const tierOpts = (store.brandMatrix._meta && store.brandMatrix._meta.tiers) || [];
    const paymentOpts = ['Cash', 'Points', 'Free Night', 'Cash + Points/FN', 'Points + Free Night', 'Unspecified'];
    const roomTypes = store.dropdownOptions['Room Type'] || ['King', 'Suite', 'Villa', 'Twin', 'Queen', 'Double', 'Studio'];
    const roomViews = store.dropdownOptions['Room View'] || ['City View', 'Ocean View', 'River View', 'Garden View', 'Mountain View'];

    const iconKeyType = isMO && fanEntry ? 'moFans' : 'brands';
    const iconKeyId = isMO && fanEntry ? fanEntry.id : (resolved ? resolved.id : slugify(s.brand || s.hotelName));
    const localPathHint = isMO && fanEntry ? fanEntry.localAssetPath : `assets/logos/${iconKeyId}.svg`;
    const curCompact = (store.state.customIcons[iconKeyType] && store.state.customIcons[iconKeyType][iconKeyId]) || '';
    const hasAnyCustom = Boolean(curCompact || (store.state.customIcons.brandFull && store.state.customIcons.brandFull[iconKeyId]));

    dr.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-hero">
          ${heroLogo}
          <div style="min-width:0;">
            <div class="card-kicker" style="margin-bottom:2px;">${esc(s.group)} · ${esc(s.brand)}</div>
            <h3 class="card-title" style="font-size:1.18rem;">${esc(s.hotelName)}</h3>
            <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${esc(s.city)}, ${esc(s.country)} · ${esc(s.checkInDate)} → ${esc(s.checkOutDate)} (${s.nights} 晚)</div>
          </div>
        </div>
        <button class="icon-btn square" id="drawer-close-btn" aria-label="关闭">${Icons.UI_ICONS.close}</button>
      </div>

      <div class="drawer-body">
        ${isMO && fanEntry ? `
          <div style="padding:11px 14px;border-radius:var(--radius-md);background:var(--accent-jade-soft);border:1px solid var(--accent-jade);font-size:0.77rem;">
            <div style="font-weight:600;color:var(--accent-jade);margin-bottom:2px;">文华东方单店专属折扇 · ${esc(fanEntry.fanTitle)}</div>
            <div style="color:var(--ink-secondary);line-height:1.45;">${esc(fanEntry.fanInspiration)}</div>
          </div>
        ` : ''}

        <div class="drawer-section">
          <div class="drawer-section-title">住宿档案摘要</div>
          <div class="dossier-kv-grid">
            <div class="dossier-kv"><div class="k">入住 / 退房时间</div><div class="v mono">${esc(s.checkInTime || '15:00')} → ${esc(s.checkOutTime || '12:00')}</div></div>
            <div class="dossier-kv"><div class="k">房号 / 房型 / 景观</div><div class="v">${s.roomNumber ? '#' + esc(s.roomNumber) + ' · ' : ''}${esc(s.roomType || '—')} · ${esc(s.roomView || '—')}</div></div>
            <div class="dossier-kv"><div class="k">现金花费 / 晚均 ADR</div><div class="v mono">${esc(store.formatCurrency(s.costCash, s.currency))} (${esc(store.formatCurrency(Math.round(adr)))}/晚)</div></div>
            <div class="dossier-kv"><div class="k">常旅客与回血积分</div><div class="v">${esc(s.loyaltyProgram || '—')}${s.loyaltyLevel ? ' · ' + esc(s.loyaltyLevel) : ''}${ptsEarned > 0 ? ` (+${ptsEarned.toLocaleString()} pts)` : ''}</div></div>
          </div>
        </div>

        ${renderIconCustomizerHTML(isMO ? '文华东方单店折扇替换（支持 URL / 本地上传）' : '双层品牌 Logo 替换（compactLogo / fullLogo）', heroLogo, localPathHint, curCompact, !isMO, hasAnyCustom)}

        <div class="drawer-section">
          <div class="drawer-section-title">归属与字段修正（自动持久化至本地）</div>
          <div class="form-grid">
            <div class="form-field">
              <label>所属集团 Group</label>
              <select class="form-control" id="ed-group">${groupOpts.map(g => `<option value="${esc(g)}" ${s.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
            </div>
            <div class="form-field">
              <label>品牌 Brand</label>
              <input class="form-control" id="ed-brand" value="${esc(s.brand)}" />
            </div>
            <div class="form-field">
              <label>档次 Tier <span class="mono" style="font-size:0.65rem;color:var(--ink-muted);">(${s.tierSource === 'matrix' ? '矩阵对齐' : s.tierSource === 'inferred' ? '智能补全' : '手动修正'})</span></label>
              <select class="form-control" id="ed-tier">${tierOpts.map(t => `<option value="${esc(t)}" ${s.tier === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
            </div>
            <div class="form-field">
              <label>支付方式 Payment</label>
              <select class="form-control" id="ed-payment">${paymentOpts.map(p => `<option value="${esc(p)}" ${s.paymentMethod === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
            </div>
            <div class="form-field">
              <label>入住目的 Purpose</label>
              <select class="form-control" id="ed-purpose">
                <option value="Leisure" ${s.purpose === 'Leisure' ? 'selected' : ''}>Leisure (休闲)</option>
                <option value="Business" ${s.purpose === 'Business' ? 'selected' : ''}>Business (商务)</option>
              </select>
            </div>
            <div class="form-field">
              <label>现金花费 & 币种</label>
              <div style="display:flex;gap:6px;">
                <input type="number" step="0.01" class="form-control mono" id="ed-cash" value="${s.costCash}" style="flex:1;" />
                <input class="form-control mono" id="ed-curr" value="${esc(s.currency)}" style="width:66px;text-transform:uppercase;" />
              </div>
            </div>
            <div class="form-field">
              <label>房型 Room Type</label>
              <select class="form-control" id="ed-roomtype">${Array.from(new Set(roomTypes.concat(s.roomType ? [s.roomType] : []))).map(rt => `<option value="${esc(rt)}" ${s.roomType === rt ? 'selected' : ''}>${esc(rt)}</option>`).join('')}</select>
            </div>
            <div class="form-field">
              <label>景观 Room View</label>
              <select class="form-control" id="ed-roomview">${Array.from(new Set(roomViews.concat(s.roomView ? [s.roomView] : []))).map(rv => `<option value="${esc(rv)}" ${s.roomView === rv ? 'selected' : ''}>${esc(rv)}</option>`).join('')}</select>
            </div>
          </div>
        </div>

        ${renderAwardsEditorSection(s.hotelName)}

        <div class="drawer-section">
          <div class="drawer-section-title">个人评分与住后感手记</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${renderStarPickerHTML('overallRating', s.overallRating, '综合评分 Overall')}
            ${renderStarPickerHTML('roomsRating', s.roomsRating, '客房硬件 Rooms')}
            ${renderStarPickerHTML('serviceRating', s.serviceRating, '礼宾服务 Service')}
            ${renderStarPickerHTML('locationRating', s.locationRating, '区位景观 Location')}
            ${renderStarPickerHTML('foodRating', s.foodRating, '餐饮水准 Food & Beverage')}
          </div>
          <div class="form-field full" style="margin-top:6px;">
            <label>住后感 / 礼遇记录 Notes & Perks</label>
            <textarea class="form-control" id="ed-notes" placeholder="记录此次下榻的难忘瞬间、升房礼遇、床品与早餐体验...">${esc(s.notes || '')}</textarea>
          </div>
        </div>
      </div>

      <div class="drawer-footer">
        <button type="button" class="icon-btn" id="drawer-delete-stay" style="color:var(--accent-michelin);border-color:rgba(166,43,43,0.3);">删除记录</button>
        <div style="display:flex;gap:8px;">
          <button type="button" class="icon-btn" id="drawer-cancel-btn">取消</button>
          <button type="button" class="icon-btn primary" id="drawer-save-stay">保存修改</button>
        </div>
      </div>
    `;

    const draftRatings = { overallRating: s.overallRating, roomsRating: s.roomsRating, serviceRating: s.serviceRating, locationRating: s.locationRating, foodRating: s.foodRating };
    dr.querySelectorAll('.star-picker').forEach(picker => {
      const f = picker.getAttribute('data-star-field');
      picker.querySelectorAll('.star-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const val = Number(btn.getAttribute('data-star-val'));
          draftRatings[f] = draftRatings[f] === val ? 0 : val;
          picker.querySelectorAll('.star-btn').forEach(b2 => b2.classList.toggle('filled', Number(b2.getAttribute('data-star-val')) <= draftRatings[f]));
          const numSpan = picker.querySelector('span.mono');
          if (numSpan) numSpan.textContent = draftRatings[f] > 0 ? draftRatings[f] + '.0' : '—';
        });
      });
    });

    bindIconCustomizerHandlers(dr, iconKeyType, iconKeyId, !isMO);
    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    document.getElementById('drawer-cancel-btn').addEventListener('click', closeDrawer);
    document.getElementById('drawer-delete-stay').addEventListener('click', () => {
      if (confirm(`确定要从本地档案中删除「${s.hotelName}」这条入住记录吗？`)) {
        store.deleteStay(s.id);
        closeDrawer();
        showToast('已删除该条入住记录');
      }
    });
    document.getElementById('drawer-save-stay').addEventListener('click', () => {
      const urlEl = dr.querySelector('#drawer-icon-url');
      if (urlEl) {
        const typedUrl = (urlEl.value || '').trim();
        const selLayer = !isMO ? dr.querySelector('input[name="icon-layer"]:checked') : null;
        const targetLayer = !isMO && selLayer && selLayer.value === 'full' ? 'brandFull' : iconKeyType;
        const existingUrl = (store.state.customIcons[targetLayer] && store.state.customIcons[targetLayer][iconKeyId]) || '';
        if (typedUrl && typedUrl !== existingUrl) {
          store.setCustomIcon(targetLayer, iconKeyId, typedUrl);
        }
      }

      store.updateStay(s.id, Object.assign({
        group: document.getElementById('ed-group').value,
        brand: document.getElementById('ed-brand').value.trim(),
        tier: document.getElementById('ed-tier').value,
        paymentMethod: document.getElementById('ed-payment').value,
        purpose: document.getElementById('ed-purpose').value,
        costCash: Number(document.getElementById('ed-cash').value) || 0,
        currency: (document.getElementById('ed-curr').value || 'CNY').trim().toUpperCase(),
        roomType: document.getElementById('ed-roomtype').value,
        roomView: document.getElementById('ed-roomview').value,
        notes: document.getElementById('ed-notes').value.trim()
      }, draftRatings));

      saveAwardsFromDrawer(s.hotelName, { status: 'stayed', city: s.city, country: s.country, group: document.getElementById('ed-group').value, brand: document.getElementById('ed-brand').value.trim() });
      showToast('已保存档案与荣誉修改');
      renderDrawer();
    });
  }

  function renderAwardDrawerContent(dr) {
    const hName = drawerState.hotelName;
    const wish = store.state.wishlist.find(w => w.hotelName === hName);
    const aw = store.state.awards[hName] || {};
    const city = (wish && wish.city) || aw.city || '';
    const country = (wish && wish.country) || aw.country || '';
    const group = (wish && wish.group) || aw.group || 'Independent & Regional';
    const brand = (wish && wish.brand) || aw.brand || '';
    const heroLogo = renderEmblemForHotel(hName, wish && wish.brandId, brand, group, 62, true, 'full');

    dr.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-hero">
          ${heroLogo}
          <div style="min-width:0;">
            <div class="card-kicker">${wish ? 'WISHLIST PROPERTY' : 'RECOMMENDED ICON'} · ${esc(group)}</div>
            <h3 class="card-title" style="font-size:1.18rem;">${esc(hName)}</h3>
            <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${esc(city)}${country ? ', ' + esc(country) : ''} · ${esc(brand)}</div>
          </div>
        </div>
        <button class="icon-btn square" id="drawer-close-btn">${Icons.UI_ICONS.close}</button>
      </div>
      <div class="drawer-body">
        ${wish ? `
          <div style="padding:13px 15px;border-radius:var(--radius-md);background:var(--accent-brass-soft);border:1px solid var(--border-accent);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:0.82rem;font-weight:600;color:var(--ink-primary);">来自 Stays.xlsx · 心愿单 (Wishlist)</div>
              <div style="font-size:0.74rem;color:var(--ink-secondary);">一键转为正式入住记录并自动点亮品牌/门店</div>
            </div>
            <button type="button" class="icon-btn primary" id="btn-convert-wish">${Icons.UI_ICONS.plus} 转为已入住</button>
          </div>
        ` : ''}
        ${renderAwardsEditorSection(hName)}
      </div>
      <div class="drawer-footer">
        <span style="font-size:0.73rem;color:var(--ink-muted);">修改自动保存并支持导出 awardsRegistry.json</span>
        <button type="button" class="icon-btn primary" id="drawer-save-award">保存荣誉核实</button>
      </div>
    `;

    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    const convBtn = document.getElementById('btn-convert-wish');
    if (convBtn && wish) {
      convBtn.addEventListener('click', () => {
        const added = store.convertWishlistToStay(wish.id);
        if (added) { showToast(`已将「${hName}」转为入住记录！`); openStayDrawer(added.id); }
      });
    }
    document.getElementById('drawer-save-award').addEventListener('click', () => {
      saveAwardsFromDrawer(hName, { status: wish ? 'wishlist' : (aw.status || 'recommended'), city, country, group, brand });
      showToast('荣誉信息已更新');
      renderDrawer();
    });
  }

  function renderBrandDrawerContent(dr) {
    const passport = store.computeBrandPassport();
    let targetBrand = null, targetGroup = null;
    for (const g of passport.groups) {
      if (g.brands) {
        const f = g.brands.find(b => b.id === drawerState.brandId);
        if (f) { targetBrand = f; targetGroup = g; break; }
      }
    }
    if (!targetBrand) { closeDrawer(); return; }

    const curCompact = (store.state.customIcons.brands && store.state.customIcons.brands[targetBrand.id]) || '';
    const curFull = (store.state.customIcons.brandFull && store.state.customIcons.brandFull[targetBrand.id]) || curCompact || '';
    const heroLogo = Icons.renderBrandBadgeSVG(targetBrand, {
      size: 64, isLit: true, variant: 'full', color: targetGroup.activeColor, brandId: targetBrand.id,
      customUrl: resolveIconUrl(curCompact), customFullUrl: resolveIconUrl(curFull), logoManifest: store.logoManifest
    });

    dr.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-hero">
          ${heroLogo}
          <div>
            <div class="card-kicker">${esc(targetGroup.name)} · ${esc(targetBrand.tier)}</div>
            <h3 class="card-title" style="font-size:1.22rem;">${esc(targetBrand.name)}</h3>
            <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${targetBrand.isLit ? `已点亮 · ${targetBrand.nights} 晚 / ${targetBrand.stays} 次入住` : '尚未在入住记录中出现'}</div>
          </div>
        </div>
        <button class="icon-btn square" id="drawer-close-btn">${Icons.UI_ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <div class="drawer-section">
          <div class="drawer-section-title">护照点亮状态</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;border-radius:var(--radius-md);background:var(--bg-canvas);border:1px solid var(--border-hairline);">
            <div>
              <div style="font-size:0.84rem;font-weight:600;">${targetBrand.isLit ? '已点亮印章 (Collected)' : '未点亮 (Uncollected)'}</div>
              <div style="font-size:0.74rem;color:var(--ink-muted);">${targetBrand.stays > 0 ? `真实入住：${targetBrand.hotels.join('、')}` : '支持手动点亮历史已住过的品牌'}</div>
            </div>
            ${targetBrand.stays === 0
              ? `<button type="button" class="icon-btn ${targetBrand.isManualOnly ? '' : 'primary'}" id="btn-toggle-brand-stamp">${targetBrand.isManualOnly ? '取消手动点亮' : '手动点亮'}</button>`
              : `<button type="button" class="icon-btn primary" id="btn-jump-brand-stays">筛选该集团明细</button>`}
          </div>
        </div>

        ${renderIconCustomizerHTML('双层官方 Logo 自定义（compactLogo / fullLogo）', heroLogo, targetBrand.compactLogo || `assets/logos/${targetBrand.id}.svg`, curCompact, true, Boolean(curCompact || curFull))}
      </div>
    `;

    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    bindIconCustomizerHandlers(dr, 'brands', targetBrand.id, true);
    const toggleBtn = document.getElementById('btn-toggle-brand-stamp');
    if (toggleBtn) toggleBtn.addEventListener('click', () => { store.toggleManualBrandStamp(targetBrand.id); showToast(targetBrand.isManualOnly ? '已取消点亮' : `已点亮 ${targetBrand.name}`); renderDrawer(); });
    const jumpBtn = document.getElementById('btn-jump-brand-stays');
    if (jumpBtn) jumpBtn.addEventListener('click', () => { store.setFilter('group', targetGroup.id); store.state.activeTab = 'ledger'; store.state.ledgerSearch = targetBrand.name; closeDrawer(); store.notify(); });
  }

  function renderPropertyDrawerContent(dr) {
    const passport = store.computeBrandPassport();
    let prop = null, grp = null;
    for (const g of passport.groups) {
      if (g.properties) {
        const f = g.properties.find(p => p.id === drawerState.propId);
        if (f) { prop = f; grp = g; break; }
      }
    }
    if (!prop) { closeDrawer(); return; }

    const bid = (grp.brandIcon && grp.brandIcon.id) || slugify(grp.name);
    const curCompact = (store.state.customIcons.brands && store.state.customIcons.brands[bid]) || '';
    const curFull = (store.state.customIcons.brandFull && store.state.customIcons.brandFull[bid]) || curCompact || '';
    // Detail Drawer shows FULL OFFICIAL WIDE LOGO (e.g., full THE PENINSULA wordmark)!
    const heroLogo = Icons.renderBrandBadgeSVG(grp.brandIcon, {
      size: 64, isLit: true, variant: 'full', color: grp.activeColor, brandId: bid, brandName: grp.name,
      customUrl: resolveIconUrl(curCompact), customFullUrl: resolveIconUrl(curFull), logoManifest: store.logoManifest
    });

    dr.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-hero">
          ${heroLogo}
          <div style="min-width:0;">
            <div class="card-kicker">${esc(grp.name)} · ${esc(prop.region)}</div>
            <h3 class="card-title" style="font-size:1.2rem;">${esc(prop.name)}</h3>
            <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${esc(prop.city)}, ${esc(prop.country)}${prop.opened ? ` · Est. ${prop.opened}` : ''}</div>
          </div>
        </div>
        <button class="icon-btn square" id="drawer-close-btn">${Icons.UI_ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <div class="drawer-section">
          <div class="drawer-section-title">单店护照点亮状态</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;border-radius:var(--radius-md);background:var(--bg-canvas);border:1px solid var(--border-hairline);">
            <div>
              <div style="font-size:0.84rem;font-weight:600;">${prop.isLit ? '已点亮门店' : prop.inWishlist ? '心愿单门店 (Wishlist)' : '待解锁门店'}</div>
              <div style="font-size:0.74rem;color:var(--ink-muted);">${prop.stays > 0 ? `已入住 ${prop.stays} 次 · ${prop.nights} 晚` : '支持手动点亮曾下榻过的全球门店'}</div>
            </div>
            ${prop.latestStayId
              ? `<button type="button" class="icon-btn primary" id="btn-open-prop-stay">查看入住记录</button>`
              : `<button type="button" class="icon-btn ${prop.isManualOnly ? '' : 'primary'}" id="btn-toggle-prop-stamp">${prop.isManualOnly ? '取消点亮' : '手动点亮门店'}</button>`}
          </div>
        </div>

        ${renderAwardsEditorSection(prop.name)}
        ${renderIconCustomizerHTML(`${grp.name} 双层 Logo 管理（主页精简 compactLogo / 详情页全称 fullLogo）`, heroLogo, `assets/logos/${bid}.svg`, curCompact, true, Boolean(curCompact || curFull))}
      </div>
      <div class="drawer-footer">
        <span style="font-size:0.73rem;color:var(--ink-muted);">荣誉与点亮状态自动保存在本地</span>
        <button type="button" class="icon-btn primary" id="drawer-save-prop-award">保存荣誉核实</button>
      </div>
    `;

    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    bindIconCustomizerHandlers(dr, 'brands', bid, true);

    const openStayBtn = document.getElementById('btn-open-prop-stay');
    if (openStayBtn && prop.latestStayId) openStayBtn.addEventListener('click', () => openStayDrawer(prop.latestStayId));
    const toggleBtn = document.getElementById('btn-toggle-prop-stamp');
    if (toggleBtn) toggleBtn.addEventListener('click', () => { store.toggleManualPropertyStamp(prop.id); showToast(prop.isManualOnly ? '已取消门店点亮' : `已点亮 ${prop.name}`); renderDrawer(); });
    document.getElementById('drawer-save-prop-award').addEventListener('click', () => {
      saveAwardsFromDrawer(prop.name, { status: prop.isLit ? 'stayed' : prop.inWishlist ? 'wishlist' : 'recommended', city: prop.city, country: prop.country, group: grp.id, brand: grp.name });
      showToast('门店荣誉信息已保存');
      renderDrawer();
    });
  }

  function renderFanDrawerContent(dr) {
    const passport = store.computeBrandPassport();
    const fan = passport.moFans.find(f => f.id === drawerState.fanId);
    if (!fan) { closeDrawer(); return; }

    const curCustom = (store.state.customIcons.moFans && store.state.customIcons.moFans[fan.id]) || '';
    const fanSvg = Icons.renderMOFanSVG(fan, {
      size: 72, isLit: true, variant: 'full',
      customUrl: resolveIconUrl(curCustom) || null,
      localManifestPath: (store.moFanManifest && store.moFanManifest[fan.id]) || null
    });

    dr.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-hero">
          ${fanSvg}
          <div style="min-width:0;">
            <div class="card-kicker" style="color:var(--accent-jade);">MANDARIN ORIENTAL · ${esc(fan.region)} (47 GLOBAL FANS)</div>
            <h3 class="card-title" style="font-size:1.2rem;">${esc(fan.hotelName)}</h3>
            <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${esc(fan.city)}, ${esc(fan.country)} · Est. ${fan.opened}</div>
          </div>
        </div>
        <button class="icon-btn square" id="drawer-close-btn">${Icons.UI_ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <div class="drawer-section">
          <div class="drawer-section-title">单店专属折扇灵感档案</div>
          <div style="padding:14px 16px;border-radius:var(--radius-md);background:var(--bg-canvas);border:1px solid var(--border-hairline);">
            <div style="font-family:var(--font-serif);font-size:1.04rem;color:var(--ink-primary);margin-bottom:4px;">${esc(fan.fanTitle)}</div>
            <div style="font-size:0.8rem;color:var(--ink-secondary);line-height:1.55;">${esc(fan.fanInspiration)}</div>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">折扇收集状态</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;border-radius:var(--radius-md);background:var(--bg-canvas);border:1px solid var(--border-hairline);">
            <div>
              <div style="font-size:0.84rem;font-weight:600;">${fan.isLit ? '已收入折扇护照' : '尚未解锁此折扇'}</div>
              <div style="font-size:0.74rem;color:var(--ink-muted);">${fan.stays > 0 ? `已入住 ${fan.stays} 次 · 共 ${fan.nights} 晚` : '支持手动点亮曾下榻过的文华东方分店'}</div>
            </div>
            ${fan.latestStayId
              ? `<button type="button" class="icon-btn primary" id="btn-open-mo-stay">查看该次入住档案</button>`
              : `<button type="button" class="icon-btn ${fan.isManualOnly ? '' : 'primary'}" id="btn-toggle-fan-stamp">${fan.isManualOnly ? '取消点亮' : '手动点亮折扇'}</button>`}
          </div>
        </div>

        ${renderIconCustomizerHTML('替换该分店官方专属折扇图（支持直链 URL / 本地上传）', fanSvg, fan.localAssetPath, curCustom, false)}
      </div>
    `;

    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    bindIconCustomizerHandlers(dr, 'moFans', fan.id, false);
    const openStayBtn = document.getElementById('btn-open-mo-stay');
    if (openStayBtn && fan.latestStayId) openStayBtn.addEventListener('click', () => openStayDrawer(fan.latestStayId));
    const toggleFanBtn = document.getElementById('btn-toggle-fan-stamp');
    if (toggleFanBtn) toggleFanBtn.addEventListener('click', () => { store.toggleManualFanStamp(fan.id); showToast(fan.isManualOnly ? '已取消折扇点亮' : `已点亮 ${fan.hotelName} 折扇`); renderDrawer(); });
  }

  function saveAwardsFromDrawer(hotelName, meta) {
    const mVal = document.getElementById('ed-aw-michelin').value;
    const fVal = document.getElementById('ed-aw-forbes').value;
    const wVal = document.getElementById('ed-aw-w50b').value;
    const sVal = document.getElementById('ed-aw-status').value;

    store.updateAward(hotelName, Object.assign({}, meta, {
      michelinKeys: mVal ? Number(mVal) : null,
      forbesRating: fVal || null,
      worlds50BestRank: wVal ? Number(wVal) : null,
      worlds50BestYear: wVal ? new Date().getFullYear() : null,
      verificationStatus: sVal
    }));
  }

  /* ---------- Modals (Data I/O & Add New Stay) ---------- */

  function openModal(type) {
    activeModal = type;
    const bd = document.getElementById('modal-backdrop');
    const panel = document.getElementById('modal-panel');
    if (!bd || !panel) return;
    bd.classList.add('open');

    if (type === 'io') {
      panel.innerHTML = `
        <div class="modal-head">
          <div>
            <div class="card-kicker">DATA PORTABILITY & PERSISTENCE</div>
            <h3 class="card-title">导入 / 导出档案数据 (CSV & JSON)</h3>
          </div>
          <button class="icon-btn square" id="modal-close-btn">${Icons.UI_ICONS.close}</button>
        </div>
        <div class="modal-body">
          <div class="io-grid">
            <div class="io-box">
              <div style="font-weight:600;font-size:0.88rem;">导出 CSV 表格（Excel 兼容）</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">包含全部入住明细、补全档次、个人评分与住后感，带 UTF-8 BOM 防止乱码。</div>
              <button type="button" class="icon-btn primary" id="btn-exp-csv">${Icons.UI_ICONS.io} 导出 stays-archive.csv</button>
            </div>
            <div class="io-box">
              <div style="font-weight:600;font-size:0.88rem;">导出完整 JSON 备份</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">打包入住记录、Wishlist、荣誉核实、点亮状态与双层自定义图标。</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="icon-btn primary" id="btn-exp-json">${Icons.UI_ICONS.io} 完整 JSON</button>
                <button type="button" class="icon-btn" id="btn-exp-awards">仅 awardsRegistry.json</button>
              </div>
            </div>
            <div class="io-box">
              <div style="font-weight:600;font-size:0.88rem;">导入 CSV 文件</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">支持导入本工具或 Stays.xlsx 导出的 CSV 文件，自动对齐集团与档次。</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <label class="icon-btn">${Icons.UI_ICONS.upload} 追加导入 CSV<input type="file" id="inp-imp-csv-append" accept=".csv,text/csv" style="display:none;"/></label>
                <label class="icon-btn">${Icons.UI_ICONS.upload} 覆盖导入 CSV<input type="file" id="inp-imp-csv-replace" accept=".csv,text/csv" style="display:none;"/></label>
              </div>
            </div>
            <div class="io-box">
              <div style="font-weight:600;font-size:0.88rem;">导入 JSON 备份 / 荣誉表</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">恢复完整档案备份，或单独导入更新后的 <code class="mono">awardsRegistry.json</code>。</div>
              <label class="icon-btn">${Icons.UI_ICONS.upload} 选择 JSON 文件<input type="file" id="inp-imp-json" accept=".json,application/json" style="display:none;"/></label>
            </div>
          </div>

          <div style="padding:12px 14px;border-radius:var(--radius-md);background:var(--bg-canvas);border:1px solid var(--border-hairline);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div style="font-size:0.76rem;color:var(--ink-secondary);">所有修改均自动保存在 <code class="mono">localStorage</code> 中。如需恢复初始 <code class="mono">Stays.xlsx</code> 快照：</div>
            <button type="button" class="icon-btn" id="btn-hard-reset" style="color:var(--accent-michelin);border-color:rgba(166,43,43,0.3);">恢复初始 Excel 快照</button>
          </div>
        </div>
      `;

      document.getElementById('modal-close-btn').addEventListener('click', closeModal);
      document.getElementById('btn-exp-csv').addEventListener('click', () => { downloadTextFile(`hotel-stays-archive-${store.getTodayISO()}.csv`, store.exportStaysCSV(), 'text/csv;charset=utf-8'); showToast('已导出 CSV 文件'); });
      document.getElementById('btn-exp-json').addEventListener('click', () => { downloadTextFile(`hotel-archive-backup-${store.getTodayISO()}.json`, store.exportArchiveJSON(), 'application/json;charset=utf-8'); showToast('已导出完整 JSON 备份'); });
      document.getElementById('btn-exp-awards').addEventListener('click', () => { downloadTextFile('awardsRegistry.json', store.exportAwardsRegistryJSON(), 'application/json;charset=utf-8'); showToast('已导出 awardsRegistry.json'); });

      const bindCsvImp = (elId, mode) => {
        const el = document.getElementById(elId);
        if (!el) return;
        el.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            try { const n = store.importCSVText(reader.result, mode); closeModal(); showToast(`成功导入 ${n} 条 CSV 记录`); }
            catch (err) { showToast('CSV 导入失败：' + err.message); }
          };
          reader.readAsText(f, 'utf-8');
        });
      };
      bindCsvImp('inp-imp-csv-append', 'append');
      bindCsvImp('inp-imp-csv-replace', 'replace');

      document.getElementById('inp-imp-json').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try { const n = store.importJSONText(reader.result); closeModal(); showToast(`成功导入 JSON 数据 (${n} 项)`); }
          catch (err) { showToast('JSON 解析失败：' + err.message); }
        };
        reader.readAsText(f, 'utf-8');
      });

      document.getElementById('btn-hard-reset').addEventListener('click', () => {
        if (confirm('确定要清除本地修改，恢复到最初的 Stays.xlsx 快照吗？')) {
          store.resetAllLocalData();
          closeModal();
          showToast('已恢复初始 Stays.xlsx 数据');
        }
      });
    } else if (type === 'addStay') {
      const groupOpts = (store.brandMatrix.groups || []).map(g => g.id).concat(['Independent & Regional']);
      const tierOpts = (store.brandMatrix._meta && store.brandMatrix._meta.tiers) || [];
      const today = store.getTodayISO();
      panel.innerHTML = `
        <div class="modal-head">
          <div>
            <div class="card-kicker">NEW ARCHIVE ENTRY</div>
            <h3 class="card-title">新增酒店入住记录</h3>
          </div>
          <button class="icon-btn square" id="modal-close-btn">${Icons.UI_ICONS.close}</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field full"><label>酒店名称 Hotel Name *</label><input class="form-control" id="new-hotel" placeholder="如 Mandarin Oriental, Tokyo" /></div>
            <div class="form-field"><label>所属集团 Group</label><select class="form-control" id="new-group">${groupOpts.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select></div>
            <div class="form-field"><label>品牌 Brand</label><input class="form-control" id="new-brand" placeholder="如 Park Hyatt / St. Regis" /></div>
            <div class="form-field"><label>档次 Tier</label><select class="form-control" id="new-tier">${tierOpts.map(t => `<option value="${esc(t)}" ${t === 'Luxury' ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
            <div class="form-field"><label>城市 / 国家</label><div style="display:flex;gap:6px;"><input class="form-control" id="new-city" placeholder="City" style="flex:1;" /><input class="form-control" id="new-country" placeholder="Country" style="flex:1;" /></div></div>
            <div class="form-field"><label>入住日期 Check-in</label><input type="date" class="form-control mono" id="new-ci" value="${today}" /></div>
            <div class="form-field"><label>晚数 Nights</label><input type="number" min="1" class="form-control mono" id="new-nights" value="1" /></div>
            <div class="form-field"><label>现金花费 & 币种</label><div style="display:flex;gap:6px;"><input type="number" step="0.01" class="form-control mono" id="new-cash" value="0" style="flex:1;" /><input class="form-control mono" id="new-curr" value="CNY" style="width:66px;" /></div></div>
            <div class="form-field"><label>支付方式 & 目的</label><div style="display:flex;gap:6px;"><select class="form-control" id="new-payment" style="flex:1;"><option value="Cash">Cash</option><option value="Points">Points</option><option value="Free Night">Free Night</option><option value="Cash + Points/FN">Cash + Points/FN</option></select><select class="form-control" id="new-purpose" style="flex:1;"><option value="Leisure">Leisure</option><option value="Business">Business</option></select></div></div>
            <div class="form-field full"><label>住后感 / 备注 Notes</label><textarea class="form-control" id="new-notes" placeholder="选填..."></textarea></div>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="icon-btn" id="modal-cancel-btn">取消</button>
          <button type="button" class="icon-btn primary" id="modal-submit-stay">添加到档案</button>
        </div>
      `;

      document.getElementById('modal-close-btn').addEventListener('click', closeModal);
      document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
      document.getElementById('modal-submit-stay').addEventListener('click', () => {
        const hotelName = document.getElementById('new-hotel').value.trim();
        if (!hotelName) { showToast('请填写酒店名称'); return; }
        const ci = document.getElementById('new-ci').value || today;
        const nights = Math.max(1, Number(document.getElementById('new-nights').value) || 1);
        const dt = store.parseISODateLocal(ci) || new Date();
        dt.setDate(dt.getDate() + nights);
        const co = store.formatISODateLocal(dt);
        const rec = store.addStay({
          hotelName, group: document.getElementById('new-group').value,
          brand: document.getElementById('new-brand').value.trim() || hotelName,
          tier: document.getElementById('new-tier').value,
          city: document.getElementById('new-city').value.trim(),
          country: document.getElementById('new-country').value.trim(),
          checkInDate: ci, checkOutDate: co, nights,
          costCash: Number(document.getElementById('new-cash').value) || 0,
          currency: (document.getElementById('new-curr').value || 'CNY').trim().toUpperCase(),
          paymentMethod: document.getElementById('new-payment').value,
          purpose: document.getElementById('new-purpose').value,
          notes: document.getElementById('new-notes').value.trim()
        });
        closeModal();
        showToast(`已新增入住记录：${rec.hotelName}`);
      });
    } else if (type === 'githubSync' && ghSync) {
      renderGitHubSyncModal(panel);
    }
  }

  function formatSyncTime(iso) {
    if (!iso) return '尚未同步';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function renderHeaderSyncBadge() {
    if (!ghSync) return;
    const st = ghSync.getStatus();
    const btn = document.getElementById('btn-github-sync');
    const dot = document.getElementById('gh-sync-dot');
    const label = document.getElementById('gh-sync-label');
    if (!btn || !dot || !label) return;

    dot.className = `sync-dot is-${st.status}`;
    btn.classList.toggle('is-synced', st.status === 'synced');
    btn.classList.toggle('is-error', st.status === 'error');

    const labelMap = {
      readonly: 'GitHub 同步',
      idle: 'GitHub 已连',
      pulling: '拉取中...',
      pending: '待同步...',
      syncing: '同步中...',
      synced: '已同步 ✓',
      error: '同步失败'
    };
    label.textContent = labelMap[st.status] || 'GitHub 同步';
    btn.title = st.lastError ? `同步异常：${st.lastError}` : st.message;
  }

  function renderGitHubSyncModal(panel) {
    if (!ghSync || !panel) return;
    const cfg = ghSync.getConfig();
    const st = ghSync.getStatus();
    const repoUrl = `https://github.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

    panel.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="card-kicker">GITHUB DIRECT SYNC · ZERO BACKEND</div>
          <h3 class="card-title">GitHub 仓库实时同步设置</h3>
        </div>
        <button class="icon-btn square" id="modal-close-btn">${Icons.UI_ICONS.close}</button>
      </div>
      <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
        <div class="sync-status-card ${st.status === 'error' ? 'is-error' : ''}">
          <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
            <span class="sync-dot is-${st.status}" style="margin-top:6px;"></span>
            <div style="min-width:0;">
              <div style="font-size:0.84rem;font-weight:600;color:var(--ink-primary);">${esc(st.message)}</div>
              <div class="mono" style="font-size:0.71rem;color:var(--ink-muted);margin-top:2px;word-break:break-all;">
                目标：<a href="${repoUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-brass);">${esc(cfg.owner)}/${esc(cfg.repo)}</a> (${esc(cfg.branch)}) · ${esc(cfg.dataPath)}
              </div>
              <div style="font-size:0.72rem;color:var(--ink-muted);margin-top:3px;">
                最近同步：${esc(formatSyncTime(st.lastSyncedAt))}
                ${st.lastCommitUrl ? ` · <a href="${esc(st.lastCommitUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-brass);text-decoration:underline;">查看最新 Commit ↗</a>` : ''}
              </div>
              ${st.lastError ? `<div style="font-size:0.74rem;color:var(--accent-michelin);margin-top:6px;">错误详情：${esc(st.lastError)}</div>` : ''}
            </div>
          </div>
          <span class="status-pill ${st.connected ? 'stayed' : 'recommended'}">${st.connected ? '可写自动同步' : '只读浏览'}</span>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label>GitHub 用户名 Owner</label>
            <input class="form-control mono" id="gh-owner" value="${esc(cfg.owner)}" placeholder="zhang-nagato" />
          </div>
          <div class="form-field">
            <label>仓库名称 Repo</label>
            <input class="form-control mono" id="gh-repo" value="${esc(cfg.repo)}" placeholder="Travel" />
          </div>
          <div class="form-field">
            <label>分支 Branch</label>
            <input class="form-control mono" id="gh-branch" value="${esc(cfg.branch)}" placeholder="main" />
          </div>
          <div class="form-field">
            <label>云端数据文件路径</label>
            <input class="form-control mono" id="gh-data-path" value="${esc(cfg.dataPath)}" placeholder="hotel-stay-dashboard/data/user-state.json" />
          </div>
          <div class="form-field full">
            <label>Fine-grained Personal Access Token（仅保存在当前浏览器本地，不会提交到仓库）</label>
            <div class="sync-token-row">
              <input type="password" class="form-control mono" id="gh-token" style="flex:1;" value="${esc(cfg.token)}" placeholder="github_pat_..." autocomplete="off" />
              <button type="button" class="icon-btn" id="btn-gh-toggle-token" style="height:36px;">显示</button>
            </div>
          </div>
          <div class="form-field full">
            <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:0.78rem;color:var(--ink-primary);">
              <input type="checkbox" id="gh-auto-sync" ${cfg.autoSync ? 'checked' : ''} />
              每次在界面中增删改、修改图标链接或点亮印章后，自动同步并提交到 GitHub（1.5 秒防抖合并）
            </label>
          </div>
        </div>

        <details class="sync-guide" ${st.connected ? '' : 'open'}>
          <summary>如何 30 秒创建最小权限 Fine-grained Token？（安全仅授权单仓库）</summary>
          <ol>
            <li>打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub Fine-grained Token 创建页 ↗</a>，填写 Token 名称（如 <code>Travel Dashboard</code>）和有效期。</li>
            <li>在 <strong>Repository access</strong> 中选择 <strong>Only select repositories</strong> → 仅勾选 <code>${esc(cfg.owner)}/${esc(cfg.repo)}</code>。</li>
            <li>展开下方 <strong>Permissions → Repository permissions</strong>，找到 <strong>Contents</strong> 并选择 <strong>Read and write</strong>（其余全部保持 No access）。</li>
            <li>点击底部 <strong>Generate token</strong>，复制生成的 <code>github_pat_...</code> 粘贴到上方输入框，点击「测试连接并保存」即可。</li>
          </ol>
        </details>

        <div class="sync-actions-bar">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="icon-btn" id="btn-gh-pull">从 GitHub 拉取最新</button>
            <button type="button" class="icon-btn" id="btn-gh-push" ${st.connected ? '' : 'disabled style="opacity:0.5;cursor:not-allowed;"'}>立即推送到 GitHub</button>
            ${st.connected ? `<button type="button" class="icon-btn" id="btn-gh-disconnect" style="color:var(--accent-michelin);border-color:rgba(166,43,43,0.3);">清除本地 Token</button>` : ''}
          </div>
          <button type="button" class="icon-btn primary" id="btn-gh-save-test">测试连接并保存</button>
        </div>
      </div>
    `;

    document.getElementById('modal-close-btn').addEventListener('click', closeModal);

    const tokenInp = document.getElementById('gh-token');
    const toggleBtn = document.getElementById('btn-gh-toggle-token');
    if (toggleBtn && tokenInp) {
      toggleBtn.addEventListener('click', () => {
        const show = tokenInp.type === 'password';
        tokenInp.type = show ? 'text' : 'password';
        toggleBtn.textContent = show ? '隐藏' : '显示';
      });
    }

    const readForm = () => ({
      owner: (document.getElementById('gh-owner').value || '').trim(),
      repo: (document.getElementById('gh-repo').value || '').trim(),
      branch: (document.getElementById('gh-branch').value || '').trim() || 'main',
      dataPath: (document.getElementById('gh-data-path').value || '').trim(),
      token: (document.getElementById('gh-token').value || '').trim(),
      autoSync: Boolean(document.getElementById('gh-auto-sync').checked)
    });

    const saveBtn = document.getElementById('btn-gh-save-test');
    saveBtn.addEventListener('click', async () => {
      const form = readForm();
      if (!form.token) {
        ghSync.saveConfig(form);
        showToast('已保存仓库配置（未填写 Token，当前为只读模式）');
        renderGitHubSyncModal(panel);
        return;
      }
      saveBtn.disabled = true;
      saveBtn.textContent = '正在验证权限...';
      try {
        await ghSync.testConnection(form);
        ghSync.saveConfig(form);
        showToast(`连接成功！已绑定 ${form.owner}/${form.repo}`);
        const localMeta = store.getSyncMeta();
        if (localMeta.dirty) {
          await ghSync.pushToGitHub('sync local archive after connecting GitHub');
        } else {
          await ghSync.pullFromGitHub({ silent: false });
        }
        if (activeModal === 'githubSync') renderGitHubSyncModal(panel);
      } catch (err) {
        showToast(`连接失败：${err.message || err}`);
        saveBtn.disabled = false;
        saveBtn.textContent = '测试连接并保存';
      }
    });

    const pullBtn = document.getElementById('btn-gh-pull');
    pullBtn.addEventListener('click', async () => {
      ghSync.saveConfig(readForm());
      pullBtn.disabled = true;
      pullBtn.textContent = '拉取中...';
      await ghSync.pullFromGitHub({ force: true, silent: false });
      if (drawerState.open) renderDrawer();
      if (activeModal === 'githubSync') renderGitHubSyncModal(panel);
    });

    const pushBtn = document.getElementById('btn-gh-push');
    if (pushBtn && st.connected) {
      pushBtn.addEventListener('click', async () => {
        ghSync.saveConfig(readForm());
        pushBtn.disabled = true;
        pushBtn.textContent = '推送中...';
        await ghSync.pushToGitHub('manual sync from web UI');
        if (activeModal === 'githubSync') renderGitHubSyncModal(panel);
      });
    }

    const discBtn = document.getElementById('btn-gh-disconnect');
    if (discBtn) {
      discBtn.addEventListener('click', () => {
        if (confirm('确定要清除当前浏览器中保存的 GitHub Token 吗？（不会删除仓库数据）')) {
          ghSync.clearToken();
          showToast('已清除本地 Token，切换为只读模式');
          renderGitHubSyncModal(panel);
        }
      });
    }
  }

  function closeModal() {
    activeModal = null;
    const bd = document.getElementById('modal-backdrop');
    if (bd) bd.classList.remove('open');
  }

  function bindResetButtons(root) {
    root.querySelectorAll('[data-action="reset-filters"]').forEach(b => b.addEventListener('click', () => store.resetFilters()));
  }

  function renderApp() {
    Charts.hideTooltip();
    renderHeader();
    const root = document.getElementById('app-root');
    if (!root) return;

    const tabChanged = lastRenderedTab !== store.state.activeTab;
    lastRenderedTab = store.state.activeTab;

    if (store.state.activeTab === 'overview') renderOverview(root);
    else if (store.state.activeTab === 'brands') renderBrandExplorer(root);
    else renderLedger(root, tabChanged);

    if (tabChanged) {
      const sec = root.querySelector('.view-section');
      if (sec) sec.classList.add('animate-enter');
    }
  }

  function init() {
    document.querySelectorAll('.nav-pill[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        store.state.activeTab = btn.getAttribute('data-tab');
        store.notify();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    document.querySelectorAll('.metric-btn[data-metric]').forEach(btn => {
      btn.addEventListener('click', () => { store.state.metric = btn.getAttribute('data-metric'); store.notify(); });
    });
    const currSel = document.getElementById('currency-select');
    if (currSel) currSel.addEventListener('change', (e) => store.setDisplayCurrency(e.target.value));

    const filterIds = { 'filter-year': 'year', 'filter-group': 'group', 'filter-tier': 'tier', 'filter-city': 'city', 'filter-payment': 'payment', 'filter-purpose': 'purpose' };
    Object.entries(filterIds).forEach(([elId, key]) => {
      const el = document.getElementById(elId);
      if (el) el.addEventListener('change', (e) => store.setFilter(key, e.target.value));
    });

    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) themeBtn.addEventListener('click', () => store.setTheme(store.state.theme === 'dark' ? 'light' : 'dark'));

    const ghBtn = document.getElementById('btn-github-sync');
    if (ghBtn && ghSync) ghBtn.addEventListener('click', () => openModal('githubSync'));
    document.getElementById('btn-io-modal').addEventListener('click', () => openModal('io'));
    document.getElementById('btn-add-stay').addEventListener('click', () => openModal('addStay'));
    document.getElementById('drawer-backdrop').addEventListener('click', closeDrawer);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activeModal) closeModal();
        else if (drawerState.open) closeDrawer();
      }
    });

    if (ghSync) {
      ghSync.subscribe(() => {
        renderHeaderSyncBadge();
      });
      renderHeaderSyncBadge();
    }

    store.subscribe(renderApp);
    renderApp();

    if (ghSync) {
      ghSync.pullFromGitHub({ silent: true }).then((res) => {
        if (res && res.applied && drawerState.open) renderDrawer();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
