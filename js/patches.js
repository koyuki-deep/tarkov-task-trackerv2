// Patch Notes & Strategy Guides Viewer Module (note-style reader inside Tarkov Task Tracker)
import { showToast, copyTextSafe } from './state.js';

/**
 * 新しいパッチやガイド記事を追加するときは、
 * 1) patches/ フォルダに HTML ファイルを置く
 * 2) 下の PATCH_ARTICLES の先頭に1件追加するだけ！
 * （バージョンタブや記事内目次は自動で生成されます）
 */
export const PATCH_ARTICLES = [
  {
    id: 'patch-1-4-0-1',
    version: '1.4.0.1',
    date: '2026-12-29',
    category: 'パッチノート',
    title: 'パッチ 1.4.0.1 変更点まとめ',
    subtitle: 'UNTAR敵対ルール緩和・End of the Line物資増量・QRF＆致命バグ修正',
    file: './patches/patch-1-4-0-1.html',
    badge: 'NEW'
  },
  {
    id: 'patch-1-4-0-0-untar-guide',
    version: '1.4.0.0',
    date: '2026-12-28',
    category: '攻略ガイド',
    title: 'UNTARと敵対しない完全サバイバルガイド',
    subtitle: '敵対する4大条件・NGボックス・無線機（91 EUR）・赤字脱出の対処法',
    file: './patches/patch-1-4-0-0-untar-guide.html',
    badge: 'GUIDE'
  },
  {
    id: 'patch-1-4-0-0-extracts',
    version: '1.4.0.0',
    date: '2026-12-28',
    category: '攻略ガイド',
    title: 'Season 2 脱出（Extract）仕様変更まとめ',
    subtitle: 'GPS必須脱出・スキル条件・ユーロ払い車脱出・全7マップの変更点',
    file: './patches/patch-1-4-0-0-extracts.html',
    badge: 'GUIDE'
  }
];

const patchState = {
  versionFilter: 'ALL',
  selectedId: PATCH_ARTICLES[0]?.id || '',
  loadedFile: ''
};

function getUniqueVersions() {
  const seen = new Set();
  const list = [];
  for (const a of PATCH_ARTICLES) {
    if (!seen.has(a.version)) {
      seen.add(a.version);
      list.push(a.version);
    }
  }
  return list;
}

function getFilteredArticles() {
  if (patchState.versionFilter === 'ALL') return PATCH_ARTICLES;
  return PATCH_ARTICLES.filter(a => a.version === patchState.versionFilter);
}

export function selectPatchArticle(articleId, syncUrl = true) {
  const found = PATCH_ARTICLES.find(a => a.id === articleId);
  if (!found) return;
  patchState.selectedId = found.id;
  if (patchState.versionFilter !== 'ALL' && patchState.versionFilter !== found.version) {
    patchState.versionFilter = 'ALL';
  }
  if (syncUrl && window.history && window.history.replaceState) {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'patches');
    url.searchParams.set('article', found.id);
    window.history.replaceState({}, '', url.toString());
  }
  renderPatchesView();
}

function renderVersionTabs() {
  const wrap = document.getElementById('patchVersionTabs');
  if (!wrap) return;
  const versions = ['ALL', ...getUniqueVersions()];
  wrap.innerHTML = versions.map(v => {
    const active = patchState.versionFilter === v;
    const label = v === 'ALL' ? 'すべて' : `v${v}`;
    const cls = active
      ? 'px-2.5 py-1 rounded-md text-xs font-bold bg-eft-gold text-gray-950 transition-colors'
      : 'px-2.5 py-1 rounded-md text-xs font-bold bg-eft-card text-gray-300 hover:text-white hover:bg-eft-hover border border-eft-border transition-colors';
    return `<button type="button" data-patch-version="${v}" class="${cls}">${label}</button>`;
  }).join('');
}

function renderArticleList() {
  const listEl = document.getElementById('patchArticleList');
  if (!listEl) return;
  const items = getFilteredArticles();
  if (!items.length) {
    listEl.innerHTML = '<div class="text-xs text-gray-500 p-3">該当する記事がありません。</div>';
    return;
  }
  listEl.innerHTML = items.map(a => {
    const active = a.id === patchState.selectedId;
    const borderCls = active
      ? 'bg-eft-card border-eft-gold ring-1 ring-eft-gold/40'
      : 'bg-eft-bg/70 border-eft-border hover:bg-eft-card hover:border-gray-600';
    const badgeCls = a.badge === 'NEW'
      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
      : 'bg-eft-gold/15 text-eft-gold border border-eft-gold/30';
    return `
      <button type="button" data-patch-id="${a.id}" class="w-full text-left p-3 rounded-xl border transition-all ${borderCls}">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-800 text-gray-200 border border-gray-700">v${a.version}</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${badgeCls}">${a.badge || a.category}</span>
          </div>
          <span class="text-[11px] font-mono text-gray-400">${a.date}</span>
        </div>
        <div class="text-sm font-bold ${active ? 'text-eft-gold' : 'text-gray-100'} leading-snug">${a.title}</div>
        <div class="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">${a.subtitle}</div>
      </button>
    `;
  }).join('');
}

function populateTocFromIframe() {
  const tocEl = document.getElementById('patchArticleToc');
  const frame = document.getElementById('patchArticleFrame');
  if (!tocEl || !frame) return;
  try {
    const doc = frame.contentDocument;
    if (!doc) return;
    const headings = Array.from(doc.querySelectorAll('h2')).filter(h => h.textContent.trim().length > 0);
    if (!headings.length) {
      tocEl.innerHTML = '<div class="text-xs text-gray-500">この記事に目次はありません</div>';
      return;
    }
    headings.forEach((h, idx) => {
      if (!h.id) h.id = `sec-h2-${idx}`;
    });
    tocEl.innerHTML = headings.map((h, idx) => `
      <button type="button" data-toc-idx="${idx}" class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-gray-300 hover:text-eft-gold hover:bg-eft-card transition-colors flex items-start gap-2">
        <span class="font-mono text-[11px] text-gray-500 shrink-0 mt-0.5">${String(idx + 1).padStart(2, '0')}</span>
        <span class="leading-snug">${h.textContent.trim()}</span>
      </button>
    `).join('');
  } catch {
    tocEl.innerHTML = '<div class="text-xs text-gray-500">目次の自動取得に対応していない環境です</div>';
  }
}

export function renderPatchesView() {
  renderVersionTabs();
  renderArticleList();

  const current = PATCH_ARTICLES.find(a => a.id === patchState.selectedId) || PATCH_ARTICLES[0];
  if (!current) return;

  const badgeEl = document.getElementById('patchCurrentVersionBadge');
  const dateEl = document.getElementById('patchCurrentDate');
  const titleEl = document.getElementById('patchCurrentTitle');
  const openBtn = document.getElementById('patchOpenNewTabBtn');
  const frame = document.getElementById('patchArticleFrame');

  if (badgeEl) badgeEl.textContent = `Patch ${current.version}`;
  if (dateEl) dateEl.textContent = current.date;
  if (titleEl) titleEl.textContent = current.title;
  if (openBtn) openBtn.href = current.file;

  if (frame && patchState.loadedFile !== current.file) {
    patchState.loadedFile = current.file;
    const tocEl = document.getElementById('patchArticleToc');
    if (tocEl) tocEl.innerHTML = '<div class="text-xs text-gray-500 px-2 py-1">目次を読み込み中...</div>';
    frame.src = current.file;
  }
}

export function initPatchesListeners() {
  const versionWrap = document.getElementById('patchVersionTabs');
  if (versionWrap) {
    versionWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-patch-version]');
      if (!btn) return;
      patchState.versionFilter = btn.getAttribute('data-patch-version');
      const filtered = getFilteredArticles();
      if (filtered.length && !filtered.some(a => a.id === patchState.selectedId)) {
        patchState.selectedId = filtered[0].id;
      }
      renderPatchesView();
    });
  }

  const listEl = document.getElementById('patchArticleList');
  if (listEl) {
    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-patch-id]');
      if (!btn) return;
      selectPatchArticle(btn.getAttribute('data-patch-id'), true);
    });
  }

  const tocEl = document.getElementById('patchArticleToc');
  if (tocEl) {
    tocEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toc-idx]');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-toc-idx'));
      const frame = document.getElementById('patchArticleFrame');
      try {
        const target = frame?.contentDocument?.getElementById(`sec-h2-${idx}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch { /* ignore cross-origin */ }
    });
  }

  const frame = document.getElementById('patchArticleFrame');
  if (frame) {
    frame.addEventListener('load', () => {
      populateTocFromIframe();
    });
  }

  const copyBtn = document.getElementById('patchCopyLinkBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'patches');
      url.searchParams.set('article', patchState.selectedId);
      await copyTextSafe(url.toString());
      showToast('この記事の共有URLをコピーしました');
    });
  }
}

export function applyPatchUrlParams(setMainTab) {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  const article = params.get('article');
  if (article && PATCH_ARTICLES.some(a => a.id === article)) {
    patchState.selectedId = article;
  }
  if (tab === 'patches') {
    setMainTab('patches');
  }
}
