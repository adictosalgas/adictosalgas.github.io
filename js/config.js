// =========================================================================
// CONFIGURACIÓN PÚBLICA Y CONSTANTES — UNES ADICTOS AL GAS (V2)
// =========================================================================
window.UNES_CONFIG = {
  SUPABASE_URL: 'https://pkcynuzqpihkoarqzigk.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_7-pft0Dot8M7LL51HU6QhQ_LG7Q1WPz',
  COMMUNITY_SHEETS_CSV: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ3cHE1Ew3bBKZ1P-MlVcL5h08tQiGM7kNQORORfpLclUMVDCU7LfQ37G0fGIYrY1Ma8KbEQGlZeqcj/pub?output=csv',
  COMBOS_COOLDOWN_LIMIT: 20,
  IMG_CDN: 'https://raw.githubusercontent.com/unesvoltetes/imagenes-ams2/main/optimizadas',
  SERRANO_IMG_CDN: 'https://raw.githubusercontent.com/serrano64/ams2-content-serrano/main/img',
  SERRANO_DATA_CDN: 'https://raw.githubusercontent.com/serrano64/ams2-content-serrano/main',
  DISCORD_WIDGET_URL: 'https://discord.com/api/guilds/245527038083989505/widget.json',
  WEB3FORMS_URL: 'https://api.web3forms.com/submit',
  WEB3FORMS_KEY: '7fbbc76e-8cd0-4439-a629-cfdc732b4bc8',
  COMBO_FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSc-azaO0KOJwxWwlkApEtKJP4nJalklofgxqWz3WpGIa8pnZA/formResponse',
  DEFAULT_AVATAR: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%2318181b'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%2364748b'/%3E%3Cpath d='M22 84c0-15.5 12.5-28 28-28s28 12.5 28 28' fill='%2364748b'/%3E%3C/svg%3E",

  EXPERIENCE_RANKS: [
    { min: 0,     name: 'Dominguero',         icon: '🐣', color: '#94a3b8', bg: 'rgba(148,163,184,0.13)', border: 'rgba(148,163,184,0.34)' },
    { min: 25,    name: 'Quitaconos',         icon: '🚧', color: '#a3e635', bg: 'rgba(163,230,53,0.14)',  border: 'rgba(163,230,53,0.38)' },
    { min: 75,    name: 'Quemagomas',         icon: '🛞', color: '#38bdf8', bg: 'rgba(56,189,248,0.15)',  border: 'rgba(56,189,248,0.40)' },
    { min: 150,   name: 'Gasolinero',         icon: '⛽', color: '#2dd4bf', bg: 'rgba(45,212,191,0.15)',  border: 'rgba(45,212,191,0.40)' },
    { min: 300,   name: 'Pisapianos',         icon: '🏁', color: '#4ade80', bg: 'rgba(74,222,128,0.15)',  border: 'rgba(74,222,128,0.40)' },
    { min: 500,   name: 'Rebufero',           icon: '💨', color: '#60a5fa', bg: 'rgba(96,165,250,0.16)',  border: 'rgba(96,165,250,0.42)' },
    { min: 800,   name: 'Pie de Plomo',       icon: '🌶️', color: '#fb7185', bg: 'rgba(251,113,133,0.16)', border: 'rgba(251,113,133,0.44)' },
    { min: 1200,  name: 'Frenada Tardía',     icon: '🔥', color: '#fb923c', bg: 'rgba(251,146,60,0.18)',  border: 'rgba(251,146,60,0.46)' },
    { min: 1800,  name: 'Perro Viejo',        icon: '⚡', color: '#c084fc', bg: 'rgba(168,85,247,0.20)',  border: 'rgba(168,85,247,0.48)' },
    { min: 2500,  name: 'Lobo de Pista',      icon: '🐺', color: '#818cf8', bg: 'rgba(129,140,248,0.18)', border: 'rgba(129,140,248,0.48)' },
    { min: 3500,  name: 'As del Volante',     icon: '🏎️', color: '#facc15', bg: 'rgba(250,204,21,0.17)',  border: 'rgba(250,204,21,0.48)' },
    { min: 4800,  name: 'Cirujano',           icon: '💎', color: '#00ffcc', bg: 'rgba(0,255,204,0.15)',   border: 'rgba(0,255,204,0.46)' },
    { min: 6500,  name: 'Bestia del Asfalto', icon: '🚀', color: '#f472b6', bg: 'rgba(244,114,182,0.18)', border: 'rgba(244,114,182,0.50)' },
    { min: 8500,  name: 'Alien',              icon: '👽', color: '#e879f9', bg: 'rgba(224,36,195,0.22)',  border: 'rgba(224,36,195,0.55)' },
    { min: 12000, name: 'Adicto al Gas',      icon: '🏆', color: '#fef08a', bg: 'rgba(255,204,0,0.25)',   border: 'rgba(255,204,0,0.65)', legend: true }
  ],

  CIRCUIT_BG_LIST: [
    "Spa_Francorchamps_2022", "Nordschleife_2020_24hr", "Monza_2020", "Silverstone_GP",
    "Interlagos_GP", "Le_Mans_24h", "Bathurst_2020", "Daytona_Road_Course",
    "Imola_GP_2018", "Spielberg_GP", "Watkins_Glen_GP", "BrandsHatch_GP",
    "Laguna_Seca_2020", "Hockenheim_GP", "Barcelona_GP_2001", "Jerez_GP2019",
    "Road_America_RC", "Sebring", "Donington_GP", "Fuji", "Kyalami_2019",
    "Mugello_GP", "Long_Beach", "Adelaide_Modern", "Nurb_GP_2020", "Montreal_Modern"
  ],

  MONTH_NAMES_ES: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  SHORT_MONTHS_ES: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
};
