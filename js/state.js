// Application state, shared runtime handles, localStorage persistence, and core helpers
import { STORAGE_KEY, MAP_KEY_ALIASES, DEFAULT_MAP_LABELS } from './config.js';

export const runtime = {
  leafletMap: null,
  currentMapKey: null,
  overlayLayerGroup: null,
  lastFocusBounds: null,
  currentMapBounds: null,
  mapResizeObserver: null,
  explorerLeafletMap: null,
  explorerCurrentKey: null,
  explorerLayerGroup: null,
  explorerCanvasRenderer: null,
  explorerMapBounds: null,
  explorerResizeObserver: null,
  explorerSvgElement: null,
  taskMapHighlightRegistry: new Map(),
  currentDisplayedMapKey: 'ground-zero'
};

// Cross-module UI callbacks registered once by main.js to avoid circular imports
export const hooks = {
  renderAll: () => {},
  renderItemsView: () => {},
  renderMapExplorer: () => {},
  populateFilterDropdowns: () => {},
  populateMapSwitcher: () => {},
  populateExplorerMapSelect: () => {},
  selectTask: () => {}
};

export function registerHooks(nextHooks) {
  Object.assign(hooks, nextHooks);
}

export const state = {
  tasks: [],
  mapsConfig: {},       // normalizedName -> { svgUrl, bounds, coordinateRotation, transform }
  isLive: false,
  isLoading: false,
  gameMode: 'regular',
  lang: 'ja',
  search: '',
  traderFilter: 'all',
  mapFilter: 'all',
  statusFilter: 'unlocked',
  playerLevel: 1,
  kappaOnly: false,
  hasCoordsOnly: false,
  showActiveOnMap: true,
  sortBy: 'level',
  autoOpenWiki: 'off',
  selectedTaskId: null,
  manualMapKey: null,
  mobileTab: 'list',
  statuses: {},
  objectives: {},
  mainTab: 'tasks',         // 'tasks' | 'items'
  itemsSubTab: 'collector', // 'collector' | 'task' | 'hideout'
  itemSearch: '',
  itemOnlyIncomplete: false,
  itemFirOnly: false,
  hideoutStationFilter: 'all',
  collectorOwned: {},       // { [itemKey]: boolean }
  taskItemOwned: {},        // { [itemKey]: number }
  hideoutItemOwned: {},     // { [itemKey]: number }
  hideoutLevels: {},        // { [stationId]: number }
  hideoutSelectedStations: {}, // { [stationId]: boolean }
  hideoutSelectionInit: false,
  hideoutStations: [],      // live parsed stations from json.tarkov.dev/{mode}/hideout
  hideoutLive: false,
  hideoutStationsCollapsed: false,
  hideoutShowToMax: false,
  explorerMapKey: 'woods',
  explorerVariantId: null,
  explorerFloor: 'all',
  explorerAvailableFloors: [], // [{ id, label, heightRange }]
  explorerSidebarOpen: true,
  explorerMapsData: {},     // canonicalMapKey -> { name, raidDuration, players, extracts, transits, spawns, locks, switches, hazards, containers }
  explorerMapsLive: false,
  explorerLayers: {
    activeTasks: true,
    extractPmc: true,
    extractScav: false,
    extractShared: true,
    transits: false,
    spawns: false,
    locks: false,
    switches: false,
    hazards: false,
    lootSafe: true,
    lootStash: true,
    lootJacket: false,
    lootPc: false,
    lootMed: false,
    lootWeapon: false,
    lootTech: false,
    lootOther: false
  },
  resetArmed: false,
  // Ver 2.0: Allergy Tracker state
  allergySeason: 's2',           // 's2' (4 slots) | 's1' (3 slots)
  allergyStatuses: {},           // itemId -> 'safe' | 'allergy'
  allergyIncludeMedkits: false,
  allergyCategory: 'all',
  allergyStatusFilter: 'all',
  allergySearch: '',
  allergyIcons: {},              // itemId -> 24-hex template id
  allergyIconsLoaded: false,
  allergyIconsLoading: false,
  allergyResetArmed: false,
  // Ver 2.0: Seasonal Modifiers state
  modSeason: 's2',               // 's2' | 's1'
  modSelectedBySeason: { s2: [], s1: [] },
  modFilter: 'all',              // 'all' | 'selected' | 'pos' | 'neg'
  modSort: 'cost',               // 'cost' | 'name'
  modSearch: '',
  modGlobalOpen: true,
};

export function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.statuses && typeof parsed.statuses === 'object') state.statuses = parsed.statuses;
      if (parsed.objectives && typeof parsed.objectives === 'object') state.objectives = parsed.objectives;
      if (parsed.gameMode === 'regular' || parsed.gameMode === 'pve') state.gameMode = parsed.gameMode;
      if (parsed.lang === 'ja' || parsed.lang === 'en') state.lang = parsed.lang;
      if (parsed.autoOpenWiki === 'en' || parsed.autoOpenWiki === 'jp' || parsed.autoOpenWiki === 'off') state.autoOpenWiki = parsed.autoOpenWiki; else if (parsed.autoOpenWiki === true) state.autoOpenWiki = 'en';
      if (typeof parsed.playerLevel === 'number' && parsed.playerLevel >= 1 && parsed.playerLevel <= 79) state.playerLevel = Math.floor(parsed.playerLevel);
      if (parsed.collectorOwned && typeof parsed.collectorOwned === 'object') state.collectorOwned = parsed.collectorOwned;
      if (parsed.taskItemOwned && typeof parsed.taskItemOwned === 'object') state.taskItemOwned = parsed.taskItemOwned;
      if (parsed.hideoutItemOwned && typeof parsed.hideoutItemOwned === 'object') state.hideoutItemOwned = parsed.hideoutItemOwned;
      if (parsed.hideoutLevels && typeof parsed.hideoutLevels === 'object') state.hideoutLevels = parsed.hideoutLevels;
      if (parsed.hideoutSelectedStations && typeof parsed.hideoutSelectedStations === 'object') {
        state.hideoutSelectedStations = parsed.hideoutSelectedStations;
        state.hideoutSelectionInit = true;
      }
      if (parsed.allergySeason === 's1' || parsed.allergySeason === 's2') state.allergySeason = parsed.allergySeason;
      if (parsed.allergyStatuses && typeof parsed.allergyStatuses === 'object') state.allergyStatuses = parsed.allergyStatuses;
      if (typeof parsed.allergyIncludeMedkits === 'boolean') state.allergyIncludeMedkits = parsed.allergyIncludeMedkits;
      if (parsed.modSeason === 's1' || parsed.modSeason === 's2') state.modSeason = parsed.modSeason;
      if (parsed.modSelectedBySeason && typeof parsed.modSelectedBySeason === 'object') {
        state.modSelectedBySeason = {
          s2: Array.isArray(parsed.modSelectedBySeason.s2) ? parsed.modSelectedBySeason.s2 : [],
          s1: Array.isArray(parsed.modSelectedBySeason.s1) ? parsed.modSelectedBySeason.s1 : [],
        };
      }
    }
  } catch (e) {}
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      statuses: state.statuses,
      objectives: state.objectives,
      gameMode: state.gameMode,
      lang: state.lang,
      autoOpenWiki: state.autoOpenWiki,
      playerLevel: state.playerLevel,
      collectorOwned: state.collectorOwned,
      taskItemOwned: state.taskItemOwned,
      hideoutItemOwned: state.hideoutItemOwned,
      hideoutLevels: state.hideoutLevels,
      hideoutSelectedStations: state.hideoutSelectedStations,
      allergySeason: state.allergySeason,
      allergyStatuses: state.allergyStatuses,
      allergyIncludeMedkits: state.allergyIncludeMedkits,
      modSeason: state.modSeason,
      modSelectedBySeason: state.modSelectedBySeason,
    }));
  } catch (e) {}
}

export function showToast(msg) {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  if (!toast || !toastText) return;
  toastText.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    toast.classList.remove('opacity-100', 'translate-y-0');
  }, 2600);
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getTaskStatus(taskId) {
  return state.statuses[taskId] || 'todo';
}

export function getTaskLockInfo(task) {
  if (!task) return { state: 'unlocked', reasons: [] };
  const st = getTaskStatus(task.id);
  if (st === 'done') return { state: 'done', reasons: [] };

  const reasons = [];
  const trReqs = Array.isArray(task.traderLevelReqs) ? task.traderLevelReqs : [];
  let maxTrLv = 0;
  for (const tr of trReqs) {
    const trLv = Number(tr.requiredPlayerLevel || 0);
    if (trLv > maxTrLv) maxTrLv = trLv;
    if (trLv > 0 && state.playerLevel < trLv) {
      reasons.push(`${tr.traderName} LL${tr.level}(Lv.${trLv})`);
    }
  }
  const reqLv = Number(task.minPlayerLevel ?? 1);
  if (state.playerLevel < reqLv && reqLv > maxTrLv) {
    reasons.push(`Lv.${reqLv}必要`);
  }
  if (task.requiredPrestige) {
    reasons.push('Prestige条件あり');
  }

  const taskIdSet = new Set(state.tasks.map(t => t.id));
  const reqs = Array.isArray(task.taskRequirements) ? task.taskRequirements : [];
  const unmetReqs = [];
  for (const req of reqs) {
    if (!req || !req.task || !req.task.id) continue;
    // Skip requirements referencing tasks outside the loaded dataset
    if (!taskIdSet.has(req.task.id)) continue;
    const statuses = Array.isArray(req.status) ? req.status.map(s => String(s).toLowerCase()) : [];
    const needsComplete = statuses.length === 0 || statuses.includes('complete');
    if (needsComplete && getTaskStatus(req.task.id) !== 'done') {
      unmetReqs.push(req.task.name || req.task.id);
    }
  }
  if (unmetReqs.length > 0) {
    reasons.push(`前提未完了 (${unmetReqs.length}件)`);
  }

  return {
    state: reasons.length > 0 ? 'locked' : 'unlocked',
    reasons,
    unmetReqs
  };
}

export function canonicalizeMapKey(norm, name) {
  const raw = String(norm || name || '').trim().toLowerCase();
  if (MAP_KEY_ALIASES[raw]) return MAP_KEY_ALIASES[raw];
  return raw;
}

export function normalizeMapDisplayName(normKey, rawName) {
  const n = String(rawName || '').trim();
  if (normKey === 'ground-zero') return n.replace(/\s*21\+$/i, '').trim() || 'Ground Zero';
  if (normKey === 'factory') return n.replace(/^Night\s+/i, '').trim() || 'Factory';
  return n;
}

export function getTaskMaps(task) {
  const byCanonical = new Map();
  const addMap = (m) => {
    if (!m || !m.name) return;
    const key = canonicalizeMapKey(m.normalizedName, m.name);
    const label = normalizeMapDisplayName(key, m.name);
    if (!byCanonical.has(key)) {
      byCanonical.set(key, { normalizedName: key, name: label });
    }
  };
  if (task?.map) addMap(task.map);
  if (Array.isArray(task?.objectives)) {
    for (const obj of task.objectives) {
      if (Array.isArray(obj.maps)) {
        for (const m of obj.maps) addMap(m);
      }
    }
  }
  return Array.from(byCanonical.values());
}

export function extractTaskGeometry(task) {
  const polygons = [];
  const points = [];
  if (!task || !Array.isArray(task.objectives)) return { polygons, points };

  task.objectives.forEach((obj, idx) => {
    const objNum = idx + 1;
    // 1. Zones (polygons + center pin)
    if (Array.isArray(obj.zones)) {
      for (const z of obj.zones) {
        if (!z || typeof z !== 'object') continue;
        const mapKey = canonicalizeMapKey(z.map?.normalizedName || obj.maps?.[0]?.normalizedName || task.map?.normalizedName || '', z.map?.name || obj.maps?.[0]?.name || task.map?.name || '');
        if (Array.isArray(z.outline) && z.outline.length >= 3) {
          const coords = z.outline.filter(p => p && typeof p.x === 'number' && typeof p.z === 'number');
          if (coords.length >= 3) {
            polygons.push({
              objId: obj.id,
              objNum,
              description: obj.description,
              mapKey,
              outline: coords,
              height: z.position?.y ?? coords[0]?.y
            });
          }
        }
        if (z.position && typeof z.position.x === 'number' && typeof z.position.z === 'number') {
          points.push({
            kind: 'zone',
            objId: obj.id,
            objNum,
            description: obj.description,
            mapKey,
            position: z.position
          });
        }
      }
    }

    // 2. Possible item spawn locations
    if (Array.isArray(obj.possibleLocations)) {
      for (const loc of obj.possibleLocations) {
        if (!loc || typeof loc !== 'object') continue;
        const mapKey = canonicalizeMapKey(loc.map?.normalizedName || obj.maps?.[0]?.normalizedName || task.map?.normalizedName || '', loc.map?.name || obj.maps?.[0]?.name || task.map?.name || '');
        if (Array.isArray(loc.positions)) {
          for (const p of loc.positions) {
            if (p && typeof p.x === 'number' && typeof p.z === 'number') {
              points.push({
                kind: 'spawn',
                objId: obj.id,
                objNum,
                description: obj.description,
                mapKey,
                position: p
              });
            }
          }
        }
      }
    }
  });

  return { polygons, points };
}

export function taskHasCoordinates(task) {
  const g = extractTaskGeometry(task);
  return g.polygons.length > 0 || g.points.length > 0;
}

export function getWikiUrl(task) {
  if (task?.wikiLink && typeof task.wikiLink === 'string' && task.wikiLink.startsWith('http')) {
    return task.wikiLink;
  }
  const base = task?.enName || task?.name || 'Quests';
  const slug = encodeURIComponent(base.replace(/\s+/g, '_'));
  return `https://escapefromtarkov.fandom.com/wiki/${slug}`;
}

export function getJpWikiUrl(task) {
  const traderEn = task?.trader?.enName || task?.trader?.name || '';
  const taskEn = task?.enName || task?.name || '';
  if (!traderEn || !taskEn) return 'https://wikiwiki.jp/eft/%3A%E3%82%BF%E3%82%B9%E3%82%AF%E4%B8%80%E8%A6%A7';
  return `https://wikiwiki.jp/eft/${encodeURIComponent(traderEn)}/${encodeURIComponent(taskEn)}`;
}

export function getJpWikiSearchUrl(task) {
  const q = task?.enName || task?.name || '';
  return `https://wikiwiki.jp/eft/?cmd=search&word=${encodeURIComponent(q)}`;
}

export function getMapWikiUrl(mapName) {
  if (!mapName) return 'https://escapefromtarkov.fandom.com/wiki/Map_of_Tarkov';
  return `https://escapefromtarkov.fandom.com/wiki/Map:${encodeURIComponent(mapName.replace(/\s+/g, '_'))}`;
}

// --- Map Config & Coordinate Projection ---

export function getTaskAlphabetCode(index) {
  let n = index;
  let code = '';
  do {
    code = String.fromCharCode(65 + (n % 26)) + code;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return code;
}

export function isObjectiveDoneOnMap(taskId, objId) {
  return Boolean((objId && state.objectives[objId]) || getTaskStatus(taskId) === 'done');
}

export function copyTextSafe(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  fallbackCopy(text);
  return Promise.resolve();
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
}
