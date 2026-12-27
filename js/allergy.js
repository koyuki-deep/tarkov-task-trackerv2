// Ver 2.0: EFT Allergy Tracker module (73 core consumables + 16 optional medkits, tarkov.dev icons)
import { state, saveState, showToast, escapeHtml, copyTextSafe } from './state.js';

// =========================================================================
// ALLERGY TRACKER DATA & LOGIC (73 Core Consumables + 16 Optional Medkits)
// =========================================================================
const ALLERGY_ICON_CACHE_KEY = 'tarkov_allergy_icons_v1';

export const ALLERGY_ITEMS = [
  // --- FOOD (26 core) ---
  { id: 'f_tushonka_sm', cat: 'food', group: 'canned_meat', ja: '牛肉の缶詰（小）', en: 'Can of beef stew (Small)', aliases: ['Can of beef stew (Small)', 'Tushonka'] },
  { id: 'f_tushonka_lg', cat: 'food', group: 'canned_meat', ja: '牛肉の缶詰（大）', en: 'Can of beef stew (Large)', aliases: ['Can of beef stew (Large)'] },
  { id: 'f_tushonka_del', cat: 'food', group: 'canned_meat', ja: '美味しい牛肉の缶詰', en: 'Can of delicious beef stew', aliases: ['Can of delicious beef stew'] },
  { id: 'f_herring', cat: 'food', group: 'canned_fish', ja: 'ニシンの缶詰', en: 'Can of herring', aliases: ['Can of herring'] },
  { id: 'f_saury', cat: 'food', group: 'canned_fish', ja: 'サンマの缶詰', en: 'Can of Pacific saury', aliases: ['Can of Pacific saury'] },
  { id: 'f_sprats', cat: 'food', group: 'canned_fish', ja: 'スプラットの缶詰', en: 'Can of sprats', aliases: ['Can of sprats'] },
  { id: 'f_salmon', cat: 'food', group: 'canned_fish', ja: 'カラフトマスの缶詰', en: 'Can of humpback salmon', aliases: ['Can of humpback salmon'] },
  { id: 'f_peas', cat: 'food', group: 'canned_veg', ja: 'グリーンピースの缶詰', en: 'Can of green peas', aliases: ['Can of green peas'] },
  { id: 'f_squash', cat: 'food', group: 'canned_veg', ja: 'カボチャペーストの缶詰', en: 'Can of squash spread', aliases: ['Can of squash spread'] },
  { id: 'f_mayo', cat: 'food', group: 'high_energy', ja: 'DevilDogマヨネーズ', en: 'Jar of DevilDog mayo', aliases: ['Jar of DevilDog mayo'] },
  { id: 'f_emelya', cat: 'food', group: 'dry_snack', ja: 'Emelyaライ麦クルトン', en: 'Emelya rye croutons', aliases: ['Emelya rye croutons'] },
  { id: 'f_croutons', cat: 'food', group: 'dry_snack', ja: 'ライ麦クルトン', en: 'Rye croutons', aliases: ['Rye croutons'] },
  { id: 'f_crackers', cat: 'food', group: 'dry_snack', ja: '軍用クラッカー', en: 'Army crackers', aliases: ['Army crackers'] },
  { id: 'f_alyonka', cat: 'food', group: 'sweets', ja: 'Alyonkaチョコレート', en: 'Alyonka chocolate bar', aliases: ['Alyonka chocolate bar'] },
  { id: 'f_slickers', cat: 'food', group: 'sweets', ja: 'Slickersチョコレート', en: 'Slickers chocolate bar', aliases: ['Slickers chocolate bar'] },
  { id: 'f_oatflakes', cat: 'food', group: 'dry_snack', ja: 'オートフレーク', en: 'Pack of oatflakes', aliases: ['Pack of oatflakes'] },
  { id: 'f_sugar', cat: 'food', group: 'sweets', ja: '砂糖', en: 'Pack of sugar', aliases: ['Pack of sugar'] },
  { id: 'f_condmilk', cat: 'food', group: 'high_energy', ja: '練乳', en: 'Can of condensed milk', aliases: ['Can of condensed milk', 'Condensed milk'] },
  { id: 'f_iskra', cat: 'food', group: 'ration', ja: 'Iskraレーション', en: 'Iskra ration pack', aliases: ['Iskra ration pack'] },
  { id: 'f_mre', cat: 'food', group: 'ration', ja: 'MREレーション', en: 'MRE ration pack', aliases: ['MRE ration pack'] },
  { id: 'f_tarker', cat: 'food', group: 'canned_meat', ja: 'Tarker干し肉', en: 'Pack of Tarker dried meat', aliases: ['Pack of Tarker dried meat'] },
  { id: 'f_noodles', cat: 'food', group: 'dry_snack', ja: 'インスタントラーメン', en: 'Pack of instant noodles', aliases: ['Pack of instant noodles'] },
  { id: 'f_sausage', cat: 'food', group: 'canned_meat', ja: 'Salty Dogビーフソーセージ', en: 'Salty Dog beef sausage', aliases: ['Salty Dog beef sausage'] },
  { id: 'f_shproty', cat: 'food', group: 'canned_fish', ja: '白身魚の缶詰（Mackerel）', en: 'Can of mackerel', aliases: ['Can of mackerel'] },
  { id: 'f_olives', cat: 'food', group: 'canned_veg', ja: 'オリーブの瓶詰', en: 'Jar of olives', aliases: ['Jar of olives'] },
  { id: 'f_pickle', cat: 'food', group: 'canned_veg', ja: 'ピクルスの瓶詰', en: 'Jar of pickles', aliases: ['Jar of pickles'] },

  // --- DRINK (17 core) ---
  { id: 'd_water', cat: 'drink', group: 'water', ja: '水（0.6L）', en: 'Bottle of water (0.6L)', aliases: ['Bottle of water (0.6L)'] },
  { id: 'd_aquamari', cat: 'drink', group: 'water', ja: 'Aquamari（フィルター水）', en: 'Aquamari water bottle with filter', aliases: ['Aquamari water bottle with filter'] },
  { id: 'd_ewr', cat: 'drink', group: 'water', ja: '非常用飲料水パック (EWR)', en: 'Emergency Water Ration', aliases: ['Emergency Water Ration'] },
  { id: 'd_milk', cat: 'drink', group: 'juice', ja: '牛乳', en: 'Pack of milk', aliases: ['Pack of milk'] },
  { id: 'd_pineapple', cat: 'drink', group: 'juice', ja: 'パイナップルジュース', en: 'Pineapple juice', aliases: ['Pineapple juice'] },
  { id: 'd_apple', cat: 'drink', group: 'juice', ja: 'リンゴジュース', en: 'Pack of apple juice', aliases: ['Pack of apple juice', 'Apple juice'] },
  { id: 'd_vita', cat: 'drink', group: 'juice', ja: 'Vitaジュース', en: 'Pack of Vita juice', aliases: ['Pack of Vita juice', 'Vita juice'] },
  { id: 'd_grand', cat: 'drink', group: 'juice', ja: 'Grandジュース', en: 'Pack of Grand juice', aliases: ['Pack of Grand juice', 'Grand juice'] },
  { id: 'd_tarcola', cat: 'drink', group: 'soda', ja: 'TarCola', en: 'Can of TarCola soda', aliases: ['Can of TarCola soda'] },
  { id: 'd_ratcola', cat: 'drink', group: 'soda', ja: 'RatCola', en: 'Can of RatCola soda', aliases: ['Can of RatCola soda'] },
  { id: 'd_maxenergy', cat: 'drink', group: 'energy', ja: 'Max Energy', en: 'Can of Max Energy energy drink', aliases: ['Can of Max Energy energy drink'] },
  { id: 'd_hotrod', cat: 'drink', group: 'energy', ja: 'Hot Rod', en: 'Can of Hot Rod energy drink', aliases: ['Can of Hot Rod energy drink'] },
  { id: 'd_kvass', cat: 'drink', group: 'soda', ja: 'クワス (Kvass 0.6L)', en: 'Bottle of Norvinskiy Yadreniy premium kvass (0.6L)', aliases: ['Bottle of Norvinskiy Yadreniy premium kvass (0.6L)'] },
  { id: 'd_vodka', cat: 'drink', group: 'alcohol', ja: 'Tarkovskayaウォッカ', en: 'Bottle of Tarkovskaya vodka', aliases: ['Bottle of Tarkovskaya vodka'] },
  { id: 'd_whiskey', cat: 'drink', group: 'alcohol', ja: 'Dan Jackielウイスキー', en: 'Bottle of Dan Jackiel whiskey', aliases: ['Bottle of Dan Jackiel whiskey'] },
  { id: 'd_moonshine', cat: 'drink', group: 'alcohol', ja: '密造酒 (Moonshine)', en: 'Bottle of "Fierce Hatchling" moonshine', aliases: ['Bottle of "Fierce Hatchling" moonshine', 'Bottle of Fierce Hatchling moonshine'] },
  { id: 'd_pevko', cat: 'drink', group: 'alcohol', ja: 'Pevko Lightビール', en: 'Bottle of Pevko Light beer', aliases: ['Bottle of Pevko Light beer'] },

  // --- INJECTORS (24 core) ---
  { id: 'i_propital', cat: 'injector', group: 'regen_pk', ja: 'Propital', en: 'Propital regenerative stimulant injector', aliases: ['Propital regenerative stimulant injector'] },
  { id: 'i_morphine', cat: 'injector', group: 'regen_pk', ja: 'Morphine', en: 'Morphine injector', aliases: ['Morphine injector'] },
  { id: 'i_etg', cat: 'injector', group: 'regen_pk', ja: 'eTG-change', en: 'eTG-change regenerative stimulant injector', aliases: ['eTG-change regenerative stimulant injector'] },
  { id: 'i_zagustin', cat: 'injector', group: 'hemostat', ja: 'Zagustin', en: 'Zagustin hemostatic drug injector', aliases: ['Zagustin hemostatic drug injector'] },
  { id: 'i_perfotoran', cat: 'injector', group: 'hemostat', ja: 'Perfotoran (Blue Blood)', en: 'Perfotoran (Blue Blood) stimulant injector', aliases: ['Perfotoran (Blue Blood) stimulant injector'] },
  { id: 'i_sj6', cat: 'injector', group: 'stamina', ja: 'SJ6', en: 'SJ6 TGLabs combat stimulant injector', aliases: ['SJ6 TGLabs combat stimulant injector'] },
  { id: 'i_trimadol', cat: 'injector', group: 'stamina', ja: 'Trimadol', en: 'Trimadol stimulant injector', aliases: ['Trimadol stimulant injector'] },
  { id: 'i_meldonin', cat: 'injector', group: 'stamina', ja: 'Meldonin', en: 'Meldonin injector', aliases: ['Meldonin injector'] },
  { id: 'i_sj1', cat: 'injector', group: 'combat', ja: 'SJ1', en: 'SJ1 TGLabs combat stimulant injector', aliases: ['SJ1 TGLabs combat stimulant injector'] },
  { id: 'i_sj9', cat: 'injector', group: 'utility', ja: 'SJ9', en: 'SJ9 TGLabs combat stimulant injector', aliases: ['SJ9 TGLabs combat stimulant injector'] },
  { id: 'i_sj12', cat: 'injector', group: 'utility', ja: 'SJ12', en: 'SJ12 TGLabs combat stimulant injector', aliases: ['SJ12 TGLabs combat stimulant injector'] },
  { id: 'i_sj15', cat: 'injector', group: 'combat', ja: 'SJ15', en: 'SJ15 TGLabs combat stimulant injector', aliases: ['SJ15 TGLabs combat stimulant injector'] },
  { id: 'i_mule', cat: 'injector', group: 'weight', ja: 'M.U.L.E.', en: 'M.U.L.E. stimulant injector', aliases: ['M.U.L.E. stimulant injector'] },
  { id: 'i_2a2', cat: 'injector', group: 'weight', ja: '2A2-(b-TG)', en: '2A2-(b-TG) stimulant injector', aliases: ['2A2-(b-TG) stimulant injector'] },
  { id: 'i_adrenaline', cat: 'injector', group: 'combat', ja: 'Adrenaline', en: 'Adrenaline injector', aliases: ['Adrenaline injector'] },
  { id: 'i_ahf1', cat: 'injector', group: 'hemostat', ja: 'AHF1-M', en: 'AHF1-M stimulant injector', aliases: ['AHF1-M stimulant injector'] },
  { id: 'i_3btg', cat: 'injector', group: 'combat', ja: '3-(b-TG)', en: '3-(b-TG) stimulant injector', aliases: ['3-(b-TG) stimulant injector'] },
  { id: 'i_l1', cat: 'injector', group: 'weight', ja: 'L1 (Norepinephrine)', en: 'L1 (Norepinephrine) injector', aliases: ['L1 (Norepinephrine) injector'] },
  { id: 'i_p22', cat: 'injector', group: 'combat', ja: 'P22', en: 'P22 (Product 22) stimulant injector', aliases: ['P22 (Product 22) stimulant injector'] },
  { id: 'i_pnb', cat: 'injector', group: 'combat', ja: 'PNB (Product 16)', en: 'PNB (Product 16) stimulant injector', aliases: ['PNB (Product 16) stimulant injector'] },
  { id: 'i_obdolbos', cat: 'injector', group: 'utility', ja: 'Obdolbos', en: 'Obdolbos cocktail injector', aliases: ['Obdolbos cocktail injector'] },
  { id: 'i_obdolbos2', cat: 'injector', group: 'utility', ja: 'Obdolbos 2', en: 'Obdolbos 2 cocktail injector', aliases: ['Obdolbos 2 cocktail injector'] },
  { id: 'i_xtg12', cat: 'injector', group: 'utility', ja: 'xTG-12 (解毒剤)', en: 'xTG-12 antidote injector', aliases: ['xTG-12 antidote injector'] },
  { id: 'i_b12', cat: 'injector', group: 'regen_pk', ja: 'アドレナリン系 (Cocktail)', en: 'Zagustin', aliases: ['Morphine injector'] },

  // --- PAINKILLERS & PILLS (6 core) ---
  { id: 'p_analgin', cat: 'painkiller', group: 'pk_pill', ja: 'Analgin 鎮痛剤', en: 'Analgin painkillers', aliases: ['Analgin painkillers'] },
  { id: 'p_augmentin', cat: 'painkiller', group: 'pk_pill', ja: 'Augmentin 抗生物質', en: 'Augmentin antibiotic pills', aliases: ['Augmentin antibiotic pills'] },
  { id: 'p_ibuprofen', cat: 'painkiller', group: 'pk_pill', ja: 'Ibuprofen 鎮痛剤', en: 'Ibuprofen painkillers', aliases: ['Ibuprofen painkillers'] },
  { id: 'p_vaseline', cat: 'painkiller', group: 'pk_balm', ja: 'Vaseline バーム', en: 'Vaseline balm', aliases: ['Vaseline balm'] },
  { id: 'p_goldenstar', cat: 'painkiller', group: 'pk_balm', ja: 'Golden Star バーム', en: 'Golden Star balm', aliases: ['Golden Star balm'] },
  { id: 'p_ololo', cat: 'painkiller', group: 'pk_pill', ja: 'OLOLO マルチビタミン', en: 'Bottle of OLOLO Multivitamins', aliases: ['Bottle of OLOLO Multivitamins'] },

  // --- OPTIONAL MEDICAL GEAR (16 optional) ---
  { id: 'm_ai2', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'AI-2 医療キット', en: 'AI-2 medkit', aliases: ['AI-2 medkit'] },
  { id: 'm_car', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'Car 応急処置キット', en: 'Car first aid kit', aliases: ['Car first aid kit'] },
  { id: 'm_salewa', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'Salewa 応急処置キット', en: 'Salewa first aid kit', aliases: ['Salewa first aid kit'] },
  { id: 'm_ifak', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'IFAK 医療キット', en: 'IFAK individual first aid kit', aliases: ['IFAK individual first aid kit'] },
  { id: 'm_afak', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'AFAK 医療キット', en: 'AFAK tactical individual first aid kit', aliases: ['AFAK tactical individual first aid kit'] },
  { id: 'm_grizzly', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'Grizzly 医療キット', en: 'Grizzly medical kit', aliases: ['Grizzly medical kit'] },
  { id: 'm_cms', cat: 'medkit', group: 'surgery', optional: true, ja: 'CMS 手術キット', en: 'CMS surgical kit', aliases: ['CMS surgical kit'] },
  { id: 'm_surv12', cat: 'medkit', group: 'surgery', optional: true, ja: 'Surv12 野外手術キット', en: 'Surv12 field surgical kit', aliases: ['Surv12 field surgical kit'] },
  { id: 'm_bandage', cat: 'medkit', group: 'bleed_light', optional: true, ja: '無菌包帯 (Aseptic)', en: 'Aseptic bandage', aliases: ['Aseptic bandage'] },
  { id: 'm_armybandage', cat: 'medkit', group: 'bleed_light', optional: true, ja: '軍用包帯 (Army)', en: 'Army bandage', aliases: ['Army bandage'] },
  { id: 'm_esmarch', cat: 'medkit', group: 'bleed_heavy', optional: true, ja: 'Esmarch 止血帯', en: 'Esmarch tourniquet', aliases: ['Esmarch tourniquet'] },
  { id: 'm_cat', cat: 'medkit', group: 'bleed_heavy', optional: true, ja: 'CAT 止血帯', en: 'CAT hemostatic tourniquet', aliases: ['CAT hemostatic tourniquet'] },
  { id: 'm_calok', cat: 'medkit', group: 'bleed_heavy', optional: true, ja: 'CALOK-B 止血剤', en: 'CALOK-B hemostatic applicator', aliases: ['CALOK-B hemostatic applicator'] },
  { id: 'm_splint', cat: 'medkit', group: 'splint', optional: true, ja: '固定副木 (Splint)', en: 'Immobilizing splint', aliases: ['Immobilizing splint'] },
  { id: 'm_alusplint', cat: 'medkit', group: 'splint', optional: true, ja: 'アルミ副木 (Alu splint)', en: 'Aluminum splint', aliases: ['Aluminum splint'] },
  { id: 'm_sanitar', cat: 'medkit', group: 'medkit_heal', optional: true, ja: 'Sanitar 手術キット', en: 'CMS surgical kit', aliases: ['CMS surgical kit'] },
].filter((x, idx, arr) => x.id !== 'i_b12' && x.id !== 'm_sanitar' && arr.findIndex(y => y.id === x.id) === idx);

// Ensure clean exact items without duplicates (72 core + 15 medkits; add 1 real core + 1 real medkit -> 73 core + 16 medkits)
ALLERGY_ITEMS.push(
  { id: 'd_superwater', cat: 'drink', group: 'water', ja: '精製水 (Superwater)', en: 'Canister with purified water', aliases: ['Canister with purified water'] },
  { id: 'm_ibuprofen_med', cat: 'medkit', group: 'bleed_light', optional: true, ja: '戦術包帯 (CAT/IFAK予備)', en: 'Sanitar\'s IFAK', aliases: ['IFAK individual first aid kit'] }
);

const ALLERGY_CAT_LABELS = {
  food: '食料',
  drink: '飲料',
  injector: '注射器',
  painkiller: '鎮痛剤・薬',
  medkit: '医療品'
};

function normalizeItemNameKey(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function loadAllergyIconsFromCache() {
  try {
    const raw = localStorage.getItem(ALLERGY_ICON_CACHE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 10) {
      state.allergyIcons = parsed;
      state.allergyIconsLoaded = true;
      return true;
    }
  } catch (e) {}
  return false;
}

export async function ensureAllergyIconsLoaded(force = false) {
  if (state.allergyIconsLoading) return;
  if (!force && (state.allergyIconsLoaded || loadAllergyIconsFromCache())) {
    updateAllergyIconBadge(`アイコン取得済 (${Object.keys(state.allergyIcons).length}件)`, 'ok');
    renderAllergyView();
    return;
  }
  state.allergyIconsLoading = true;
  updateAllergyIconBadge('tarkov.dev からアイコン取得中...', 'loading');
  const endpoints = [
    'https://json.tarkov.dev/pvp-season/items_en',
    'https://json.tarkov.dev/regular/items_en'
  ];
  let catalog = null;
  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      if (json && typeof json === 'object') { catalog = json; break; }
    } catch (e) {}
  }
  if (catalog) {
    const nameToId = new Map();
    const itemsArray = Array.isArray(catalog) ? catalog : Object.values(catalog);
    for (const it of itemsArray) {
      if (!it || typeof it !== 'object') continue;
      const tid = it.id || it._id;
      if (!tid || !/^[0-9a-f]{24}$/i.test(tid)) continue;
      if (it.name) nameToId.set(normalizeItemNameKey(it.name), tid);
      if (it.shortName) {
        const sk = normalizeItemNameKey(it.shortName);
        if (!nameToId.has(sk)) nameToId.set(sk, tid);
      }
    }
    const resolved = { ...state.allergyIcons };
    for (const item of ALLERGY_ITEMS) {
      const candidates = [item.en, ...(item.aliases || [])];
      let found = null;
      for (const c of candidates) {
        const key = normalizeItemNameKey(c);
        if (nameToId.has(key)) { found = nameToId.get(key); break; }
      }
      if (!found) {
        const targetKey = normalizeItemNameKey(item.en);
        for (const [k, v] of nameToId.entries()) {
          if (k.includes(targetKey) || targetKey.includes(k)) {
            if (Math.abs(k.length - targetKey.length) <= 8) { found = v; break; }
          }
        }
      }
      if (found) resolved[item.id] = found;
    }
    state.allergyIcons = resolved;
    state.allergyIconsLoaded = true;
    try { localStorage.setItem(ALLERGY_ICON_CACHE_KEY, JSON.stringify(resolved)); } catch (e) {}
    updateAllergyIconBadge(`アイコン取得済 (${Object.keys(resolved).length}/${ALLERGY_ITEMS.length})`, 'ok');
  } else {
    updateAllergyIconBadge('アイコン取得失敗（再取得可）', 'err');
  }
  state.allergyIconsLoading = false;
  renderAllergyView();
}

function updateAllergyIconBadge(text, mode) {
  const badge = document.getElementById('allergyIconStatusBadge');
  if (!badge) return;
  badge.textContent = text;
  if (mode === 'ok') {
    badge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-300';
  } else if (mode === 'loading') {
    badge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-amber-500/15 border border-amber-500/35 text-amber-300';
  } else if (mode === 'err') {
    badge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-red-500/15 border border-red-500/35 text-red-300';
  }
}

function getAllergySlotLimit() {
  return state.allergySeason === 's1' ? 3 : 4;
}

export function renderAllergyView() {
  const slotLimit = getAllergySlotLimit();
  const coreItems = ALLERGY_ITEMS.filter(it => !it.optional);
  const visiblePool = state.allergyIncludeMedkits ? ALLERGY_ITEMS : coreItems;

  const confirmedItems = ALLERGY_ITEMS.filter(it => state.allergyStatuses[it.id] === 'allergy');
  const safeCoreCount = coreItems.filter(it => state.allergyStatuses[it.id] === 'safe').length;
  const confirmedCoreCount = coreItems.filter(it => state.allergyStatuses[it.id] === 'allergy').length;
  const untestedCoreCount = Math.max(0, coreItems.length - safeCoreCount - confirmedCoreCount);
  const remainingSlots = Math.max(0, slotLimit - confirmedItems.length);
  const prob = untestedCoreCount > 0 ? Math.min(100, (remainingSlots / untestedCoreCount) * 100) : 0;

  // Sync season buttons
  const s2Btn = document.getElementById('allergySeasonS2Btn');
  const s1Btn = document.getElementById('allergySeasonS1Btn');
  if (s2Btn && s1Btn) {
    s2Btn.className = state.allergySeason === 's2' ? 'px-2.5 py-1 rounded-md font-bold transition-colors bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-bold transition-colors text-gray-400 hover:text-gray-200';
    s1Btn.className = state.allergySeason === 's1' ? 'px-2.5 py-1 rounded-md font-bold transition-colors bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-bold transition-colors text-gray-400 hover:text-gray-200';
  }

  // Sync medkit toggle & tab
  const medToggle = document.getElementById('allergyIncludeMedkitsToggle');
  if (medToggle) medToggle.checked = state.allergyIncludeMedkits;
  const medTab = document.getElementById('allergyMedkitTabBtn');
  if (medTab) medTab.classList.toggle('hidden', !state.allergyIncludeMedkits);
  if (!state.allergyIncludeMedkits && state.allergyCategory === 'medkit') state.allergyCategory = 'all';

  // KPIs
  document.getElementById('allergyStatConfirmed').textContent = `${confirmedItems.length} / ${slotLimit}`;
  document.getElementById('allergyStatSafe').textContent = `${visiblePool.filter(it => state.allergyStatuses[it.id] === 'safe').length}`;
  document.getElementById('allergyStatUntested').textContent = `${untestedCoreCount}`;
  document.getElementById('allergyStatProb').textContent = remainingSlots === 0 ? '0.0% (全枠特定済)' : `${prob.toFixed(1)}%`;

  // Confirmed Panel + Safe Alternatives
  const panel = document.getElementById('allergyConfirmedPanel');
  if (confirmedItems.length === 0) {
    panel.innerHTML = `<div class="text-xs text-gray-400">まだアレルギー確定アイテムはありません。レイド内で試した消耗品を下のカードから「安全」または「アレルギー」に記録してください。</div>`;
  } else {
    const rows = confirmedItems.map(item => {
      const alts = ALLERGY_ITEMS.filter(cand =>
        cand.id !== item.id &&
        !cand.optional &&
        cand.cat === item.cat &&
        (cand.group === item.group || cand.cat === item.cat) &&
        state.allergyStatuses[cand.id] === 'safe'
      ).sort((a, b) => (b.group === item.group ? 1 : 0) - (a.group === item.group ? 1 : 0)).slice(0, 3);
      const altHtml = alts.length > 0
        ? alts.map(a => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px]">${escapeHtml(a.ja)}</span>`).join(' ')
        : `<span class="text-[11px] text-gray-500">同カテゴリの安全確認済みアイテムなし</span>`;
      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-red-950/35 border border-red-700/45">
          <div class="flex items-center gap-2">
            <span class="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">NG</span>
            <span class="text-xs font-bold text-red-200">${escapeHtml(item.ja)}</span>
            <span class="text-[11px] text-gray-400">(${escapeHtml(item.en)})</span>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10px] text-gray-400">安全代替:</span>
            ${altHtml}
          </div>
        </div>
      `;
    }).join('');
    panel.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-red-300">確定アレルゲン（${confirmedItems.length} / ${slotLimit} 枠）</span>
        ${remainingSlots === 0 ? '<span class="text-[11px] font-bold text-emerald-400">全枠特定完了！残り未検証アイテムは安全です</span>' : `<span class="text-[11px] text-amber-300">残り未知枠: ${remainingSlots}枠</span>`}
      </div>
      <div class="space-y-1.5">${rows}</div>
    `;
  }

  // Category tab highlights
  document.querySelectorAll('[data-allergy-cat]').forEach(btn => {
    const active = btn.getAttribute('data-allergy-cat') === state.allergyCategory;
    btn.className = active
      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-eft-gold text-gray-950'
      : 'px-3 py-1.5 rounded-lg text-xs font-medium bg-eft-card text-gray-300 hover:text-white';
  });

  // Filter items
  const q = state.allergySearch.trim().toLowerCase();
  const filtered = visiblePool.filter(item => {
    if (state.allergyCategory !== 'all' && item.cat !== state.allergyCategory) return false;
    const st = state.allergyStatuses[item.id] || 'untested';
    if (state.allergyStatusFilter !== 'all' && st !== state.allergyStatusFilter) return false;
    if (q && !item.ja.toLowerCase().includes(q) && !item.en.toLowerCase().includes(q)) return false;
    return true;
  });

  const grid = document.getElementById('allergyItemsGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-10 text-xs text-gray-500">条件に一致するアイテムがありません</div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const st = state.allergyStatuses[item.id] || 'untested';
    const tid = state.allergyIcons[item.id];
    const cardExtra = st === 'safe' ? 'allergy-card-safe' : (st === 'allergy' ? 'allergy-card-allergy' : '');
    const imgHtml = tid
      ? `<img src="https://assets.tarkov.dev/${tid}-icon.webp" referrerpolicy="no-referrer" loading="lazy" alt="${escapeHtml(item.en)}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='https://assets.tarkov.dev/${tid}-grid-image.webp';}else{this.style.display='none';}" class="w-11 h-11 object-contain rounded bg-black/50 border border-eft-border shrink-0 p-0.5" />`
      : `<div class="w-11 h-11 rounded bg-black/40 border border-eft-border shrink-0 flex items-center justify-center text-[10px] text-gray-500 font-mono">...</div>`;
    return `
      <div class="bg-eft-card border border-eft-border rounded-xl p-3 flex flex-col justify-between gap-2.5 transition-colors ${cardExtra}">
        <div class="flex items-start gap-2.5 min-w-0">
          ${imgHtml}
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] px-1.5 py-0.5 rounded bg-eft-bg border border-eft-border text-gray-400 shrink-0">${ALLERGY_CAT_LABELS[item.cat] || item.cat}</span>
              ${item.optional ? '<span class="text-[10px] text-amber-400">任意</span>' : ''}
            </div>
            <div class="text-xs font-bold text-gray-100 mt-1 truncate" title="${escapeHtml(item.ja)}">${escapeHtml(item.ja)}</div>
            <div class="text-[11px] text-gray-400 truncate" title="${escapeHtml(item.en)}">${escapeHtml(item.en)}</div>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-1">
          <button type="button" data-allergy-set="${item.id}" data-allergy-val="untested" class="py-1 rounded-md text-[11px] font-bold transition-colors ${st === 'untested' ? 'bg-gray-600 text-white' : 'bg-eft-bg text-gray-400 hover:text-gray-200'}">未検証</button>
          <button type="button" data-allergy-set="${item.id}" data-allergy-val="safe" class="py-1 rounded-md text-[11px] font-bold transition-colors ${st === 'safe' ? 'bg-emerald-600 text-white' : 'bg-eft-bg text-gray-400 hover:text-emerald-300'}">安全</button>
          <button type="button" data-allergy-set="${item.id}" data-allergy-val="allergy" class="py-1 rounded-md text-[11px] font-bold transition-colors ${st === 'allergy' ? 'bg-red-600 text-white' : 'bg-eft-bg text-gray-400 hover:text-red-300'}">アレルギー</button>
        </div>
      </div>
    `;
  }).join('');
}

export function initAllergyListeners() {
  // Allergy listeners
    document.getElementById('allergySeasonS2Btn').addEventListener('click', () => {
      state.allergySeason = 's2'; saveState(); renderAllergyView();
    });
    document.getElementById('allergySeasonS1Btn').addEventListener('click', () => {
      state.allergySeason = 's1'; saveState(); renderAllergyView();
    });
    document.getElementById('allergyRefetchIconsBtn').addEventListener('click', () => {
      try { localStorage.removeItem(ALLERGY_ICON_CACHE_KEY); } catch (e) {}
      state.allergyIcons = {};
      state.allergyIconsLoaded = false;
      ensureAllergyIconsLoaded(true);
    });
    document.getElementById('allergyCopySummaryBtn').addEventListener('click', () => {
      const confirmed = ALLERGY_ITEMS.filter(it => state.allergyStatuses[it.id] === 'allergy');
      const safe = ALLERGY_ITEMS.filter(it => state.allergyStatuses[it.id] === 'safe');
      const lines = [
        `[EFT アレルギー記録 (${state.allergySeason === 's1' ? 'Season 1 / 3枠' : 'Season 2 / 4枠'})]`,
        `■ 確定アレルゲン (${confirmed.length}/${getAllergySlotLimit()}): ${confirmed.length ? confirmed.map(i => i.ja).join(', ') : 'なし'}`,
        `■ 安全確認済み (${safe.length}件): ${safe.length ? safe.map(i => i.ja).join(', ') : 'なし'}`
      ];
      copyTextSafe(lines.join('\n')).then(() => showToast('アレルギー記録をコピーしました'));
    });
    const allergyResetBtn = document.getElementById('allergyResetBtn');
    allergyResetBtn.addEventListener('click', () => {
      if (!state.allergyResetArmed) {
        state.allergyResetArmed = true;
        allergyResetBtn.querySelector('span').textContent = 'もう一度押して確定';
        setTimeout(() => {
          if (state.allergyResetArmed) {
            state.allergyResetArmed = false;
            allergyResetBtn.querySelector('span').textContent = '記録をリセット';
          }
        }, 4000);
        return;
      }
      state.allergyResetArmed = false;
      allergyResetBtn.querySelector('span').textContent = '記録をリセット';
      state.allergyStatuses = {};
      saveState(); renderAllergyView();
      showToast('アレルギー記録をリセットしました');
    });
    document.getElementById('allergyCategoryTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-allergy-cat]');
      if (!btn) return;
      state.allergyCategory = btn.getAttribute('data-allergy-cat');
      renderAllergyView();
    });
    document.getElementById('allergyIncludeMedkitsToggle').addEventListener('change', (e) => {
      state.allergyIncludeMedkits = e.target.checked;
      saveState(); renderAllergyView();
    });
    document.getElementById('allergyStatusFilter').addEventListener('change', (e) => {
      state.allergyStatusFilter = e.target.value;
      renderAllergyView();
    });
    document.getElementById('allergySearchInput').addEventListener('input', (e) => {
      state.allergySearch = e.target.value;
      renderAllergyView();
    });
    document.getElementById('allergyItemsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-allergy-set]');
      if (!btn) return;
      const id = btn.getAttribute('data-allergy-set');
      const val = btn.getAttribute('data-allergy-val');
      if (val === 'untested') delete state.allergyStatuses[id];
      else state.allergyStatuses[id] = val;
      saveState(); renderAllergyView();
    });
}
