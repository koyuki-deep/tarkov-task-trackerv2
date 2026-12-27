// Items Management tab: Collector (Kappa), Task Items, and Hideout station/material tracker
import {
  SAMPLE_COLLECTOR_ITEMS, SAMPLE_TASK_ITEMS, SAMPLE_HIDEOUT_STATIONS
} from './config.js';
import { state, escapeHtml, getTaskStatus } from './state.js';

export function getCollectorItems() {
  const collectorTask = state.tasks.find(t =>
    (t.enName || t.name || '').toLowerCase() === 'collector'
  );
  if (collectorTask && Array.isArray(collectorTask.objectives) && collectorTask.objectives.length > 5) {
    const seen = new Set();
    const items = [];
    for (const obj of collectorTask.objectives) {
      if (obj.type && !String(obj.type).toLowerCase().includes('give') && !String(obj.type).toLowerCase().includes('find')) continue;
      const rawItemId = obj.reqItems?.[0]?.id || obj.id;
      // Extract clean item name from description (e.g. "Hand over the found in raid item: Old firesteel" or Japanese)
      let label = (obj.description || '')
        .replace(/^Hand over (the )?(found in raid )?item:?\s*/i, '')
        .replace(/^Find (in raid )?/i, '')
        .replace(/をレイド中に見つける$/,'')
        .replace(/を引き渡す$/,'')
        .replace(/を渡す$/,'')
        .trim();
      if (!label) label = obj.description || rawItemId;
      const key = rawItemId || label;
      if (seen.has(key)) continue;
      seen.add(key);
      const hasTarkovId = /^[0-9a-f]{24}$/i.test(rawItemId);
      items.push({
        id: key,
        name: label,
        fir: true,
        iconUrl: hasTarkovId ? `https://assets.tarkov.dev/${rawItemId}-icon.webp` : ''
      });
    }
    if (items.length > 0) return { items, isSample: false };
  }
  return { items: SAMPLE_COLLECTOR_ITEMS, isSample: true };
}

export function getTaskRequiredItems() {
  if (!state.isLive) return { items: SAMPLE_TASK_ITEMS, isSample: true };
  const agg = new Map();
  for (const task of state.tasks) {
    if (getTaskStatus(task.id) === 'done') continue;
    if ((task.enName || task.name || '').toLowerCase() === 'collector') continue;
    if (!Array.isArray(task.objectives)) continue;
    for (const obj of task.objectives) {
      const typ = String(obj.type || '').toLowerCase();
      if (typ !== 'giveitem' && typ !== 'plantitem') continue;
      if (!Array.isArray(obj.reqItems) || obj.reqItems.length === 0) continue;
      const itemId = obj.reqItems[0].id;
      const key = `${itemId}::${obj.foundInRaid ? 'fir' : 'any'}`;
      let label = (obj.description || '')
        .replace(/^Hand over (the )?(found in raid )?(item:?\s*)?/i, '')
        .replace(/を引き渡す$/,'')
        .replace(/を渡す$/,'')
        .trim();
      const cur = agg.get(key) || {
        id: key,
        itemId,
        name: label || itemId,
        count: 0,
        fir: Boolean(obj.foundInRaid),
        iconUrl: /^[0-9a-f]{24}$/i.test(itemId) ? `https://assets.tarkov.dev/${itemId}-icon.webp` : '',
        tasks: []
      };
      cur.count += Number(obj.count || 1);
      if (!cur.tasks.includes(task.name)) cur.tasks.push(task.name);
      agg.set(key, cur);
    }
  }
  const list = Array.from(agg.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
  if (list.length === 0) return { items: SAMPLE_TASK_ITEMS, isSample: true };
  return { items: list, isSample: false };
}

export function getActiveHideoutStations() {
  return (state.hideoutLive && state.hideoutStations.length > 0)
    ? state.hideoutStations
    : SAMPLE_HIDEOUT_STATIONS;
}

export function isHideoutStationChecked(stationId) {
  if (!state.hideoutSelectionInit) return true; // Default all checked until user customizes
  return !!state.hideoutSelectedStations[stationId];
}

export function ensureHideoutSelectionSeeded() {
  if (state.hideoutSelectionInit) return;
  const stations = getActiveHideoutStations();
  for (const st of stations) {
    state.hideoutSelectedStations[st.id] = true;
  }
  state.hideoutSelectionInit = true;
}

export function getHideoutItems() {
  const stations = getActiveHideoutStations();
  const agg = new Map();
  let selectedStationCount = 0;
  for (const st of stations) {
    if (!isHideoutStationChecked(st.id)) continue;
    selectedStationCount++;
    const curLv = Number(state.hideoutLevels[st.id] || 0);
    for (const lv of st.levels) {
      if (state.hideoutShowToMax) {
        if (lv.level <= curLv) continue;
      } else {
        // Default: only the immediate next level (curLv + 1)
        if (lv.level !== curLv + 1) continue;
      }
      for (const req of lv.itemRequirements) {
        const key = `${req.itemId}::${req.fir ? 'fir' : 'any'}`;
        const cur = agg.get(key) || {
          id: key,
          itemId: req.itemId,
          name: req.name,
          count: 0,
          fir: Boolean(req.fir),
          iconUrl: req.iconUrl || '',
          stations: []
        };
        cur.count += Number(req.count || 1);
        const tag = `${st.name} Lv.${lv.level}`;
        if (!cur.stations.includes(tag)) cur.stations.push(tag);
        agg.set(key, cur);
      }
    }
  }
  const list = Array.from(agg.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
  return { items: list, isSample: !state.hideoutLive, selectedStationCount };
}

export function renderHideoutStationsBar() {
  const panel = document.getElementById('hideoutStationsPanel');
  const grid = document.getElementById('hideoutStationsGrid');
  const toggleBtn = document.getElementById('toggleHideoutStationsBtn');
  const countBadge = document.getElementById('hideoutSelectedCountBadge');
  if (!panel || !grid) return;

  const show = state.itemsSubTab === 'hideout';
  panel.classList.toggle('hidden', !show);
  if (!show) return;

  const stations = getActiveHideoutStations();
  const checkedCount = stations.filter(st => isHideoutStationChecked(st.id)).length;
  if (countBadge) countBadge.textContent = `${checkedCount} / ${stations.length} 設備選択中`;

  grid.classList.toggle('hidden', state.hideoutStationsCollapsed);
  if (toggleBtn) toggleBtn.textContent = state.hideoutStationsCollapsed ? '設備一覧を表示' : '折りたたむ';
  if (state.hideoutStationsCollapsed) return;

  grid.innerHTML = stations.map(st => {
    const checked = isHideoutStationChecked(st.id);
    const curLv = Number(state.hideoutLevels[st.id] || 0);
    const isMax = curLv >= st.maxLevel;
    const cardStyle = checked
      ? (isMax ? 'bg-emerald-950/25 border-emerald-600/50' : 'bg-eft-card border-eft-gold/50')
      : 'bg-eft-panel/60 border-eft-border opacity-60 hover:opacity-90';
    return `
      <div class="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border transition-all ${cardStyle}">
        <label class="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer select-none">
          <input type="checkbox" data-ho-select-station="${escapeHtml(st.id)}" ${checked ? 'checked' : ''} class="accent-[#c8a258] w-3.5 h-3.5 shrink-0" />
          <div class="min-w-0">
            <div class="text-[11px] font-semibold truncate ${isMax ? 'text-emerald-300' : (checked ? 'text-gray-100' : 'text-gray-400')}" title="${escapeHtml(st.name)}">${escapeHtml(st.name)}</div>
            <div class="text-[10px] text-gray-500">MAX Lv.${st.maxLevel}</div>
          </div>
        </label>
        <div class="inline-flex items-center rounded bg-eft-bg border border-eft-border p-0.5 shrink-0">
          <button type="button" data-ho-level-step="${escapeHtml(st.id)}" data-delta="-1" class="w-5 h-5 rounded hover:bg-eft-hover text-gray-300 hover:text-white flex items-center justify-center" title="レベルを下げる">
            <i data-lucide="chevron-down" class="w-3 h-3"></i>
          </button>
          <span class="w-6 text-center text-[11px] font-bold ${isMax ? 'text-emerald-400' : 'text-eft-gold'}">${curLv}</span>
          <button type="button" data-ho-level-step="${escapeHtml(st.id)}" data-delta="1" class="w-5 h-5 rounded hover:bg-eft-hover text-gray-300 hover:text-white flex items-center justify-center" title="レベルを上げる">
            <i data-lucide="chevron-up" class="w-3 h-3"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

export function renderItemsView() {
  const container = document.getElementById('itemsGridContainer');
  if (!container) return;

  const { items: colItems, isSample: colSample } = getCollectorItems();
  const { items: taskItems, isSample: taskSample } = getTaskRequiredItems();
  const { items: hideoutItems, isSample: hoSample, selectedStationCount: hoSelCount } = getHideoutItems();

  // Update sub-tab badge counts
  const colDone = colItems.filter(it => !!state.collectorOwned[it.id]).length;
  document.getElementById('collectorTabCount').textContent = `${colDone}/${colItems.length}`;
  document.getElementById('taskItemTabCount').textContent = String(taskItems.length);
  document.getElementById('hideoutTabCount').textContent = String(hideoutItems.length);

  // Update sub-tab visual state
  document.querySelectorAll('#itemsSubTabGroup .item-subtab').forEach(btn => {
    const active = btn.getAttribute('data-item-tab') === state.itemsSubTab;
    btn.className = active
      ? 'item-subtab inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold bg-eft-gold text-gray-950 transition-colors'
      : 'item-subtab inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-gray-400 hover:text-gray-200 transition-colors';
  });

  const firWrap = document.getElementById('itemFirFilterWrap');
  const stationSelect = document.getElementById('hideoutStationFilter');
  const notice = document.getElementById('itemsSubNotice');
  const q = state.itemSearch.trim().toLowerCase();

  const hoMaxWrap = document.getElementById('hideoutMaxLevelWrap');
  firWrap.classList.toggle('hidden', state.itemsSubTab === 'collector');
  stationSelect.classList.toggle('hidden', state.itemsSubTab !== 'hideout');
  if (hoMaxWrap) hoMaxWrap.classList.toggle('hidden', state.itemsSubTab !== 'hideout');
  renderHideoutStationsBar();

  if (state.itemsSubTab === 'collector') {
    const pct = colItems.length > 0 ? Math.round((colDone / colItems.length) * 100) : 0;
    document.getElementById('itemsProgressLabel').textContent = 'コレクター収集進捗';
    document.getElementById('itemsProgressText').textContent = `${colDone} / ${colItems.length} (${pct}%)`;
    document.getElementById('itemsProgressBar').style.width = `${pct}%`;
    notice.textContent = colSample ? '※ イメージ確認用サンプル（API接続時はCollector全品に自動連動）' : `Collector 必須アイテム全 ${colItems.length} 品`;

    const filtered = colItems.filter(it => {
      if (state.itemOnlyIncomplete && state.collectorOwned[it.id]) return false;
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = filtered.length === 0
      ? '<div class="py-12 text-center text-sm text-gray-400">一致するコレクターアイテムがありません</div>'
      : `<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          ${filtered.map(it => {
            const owned = !!state.collectorOwned[it.id];
            return `
              <button type="button" data-toggle-collector="${escapeHtml(it.id)}" class="group text-left p-3 rounded-xl border transition-all flex flex-col gap-2 ${
                owned
                  ? 'bg-emerald-950/30 border-emerald-600/50 opacity-75 hover:opacity-100'
                  : 'bg-eft-panel border-eft-border hover:border-eft-gold hover:bg-eft-card'
              }">
                <div class="flex items-center justify-between gap-2">
                  <div class="w-11 h-11 rounded-lg bg-eft-bg border border-eft-border flex items-center justify-center overflow-hidden shrink-0">
                    ${it.iconUrl
                      ? `<img src="${escapeHtml(it.iconUrl)}" alt="" class="w-10 h-10 object-contain" loading="lazy" />`
                      : `<i data-lucide="award" class="w-5 h-5 ${owned ? 'text-emerald-400' : 'text-eft-gold'}"></i>`}
                  </div>
                  <span class="w-6 h-6 rounded-full border flex items-center justify-center ${
                    owned ? 'bg-emerald-500 border-emerald-400 text-gray-950' : 'border-gray-600 text-transparent group-hover:border-eft-gold'
                  }">
                    <i data-lucide="check" class="w-3.5 h-3.5"></i>
                  </span>
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-semibold leading-snug line-clamp-2 ${owned ? 'text-emerald-300 line-through' : 'text-gray-100'}">${escapeHtml(it.name)}</div>
                  <div class="mt-1 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">FIR必須</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>`;
  } else if (state.itemsSubTab === 'task') {
    const doneCount = taskItems.filter(it => (state.taskItemOwned[it.id] || 0) >= it.count).length;
    const pct = taskItems.length > 0 ? Math.round((doneCount / taskItems.length) * 100) : 0;
    document.getElementById('itemsProgressLabel').textContent = '未完了タスク品 準備進捗';
    document.getElementById('itemsProgressText').textContent = `${doneCount} / ${taskItems.length} 種 (${pct}%)`;
    document.getElementById('itemsProgressBar').style.width = `${pct}%`;
    notice.textContent = taskSample ? '※ イメージ確認用サンプル（API接続時は未完了タスクから自動集計）' : '未完了タスクの納品・設置アイテムを自動集計中';

    const filtered = taskItems.filter(it => {
      const owned = state.taskItemOwned[it.id] || 0;
      if (state.itemOnlyIncomplete && owned >= it.count) return false;
      if (state.itemFirOnly && !it.fir) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.tasks.some(tn => tn.toLowerCase().includes(q))) return false;
      return true;
    });

    container.innerHTML = filtered.length === 0
      ? '<div class="py-12 text-center text-sm text-gray-400">一致するタスク品がありません</div>'
      : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          ${filtered.map(it => {
            const owned = state.taskItemOwned[it.id] || 0;
            const complete = owned >= it.count;
            return `
              <div class="p-3.5 rounded-xl border flex items-center gap-3 ${
                complete ? 'bg-emerald-950/25 border-emerald-600/40' : 'bg-eft-panel border-eft-border'
              }">
                <div class="w-12 h-12 rounded-lg bg-eft-bg border border-eft-border flex items-center justify-center overflow-hidden shrink-0">
                  ${it.iconUrl
                    ? `<img src="${escapeHtml(it.iconUrl)}" alt="" class="w-11 h-11 object-contain" loading="lazy" />`
                    : `<i data-lucide="package" class="w-5 h-5 text-eft-gold"></i>`}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-semibold truncate ${complete ? 'text-emerald-300 line-through' : 'text-gray-100'}">${escapeHtml(it.name)}</span>
                    ${it.fir ? '<span class="text-[10px] px-1.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">FIR</span>' : ''}
                  </div>
                  <div class="text-[11px] text-gray-400 mt-0.5 truncate" title="${escapeHtml(it.tasks.join(' / '))}">
                    使用タスク: ${escapeHtml(it.tasks.slice(0, 2).join(', '))}${it.tasks.length > 2 ? ` 他${it.tasks.length - 2}件` : ''}
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-item-step="task" data-item-id="${escapeHtml(it.id)}" data-delta="-1" class="w-7 h-7 rounded bg-eft-bg hover:bg-eft-hover border border-eft-border text-gray-300 font-bold">-</button>
                  <span class="min-w-[48px] text-center text-xs font-bold ${complete ? 'text-emerald-400' : 'text-gray-100'}">${owned} / ${it.count}</span>
                  <button type="button" data-item-step="task" data-item-id="${escapeHtml(it.id)}" data-delta="1" class="w-7 h-7 rounded bg-eft-bg hover:bg-eft-hover border border-eft-border text-gray-300 font-bold">+</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`;
  } else {
    // Hideout tab
    const stations = Array.from(new Set(hideoutItems.flatMap(i => i.stations.map(s => s.replace(/\s+Lv\.\d+$/, ''))))).sort();
    const prevSt = state.hideoutStationFilter;
    stationSelect.innerHTML = '<option value="all">全設備</option>' + stations.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    stationSelect.value = stations.includes(prevSt) ? prevSt : 'all';
    state.hideoutStationFilter = stationSelect.value;

    const doneCount = hideoutItems.filter(it => (state.hideoutItemOwned[it.id] || 0) >= it.count).length;
    const pct = hideoutItems.length > 0 ? Math.round((doneCount / hideoutItems.length) * 100) : 0;
    document.getElementById('itemsProgressLabel').textContent = 'ハイドアウト品 準備進捗';
    document.getElementById('itemsProgressText').textContent = `${doneCount} / ${hideoutItems.length} 種 (${pct}%)`;
    document.getElementById('itemsProgressBar').style.width = `${pct}%`;
    const scopeText = state.hideoutShowToMax ? '最大レベルまでの合計' : '次のレベル（+1）分のみ';
    notice.textContent = hoSample ? `※ サンプル設備データ（${scopeText}を表示中）` : `選択中設備の${scopeText}を表示中`;

    const filtered = hideoutItems.filter(it => {
      const owned = state.hideoutItemOwned[it.id] || 0;
      if (state.itemOnlyIncomplete && owned >= it.count) return false;
      if (state.itemFirOnly && !it.fir) return false;
      if (state.hideoutStationFilter !== 'all' && !it.stations.some(s => s.startsWith(state.hideoutStationFilter))) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.stations.some(s => s.toLowerCase().includes(q))) return false;
      return true;
    });

    container.innerHTML = filtered.length === 0
      ? `<div class="py-12 text-center text-sm ${hoSelCount === 0 ? 'text-gray-400' : 'text-emerald-300'}">${hoSelCount === 0 ? '上の設備一覧から上げたい設備にチェックを入れると、必要なアイテムがここに表示されます。' : '選択中の設備で残り必要なアイテムはありません！'}</div>`
      : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          ${filtered.map(it => {
            const owned = state.hideoutItemOwned[it.id] || 0;
            const complete = owned >= it.count;
            return `
              <div class="p-3.5 rounded-xl border flex items-center gap-3 ${
                complete ? 'bg-emerald-950/25 border-emerald-600/40' : 'bg-eft-panel border-eft-border'
              }">
                <div class="w-12 h-12 rounded-lg bg-eft-bg border border-eft-border flex items-center justify-center overflow-hidden shrink-0">
                  ${it.iconUrl
                    ? `<img src="${escapeHtml(it.iconUrl)}" alt="" class="w-11 h-11 object-contain" loading="lazy" />`
                    : `<i data-lucide="wrench" class="w-5 h-5 text-eft-gold"></i>`}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-semibold truncate ${complete ? 'text-emerald-300 line-through' : 'text-gray-100'}">${escapeHtml(it.name)}</span>
                    ${it.fir ? '<span class="text-[10px] px-1.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">FIR</span>' : ''}
                  </div>
                  <div class="flex flex-wrap gap-1 mt-1">
                    ${it.stations.map(st => `<span class="text-[10px] px-1.5 py-0.2 rounded bg-eft-bg border border-eft-border text-gray-300">${escapeHtml(st)}</span>`).join('')}
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-item-step="hideout" data-item-id="${escapeHtml(it.id)}" data-delta="-1" class="w-7 h-7 rounded bg-eft-bg hover:bg-eft-hover border border-eft-border text-gray-300 font-bold">-</button>
                  <span class="min-w-[48px] text-center text-xs font-bold ${complete ? 'text-emerald-400' : 'text-gray-100'}">${owned} / ${it.count}</span>
                  <button type="button" data-item-step="hideout" data-item-id="${escapeHtml(it.id)}" data-delta="1" class="w-7 h-7 rounded bg-eft-bg hover:bg-eft-hover border border-eft-border text-gray-300 font-bold">+</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`;
  }

  if (window.lucide) lucide.createIcons();
}
