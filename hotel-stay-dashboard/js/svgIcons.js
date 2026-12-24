/* ==========================================================================
   Dual-Layer Official Brand Logo System (compactLogo vs fullLogo),
   Mandarin Oriental 47-Property Signature Fan Renderer, Symbolic Vector Fallbacks
   (Zero crude two-letter text initials!) & Authoritative Honor Badges
   ========================================================================== */

(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Minimal Editorial UI Icons (1.5px stroke) ---------- */
  const UI_ICONS = {
    sun: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`,
    moon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    reset: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
    close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    io: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
    upload: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 0-4 4m4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
    image: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>`,
    link: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    compass: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    star: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.82 5.72 6.31.92-4.56 4.45 1.08 6.28L12 16.8l-5.65 2.97 1.08-6.28-4.56-4.45 6.31-.92L12 2.4z"/></svg>`,
    key: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    trophy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`
  };

  /* ---------- Mandarin Oriental 47-Property Fan Lookup & SVG Renderer ---------- */

  function findMOFanEntry(hotelNameOrId, moFanRegistry) {
    if (!moFanRegistry || !moFanRegistry.properties) return null;
    const q = String(hotelNameOrId || '').trim().toLowerCase();
    if (!q) return null;
    const props = moFanRegistry.properties;
    for (const p of props) {
      if (p.id.toLowerCase() === q || p.hotelName.toLowerCase() === q) return p;
      if (p.aliases && p.aliases.some(a => a.toLowerCase() === q)) return p;
    }
    // Specific disambiguated multi-property cities
    for (const p of props) {
      if (q.includes('pudong') && p.id === 'mo-pudong-shanghai') return p;
      if (q.includes('landmark') && p.id === 'mo-landmark-hk') return p;
      if (q.includes('wangfujing') && p.id === 'mo-wangfujing-beijing') return p;
      if (q.includes('qianmen') && p.id === 'mo-qianmen-beijing') return p;
      if (q.includes('mayfair') && p.id === 'mo-mayfair-london') return p;
      if (q.includes('hyde park') && p.id === 'mo-hyde-park-london') return p;
      if (q.includes('lutetia') && p.id === 'mo-lutetia-paris') return p;
      if (q.includes('downtown') && q.includes('dubai') && p.id === 'mo-downtown-dubai') return p;
      if (q.includes('jumeira') && p.id === 'mo-jumeira-dubai') return p;
      if (q.includes(p.city.toLowerCase()) && q.includes('mandarin oriental')) return p;
    }
    return null;
  }

  function renderMOFanArtSVG(entry, isLit, size) {
    const pal = isLit && entry && entry.palette
      ? entry.palette
      : { primary: '#9A9389', secondary: '#C9C3B9', accent: '#B4AEA4', ribs: '#7A746C' };

    const motif = (entry && entry.motif) || 'victoria-pleat';
    const ribCount = 11;
    const cx = 32;
    const cy = 50;
    const rOuter = 27;
    const rInner = 11.5;
    const startDeg = -164;
    const endDeg = -16;

    let blades = '';
    let ribs = '';
    const step = (endDeg - startDeg) / ribCount;
    for (let i = 0; i < ribCount; i++) {
      const a1 = ((startDeg + i * step) * Math.PI) / 180;
      const a2 = ((startDeg + (i + 1) * step) * Math.PI) / 180;
      const aMid = (a1 + a2) / 2;

      const x1o = cx + rOuter * Math.cos(a1);
      const y1o = cy + rOuter * Math.sin(a1);
      const x2o = cx + rOuter * Math.cos(a2);
      const y2o = cy + rOuter * Math.sin(a2);
      const bump = (motif === 'siam-lotus' || motif === 'camellia-bloom') ? 1.8 : 0.7;
      const xMo = cx + (rOuter + bump) * Math.cos(aMid);
      const yMo = cy + (rOuter + bump) * Math.sin(aMid);

      const x1i = cx + rInner * Math.cos(a1);
      const y1i = cy + rInner * Math.sin(a1);
      const x2i = cx + rInner * Math.cos(a2);
      const y2i = cy + rInner * Math.sin(a2);

      const bladeFill = isLit
        ? (i % 2 === 0 ? pal.primary : (motif === 'mayfair-couture' || motif === 'peranakan-tile' ? pal.secondary : pal.primary))
        : 'none';
      const bladeOpacity = isLit ? (i % 2 === 0 ? 0.94 : 0.76) : 1;

      blades += `<path d="M ${x1i.toFixed(1)} ${y1i.toFixed(1)} L ${x1o.toFixed(1)} ${y1o.toFixed(1)} Q ${xMo.toFixed(1)} ${yMo.toFixed(1)} ${x2o.toFixed(1)} ${y2o.toFixed(1)} L ${x2i.toFixed(1)} ${y2i.toFixed(1)} Z" fill="${bladeFill}" fill-opacity="${bladeOpacity}" stroke="${isLit ? pal.ribs : '#9C958B'}" stroke-width="${isLit ? 0.55 : 0.75}" />`;
      ribs += `<line x1="${cx}" y1="${cy}" x2="${x1i.toFixed(1)}" y2="${y1i.toFixed(1)}" stroke="${isLit ? pal.ribs : '#9C958B'}" stroke-width="0.85" stroke-linecap="round" />`;
    }
    const aEnd = (endDeg * Math.PI) / 180;
    const aStart = (startDeg * Math.PI) / 180;
    ribs += `<line x1="${cx}" y1="${cy}" x2="${(cx + rOuter * Math.cos(aEnd)).toFixed(1)}" y2="${(cy + rOuter * Math.sin(aEnd)).toFixed(1)}" stroke="${isLit ? pal.ribs : '#8F887E'}" stroke-width="1.25" stroke-linecap="round" />`;
    ribs += `<line x1="${cx}" y1="${cy}" x2="${(cx + rOuter * Math.cos(aStart)).toFixed(1)}" y2="${(cy + rOuter * Math.sin(aStart)).toFixed(1)}" stroke="${isLit ? pal.ribs : '#8F887E'}" stroke-width="1.25" stroke-linecap="round" />`;

    let motifOverlay = '';
    if (isLit) {
      if (motif === 'victoria-pleat') {
        motifOverlay = `<path d="M 11 40 A 22 22 0 0 1 53 40" fill="none" stroke="${pal.accent}" stroke-width="1.6" stroke-dasharray="3 1.5"/><path d="M 16 42.5 A 17 17 0 0 1 48 42.5" fill="none" stroke="${pal.accent}" stroke-width="0.9"/><circle cx="32" cy="28" r="2.6" fill="${pal.accent}"/>`;
      } else if (motif === 'canton-filigree') {
        motifOverlay = `<path d="M 10.5 39.5 A 22.5 22.5 0 0 1 53.5 39.5" fill="none" stroke="${pal.secondary}" stroke-width="1.7"/><path d="M 17 42 A 16 16 0 0 1 47 42" fill="none" stroke="${pal.accent}" stroke-width="1.1" stroke-dasharray="2 2"/><polygon points="32,24 35.5,29.5 32,35 28.5,29.5" fill="${pal.secondary}" fill-opacity="0.9"/><circle cx="22" cy="31.5" r="1.6" fill="${pal.accent}"/><circle cx="42" cy="31.5" r="1.6" fill="${pal.accent}"/>`;
      } else if (motif === 'siam-lotus') {
        motifOverlay = `<path d="M 12 40 A 21 21 0 0 1 52 40" fill="none" stroke="${pal.secondary}" stroke-width="2"/><path d="M 27 32 Q 32 22 37 32 Q 32 35 27 32 Z" fill="${pal.secondary}"/><path d="M 19 36 Q 23 28 27 35" fill="none" stroke="${pal.accent}" stroke-width="1.3"/><path d="M 45 36 Q 41 28 37 35" fill="none" stroke="${pal.accent}" stroke-width="1.3"/>`;
      } else if (motif === 'edo-wave') {
        motifOverlay = `<path d="M 16 37 Q 21 31 26 37 Q 32 30 38 37 Q 43 31 48 37" fill="none" stroke="${pal.accent}" stroke-width="1.5"/><path d="M 19 32 Q 25 26 32 32 Q 39 26 45 32" fill="none" stroke="${pal.secondary}" stroke-width="1.3"/><circle cx="32" cy="27" r="2.2" fill="${pal.secondary}"/>`;
      } else if (motif === 'spring-botanical') {
        motifOverlay = `<path d="M 32 38 C 30 32 26 28 22 26" fill="none" stroke="${pal.secondary}" stroke-width="1.2"/><path d="M 32 38 C 34 32 38 28 42 26" fill="none" stroke="${pal.secondary}" stroke-width="1.2"/><path d="M 32 38 L 32 24" fill="none" stroke="${pal.secondary}" stroke-width="1.2"/><ellipse cx="22" cy="26" rx="2.6" ry="1.4" transform="rotate(-25 22 26)" fill="${pal.accent}"/><ellipse cx="42" cy="26" rx="2.6" ry="1.4" transform="rotate(25 42 26)" fill="${pal.accent}"/><ellipse cx="32" cy="24" rx="1.8" ry="3.2" fill="${pal.secondary}"/>`;
      } else if (motif === 'hutong-lattice') {
        motifOverlay = `<path d="M 12 39 A 21 21 0 0 1 52 39" fill="none" stroke="${pal.secondary}" stroke-width="1.6"/><rect x="28.5" y="26.5" width="7" height="7" fill="none" stroke="${pal.secondary}" stroke-width="1.2" transform="rotate(45 32 30)"/><circle cx="21" cy="33" r="1.8" fill="none" stroke="${pal.secondary}" stroke-width="1.1"/><circle cx="43" cy="33" r="1.8" fill="none" stroke="${pal.secondary}" stroke-width="1.1"/>`;
      } else if (motif === 'edwardian-crown') {
        motifOverlay = `<path d="M 12 40 A 21 21 0 0 1 52 40" fill="none" stroke="${pal.secondary}" stroke-width="1.8"/><path d="M 27 33 L 29 27 L 32 30 L 35 27 L 37 33 Z" fill="${pal.secondary}"/>`;
      } else if (motif === 'mayfair-couture') {
        motifOverlay = `<path d="M 13 38 L 19 32 L 25 36 L 32 26 L 39 36 L 45 32 L 51 38" fill="none" stroke="${pal.secondary}" stroke-width="1.4"/><circle cx="32" cy="26" r="1.8" fill="${pal.accent}"/>`;
      } else if (motif === 'peranakan-tile') {
        motifOverlay = `<polygon points="32,25 35,29 32,33 29,29" fill="${pal.accent}"/><polygon points="22,30 24.5,33 22,36 19.5,33" fill="${pal.secondary}"/><polygon points="42,30 44.5,33 42,36 39.5,33" fill="${pal.secondary}"/>`;
      } else if (motif === 'camellia-bloom') {
        motifOverlay = `<circle cx="32" cy="29.5" r="3.4" fill="${pal.secondary}"/><circle cx="32" cy="29.5" r="1.5" fill="${pal.accent}"/><circle cx="23" cy="33" r="2" fill="${pal.accent}" fill-opacity="0.85"/><circle cx="41" cy="33" r="2" fill="${pal.accent}" fill-opacity="0.85"/>`;
      } else {
        motifOverlay = `<path d="M 11 39 A 22 22 0 0 1 53 39" fill="none" stroke="${pal.secondary}" stroke-width="1.4"/><path d="M 18 41 A 15 15 0 0 1 46 41" fill="none" stroke="${pal.accent}" stroke-width="1.2"/><line x1="32" y1="36" x2="32" y2="24" stroke="${pal.secondary}" stroke-width="1.5"/><line x1="27" y1="36" x2="23" y2="26.5" stroke="${pal.secondary}" stroke-width="1.1"/><line x1="37" y1="36" x2="41" y2="26.5" stroke="${pal.secondary}" stroke-width="1.1"/>`;
      }
    }

    const title = entry ? `${entry.hotelName} · ${entry.fanTitle}` : 'Mandarin Oriental Signature Fan';
    return `<svg viewBox="0 0 64 60" width="${size}" height="${size}" role="img" aria-label="${esc(title)}" class="logo-svg-inner">
      <title>${esc(title)}</title>
      <g>${blades}${ribs}${motifOverlay}</g>
      <circle cx="${cx}" cy="${cy}" r="3.1" fill="${isLit ? pal.secondary : 'none'}" stroke="${isLit ? pal.ribs : '#9C958B'}" stroke-width="1.15"/>
      <circle cx="${cx}" cy="${cy}" r="1.1" fill="${isLit ? pal.ribs : '#9C958B'}"/>
    </svg>`;
  }

  function renderMOFanSVG(entry, options) {
    const opts = options || {};
    const size = opts.size || 40;
    const isLit = opts.isLit !== false;
    const variant = opts.variant || 'compact';
    const customUrl = opts.customUrl || null;
    const localManifestPath = opts.localManifestPath || null;

    const imgSrc = customUrl || localManifestPath || (entry && entry.useLocalAsset && entry.localAssetPath) || null;
    const fallbackSvg = renderMOFanArtSVG(entry, isLit, variant === 'full' ? Math.max(size, 64) : size - 6);
    const title = entry ? `${entry.hotelName} · ${entry.fanTitle}` : 'Mandarin Oriental Signature Fan';

    if (variant === 'full') {
      if (imgSrc) {
        return `<div class="logo-full-stage" title="${esc(title)}">
          <img src="${esc(imgSrc)}" alt="${esc(title)}" class="logo-img-full" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
          <span class="logo-fallback-slot" style="display:none;">${fallbackSvg}</span>
        </div>`;
      }
      return `<div class="logo-full-stage" title="${esc(title)}">${fallbackSvg}</div>`;
    }

    const cls = `logo-box ${isLit ? 'is-lit' : 'is-unlit'}`;
    if (imgSrc) {
      return `<span class="${cls}" style="width:${size}px;height:${size}px;" title="${esc(title)}">
        <img src="${esc(imgSrc)}" alt="${esc(title)}" class="logo-img-contain" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
        <span class="logo-fallback-slot" style="display:none;">${fallbackSvg}</span>
      </span>`;
    }
    return `<span class="${cls}" style="width:${size}px;height:${size}px;" title="${esc(title)}">${fallbackSvg}</span>`;
  }

  /* ---------- Symbolic Editorial Vector Fallbacks (NO Crude 2-Letter Abbreviations!) ---------- */

  function renderSymbolicFallbackSVG(iconType, color, isLit, label) {
    const stroke = isLit ? color : '#8D867C';
    const fill = isLit ? color : 'none';
    const soft = isLit ? color : '#A39B90';
    let inner = '';

    switch (iconType) {
      case 'peninsula-p':
        // Official Peninsula compact rule: refined classical serif 'P' with hairline double crest framing
        inner = `
          <rect x="4.5" y="4.5" width="35" height="35" rx="6" fill="none" stroke="${stroke}" stroke-width="1.15" stroke-opacity="0.55"/>
          <rect x="7.5" y="7.5" width="29" height="29" rx="3.5" fill="none" stroke="${stroke}" stroke-width="0.6" stroke-opacity="0.35"/>
          <text x="22" y="29.5" text-anchor="middle" fill="${stroke}" font-family="'Didot','Bodoni MT','Baskerville',Georgia,serif" font-size="23" font-weight="500">P</text>
        `;
        break;
      case 'lion-crown':
        // Heraldic crown & lion-crest silhouette (never "RC"/"RZ")
        inner = `
          <path d="M12 16 L15 9 L19.5 13 L22 8 L24.5 13 L29 9 L32 16 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M14 19.5 C12 22.5 12 29 16 32.5 C19 35 25 35 28 32.5 C32 29 32 22.5 30 19.5 Z" fill="none" stroke="${stroke}" stroke-width="1.4"/>
          <circle cx="22" cy="26" r="3.2" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>
        `;
        break;
      case 'st-regis-crest':
        inner = `
          <polygon points="22,5 37,22 22,39 7,22" fill="none" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="22,9.5 32.5,22 22,34.5 11.5,22" fill="none" stroke="${stroke}" stroke-width="0.8" stroke-opacity="0.6"/>
          <path d="M16 18 L22 13 L28 18 L25 28 H19 Z" fill="${fill}" fill-opacity="${isLit ? 0.16 : 0}" stroke="${stroke}" stroke-width="1.2"/>
          <circle cx="22" cy="21" r="2.2" fill="${stroke}"/>
        `;
        break;
      case 'regent-crown':
        inner = `
          <path d="M9 28 L12 14 L18 20 L22 11 L26 20 L32 14 L35 28 Z" fill="${fill}" fill-opacity="${isLit ? 0.16 : 0}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>
          <line x1="10" y1="32" x2="34" y2="32" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>
          <circle cx="22" cy="8" r="1.6" fill="${stroke}"/>
        `;
        break;
      case 'rosewood-crest':
        // Ornate blooming rose emblem for Rosewood
        inner = `
          <circle cx="22" cy="22" r="14.5" fill="none" stroke="${stroke}" stroke-width="1.15" stroke-opacity="0.6"/>
          <path d="M22 12 C26 12 29 15 29 19 C29 24 22 28 22 32 C22 28 15 24 15 19 C15 15 18 12 22 12 Z" fill="${fill}" fill-opacity="${isLit ? 0.18 : 0}" stroke="${stroke}" stroke-width="1.3"/>
          <path d="M18 19 C20 16 24 16 26 19 C24 22 20 22 18 19 Z" fill="${stroke}"/>
        `;
        break;
      case 'six-senses-dots':
        // Iconic pyramid of 6 sensory spheres
        inner = `
          <circle cx="22" cy="11.5" r="2.6" fill="${stroke}"/>
          <circle cx="17.5" cy="19.5" r="2.6" fill="${stroke}"/>
          <circle cx="26.5" cy="19.5" r="2.6" fill="${stroke}"/>
          <circle cx="13" cy="27.5" r="2.6" fill="${stroke}"/>
          <circle cx="22" cy="27.5" r="2.6" fill="${stroke}"/>
          <circle cx="31" cy="27.5" r="2.6" fill="${stroke}"/>
        `;
        break;
      case 'waldorf-clock':
        inner = `
          <circle cx="22" cy="22" r="14.5" fill="none" stroke="${stroke}" stroke-width="1.35"/>
          <circle cx="22" cy="22" r="10.5" fill="none" stroke="${stroke}" stroke-width="0.7" stroke-dasharray="2 2"/>
          <path d="M22 14 V22 L28 25" fill="none" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="22" cy="22" r="1.8" fill="${stroke}"/>
        `;
        break;
      case 'westin-lotus':
      case 'botanical-leaf':
        inner = `
          <path d="M22 34 C14 29 10 21 13 13 C19 15 22 21 22 27 C22 21 25 15 31 13 C34 21 30 29 22 34 Z" fill="${fill}" fill-opacity="${isLit ? 0.16 : 0}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M22 9 C24.5 14 24.5 21 22 27 C19.5 21 19.5 14 22 9 Z" fill="${stroke}" fill-opacity="${isLit ? 0.85 : 0.3}"/>
        `;
        break;
      case 'sheraton-wreath':
      case 'laurel-emblem':
        inner = `
          <path d="M13 31 C8.5 25 9 15 16 10" fill="none" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round"/>
          <path d="M31 31 C35.5 25 35 15 28 10" fill="none" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round"/>
          <circle cx="11.5" cy="18" r="1.5" fill="${stroke}"/><circle cx="11.5" cy="24" r="1.5" fill="${stroke}"/>
          <circle cx="32.5" cy="18" r="1.5" fill="${stroke}"/><circle cx="32.5" cy="24" r="1.5" fill="${stroke}"/>
          <polygon points="22,12 24.5,19 31,19 25.8,23 27.6,30 22,26 16.4,30 18.2,23 13,19 19.5,19" fill="${fill}" fill-opacity="${isLit ? 0.22 : 0}" stroke="${stroke}" stroke-width="1.15"/>
        `;
        break;
      case 'autograph-nib':
        inner = `
          <path d="M22 7 L31 20 L25 36 H19 L13 20 Z" fill="${fill}" fill-opacity="${isLit ? 0.14 : 0}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
          <line x1="22" y1="7" x2="22" y2="21" stroke="${stroke}" stroke-width="1.2"/>
          <circle cx="22" cy="22.5" r="2.2" fill="${stroke}"/>
        `;
        break;
      case 'compass-four':
        inner = `
          <circle cx="22" cy="22" r="14" fill="none" stroke="${stroke}" stroke-width="1.15" stroke-opacity="0.6"/>
          <polygon points="22,8 25,19 36,22 25,25 22,36 19,25 8,22 19,19" fill="${fill}" fill-opacity="${isLit ? 0.22 : 0}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>
        `;
        break;
      case 'eastern-lattice':
        inner = `
          <rect x="9" y="9" width="26" height="26" rx="3" fill="none" stroke="${stroke}" stroke-width="1.35"/>
          <rect x="14.5" y="14.5" width="15" height="15" fill="none" stroke="${stroke}" stroke-width="1.1" transform="rotate(45 22 22)"/>
          <circle cx="22" cy="22" r="2.4" fill="${stroke}"/>
        `;
        break;
      case 'swiss-cross':
        inner = `
          <rect x="8" y="8" width="28" height="28" rx="6" fill="${fill}" fill-opacity="${isLit ? 0.14 : 0}" stroke="${stroke}" stroke-width="1.35"/>
          <path d="M19.5 14 H24.5 V19.5 H30 V24.5 H24.5 V30 H19.5 V24.5 H14 V19.5 H19.5 Z" fill="${stroke}"/>
        `;
        break;
      case 'key-house':
        inner = `
          <path d="M9 21 L22 10 L35 21 V34 H9 Z" fill="${fill}" fill-opacity="${isLit ? 0.14 : 0}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
          <circle cx="22" cy="23" r="3" fill="none" stroke="${stroke}" stroke-width="1.3"/>
          <line x1="22" y1="26" x2="22" y2="31" stroke="${stroke}" stroke-width="1.3"/>
        `;
        break;
      case 'spark-star':
        inner = `
          <path d="M22 7 C23.5 16.5 27.5 20.5 37 22 C27.5 23.5 23.5 27.5 22 37 C20.5 27.5 16.5 23.5 7 22 C16.5 20.5 20.5 16.5 22 7 Z" fill="${fill}" fill-opacity="${isLit ? 0.22 : 0}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
        `;
        break;
      case 'diamond-prism':
        inner = `
          <polygon points="22,7 36,22 22,37 8,22" fill="${fill}" fill-opacity="${isLit ? 0.16 : 0}" stroke="${stroke}" stroke-width="1.35"/>
          <polygon points="22,13 30,22 22,31 14,22" fill="none" stroke="${stroke}" stroke-width="1"/>
        `;
        break;
      case 'design-cube':
        inner = `
          <polygon points="22,8 34,15 34,29 22,36 10,29 10,15" fill="${fill}" fill-opacity="${isLit ? 0.14 : 0}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M10 15 L22 22 L34 15 M22 22 V36" fill="none" stroke="${stroke}" stroke-width="1.15"/>
        `;
        break;
      case 'crest-shield':
        inner = `
          <path d="M10 9 H34 V22.5 C34 30.5 22 36.5 22 36.5 C22 36.5 10 30.5 10 22.5 Z" fill="${fill}" fill-opacity="${isLit ? 0.16 : 0}" stroke="${stroke}" stroke-width="1.35"/>
          <path d="M15 16 H29 M22 13 V29" stroke="${stroke}" stroke-width="1.2" stroke-linecap="round"/>
        `;
        break;
      case 'arch-seal':
      case 'pavilion-arch':
      case 'hyatt-arch':
      default:
        inner = `
          <path d="M11 34 V20 A11 11 0 0 1 33 20 V34" fill="${fill}" fill-opacity="${isLit ? 0.14 : 0}" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M16.5 34 V21.5 A5.5 5.5 0 0 1 27.5 21.5 V34" fill="none" stroke="${stroke}" stroke-width="1.1" stroke-opacity="0.7"/>
          <line x1="8" y1="34" x2="36" y2="34" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"/>
        `;
        break;
    }

    return `<svg viewBox="0 0 44 44" class="logo-svg-inner" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${inner}</svg>`;
  }

  /* ---------- Dual-Layer Brand Badge Renderer (compact vs full) ---------- */

  function renderBrandBadgeSVG(brandInfo, options) {
    const opts = options || {};
    const size = opts.size || 38;
    const isLit = opts.isLit !== false;
    const variant = opts.variant || 'compact'; // 'compact' | 'full'
    const color = isLit ? (opts.color || '#78736B') : '#9E968C';
    const hotelName = opts.hotelName || '';
    const brandName = (brandInfo && brandInfo.name) || opts.brandName || '';
    const brandId = (brandInfo && brandInfo.id) || opts.brandId || '';
    const moFanRegistry = opts.moFanRegistry || null;
    const customMoFans = opts.customMoFans || {};
    const moFanManifest = opts.moFanManifest || {};
    const logoManifest = opts.logoManifest || {};

    // Special Mandarin Oriental rule: 1-to-1 property fan!
    const isMO =
      (brandInfo && (brandInfo.iconType === 'mo-fan' || brandInfo.id === 'mandarin-oriental')) ||
      brandName.toLowerCase().includes('mandarin oriental') ||
      hotelName.toLowerCase().includes('mandarin oriental');

    if (isMO) {
      const fanEntry = findMOFanEntry(hotelName || brandName, moFanRegistry);
      const fanCustomUrl = (fanEntry && customMoFans[fanEntry.id]) || opts.customUrl || null;
      const fanLocal = (fanEntry && moFanManifest[fanEntry.id]) || null;
      return renderMOFanSVG(fanEntry, {
        size,
        isLit,
        variant,
        customUrl: fanCustomUrl,
        localManifestPath: fanLocal
      });
    }

    // Resolve image URL according to Dual-Layer Logo System (compactLogo vs fullLogo)
    const customCompact = opts.customUrl || null;
    const customFull = opts.customFullUrl || customCompact || null;
    const verifiedLocal = (brandId && logoManifest[brandId]) || null;

    // Special Peninsula compact rule: in main UI ('compact'), show refined serif 'P' unless user uploaded a custom compactLogo!
    const useSerifPCompact =
      variant === 'compact' &&
      !customCompact &&
      ((brandInfo && brandInfo.compactMode === 'serif-p') ||
        brandId === 'the-peninsula' ||
        brandName.toLowerCase().includes('peninsula'));

    let imgUrl = null;
    if (variant === 'full') {
      imgUrl = customFull || verifiedLocal || (brandInfo && brandInfo.cdnFallback) || null;
    } else if (!useSerifPCompact) {
      imgUrl = customCompact || verifiedLocal || (brandInfo && brandInfo.cdnFallback) || null;
    }

    const iconType = useSerifPCompact
      ? 'peninsula-p'
      : ((brandInfo && brandInfo.iconType) || inferIconType(brandName || hotelName));
    const fallbackSvg = renderSymbolicFallbackSVG(iconType, color, isLit, brandName || hotelName);

    // FULL HERO VARIANT (Detail Drawer)
    if (variant === 'full') {
      if (imgUrl) {
        return `<div class="logo-full-stage" title="${esc(brandName || hotelName)}">
          <img src="${esc(imgUrl)}" alt="${esc(brandName || hotelName)}" class="logo-img-full" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
          <span class="logo-fallback-slot" style="display:none;width:54px;height:54px;">${fallbackSvg}</span>
        </div>`;
      }
      return `<div class="logo-full-stage" title="${esc(brandName || hotelName)}"><span style="width:52px;height:52px;display:inline-flex;">${fallbackSvg}</span></div>`;
    }

    // COMPACT UNIFORM BOX VARIANT (Main Dashboard, Leaderboard, Ledger, Brand Matrix Wall)
    const cls = `logo-box ${isLit ? 'is-lit' : 'is-unlit'}`;
    if (imgUrl) {
      return `<span class="${cls}" style="width:${size}px;height:${size}px;" title="${esc(brandName || hotelName)}">
        <img src="${esc(imgUrl)}" alt="${esc(brandName || hotelName)}" class="logo-img-contain" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
        <span class="logo-fallback-slot" style="display:none;">${fallbackSvg}</span>
      </span>`;
    }

    return `<span class="${cls}" style="width:${size}px;height:${size}px;" title="${esc(brandName || hotelName)}">${fallbackSvg}</span>`;
  }

  function inferIconType(name) {
    const n = String(name || '').toLowerCase();
    if (n.includes('peninsula')) return 'peninsula-p';
    if (n.includes('ritz')) return 'lion-crown';
    if (n.includes('regis')) return 'st-regis-crest';
    if (n.includes('regent') || n.includes('kempinski') || n.includes('crown')) return 'regent-crown';
    if (n.includes('rosewood')) return 'rosewood-crest';
    if (n.includes('waldorf')) return 'waldorf-clock';
    if (n.includes('four seasons') || n.includes('banyan') || n.includes('anantara') || n.includes('joali') || n.includes('hoshinoya')) return 'botanical-leaf';
    if (n.includes('leading') || n.includes('grand hotel')) return 'crest-shield';
    if (n.includes('mgm') || n.includes('bellagio')) return 'lion-crown';
    return 'pavilion-arch';
  }

  /* ---------- Authoritative Award Badges Renderer ---------- */

  function renderAwardBadgesHTML(award, opts) {
    const compact = opts && opts.compact;
    const onlySystem = opts && opts.system; // 'michelin' | 'worlds50Best' | 'forbes' | undefined
    if (!award) {
      return compact ? '' : `<span class="honor-badge unverified">待核实</span>`;
    }
    const parts = [];
    if ((!onlySystem || onlySystem === 'michelin') && award.michelinKeys && award.michelinKeys > 0) {
      const n = Math.min(3, Math.max(1, Number(award.michelinKeys)));
      const keysSvg = Array.from({ length: n }, () => UI_ICONS.key).join('');
      const label = compact ? `${n} Key${n > 1 ? 's' : ''}` : `MICHELIN ${n} Key${n > 1 ? 's' : ''}`;
      parts.push(`<span class="honor-badge michelin" title="${esc(award.michelinNote || label)}">${keysSvg}<span>${label}</span></span>`);
    }
    if ((!onlySystem || onlySystem === 'worlds50Best') && award.worlds50BestRank && Number(award.worlds50BestRank) > 0) {
      const rank = Number(award.worlds50BestRank);
      const yr = award.worlds50BestYear ? ` '${String(award.worlds50BestYear).slice(-2)}` : '';
      const label = compact ? `50 Best #${rank}` : `World's ${rank <= 50 ? '50' : '100'} Best #${rank}${yr}`;
      parts.push(`<span class="honor-badge w50b" title="${esc(label)}"><span>${label}</span></span>`);
    }
    if ((!onlySystem || onlySystem === 'forbes') && award.forbesRating) {
      const r = award.forbesRating;
      let shortTxt = r;
      if (r === 'Five-Star') shortTxt = compact ? 'Forbes ★★★★★' : 'Forbes Five-Star';
      else if (r === 'Four-Star') shortTxt = compact ? 'Forbes ★★★★' : 'Forbes Four-Star';
      else if (r === 'Recommended') shortTxt = compact ? 'Forbes Rec.' : 'Forbes Recommended';
      parts.push(`<span class="honor-badge forbes" title="${esc(award.forbesNote || r)}"><span>${esc(shortTxt)}</span></span>`);
    }
    if (!parts.length && !onlySystem) {
      if (award.verificationStatus === 'unverified') {
        parts.push(`<span class="honor-badge unverified" title="暂无权威核实记录，点击可在详情抽屉手动勾选编辑">待核实</span>`);
      } else if (!compact) {
        parts.push(`<span class="honor-badge unverified">暂无录入奖项</span>`);
      }
    }
    return parts.join('');
  }

  global.ArchiveIcons = {
    UI_ICONS,
    findMOFanEntry,
    renderMOFanSVG,
    renderBrandBadgeSVG,
    renderAwardBadgesHTML,
    esc
  };
})(window);
