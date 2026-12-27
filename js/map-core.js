// Shared Tarkov coordinate projection, Leaflet CRS/viewport clamping, and hover highlight helpers
import { runtime, escapeHtml } from './state.js';

export function applyRotation(pos, rotationDeg) {
  const deg = Number(rotationDeg || 0);
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = pos.x * cos - pos.z * sin;
  const rz = pos.x * sin + pos.z * cos;
  return [rz, rx]; // Leaflet [lat, lng]
}

export function worldToLatLng(pos, cfg) {
  return applyRotation(pos, cfg?.coordinateRotation || 0);
}

export function rawBoundsToLeaflet(b, rot) {
  if (!Array.isArray(b) || b.length < 2) return null;
  const p0 = applyRotation({ x: b[0][0], z: b[0][1] }, rot);
  const p1 = applyRotation({ x: b[1][0], z: b[1][1] }, rot);
  return [
    [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1])],
    [Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])]
  ];
}

export function getLeafletBoundsFromConfig(cfg) {
  const rot = cfg?.coordinateRotation || 0;
  const b = cfg?.svgBounds || cfg?.bounds;
  return rawBoundsToLeaflet(b, rot) || [[-500, -500], [500, 500]];
}

export function getFitLeafletBoundsFromConfig(cfg) {
  const rot = cfg?.coordinateRotation || 0;
  const bSvg = rawBoundsToLeaflet(cfg?.svgBounds, rot);
  const bMap = rawBoundsToLeaflet(cfg?.bounds, rot);
  if (bSvg && bMap) {
    return [
      [Math.min(bSvg[0][0], bMap[0][0]), Math.min(bSvg[0][1], bMap[0][1])],
      [Math.max(bSvg[1][0], bMap[1][0]), Math.max(bSvg[1][1], bMap[1][1])]
    ];
  }
  return bSvg || bMap || [[-500, -500], [500, 500]];
}

export function buildCrsForMap(cfg) {
  if (cfg && Array.isArray(cfg.transform) && cfg.transform.length === 4) {
    const [a, b, c, d] = cfg.transform;
    return L.Util.extend({}, L.CRS.Simple, {
      transformation: new L.Transformation(a, b, -c, d)
    });
  }
  return L.CRS.Simple;
}

// Lock minZoom to the exact 100% full-map fit zoom and clamp panning to map bounds
export function applyMapViewportConstraints(map, container, rawBounds, paddingPx = 20, fitNow = false, animate = false) {
  if (!map || !container || !rawBounds) return;
  const rect = container.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  map.invalidateSize(false);
  const latLngBounds = L.latLngBounds(rawBounds);
  const clampBounds = latLngBounds.pad(0.05);
  map.setMinZoom(-5);
  const rawFitZoom = map.getBoundsZoom(latLngBounds, false, L.point(paddingPx * 2, paddingPx * 2));
  const minZ = Math.floor(rawFitZoom * 10) / 10;
  map.setMinZoom(minZ);
  map.setMaxBounds(clampBounds);
  const isLoaded = Boolean(map._loaded);
  if (fitNow || !isLoaded) {
    map.setView(latLngBounds.getCenter(), minZ, { animate: Boolean(fitNow && animate && isLoaded) });
  } else {
    if (map.getZoom() < minZ) map.setZoom(minZ, { animate: false });
    map.panInsideBounds(clampBounds, { animate: false });
  }
}

export function setTaskMapHoverHighlight(targetTaskId) {
  for (const [tid, entry] of runtime.taskMapHighlightRegistry.entries()) {
    const isTarget = Boolean(targetTaskId) && tid === targetTaskId;
    const isDim = Boolean(targetTaskId) && tid !== targetTaskId;

    for (const m of entry.markers) {
      const el = m.getElement();
      const pin = el ? el.querySelector('.eft-pin-active, .eft-pin, .eft-pin-spawn') : null;
      if (pin) {
        pin.classList.toggle('is-highlighted', isTarget);
        pin.classList.toggle('is-dimmed', isDim);
      }
      if (typeof m.setZIndexOffset === 'function') {
        m.setZIndexOffset(isTarget ? 1000 : (entry.isSelected ? 300 : 0));
      }
    }
    for (const p of entry.polygons) {
      const pBase = p._eftBaseStyle || entry.baseStyle;
      if (isTarget) {
        p.setStyle({ weight: 3.5, dashArray: pBase.isDone ? '4 4' : null, fillOpacity: pBase.isDone ? 0.22 : 0.42, opacity: pBase.isDone ? 0.75 : 1 });
        if (p.bringToFront) p.bringToFront();
      } else if (isDim) {
        p.setStyle({ weight: 1, fillOpacity: 0.05, opacity: 0.22 });
      } else {
        p.setStyle(pBase);
      }
    }
  }

  const legendBar = document.getElementById('mapActiveLegendBar');
  if (legendBar) {
    legendBar.querySelectorAll('[data-legend-task-id]').forEach(chip => {
      const cid = chip.getAttribute('data-legend-task-id');
      chip.classList.toggle('ring-1', Boolean(targetTaskId) && cid === targetTaskId);
      chip.classList.toggle('ring-white', Boolean(targetTaskId) && cid === targetTaskId);
      chip.classList.toggle('opacity-40', Boolean(targetTaskId) && cid !== targetTaskId);
    });
  }
}

export function buildMapObjToggleBtnHtml(taskId, objId, isDone) {
  if (!objId) return '';
  if (isDone) {
    return `<button type="button" data-toggle-map-obj="${escapeHtml(objId)}" data-toggle-map-task="${escapeHtml(taskId)}" style="background:rgba(16,185,129,0.22);color:#6ee7b7;border:1px solid rgba(16,185,129,0.55);font-weight:700;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">✓ 完了済み（解除）</button>`;
  }
  return `<button type="button" data-toggle-map-obj="${escapeHtml(objId)}" data-toggle-map-task="${escapeHtml(taskId)}" style="background:#10b981;color:#052e16;border:1px solid #34d399;font-weight:700;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer">✓ この目標を完了</button>`;
}
