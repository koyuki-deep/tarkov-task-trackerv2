// Static configuration, palettes, map filenames, and offline fallback data

export const FALLBACK_TASKS = [
  {
    id: 'fallback-shooting-cans',
    name: 'Shooting Cans', enName: 'Shooting Cans',
    wikiLink: 'https://escapefromtarkov.fandom.com/wiki/Shooting_Cans',
    minPlayerLevel: 1,
    experience: 3000,
    kappaRequired: true,
    lightkeeperRequired: false,
    trader: { id: 'prapor', name: 'Prapor', normalizedName: 'prapor' },
    map: { id: 'ground-zero', name: 'Ground Zero', normalizedName: 'ground-zero' },
    taskRequirements: [],
    objectives: [
      { id: 'sc-1', type: 'visit', description: 'Locate the Utyos machine gun on Ground Zero', optional: false, maps: [{ name: 'Ground Zero', normalizedName: 'ground-zero' }], zones: [], possibleLocations: [] },
      { id: 'sc-2', type: 'visit', description: 'Locate the AGS grenade launcher on Ground Zero', optional: false, maps: [{ name: 'Ground Zero', normalizedName: 'ground-zero' }], zones: [], possibleLocations: [] },
      { id: 'sc-3', type: 'shoot', description: 'Eliminate any 5 targets on Ground Zero', optional: false, maps: [{ name: 'Ground Zero', normalizedName: 'ground-zero' }], zones: [], possibleLocations: [] }
    ]
  },
  {
    id: 'fallback-saving-the-mole',
    name: 'Saving the Mole', enName: 'Saving the Mole',
    wikiLink: 'https://escapefromtarkov.fandom.com/wiki/Saving_the_Mole',
    minPlayerLevel: 1,
    experience: 3000,
    kappaRequired: true,
    lightkeeperRequired: false,
    trader: { id: 'mechanic', name: 'Mechanic', normalizedName: 'mechanic' },
    map: { id: 'ground-zero', name: 'Ground Zero', normalizedName: 'ground-zero' },
    taskRequirements: [],
    objectives: [
      { id: 'stm-1', type: 'visit', description: "Access the lab scientist's office on Ground Zero", optional: false, maps: [{ name: 'Ground Zero', normalizedName: 'ground-zero' }], zones: [], possibleLocations: [] },
      { id: 'stm-2', type: 'findQuestItem', description: "Locate and obtain the scientist's hard drive", optional: false, maps: [{ name: 'Ground Zero', normalizedName: 'ground-zero' }], zones: [], possibleLocations: [] },
      { id: 'stm-3', type: 'giveQuestItem', description: 'Hand over the hard drive', optional: false, maps: [], zones: [], possibleLocations: [] }
    ]
  },
  {
    id: 'fallback-shortage',
    name: 'Shortage', enName: 'Shortage',
    wikiLink: 'https://escapefromtarkov.fandom.com/wiki/Shortage',
    minPlayerLevel: 1,
    experience: 2000,
    kappaRequired: true,
    lightkeeperRequired: false,
    trader: { id: 'therapist', name: 'Therapist', normalizedName: 'therapist' },
    map: null,
    taskRequirements: [],
    objectives: [
      { id: 'sh-1', type: 'findItem', description: 'Find 3 Salewa first aid kits in raid', optional: false, maps: [], zones: [], possibleLocations: [] },
      { id: 'sh-2', type: 'giveItem', description: 'Hand over 3 Salewa first aid kits to Therapist', optional: false, maps: [], zones: [], possibleLocations: [] }
    ]
  },
  {
    id: 'fallback-chemical-1',
    name: 'Chemical - Part 1', enName: 'Chemical - Part 1',
    wikiLink: 'https://escapefromtarkov.fandom.com/wiki/Chemical_-_Part_1',
    minPlayerLevel: 10,
    experience: 4800,
    kappaRequired: true,
    lightkeeperRequired: false,
    trader: { id: 'skier', name: 'Skier', normalizedName: 'skier' },
    map: { id: 'customs', name: 'Customs', normalizedName: 'customs' },
    taskRequirements: [],
    objectives: [
      { id: 'ch1-1', type: 'findQuestItem', description: 'Obtain the secure folder from a train car on Customs and extract', optional: false, maps: [{ name: 'Customs', normalizedName: 'customs' }], zones: [], possibleLocations: [] },
      { id: 'ch1-2', type: 'giveItem', description: 'Hand over a Dorm room 220 key', optional: false, maps: [], zones: [], possibleLocations: [] }
    ]
  },
  {
    id: 'fallback-small-things-big-help',
    name: 'Small Things, Big Help', enName: 'Small Things, Big Help',
    wikiLink: 'https://escapefromtarkov.fandom.com/wiki/Small_Things,_Big_Help',
    minPlayerLevel: 1,
    experience: 3000,
    kappaRequired: false,
    lightkeeperRequired: false,
    trader: { id: 'ragman', name: 'Ragman', normalizedName: 'ragman' },
    map: { id: 'woods', name: 'Woods', normalizedName: 'woods' },
    taskRequirements: [],
    objectives: [
      { id: 'stbh-1', type: 'mark', description: 'Locate and mark the first fuel stash with an MS2000 Marker on Woods', optional: false, maps: [{ name: 'Woods', normalizedName: 'woods' }], zones: [], possibleLocations: [] },
      { id: 'stbh-2', type: 'mark', description: 'Locate and mark the second fuel stash with an MS2000 Marker on Woods', optional: false, maps: [{ name: 'Woods', normalizedName: 'woods' }], zones: [], possibleLocations: [] },
      { id: 'stbh-3', type: 'mark', description: 'Locate and mark the third fuel stash with an MS2000 Marker on Woods', optional: false, maps: [{ name: 'Woods', normalizedName: 'woods' }], zones: [], possibleLocations: [] }
    ]
  }
];

// Official tarkov-dev-svg-maps filenames (CC BY-NC-SA 4.0)
export const SVG_MAP_BASE = 'https://cdn.jsdelivr.net/gh/the-hideout/tarkov-dev-svg-maps@main';
export const SVG_MAP_FILES = {
  'customs': 'Customs.svg',
  'factory': 'Factory.svg',
  'night-factory': 'Factory.svg',
  'ground-zero': 'GroundZero.svg',
  'ground-zero-21': 'GroundZero.svg',
  'interchange': 'Interchange.svg',
  'the-lab': 'Labs.svg',
  'labs': 'Labs.svg',
  'lighthouse': 'Lighthouse.svg',
  'reserve': 'Reserve.svg',
  'shoreline': 'Shoreline.svg',
  'streets-of-tarkov': 'StreetsOfTarkov.svg',
  'terminal': 'Terminal.svg',
  'woods': 'Woods.svg'
};

export const MAPS_CONFIG_URLS = [
  'https://cdn.jsdelivr.net/gh/the-hideout/tarkov-dev@main/src/data/maps.json',
  'https://raw.githubusercontent.com/the-hideout/tarkov-dev/main/src/data/maps.json',
  'https://cdn.jsdelivr.net/gh/TarkovTracker/tarkovdata@master/maps.json'
];

export const STORAGE_KEY = 'tarkov_task_tracker_v1';
export const JSON_API_BASE = 'https://json.tarkov.dev';

export const EXPLORER_LAYER_GROUPS = [
  {
    title: 'タスク・脱出',
    items: [
      { key: 'activeTasks', label: '進行中のタスク', color: '#3b82f6' },
      { key: 'extractPmc', label: 'PMC 脱出地点', color: '#10b981' },
      { key: 'extractScav', label: 'Scav 脱出地点', color: '#f59e0b' },
      { key: 'extractShared', label: 'Co-op / 共有脱出', color: '#06b6d4' },
      { key: 'transits', label: 'トランジット (マップ移動)', color: '#a855f7' }
    ]
  },
  {
    title: 'ルートコンテナ (アイテム漁り)',
    items: [
      { key: 'lootSafe', label: '金庫 (Safe)', color: '#facc15' },
      { key: 'lootStash', label: 'スタッシュ (Hidden Stash)', color: '#fb923c' },
      { key: 'lootJacket', label: 'ジャケット (鍵湧き)', color: '#38bdf8' },
      { key: 'lootPc', label: 'PCブロック', color: '#818cf8' },
      { key: 'lootMed', label: '医療バッグ / クレート', color: '#f87171' },
      { key: 'lootWeapon', label: '武器箱 (Weapon Box)', color: '#a3e635' },
      { key: 'lootTech', label: '工具箱 / テクニカル', color: '#2dd4bf' },
      { key: 'lootOther', label: 'その他コンテナ (バッグ・木箱等)', color: '#9ca3af' }
    ]
  },
  {
    title: 'ギミック・危険・スポーン',
    items: [
      { key: 'locks', label: '鍵が必要な扉 (Locks)', color: '#fde047' },
      { key: 'switches', label: 'スイッチ (Switches)', color: '#4ade80' },
      { key: 'hazards', label: '危険地帯 (地雷・スナイパー)', color: '#ef4444' },
      { key: 'spawns', label: 'スポーン地点 (PMC等)', color: '#f43f5e' }
    ]
  }
];

export const KNOWN_CONTAINER_IDS = {
  '578f8782245977354405a1e3': { name: 'Safe', cat: 'lootSafe' },
  '578f8778245977358849a9b5': { name: 'Jacket', cat: 'lootJacket' },
  '5d6d2b5486f774785c2ba8ea': { name: 'Ground cache', cat: 'lootStash' },
  '5d6d2bb386f774785b07a77a': { name: 'Buried barrel cache', cat: 'lootStash' },
  '5909d36d86f774660f0bb900': { name: 'PC block', cat: 'lootPc' },
  '5909d45286f77465a8136dc6': { name: 'PC block', cat: 'lootPc' },
  '5909d24f86f77466f56e6855': { name: 'Medbag SMU06', cat: 'lootMed' },
  '5909d4c186f7746ad34e805a': { name: 'Medcase', cat: 'lootMed' },
  '5d6fe50986f77449d97f7463': { name: 'Medical supply crate', cat: 'lootMed' },
  '578f87ad245977356274f2cc': { name: 'Weapon box', cat: 'lootWeapon' },
  '5909d5ef86f77467974efbd8': { name: 'Weapon box', cat: 'lootWeapon' },
  '5909d76c86f77471e53d2adf': { name: 'Weapon box', cat: 'lootWeapon' },
  '5909d7cf86f77470ee57d75a': { name: 'Weapon box', cat: 'lootWeapon' },
  '5909d89086f77472591234a0': { name: 'Weapon box', cat: 'lootWeapon' },
  '5909d50c86f774659e6aaebe': { name: 'Toolbox', cat: 'lootTech' },
  '5d6fd45b86f774317075ed43': { name: 'Technical supply crate', cat: 'lootTech' },
  '578f87b7245977356274f2cd': { name: 'Drawer', cat: 'lootOther' },
  '578f87a3245977356274f2cb': { name: 'Duffle bag', cat: 'lootOther' },
  '5909e4b686f7747f5b744fa4': { name: 'Dead Scav', cat: 'lootOther' },
  '578f879c24597735401e6bc6': { name: 'Cash register', cat: 'lootSafe' }
};

export const EXPLORER_ICON_SVGS = {
  lootSafe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v6"/></svg>',
  lootStash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 10h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z"/><path d="M2 10l3-5h14l3 5"/><path d="M10 14h4"/></svg>',
  lootJacket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8 4 4 8l2 2 2-1v11h8V9l2 1 2-2-4-4-2 2h-4L8 4Z"/></svg>',
  lootPc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  lootMed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 9v6M9 12h6"/></svg>',
  lootWeapon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  lootTech: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/></svg>',
  lootOther: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>',
  locks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6M15.5 7.5 19 11"/></svg>',
  switches: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/></svg>',
  hazards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  spawns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/></svg>'
};

// Prototype sample items for immediate visual preview when offline or before hideout API load
export const SAMPLE_COLLECTOR_ITEMS = [
  { id: 'col-1', name: 'Old firesteel', fir: true },
  { id: 'col-2', name: 'Antique axe', fir: true },
  { id: 'col-3', name: 'Battered antique book', fir: true },
  { id: 'col-4', name: 'FireKlean gun lube', fir: true },
  { id: 'col-5', name: 'Golden rooster figurine', fir: true },
  { id: 'col-6', name: 'Silver Badge', fir: true },
  { id: 'col-7', name: 'Deadlyslob\'s beard oil', fir: true },
  { id: 'col-8', name: 'Golden 1GPhone smartphone', fir: true },
  { id: 'col-9', name: 'Jar of DevilDog mayo', fir: true },
  { id: 'col-10', name: 'Can of sprats', fir: true },
  { id: 'col-11', name: 'Fake mustache', fir: true },
  { id: 'col-12', name: 'Kotton beanie', fir: true }
];

export const SAMPLE_TASK_ITEMS = [
  { id: 'ti-salewa', name: 'Salewa first aid kit', count: 3, fir: true, tasks: ['Shortage'] },
  { id: 'ti-morphine', name: 'Morphine injector', count: 4, fir: true, tasks: ['Painkiller'] },
  { id: 'ti-gas', name: 'Gas analyzer', count: 3, fir: true, tasks: ['Sanitary Standards - Part 1', 'Sanitary Standards - Part 2'] },
  { id: 'ti-flash', name: 'Secure Flash drive', count: 5, fir: true, tasks: ["What's on the Flash Drive?", 'Shady Business'] },
  { id: 'ti-spark', name: 'Spark plug', count: 4, fir: true, tasks: ['Car Repair'] },
  { id: 'ti-carbat', name: 'Car battery', count: 4, fir: true, tasks: ['Car Repair'] }
];

export const SAMPLE_HIDEOUT_STATIONS = [
  {
    id: 'st-illumination', name: 'Illumination', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'bulb', name: 'Light bulb', count: 4, fir: false }] },
      { level: 2, itemRequirements: [{ itemId: 'bulb', name: 'Light bulb', count: 14, fir: true }, { itemId: 'wires', name: 'Bundle of wires', count: 10, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'bulb', name: 'Light bulb', count: 12, fir: true }, { itemId: 'capacitors', name: 'Capacitors', count: 7, fir: true }] }
    ]
  },
  {
    id: 'st-medstation', name: 'Medstation', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'meds', name: 'Pile of meds', count: 1, fir: false }, { itemId: 'syringe', name: 'Disposable syringe', count: 1, fir: false }] },
      { level: 2, itemRequirements: [{ itemId: 'meds', name: 'Pile of meds', count: 4, fir: true }, { itemId: 'saline', name: 'NaCl Saline solution', count: 3, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'ledx', name: 'LEDX Skin Transilluminator', count: 1, fir: true }, { itemId: 'ophthalmoscope', name: 'Ophthalmoscope', count: 1, fir: true }] }
    ]
  },
  {
    id: 'st-workbench', name: 'Workbench', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'bolts', name: 'Bolts', count: 2, fir: false }, { itemId: 'nuts', name: 'Screw nuts', count: 2, fir: false }] },
      { level: 2, itemRequirements: [{ itemId: 'bolts', name: 'Bolts', count: 6, fir: true }, { itemId: 'toolset', name: 'Toolset', count: 3, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'pliers', name: 'Pliers Elite', count: 2, fir: true }, { itemId: 'therm', name: 'Thermite', count: 2, fir: true }] }
    ]
  },
  {
    id: 'st-lavatory', name: 'Lavatory', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'tp', name: 'Toilet paper', count: 1, fir: false }, { itemId: 'toothpaste', name: 'Toothpaste', count: 1, fir: false }] },
      { level: 2, itemRequirements: [{ itemId: 'hose', name: 'Corrugated hose', count: 3, fir: true }, { itemId: 'bolts', name: 'Bolts', count: 5, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'hose', name: 'Corrugated hose', count: 6, fir: true }, { itemId: 'pressure', name: 'Pressure gauge', count: 2, fir: true }] }
    ]
  },
  {
    id: 'st-water', name: 'Water Collector', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'hose', name: 'Corrugated hose', count: 4, fir: true }, { itemId: 'bolts', name: 'Bolts', count: 5, fir: true }] },
      { level: 2, itemRequirements: [{ itemId: 'toolset', name: 'Toolset', count: 2, fir: true }, { itemId: 'hose', name: 'Corrugated hose', count: 6, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'ratchet', name: 'Ratchet wrench', count: 1, fir: true }, { itemId: 'pliers', name: 'Pliers Elite', count: 2, fir: true }] }
    ]
  },
  {
    id: 'st-intel', name: 'Intelligence Center', maxLevel: 3,
    levels: [
      { level: 1, itemRequirements: [{ itemId: 'folder', name: 'Intelligence folder', count: 1, fir: true }] },
      { level: 2, itemRequirements: [{ itemId: 'folder', name: 'Intelligence folder', count: 3, fir: true }, { itemId: 'flash', name: 'Secure Flash drive', count: 3, fir: true }] },
      { level: 3, itemRequirements: [{ itemId: 'gpsa', name: 'Far-forward GPS Signal Amplifier Unit', count: 1, fir: true }] }
    ]
  }
];

// Leaflet runtime references

export const MAP_KEY_ALIASES = {
  'ground-zero-21': 'ground-zero',
  'night-factory': 'factory',
  'labs': 'the-lab'
};

export const ACTIVE_TASK_PALETTE = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#c084fc', // purple
  '#f472b6', // pink
  '#2dd4bf', // teal
  '#a3e635', // lime
  '#fb7185', // rose
  '#818cf8', // indigo
  '#22d3ee', // cyan
  '#e879f9', // fuchsia
  '#4ade80', // green
  '#60a5fa'  // blue
];

export const DEFAULT_MAP_LABELS = {
  'ground-zero': 'Ground Zero',
  'customs': 'Customs',
  'woods': 'Woods',
  'factory': 'Factory',
  'interchange': 'Interchange',
  'shoreline': 'Shoreline',
  'reserve': 'Reserve',
  'lighthouse': 'Lighthouse',
  'streets-of-tarkov': 'Streets of Tarkov',
  'the-lab': 'The Lab',
  'terminal': 'Terminal'
};
