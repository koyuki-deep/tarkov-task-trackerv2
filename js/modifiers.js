// Ver 2.0: Seasonal Modifiers Planner (Season 2 UNTAR Control Patch 1.4.0.0 & Season 1 Kord Breach)
import { state, saveState, showToast, escapeHtml, copyTextSafe } from './state.js';

// =========================================================================
// SEASONAL MODIFIERS DATA & LOGIC (Season 2 UNTAR Control & Season 1 Kord Breach)
// =========================================================================
export const S2_GLOBAL_MODIFIERS = [
  { ja: 'UNTAR CONTROL', en: 'UNTAR CONTROL', desc: '全ロケーションでUNTAR部隊のパトロールが強化され、専用タスクや戦利品ルールが適用されます。' },
  { ja: '厳しい時代', en: 'Tough Times', desc: '経済・トレード環境が厳格化され、物資の価値と生存の重要性が大きく高まります。' },
  { ja: '平和なマーケット', en: 'Peace Market', desc: 'フリーマーケットの出品・取引ルールにシーズン固有の制限・調整が適用されます。' },
  { ja: '保険なし', en: 'No Insurance', desc: '標準のトレーダー保険が利用不可になります（Peacekeeperの保険モディファイアを除く）。' },
  { ja: '物資の供給不足', en: 'Supply Shortage', desc: 'レイド内およびトレーダーの物資供給量が減少し、希少アイテムの確保が難しくなります。' },
  { ja: '賢いPMC', en: 'Smart PMCs', desc: 'AI挙動や戦闘環境が強化され、より戦術的な立ち回りが求められます。' }
];

export const MODIFIERS_DATA = {
  s2: {
    label: 'Season 2: UNTAR Control (Patch 1.4.0.0)',
    positive: [
      { id: 's2_lockpicker', cost: -1, ja: '鍵師', en: 'Lockpicker', desc: 'マルチツールで南京錠付きドア・コンテナを解錠できる。' },
      { id: 's2_introvert', cost: -1, ja: '内気', en: 'Introvert', desc: 'ソロ出撃時のスキル成長速度+30%（Smart PMCsと重複）。' },
      { id: 's2_tap_rack_roll', cost: -1, ja: 'タップ、ラック、ロール', en: 'Tap, Rack, Roll', desc: 'TroubleshootingスキルLv40開始＆点検なしでジャム解除可能。' },
      { id: 's2_juice_time', cost: -1, ja: 'ジュースタイム', en: 'Juice Time', desc: 'パイナップルジュース飲用で240秒間の鎮痛効果を得る。' },
      { id: 's2_diet', cost: -1, ja: 'ダイエット', en: 'Diet', desc: 'すべての食料・飲料の消費リソースを50%軽減。' },
      { id: 's2_lucky', cost: -1, ja: 'ラッキー', en: 'Lucky', desc: '「Audentes fortuna iuvat!」（確率判定に有利な補正）。' },
      { id: 's2_enh_secure', cost: -2, ja: '強化セキュアコンテナ', en: 'Enhanced Secure Container', desc: '死亡しても収納品のFiR状態を維持できるEpsilon X(8マス)で開始。' },
      { id: 's2_fast_craft', cost: -2, ja: '高速クラフト', en: 'Fast Crafting', desc: 'CraftingスキルLv40開始＆同スキル成長速度+100%。' },
      { id: 's2_ref_builders', cost: -2, ja: 'REFの建設業者', en: "Ref's Builders", desc: 'スタッシュを除く全ハイドアウト設備をGPコインとLegaメダルのみで建設。' },
      { id: 's2_klepto', cost: -2, ja: '窃盗症', en: 'Kleptomaniac', desc: 'SearchスキルLv40開始＆同スキル成長速度+100%。' },
      { id: 's2_friends_extract', cost: -2, ja: '友人の脱出', en: "Friend's Extract", desc: 'PMCレイド毎にScav脱出地点が1つ追加で利用可能（該当マップのみ）。' },
      { id: 's2_heavyweight', cost: -2, ja: 'ヘビー級', en: 'Heavyweight', desc: '移動速度-5%の代わりに最大積載重量+30kg（過積載ライン+5kg）。' },
      { id: 's2_cold_blooded', cost: -2, ja: '変温動物', en: 'Cold-Blooded', desc: 'レイド中の体温が下がり、サーマルスコープから視認されにくくなる。' },
      { id: 's2_sailor', cost: -2, ja: '船乗りのノスタルジア', en: "Sailor's Nostalgia", desc: '魚缶を食べると600秒間、HP持続回復(+1/s)を得る。' },
      { id: 's2_street_tax', cost: -2, ja: 'みかじめ料', en: 'Street Tax', desc: '週に1回、Scavから多額のみかじめ料を受け取れる。' },
      { id: 's2_tarkov_shooter', cost: -2, ja: 'THE TARKOV SHOOTER', en: 'The Tarkov Shooter', desc: 'ボルトアクションライフルスキルがLv51（エリート）で開始。' },
      { id: 's2_hypodipsia', cost: -2, ja: '寡飲症', en: 'Hypodipsia', desc: '水分消費速度-50%。' },
      { id: 's2_polyphagia', cost: -2, ja: '多食症', en: 'Polyphagia', desc: 'エネルギー消費速度-45%。' },
      { id: 's2_sturdy_bones', cost: -2, ja: '骨太', en: 'Sturdy Bones', desc: '骨折確率-50%、落下ダメージ-30%。' },
      { id: 's2_pk_insurance', cost: -3, ja: 'PEACEKEEPERの保険', en: "Peacekeeper's Insurance", desc: '「保険なし」ルール下でもPeacekeeper経由（ユーロ払い）で保険を利用可能。' },
      { id: 's2_prodigy', cost: -3, ja: '天才', en: 'Prodigy', desc: 'ソロ・スクワッド問わず全スキル成長速度+20%。' },
      { id: 's2_adv_hideout', cost: -4, ja: '高度なハイドアウト', en: 'Advanced Hideout', desc: 'ビットコインファーム・ジム・Scavケースなど主要設備Lv1建設済で開始。' },
      { id: 's2_safecracker', cost: -4, ja: '金庫破り', en: 'Safecracker', desc: '鍵・キーカード使用時に40%の確率で使用回数を消費しない。' },
      { id: 's2_bushborne', cost: -4, ja: '茂みの住人', en: 'Bushborne', desc: '茂みの移動音-75%、茂みによる移動速度低下を無効化。' },
      { id: 's2_sprinter', cost: -4, ja: 'スプリンター', en: 'Sprinter', desc: 'ダッシュ移動速度+15%。' },
      { id: 's2_marathon', cost: -5, ja: 'マラソンランナー', en: 'Marathon Runner', desc: '腕・脚のスタミナ消費-25%。' },
      { id: 's2_youth', cost: -6, ja: '若さ', en: 'Youth', desc: 'エネルギー消費-20%、腕・脚の最大スタミナ+25。' },
      { id: 's2_hercules', cost: -6, ja: 'ヘラクレス', en: 'Hercules', desc: '筋力(Strength)＆持久力(Endurance)がLv20で開始。' },
      { id: 's2_thrombophilia', cost: -6, ja: '血栓症', en: 'Thrombophilia', desc: '出血発生確率-100%（出血しない）。' },
      { id: 's2_average', cost: -8, ja: '平均', en: 'Average', desc: '全スキルがLv30固定（それ以上成長不可）。' },
      { id: 's2_kappa', cost: -8, ja: 'KAPPAプロトコル', en: 'Kappa Protocol', desc: 'Kappaセキュアコンテナ(3x4)を最初から所持してスタート。' },
    ],
    negative: [
      { id: 's2_extrovert', cost: 1, ja: '社交的', en: 'Extrovert', desc: 'ソロ出撃時のスキル成長速度-30%。' },
      { id: 's2_well_that_hurt', cost: 1, ja: '痛いじゃないか！', en: 'Well That Hurt!', desc: '医療キットの使用消費リソース+33%。' },
      { id: 's2_polydipsia', cost: 1, ja: '多飲症', en: 'Polydipsia', desc: '水分消費速度+25%。' },
      { id: 's2_cfs', cost: 1, ja: '慢性疲労症候群', en: 'Chronic Fatigue Syndrome', desc: 'エネルギー消費速度+20%。' },
      { id: 's2_third_leg', cost: 1, ja: '第三の足', en: 'Third Leg', desc: '移動速度-2%の代わりにTherapistからの購入価格5%割引。' },
      { id: 's2_unlucky', cost: 1, ja: 'アンラッキー', en: 'Unlucky', desc: '不運により思わぬ悪影響（ジャム・出血等）が発生しやすくなる。' },
      { id: 's2_allergic', cost: 2, ja: 'アレルギー', en: 'Allergic', desc: 'ランダムな4種類の食料・医薬品に対してアレルギー反応が発生。', isAllergy: true },
      { id: 's2_schizo', cost: 2, ja: '幻覚症', en: 'Schizo', desc: 'レイド中に時折、幻聴（足音や茂み音など）が聞こえる。' },
      { id: 's2_no_repairs', cost: 2, ja: '修理不可', en: 'No Repairs', desc: 'トレーダーでの装備修理が不可（修理キットは使用可）。' },
      { id: 's2_loose_tongue', cost: 2, ja: 'おしゃべり', en: 'Loose Tongue', desc: '行動後にPMCが意図せずボイスラインを発してしまう。' },
      { id: 's2_three_fingered', cost: 2, ja: '三本指', en: 'Three-Fingered', desc: 'リロード時に15%の確率でマガジンを地面に落とす。' },
      { id: 's2_no_fence', cost: 2, ja: 'FENCEからの寵愛なし', en: 'No Love From Fence', desc: 'Fence友好度-7.0で開始（BTR利用不可・車両脱出高額化など）。' },
      { id: 's2_zero_to_hero', cost: 2, ja: 'ZERO TO HERO', en: 'Zero to Hero', desc: '完全な空キャラクター・ボーナスアイテムなしでスタート。' },
      { id: 's2_hemophilia', cost: 2, ja: '血友病', en: 'Hemophilia', desc: '出血発生確率+70%。' },
      { id: 's2_osteoporosis', cost: 2, ja: '骨粗しょう症', en: 'Osteoporosis', desc: '骨折確率+50%、落下ダメージ+50%。' },
      { id: 's2_dr_jekyll', cost: 2, ja: 'ジキル博士', en: 'Dr. Jekyll', desc: '一度付いた傷口(Fresh Wound)がレイド終了まで消えない。' },
      { id: 's2_shaky_aim', cost: 3, ja: '震えるエイム', en: 'Shaky Aim', desc: '3秒以上ADSを続けると手の震え・痛み・視野狭窄が発生。' },
      { id: 's2_no_scav', cost: 3, ja: 'SCAV出撃不可', en: 'No Scav Runs', desc: 'Player Scavでの出撃が完全にロックされる。' },
      { id: 's2_deadline', cost: 3, ja: 'デッドライン', en: 'Deadline', desc: '30日以内にいずれかのエンディング到達必須（未達でキャラ初期化）。' },
      { id: 's2_coagulopathy', cost: 3, ja: '血液凝固障害', en: 'Coagulopathy', desc: '発生する出血がすべて即座に「重出血」になる。' },
      { id: 's2_exhaustion', cost: 4, ja: '疲労困憊', en: 'Exhaustion', desc: '腕・脚の最大スタミナ-20。' },
      { id: 's2_pers_vacuum', cost: 5, ja: '空っぽな人間', en: 'Personality Vacuum', desc: 'Charisma上昇不可＆全トレーダーのアイテム・サービス価格+50%。' },
      { id: 's2_broken_secure', cost: 6, ja: '壊れたセキュアコンテナ', en: 'Broken Secure Container', desc: 'コンテナに現金・鍵・タグ・注射器・特殊装備・一部ケース・BP書類しか入れられない。' },
      { id: 's2_incompetent', cost: 8, ja: '不器用', en: 'Incompetent', desc: 'スキル成長速度-100%（スキルが成長しない）。' },
      { id: 's2_no_flea', cost: 8, ja: 'フリーマーケット利用不可', en: 'No Flea Market', desc: 'Peace Market解放後もフリーマーケットでのプレイヤー取引が不可。' },
    ],
    // Verified Patch 1.4.0.0 mutually exclusive pairs (symmetric)
    incompatiblePairs: [
      // Skill progression 5-way clique (10 pairs)
      ['s2_introvert', 's2_extrovert'],
      ['s2_introvert', 's2_prodigy'],
      ['s2_introvert', 's2_incompetent'],
      ['s2_introvert', 's2_average'],
      ['s2_extrovert', 's2_prodigy'],
      ['s2_extrovert', 's2_incompetent'],
      ['s2_extrovert', 's2_average'],
      ['s2_prodigy', 's2_incompetent'],
      ['s2_prodigy', 's2_average'],
      ['s2_incompetent', 's2_average'],
      // Average vs starting-skill & Zero to Hero (6 pairs)
      ['s2_average', 's2_hercules'],
      ['s2_average', 's2_klepto'],
      ['s2_average', 's2_tap_rack_roll'],
      ['s2_average', 's2_tarkov_shooter'],
      ['s2_average', 's2_fast_craft'],
      ['s2_average', 's2_zero_to_hero'],
      // Hideout 3-way clique (3 pairs)
      ['s2_adv_hideout', 's2_fast_craft'],
      ['s2_adv_hideout', 's2_ref_builders'],
      ['s2_fast_craft', 's2_ref_builders'],
      // Movement & Speed (5 pairs)
      ['s2_sprinter', 's2_marathon'],
      ['s2_sprinter', 's2_heavyweight'],
      ['s2_sprinter', 's2_third_leg'],
      ['s2_third_leg', 's2_heavyweight'],
      ['s2_third_leg', 's2_pers_vacuum'],
      // Stamina & Energy (5 pairs)
      ['s2_marathon', 's2_exhaustion'],
      ['s2_youth', 's2_exhaustion'],
      ['s2_youth', 's2_cfs'],
      ['s2_youth', 's2_polyphagia'],
      ['s2_cfs', 's2_polyphagia'],
      // Containers & Zero to Hero (9 pairs)
      ['s2_enh_secure', 's2_kappa'],
      ['s2_enh_secure', 's2_zero_to_hero'],
      ['s2_kappa', 's2_zero_to_hero'],
      ['s2_zero_to_hero', 's2_hercules'],
      ['s2_zero_to_hero', 's2_klepto'],
      ['s2_zero_to_hero', 's2_tap_rack_roll'],
      ['s2_zero_to_hero', 's2_tarkov_shooter'],
      ['s2_zero_to_hero', 's2_fast_craft'],
      ['s2_zero_to_hero', 's2_street_tax'],
      // Fence / Scav (2 pairs)
      ['s2_no_fence', 's2_no_scav'],
      ['s2_no_fence', 's2_street_tax'],
      // Bleeding 3-way clique (3 pairs)
      ['s2_thrombophilia', 's2_hemophilia'],
      ['s2_thrombophilia', 's2_coagulopathy'],
      ['s2_hemophilia', 's2_coagulopathy'],
      // Hydration / Bones / Luck (3 pairs)
      ['s2_polydipsia', 's2_hypodipsia'],
      ['s2_osteoporosis', 's2_sturdy_bones'],
      ['s2_lucky', 's2_unlucky'],
    ]
  },
  s1: {
    label: 'Season 1: Kord Breach',
    positive: [
      { id: 's1_street_tax', cost: -1, ja: 'みかじめ料', en: 'Street Tax', desc: 'Scavから定期的にみかじめ料を受け取れる。' },
      { id: 's1_lucky', cost: -1, ja: '幸運', en: 'Lucky', desc: '確率判定に有利な補正。' },
      { id: 's1_juice_time', cost: -2, ja: 'ジュースタイム', en: 'Juice Time', desc: 'ジュース飲用時に鎮痛効果を付与。' },
      { id: 's1_tarkov_shooter', cost: -2, ja: 'タルコフシューター', en: 'The Tarkov Shooter', desc: 'ボルトアクションライフルスキルが高レベル開始。' },
      { id: 's1_diet', cost: -2, ja: 'ダイエット', en: 'Diet', desc: '飲食消耗を軽減。' },
      { id: 's1_thrombophilia', cost: -2, ja: '血栓傾向', en: 'Thrombophilia', desc: '出血発生率を低減。' },
      { id: 's1_hypodipsia', cost: -2, ja: '低飲水症', en: 'Hypodipsia', desc: '水分消費速度を軽減。' },
      { id: 's1_polyphagia', cost: -2, ja: '多食症', en: 'Polyphagia', desc: 'エネルギー消費速度を軽減。' },
      { id: 's1_sailor', cost: -2, ja: '船乗りの郷愁', en: "Sailor's Nostalgia", desc: '持続HP回復バフを獲得。' },
      { id: 's1_marathon', cost: -3, ja: 'マラソンランナー', en: 'Marathon Runner', desc: 'スタミナ消費軽減。' },
      { id: 's1_sturdy_bones', cost: -3, ja: '丈夫な骨', en: 'Sturdy Bones', desc: '骨折確率・落下ダメージ軽減。' },
      { id: 's1_sprinter', cost: -3, ja: 'スプリンター', en: 'Sprinter', desc: 'ダッシュ移動速度上昇。' },
      { id: 's1_bushborne', cost: -5, ja: '茂みの達人', en: 'Bushborne', desc: '茂みノイズ軽減・減速無効化。' },
      { id: 's1_prodigy', cost: -5, ja: '神童', en: 'Prodigy', desc: '全スキル経験値獲得量アップ。' },
      { id: 's1_safecracker', cost: -5, ja: '金庫破り', en: 'Safecracker', desc: '鍵・キーカード使用回数の消費確率カット。' },
      { id: 's1_youth', cost: -5, ja: '若さ', en: 'Youth', desc: 'エネルギー消費軽減＆最大スタミナ増加。' },
      { id: 's1_hercules', cost: -5, ja: 'ヘラクレス', en: 'Hercules', desc: '筋力・持久力が高レベルで開始。' },
      { id: 's1_kappa', cost: -12, ja: 'KAPPAプロトコル', en: 'Kappa Protocol', desc: 'Kappaセキュアコンテナを最初から所持。' },
      { id: 's1_average', cost: -12, ja: '平均的', en: 'Average', desc: '全スキルがLv25固定で開始。' },
    ],
    negative: [
      { id: 's1_dr_jekyll', cost: 1, ja: 'ジキル博士', en: 'Dr. Jekyll', desc: '負傷再発リスクが増加。' },
      { id: 's1_third_leg', cost: 1, ja: '第三の脚', en: 'Third Leg', desc: '移動速度微減・Therapist割引。' },
      { id: 's1_unlucky', cost: 1, ja: '不運', en: 'Unlucky', desc: '確率判定に不利な補正。' },
      { id: 's1_hemophilia', cost: 2, ja: '血友病', en: 'Hemophilia', desc: '出血発生確率アップ。' },
      { id: 's1_well_that_hurt', cost: 2, ja: '痛すぎる！', en: 'Well That Hurt!', desc: '医療キットの消費・使用負荷アップ。' },
      { id: 's1_polydipsia', cost: 2, ja: '多飲症', en: 'Polydipsia', desc: '水分消費速度アップ。' },
      { id: 's1_cfs', cost: 2, ja: '慢性疲労症候群', en: 'Chronic Fatigue Syndrome', desc: 'エネルギー消費速度アップ。' },
      { id: 's1_pers_vacuum', cost: 2, ja: '人格の欠如', en: 'Personality Vacuum', desc: 'トレーダー購入価格アップ。' },
      { id: 's1_osteoporosis', cost: 3, ja: '骨粗しょう症', en: 'Osteoporosis', desc: '骨折確率・落下ダメージ増加。' },
      { id: 's1_allergic', cost: 3, ja: 'アレルギー体質', en: 'Allergic', desc: 'ランダムな3種類の消耗品に対してアレルギー反応が発生。', isAllergy: true },
      { id: 's1_exhaustion', cost: 5, ja: '疲労困憊', en: 'Exhaustion', desc: '最大スタミナ減少。' },
      { id: 's1_broken_secure', cost: 6, ja: '壊れたセキュアコンテナ', en: 'Broken Secure Container', desc: 'セキュアコンテナ収納制限。' },
      { id: 's1_incompetent', cost: 10, ja: '未熟者', en: 'Incompetent', desc: 'スキル経験値獲得不可。' },
      { id: 's1_no_flea', cost: 10, ja: 'フリーマーケット禁止', en: 'No Flea Market', desc: 'フリーマーケット利用不可。' },
    ],
    incompatiblePairs: [
      ['s1_lucky', 's1_unlucky'],
      ['s1_thrombophilia', 's1_hemophilia'],
      ['s1_hypodipsia', 's1_polydipsia'],
      ['s1_polyphagia', 's1_cfs'],
      ['s1_youth', 's1_cfs'],
      ['s1_youth', 's1_polyphagia'],
      ['s1_youth', 's1_exhaustion'],
      ['s1_marathon', 's1_exhaustion'],
      ['s1_marathon', 's1_sprinter'],
      ['s1_sprinter', 's1_third_leg'],
      ['s1_third_leg', 's1_pers_vacuum'],
      ['s1_sturdy_bones', 's1_osteoporosis'],
      ['s1_prodigy', 's1_incompetent'],
      ['s1_prodigy', 's1_average'],
      ['s1_average', 's1_incompetent'],
      ['s1_average', 's1_hercules'],
      ['s1_average', 's1_tarkov_shooter'],
    ]
  }
};

function getIncompatibleMap(seasonKey) {
  const seasonData = MODIFIERS_DATA[seasonKey] || MODIFIERS_DATA.s2;
  const map = new Map();
  const add = (a, b) => {
    if (!map.has(a)) map.set(a, new Set());
    map.get(a).add(b);
  };
  (seasonData.incompatiblePairs || []).forEach(([a, b]) => {
    add(a, b);
    add(b, a);
  });
  return map;
}

function getCurrentModSelection() {
  if (!state.modSelectedBySeason[state.modSeason]) state.modSelectedBySeason[state.modSeason] = [];
  return state.modSelectedBySeason[state.modSeason];
}

export function renderModifiersView() {
  const seasonData = MODIFIERS_DATA[state.modSeason] || MODIFIERS_DATA.s2;
  const selectedIds = new Set(getCurrentModSelection());
  const allMods = [...seasonData.positive, ...seasonData.negative];
  const byId = new Map(allMods.map(m => [m.id, m]));
  const incompMap = getIncompatibleMap(state.modSeason);

  // Build lockedByMap: unselectedId -> array of selected blocker objects
  const lockedByMap = new Map();
  selectedIds.forEach(selId => {
    const selMod = byId.get(selId);
    if (!selMod) return;
    const blockedSet = incompMap.get(selId);
    if (!blockedSet) return;
    blockedSet.forEach(targetId => {
      if (!selectedIds.has(targetId)) {
        if (!lockedByMap.has(targetId)) lockedByMap.set(targetId, []);
        lockedByMap.get(targetId).push(selMod);
      }
    });
  });

  // Sync season switcher
  const s2Btn = document.getElementById('modSeasonS2Btn');
  const s1Btn = document.getElementById('modSeasonS1Btn');
  if (s2Btn && s1Btn) {
    s2Btn.className = state.modSeason === 's2' ? 'px-2.5 py-1 rounded-md font-bold transition-colors bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-bold transition-colors text-gray-400 hover:text-gray-200';
    s1Btn.className = state.modSeason === 's1' ? 'px-2.5 py-1 rounded-md font-bold transition-colors bg-eft-gold text-gray-950' : 'px-2.5 py-1 rounded-md font-bold transition-colors text-gray-400 hover:text-gray-200';
  }

  // Global banner (Season 2 only)
  const globalBanner = document.getElementById('modGlobalBanner');
  const globalGrid = document.getElementById('modGlobalGrid');
  const globalToggleLabel = document.getElementById('modGlobalToggleLabel');
  if (globalBanner && globalGrid) {
    globalBanner.classList.toggle('hidden', state.modSeason !== 's2');
    globalGrid.classList.toggle('hidden', !state.modGlobalOpen);
    if (globalToggleLabel) globalToggleLabel.textContent = state.modGlobalOpen ? '折りたたむ' : '展開する';
    if (state.modSeason === 's2') {
      globalGrid.innerHTML = S2_GLOBAL_MODIFIERS.map(g => `
        <div class="bg-eft-card/80 border border-eft-border rounded-lg p-2.5">
          <div class="text-xs font-bold text-sky-300">${escapeHtml(g.ja)} <span class="text-[10px] font-normal text-gray-400">${g.ja !== g.en ? `(${escapeHtml(g.en)})` : ''}</span></div>
          <div class="text-[11px] text-gray-400 mt-1 leading-relaxed">${escapeHtml(g.desc)}</div>
        </div>
      `).join('');
    }
  }

  // Calculate balance & any legacy/imported conflicts
  let posSum = 0, posCount = 0, negSum = 0, negCount = 0;
  const conflictPairs = [];
  const conflictingIds = new Set();
  selectedIds.forEach(id => {
    const m = byId.get(id);
    if (!m) return;
    if (m.cost < 0) { posSum += m.cost; posCount++; }
    else { negSum += m.cost; negCount++; }
    const blockedSet = incompMap.get(id);
    if (blockedSet) {
      blockedSet.forEach(cid => {
        if (selectedIds.has(cid)) {
          conflictingIds.add(id);
          conflictingIds.add(cid);
          const pairKey = [id, cid].sort().join('|');
          if (!conflictPairs.some(p => p.key === pairKey)) {
            const other = byId.get(cid);
            if (other) conflictPairs.push({ key: pairKey, a: m.ja, b: other.ja });
          }
        }
      });
    }
  });
  const balance = posSum + negSum;

  // Update HUD
  const balEl = document.getElementById('modBalanceValue');
  const statusBadge = document.getElementById('modStatusBadge');
  balEl.textContent = `${balance > 0 ? '+' : ''}${balance} pt`;
  if (balance >= 0 && conflictPairs.length === 0) {
    balEl.className = 'text-xl font-extrabold text-emerald-400 mt-0.5';
    statusBadge.textContent = '出撃可能 (0 pt以上)';
    statusBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35';
  } else if (conflictPairs.length > 0) {
    balEl.className = `text-xl font-extrabold ${balance >= 0 ? 'text-amber-300' : 'text-red-400'} mt-0.5`;
    statusBadge.textContent = `競合あり (${conflictPairs.length}組)`;
    statusBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-500/45';
  } else {
    balEl.className = 'text-xl font-extrabold text-red-400 mt-0.5';
    statusBadge.textContent = `ポイント不足 (あと +${Math.abs(balance)} pt 必要)`;
    statusBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-500/45';
  }
  document.getElementById('modPosSummary').textContent = `${posCount}個 (${posSum} pt)`;
  document.getElementById('modNegSummary').textContent = `${negCount}個 (+${negSum} pt)`;
  document.getElementById('modTotalCount').textContent = `${posCount + negCount} 個 (ロック中: ${lockedByMap.size})`;

  const conflictBanner = document.getElementById('modConflictBanner');
  const conflictText = document.getElementById('modConflictText');
  if (conflictPairs.length > 0) {
    conflictBanner.classList.remove('hidden');
    conflictText.innerHTML = `<strong>同時選択できない組み合わせが含まれています：</strong> ` + conflictPairs.map(p => `「${escapeHtml(p.a)}」×「${escapeHtml(p.b)}」`).join('、');
  } else {
    conflictBanner.classList.add('hidden');
  }

  // Filter tabs active styling
  document.querySelectorAll('[data-mod-filter]').forEach(btn => {
    const active = btn.getAttribute('data-mod-filter') === state.modFilter;
    btn.className = active
      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-eft-gold text-gray-950'
      : 'px-3 py-1.5 rounded-lg text-xs font-medium bg-eft-card text-gray-300 hover:text-white';
  });

  const q = state.modSearch.trim().toLowerCase();
  const filterAndSort = (list) => {
    let arr = list.filter(m => {
      if (state.modFilter === 'selected' && !selectedIds.has(m.id)) return false;
      if (q && !m.ja.toLowerCase().includes(q) && !m.en.toLowerCase().includes(q) && !m.desc.toLowerCase().includes(q)) return false;
      return true;
    });
    if (state.modSort === 'name') arr.sort((a, b) => a.ja.localeCompare(b.ja, 'ja'));
    else arr.sort((a, b) => Math.abs(a.cost) - Math.abs(b.cost) || a.ja.localeCompare(b.ja, 'ja'));
    return arr;
  };

  const posCol = document.getElementById('modPositiveCol');
  const negCol = document.getElementById('modNegativeCol');
  posCol.classList.toggle('hidden', state.modFilter === 'neg');
  negCol.classList.toggle('hidden', state.modFilter === 'pos');

  const posList = filterAndSort(seasonData.positive);
  const negList = filterAndSort(seasonData.negative);
  document.getElementById('modPosCountBadge').textContent = `${posList.length} / ${seasonData.positive.length}件`;
  document.getElementById('modNegCountBadge').textContent = `${negList.length} / ${seasonData.negative.length}件`;

  const renderCard = (m, isPos) => {
    const isSel = selectedIds.has(m.id);
    const isConflict = conflictingIds.has(m.id);
    const blockers = lockedByMap.get(m.id) || [];
    const isLocked = !isSel && blockers.length > 0;
    const selCls = isSel ? (isPos ? 'mod-card-selected-pos' : 'mod-card-selected-neg') : '';
    const confCls = isConflict ? 'mod-card-conflict' : '';
    const lockCls = isLocked ? 'mod-card-locked' : 'cursor-pointer hover:bg-eft-hover/70';
    const costBadgeCls = isLocked
      ? 'bg-gray-800 text-gray-500 border-gray-700'
      : (isPos ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-amber-500/15 text-amber-300 border-amber-500/35');
    const costText = m.cost > 0 ? `+${m.cost} pt` : `${m.cost} pt`;
    const lockedBadgeHtml = isLocked
      ? `<div class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-950/70 border border-red-700/50 text-[10px] font-bold text-red-300">🔒 ${blockers.map(b => escapeHtml(b.ja)).join('・')} と併用不可</div>`
      : '';
    const allergyShortcut = m.isAllergy
      ? `<button type="button" data-open-allergy-from-mod="${state.modSeason}" class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-500/20 hover:bg-red-500/30 border border-red-500/45 text-[11px] font-bold text-red-200 transition-colors">
           <span>アレルギー管理タブを開く →</span>
         </button>`
      : '';
    return `
      <div data-mod-toggle="${m.id}" ${isLocked ? `data-mod-locked-by="${escapeHtml(blockers.map(b => b.ja).join('・'))}"` : ''} role="button" tabindex="0" class="bg-eft-card border border-eft-border rounded-xl p-3 transition-all ${lockCls} ${selCls} ${confCls}">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-bold ${isLocked ? 'text-gray-400' : 'text-gray-100'}">${escapeHtml(m.ja)}</span>
              <span class="text-[11px] text-gray-500">${escapeHtml(m.en)}</span>
              ${isConflict ? '<span class="px-1.5 py-0.5 rounded bg-red-600/30 text-red-200 text-[10px] font-bold">競合</span>' : ''}
            </div>
            <p class="text-[11px] ${isLocked ? 'text-gray-500' : 'text-gray-300'} mt-1 leading-relaxed">${escapeHtml(m.desc)}</p>
            ${lockedBadgeHtml}
            ${allergyShortcut}
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <span class="px-2 py-0.5 rounded-md border text-xs font-extrabold whitespace-nowrap ${costBadgeCls}">${costText}</span>
            <span class="text-[10px] font-bold ${isLocked ? 'text-red-400' : (isSel ? (isPos ? 'text-emerald-400' : 'text-amber-300') : 'text-gray-500')}">${isLocked ? '🔒 ロック中' : (isSel ? '選択中' : '未選択')}</span>
          </div>
        </div>
      </div>
    `;
  };

  document.getElementById('modPositiveList').innerHTML = posList.length
    ? posList.map(m => renderCard(m, true)).join('')
    : `<div class="text-center py-8 text-xs text-gray-500 bg-eft-card/40 rounded-xl border border-eft-border">該当するプラス・モディファイアがありません</div>`;
  document.getElementById('modNegativeList').innerHTML = negList.length
    ? negList.map(m => renderCard(m, false)).join('')
    : `<div class="text-center py-8 text-xs text-gray-500 bg-eft-card/40 rounded-xl border border-eft-border">該当するマイナス・モディファイアがありません</div>`;
}

export function initModifiersListeners(setMainTab) {
  // Modifiers listeners
    document.getElementById('modSeasonS2Btn').addEventListener('click', () => {
      state.modSeason = 's2'; saveState(); renderModifiersView();
    });
    document.getElementById('modSeasonS1Btn').addEventListener('click', () => {
      state.modSeason = 's1'; saveState(); renderModifiersView();
    });
    document.getElementById('modGlobalToggleBtn').addEventListener('click', () => {
      state.modGlobalOpen = !state.modGlobalOpen;
      renderModifiersView();
    });
    document.getElementById('modFilterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mod-filter]');
      if (!btn) return;
      state.modFilter = btn.getAttribute('data-mod-filter');
      renderModifiersView();
    });
    document.getElementById('modSortSelect').addEventListener('change', (e) => {
      state.modSort = e.target.value;
      renderModifiersView();
    });
    document.getElementById('modSearchInput').addEventListener('input', (e) => {
      state.modSearch = e.target.value;
      renderModifiersView();
    });
    document.getElementById('modResetBtn').addEventListener('click', () => {
      state.modSelectedBySeason[state.modSeason] = [];
      saveState(); renderModifiersView();
      showToast('モディファイア選択をリセットしました');
    });
    document.getElementById('modCopyBuildBtn').addEventListener('click', () => {
      const seasonData = MODIFIERS_DATA[state.modSeason] || MODIFIERS_DATA.s2;
      const sel = new Set(getCurrentModSelection());
      const pos = seasonData.positive.filter(m => sel.has(m.id));
      const neg = seasonData.negative.filter(m => sel.has(m.id));
      const total = pos.reduce((s, m) => s + m.cost, 0) + neg.reduce((s, m) => s + m.cost, 0);
      const lines = [
        `[EFT モディファイア構成 - ${seasonData.label}]`,
        `収支: ${total > 0 ? '+' : ''}${total} pt (${total >= 0 ? '出撃可能' : 'ポイント不足'})`,
        `■ プラス (${pos.length}): ${pos.length ? pos.map(m => `${m.ja}(${m.cost})`).join(', ') : 'なし'}`,
        `■ マイナス (${neg.length}): ${neg.length ? neg.map(m => `${m.ja}(+${m.cost})`).join(', ') : 'なし'}`
      ];
      copyTextSafe(lines.join('\n')).then(() => showToast('モディファイア構成をコピーしました'));
    });
    document.getElementById('modColumnsContainer').addEventListener('click', (e) => {
      const shortcut = e.target.closest('[data-open-allergy-from-mod]');
      if (shortcut) {
        e.stopPropagation();
        const targetSeason = shortcut.getAttribute('data-open-allergy-from-mod');
        if (targetSeason === 's1' || targetSeason === 's2') state.allergySeason = targetSeason;
        saveState();
        setMainTab('allergy');
        return;
      }
      const card = e.target.closest('[data-mod-toggle]');
      if (!card) return;
      const lockedBy = card.getAttribute('data-mod-locked-by');
      if (lockedBy) {
        showToast(`「${lockedBy}」と同時選択できません（先に解除してください）`);
        return;
      }
      const id = card.getAttribute('data-mod-toggle');
      const arr = getCurrentModSelection();
      const idx = arr.indexOf(id);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(id);
      saveState(); renderModifiersView();
    });
}
