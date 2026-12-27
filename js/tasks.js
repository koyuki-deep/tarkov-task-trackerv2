// Tasks & Map tab: task list, filters, progress bars, detail drawer, and interactive task map
import {
  SVG_MAP_BASE, SVG_MAP_FILES, ACTIVE_TASK_PALETTE, DEFAULT_MAP_LABELS
} from './config.js';
import {
  state, runtime, hooks, saveState, showToast, escapeHtml,
  getTaskStatus, getTaskLockInfo, getTaskMaps, extractTaskGeometry,
  taskHasCoordinates, getWikiUrl, getJpWikiUrl, getJpWikiSearchUrl,
  getMapWikiUrl, getTaskAlphabetCode, isObjectiveDoneOnMap
} from './state.js';
import {
  worldToLatLng, getLeafletBoundsFromConfig, getFitLeafletBoundsFromConfig,
  buildCrsForMap, applyMapViewportConstraints, setTaskMapHoverHighlight,
  buildMapObjToggleBtnHtml
} from './map-core.js';

export function ensureLeafletMap(mapKey, cfg) {
  const container = document.getElementById('leafletMap');
  if (!container || typeof L === 'undefined') return null;

  const compositeKey = `${mapKey}::${cfg ? 'cfg' : 'nocfg'}`;
  if (runtime.leafletMap && runtime.currentMapKey === compositeKey) {
    return runtime.leafletMap;
  }

  if (runtime.leafletMap) {
    runtime.leafletMap.remove();
    runtime.leafletMap = null;
  }

  runtime.currentMapKey = compositeKey;
  const crs = buildCrsForMap(cfg);
  const mapBounds = getLeafletBoundsFromConfig(cfg);

  runtime.currentMapBounds = getFitLeafletBoundsFromConfig(cfg);
  runtime.leafletMap = L.map(container, {
    crs,
    minZoom: -5,
    maxZoom: 6,
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    maxBoundsViscosity: 1.0,
    attributionControl: false
  });

  const svgFile = SVG_MAP_FILES[mapKey];
  const svgUrl = cfg?.svgUrl || (svgFile ? `${SVG_MAP_BASE}/${svgFile}` : '');
  if (svgUrl) {
    L.imageOverlay(svgUrl, mapBounds, { opacity: 0.94 }).addTo(runtime.leafletMap);
  }

  runtime.overlayLayerGroup = L.layerGroup().addTo(runtime.leafletMap);
  applyMapViewportConstraints(runtime.leafletMap, container, runtime.currentMapBounds, 14, true, false);

  if (typeof ResizeObserver !== 'undefined') {
    if (runtime.mapResizeObserver) runtime.mapResizeObserver.disconnect();
    runtime.mapResizeObserver = new ResizeObserver(() => {
      if (!runtime.leafletMap || !runtime.currentMapBounds) return;
      applyMapViewportConstraints(runtime.leafletMap, container, runtime.currentMapBounds, 14, false, false);
    });
    runtime.mapResizeObserver.observe(container);
  }
  return runtime.leafletMap;
}

export function toggleObjectiveFromMap(taskId, objId, mapInstance) {
  if (!taskId || !objId) return;
  const nextVal = !state.objectives[objId];
  state.objectives[objId] = nextVal;
  if (nextVal && getTaskStatus(taskId) === 'todo') {
    state.statuses[taskId] = 'active';
  }
  saveState();

  // Preserve current zoom & center so checking a pin doesn't jarringly zoom back out
  const savedCenter = (mapInstance && mapInstance._loaded) ? mapInstance.getCenter() : null;
  const savedZoom = (mapInstance && mapInstance._loaded) ? mapInstance.getZoom() : null;

  hooks.renderAll();

  if (savedCenter && savedZoom !== null && mapInstance && mapInstance._loaded) {
    setTimeout(() => {
      if (mapInstance && mapInstance._loaded) {
        mapInstance.setView(savedCenter, savedZoom, { animate: false });
      }
    }, 140);
  }
  showToast(nextVal ? '目標を完了にしました' : '目標の完了を解除しました');
}

export function renderInteractiveMap(task) {
  const mapSwitcher = document.getElementById('mapSwitcherSelect');
  const coordBadge = document.getElementById('mapCoordCountBadge');
  const wikiMapBtn = document.getElementById('mapWikiLinkBtn');
  const emptyOverlay = document.getElementById('mapEmptyOverlay');
  const emptyText = document.getElementById('mapEmptyText');

  const taskMaps = task ? getTaskMaps(task) : [];
  const isManualMap = Boolean(state.manualMapKey);
  const mapKey = isManualMap
    ? state.manualMapKey
    : (taskMaps[0]?.normalizedName || 'ground-zero');
  runtime.currentDisplayedMapKey = mapKey;

  const mapDisplayName =
    (mapSwitcher && Array.from(mapSwitcher.options).find(o => o.value === mapKey)?.textContent) ||
    DEFAULT_MAP_LABELS[mapKey] ||
    taskMaps[0]?.name ||
    mapKey;

  if (mapSwitcher && mapSwitcher.value !== mapKey) {
    if (!Array.from(mapSwitcher.options).some(o => o.value === mapKey)) {
      const opt = document.createElement('option');
      opt.value = mapKey;
      opt.textContent = mapDisplayName;
      mapSwitcher.appendChild(opt);
    }
    mapSwitcher.value = mapKey;
  }

  const cfg = state.mapsConfig[mapKey] || null;
  wikiMapBtn.href = getMapWikiUrl(DEFAULT_MAP_LABELS[mapKey] || mapDisplayName);

  const map = ensureLeafletMap(mapKey, cfg);
  if (!map || !runtime.overlayLayerGroup) return;

  runtime.overlayLayerGroup.clearLayers();
  runtime.taskMapHighlightRegistry = new Map();
  runtime.lastFocusBounds = null;

  const selectedBelongsToMap = Boolean(task) && (!isManualMap || taskMaps.some(m => m.normalizedName === mapKey));
  const selectedGeom = selectedBelongsToMap ? extractTaskGeometry(task) : { polygons: [], points: [] };
  const focusPoints = [];
  const activeLegendEntries = [];
  let activeDrawnTasks = 0;
  let activeDrawnPolys = 0;
  let activeDrawnPoints = 0;

  // 1. Draw active tasks on this map with distinct per-task color, compact A1/B1 codes, & hover highlight
  const shouldDrawActive = isManualMap || state.showActiveOnMap;
  if (shouldDrawActive) {
    const activeOnMap = state.tasks.filter(t => {
      if (selectedBelongsToMap && task && t.id === task.id) return false;
      if (getTaskStatus(t.id) !== 'active') return false;
      return getTaskMaps(t).some(m => m.normalizedName === mapKey);
    });
    let colorIdx = 0;
    for (const ot of activeOnMap) {
      const og = extractTaskGeometry(ot);
      const mapPolys = og.polygons.filter(p => !p.mapKey || p.mapKey === mapKey);
      const mapPoints = og.points.filter(p => !p.mapKey || p.mapKey === mapKey);
      if (mapPolys.length === 0 && mapPoints.length === 0) continue;

      const color = ACTIVE_TASK_PALETTE[colorIdx % ACTIVE_TASK_PALETTE.length];
      const code = getTaskAlphabetCode(colorIdx);
      colorIdx++;
      activeDrawnTasks++;
      activeLegendEntries.push({ task: ot, color, code });

      const baseStyle = {
        color,
        weight: isManualMap ? 2 : 1.5,
        dashArray: isManualMap ? null : '4 4',
        fillColor: color,
        fillOpacity: isManualMap ? 0.24 : 0.14,
        opacity: 0.9
      };
      const reg = { markers: [], polygons: [], isSelected: false, color, baseStyle };
      runtime.taskMapHighlightRegistry.set(ot.id, reg);

      for (const poly of mapPolys) {
        activeDrawnPolys++;
        const isObjDone = isObjectiveDoneOnMap(ot.id, poly.objId);
        const latlngs = poly.outline.map(p => worldToLatLng(p, cfg));
        if (isManualMap) latlngs.forEach(ll => focusPoints.push(ll));
        const polyStyle = isObjDone
          ? { color: '#10b981', weight: 1.5, dashArray: '4 4', fillColor: '#10b981', fillOpacity: 0.08, opacity: 0.35, isDone: true }
          : { ...baseStyle, isDone: false };
        const polyLayer = L.polygon(latlngs, polyStyle)
          .bindTooltip(`${isObjDone ? '✓ ' : ''}[${code}] ${escapeHtml(ot.name)}`, { direction: 'top', sticky: true })
          .bindPopup(`
            <div style="min-width:205px">
              <div style="color:${isObjDone ? '#34d399' : color};font-weight:700;margin-bottom:2px">${isObjDone ? '✓ ' : ''}[${code}] ${escapeHtml(ot.name)}</div>
              <div style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">${escapeHtml(poly.description)}</div>
              <div style="margin-top:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${buildMapObjToggleBtnHtml(ot.id, poly.objId, isObjDone)}
                <button type="button" data-select-map-task="${escapeHtml(ot.id)}" style="background:${color};color:#0b0f17;font-weight:700;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">このタスクを選択</button>
              </div>
              <div style="margin-top:6px;display:flex;gap:10px"><a href="${escapeHtml(getWikiUrl(ot))}" target="_blank" rel="noopener noreferrer" style="color:#f59e0b;text-decoration:underline;font-weight:600">海外Wiki ↗</a><a href="${escapeHtml(getJpWikiUrl(ot))}" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;font-weight:600">日本Wiki ↗</a></div>
            </div>
          `)
          .addTo(runtime.overlayLayerGroup);
        polyLayer._eftBaseStyle = polyStyle;
        polyLayer.on('mouseover', () => setTaskMapHoverHighlight(ot.id));
        polyLayer.on('mouseout', () => setTaskMapHoverHighlight(null));
        reg.polygons.push(polyLayer);
      }

      for (const pt of mapPoints) {
        activeDrawnPoints++;
        const isObjDone = isObjectiveDoneOnMap(ot.id, pt.objId);
        const ll = worldToLatLng(pt.position, cfg);
        if (isManualMap) focusPoints.push(ll);
        const pinLabel = isObjDone ? `✓${code}${pt.objNum}` : `${code}${pt.objNum}`;
        const icon = L.divIcon({
          className: '',
          html: `<div class="eft-pin-active ${isObjDone ? 'is-done' : ''}" style="--pin-color:${color}">${escapeHtml(pinLabel)}</div>`,
          iconSize: [26, 20],
          iconAnchor: [13, 10]
        });
        const marker = L.marker(ll, { icon })
          .bindTooltip(`${isObjDone ? '✓ ' : ''}[${code}] ${escapeHtml(ot.name)} (#${pt.objNum})`, { direction: 'top', offset: [0, -10] })
          .bindPopup(`
            <div style="min-width:205px">
              <div style="color:${isObjDone ? '#34d399' : color};font-weight:700;margin-bottom:2px">${isObjDone ? '✓ ' : ''}[${code}] ${escapeHtml(ot.name)}</div>
              <div style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">目標 #${pt.objNum}: ${escapeHtml(pt.description)}</div>
              <div style="margin-top:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${buildMapObjToggleBtnHtml(ot.id, pt.objId, isObjDone)}
                <button type="button" data-select-map-task="${escapeHtml(ot.id)}" style="background:${color};color:#0b0f17;font-weight:700;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">このタスクを選択</button>
              </div>
              <div style="margin-top:6px;display:flex;gap:10px"><a href="${escapeHtml(getWikiUrl(ot))}" target="_blank" rel="noopener noreferrer" style="color:#f59e0b;text-decoration:underline;font-weight:600">海外Wiki ↗</a><a href="${escapeHtml(getJpWikiUrl(ot))}" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;font-weight:600">日本Wiki ↗</a></div>
            </div>
          `)
          .addTo(runtime.overlayLayerGroup);
        marker.on('mouseover', () => setTaskMapHoverHighlight(ot.id));
        marker.on('mouseout', () => setTaskMapHoverHighlight(null));
        reg.markers.push(marker);
      }
    }
  }

  // Render compact active task legend bar under map
  const legendBar = document.getElementById('mapActiveLegendBar');
  if (legendBar) {
    if (activeLegendEntries.length > 0) {
      legendBar.classList.remove('hidden');
      legendBar.innerHTML = [
        `<span class="text-[10px] text-gray-400 shrink-0 mr-0.5">他進行中:</span>`,
        ...activeLegendEntries.map(({ task: ot, color, code }) => `
          <button type="button" data-legend-task-id="${escapeHtml(ot.id)}" title="${escapeHtml(ot.name)}（クリックで選択）" class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-eft-bg border border-eft-border hover:border-gray-400 text-gray-200 shrink-0 transition-all cursor-pointer">
            <span class="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9.5px] font-extrabold text-gray-950 leading-none" style="background:${color}">${escapeHtml(code)}</span>
            <span class="max-w-[130px] truncate">${escapeHtml(ot.name)}</span>
          </button>
        `)
      ].join('');
    } else {
      legendBar.classList.add('hidden');
      legendBar.innerHTML = '';
    }
  }

  // 2. Draw selected task polygons (amber) if it belongs to this map
  let selPolys = 0;
  let selPoints = 0;
  if (selectedBelongsToMap) {
    const selBaseStyle = { color: '#f59e0b', weight: 2, dashArray: null, fillColor: '#f59e0b', fillOpacity: 0.28, opacity: 1 };
    const selReg = { markers: [], polygons: [], isSelected: true, color: '#f59e0b', baseStyle: selBaseStyle };
    runtime.taskMapHighlightRegistry.set(task.id, selReg);

    for (const poly of selectedGeom.polygons) {
      if (poly.mapKey && taskMaps.length > 0 && poly.mapKey !== mapKey) continue;
      selPolys++;
      const isObjDone = isObjectiveDoneOnMap(task.id, poly.objId);
      const latlngs = poly.outline.map(p => worldToLatLng(p, cfg));
      latlngs.forEach(ll => focusPoints.push(ll));
      const polyStyle = isObjDone
        ? { color: '#10b981', weight: 1.5, dashArray: '4 4', fillColor: '#10b981', fillOpacity: 0.08, opacity: 0.38, isDone: true }
        : { ...selBaseStyle, isDone: false };
      const selPoly = L.polygon(latlngs, polyStyle)
        .bindTooltip(`${isObjDone ? '✓ 完了済 ' : ''}[選択中] ${escapeHtml(task.name)}`, { direction: 'top', sticky: true })
        .bindPopup(`
          <div style="min-width:195px">
            <div style="color:${isObjDone ? '#34d399' : '#c8a258'};font-weight:700;margin-bottom:2px">${isObjDone ? '✓ ' : ''}目標 #${poly.objNum} エリア</div>
            <div style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">${escapeHtml(poly.description)}</div>
            ${typeof poly.height === 'number' ? `<div style="color:#9ca3af;margin-top:4px;font-size:11px">高さ (Y): ${poly.height.toFixed(1)}m</div>` : ''}
            <div style="margin-top:8px">${buildMapObjToggleBtnHtml(task.id, poly.objId, isObjDone)}</div>
          </div>
        `).addTo(runtime.overlayLayerGroup);
      selPoly._eftBaseStyle = polyStyle;
      selPoly.on('mouseover', () => setTaskMapHoverHighlight(task.id));
      selPoly.on('mouseout', () => setTaskMapHoverHighlight(null));
      selReg.polygons.push(selPoly);
    }

    // 3. Draw selected task markers (numbered pins & spawn markers)
    for (const pt of selectedGeom.points) {
      if (pt.mapKey && taskMaps.length > 0 && pt.mapKey !== mapKey) continue;
      selPoints++;
      const isObjDone = isObjectiveDoneOnMap(task.id, pt.objId);
      const ll = worldToLatLng(pt.position, cfg);
      focusPoints.push(ll);
      const isSpawn = pt.kind === 'spawn';
      const pinText = isObjDone ? `✓${pt.objNum}` : `${pt.objNum}`;
      const icon = L.divIcon({
        className: '',
        html: isSpawn
          ? `<div class="eft-pin-spawn ${isObjDone ? 'is-done' : ''}">${pinText}</div>`
          : `<div class="eft-pin ${isObjDone ? 'is-done' : ''}">${pinText}</div>`,
        iconSize: isSpawn ? [22, 22] : [26, 26],
        iconAnchor: isSpawn ? [11, 11] : [13, 13]
      });

      const selMarker = L.marker(ll, { icon, zIndexOffset: isObjDone ? 100 : 300 })
        .bindTooltip(`${isObjDone ? '✓ 完了済 ' : ''}[選択中] ${escapeHtml(task.name)} (#${pt.objNum})`, { direction: 'top', offset: [0, -12] })
        .bindPopup(`
          <div style="min-width:205px">
            <div style="color:${isObjDone ? '#34d399' : '#c8a258'};font-weight:700;margin-bottom:2px">
              ${isObjDone ? '✓ ' : ''}目標 #${pt.objNum} ${isSpawn ? '（アイテム湧き候補）' : '（目標地点）'}
            </div>
            <div style="${isObjDone ? 'text-decoration:line-through;color:#9ca3af' : ''}">${escapeHtml(pt.description)}</div>
            <div style="color:#9ca3af;margin-top:4px;font-size:11px">
              座標: X:${pt.position.x.toFixed(1)}, Y:${(pt.position.y ?? 0).toFixed(1)}, Z:${pt.position.z.toFixed(1)}
            </div>
            <div style="margin-top:8px">${buildMapObjToggleBtnHtml(task.id, pt.objId, isObjDone)}</div>
            <div style="margin-top:6px;display:flex;gap:10px"><a href="${escapeHtml(getWikiUrl(task))}" target="_blank" rel="noopener noreferrer" style="color:#f59e0b;text-decoration:underline;font-weight:600">海外Wiki ↗</a><a href="${escapeHtml(getJpWikiUrl(task))}" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;font-weight:600">日本Wiki ↗</a></div>
          </div>
        `)
        .addTo(runtime.overlayLayerGroup);
      selMarker.on('mouseover', () => setTaskMapHoverHighlight(task.id));
      selMarker.on('mouseout', () => setTaskMapHoverHighlight(null));
      selReg.markers.push(selMarker);
    }
  }

  const fitToCurrentView = (animate) => {
    if (!runtime.leafletMap) return;
    const el = document.getElementById('leafletMap');
    if (!el || el.clientWidth === 0 || el.clientHeight === 0) return;
    if (runtime.currentMapBounds) {
      applyMapViewportConstraints(runtime.leafletMap, el, runtime.currentMapBounds, 14, true, !!animate);
    }
  };

  if (isManualMap && !selectedBelongsToMap) {
    if (focusPoints.length > 0) {
      coordBadge.textContent = `進行中 ${activeDrawnTasks}件 (領域${activeDrawnPolys}/地点${activeDrawnPoints})`;
      coordBadge.className = 'text-[11px] px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/40 text-blue-300 whitespace-nowrap font-medium';
      emptyOverlay.classList.add('hidden');
      runtime.lastFocusBounds = L.latLngBounds(focusPoints);
    } else {
      coordBadge.textContent = '進行中タスクなし';
      coordBadge.className = 'text-[11px] px-2 py-0.5 rounded-full bg-eft-bg border border-eft-border text-gray-400 whitespace-nowrap';
      emptyText.textContent = `${mapDisplayName} で「進行中」かつ座標のあるタスクは現在ありません。タスクを進行中にするとここに位置が表示されます。`;
      emptyOverlay.classList.remove('hidden');
    }
  } else if (focusPoints.length > 0) {
    coordBadge.textContent = `描画中: 領域${selPolys} / 地点${selPoints}`;
    coordBadge.className = 'text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 whitespace-nowrap font-medium';
    emptyOverlay.classList.add('hidden');
    runtime.lastFocusBounds = L.latLngBounds(focusPoints);
  } else {
    coordBadge.textContent = '座標データなし';
    coordBadge.className = 'text-[11px] px-2 py-0.5 rounded-full bg-eft-bg border border-eft-border text-gray-400 whitespace-nowrap';
    emptyText.textContent = state.isLive
      ? `「${task?.name || ''}」にはマップ座標データがありません（納品・討伐数・レベル到達などの目標です）。左の「座標あり」ボタンで位置表示できるタスクだけ絞り込めます。`
      : 'オフラインサンプル表示中のため座標は未取得です。API接続時に json.tarkov.dev の実座標と公式SVGマップが自動描画されます。';
    emptyOverlay.classList.remove('hidden');
  }

  fitToCurrentView(false);
  requestAnimationFrame(() => fitToCurrentView(false));
  setTimeout(() => fitToCurrentView(false), 120);
}

export function focusObjectiveOnMap(task, objId) {
  if (!task) return;
  const maps = getTaskMaps(task);
  const geom = extractTaskGeometry(task);
  const objPoints = geom.points.filter(p => p.objId === objId);
  const objPolys = geom.polygons.filter(p => p.objId === objId);
  if (objPoints.length === 0 && objPolys.length === 0) {
    showToast('この目標には個別の座標がありません');
    return;
  }

  // Prefer staying on the currently displayed map if this objective has locations here;
  // otherwise switch to the objective's map (helpful for multi-map tasks)
  const hasOnCurrent = objPoints.some(p => !p.mapKey || p.mapKey === runtime.currentDisplayedMapKey)
    || objPolys.some(p => !p.mapKey || p.mapKey === runtime.currentDisplayedMapKey);
  const targetMapKey = hasOnCurrent
    ? runtime.currentDisplayedMapKey
    : (objPoints.find(p => p.mapKey)?.mapKey || objPolys.find(p => p.mapKey)?.mapKey || maps[0]?.normalizedName || runtime.currentDisplayedMapKey);

  const switched = Boolean(targetMapKey && targetMapKey !== runtime.currentDisplayedMapKey);
  if (switched) {
    state.manualMapKey = targetMapKey;
    renderInteractiveMap(task);
  }

  const cfg = state.mapsConfig[targetMapKey] || null;
  const pts = [];
  objPoints.filter(p => !p.mapKey || p.mapKey === targetMapKey).forEach(p => pts.push(worldToLatLng(p.position, cfg)));
  objPolys.filter(p => !p.mapKey || p.mapKey === targetMapKey).forEach(poly => poly.outline.forEach(o => pts.push(worldToLatLng(o, cfg))));

  const zoomToPts = () => {
    if (!runtime.leafletMap || pts.length === 0) return;
    runtime.leafletMap.invalidateSize(false);
    const fullBounds = runtime.currentMapBounds ? L.latLngBounds(runtime.currentMapBounds) : L.latLngBounds(pts);
    const baseZoom = runtime.leafletMap.getBoundsZoom(fullBounds, false, L.point(16, 16));
    runtime.leafletMap.fitBounds(L.latLngBounds(pts).pad(0.55), { maxZoom: Math.max(baseZoom + 1.5, 2.5), padding: [24, 24], animate: true });
  };
  if (switched) {
    setTimeout(zoomToPts, 140);
  } else {
    zoomToPts();
  }
}

// --- Cache & Static JSON API ---

export function populateFilterDropdowns() {
  const traderSelect = document.getElementById('traderFilter');
  const mapSelect = document.getElementById('mapFilter');
  const prevTrader = state.traderFilter;
  const prevMap = state.mapFilter;

  const traders = new Map();
  const mapsByLabel = new Map(); // labelLower -> { key, label }
  for (const t of state.tasks) {
    if (t.trader?.name) traders.set(t.trader.normalizedName || t.trader.name, t.trader.name);
    for (const m of getTaskMaps(t)) {
      const labelKey = m.name.trim().toLowerCase();
      if (!mapsByLabel.has(labelKey)) {
        mapsByLabel.set(labelKey, { key: m.name.trim(), label: m.name.trim() });
      }
    }
  }

  traderSelect.innerHTML = '<option value="all">全トレーダー</option>' +
    Array.from(traders.entries()).sort((a, b) => a[1].localeCompare(b[1], 'ja'))
      .map(([k, v]) => `<option value="${escapeHtml(k)}">${escapeHtml(v)}</option>`).join('');
  traderSelect.value = traders.has(prevTrader) ? prevTrader : 'all';
  state.traderFilter = traderSelect.value;

  const uniqueMaps = Array.from(mapsByLabel.values()).sort((a, b) => a.label.localeCompare(b.label, 'ja'));
  const validMapKeys = new Set(uniqueMaps.map(m => m.key));
  mapSelect.innerHTML = '<option value="all">全マップ</option><option value="__any__">マップ指定なし</option>' +
    uniqueMaps.map(m => `<option value="${escapeHtml(m.key)}">${escapeHtml(m.label)}</option>`).join('');
  mapSelect.value = (prevMap === '__any__' || validMapKeys.has(prevMap)) ? prevMap : 'all';
  state.mapFilter = mapSelect.value;

  populateMapSwitcher();
}

export function populateMapSwitcher() {
  const sel = document.getElementById('mapSwitcherSelect');
  if (!sel) return;
  const byKey = new Map();
  // Seed with official SVG-supported maps so user can always switch to any map
  for (const [k, label] of Object.entries(DEFAULT_MAP_LABELS)) {
    byKey.set(k, label);
  }
  // Prefer localized/API names from loaded tasks
  for (const t of state.tasks) {
    for (const m of getTaskMaps(t)) {
      if (m.normalizedName && (SVG_MAP_FILES[m.normalizedName] || state.mapsConfig[m.normalizedName])) {
        byKey.set(m.normalizedName, m.name);
      }
    }
  }
  const prev = sel.value;
  const items = Array.from(byKey.entries()).sort((a, b) => a[1].localeCompare(b[1], 'ja'));
  sel.innerHTML = items.map(([k, label]) => `<option value="${escapeHtml(k)}">${escapeHtml(label)}</option>`).join('');
  if (byKey.has(prev)) sel.value = prev;
}

export function getFilteredTasks() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.tasks.filter(task => {
    const status = getTaskStatus(task.id);
    const lockInfo = getTaskLockInfo(task);
    if (state.statusFilter === 'unlocked') {
      if (lockInfo.state !== 'unlocked') return false;
    } else if (state.statusFilter === 'locked') {
      if (lockInfo.state !== 'locked') return false;
    } else if (state.statusFilter === 'active') {
      if (status !== 'active') return false;
    } else if (state.statusFilter === 'done') {
      if (status !== 'done') return false;
    }
    if (state.kappaOnly && !task.kappaRequired) return false;
    if (state.hasCoordsOnly && !taskHasCoordinates(task)) return false;

    if (state.traderFilter !== 'all') {
      if ((task.trader?.normalizedName || task.trader?.name || '') !== state.traderFilter) return false;
    }

    if (state.mapFilter !== 'all') {
      const tMaps = getTaskMaps(task);
      if (state.mapFilter === '__any__') {
        if (tMaps.length > 0) return false;
      } else if (!tMaps.some(m => m.name.trim().toLowerCase() === state.mapFilter.trim().toLowerCase() || m.normalizedName === state.mapFilter)) {
        return false;
      }
    }

    if (q) {
      const inName = (task.name || '').toLowerCase().includes(q);
      const inTrader = (task.trader?.name || '').toLowerCase().includes(q);
      const inMap = getTaskMaps(task).some(m => m.name.toLowerCase().includes(q));
      const inObj = Array.isArray(task.objectives) && task.objectives.some(o => (o.description || '').toLowerCase().includes(q));
      if (!inName && !inTrader && !inMap && !inObj) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (state.sortBy === 'level') {
      const d = (a.minPlayerLevel ?? 1) - (b.minPlayerLevel ?? 1);
      return d !== 0 ? d : (a.name || '').localeCompare(b.name || '', 'ja');
    }
    if (state.sortBy === 'trader') {
      const d = (a.trader?.name || '').localeCompare(b.trader?.name || '', 'ja');
      return d !== 0 ? d : (a.minPlayerLevel ?? 1) - (b.minPlayerLevel ?? 1);
    }
    return (a.name || '').localeCompare(b.name || '', 'ja');
  });
  return filtered;
}

export function renderProgress() {
  const total = state.tasks.length;
  let done = 0, active = 0, kappaTotal = 0, kappaDone = 0;
  for (const t of state.tasks) {
    const s = getTaskStatus(t.id);
    if (s === 'done') done++;
    else if (s === 'active') active++;
    if (t.kappaRequired) {
      kappaTotal++;
      if (s === 'done') kappaDone++;
    }
  }
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const kappaPct = kappaTotal > 0 ? Math.round((kappaDone / kappaTotal) * 100) : 0;
  document.getElementById('progressCount').textContent = `${done} / ${total}`;
  document.getElementById('activeCount').textContent = `${active}`;
  document.getElementById('progressPercent').textContent = `${pct}%`;
  document.getElementById('progressBar').style.width = `${pct}%`;
  document.getElementById('kappaProgressCount').textContent = `${kappaDone} / ${kappaTotal}`;
  document.getElementById('kappaProgressPercent').textContent = `${kappaPct}%`;
  document.getElementById('kappaProgressBar').style.width = `${kappaPct}%`;
  let unlockedCnt = 0, lockedCnt = 0;
  for (const t of state.tasks) {
    const li = getTaskLockInfo(t);
    if (li.state === 'unlocked') unlockedCnt++;
    else if (li.state === 'locked') lockedCnt++;
  }
  const labelMap = {
    unlocked: `アンロック(${unlockedCnt})`,
    active: `進行中(${active})`,
    locked: `ロック中(${lockedCnt})`,
    done: `完了(${done})`,
    all: `すべて(${total})`
  };
  document.querySelectorAll('#statusFilterGroup .status-pill').forEach(btn => {
    const k = btn.getAttribute('data-status');
    if (labelMap[k]) btn.textContent = labelMap[k];
  });
}

export function renderTaskList() {
  const container = document.getElementById('taskListContainer');
  const countText = document.getElementById('filteredCountText');
  const filtered = getFilteredTasks();
  countText.textContent = `${filtered.length}件表示中（全${state.tasks.length}件）`;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="py-10 px-4 text-center space-y-2">
        <p class="text-sm text-gray-400">条件に一致するタスクがありません</p>
        <button id="clearAllFiltersBtn" type="button" class="px-3 py-1.5 rounded-lg bg-eft-card border border-eft-border text-xs text-eft-gold">フィルターをリセット</button>
      </div>
    `;
    document.getElementById('clearAllFiltersBtn')?.addEventListener('click', () => {
      state.search = '';
      state.traderFilter = 'all';
      state.mapFilter = 'all';
      state.statusFilter = 'unlocked';
      state.kappaOnly = false;
      state.hasCoordsOnly = false;
      document.getElementById('searchInput').value = '';
      document.getElementById('clearSearchBtn').classList.add('hidden');
      document.getElementById('traderFilter').value = 'all';
      document.getElementById('mapFilter').value = 'all';
      syncFilterVisuals();
      hooks.renderAll();
    });
    return;
  }

  container.innerHTML = filtered.map(task => {
    const status = getTaskStatus(task.id);
    const lockInfo = getTaskLockInfo(task);
    const isLocked = lockInfo.state === 'locked';
    const isSelected = task.id === state.selectedTaskId;
    const maps = getTaskMaps(task);
    const mapLabel = maps.length > 0 ? maps.map(m => m.name).join(', ') : 'Any';
    const hasCoords = taskHasCoordinates(task);
    const objs = Array.isArray(task.objectives) ? task.objectives : [];
    const checkedObjs = objs.filter(o => state.objectives[o.id]).length;

    let statusBtnClass = 'border-gray-600 text-gray-500 hover:border-gray-400';
    let statusIcon = 'circle';
    if (status === 'active') {
      statusBtnClass = 'border-blue-500 bg-blue-500/20 text-blue-400';
      statusIcon = 'play';
    } else if (status === 'done') {
      statusBtnClass = 'border-emerald-500 bg-emerald-500/20 text-emerald-400';
      statusIcon = 'check';
    }

    const cardBorder = isSelected
      ? 'border-eft-gold bg-eft-card ring-1 ring-eft-gold/30'
      : 'border-eft-border/80 bg-eft-bg/60 hover:bg-eft-card/80 hover:border-gray-600';

    const titleClass = status === 'done'
      ? 'text-gray-500 line-through'
      : (isLocked ? 'text-gray-400' : (isSelected ? 'text-eft-gold' : 'text-gray-100'));

    return `
      <div data-task-id="${escapeHtml(task.id)}" class="task-row flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${cardBorder}">
        ${(state.statusFilter === 'active' || state.statusFilter === 'done') ? `<button type="button" data-revert-status="${escapeHtml(task.id)}" title="${state.statusFilter === 'done' ? '進行中に戻す' : 'アンロック（未着手）に戻す'}" class="w-6 h-6 rounded-md border border-eft-border bg-eft-bg hover:bg-eft-hover hover:border-amber-500/60 text-gray-400 hover:text-amber-300 flex items-center justify-center shrink-0 transition-colors"><i data-lucide="undo-2" class="w-3.5 h-3.5"></i></button>` : ''}
        ${status === 'done'
          ? `<span title="完了済み（戻す場合は左の戻るボタンを使用）" class="w-6 h-6 rounded-md border border-emerald-500 bg-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3.5 h-3.5"></i></span>`
          : `<button type="button" data-cycle-status="${escapeHtml(task.id)}" title="${status === 'active' ? '完了にする' : '進行中にする'}" class="w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${statusBtnClass}"><i data-lucide="${statusIcon}" class="w-3.5 h-3.5"></i></button>`
        }
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-semibold truncate ${titleClass}">${escapeHtml(task.name)}</span>
            ${hasCoords ? '<span title="マップに位置を表示できます" class="shrink-0 text-amber-400"><i data-lucide="map-pin" class="w-3.5 h-3.5"></i></span>' : ''}
            ${task.kappaRequired ? '<span class="shrink-0 px-1 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">K</span>' : ''}
          </div>
          <div class="flex items-center gap-1.5 mt-1 text-[11px] text-gray-400 flex-wrap">
            <span class="text-gray-300 font-medium">${escapeHtml(task.trader?.name || 'Unknown')}</span>
            <span class="text-gray-600">•</span>
            <span class="truncate max-w-[120px]">${escapeHtml(mapLabel)}</span>
            <span class="text-gray-600">•</span>
            <span class="${(task.minPlayerLevel ?? 1) > state.playerLevel ? 'text-red-400 font-semibold' : ''}">Lv.${task.minPlayerLevel ?? 1}</span>
            ${objs.length > 0 ? `<span class="text-gray-600">•</span><span>${checkedObjs}/${objs.length}</span>` : ''}
            ${isLocked ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-red-950/60 border border-red-800/40 text-red-300 text-[10px]">🔒 ${escapeHtml(lockInfo.reasons.join(' / '))}</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-0.5 shrink-0">
          <a href="${escapeHtml(getWikiUrl(task))}" target="_blank" rel="noopener noreferrer" data-wiki-link="true" title="海外Wikiで開く" class="px-1.5 py-1 rounded text-[10px] font-bold text-gray-400 hover:text-eft-gold hover:bg-eft-hover">EN</a>
          <a href="${escapeHtml(getJpWikiUrl(task))}" target="_blank" rel="noopener noreferrer" data-wiki-link="true" title="日本Wikiで開く" class="px-1.5 py-1 rounded text-[10px] font-bold text-gray-400 hover:text-emerald-300 hover:bg-eft-hover">JP</a>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

export function renderTaskDetail() {
  const container = document.getElementById('taskDetailContainer');
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (!task) {
    container.innerHTML = '<div class="py-6 text-center text-xs text-gray-400">左のリストからタスクを選択すると、マップ上に位置と詳細が表示されます。</div>';
    renderInteractiveMap(null);
    return;
  }

  const status = getTaskStatus(task.id);
  const lockInfo = getTaskLockInfo(task);
  const maps = getTaskMaps(task);
  const objs = Array.isArray(task.objectives) ? task.objectives : [];
  const reqs = Array.isArray(task.taskRequirements) ? task.taskRequirements.filter(r => r?.task) : [];

  const statusBtn = (key, label, activeCls) => {
    const cls = status === key ? activeCls : 'bg-eft-bg text-gray-400 border-eft-border hover:text-gray-200';
    return `<button type="button" data-set-status="${key}" class="px-2.5 py-1 rounded-md border text-xs font-semibold ${cls}">${label}</button>`;
  };

  container.innerHTML = `
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2 flex-wrap">
        <div class="space-y-1 min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap text-[11px]">
            <span class="px-2 py-0.5 rounded bg-eft-card border border-eft-border text-gray-200 font-semibold">${escapeHtml(task.trader?.name || 'Unknown')}</span>
            <span class="px-2 py-0.5 rounded bg-eft-bg border border-eft-border text-gray-300">Lv.${task.minPlayerLevel ?? 1}</span>
            ${Array.isArray(task.traderLevelReqs) ? task.traderLevelReqs.map(tr => `<span class="px-2 py-0.5 rounded bg-eft-bg border border-eft-border text-amber-200">${escapeHtml(tr.traderName)} LL${tr.level}${tr.requiredPlayerLevel ? ` (Lv.${tr.requiredPlayerLevel})` : ''}</span>`).join('') : ''}
            ${task.experience ? `<span class="px-2 py-0.5 rounded bg-eft-bg border border-eft-border text-emerald-300">+${Number(task.experience).toLocaleString()} EXP</span>` : ''}
            ${task.kappaRequired ? '<span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold">Kappa</span>' : ''}
          </div>
          <h2 class="text-base sm:text-lg font-bold text-gray-100 leading-snug">${escapeHtml(task.name)}</h2>
          ${lockInfo.state === 'locked' ? `<div class="text-[11px] text-red-300 bg-red-950/50 border border-red-800/40 rounded px-2 py-0.5 inline-flex items-center gap-1">🔒 ロック中: ${escapeHtml(lockInfo.reasons.join(' ・ '))}</div>` : ''}
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <div class="flex items-center gap-1">
            ${statusBtn('todo', '未着手', 'bg-gray-700 text-white border-gray-500')}
            ${statusBtn('active', '進行中', 'bg-blue-600/30 text-blue-200 border-blue-500')}
            ${statusBtn('done', '完了', 'bg-emerald-600/30 text-emerald-200 border-emerald-500')}
          </div>
          <a href="${escapeHtml(getWikiUrl(task))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-eft-gold hover:bg-eft-goldHover text-gray-950 text-xs font-bold shrink-0">
            <span>海外Wiki</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
          <a href="${escapeHtml(getJpWikiUrl(task))}" target="_blank" rel="noopener noreferrer" title="日本Wiki (WIKIWIKI.jp) の該当ページを開く" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-eft-card hover:bg-eft-hover border border-eft-gold/50 text-eft-gold text-xs font-bold shrink-0">
            <span>日本Wiki</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
          <a href="${escapeHtml(getJpWikiSearchUrl(task))}" target="_blank" rel="noopener noreferrer" title="ページが見つからない場合は日本Wiki内を検索" class="p-1.5 rounded-lg bg-eft-bg hover:bg-eft-hover border border-eft-border text-gray-400 hover:text-gray-200 shrink-0">
            <i data-lucide="search" class="w-3.5 h-3.5"></i>
          </a>
        </div>
      </div>

      <div class="space-y-1.5">
        ${objs.map((o, i) => {
          const objHasCoord = (Array.isArray(o.zones) && o.zones.length > 0) || (Array.isArray(o.possibleLocations) && o.possibleLocations.some(l => l.positions?.length));
          return `
            <div class="flex items-center gap-2 p-2 rounded-lg bg-eft-bg/70 border border-eft-border/70">
              <span class="w-5 h-5 rounded-full bg-eft-gold/20 border border-eft-gold/50 text-eft-gold text-[11px] font-bold flex items-center justify-center shrink-0">${i + 1}</span>
              <label class="flex items-start gap-2 flex-1 min-w-0 cursor-pointer">
                <input type="checkbox" data-obj-id="${escapeHtml(o.id)}" ${state.objectives[o.id] ? 'checked' : ''} class="mt-0.5 accent-[#c8a258] w-4 h-4 shrink-0" />
                <span class="text-xs leading-snug ${state.objectives[o.id] ? 'line-through text-gray-500' : 'text-gray-200'}">${escapeHtml(o.description)}</span>
              </label>
              ${(() => {
                if (!objHasCoord) return '';
                const oMap = Array.isArray(o.maps) && o.maps[0] ? o.maps[0] : null;
                const oMapLabel = (maps.length > 1 && oMap?.name) ? ` (${oMap.name})` : '';
                return `<button type="button" data-focus-obj="${escapeHtml(o.id)}" title="マップ上でこの目標にズーム" class="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[11px] text-amber-300 font-medium"><i data-lucide="crosshair" class="w-3 h-3"></i>位置${escapeHtml(oMapLabel)}</button>`;
              })()}
            </div>
          `;
        }).join('') || '<p class="text-xs text-gray-500">目標データなし</p>'}
      </div>

      ${reqs.length > 0 ? `
        <div class="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
          <span class="text-gray-400">前提:</span>
          ${reqs.map(r => `<button type="button" data-jump-task="${escapeHtml(r.task.id)}" class="px-2 py-0.5 rounded bg-eft-bg border border-eft-border text-gray-300 hover:border-eft-gold hover:text-eft-gold">${escapeHtml(r.task.name)}</button>`).join('')}
        </div>
      ` : ''}
    </div>
  `;

  container.querySelectorAll('[data-set-status]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.statuses[task.id] = btn.getAttribute('data-set-status');
      saveState();
      hooks.renderAll();
    });
  });

  container.querySelectorAll('[data-obj-id]').forEach(cb => {
    cb.addEventListener('change', () => {
      state.objectives[cb.getAttribute('data-obj-id')] = cb.checked;
      if (cb.checked && getTaskStatus(task.id) === 'todo') state.statuses[task.id] = 'active';
      saveState();
      hooks.renderAll();
    });
  });

  container.querySelectorAll('[data-focus-obj]').forEach(btn => {
    btn.addEventListener('click', () => {
      focusObjectiveOnMap(task, btn.getAttribute('data-focus-obj'));
    });
  });

  container.querySelectorAll('[data-jump-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-jump-task');
      if (state.tasks.some(t => t.id === id)) selectTask(id, false);
    });
  });

  renderInteractiveMap(task);
  if (window.lucide) lucide.createIcons();
}

export function selectTask(taskId, triggerAutoOpen, options = {}) {
  state.selectedTaskId = taskId;
  const nextTask = state.tasks.find(t => t.id === taskId);
  const nextMaps = nextTask ? getTaskMaps(nextTask) : [];
  const currentKey = runtime.currentDisplayedMapKey || state.manualMapKey;
  const belongsToCurrent = Boolean(currentKey) && nextMaps.some(m => m.normalizedName === currentKey);
  if (options.preserveMap || belongsToCurrent) {
    // Stay on the currently viewed map (don't unexpectedly jump away on multi-map tasks or legend clicks)
    state.manualMapKey = currentKey || state.manualMapKey;
  } else {
    // Switch to the selected task's target map
    state.manualMapKey = null;
  }
  renderTaskList();
  renderTaskDetail();
  if (window.innerWidth < 1024) setMobileTab('detail');
  if (triggerAutoOpen && state.autoOpenWiki !== 'off') {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
      const targetUrl = state.autoOpenWiki === 'jp' ? getJpWikiUrl(task) : getWikiUrl(task);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }
}

export function syncFilterVisuals() {
  document.querySelectorAll('#statusFilterGroup .status-pill').forEach(btn => {
    const active = btn.getAttribute('data-status') === state.statusFilter;
    btn.className = active
      ? 'status-pill px-2 py-1 rounded-md text-xs font-medium bg-eft-gold text-gray-950 transition-colors'
      : 'status-pill px-2 py-1 rounded-md text-xs font-medium bg-eft-card text-gray-400 hover:text-gray-200 transition-colors';
  });
  document.getElementById('kappaOnlyBtn').className = state.kappaOnly
    ? 'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-amber-500/20 border border-amber-500/50 text-amber-300'
    : 'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-eft-card border border-eft-border text-gray-400 hover:text-amber-300';
  document.getElementById('hasCoordsBtn').className = state.hasCoordsOnly
    ? 'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-amber-500/20 border border-amber-500/50 text-amber-300'
    : 'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-eft-card border border-eft-border text-gray-400 hover:text-amber-300';
  document.getElementById('modePvpBtn').className = state.gameMode === 'regular' ? 'px-2.5 py-1 rounded-md font-medium bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-medium text-gray-400 hover:text-gray-200';
  document.getElementById('modePveBtn').className = state.gameMode === 'pve' ? 'px-2.5 py-1 rounded-md font-medium bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-medium text-gray-400 hover:text-gray-200';
  document.getElementById('langJaBtn').className = state.lang === 'ja' ? 'px-2 py-1 rounded-md font-medium bg-eft-card text-gray-100' : 'px-2 py-1 rounded-md font-medium text-gray-400 hover:text-gray-200';
  document.getElementById('langEnBtn').className = state.lang === 'en' ? 'px-2 py-1 rounded-md font-medium bg-eft-card text-gray-100' : 'px-2 py-1 rounded-md font-medium text-gray-400 hover:text-gray-200';
  document.getElementById('autoOpenWikiSelect').value = state.autoOpenWiki;
  const lvInput = document.getElementById('playerLevelInput');
  if (lvInput) lvInput.value = String(state.playerLevel);
}

export function setMobileTab(tab) {
  state.mobileTab = tab;
  const leftPane = document.getElementById('leftPane');
  const rightPane = document.getElementById('rightPane');
  const tabList = document.getElementById('mobileTabList');
  const tabDetail = document.getElementById('mobileTabDetail');
  if (tab === 'list') {
    leftPane.classList.remove('hidden'); leftPane.classList.add('flex');
    rightPane.classList.add('hidden'); rightPane.classList.remove('flex');
    tabList.className = 'py-2.5 text-center border-b-2 border-eft-gold text-eft-gold bg-eft-card/40';
    tabDetail.className = 'py-2.5 text-center border-b-2 border-transparent text-gray-400';
  } else {
    leftPane.classList.add('hidden'); leftPane.classList.remove('flex');
    rightPane.classList.remove('hidden'); rightPane.classList.add('flex');
    tabList.className = 'py-2.5 text-center border-b-2 border-transparent text-gray-400';
    tabDetail.className = 'py-2.5 text-center border-b-2 border-eft-gold text-eft-gold bg-eft-card/40';
    setTimeout(() => {
      if (!runtime.leafletMap) return;
      runtime.leafletMap.invalidateSize(false);
      if (runtime.currentMapBounds) {
        runtime.leafletMap.fitBounds(runtime.currentMapBounds, { padding: [10, 10], animate: false });
      }
    }, 60);
  }
}
