/* ==========================================================================
   Reactive State Store, Multi-Dim Cross-Filter Engine, FX & CSV/JSON I/O
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'phsa_editorial_archive_v1';

  const FX_TO_CNY = {
    CNY: 1,
    RMB: 1,
    USD: 7.22,
    HKD: 0.928,
    EUR: 7.82,
    GBP: 9.15,
    JPY: 0.048,
    THB: 0.21,
    TWD: 0.223,
    SGD: 5.38,
    KRW: 0.0052
  };

  const CURRENCY_SYMBOLS = {
    CNY: '¥',
    USD: '$',
    HKD: 'HK$',
    EUR: '€',
    JPY: '¥'
  };

  const REGION_ZH = {
    'Greater China': '大中华区',
    'Asia-Pacific': '亚太区',
    'Europe': '欧洲区',
    'Middle East & Africa': '中东与非洲',
    'Middle East': '中东区',
    'The Americas': '美洲区',
    'The Americas & Caribbean': '美洲与加勒比'
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function parseISODateLocal(str) {
    if (!str || typeof str !== 'string') return null;
    const m = str.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatISODateLocal(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getTodayISO() {
    return formatISODateLocal(new Date());
  }

  function convertAmount(amount, fromCurr, toCurr) {
    const val = Number(amount) || 0;
    const f = String(fromCurr || 'CNY').toUpperCase();
    const t = String(toCurr || 'CNY').toUpperCase();
    if (f === t) return val;
    const inCNY = val * (FX_TO_CNY[f] || 1);
    return inCNY / (FX_TO_CNY[t] || 1);
  }

  function inferPaymentMethod(cash, points, freeNights) {
    const c = Number(cash) || 0;
    const p = Number(points) || 0;
    const fn = Number(freeNights) || 0;
    if (c > 0 && p === 0 && fn === 0) return 'Cash';
    if (p > 0 && c === 0 && fn === 0) return 'Points';
    if (fn > 0 && c === 0 && p === 0) return 'Free Night';
    if (c > 0 && (p > 0 || fn > 0)) return 'Cash + Points/FN';
    if (p > 0 && fn > 0) return 'Points + Free Night';
    return 'Unspecified';
  }

  function createStore() {
    const seed = global.__ARCHIVE_DATA__ || {
      staysData: { stays: [], wishlist: [], dropdownOptions: {} },
      brandMatrix: { groups: [], independentPalette: { id: 'Independent & Regional', color: '#78736B', colorDark: '#A8A298' }, _meta: { tiers: [], tierLabelsZh: {} } },
      awardsRegistry: { _meta: {}, hotels: {} },
      moFanRegistry: { _meta: {}, properties: [] },
      logoManifest: {},
      moFanManifest: {}
    };

    const brandMatrix = seed.brandMatrix;
    const moFanRegistry = seed.moFanRegistry;
    const dropdownOptions = seed.staysData.dropdownOptions || {};
    const logoManifest = seed.logoManifest || {};
    const moFanManifest = seed.moFanManifest || {};

    const groupMap = {};
    const brandById = {};
    const brandByNameLower = {};
    const propertyById = {};

    (brandMatrix.groups || []).forEach(g => {
      groupMap[g.id] = g;
      (g.brands || []).forEach(b => {
        const enriched = Object.assign({}, b, { groupId: g.id, groupName: g.name });
        brandById[b.id] = enriched;
        brandByNameLower[b.name.toLowerCase()] = enriched;
        (b.aliases || []).forEach(a => {
          brandByNameLower[a.toLowerCase()] = enriched;
        });
      });
      (g.properties || []).forEach(p => {
        propertyById[p.id] = Object.assign({}, p, { groupId: g.id, groupName: g.name, brandIcon: g.brandIcon });
      });
    });

    // Independent brand logo shortcuts
    const INDEPENDENT_BRAND_LOGO_IDS = {
      'mgm resorts': 'mgm-resorts',
      'the leading hotels of the world': 'lhw',
      'four seasons': 'four-seasons'
    };

    let saved = null;
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) {
      saved = null;
    }

    const savedCustom = (saved && saved.customIcons) || {};
    const syncMeta = {
      updatedAt: (saved && saved.updatedAt) || null,
      dirty: Boolean(saved && saved.dirty),
      lastSyncedSha: (saved && saved.lastSyncedSha) || null
    };
    const state = {
      stays: saved && Array.isArray(saved.stays) ? saved.stays : deepClone(seed.staysData.stays || []),
      wishlist: saved && Array.isArray(saved.wishlist) ? saved.wishlist : deepClone(seed.staysData.wishlist || []),
      awards: saved && saved.awards ? saved.awards : deepClone((seed.awardsRegistry && seed.awardsRegistry.hotels) || {}),
      customIcons: {
        brands: savedCustom.brands || {},
        brandFull: savedCustom.brandFull || {},
        moFans: savedCustom.moFans || {}
      },
      manualLitBrands: saved && Array.isArray(saved.manualLitBrands) ? saved.manualLitBrands : [],
      manualLitFans: saved && Array.isArray(saved.manualLitFans) ? saved.manualLitFans : [],
      manualLitProperties: saved && Array.isArray(saved.manualLitProperties) ? saved.manualLitProperties : [],

      theme: (saved && saved.theme) || 'light',
      displayCurrency: (saved && saved.displayCurrency) || 'CNY',

      activeTab: 'overview',
      metric: 'nights',
      filters: {
        year: 'ALL',
        group: 'ALL',
        tier: 'ALL',
        city: 'ALL',
        payment: 'ALL',
        purpose: 'ALL'
      },
      hierarchyView: 'bar',
      sankeyMode: 'group-brand-purpose',
      quadrantMode: 'group',        // 'group' | 'property'
      monthlyMode: 'timeline',
      heatmapYear: '2026',
      awardsStatusFilter: 'all',    // 'all' | 'stayed' | 'unvisited'
      brandGroupFilter: 'ALL',
      brandTierFilter: 'ALL',
      ledgerSearch: '',
      ledgerSort: { field: 'checkInDate', dir: 'desc' },
      ledgerPage: 1,
      ledgerPageSize: 10
    };

    const listeners = new Set();
    const mutationListeners = new Set();
    const persistErrorListeners = new Set();

    function notify() {
      listeners.forEach(fn => fn(state));
    }

    function notifyMutation(reason) {
      mutationListeners.forEach(fn => {
        try { fn(reason, state); } catch (e) {}
      });
    }

    function persist() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          updatedAt: syncMeta.updatedAt,
          dirty: syncMeta.dirty,
          lastSyncedSha: syncMeta.lastSyncedSha,
          stays: state.stays,
          wishlist: state.wishlist,
          awards: state.awards,
          customIcons: state.customIcons,
          manualLitBrands: state.manualLitBrands,
          manualLitFans: state.manualLitFans,
          manualLitProperties: state.manualLitProperties,
          theme: state.theme,
          displayCurrency: state.displayCurrency
        }));
        return true;
      } catch (err) {
        persistErrorListeners.forEach(fn => {
          try { fn(err); } catch (e) {}
        });
        return false;
      }
    }

    function commitMutation(reason) {
      syncMeta.updatedAt = new Date().toISOString();
      syncMeta.dirty = true;
      persist();
      notify();
      notifyMutation(reason || 'update archive data');
    }

    function subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }

    function subscribeMutation(fn) {
      mutationListeners.add(fn);
      return () => mutationListeners.delete(fn);
    }

    function subscribePersistError(fn) {
      persistErrorListeners.add(fn);
      return () => persistErrorListeners.delete(fn);
    }

    function getSyncMeta() {
      return Object.assign({}, syncMeta);
    }

    function getSyncPayload() {
      if (!syncMeta.updatedAt) syncMeta.updatedAt = new Date().toISOString();
      return {
        version: '2.1.0',
        updatedAt: syncMeta.updatedAt,
        stays: state.stays,
        wishlist: state.wishlist,
        awards: state.awards,
        customIcons: state.customIcons,
        manualLitBrands: state.manualLitBrands,
        manualLitFans: state.manualLitFans,
        manualLitProperties: state.manualLitProperties
      };
    }

    function markSynced(remoteSha, updatedAt) {
      syncMeta.dirty = false;
      if (remoteSha) syncMeta.lastSyncedSha = remoteSha;
      if (updatedAt) syncMeta.updatedAt = updatedAt;
      persist();
    }

    function applyRemoteState(data, meta) {
      if (!data || typeof data !== 'object') return false;
      if (Array.isArray(data.stays)) state.stays = deepClone(data.stays);
      if (Array.isArray(data.wishlist)) state.wishlist = deepClone(data.wishlist);
      if (data.awards && typeof data.awards === 'object') state.awards = deepClone(data.awards);
      if (data.customIcons && typeof data.customIcons === 'object') {
        state.customIcons = {
          brands: deepClone(data.customIcons.brands || {}),
          brandFull: deepClone(data.customIcons.brandFull || {}),
          moFans: deepClone(data.customIcons.moFans || {})
        };
      }
      if (Array.isArray(data.manualLitBrands)) state.manualLitBrands = deepClone(data.manualLitBrands);
      if (Array.isArray(data.manualLitFans)) state.manualLitFans = deepClone(data.manualLitFans);
      if (Array.isArray(data.manualLitProperties)) state.manualLitProperties = deepClone(data.manualLitProperties);

      syncMeta.dirty = false;
      syncMeta.updatedAt = (meta && meta.updatedAt) || data.updatedAt || new Date().toISOString();
      if (meta && meta.remoteSha) syncMeta.lastSyncedSha = meta.remoteSha;
      persist();
      notify();
      return true;
    }

    function getGroupColor(groupId) {
      const isDark = state.theme === 'dark';
      const g = groupMap[groupId];
      if (g) return isDark ? (g.colorDark || g.color) : g.color;
      const ind = brandMatrix.independentPalette || { color: '#78736B', colorDark: '#A8A298' };
      return isDark ? ind.colorDark : ind.color;
    }

    function getGroupNameZh(groupId) {
      const g = groupMap[groupId];
      if (g) return g.nameZh || g.name;
      return '独立与区域品牌';
    }

    function resolveBrand(brandId, brandName) {
      if (brandId && brandById[brandId]) return brandById[brandId];
      if (brandName) {
        const key = String(brandName).trim().toLowerCase();
        if (brandByNameLower[key]) return brandByNameLower[key];
        if (INDEPENDENT_BRAND_LOGO_IDS[key]) {
          return {
            id: INDEPENDENT_BRAND_LOGO_IDS[key],
            name: brandName,
            groupId: 'Independent & Regional'
          };
        }
      }
      return null;
    }

    function getStayMetricValue(stay, metricOverride) {
      const m = metricOverride || state.metric;
      if (m === 'nights') return Number(stay.nights) || 0;
      if (m === 'spend') return convertAmount(stay.costCash, stay.currency, state.displayCurrency);
      return 1;
    }

    function formatMetricValue(val, metricOverride, compact) {
      const m = metricOverride || state.metric;
      if (m === 'spend') {
        const sym = CURRENCY_SYMBOLS[state.displayCurrency] || (state.displayCurrency + ' ');
        if (compact && val >= 10000) return `${sym}${(val / 1000).toFixed(1)}k`;
        return `${sym}${Math.round(val).toLocaleString('en-US')}`;
      }
      if (m === 'nights') return `${Math.round(val).toLocaleString('en-US')} 晚`;
      return `${Math.round(val).toLocaleString('en-US')} 次`;
    }

    function formatCurrency(val, currOverride) {
      const curr = currOverride || state.displayCurrency;
      const sym = CURRENCY_SYMBOLS[curr] || (curr + ' ');
      return `${sym}${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    }

    function getStayYear(stay) {
      return stay.checkInDate ? String(stay.checkInDate).slice(0, 4) : '';
    }

    function getFilterOptions() {
      const years = new Set(), groups = new Set(), tiers = new Set(), cities = new Set(), payments = new Set(), purposes = new Set();
      state.stays.forEach(s => {
        const y = getStayYear(s);
        if (y) years.add(y);
        if (s.group) groups.add(s.group);
        if (s.tier) tiers.add(s.tier);
        if (s.city) cities.add(s.city);
        if (s.paymentMethod) payments.add(s.paymentMethod);
        if (s.purpose) purposes.add(s.purpose);
      });
      const tierOrder = (brandMatrix._meta && brandMatrix._meta.tiers) || [];
      return {
        years: Array.from(years).sort((a, b) => b.localeCompare(a)),
        groups: Array.from(groups).sort(),
        tiers: Array.from(tiers).sort((a, b) => (tierOrder.indexOf(a) === -1 ? 99 : tierOrder.indexOf(a)) - (tierOrder.indexOf(b) === -1 ? 99 : tierOrder.indexOf(b))),
        cities: Array.from(cities).sort(),
        payments: Array.from(payments).sort(),
        purposes: Array.from(purposes).sort()
      };
    }

    function getFilteredStays() {
      const f = state.filters;
      return state.stays.filter(s => {
        if (f.year !== 'ALL' && getStayYear(s) !== f.year) return false;
        if (f.group !== 'ALL' && s.group !== f.group) return false;
        if (f.tier !== 'ALL' && s.tier !== f.tier) return false;
        if (f.city !== 'ALL' && s.city !== f.city) return false;
        if (f.payment !== 'ALL' && s.paymentMethod !== f.payment) return false;
        if (f.purpose !== 'ALL' && s.purpose !== f.purpose) return false;
        return true;
      });
    }

    function setFilter(key, val) {
      if (state.filters[key] === val) return;
      state.filters[key] = val;
      if (key === 'year' && val !== 'ALL') state.heatmapYear = val;
      state.ledgerPage = 1;
      notify();
    }

    function toggleFilter(key, val) {
      setFilter(key, state.filters[key] === val ? 'ALL' : val);
    }

    function resetFilters() {
      state.filters = { year: 'ALL', group: 'ALL', tier: 'ALL', city: 'ALL', payment: 'ALL', purpose: 'ALL' };
      state.ledgerSearch = '';
      state.ledgerPage = 1;
      notify();
    }

    /* ---------- Analytics Aggregations ---------- */

    function computeKPIs(filtered) {
      const totalStays = filtered.length;
      const totalNights = filtered.reduce((acc, s) => acc + (Number(s.nights) || 0), 0);
      const totalSpend = filtered.reduce((acc, s) => acc + convertAmount(s.costCash, s.currency, state.displayCurrency), 0);
      const adr = totalNights > 0 ? totalSpend / totalNights : 0;
      const alos = totalStays > 0 ? totalNights / totalStays : 0;
      const uniqueHotels = new Set(filtered.map(s => s.hotelName)).size;
      const uniqueCities = new Set(filtered.map(s => s.city).filter(Boolean)).size;
      const uniqueCountries = new Set(filtered.map(s => s.country).filter(Boolean)).size;
      const uniqueBrands = new Set(filtered.map(s => s.brand).filter(Boolean)).size;
      const totalPointsEarned = filtered.reduce((acc, s) => acc + (Number(s.basePointsEarned) || 0) + (Number(s.bonusPointsEarned) || 0) + (Number(s.extraPointsEarned) || 0), 0);

      const awardedHotelSet = new Set();
      filtered.forEach(s => {
        const aw = state.awards[s.hotelName];
        if (aw && (aw.michelinKeys || aw.worlds50BestRank || aw.forbesRating)) awardedHotelSet.add(s.hotelName);
      });

      const today = getTodayISO();
      const upcomingCount = filtered.filter(s => s.checkInDate && s.checkInDate > today).length;

      return { totalStays, totalNights, totalSpend, adr, alos, uniqueHotels, uniqueCities, uniqueCountries, uniqueBrands, totalPointsEarned, awardedCount: awardedHotelSet.size, upcomingCount };
    }

    function computeGroupHierarchy(filtered) {
      const byGroup = new Map();
      let grandTotal = 0;

      filtered.forEach(s => {
        const val = getStayMetricValue(s);
        grandTotal += val;
        const gKey = s.group || 'Independent & Regional';
        if (!byGroup.has(gKey)) {
          byGroup.set(gKey, { group: gKey, color: getGroupColor(gKey), value: 0, nights: 0, spend: 0, stays: 0, brandsMap: new Map() });
        }
        const gObj = byGroup.get(gKey);
        gObj.value += val;
        gObj.nights += Number(s.nights) || 0;
        gObj.spend += convertAmount(s.costCash, s.currency, state.displayCurrency);
        gObj.stays += 1;

        const bKey = s.brand || s.hotelName;
        if (!gObj.brandsMap.has(bKey)) {
          gObj.brandsMap.set(bKey, { brand: bKey, brandId: s.brandId, group: gKey, tier: s.tier, value: 0, nights: 0, spend: 0, stays: 0 });
        }
        const bObj = gObj.brandsMap.get(bKey);
        bObj.value += val;
        bObj.nights += Number(s.nights) || 0;
        bObj.spend += convertAmount(s.costCash, s.currency, state.displayCurrency);
        bObj.stays += 1;
      });

      const groups = Array.from(byGroup.values())
        .map(g => ({
          group: g.group,
          color: g.color,
          value: g.value,
          nights: g.nights,
          spend: g.spend,
          stays: g.stays,
          adr: g.nights > 0 ? g.spend / g.nights : 0,
          share: grandTotal > 0 ? g.value / grandTotal : 0,
          brands: Array.from(g.brandsMap.values())
            .sort((a, b) => b.value - a.value)
            .map(b => Object.assign(b, { share: grandTotal > 0 ? b.value / grandTotal : 0 }))
        }))
        .sort((a, b) => b.value - a.value);

      return { grandTotal, groups };
    }

    function computeSankeyData(filtered, mode) {
      const linkMap01 = new Map(), linkMap12 = new Map();
      const col0Totals = new Map(), col1Totals = new Map(), col2Totals = new Map();
      const nodeGroupColor = new Map();

      filtered.forEach(s => {
        const val = getStayMetricValue(s);
        if (val <= 0) return;

        let n0, n1, n2, c0, c1, c2;
        if (mode === 'year-group-city') {
          n0 = getStayYear(s) || '未知年份';
          n1 = s.group || 'Independent & Regional';
          n2 = s.city || 'Unknown';
          c0 = '#8B8378';
          c1 = getGroupColor(n1);
          c2 = getGroupColor(n1);
        } else {
          n0 = s.group || 'Independent & Regional';
          n1 = s.brand || s.hotelName;
          n2 = `${s.paymentMethod || 'Cash'} · ${s.purpose || 'Leisure'}`;
          c0 = getGroupColor(n0);
          c1 = getGroupColor(n0);
          c2 = s.purpose === 'Business' ? '#3B5978' : '#9E7B43';
        }

        col0Totals.set(n0, (col0Totals.get(n0) || 0) + val);
        col1Totals.set(n1, (col1Totals.get(n1) || 0) + val);
        col2Totals.set(n2, (col2Totals.get(n2) || 0) + val);

        if (!nodeGroupColor.has('0:' + n0)) nodeGroupColor.set('0:' + n0, c0);
        if (!nodeGroupColor.has('1:' + n1)) nodeGroupColor.set('1:' + n1, c1);
        if (!nodeGroupColor.has('2:' + n2)) nodeGroupColor.set('2:' + n2, c2);

        const k01 = `${n0}|||${n1}`;
        linkMap01.set(k01, (linkMap01.get(k01) || 0) + val);
        const k12 = `${n1}|||${n2}`;
        linkMap12.set(k12, (linkMap12.get(k12) || 0) + val);
      });

      const makeNodes = (map, colIdx, filterKey) =>
        Array.from(map.entries())
          .sort((a, b) => (colIdx === 0 && mode === 'year-group-city' ? a[0].localeCompare(b[0]) : b[1] - a[1]))
          .map(([name, value]) => ({ id: `${colIdx}:${name}`, col: colIdx, name, value, color: nodeGroupColor.get(`${colIdx}:${name}`) || '#78736B', filterKey }));

      const fk = mode === 'year-group-city' ? ['year', 'group', 'city'] : ['group', null, null];
      const cols = [makeNodes(col0Totals, 0, fk[0]), makeNodes(col1Totals, 1, fk[1]), makeNodes(col2Totals, 2, fk[2])];

      const links = [];
      linkMap01.forEach((value, k) => {
        const [a, b] = k.split('|||');
        links.push({ source: `0:${a}`, target: `1:${b}`, value, color: nodeGroupColor.get(`1:${b}`) || nodeGroupColor.get(`0:${a}`) });
      });
      linkMap12.forEach((value, k) => {
        const [a, b] = k.split('|||');
        links.push({ source: `1:${a}`, target: `2:${b}`, value, color: nodeGroupColor.get(`1:${a}`) || '#78736B' });
      });

      return {
        cols,
        links,
        headers: mode === 'year-group-city' ? ['年份 Year', '集团 Group', '城市 City'] : ['集团 Group', '品牌 Brand', '支付 · 目的']
      };
    }

    function computeMonthlySeries(filtered, mode) {
      const groupsPresent = Array.from(new Set(filtered.map(s => s.group || 'Independent & Regional')));
      const buckets = new Map();

      if (mode === 'seasonal') {
        for (let m = 1; m <= 12; m++) {
          const key = String(m).padStart(2, '0');
          buckets.set(key, { key, label: `${m}月`, total: 0, byGroup: {} });
        }
        filtered.forEach(s => {
          const d = parseISODateLocal(s.checkInDate);
          if (!d) return;
          const b = buckets.get(String(d.getMonth() + 1).padStart(2, '0'));
          const v = getStayMetricValue(s);
          const g = s.group || 'Independent & Regional';
          b.total += v;
          b.byGroup[g] = (b.byGroup[g] || 0) + v;
        });
      } else {
        filtered.forEach(s => {
          const d = parseISODateLocal(s.checkInDate);
          if (!d) return;
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          if (!buckets.has(key)) {
            buckets.set(key, { key, label: `${String(d.getFullYear()).slice(-2)}/${String(d.getMonth() + 1).padStart(2, '0')}`, total: 0, byGroup: {} });
          }
          const b = buckets.get(key);
          const v = getStayMetricValue(s);
          const g = s.group || 'Independent & Regional';
          b.total += v;
          b.byGroup[g] = (b.byGroup[g] || 0) + v;
        });
      }

      return { items: Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key)), groups: groupsPresent };
    }

    function computeNightByNightData(filtered) {
      const byDate = new Map();
      let weekdayNights = 0, weekendNights = 0, leisureVal = 0, businessVal = 0;
      const paymentCounts = new Map();

      filtered.forEach(s => {
        const val = getStayMetricValue(s);
        if (s.purpose === 'Business') businessVal += val;
        else leisureVal += val;

        const pm = s.paymentMethod || 'Cash';
        paymentCounts.set(pm, (paymentCounts.get(pm) || 0) + val);

        const start = parseISODateLocal(s.checkInDate);
        const n = Math.max(1, Number(s.nights) || 1);
        if (!start) return;
        const nightlyRate = convertAmount(s.costCash, s.currency, state.displayCurrency) / n;

        for (let i = 0; i < n; i++) {
          const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const dow = dt.getDay();
          if (dow === 5 || dow === 6) weekendNights += 1;
          else weekdayNights += 1;

          const iso = formatISODateLocal(dt);
          if (!byDate.has(iso)) byDate.set(iso, []);
          byDate.get(iso).push({ stay: s, nightlyRate, nightIndex: i + 1, totalNights: n });
        }
      });

      const payments = Array.from(paymentCounts.entries()).map(([method, value]) => ({ method, value })).sort((a, b) => b.value - a.value);
      return { byDate, weekdayNights, weekendNights, leisureVal, businessVal, payments };
    }

    function computeTopHotels(filtered) {
      const map = new Map();
      filtered.forEach(s => {
        if (!map.has(s.hotelName)) {
          map.set(s.hotelName, { hotelName: s.hotelName, brand: s.brand, brandId: s.brandId, group: s.group, tier: s.tier, city: s.city, country: s.country, nights: 0, spend: 0, stays: 0, metricValue: 0, latestStayId: s.id, latestDate: s.checkInDate });
        }
        const h = map.get(s.hotelName);
        h.nights += Number(s.nights) || 0;
        h.spend += convertAmount(s.costCash, s.currency, state.displayCurrency);
        h.stays += 1;
        h.metricValue += getStayMetricValue(s);
        if (s.checkInDate > h.latestDate) {
          h.latestDate = s.checkInDate;
          h.latestStayId = s.id;
        }
      });
      return Array.from(map.values()).sort((a, b) => b.metricValue - a.metricValue || b.spend - a.spend);
    }

    function computeBrandPassport() {
      const stayStatsByBrandId = new Map();
      const staysByHotelLower = new Map();
      const wishBrandIds = new Set();
      const wishHotelLower = new Set();

      state.stays.forEach(s => {
        const hLow = (s.hotelName || '').trim().toLowerCase();
        if (hLow) {
          if (!staysByHotelLower.has(hLow)) staysByHotelLower.set(hLow, { stays: 0, nights: 0, spend: 0, latestStayId: s.id });
          const hs = staysByHotelLower.get(hLow);
          hs.stays += 1;
          hs.nights += Number(s.nights) || 0;
          hs.spend += convertAmount(s.costCash, s.currency, state.displayCurrency);
        }

        const resolved = resolveBrand(s.brandId, s.brand);
        const bid = resolved ? resolved.id : s.brandId;
        if (!bid) return;
        if (!stayStatsByBrandId.has(bid)) stayStatsByBrandId.set(bid, { stays: 0, nights: 0, spend: 0, hotels: new Set() });
        const st = stayStatsByBrandId.get(bid);
        st.stays += 1;
        st.nights += Number(s.nights) || 0;
        st.spend += convertAmount(s.costCash, s.currency, state.displayCurrency);
        st.hotels.add(s.hotelName);
      });

      state.wishlist.forEach(w => {
        const resolved = resolveBrand(w.brandId, w.brand);
        if (resolved) wishBrandIds.add(resolved.id);
        if (w.hotelName) wishHotelLower.add(w.hotelName.trim().toLowerCase());
      });

      const manualBrandSet = new Set(state.manualLitBrands);
      const manualFanSet = new Set(state.manualLitFans);
      const manualPropSet = new Set(state.manualLitProperties);
      const tierOrder = (brandMatrix._meta && brandMatrix._meta.tiers) || [];
      const tierLabelsZh = (brandMatrix._meta && brandMatrix._meta.tierLabelsZh) || {};

      // Precompute MO 47 properties
      const stayedMOs = new Map();
      state.stays.forEach(s => {
        if (s.group === 'Mandarin Oriental' || (s.brand || '').toLowerCase().includes('mandarin oriental')) {
          const entry = global.ArchiveIcons.findMOFanEntry(s.hotelName, moFanRegistry);
          if (entry) {
            if (!stayedMOs.has(entry.id)) stayedMOs.set(entry.id, { stays: 0, nights: 0, latestStayId: s.id });
            const info = stayedMOs.get(entry.id);
            info.stays += 1;
            info.nights += Number(s.nights) || 0;
          }
        }
      });

      const moFans = (moFanRegistry.properties || []).map(p => {
        const st = stayedMOs.get(p.id) || null;
        const isManual = manualFanSet.has(p.id);
        const inWishlist = wishHotelLower.has(p.hotelName.toLowerCase());
        return Object.assign({}, p, {
          isLit: Boolean(st) || isManual,
          isManualOnly: !st && isManual,
          inWishlist,
          stays: st ? st.stays : 0,
          nights: st ? st.nights : 0,
          latestStayId: st ? st.latestStayId : null
        });
      });

      const moRegionOrder = (moFanRegistry._meta && moFanRegistry._meta.regions) || ['Greater China', 'Asia-Pacific', 'Europe', 'Middle East & Africa', 'The Americas'];
      const moRegions = moRegionOrder.map(reg => {
        const items = moFans.filter(f => f.region === reg);
        return { region: reg, regionZh: REGION_ZH[reg] || reg, properties: items, litCount: items.filter(x => x.isLit).length, totalCount: items.length };
      }).filter(r => r.totalCount > 0);

      let totalBrandsOnly = 0, totalBrandsLit = 0;
      let totalPropertiesOnly = 0, totalPropertiesLit = 0;

      const groups = (brandMatrix.groups || []).map(g => {
        const activeColor = getGroupColor(g.id);

        if (g.matrixMode === 'mo-properties-47') {
          const litCount = moFans.filter(f => f.isLit).length;
          const totalCount = moFans.length;
          totalPropertiesOnly += totalCount;
          totalPropertiesLit += litCount;
          return Object.assign({}, g, {
            activeColor,
            unitLabel: '家门店折扇',
            moFans,
            moRegions,
            litCount,
            totalCount,
            pct: totalCount > 0 ? Math.round((litCount / totalCount) * 100) : 0
          });
        }

        if (g.matrixMode === 'property-collection') {
          const enrichedProps = (g.properties || []).map(p => {
            const pLow = p.name.toLowerCase();
            const st = staysByHotelLower.get(pLow) || null;
            const isManual = manualPropSet.has(p.id);
            const inWishlist = wishHotelLower.has(pLow);
            return Object.assign({}, p, {
              groupId: g.id,
              groupColor: activeColor,
              brandIcon: g.brandIcon,
              isLit: Boolean(st) || isManual,
              isManualOnly: !st && isManual,
              inWishlist,
              stays: st ? st.stays : 0,
              nights: st ? st.nights : 0,
              latestStayId: st ? st.latestStayId : null
            });
          });

          const regionMap = new Map();
          enrichedProps.forEach(p => {
            const reg = p.region || 'Global';
            if (!regionMap.has(reg)) regionMap.set(reg, []);
            regionMap.get(reg).push(p);
          });
          const regions = Array.from(regionMap.entries()).map(([reg, list]) => ({
            region: reg,
            regionZh: REGION_ZH[reg] || reg,
            properties: list,
            litCount: list.filter(x => x.isLit).length,
            totalCount: list.length
          }));

          const litCount = enrichedProps.filter(x => x.isLit).length;
          const totalCount = enrichedProps.length;
          totalPropertiesOnly += totalCount;
          totalPropertiesLit += litCount;
          return Object.assign({}, g, {
            activeColor,
            unitLabel: '家门店',
            properties: enrichedProps,
            regions,
            litCount,
            totalCount,
            pct: totalCount > 0 ? Math.round((litCount / totalCount) * 100) : 0
          });
        }

        // Standard Tier-Layered Brand Group (Marriott, Hilton, IHG, Hyatt, Accor, GHA 61)
        let litCount = 0;
        const enrichedBrands = (g.brands || []).map(b => {
          const stats = stayStatsByBrandId.get(b.id) || null;
          const isManual = manualBrandSet.has(b.id);
          const isLit = Boolean(stats) || isManual;
          if (isLit) litCount += 1;
          return Object.assign({}, b, {
            groupId: g.id,
            groupColor: activeColor,
            isLit,
            isManualOnly: !stats && isManual,
            inWishlist: wishBrandIds.has(b.id),
            stays: stats ? stats.stays : 0,
            nights: stats ? stats.nights : 0,
            spend: stats ? stats.spend : 0,
            hotels: stats ? Array.from(stats.hotels) : []
          });
        });

        // Stratify brands strictly by Tier order!
        const tierBands = [];
        tierOrder.forEach(tName => {
          const list = enrichedBrands.filter(b => b.tier === tName);
          if (list.length) {
            tierBands.push({
              tier: tName,
              tierLabelZh: tierLabelsZh[tName] || tName,
              brands: list,
              litCount: list.filter(x => x.isLit).length,
              totalCount: list.length
            });
          }
        });
        // Catch any tier outside tierOrder just in case
        const extra = enrichedBrands.filter(b => !tierOrder.includes(b.tier));
        if (extra.length) {
          tierBands.push({ tier: 'Other', tierLabelZh: '其他 · Other', brands: extra, litCount: extra.filter(x => x.isLit).length, totalCount: extra.length });
        }

        totalBrandsOnly += enrichedBrands.length;
        totalBrandsLit += litCount;
        return Object.assign({}, g, {
          activeColor,
          unitLabel: '个品牌',
          brands: enrichedBrands,
          tierBands,
          litCount,
          totalCount: enrichedBrands.length,
          pct: enrichedBrands.length > 0 ? Math.round((litCount / enrichedBrands.length) * 100) : 0
        });
      });

      return {
        groups,
        totalBrandsOnly,
        totalBrandsLit,
        totalPropertiesOnly,
        totalPropertiesLit,
        totalItems: totalBrandsOnly + totalPropertiesOnly,
        totalLit: totalBrandsLit + totalPropertiesLit,
        moFans,
        moFansLitCount: moFans.filter(f => f.isLit).length
      };
    }

    /* ---------- Mutations ---------- */

    function updateStay(id, patch) {
      const idx = state.stays.findIndex(s => s.id === id);
      if (idx === -1) return;
      const prev = state.stays[idx];
      const next = Object.assign({}, prev, patch);
      if ('tier' in patch && patch.tier !== prev.tier) next.tierSource = 'manual';
      if ('brand' in patch) {
        const resolved = resolveBrand(null, patch.brand);
        next.brandId = resolved ? resolved.id : next.brandId;
      }
      if (('costCash' in patch || 'costPoints' in patch || 'costFreeNights' in patch) && !('paymentMethod' in patch)) {
        next.paymentMethod = inferPaymentMethod(next.costCash, next.costPoints, next.costFreeNights);
      }
      state.stays[idx] = next;
      commitMutation(`update stay ${next.hotelName || id}`);
    }

    function addStay(record, opts) {
      const resolved = resolveBrand(null, record.brand);
      const id = 'stay-' + Date.now().toString(36);
      const newRec = Object.assign({
        id, confirmationNumber: '', hotelName: 'New Hotel', brand: '', brandId: resolved ? resolved.id : null,
        originalChain: record.group || 'Independent & Regional',
        group: record.group || (resolved ? resolved.groupId : 'Independent & Regional'),
        tier: record.tier || (resolved ? resolved.tier : 'Upscale'), tierSource: 'manual',
        city: '', country: '', checkInDate: getTodayISO(), checkOutDate: getTodayISO(),
        checkInTime: '15:00', checkOutTime: '12:00', nights: 1, roomNumber: '', roomType: 'King', roomView: 'City View',
        purpose: 'Leisure', loyaltyProgram: '', loyaltyLevel: '', costCash: 0, currency: 'CNY',
        costPoints: 0, costFreeNights: 0, pointsNights: 0, paymentMethod: 'Cash',
        overallRating: 0, roomsRating: 0, serviceRating: 0, locationRating: 0, foodRating: 0, notes: '',
        basePointsEarned: 0, bonusPointsEarned: 0, extraPointsEarned: 0, qualifyingNights: 0, qualifyingSpend: 0, qualifyingSpendCurrency: '', perks: ''
      }, record, { id });
      newRec.paymentMethod = record.paymentMethod || inferPaymentMethod(newRec.costCash, newRec.costPoints, newRec.costFreeNights);
      state.stays.unshift(newRec);
      if (!opts || !opts.silentMutation) {
        commitMutation(`add stay ${newRec.hotelName || id}`);
      }
      return newRec;
    }

    function deleteStay(id) {
      const target = state.stays.find(s => s.id === id);
      state.stays = state.stays.filter(s => s.id !== id);
      commitMutation(`delete stay ${(target && target.hotelName) || id}`);
    }

    function convertWishlistToStay(wishId) {
      const w = state.wishlist.find(x => x.id === wishId);
      if (!w) return null;
      const copy = deepClone(w);
      copy.checkInDate = getTodayISO();
      const dOut = new Date();
      dOut.setDate(dOut.getDate() + 1);
      copy.checkOutDate = formatISODateLocal(dOut);
      copy.nights = 1;
      const added = addStay(copy, { silentMutation: true });
      if (state.awards[w.hotelName]) state.awards[w.hotelName].status = 'stayed';
      state.wishlist = state.wishlist.filter(x => x.id !== wishId);
      commitMutation(`convert wishlist ${w.hotelName || wishId} to stay`);
      return added;
    }

    function updateAward(hotelName, patch) {
      const existing = state.awards[hotelName] || {
        status: state.stays.some(s => s.hotelName === hotelName) ? 'stayed' : 'wishlist',
        city: '', country: '', group: '', brand: '',
        michelinKeys: null, michelinNote: '', worlds50BestRank: null, worlds50BestYear: null,
        forbesRating: null, forbesNote: '', verificationStatus: 'verified', verifiedYear: new Date().getFullYear()
      };
      state.awards[hotelName] = Object.assign({}, existing, patch);
      commitMutation(`update award ${hotelName}`);
    }

    function setCustomIcon(type, key, urlOrDataUrl) {
      if (!state.customIcons[type]) state.customIcons[type] = {};
      if (urlOrDataUrl) state.customIcons[type][key] = urlOrDataUrl;
      else delete state.customIcons[type][key];
      commitMutation(`${urlOrDataUrl ? 'update' : 'reset'} custom icon ${key}`);
    }

    function toggleManualBrandStamp(brandId) {
      const idx = state.manualLitBrands.indexOf(brandId);
      if (idx >= 0) state.manualLitBrands.splice(idx, 1);
      else state.manualLitBrands.push(brandId);
      commitMutation(`toggle brand stamp ${brandId}`);
    }

    function toggleManualFanStamp(fanId) {
      const idx = state.manualLitFans.indexOf(fanId);
      if (idx >= 0) state.manualLitFans.splice(idx, 1);
      else state.manualLitFans.push(fanId);
      commitMutation(`toggle fan stamp ${fanId}`);
    }

    function toggleManualPropertyStamp(propId) {
      const idx = state.manualLitProperties.indexOf(propId);
      if (idx >= 0) state.manualLitProperties.splice(idx, 1);
      else state.manualLitProperties.push(propId);
      commitMutation(`toggle property stamp ${propId}`);
    }

    function setTheme(theme) {
      state.theme = theme;
      document.documentElement.setAttribute('data-theme', theme);
      persist();
      notify();
    }

    function setDisplayCurrency(curr) {
      state.displayCurrency = curr;
      persist();
      notify();
    }

    function resetAllLocalData() {
      try { global.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      state.stays = deepClone(seed.staysData.stays || []);
      state.wishlist = deepClone(seed.staysData.wishlist || []);
      state.awards = deepClone((seed.awardsRegistry && seed.awardsRegistry.hotels) || {});
      state.customIcons = { brands: {}, brandFull: {}, moFans: {} };
      state.manualLitBrands = [];
      state.manualLitFans = [];
      state.manualLitProperties = [];
      resetFilters();
      commitMutation('reset archive to Stays.xlsx seed');
    }

    /* ---------- CSV & JSON I/O ---------- */

    const CSV_COLUMNS = [
      'id', 'hotelName', 'brand', 'group', 'originalChain', 'tier', 'city', 'country',
      'checkInDate', 'checkOutDate', 'checkInTime', 'checkOutTime', 'nights',
      'costCash', 'currency', 'costPoints', 'costFreeNights', 'paymentMethod',
      'purpose', 'roomNumber', 'roomType', 'roomView', 'loyaltyProgram', 'loyaltyLevel',
      'overallRating', 'roomsRating', 'serviceRating', 'locationRating', 'foodRating',
      'basePointsEarned', 'bonusPointsEarned', 'extraPointsEarned', 'notes', 'perks'
    ];

    function csvEscape(v) {
      const s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }

    function exportStaysCSV() {
      const lines = [CSV_COLUMNS.join(',')];
      state.stays.forEach(s => lines.push(CSV_COLUMNS.map(col => csvEscape(s[col])).join(',')));
      return '\uFEFF' + lines.join('\r\n');
    }

    function parseCSV(text) {
      const clean = text.replace(/^\uFEFF/, '');
      const rows = [];
      let row = [], cell = '', inQuotes = false;
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i], next = clean[i + 1];
        if (inQuotes) {
          if (ch === '"' && next === '"') { cell += '"'; i++; }
          else if (ch === '"') inQuotes = false;
          else cell += ch;
        } else {
          if (ch === '"') inQuotes = true;
          else if (ch === ',') { row.push(cell); cell = ''; }
          else if (ch === '\r' && next === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
          else if (ch === '\n' || ch === '\r') { row.push(cell); rows.push(row); row = []; cell = ''; }
          else cell += ch;
        }
      }
      if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
      return rows.filter(r => r.some(c => c.trim() !== ''));
    }

    function normalizeDateInput(str) {
      if (!str) return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
      const m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : str;
    }

    function importCSVText(csvText, mode) {
      const rows = parseCSV(csvText);
      if (rows.length < 2) throw new Error('CSV 文件为空或缺少数据行');
      const headers = rows[0].map(h => h.trim());
      const pick = (obj, keys) => { for (const k of keys) { if (obj[k] !== undefined && obj[k] !== '') return obj[k]; } return ''; };

      const parsed = [];
      rows.slice(1).forEach((r, idx) => {
        const obj = {};
        headers.forEach((h, i) => { obj[h] = (r[i] || '').trim(); });
        const hotelName = pick(obj, ['hotelName', 'Hotel Name', '酒店名称']);
        if (!hotelName) return;
        const brand = pick(obj, ['brand', 'Hotel Brand', '品牌']);
        const chainRaw = pick(obj, ['group', 'Hotel Chain', 'originalChain', '集团']);
        const resolved = resolveBrand(null, brand);
        const group = groupMap[chainRaw] ? chainRaw : (resolved ? resolved.groupId : (chainRaw || 'Independent & Regional'));
        const costCash = Number(pick(obj, ['costCash', 'Cost in Cash', '现金花费'])) || 0;
        const costPoints = Number(pick(obj, ['costPoints', 'Cost in Points', '积分花费'])) || 0;
        const costFreeNights = Number(pick(obj, ['costFreeNights', 'Cost in Free Nights', '房券'])) || 0;
        const purposeRaw = pick(obj, ['purpose', 'Stay Type', '入住目的']) || 'Leisure';

        parsed.push({
          id: pick(obj, ['id']) || `csv-${Date.now().toString(36)}-${idx}`,
          confirmationNumber: pick(obj, ['confirmationNumber', 'Confirmation Number']),
          hotelName, brand, brandId: resolved ? resolved.id : null,
          originalChain: pick(obj, ['originalChain', 'Hotel Chain']) || group,
          group: groupMap[group] ? group : 'Independent & Regional',
          tier: pick(obj, ['tier', '档次']) || (resolved ? resolved.tier : 'Upscale'),
          tierSource: pick(obj, ['tier', '档次']) ? 'manual' : (resolved ? 'matrix' : 'inferred'),
          city: pick(obj, ['city', 'City', '城市']),
          country: pick(obj, ['country', 'Country / Region', '国家']),
          checkInDate: normalizeDateInput(pick(obj, ['checkInDate', 'Check-in Date', '入住日期'])),
          checkOutDate: normalizeDateInput(pick(obj, ['checkOutDate', 'Check-out Date', '退房日期'])),
          checkInTime: pick(obj, ['checkInTime', 'Check-in Time']) || '15:00',
          checkOutTime: pick(obj, ['checkOutTime', 'Check-out Time']) || '12:00',
          nights: Math.max(1, Number(pick(obj, ['nights', 'Nights', '晚数'])) || 1),
          roomNumber: pick(obj, ['roomNumber', 'Room Number']),
          roomType: pick(obj, ['roomType', 'Room Type']) || 'King',
          roomView: pick(obj, ['roomView', 'Room View']) || 'City View',
          purpose: purposeRaw.toLowerCase() === 'business' || purposeRaw === '商务' ? 'Business' : 'Leisure',
          loyaltyProgram: pick(obj, ['loyaltyProgram', 'Loyalty Program']),
          loyaltyLevel: pick(obj, ['loyaltyLevel', 'Loyalty Program Level']),
          costCash, currency: pick(obj, ['currency', 'Currency', '币种']) || 'CNY',
          costPoints, costFreeNights, pointsNights: Number(pick(obj, ['pointsNights', 'Points Nights'])) || 0,
          paymentMethod: pick(obj, ['paymentMethod', '支付方式']) || inferPaymentMethod(costCash, costPoints, costFreeNights),
          overallRating: Number(pick(obj, ['overallRating', 'Overall Rating'])) || 0,
          roomsRating: Number(pick(obj, ['roomsRating', 'Rooms Ratings'])) || 0,
          serviceRating: Number(pick(obj, ['serviceRating', 'Service Ratings'])) || 0,
          locationRating: Number(pick(obj, ['locationRating', 'Location Ratings'])) || 0,
          foodRating: Number(pick(obj, ['foodRating', 'Food Ratings'])) || 0,
          notes: pick(obj, ['notes', 'Notes', '备注']),
          basePointsEarned: Number(pick(obj, ['basePointsEarned', 'Base Points Earned'])) || 0,
          bonusPointsEarned: Number(pick(obj, ['bonusPointsEarned', 'Bonus Points Earned'])) || 0,
          extraPointsEarned: Number(pick(obj, ['extraPointsEarned', 'Extra Points Earned'])) || 0,
          qualifyingNights: Number(pick(obj, ['qualifyingNights', 'Qualifying Nights'])) || 0,
          qualifyingSpend: Number(pick(obj, ['qualifyingSpend', 'Qualifying Spend'])) || 0,
          qualifyingSpendCurrency: pick(obj, ['qualifyingSpendCurrency', 'Qualifying Spend Currency']),
          perks: pick(obj, ['perks', 'Perks'])
        });
      });

      if (!parsed.length) throw new Error('未能识别出有效的入住记录，请检查表头字段');
      state.stays = mode === 'replace' ? parsed : parsed.concat(state.stays);
      commitMutation(`import ${parsed.length} stays via CSV (${mode})`);
      return parsed.length;
    }

    function exportArchiveJSON() {
      return JSON.stringify({
        exportedAt: new Date().toISOString(),
        version: '2.0.0',
        stays: state.stays,
        wishlist: state.wishlist,
        awards: state.awards,
        customIcons: state.customIcons,
        manualLitBrands: state.manualLitBrands,
        manualLitFans: state.manualLitFans,
        manualLitProperties: state.manualLitProperties
      }, null, 2);
    }

    function exportAwardsRegistryJSON() {
      return JSON.stringify({ _meta: (seed.awardsRegistry && seed.awardsRegistry._meta) || { version: '1.0.0' }, hotels: state.awards }, null, 2);
    }

    function importJSONText(jsonText) {
      const data = JSON.parse(jsonText);
      let importedCount = 0;
      if (Array.isArray(data)) {
        state.stays = data;
        importedCount = data.length;
      } else if (data && typeof data === 'object') {
        if (Array.isArray(data.stays)) { state.stays = data.stays; importedCount = data.stays.length; }
        if (Array.isArray(data.wishlist)) state.wishlist = data.wishlist;
        if (data.awards && typeof data.awards === 'object') state.awards = data.awards;
        if (data.hotels && typeof data.hotels === 'object') { state.awards = Object.assign({}, state.awards, data.hotels); importedCount = Object.keys(data.hotels).length; }
        if (data.customIcons) state.customIcons = Object.assign({ brands: {}, brandFull: {}, moFans: {} }, data.customIcons);
        if (Array.isArray(data.manualLitBrands)) state.manualLitBrands = data.manualLitBrands;
        if (Array.isArray(data.manualLitFans)) state.manualLitFans = data.manualLitFans;
        if (Array.isArray(data.manualLitProperties)) state.manualLitProperties = data.manualLitProperties;
      } else {
        throw new Error('JSON 格式不正确');
      }
      commitMutation('import archive JSON backup');
      return importedCount;
    }

    document.documentElement.setAttribute('data-theme', state.theme);

    return {
      state, brandMatrix, moFanRegistry, dropdownOptions, logoManifest, moFanManifest,
      groupMap, brandById, propertyById,
      subscribe, notify, subscribeMutation, subscribePersistError,
      getSyncMeta, getSyncPayload, markSynced, applyRemoteState,
      getGroupColor, getGroupNameZh, resolveBrand,
      getStayMetricValue, formatMetricValue, formatCurrency, convertAmount,
      getStayYear, getTodayISO, parseISODateLocal, formatISODateLocal,
      getFilterOptions, getFilteredStays, setFilter, toggleFilter, resetFilters,
      computeKPIs, computeGroupHierarchy, computeSankeyData, computeMonthlySeries,
      computeNightByNightData, computeTopHotels, computeBrandPassport,
      updateStay, addStay, deleteStay, convertWishlistToStay, updateAward,
      setCustomIcon, toggleManualBrandStamp, toggleManualFanStamp, toggleManualPropertyStamp,
      setTheme, setDisplayCurrency, resetAllLocalData,
      exportStaysCSV, importCSVText, exportArchiveJSON, exportAwardsRegistryJSON, importJSONText
    };
  }

  global.createArchiveStore = createStore;
})(window);
