// Application entry point: registers cross-module hooks, binds UI listeners, and boots the app
import { FALLBACK_TASKS } from './config.js';
import {
  state, runtime, registerHooks, loadSavedState, saveState, showToast, copyTextSafe, getTaskStatus
} from './state.js';
import { applyMapViewportConstraints, setTaskMapHoverHighlight } from './map-core.js';
import {
  loadMapsConfig, fetchTasksFromApi, fetchHideoutFromApi, fetchMapDetailsFromApi
} from './api.js';
import {
  toggleObjectiveFromMap, renderInteractiveMap, populateFilterDropdowns, populateMapSwitcher,
  renderProgress, renderTaskList, renderTaskDetail, selectTask, syncFilterVisuals, setMobileTab
} from './tasks.js';
import {
  getActiveHideoutStations, ensureHideoutSelectionSeeded, renderHideoutStationsBar, renderItemsView
} from './items.js';
import {
  populateExplorerMapSelect, fitExplorerMapToFull, applyExplorerSvgFloor, renderMapExplorer
} from './map-explorer.js';
import {
  ensureAllergyIconsLoaded, renderAllergyView, initAllergyListeners
} from './allergy.js';
import {
  renderModifiersView, initModifiersListeners
} from './modifiers.js';
import {
  renderPatchesView, initPatchesListeners, applyPatchUrlParams
} from './patches.js';

registerHooks({
  renderAll,
  renderItemsView,
  renderMapExplorer,
  populateFilterDropdowns,
  populateMapSwitcher,
  populateExplorerMapSelect,
  selectTask
});

function setMainTab(tab) {
  state.mainTab = tab;
  const tasksWs = document.getElementById('tasksWorkspace');
  const itemsWs = document.getElementById('itemsWorkspace');
  const mapWs = document.getElementById('mapExplorerWorkspace');
  const allergyWs = document.getElementById('allergyWorkspace');
  const modWs = document.getElementById('modifiersWorkspace');
  const patchesWs = document.getElementById('patchesWorkspace');
  const mobileBar = document.getElementById('mobileTasksTabBar');
  const btnTasks = document.getElementById('mainTabTasksBtn');
  const btnItems = document.getElementById('mainTabItemsBtn');
  const btnMap = document.getElementById('mainTabMapBtn');
  const btnAllergy = document.getElementById('mainTabAllergyBtn');
  const btnMod = document.getElementById('mainTabModifiersBtn');
  const btnPatches = document.getElementById('mainTabPatchesBtn');

  const activeCls = 'inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors bg-eft-gold text-gray-950 shadow-sm';
  const inactiveCls = 'inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors text-gray-300 hover:text-white hover:bg-eft-card';

  tasksWs.classList.toggle('hidden', tab !== 'tasks');
  if (mobileBar) mobileBar.classList.toggle('hidden', tab !== 'tasks');

  itemsWs.classList.toggle('hidden', tab !== 'items');
  itemsWs.classList.toggle('flex', tab === 'items');

  mapWs.classList.toggle('hidden', tab !== 'map');
  mapWs.classList.toggle('flex', tab === 'map');

  allergyWs.classList.toggle('hidden', tab !== 'allergy');
  allergyWs.classList.toggle('flex', tab === 'allergy');

  modWs.classList.toggle('hidden', tab !== 'modifiers');
  modWs.classList.toggle('flex', tab === 'modifiers');

  if (patchesWs) {
    patchesWs.classList.toggle('hidden', tab !== 'patches');
    patchesWs.classList.toggle('flex', tab === 'patches');
  }

  btnTasks.className = tab === 'tasks' ? activeCls : inactiveCls;
  btnItems.className = tab === 'items' ? activeCls : inactiveCls;
  btnMap.className = tab === 'map' ? activeCls : inactiveCls;
  btnAllergy.className = tab === 'allergy' ? activeCls : inactiveCls;
  btnMod.className = tab === 'modifiers' ? activeCls : inactiveCls;
  if (btnPatches) btnPatches.className = tab === 'patches' ? activeCls : inactiveCls;

  if (tab === 'items') {
    renderItemsView();
  } else if (tab === 'map') {
    renderMapExplorer();
    fitExplorerMapToFull(false);
  } else if (tab === 'allergy') {
    renderAllergyView();
    ensureAllergyIconsLoaded(false);
  } else if (tab === 'modifiers') {
    renderModifiersView();
  } else if (tab === 'patches') {
    renderPatchesView();
  } else {
    setTimeout(() => { if (runtime.leafletMap) runtime.leafletMap.invalidateSize(false); }, 60);
  }
}

function renderAll() {
  renderProgress();
  renderTaskList();
  renderTaskDetail();
  if (state.mainTab === 'items') renderItemsView();
  if (state.mainTab === 'map') renderMapExplorer();
  if (state.mainTab === 'allergy') renderAllergyView();
  if (state.mainTab === 'modifiers') renderModifiersView();
  if (state.mainTab === 'patches') renderPatchesView();
}

function initEventListeners() {
  document.getElementById('taskListContainer').addEventListener('click', (e) => {
    if (e.target.closest('[data-wiki-link]')) return;
    const revertBtn = e.target.closest('[data-revert-status]');
    if (revertBtn) {
      e.stopPropagation();
      const id = revertBtn.getAttribute('data-revert-status');
      const t = state.tasks.find(x => x.id === id);
      const prevStatus = getTaskStatus(id);
      const nextStatus = prevStatus === 'done' ? 'active' : 'todo';
      state.statuses[id] = nextStatus;
      saveState();
      renderAll();
      if (t) showToast(nextStatus === 'active' ? `「${t.name}」を進行中に戻しました` : `「${t.name}」をアンロックに戻しました`);
      return;
    }
    const stBtn = e.target.closest('[data-cycle-status]');
    if (stBtn) {
      e.stopPropagation();
      const id = stBtn.getAttribute('data-cycle-status');
      const cur = getTaskStatus(id);
      if (cur === 'done') return;
      state.statuses[id] = cur === 'todo' ? 'active' : 'done';
      saveState();
      renderAll();
      return;
    }
    const row = e.target.closest('[data-task-id]');
    if (row) selectTask(row.getAttribute('data-task-id'), true);
  });

  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    clearSearchBtn.classList.toggle('hidden', !state.search);
    renderTaskList();
  });
  clearSearchBtn.addEventListener('click', () => {
    state.search = ''; searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    renderTaskList();
  });

  const setPlayerLevel = (nextLv) => {
    const clamped = Math.max(1, Math.min(79, Math.floor(Number(nextLv) || 1)));
    if (clamped === state.playerLevel) {
      document.getElementById('playerLevelInput').value = String(clamped);
      return;
    }
    state.playerLevel = clamped;
    document.getElementById('playerLevelInput').value = String(clamped);
    saveState();
    renderAll();
  };
  document.getElementById('levelDownBtn').addEventListener('click', () => setPlayerLevel(state.playerLevel - 1));
  document.getElementById('levelUpBtn').addEventListener('click', () => setPlayerLevel(state.playerLevel + 1));
  document.getElementById('playerLevelInput').addEventListener('change', (e) => setPlayerLevel(e.target.value));

  document.getElementById('traderFilter').addEventListener('change', (e) => { state.traderFilter = e.target.value; renderTaskList(); });
  document.getElementById('mapFilter').addEventListener('change', (e) => { state.mapFilter = e.target.value; renderTaskList(); });
  document.getElementById('sortSelect').addEventListener('change', (e) => { state.sortBy = e.target.value; renderTaskList(); });
  document.querySelectorAll('#statusFilterGroup .status-pill').forEach(btn => {
    btn.addEventListener('click', () => { state.statusFilter = btn.getAttribute('data-status'); syncFilterVisuals(); renderTaskList(); });
  });
  document.getElementById('kappaOnlyBtn').addEventListener('click', () => { state.kappaOnly = !state.kappaOnly; syncFilterVisuals(); renderTaskList(); });
  document.getElementById('hasCoordsBtn').addEventListener('click', () => { state.hasCoordsOnly = !state.hasCoordsOnly; syncFilterVisuals(); renderTaskList(); });
  document.getElementById('autoOpenWikiSelect').addEventListener('change', (e) => { state.autoOpenWiki = e.target.value; saveState(); });
  document.getElementById('mapSwitcherSelect').addEventListener('change', (e) => {
    state.manualMapKey = e.target.value;
    const task = state.tasks.find(t => t.id === state.selectedTaskId);
    renderInteractiveMap(task);
  });

  document.getElementById('showActiveOnMapToggle').addEventListener('change', (e) => {
    state.showActiveOnMap = e.target.checked;
    renderTaskDetail();
  });
  const mapLegendBar = document.getElementById('mapActiveLegendBar');
  if (mapLegendBar) {
    mapLegendBar.addEventListener('mouseover', (e) => {
      const chip = e.target.closest('[data-legend-task-id]');
      if (chip) setTaskMapHoverHighlight(chip.getAttribute('data-legend-task-id'));
    });
    mapLegendBar.addEventListener('mouseout', (e) => {
      const chip = e.target.closest('[data-legend-task-id]');
      if (chip && !chip.contains(e.relatedTarget)) setTaskMapHoverHighlight(null);
    });
    mapLegendBar.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-legend-task-id]');
      if (!chip) return;
      const tid = chip.getAttribute('data-legend-task-id');
      if (tid) selectTask(tid, true, { preserveMap: true });
    });
  }
  document.getElementById('leafletMap').addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-map-obj]');
    if (toggleBtn) {
      toggleObjectiveFromMap(toggleBtn.getAttribute('data-toggle-map-task'), toggleBtn.getAttribute('data-toggle-map-obj'), runtime.leafletMap);
      return;
    }
    const btn = e.target.closest('[data-select-map-task]');
    if (!btn) return;
    const tid = btn.getAttribute('data-select-map-task');
    if (tid) selectTask(tid, true, { preserveMap: true });
  });
  document.getElementById('explorerLeafletMap').addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-map-obj]');
    if (toggleBtn) {
      toggleObjectiveFromMap(toggleBtn.getAttribute('data-toggle-map-task'), toggleBtn.getAttribute('data-toggle-map-obj'), runtime.explorerLeafletMap);
    }
  });

  document.getElementById('fitAllMapBtn').addEventListener('click', () => {
    const el = document.getElementById('leafletMap');
    if (runtime.leafletMap && runtime.currentMapBounds && el) {
      applyMapViewportConstraints(runtime.leafletMap, el, runtime.currentMapBounds, 14, true, true);
    }
  });
  document.getElementById('fitMapBtn').addEventListener('click', () => {
    if (runtime.leafletMap && runtime.lastFocusBounds) {
      runtime.leafletMap.invalidateSize(false);
      const fullBounds = runtime.currentMapBounds ? L.latLngBounds(runtime.currentMapBounds) : runtime.lastFocusBounds;
      const baseZoom = runtime.leafletMap.getBoundsZoom(fullBounds, false, L.point(16, 16));
      runtime.leafletMap.fitBounds(runtime.lastFocusBounds.pad(0.6), { maxZoom: Math.max(baseZoom + 1.5, 3.0), padding: [24, 24], animate: true });
    } else {
      showToast('表示中のタスクにはフォーカス可能な座標がありません');
    }
  });

  document.getElementById('modePvpBtn').addEventListener('click', () => { if (state.gameMode !== 'regular') { state.gameMode = 'regular'; saveState(); syncFilterVisuals(); fetchTasksFromApi(false); fetchHideoutFromApi(); fetchMapDetailsFromApi(); } });
  document.getElementById('modePveBtn').addEventListener('click', () => { if (state.gameMode !== 'pve') { state.gameMode = 'pve'; saveState(); syncFilterVisuals(); fetchTasksFromApi(false); fetchHideoutFromApi(); fetchMapDetailsFromApi(); } });
  document.getElementById('langJaBtn').addEventListener('click', () => { if (state.lang !== 'ja') { state.lang = 'ja'; saveState(); syncFilterVisuals(); fetchTasksFromApi(false); fetchHideoutFromApi(); fetchMapDetailsFromApi(); } });
  document.getElementById('langEnBtn').addEventListener('click', () => { if (state.lang !== 'en') { state.lang = 'en'; saveState(); syncFilterVisuals(); fetchTasksFromApi(false); fetchHideoutFromApi(); fetchMapDetailsFromApi(); } });
  document.getElementById('reloadApiBtn').addEventListener('click', () => { fetchTasksFromApi(true); fetchHideoutFromApi(); fetchMapDetailsFromApi(); });
  document.getElementById('retryBannerBtn').addEventListener('click', () => { fetchTasksFromApi(true); fetchHideoutFromApi(); fetchMapDetailsFromApi(); });
  // Main tab switching (Tasks & Map vs Items Management)
  document.getElementById('mainTabTasksBtn').addEventListener('click', () => setMainTab('tasks'));
  document.getElementById('mainTabItemsBtn').addEventListener('click', () => setMainTab('items'));
  document.getElementById('mainTabMapBtn').addEventListener('click', () => setMainTab('map'));
  document.getElementById('mainTabAllergyBtn').addEventListener('click', () => setMainTab('allergy'));
  document.getElementById('mainTabModifiersBtn').addEventListener('click', () => setMainTab('modifiers'));
  document.getElementById('mainTabPatchesBtn')?.addEventListener('click', () => setMainTab('patches'));
  initAllergyListeners();
  initModifiersListeners(setMainTab);
  initPatchesListeners();

  // Map Explorer listeners
  document.getElementById('explorerVariantGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-explorer-variant]');
    if (!btn) return;
    state.explorerVariantId = btn.getAttribute('data-explorer-variant');
    renderMapExplorer();
    fitExplorerMapToFull(false);
  });
  document.getElementById('explorerFloorGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-explorer-floor]');
    if (!btn) return;
    state.explorerFloor = btn.getAttribute('data-explorer-floor');
    applyExplorerSvgFloor();
    renderMapExplorer();
  });
  document.getElementById('explorerMapSelect').addEventListener('change', (e) => {
    state.explorerMapKey = e.target.value;
    state.explorerVariantId = null;
    state.explorerFloor = 'all';
    renderMapExplorer();
    fitExplorerMapToFull(false);
  });
  document.getElementById('explorerLayersContainer').addEventListener('change', (e) => {
    const cb = e.target.closest('[data-explorer-layer]');
    if (!cb) return;
    state.explorerLayers[cb.getAttribute('data-explorer-layer')] = cb.checked;
    renderMapExplorer();
  });
  document.getElementById('explorerPresetDefaultBtn').addEventListener('click', () => {
    for (const k of Object.keys(state.explorerLayers)) state.explorerLayers[k] = false;
    state.explorerLayers.activeTasks = true;
    state.explorerLayers.extractPmc = true;
    state.explorerLayers.extractShared = true;
    state.explorerLayers.lootSafe = true;
    state.explorerLayers.lootStash = true;
    renderMapExplorer();
  });
  document.getElementById('explorerSelectAllBtn').addEventListener('click', () => {
    for (const k of Object.keys(state.explorerLayers)) state.explorerLayers[k] = true;
    renderMapExplorer();
  });
  document.getElementById('explorerClearAllBtn').addEventListener('click', () => {
    for (const k of Object.keys(state.explorerLayers)) state.explorerLayers[k] = false;
    renderMapExplorer();
  });
  document.getElementById('toggleExplorerSidebarBtn').addEventListener('click', () => {
    state.explorerSidebarOpen = !state.explorerSidebarOpen;
    document.getElementById('mapExplorerSidebar').classList.toggle('hidden', !state.explorerSidebarOpen);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById('explorerLeafletMap');
      if (runtime.explorerLeafletMap && runtime.explorerMapBounds && el) {
        applyMapViewportConstraints(runtime.explorerLeafletMap, el, runtime.explorerMapBounds, 20, false, false);
      }
    }));
  });
  document.getElementById('explorerFitAllBtn').addEventListener('click', () => {
    fitExplorerMapToFull(true);
  });

  // Items sub-tabs & filters
  document.querySelectorAll('#itemsSubTabGroup .item-subtab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.itemsSubTab = btn.getAttribute('data-item-tab');
      renderItemsView();
    });
  });
  document.getElementById('itemSearchInput').addEventListener('input', (e) => {
    state.itemSearch = e.target.value;
    renderItemsView();
  });
  document.getElementById('itemOnlyIncompleteToggle').addEventListener('change', (e) => {
    state.itemOnlyIncomplete = e.target.checked;
    renderItemsView();
  });
  document.getElementById('itemFirOnlyToggle').addEventListener('change', (e) => {
    state.itemFirOnly = e.target.checked;
    renderItemsView();
  });
  document.getElementById('hideoutShowToMaxToggle').addEventListener('change', (e) => {
    state.hideoutShowToMax = e.target.checked;
    renderItemsView();
  });
  document.getElementById('hideoutStationFilter').addEventListener('change', (e) => {
    state.hideoutStationFilter = e.target.value;
    renderItemsView();
  });

  // Hideout station level +/- buttons & collapse toggle
  document.getElementById('toggleHideoutStationsBtn').addEventListener('click', () => {
    state.hideoutStationsCollapsed = !state.hideoutStationsCollapsed;
    renderHideoutStationsBar();
  });
  document.getElementById('selectAllHideoutBtn').addEventListener('click', () => {
    state.hideoutSelectionInit = true;
    for (const st of getActiveHideoutStations()) {
      state.hideoutSelectedStations[st.id] = true;
    }
    saveState();
    renderItemsView();
  });
  document.getElementById('clearAllHideoutBtn').addEventListener('click', () => {
    state.hideoutSelectionInit = true;
    state.hideoutSelectedStations = {};
    saveState();
    renderItemsView();
  });
  document.getElementById('hideoutStationsGrid').addEventListener('change', (e) => {
    const cb = e.target.closest('[data-ho-select-station]');
    if (!cb) return;
    ensureHideoutSelectionSeeded();
    const stId = cb.getAttribute('data-ho-select-station');
    state.hideoutSelectedStations[stId] = cb.checked;
    saveState();
    renderItemsView();
  });
  document.getElementById('hideoutStationsGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ho-level-step]');
    if (!btn) return;
    const stId = btn.getAttribute('data-ho-level-step');
    const delta = Number(btn.getAttribute('data-delta') || 0);
    const st = getActiveHideoutStations().find(s => s.id === stId);
    if (!st) return;
    const cur = Number(state.hideoutLevels[stId] || 0);
    const next = Math.max(0, Math.min(st.maxLevel, cur + delta));
    if (next === cur) return;
    state.hideoutLevels[stId] = next;
    saveState();
    renderItemsView();
  });

  // Delegated clicks inside Items grid (Collector toggle & +/- counters)
  document.getElementById('itemsGridContainer').addEventListener('click', (e) => {
    const colBtn = e.target.closest('[data-toggle-collector]');
    if (colBtn) {
      const id = colBtn.getAttribute('data-toggle-collector');
      state.collectorOwned[id] = !state.collectorOwned[id];
      saveState();
      renderItemsView();
      return;
    }
    const stepBtn = e.target.closest('[data-item-step]');
    if (stepBtn) {
      const kind = stepBtn.getAttribute('data-item-step');
      const id = stepBtn.getAttribute('data-item-id');
      const delta = Number(stepBtn.getAttribute('data-delta') || 0);
      const store = kind === 'hideout' ? state.hideoutItemOwned : state.taskItemOwned;
      store[id] = Math.max(0, (store[id] || 0) + delta);
      saveState();
      renderItemsView();
    }
  });

  document.getElementById('mobileTabList').addEventListener('click', () => setMobileTab('list'));
  document.getElementById('mobileTabDetail').addEventListener('click', () => setMobileTab('detail'));

  // Data modal
  const dataModal = document.getElementById('dataModal');
  const resetBtn = document.getElementById('resetProgressBtn');
  const closeModal = () => { dataModal.classList.add('hidden'); state.resetArmed = false; resetBtn.textContent = '進捗をリセット'; };
  document.getElementById('openDataModalBtn').addEventListener('click', () => dataModal.classList.remove('hidden'));
  document.getElementById('closeDataModalBtn').addEventListener('click', closeModal);
  dataModal.addEventListener('click', (e) => { if (e.target === dataModal) closeModal(); });

  const buildExportPayload = () => ({
    version: '2.0',
    playerLevel: state.playerLevel,
    statuses: state.statuses,
    objectives: state.objectives,
    collectorOwned: state.collectorOwned,
    taskItemOwned: state.taskItemOwned,
    hideoutItemOwned: state.hideoutItemOwned,
    hideoutLevels: state.hideoutLevels,
    hideoutSelectedStations: state.hideoutSelectedStations,
    allergySeason: state.allergySeason,
    allergyStatuses: state.allergyStatuses,
    allergyIncludeMedkits: state.allergyIncludeMedkits,
    modSeason: state.modSeason,
    modSelectedBySeason: state.modSelectedBySeason
  });
  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(buildExportPayload(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `tarkov-tracker-${state.gameMode}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    showToast('進捗JSONをダウンロードしました');
  });
  document.getElementById('copyJsonBtn').addEventListener('click', () => {
    copyTextSafe(JSON.stringify(buildExportPayload())).then(() => showToast('進捗JSONをコピーしました'));
  });
  document.getElementById('importJsonBtn').addEventListener('click', () => {
    const input = document.getElementById('importJsonInput');
    try {
      const parsed = JSON.parse(input.value.trim());
      if (parsed.statuses && typeof parsed.statuses === 'object') state.statuses = parsed.statuses;
      if (parsed.objectives && typeof parsed.objectives === 'object') state.objectives = parsed.objectives;
      if (typeof parsed.playerLevel === 'number') state.playerLevel = Math.max(1, Math.min(79, Math.floor(parsed.playerLevel)));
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
      saveState(); syncFilterVisuals(); renderAll(); input.value = ''; closeModal();
      showToast('進捗データを復元しました');
    } catch { showToast('JSONの形式が正しくありません'); }
  });
  resetBtn.addEventListener('click', () => {
    if (!state.resetArmed) { state.resetArmed = true; resetBtn.textContent = 'もう一度押して確定'; return; }
    state.playerLevel = 1;
    state.statuses = {};
    state.objectives = {};
    state.collectorOwned = {};
    state.taskItemOwned = {};
    state.hideoutItemOwned = {};
    state.hideoutLevels = {};
    state.allergyStatuses = {};
    state.modSelectedBySeason = { s2: [], s1: [] };
    saveState(); syncFilterVisuals(); renderAll(); closeModal();
    showToast('すべての進捗をリセットしました');
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  loadSavedState();
  syncFilterVisuals();
  initEventListeners();
  state.tasks = FALLBACK_TASKS;
  state.selectedTaskId = FALLBACK_TASKS[0].id;
  populateFilterDropdowns();
  renderAll();
  applyPatchUrlParams(setMainTab);
  if (window.lucide) lucide.createIcons();

  // Load official map bounds/rotation config, tasks, and hideout data
  await loadMapsConfig();
  await fetchTasksFromApi(false);
  fetchHideoutFromApi();
  fetchMapDetailsFromApi();
});
