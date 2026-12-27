// Data fetching, caching, and normalization for json.tarkov.dev and maps.json
import {
  FALLBACK_TASKS, SVG_MAP_BASE, SVG_MAP_FILES, MAPS_CONFIG_URLS, JSON_API_BASE,
  KNOWN_CONTAINER_IDS, DEFAULT_MAP_LABELS
} from './config.js';
import {
  state, hooks, showToast, escapeHtml, canonicalizeMapKey, normalizeMapDisplayName
} from './state.js';

export async function loadMapsConfig() {
  for (const url of MAPS_CONFIG_URLS) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const raw = await res.json();
      const mapEntries = Array.isArray(raw) ? raw : Object.values(raw || {});
      const parsed = {};
      for (const entry of mapEntries) {
        if (!entry || typeof entry !== 'object') continue;
        const norm = entry.normalizedName || entry.key || '';
        if (!norm) continue;

        // tarkov-dev maps.json format: { normalizedName, maps: [ { projection: 'interactive', bounds, coordinateRotation, transform, svgPath } ] }
        let interactive = null;
        if (Array.isArray(entry.maps)) {
          interactive = entry.maps.find(m => m.projection === 'interactive' && m.svgPath) || entry.maps.find(m => m.bounds) || entry.maps[0];
        } else if (entry.svg && entry.svg.bounds) {
          interactive = entry.svg;
        } else if (entry.bounds) {
          interactive = entry;
        }

        const rawSvgBounds = Array.isArray(interactive?.svgBounds) ? interactive.svgBounds : interactive?.bounds;
        if (interactive && Array.isArray(rawSvgBounds)) {
          const svgFile = SVG_MAP_FILES[norm];
          const variants = [];
          const seenVariantKeys = new Set();
          const addVariant = (v) => {
            const dedupKey = v.isTile ? `tile::${v.tilePath}` : `svg::${v.svgUrl}`;
            if (seenVariantKeys.has(dedupKey)) return;
            seenVariantKeys.add(dedupKey);
            variants.push(v);
          };

          if (Array.isArray(entry.maps)) {
            entry.maps.forEach((m, idx) => {
              if (!m || typeof m !== 'object') return;
              const svgB = Array.isArray(m.svgBounds) ? m.svgBounds : m.bounds;
              const tileB = Array.isArray(m.bounds) ? m.bounds : m.svgBounds;
              if (!Array.isArray(svgB) && !Array.isArray(tileB)) return;

              const rot = Number(m.coordinateRotation ?? entry.coordinateRotation ?? 0);
              const transform = Array.isArray(m.transform) ? m.transform : (Array.isArray(interactive.transform) ? interactive.transform : null);
              const layers = Array.isArray(m.layers) ? m.layers : [];
              const minZ = typeof m.minZoom === 'number' ? m.minZoom : 1;
              const maxZ = typeof m.maxZoom === 'number' ? m.maxZoom : 6;

              // 1) 2D SVG variant (always add if svgPath exists, or if interactive entry & we have official SVG)
              const resolvedSvgUrl = m.svgPath || (svgFile ? `${SVG_MAP_BASE}/${svgFile}` : '');
              if (m.svgPath || (!m.tilePath && svgFile)) {
                const hasSvgAlready = variants.some(v => !v.isTile);
                const rawLabel = m.source || m.projection || '2D';
                addVariant({
                  id: `${m.key || 'svg'}-2d-${idx}`,
                  label: hasSvgAlready ? `2D (${rawLabel})` : '2Dマップ',
                  isTile: false,
                  tilePath: '',
                  svgUrl: resolvedSvgUrl,
                  svgBounds: svgB || tileB,
                  bounds: tileB || svgB,
                  coordinateRotation: rot,
                  transform,
                  minZoom: minZ,
                  maxZoom: maxZ,
                  layers
                });
              }

              // 2) Satellite / Tile variant (add separately even if the same object also had svgPath!)
              if (m.tilePath) {
                const hasTileAlready = variants.some(v => v.isTile);
                const rawLabel = m.source || m.projection || 'Satellite';
                const isSat = /sat|aerial|ortho/i.test(`${rawLabel} ${m.key || ''} ${m.tilePath}`);
                addVariant({
                  id: `${m.key || 'tile'}-sat-${idx}`,
                  label: hasTileAlready ? `衛星 (${rawLabel})` : (isSat ? '衛星画像' : '衛星 / タイル'),
                  isTile: true,
                  tilePath: m.tilePath,
                  svgUrl: '',
                  svgBounds: tileB || svgB,
                  bounds: tileB || svgB,
                  coordinateRotation: rot,
                  transform,
                  minZoom: minZ,
                  maxZoom: maxZ,
                  layers
                });
              }
            });
          }

          // Ensure a 2D SVG variant exists as primary default whenever we have an official SVG file
          if (!variants.some(v => !v.isTile) && (svgFile || interactive.svgPath)) {
            addVariant({
              id: 'default-svg',
              label: '2Dマップ',
              isTile: false,
              tilePath: '',
              svgUrl: svgFile ? `${SVG_MAP_BASE}/${svgFile}` : (interactive.svgPath || ''),
              svgBounds: rawSvgBounds,
              bounds: Array.isArray(interactive.bounds) ? interactive.bounds : rawSvgBounds,
              coordinateRotation: Number(interactive.coordinateRotation ?? entry.coordinateRotation ?? 0),
              transform: Array.isArray(interactive.transform) ? interactive.transform : null,
              minZoom: 1,
              maxZoom: 6,
              layers: Array.isArray(interactive.layers) ? interactive.layers : []
            });
          }

          // ALWAYS sort so 2D SVG comes first (default initial view), Satellite second
          variants.sort((a, b) => Number(a.isTile) - Number(b.isTile));
          parsed[norm] = {
            normalizedName: norm,
            svgUrl: svgFile ? `${SVG_MAP_BASE}/${svgFile}` : (interactive.svgPath || ''),
            svgBounds: rawSvgBounds,
            bounds: Array.isArray(interactive.bounds) ? interactive.bounds : rawSvgBounds,
            coordinateRotation: Number(interactive.coordinateRotation ?? entry.coordinateRotation ?? 0),
            transform: Array.isArray(interactive.transform) ? interactive.transform : null,
            variants
          };
        }
      }
      if (Object.keys(parsed).length > 0) {
        state.mapsConfig = parsed;
        return;
      }
    } catch (e) {}
  }
}

// Exact tarkov.dev projection formula:
// pixelX = rotate(x, z, coordinateRotation).x * transform[0] + transform[1]
// pixelY = rotate(x, z, coordinateRotation).z * -transform[2] + transform[3]

export function getCacheKey(gameMode, lang) {
  return `tarkov_task_cache_v7_${gameMode}_${lang}`;
}

export function loadCachedTasks(gameMode, lang) {
  try {
    const raw = localStorage.getItem(getCacheKey(gameMode, lang));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length > 10) return parsed;
  } catch (e) {}
  return null;
}

export function saveCachedTasks(gameMode, lang, tasks, sourceLabel) {
  try {
    localStorage.setItem(getCacheKey(gameMode, lang), JSON.stringify({
      updatedAt: new Date().toISOString(),
      source: sourceLabel || 'json.tarkov.dev',
      tasks
    }));
    return true;
  } catch (e) {
    return false;
  }
}

export function formatShortTime(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export function setApiStatusBadge(mode, count, detailMsg) {
  const badge = document.getElementById('apiStatusBadge');
  const banner = document.getElementById('apiNoticeBanner');
  const noticeText = document.getElementById('apiNoticeText');
  if (!badge || !banner) return;

  if (mode === 'loading') {
    badge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap';
    badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>API取得中...';
    banner.classList.add('hidden');
  } else if (mode === 'live') {
    badge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap';
    badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>${escapeHtml(detailMsg || '保存済み')} (${count}件)`;
    banner.classList.add('hidden');
  } else {
    badge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-orange-500/15 text-orange-300 border border-orange-500/30 whitespace-nowrap';
    badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-orange-400"></span>オフライン (${count}件)`;
    if (noticeText) {
      noticeText.textContent = detailMsg
        ? `API取得に失敗したためサンプルを表示しています（詳細: ${detailMsg}）`
        : 'tarkov.dev APIへ接続できなかったため、確認済みのサンプルタスクを表示しています。';
    }
    banner.classList.remove('hidden');
  }
}

function isTaskRecord(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  return ('objectives' in obj || 'trader' in obj || 'minPlayerLevel' in obj || 'wikiLink' in obj || 'kappaRequired' in obj);
}

function isNamedEntityRecord(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  return ('name' in obj || 'normalizedName' in obj) && !Array.isArray(obj.name);
}

function toCollectionResult(container) {
  if (Array.isArray(container)) {
    const list = container.filter(v => v && typeof v === 'object');
    const byId = {};
    for (const item of list) if (item.id) byId[item.id] = item;
    return { list, byId };
  }
  if (container && typeof container === 'object') {
    const list = [];
    const byId = {};
    for (const [k, v] of Object.entries(container)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const rec = { id: v.id || k, ...v };
        list.push(rec);
        byId[rec.id] = rec;
        if (k !== rec.id) byId[k] = rec;
      }
    }
    return { list, byId };
  }
  return { list: [], byId: {} };
}

export function unwrapCollection(payload, preferredKeys, recordCheckFn) {
  if (!payload || typeof payload !== 'object') return { list: [], byId: {} };
  const root = ('data' in payload && payload.data && typeof payload.data === 'object') ? payload.data : payload;
  if (Array.isArray(root)) return toCollectionResult(root);

  if (Array.isArray(preferredKeys)) {
    for (const key of preferredKeys) {
      if (root[key] && typeof root[key] === 'object') {
        const res = toCollectionResult(root[key]);
        if (res.list.length > 0) return res;
      }
    }
  }

  const directVals = Object.values(root).filter(v => v && typeof v === 'object' && !Array.isArray(v));
  const directMatches = recordCheckFn ? directVals.filter(recordCheckFn).length : directVals.length;
  if (directMatches > 0 && directMatches >= Math.min(directVals.length, 3) && directVals.length > 5) {
    return toCollectionResult(root);
  }

  let best = { list: [], byId: {}, score: -1 };
  const inspect = (obj, depth) => {
    if (!obj || typeof obj !== 'object' || depth > 2) return;
    for (const val of Object.values(obj)) {
      if (!val || typeof val !== 'object') continue;
      const cand = toCollectionResult(val);
      if (cand.list.length > 0) {
        const matches = recordCheckFn ? cand.list.filter(recordCheckFn).length : cand.list.length;
        const score = matches > 0 ? matches * 1000 + cand.list.length : cand.list.length;
        if (score > best.score) best = { ...cand, score };
      }
      if (!Array.isArray(val) && depth < 2 && Object.keys(val).length <= 15) inspect(val, depth + 1);
    }
  };
  inspect(root, 0);
  return best.list.length > 0 ? { list: best.list, byId: best.byId } : toCollectionResult(root);
}

export function unwrapDict(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const root = ('data' in payload && payload.data && typeof payload.data === 'object') ? payload.data : payload;
  let strCount = 0;
  for (const v of Object.values(root)) if (typeof v === 'string') strCount++;
  if (strCount > 5) return root;
  let bestDict = root;
  let bestCount = strCount;
  for (const v of Object.values(root)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      let c = 0;
      for (const sv of Object.values(v)) if (typeof sv === 'string') c++;
      if (c > bestCount) { bestCount = c; bestDict = v; }
    }
  }
  return bestDict;
}

export function prettifySlug(slug) {
  if (!slug || typeof slug !== 'string') return '';
  return slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function resolveText(raw, primaryDict, fallbackDict, normalizedFallback) {
  if (typeof raw === 'string' && raw.length > 0) {
    if (primaryDict && typeof primaryDict[raw] === 'string' && primaryDict[raw]) return primaryDict[raw];
    if (fallbackDict && typeof fallbackDict[raw] === 'string' && fallbackDict[raw]) return fallbackDict[raw];
    if (!/^[0-9a-f]{24}(\s+\w+)?$/i.test(raw)) return raw;
  }
  if (normalizedFallback) return prettifySlug(normalizedFallback);
  return typeof raw === 'string' ? raw : '';
}

export async function fetchJsonOptional(url) {
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function fetchFromStaticJsonApi() {
  const mode = state.gameMode;
  const lang = state.lang;

  const tasksRes = await fetch(`${JSON_API_BASE}/${mode}/tasks`, { headers: { Accept: 'application/json' } });
  if (!tasksRes.ok) throw new Error(`json.tarkov.dev HTTP ${tasksRes.status}`);
  const tasksPayload = await tasksRes.json();

  const [
    tradersPayload, mapsPayload,
    tasksDictLang, tasksDictEn,
    tradersDictLang, tradersDictEn,
    mapsDictLang, mapsDictEn
  ] = await Promise.all([
    fetchJsonOptional(`${JSON_API_BASE}/${mode}/traders`),
    fetchJsonOptional(`${JSON_API_BASE}/${mode}/maps`),
    fetchJsonOptional(`${JSON_API_BASE}/regular/tasks_${lang}`),
    lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/tasks_en`),
    fetchJsonOptional(`${JSON_API_BASE}/regular/traders_${lang}`),
    lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/traders_en`),
    fetchJsonOptional(`${JSON_API_BASE}/regular/maps_${lang}`),
    lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/maps_en`)
  ]);

  const { list: rawTasks, byId: rawTasksById } = unwrapCollection(tasksPayload, ['Task', 'tasks', 'Tasks', 'quests'], isTaskRecord);
  const { byId: tradersById } = unwrapCollection(tradersPayload, ['Trader', 'traders', 'Traders'], isNamedEntityRecord);
  const { byId: mapsById } = unwrapCollection(mapsPayload, ['Map', 'maps', 'Maps'], isNamedEntityRecord);

  const tDict = unwrapDict(tasksDictLang);
  const tDictEn = unwrapDict(tasksDictEn);
  const trDict = unwrapDict(tradersDictLang);
  const trDictEn = unwrapDict(tradersDictEn);
  const mDict = unwrapDict(mapsDictLang);
  const mDictEn = unwrapDict(mapsDictEn);

  const resolveTrader = (traderRef) => {
    if (!traderRef) return { id: 'unknown', name: 'Unknown', normalizedName: 'unknown' };
    if (typeof traderRef === 'object' && traderRef.name) {
      return {
        id: traderRef.id || traderRef.name,
        name: resolveText(traderRef.name, trDict, trDictEn, traderRef.normalizedName),
        normalizedName: traderRef.normalizedName || traderRef.id || traderRef.name
      };
    }
    const id = typeof traderRef === 'string' ? traderRef : traderRef.id;
    const trObj = tradersById[id];
    if (!trObj) return { id, name: prettifySlug(id) || 'Unknown', normalizedName: id };
    return {
      id: trObj.id || id,
      name: resolveText(trObj.name, trDict, trDictEn, trObj.normalizedName),
      enName: resolveText(trObj.name, trDictEn, trDict, trObj.normalizedName) || prettifySlug(trObj.normalizedName || id),
      normalizedName: trObj.normalizedName || id
    };
  };

  // Build trader LL -> requiredPlayerLevel lookup from traders payload
  const traderLLPlayerLevel = {};
  for (const [tid, trObj] of Object.entries(tradersById)) {
    if (!trObj || !Array.isArray(trObj.levels)) continue;
    const mapByLL = {};
    for (const lvObj of trObj.levels) {
      if (lvObj && typeof lvObj.level === 'number' && typeof lvObj.requiredPlayerLevel === 'number') {
        mapByLL[lvObj.level] = lvObj.requiredPlayerLevel;
      }
    }
    traderLLPlayerLevel[tid] = mapByLL;
    if (trObj.id) traderLLPlayerLevel[trObj.id] = mapByLL;
    if (trObj.normalizedName) traderLLPlayerLevel[trObj.normalizedName] = mapByLL;
  }

  const resolveMap = (mapRef) => {
    if (!mapRef) return null;
    if (typeof mapRef === 'object' && mapRef.name) {
      return {
        id: mapRef.id || mapRef.name,
        name: resolveText(mapRef.name, mDict, mDictEn, mapRef.normalizedName),
        normalizedName: mapRef.normalizedName || mapRef.id || mapRef.name
      };
    }
    const id = typeof mapRef === 'string' ? mapRef : mapRef.id;
    const mObj = mapsById[id];
    if (!mObj) return { id, name: prettifySlug(id), normalizedName: id };
    return {
      id: mObj.id || id,
      name: resolveText(mObj.name, mDict, mDictEn, mObj.normalizedName),
      normalizedName: mObj.normalizedName || id
    };
  };

  const validRawTasks = rawTasks.filter(raw => raw && typeof raw === 'object' && (isTaskRecord(raw) || raw.name));

  const normalized = validRawTasks.map(raw => {
    const name = resolveText(raw.name, tDict, tDictEn, raw.normalizedName) || raw.id;
    const enName = resolveText(raw.name, tDictEn, tDict, raw.normalizedName) || name;
    const wikiLink = (raw.wikiLink && typeof raw.wikiLink === 'string' && raw.wikiLink.startsWith('http'))
      ? raw.wikiLink
      : `https://escapefromtarkov.fandom.com/wiki/${encodeURIComponent(enName.replace(/\s+/g, '_'))}`;

    const objectives = Array.isArray(raw.objectives)
      ? raw.objectives.map((o, idx) => {
          const objMaps = Array.isArray(o.maps) ? o.maps.map(resolveMap).filter(Boolean) : [];
          const zones = Array.isArray(o.zones)
            ? o.zones.map(z => ({
                id: z.id,
                map: resolveMap(z.map),
                position: z.position || null,
                outline: Array.isArray(z.outline) ? z.outline : []
              }))
            : [];
          const possibleLocations = Array.isArray(o.possibleLocations)
            ? o.possibleLocations.map(loc => ({
                map: resolveMap(loc.map),
                positions: Array.isArray(loc.positions) ? loc.positions : []
              }))
            : [];
          const reqItems = [];
          if (Array.isArray(o.items)) {
            for (const it of o.items) {
              if (typeof it === 'string') reqItems.push({ id: it, name: it });
              else if (it && it.id) reqItems.push({ id: it.id, name: it.name || it.id });
            }
          } else if (o.item) {
            if (typeof o.item === 'string') reqItems.push({ id: o.item, name: o.item });
            else if (o.item.id) reqItems.push({ id: o.item.id, name: o.item.name || o.item.id });
          }
          return {
            id: o.id || `${raw.id}-obj-${idx}`,
            type: o.type || '',
            description: resolveText(o.description, tDict, tDictEn, '') || '目標詳細なし',
            optional: Boolean(o.optional),
            count: typeof o.count === 'number' ? o.count : 1,
            foundInRaid: Boolean(o.foundInRaid),
            reqItems,
            maps: objMaps,
            zones,
            possibleLocations
          };
        })
      : [];

    const taskRequirements = Array.isArray(raw.taskRequirements)
      ? raw.taskRequirements.map(req => {
          const reqTaskId = typeof req.task === 'string' ? req.task : req.task?.id;
          const targetRaw = reqTaskId ? rawTasksById[reqTaskId] : null;
          const reqName = targetRaw
            ? resolveText(targetRaw.name, tDict, tDictEn, targetRaw.normalizedName)
            : (typeof req.task === 'object' && req.task?.name ? resolveText(req.task.name, tDict, tDictEn, '') : reqTaskId);
          return reqTaskId ? { task: { id: reqTaskId, name: reqName || reqTaskId }, status: req.status || [] } : null;
        }).filter(Boolean)
      : [];

    // Parse traderRequirements & traderLevelRequirements (LL -> required PMC level)
    const rawTraderReqs = [
      ...(Array.isArray(raw.traderRequirements) ? raw.traderRequirements : []),
      ...(Array.isArray(raw.traderLevelRequirements) ? raw.traderLevelRequirements : [])
    ];
    const traderLevelReqs = [];
    const seenTrReq = new Set();
    for (const tr of rawTraderReqs) {
      if (!tr || typeof tr !== 'object') continue;
      const reqType = String(tr.requirementType || '').toLowerCase();
      const llVal = typeof tr.level === 'number'
        ? tr.level
        : ((reqType === 'level' || (!reqType && typeof tr.value === 'number' && tr.value >= 1 && tr.value <= 4)) ? tr.value : null);
      if (!llVal || llVal <= 1) continue;
      const trResolved = resolveTrader(tr.trader);
      const key = `${trResolved.id}:${llVal}`;
      if (seenTrReq.has(key)) continue;
      seenTrReq.add(key);
      const llTable = traderLLPlayerLevel[trResolved.id] || traderLLPlayerLevel[trResolved.normalizedName] || {};
      const reqPlayerLevel = typeof llTable[llVal] === 'number' ? llTable[llVal] : null;
      traderLevelReqs.push({
        traderId: trResolved.id,
        traderName: trResolved.name,
        level: llVal,
        requiredPlayerLevel: reqPlayerLevel
      });
    }

    const baseMinLv = Number(raw.minPlayerLevel ?? 0) || 1;
    const maxTraderReqLv = traderLevelReqs.reduce((mx, r) => Math.max(mx, r.requiredPlayerLevel || 0), 0);
    const effectiveMinLevel = Math.max(baseMinLv, maxTraderReqLv);

    return {
      id: raw.id,
      name,
      enName,
      wikiLink,
      minPlayerLevel: effectiveMinLevel,
      traderLevelReqs,
      requiredPrestige: raw.requiredPrestige || null,
      experience: raw.experience ?? 0,
      kappaRequired: Boolean(raw.kappaRequired),
      lightkeeperRequired: Boolean(raw.lightkeeperRequired),
      trader: resolveTrader(raw.trader),
      map: resolveMap(raw.map),
      taskRequirements,
      objectives
    };
  });

  const activeTasks = normalized.filter(Boolean);
  if (activeTasks.length === 0) throw new Error('タスクデータが空でした');
  return activeTasks;
}

export async function fetchStaticRepoTasks(gameMode, lang) {
  try {
    const res = await fetch(`./data/tasks-${gameMode}-${lang}.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const parsed = await res.json();
    if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length > 10) return parsed;
  } catch {}
  return null;
}

export async function fetchTasksFromApi(forceRefresh = false) {
  if (!forceRefresh) {
    // 1. Prefer pre-fetched static JSON in ./data/ (updated via GitHub Actions)
    const repoData = await fetchStaticRepoTasks(state.gameMode, state.lang);
    if (repoData) {
      state.tasks = repoData.tasks;
      state.isLive = true;
      const stamp = formatShortTime(repoData.updatedAt);
      setApiStatusBadge('live', state.tasks.length, stamp ? `静的JSON ${stamp}` : '静的JSON');
      hooks.populateFilterDropdowns();
      const firstWithCoords = state.tasks.find(taskHasCoordinates);
      if (!state.selectedTaskId || !state.tasks.some(t => t.id === state.selectedTaskId)) {
        state.selectedTaskId = firstWithCoords ? firstWithCoords.id : (state.tasks[0]?.id || null);
      }
      hooks.renderAll();
      return;
    }
    // 2. Fallback to browser localStorage cache
    const cached = loadCachedTasks(state.gameMode, state.lang);
    if (cached) {
      state.tasks = cached.tasks;
      state.isLive = true;
      const stamp = formatShortTime(cached.updatedAt);
      setApiStatusBadge('live', state.tasks.length, stamp ? `保存済 ${stamp}` : '保存済み');
      hooks.populateFilterDropdowns();
      const firstWithCoords = state.tasks.find(taskHasCoordinates);
      if (!state.selectedTaskId || !state.tasks.some(t => t.id === state.selectedTaskId)) {
        state.selectedTaskId = firstWithCoords ? firstWithCoords.id : (state.tasks[0]?.id || null);
      }
      hooks.renderAll();
      return;
    }
  }

  state.isLoading = true;
  setApiStatusBadge('loading', 0);
  const reloadIcon = document.querySelector('#reloadApiBtn i');
  if (reloadIcon) reloadIcon.classList.add('animate-spin');

  try {
    const tasks = await fetchFromStaticJsonApi();
    state.tasks = tasks;
    state.isLive = true;
    const saved = saveCachedTasks(state.gameMode, state.lang, tasks, 'json.tarkov.dev');
    const withCoordsCount = tasks.filter(taskHasCoordinates).length;
    setApiStatusBadge('live', state.tasks.length, saved ? '取得・保存済' : 'json.tarkov.dev');
    showToast(`全 ${state.tasks.length} 件取得（うち座標あり ${withCoordsCount} 件）`);
    // Auto-select a task that has map coordinates so user immediately sees pins on map!
    const firstWithCoords = state.tasks.find(taskHasCoordinates);
    if (firstWithCoords) state.selectedTaskId = firstWithCoords.id;
  } catch (err) {
    const existingCache = loadCachedTasks(state.gameMode, state.lang);
    if (existingCache) {
      state.tasks = existingCache.tasks;
      state.isLive = true;
      setApiStatusBadge('live', state.tasks.length, '保存済み(オフライン)');
    } else {
      state.tasks = FALLBACK_TASKS;
      state.isLive = false;
      setApiStatusBadge('fallback', state.tasks.length, err?.message || 'ネットワークエラー');
    }
  } finally {
    state.isLoading = false;
    if (reloadIcon) reloadIcon.classList.remove('animate-spin');
    hooks.populateFilterDropdowns();
    if (!state.selectedTaskId || !state.tasks.some(t => t.id === state.selectedTaskId)) {
      state.selectedTaskId = state.tasks[0]?.id || null;
    }
    hooks.renderAll();
  }
}

export async function fetchHideoutFromApi() {
  const mode = state.gameMode;
  const lang = state.lang;
  try {
    const [hoRes, hoDictLang, hoDictEn, itemsDictLang, itemsDictEn] = await Promise.all([
      fetchJsonOptional(`${JSON_API_BASE}/${mode}/hideout`),
      fetchJsonOptional(`${JSON_API_BASE}/regular/hideout_${lang}`),
      lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/hideout_en`),
      fetchJsonOptional(`${JSON_API_BASE}/regular/items_${lang}`),
      lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/items_en`)
    ]);
    if (!hoRes) return;
    const { list: rawStations } = unwrapCollection(
      hoRes,
      ['HideoutStation', 'hideoutStations', 'hideout', 'stations'],
      (o) => o && typeof o === 'object' && Array.isArray(o.levels)
    );
    const hDict = unwrapDict(hoDictLang);
    const hDictEn = unwrapDict(hoDictEn);
    const iDict = unwrapDict(itemsDictLang);
    const iDictEn = unwrapDict(itemsDictEn);

    const resolveItemLabel = (itemRef) => {
      const id = typeof itemRef === 'string' ? itemRef : (itemRef?.id || '');
      const rawName = typeof itemRef === 'object' ? (itemRef?.name || '') : '';
      if (id) {
        if (typeof iDict[`${id} Name`] === 'string') return iDict[`${id} Name`];
        if (typeof iDict[id] === 'string') return iDict[id];
        if (typeof iDictEn[`${id} Name`] === 'string') return iDictEn[`${id} Name`];
        if (typeof iDictEn[id] === 'string') return iDictEn[id];
      }
      return resolveText(rawName, iDict, iDictEn, id) || id;
    };

    const stations = rawStations
      .filter(s => s && typeof s === 'object' && Array.isArray(s.levels) && s.levels.length > 0)
      .map(s => {
        const name = resolveText(s.name, hDict, hDictEn, s.normalizedName) || s.id;
        const levels = s.levels
          .map(lv => {
            const reqs = Array.isArray(lv.itemRequirements)
              ? lv.itemRequirements.map(r => {
                  const itemId = typeof r.item === 'string' ? r.item : (r.item?.id || '');
                  const count = Number(r.count || r.quantity || 1);
                  const fir = Array.isArray(r.attributes)
                    ? r.attributes.some(a => String(a?.name || '').toLowerCase() === 'foundinraid' && String(a?.value) === 'true')
                    : Boolean(r.foundInRaid);
                  return itemId ? {
                    itemId,
                    name: resolveItemLabel(r.item),
                    count,
                    fir,
                    iconUrl: /^[0-9a-f]{24}$/i.test(itemId) ? `https://assets.tarkov.dev/${itemId}-icon.webp` : ''
                  } : null;
                }).filter(Boolean)
              : [];
            return { level: Number(lv.level || 1), itemRequirements: reqs };
          })
          .sort((a, b) => a.level - b.level);
        const maxLevel = levels.reduce((mx, l) => Math.max(mx, l.level), 0);
        return { id: s.id, name, maxLevel, levels };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'ja'));

    if (stations.length > 0) {
      state.hideoutStations = stations;
      state.hideoutLive = true;
      if (state.mainTab === 'items') hooks.renderItemsView();
  if (state.mainTab === 'map') hooks.renderMapExplorer();
    }
  } catch {}
}

export function classifyLootContainer(nameStr) {
  const s = String(nameStr || '').toLowerCase();
  if (s.includes('safe') || s.includes('金庫') || s.includes('cash register')) return 'lootSafe';
  if (s.includes('stash') || s.includes('cache') || s.includes('buried') || s.includes('スタッシュ')) return 'lootStash';
  if (s.includes('jacket') || s.includes('ジャケット')) return 'lootJacket';
  if (s.includes('pc') || s.includes('computer') || s.includes('パソコン')) return 'lootPc';
  if (s.includes('med') || s.includes('医療')) return 'lootMed';
  if (s.includes('weapon') || s.includes('grenade') || s.includes('ammo') || s.includes('武器')) return 'lootWeapon';
  if (s.includes('tool') || s.includes('technical') || s.includes('supply') || s.includes('工具')) return 'lootTech';
  return 'lootOther';
}

export async function fetchMapDetailsFromApi() {
  const mode = state.gameMode;
  const lang = state.lang;
  try {
    const [mapsRes, mapsDictLang, mapsDictEn, itemsDictLang, itemsDictEn] = await Promise.all([
      fetchJsonOptional(`${JSON_API_BASE}/${mode}/maps`),
      fetchJsonOptional(`${JSON_API_BASE}/regular/maps_${lang}`),
      lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/maps_en`),
      fetchJsonOptional(`${JSON_API_BASE}/regular/items_${lang}`),
      lang === 'en' ? Promise.resolve(null) : fetchJsonOptional(`${JSON_API_BASE}/regular/items_en`)
    ]);
    if (!mapsRes) return;

    const { list: rawMaps } = unwrapCollection(
      mapsRes,
      ['Map', 'maps', 'Maps'],
      (o) => o && typeof o === 'object' && ('extracts' in o || 'normalizedName' in o || 'raidDuration' in o)
    );
    const mDict = unwrapDict(mapsDictLang);
    const mDictEn = unwrapDict(mapsDictEn);
    const iDict = unwrapDict(itemsDictLang);
    const iDictEn = unwrapDict(itemsDictEn);

    const resolveContainerInfo = (ref) => {
      if (!ref) return { label: 'Container', category: 'lootOther' };
      const id = typeof ref === 'string' ? ref : (ref.id || ref.lootContainer || '');
      const rawName = (typeof ref === 'object' && typeof ref.name === 'string') ? ref.name : '';
      const known = KNOWN_CONTAINER_IDS[id];
      const enFromDict = (id && (iDictEn[`${id} Name`] || iDictEn[id] || mDictEn[`${id} Name`] || mDictEn[id])) || '';
      const locFromDict = (id && (iDict[`${id} Name`] || iDict[id] || mDict[`${id} Name`] || mDict[id])) || '';
      const enName = enFromDict || resolveText(rawName, iDictEn, mDictEn, known?.name || '') || known?.name || '';
      const locName = locFromDict || resolveText(rawName, iDict, mDict, enName) || enName || 'Container';
      const category = known ? known.cat : classifyLootContainer(`${enName} ${locName}`);
      return { label: locName, category };
    };

    const parsed = {};
    for (const rm of rawMaps) {
      if (!rm || typeof rm !== 'object') continue;
      const rawNorm = rm.normalizedName || rm.id || '';
      const cKey = canonicalizeMapKey(rawNorm, rm.name);
      if (!cKey || (!SVG_MAP_FILES[cKey] && !state.mapsConfig[cKey])) continue;
      // Prefer primary map variant (avoid overwriting ground-zero with ground-zero-21 if primary already has data)
      if (parsed[cKey] && (rawNorm === 'ground-zero-21' || rawNorm === 'night-factory')) continue;

      const mapName = normalizeMapDisplayName(cKey, resolveText(rm.name, mDict, mDictEn, rawNorm) || DEFAULT_MAP_LABELS[cKey] || cKey);
      const extracts = Array.isArray(rm.extracts) ? rm.extracts.filter(e => e?.position).map(e => ({
        name: resolveText(e.name, mDict, mDictEn, e.id) || 'Extract',
        faction: String(e.faction || 'pmc').toLowerCase(),
        position: e.position
      })) : [];

      const transits = Array.isArray(rm.transits) ? rm.transits.filter(t => t?.position).map(t => ({
        name: resolveText(t.description || t.name, mDict, mDictEn, t.id) || 'Transit',
        position: t.position
      })) : [];

      const spawns = Array.isArray(rm.spawns) ? rm.spawns.filter(s => s?.position).map(s => ({
        sides: Array.isArray(s.sides) ? s.sides : [],
        categories: Array.isArray(s.categories) ? s.categories : [],
        position: s.position
      })) : [];

      const locks = Array.isArray(rm.locks) ? rm.locks.filter(l => l?.position).map(l => {
        const keyId = typeof l.key === 'string' ? l.key : (l.key?.id || '');
        const keyName = keyId ? (iDict[`${keyId} Name`] || iDict[keyId] || iDictEn[`${keyId} Name`] || iDictEn[keyId] || '') : '';
        return {
          lockType: l.lockType || 'Key',
          keyName,
          needsPower: Boolean(l.needsPower),
          position: l.position
        };
      }) : [];

      const switches = Array.isArray(rm.switches) ? rm.switches.filter(sw => sw?.position).map(sw => ({
        name: resolveText(sw.name, mDict, mDictEn, sw.id) || 'Switch',
        position: sw.position
      })) : [];

      const hazards = Array.isArray(rm.hazards) ? rm.hazards.filter(h => h?.position || (Array.isArray(h?.outline) && h.outline.length >= 3)).map(h => ({
        hazardType: h.hazardType || 'hazard',
        name: resolveText(h.name, mDict, mDictEn, h.hazardType) || 'Hazard',
        position: h.position || null,
        outline: Array.isArray(h.outline) ? h.outline : []
      })) : [];

      const containers = Array.isArray(rm.lootContainers) ? rm.lootContainers.filter(lc => lc?.position).map(lc => {
        const info = resolveContainerInfo(lc.lootContainer || lc.container || lc.lootContainerId);
        return {
          name: info.label,
          category: info.category,
          position: lc.position
        };
      }) : [];

      parsed[cKey] = {
        key: cKey,
        name: mapName,
        raidDuration: rm.raidDuration || null,
        players: rm.players || null,
        extracts,
        transits,
        spawns,
        locks,
        switches,
        hazards,
        containers
      };
    }

    if (Object.keys(parsed).length > 0) {
      state.explorerMapsData = parsed;
      state.explorerMapsLive = true;
      hooks.populateExplorerMapSelect();
      if (state.mainTab === 'map') hooks.renderMapExplorer();
    }
  } catch {}
}
