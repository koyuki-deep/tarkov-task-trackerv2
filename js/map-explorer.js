// Map Management tab: 2D SVG / Satellite switcher, floor layers, and loot/extract/lock/spawn pins
import {
  SVG_MAP_BASE, SVG_MAP_FILES, EXPLORER_LAYER_GROUPS, EXPLORER_ICON_SVGS, DEFAULT_MAP_LABELS
} from './config.js';
import {
  state, runtime, escapeHtml, getTaskStatus, getTaskMaps, extractTaskGeometry,
  taskHasCoordinates, getWikiUrl, getJpWikiUrl, getMapWikiUrl, isObjectiveDoneOnMap
} from './state.js';
import {
  worldToLatLng, getLeafletBoundsFromConfig, getFitLeafletBoundsFromConfig,
  buildCrsForMap, applyMapViewportConstraints, buildMapObjToggleBtnHtml
} from './map-core.js';

export function populateExplorerMapSelect() {
  const sel = document.getElementById('explorerMapSelect');
  if (!sel) return;
  const byKey = new Map();
  for (const [k, label] of Object.entries(DEFAULT_MAP_LABELS)) byKey.set(k, label);
  for (const [k, info] of Object.entries(state.explorerMapsData)) {
    if (info?.name) byKey.set(k, info.name);
  }
  const items = Array.from(byKey.entries()).sort((a, b) => a[1].localeCompare(b[1], 'ja'));
  sel.innerHTML = items.map(([k, label]) => `<option value="${escapeHtml(k)}">${escapeHtml(label)}</option>`).join('');
  if (byKey.has(state.explorerMapKey)) sel.value = state.explorerMapKey;
}

export function normalizeLayerToken(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function formatFloorLabel(rawName) {
  const s = String(rawName || '').replace(/_/g, ' ').trim();
  if (/^ground\s*level$/i.test(s) || /^main\s*level$/i.test(s) || /^level\s*0$/i.test(s)) return '1F / 地上';
  if (/^first\s*floor$|^1st\s*floor$|^level\s*1$/i.test(s)) return '1F';
  if (/^second\s*floor$|^2nd\s*floor$|^level\s*2$/i.test(s)) return '2F';
  if (/^third\s*floor$|^3rd\s*floor$|^level\s*3$/i.test(s)) return '3F';
  if (/^fourth\s*floor$|^4th\s*floor$|^level\s*4$/i.test(s)) return '4F';
  if (/^fifth\s*floor$|^5th\s*floor$/i.test(s)) return '5F';
  return s
    .replace(/Ground Level/i, '1F / 地上')
    .replace(/First Floor|1st Floor/i, '1F')
    .replace(/Second Floor|2nd Floor/i, '2F')
    .replace(/Third Floor|3rd Floor/i, '3F')
    .replace(/Fourth Floor|4th Floor/i, '4F')
    .replace(/Underground/i, '地下')
    .replace(/Basement/i, '地下')
    .replace(/Bunker/i, 'バンカー')
    .replace(/Roof/i, '屋上');
}

export function extractHeightRangeFromLayer(layerObj) {
  if (!layerObj || !Array.isArray(layerObj.extents) || layerObj.extents.length === 0) return null;
  let minH = Infinity, maxH = -Infinity;
  for (const ext of layerObj.extents) {
    if (Array.isArray(ext?.height) && ext.height.length >= 2) {
      minH = Math.min(minH, Number(ext.height[0]));
      maxH = Math.max(maxH, Number(ext.height[1]));
    }
  }
  return (Number.isFinite(minH) && Number.isFinite(maxH)) ? [minH, maxH] : null;
}

export function buildFloorsFromVariantMeta(variant) {
  const layers = Array.isArray(variant?.layers) ? variant.layers : [];
  if (layers.length === 0) return [];
  return layers.map((l, idx) => {
    const rawId = l.svgLayer || l.name || `layer-${idx}`;
    return {
      id: rawId,
      name: l.name || rawId,
      svgLayer: l.svgLayer || l.name || '',
      label: formatFloorLabel(l.name || rawId),
      heightRange: extractHeightRangeFromLayer(l),
      svgNodes: []
    };
  });
}

export function getActiveExplorerVariant(mapKey) {
  const cfg = state.mapsConfig[mapKey];
  if (!cfg) return null;
  const variants = Array.isArray(cfg.variants) && cfg.variants.length > 0 ? cfg.variants : [cfg];
  const match = variants.find(v => v.id === state.explorerVariantId);
  if (match) return match;
  // Default to 2D SVG map (!isTile) rather than Satellite
  const preferred = variants.find(v => !v.isTile) || variants[0];
  state.explorerVariantId = preferred.id || 'default-svg';
  return preferred;
}

export function fitExplorerMapToFull(animate = false) {
  if (!runtime.explorerLeafletMap || !runtime.explorerMapBounds) return;
  const container = document.getElementById('explorerLeafletMap');
  const doFit = () => {
    if (!runtime.explorerLeafletMap || !runtime.explorerMapBounds || !container) return;
    applyMapViewportConstraints(runtime.explorerLeafletMap, container, runtime.explorerMapBounds, 20, true, !!animate);
  };
  if (animate) {
    doFit();
  } else {
    requestAnimationFrame(() => requestAnimationFrame(doFit));
  }
}

export function applyExplorerSvgFloor() {
  if (!runtime.explorerSvgElement) return;
  const floors = state.explorerAvailableFloors || [];
  const allFloorNodes = new Set();
  for (const fl of floors) {
    if (Array.isArray(fl.svgNodes)) {
      for (const n of fl.svgNodes) allFloorNodes.add(n);
    }
  }
  if (allFloorNodes.size <= 1) return;

  const selectedFloor = floors.find(f => f.id === state.explorerFloor);
  const selectedNodes = new Set(selectedFloor?.svgNodes || []);

  for (const fl of floors) {
    const isBase = /ground|base|main|level_?0|terrain|1f/i.test(`${fl.id} ${fl.name || ''}`);
    for (const g of (fl.svgNodes || [])) {
      if (state.explorerFloor === 'all') {
        g.style.opacity = '1';
        g.style.display = '';
      } else if (selectedNodes.has(g)) {
        g.style.display = '';
        g.style.opacity = '1';
      } else {
        g.style.display = '';
        g.style.opacity = isBase ? '0.28' : '0.07';
      }
    }
  }
}

export function renderExplorerVariantAndFloorControls(mapKey, variant) {
  const varGroup = document.getElementById('explorerVariantGroup');
  const floorGroup = document.getElementById('explorerFloorGroup');
  const cfg = state.mapsConfig[mapKey];
  const variants = (cfg && Array.isArray(cfg.variants)) ? cfg.variants : [];

  if (varGroup) {
    if (variants.length > 1) {
      varGroup.classList.remove('hidden');
      varGroup.innerHTML = variants.map(v => {
        const active = variant && v.id === variant.id;
        return `<button type="button" data-explorer-variant="${escapeHtml(v.id)}" class="px-2 py-1 rounded font-semibold transition-colors ${
          active ? 'bg-eft-gold text-gray-950' : 'text-gray-300 hover:text-white hover:bg-eft-card'
        }">${escapeHtml(v.label)}</button>`;
      }).join('');
    } else {
      varGroup.classList.add('hidden');
      varGroup.innerHTML = '';
    }
  }

  if (floorGroup) {
    const floors = state.explorerAvailableFloors || [];
    if (floors.length > 1) {
      floorGroup.classList.remove('hidden');
      floorGroup.innerHTML = [
        `<button type="button" data-explorer-floor="all" class="px-2 py-1 rounded font-semibold transition-colors ${
          state.explorerFloor === 'all' ? 'bg-blue-500 text-white' : 'text-gray-300 hover:text-white hover:bg-eft-card'
        }">全階層</button>`,
        ...floors.map(fl => {
          const active = state.explorerFloor === fl.id;
          return `<button type="button" data-explorer-floor="${escapeHtml(fl.id)}" class="px-2 py-1 rounded font-semibold transition-colors ${
            active ? 'bg-blue-500 text-white' : 'text-gray-300 hover:text-white hover:bg-eft-card'
          }">${escapeHtml(fl.label)}</button>`;
        })
      ].join('');
    } else {
      floorGroup.classList.add('hidden');
      floorGroup.innerHTML = '';
    }
  }
}

export async function loadInteractiveSvgLayer(svgUrl, svgLeafletBounds, expectedKey, variant) {
  try {
    const res = await fetch(svgUrl);
    if (!res.ok) throw new Error('SVG fetch failed');
    const svgText = await res.text();
    if (runtime.explorerCurrentKey !== expectedKey || !runtime.explorerLeafletMap) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svgEl = doc.documentElement;
    if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') throw new Error('Invalid SVG');

    // Ensure viewBox & preserveAspectRatio="none" so Leaflet svgOverlay scales cleanly without clipping
    if (!svgEl.getAttribute('viewBox')) {
      const w = parseFloat(svgEl.getAttribute('width'));
      const h = parseFloat(svgEl.getAttribute('height'));
      if (w > 0 && h > 0) svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }
    svgEl.removeAttribute('width');
    svgEl.removeAttribute('height');
    svgEl.setAttribute('preserveAspectRatio', 'none');

    runtime.explorerSvgElement = svgEl;
    L.svgOverlay(svgEl, svgLeafletBounds, { opacity: 0.96, interactive: false }).addTo(runtime.explorerLeafletMap);

    // Collect all candidate <g> nodes carrying id or data-layer anywhere in the SVG
    const allNamedG = Array.from(svgEl.querySelectorAll('g[id], g[data-layer]'));
    const metaFloors = buildFloorsFromVariantMeta(variant);

    if (metaFloors.length > 0) {
      for (const fl of metaFloors) {
        const targetTokens = new Set([normalizeLayerToken(fl.svgLayer), normalizeLayerToken(fl.name), normalizeLayerToken(fl.id)].filter(Boolean));
        fl.svgNodes = allNamedG.filter(g => {
          const gId = normalizeLayerToken(g.getAttribute('id'));
          const gLayer = normalizeLayerToken(g.getAttribute('data-layer'));
          return (gId && targetTokens.has(gId)) || (gLayer && targetTokens.has(gLayer));
        });
      }
      state.explorerAvailableFloors = metaFloors;
    } else {
      // Fallback: inspect SVG <g> hierarchy directly (unwrap single root <g> if present)
      let candidates = Array.from(svgEl.children).filter(el => el.tagName && el.tagName.toLowerCase() === 'g');
      if (candidates.length === 1) {
        const inner = Array.from(candidates[0].children).filter(el => el.tagName && el.tagName.toLowerCase() === 'g');
        if (inner.length > 1) candidates = inner;
      }
      const named = candidates.filter(g => {
        const name = g.getAttribute('data-layer') || g.getAttribute('id') || '';
        return name && !/^(defs|clip|mask|bg|background|grid|legend|watermark)$/i.test(name);
      });
      state.explorerAvailableFloors = named.map(g => {
        const rawId = g.getAttribute('data-layer') || g.getAttribute('id');
        return {
          id: rawId,
          name: rawId,
          svgLayer: rawId,
          label: formatFloorLabel(rawId),
          heightRange: null,
          svgNodes: [g]
        };
      });
    }

    applyExplorerSvgFloor();
    renderExplorerVariantAndFloorControls(state.explorerMapKey, variant);
    fitExplorerMapToFull(false);
  } catch {
    // Fallback to standard imageOverlay if inline SVG parsing fails
    if (runtime.explorerCurrentKey === expectedKey && runtime.explorerLeafletMap) {
      L.imageOverlay(svgUrl, svgLeafletBounds, { opacity: 0.94 }).addTo(runtime.explorerLeafletMap);
      fitExplorerMapToFull(false);
    }
  }
}

export function ensureExplorerLeafletMap(mapKey, variant) {
  const container = document.getElementById('explorerLeafletMap');
  if (!container || typeof L === 'undefined') return null;

  const compositeKey = `${mapKey}::${variant ? variant.id : 'nocfg'}`;
  if (runtime.explorerLeafletMap && runtime.explorerCurrentKey === compositeKey) return runtime.explorerLeafletMap;

  if (runtime.explorerLeafletMap) {
    runtime.explorerLeafletMap.remove();
    runtime.explorerLeafletMap = null;
  }
  runtime.explorerSvgElement = null;
  state.explorerAvailableFloors = buildFloorsFromVariantMeta(variant);
  state.explorerFloor = 'all';
  runtime.explorerCurrentKey = compositeKey;

  const crs = buildCrsForMap(variant);
  const overlayBounds = getLeafletBoundsFromConfig(variant);
  runtime.explorerMapBounds = getFitLeafletBoundsFromConfig(variant);
  runtime.explorerCanvasRenderer = L.canvas({ padding: 0.5 });

  runtime.explorerLeafletMap = L.map(container, {
    crs,
    minZoom: -5,
    maxZoom: Math.max(variant?.maxZoom ?? 6, 6),
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    maxBoundsViscosity: 1.0,
    attributionControl: false
  });

  if (variant?.isTile && variant.tilePath) {
    // Satellite / tile-based map (exact Tarkov.dev tileLayer; allow zooming out to fit full map)
    L.tileLayer(variant.tilePath, {
      bounds: overlayBounds,
      minNativeZoom: Math.max(0, variant.minZoom ?? 1),
      minZoom: -5,
      maxNativeZoom: variant.maxZoom ?? 4,
      maxZoom: Math.max(variant.maxZoom ?? 4, 6),
      noWrap: true,
      tileSize: 256
    }).addTo(runtime.explorerLeafletMap);
  } else {
    const svgFile = SVG_MAP_FILES[mapKey];
    const svgUrl = variant?.svgUrl || (svgFile ? `${SVG_MAP_BASE}/${svgFile}` : '');
    if (svgUrl) {
      loadInteractiveSvgLayer(svgUrl, overlayBounds, compositeKey, variant);
    }
  }

  runtime.explorerLayerGroup = L.layerGroup().addTo(runtime.explorerLeafletMap);

  runtime.explorerLeafletMap.on('mousemove', (ev) => {
    const el = document.getElementById('explorerCoordReadout');
    if (!el || !ev?.latlng) return;
    const rot = -(variant?.coordinateRotation || 0);
    const rad = (rot * Math.PI) / 180;
    const rx = ev.latlng.lng;
    const rz = ev.latlng.lat;
    const wx = rx * Math.cos(rad) - rz * Math.sin(rad);
    const wz = rx * Math.sin(rad) + rz * Math.cos(rad);
    el.textContent = `X: ${wx.toFixed(1)}   Z: ${wz.toFixed(1)}`;
  });

  fitExplorerMapToFull(false);

  if (typeof ResizeObserver !== 'undefined') {
    if (runtime.explorerResizeObserver) runtime.explorerResizeObserver.disconnect();
    runtime.explorerResizeObserver = new ResizeObserver(() => {
      if (!runtime.explorerLeafletMap || !runtime.explorerMapBounds) return;
      applyMapViewportConstraints(runtime.explorerLeafletMap, container, runtime.explorerMapBounds, 20, false, false);
    });
    runtime.explorerResizeObserver.observe(container);
  }
  return runtime.explorerLeafletMap;
}

export function getExplorerLayerCounts(mapKey, mapData) {
  const counts = {};
  for (const g of EXPLORER_LAYER_GROUPS) for (const it of g.items) counts[it.key] = 0;

  // Active tasks on this map
  for (const t of state.tasks) {
    if (getTaskStatus(t.id) !== 'active') continue;
    if (!getTaskMaps(t).some(m => m.normalizedName === mapKey)) continue;
    if (taskHasCoordinates(t)) counts.activeTasks++;
  }

  if (!mapData) return counts;
  for (const ex of mapData.extracts) {
    if (ex.faction === 'scav') counts.extractScav++;
    else if (ex.faction === 'shared') counts.extractShared++;
    else counts.extractPmc++;
  }
  counts.transits = mapData.transits.length;
  counts.spawns = mapData.spawns.length;
  counts.locks = mapData.locks.length;
  counts.switches = mapData.switches.length;
  counts.hazards = mapData.hazards.length;
  for (const c of mapData.containers) {
    if (c.category in counts) counts[c.category]++;
    else counts.lootOther++;
  }
  return counts;
}

export function renderExplorerLayersPanel(counts) {
  const container = document.getElementById('explorerLayersContainer');
  if (!container) return;
  container.innerHTML = EXPLORER_LAYER_GROUPS.map(group => `
    <div class="space-y-1.5">
      <h3 class="text-[11px] font-bold uppercase tracking-wider text-gray-400">${escapeHtml(group.title)}</h3>
      <div class="space-y-1">
        ${group.items.map(it => {
          const checked = !!state.explorerLayers[it.key];
          const cnt = counts[it.key] || 0;
          return `
            <label class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border cursor-pointer select-none transition-colors ${
              checked ? 'bg-eft-card border-eft-gold/40 text-gray-100' : 'bg-eft-bg/60 border-eft-border/70 text-gray-400 hover:text-gray-200'
            }">
              <span class="flex items-center gap-2 min-w-0">
                <input type="checkbox" data-explorer-layer="${escapeHtml(it.key)}" ${checked ? 'checked' : ''} class="accent-[#c8a258] w-3.5 h-3.5 shrink-0" />
                <span class="w-5 h-5 rounded flex items-center justify-center shrink-0 text-gray-950" style="background:${it.color}">${EXPLORER_ICON_SVGS[it.key] ? `<span class="w-3 h-3 block">${EXPLORER_ICON_SVGS[it.key]}</span>` : '<span class="w-2 h-2 rounded-full bg-gray-950"></span>'}</span>
                <span class="text-xs truncate">${escapeHtml(it.label)}</span>
              </span>
              <span class="text-[10px] px-1.5 py-0.2 rounded bg-eft-bg border border-eft-border text-gray-400 shrink-0">${cnt}</span>
            </label>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

export function renderMapExplorer() {
  populateExplorerMapSelect();
  const mapKey = state.explorerMapKey || 'woods';
  const mapData = state.explorerMapsData[mapKey] || null;
  const cfg = getActiveExplorerVariant(mapKey);
  const counts = getExplorerLayerCounts(mapKey, mapData);
  renderExplorerLayersPanel(counts);

  const metaEl = document.getElementById('explorerMapMeta');
  const statusEl = document.getElementById('explorerMapStatusText');
  const wikiEl = document.getElementById('explorerWikiMapLink');
  const mapName = mapData?.name || DEFAULT_MAP_LABELS[mapKey] || mapKey;
  if (wikiEl) wikiEl.href = getMapWikiUrl(DEFAULT_MAP_LABELS[mapKey] || mapName);
  if (metaEl) {
    const dur = mapData?.raidDuration ? `${mapData.raidDuration}分` : '--';
    const ply = mapData?.players || '--';
    metaEl.firstElementChild.textContent = `レイド時間: ${dur} / 人数: ${ply}`;
  }
  if (statusEl) {
    statusEl.textContent = state.explorerMapsLive ? `${mapName}` : `${mapName} (待機中)`;
  }

  const map = ensureExplorerLeafletMap(mapKey, cfg);
  renderExplorerVariantAndFloorControls(mapKey, cfg);
  if (!map || !runtime.explorerLayerGroup) return;
  runtime.explorerLayerGroup.clearLayers();

  let drawnPins = 0;

  // 1. Active tasks on this map
  if (state.explorerLayers.activeTasks) {
    for (const t of state.tasks) {
      if (getTaskStatus(t.id) !== 'active') continue;
      if (!getTaskMaps(t).some(m => m.normalizedName === mapKey)) continue;
      const g = extractTaskGeometry(t);
      for (const poly of g.polygons) {
        if (poly.mapKey && poly.mapKey !== mapKey) continue;
        const isObjDone = isObjectiveDoneOnMap(t.id, poly.objId);
        const lls = poly.outline.map(p => worldToLatLng(p, cfg));
        L.polygon(lls, isObjDone
          ? { color: '#10b981', weight: 1.5, dashArray: '4 4', fillColor: '#10b981', fillOpacity: 0.08, opacity: 0.35 }
          : { color: '#3b82f6', weight: 2, fillColor: '#3b82f6', fillOpacity: 0.25 }
        )
          .bindPopup(`<strong>${isObjDone ? '✓ ' : ''}[進行中タスク] ${escapeHtml(t.name)}</strong><br/><span style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">${escapeHtml(poly.description)}</span><div style="margin-top:8px">${buildMapObjToggleBtnHtml(t.id, poly.objId, isObjDone)}</div>`)
          .addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
      for (const pt of g.points) {
        if (pt.mapKey && pt.mapKey !== mapKey) continue;
        const isObjDone = isObjectiveDoneOnMap(t.id, pt.objId);
        const ll = worldToLatLng(pt.position, cfg);
        const icon = L.divIcon({ className: '', html: `<div class="eft-pin-active ${isObjDone ? 'is-done' : ''}">${isObjDone ? '✓' : ''}${pt.objNum}</div>`, iconSize: [24, 20], iconAnchor: [12, 10] });
        L.marker(ll, { icon })
          .bindPopup(`<strong>${isObjDone ? '✓ ' : ''}[進行中タスク] ${escapeHtml(t.name)}</strong><br/><span style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">${escapeHtml(pt.description)}</span><div style="margin-top:8px">${buildMapObjToggleBtnHtml(t.id, pt.objId, isObjDone)}</div><div style="margin-top:6px;display:flex;gap:10px"><a href="${escapeHtml(getWikiUrl(t))}" target="_blank" rel="noopener noreferrer" style="color:#f59e0b;text-decoration:underline">海外Wiki ↗</a><a href="${escapeHtml(getJpWikiUrl(t))}" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline">日本Wiki ↗</a></div>`)
          .addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
    }
  }

  if (mapData) {
    // 2. Extracts (with clear Tarkov.dev-style name tags)
    for (const ex of mapData.extracts) {
      const isScav = ex.faction === 'scav';
      const isShared = ex.faction === 'shared';
      if (isScav && !state.explorerLayers.extractScav) continue;
      if (isShared && !state.explorerLayers.extractShared) continue;
      if (!isScav && !isShared && !state.explorerLayers.extractPmc) continue;

      const cls = isScav ? 'eft-extract-scav' : (isShared ? 'eft-extract-shared' : 'eft-extract-pmc');
      const tag = isScav ? 'Scav' : (isShared ? 'Co-op' : 'PMC');
      const ll = worldToLatLng(ex.position, cfg);
      const icon = L.divIcon({
        className: '',
        html: `<div class="eft-extract-label ${cls}">${escapeHtml(ex.name)}</div>`,
        iconSize: null,
        iconAnchor: [0, 10]
      });
      L.marker(ll, { icon })
        .bindPopup(`<strong>[${tag} 脱出] ${escapeHtml(ex.name)}</strong><br/><span style="color:#9ca3af;font-size:11px">X:${ex.position.x.toFixed(1)}, Y:${(ex.position.y ?? 0).toFixed(1)}, Z:${ex.position.z.toFixed(1)}</span>`)
        .addTo(runtime.explorerLayerGroup);
      drawnPins++;
    }

    // 3. Transits
    if (state.explorerLayers.transits) {
      for (const tr of mapData.transits) {
        const ll = worldToLatLng(tr.position, cfg);
        const icon = L.divIcon({
          className: '',
          html: `<div class="eft-extract-label eft-extract-transit">⇄ ${escapeHtml(tr.name)}</div>`,
          iconSize: null,
          iconAnchor: [0, 10]
        });
        L.marker(ll, { icon }).bindPopup(`<strong>[トランジット]</strong><br/>${escapeHtml(tr.name)}`).addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
    }

    // 4. Hazards (polygons or markers)
    if (state.explorerLayers.hazards) {
      for (const hz of mapData.hazards) {
        if (hz.outline.length >= 3) {
          const lls = hz.outline.map(p => worldToLatLng(p, cfg));
          L.polygon(lls, { color: '#ef4444', weight: 1.5, dashArray: '4 4', fillColor: '#ef4444', fillOpacity: 0.2 })
            .bindPopup(`<strong>[危険地帯]</strong> ${escapeHtml(hz.name)}`)
            .addTo(runtime.explorerLayerGroup);
          drawnPins++;
        } else if (hz.position) {
          const ll = worldToLatLng(hz.position, cfg);
          const hIcon = L.divIcon({
            className: '',
            html: `<div class="eft-map-icon" style="background:#ef4444;color:#fff">${EXPLORER_ICON_SVGS.hazards}</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          });
          L.marker(ll, { icon: hIcon })
            .bindPopup(`<strong>[危険地帯]</strong> ${escapeHtml(hz.name)}`)
            .addTo(runtime.explorerLayerGroup);
          drawnPins++;
        }
      }
    }

    const activeFloorObj = state.explorerFloor !== 'all'
      ? (state.explorerAvailableFloors || []).find(f => f.id === state.explorerFloor)
      : null;
    const getFloorOpacity = (pos) => {
      if (!activeFloorObj || !Array.isArray(activeFloorObj.heightRange) || typeof pos?.y !== 'number') return 1;
      const [minH, maxH] = activeFloorObj.heightRange;
      return (pos.y >= minH && pos.y <= maxH) ? 1 : 0.22;
    };
    const makeIconMarker = (ll, key, bgColor, pos) => {
      const svg = EXPLORER_ICON_SVGS[key] || EXPLORER_ICON_SVGS.lootOther;
      const op = getFloorOpacity(pos);
      const icon = L.divIcon({
        className: '',
        html: `<div class="eft-map-icon" style="background:${bgColor};opacity:${op}">${svg}</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });
      return L.marker(ll, { icon });
    };

    // 5. Locks, Switches, Spawns with crisp SVG icons
    if (state.explorerLayers.locks) {
      for (const lk of mapData.locks) {
        const ll = worldToLatLng(lk.position, cfg);
        makeIconMarker(ll, 'locks', '#fde047', lk.position)
          .bindPopup(`<strong>[鍵扉]</strong> ${escapeHtml(lk.keyName || lk.lockType)}${lk.needsPower ? '（要電源）' : ''}`)
          .addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
    }

    if (state.explorerLayers.switches) {
      for (const sw of mapData.switches) {
        const ll = worldToLatLng(sw.position, cfg);
        makeIconMarker(ll, 'switches', '#4ade80', sw.position)
          .bindPopup(`<strong>[スイッチ]</strong> ${escapeHtml(sw.name)}`)
          .addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
    }

    if (state.explorerLayers.spawns) {
      for (const sp of mapData.spawns) {
        const ll = worldToLatLng(sp.position, cfg);
        const label = [...sp.sides, ...sp.categories].join(', ') || 'Spawn';
        makeIconMarker(ll, 'spawns', '#f43f5e', sp.position)
          .bindPopup(`<strong>[スポーン]</strong> ${escapeHtml(label)}`)
          .addTo(runtime.explorerLayerGroup);
        drawnPins++;
      }
    }

    // 6. Loot Containers with category-specific SVG icons
    const catColorMap = {};
    for (const g of EXPLORER_LAYER_GROUPS) for (const it of g.items) catColorMap[it.key] = it.color;

    for (const c of mapData.containers) {
      if (!state.explorerLayers[c.category]) continue;
      const ll = worldToLatLng(c.position, cfg);
      const col = catColorMap[c.category] || '#9ca3af';
      makeIconMarker(ll, c.category, col, c.position)
        .bindPopup(`<strong>${escapeHtml(c.name)}</strong><br/><span style="color:#9ca3af;font-size:11px">X:${c.position.x.toFixed(1)}, Y:${(c.position.y ?? 0).toFixed(1)}, Z:${c.position.z.toFixed(1)}</span>`)
        .addTo(runtime.explorerLayerGroup);
      drawnPins++;
    }
  }

  const pinCntEl = document.getElementById('explorerVisiblePinCount');
  if (pinCntEl) pinCntEl.textContent = `${drawnPins} ピン表示中`;

  setTimeout(() => {
    if (runtime.explorerLeafletMap) runtime.explorerLeafletMap.invalidateSize(false);
  }, 60);
}
