// =========================================================================
// ESTADO COMPARTIDO EN MEMORIA Y UTILIDADES DE FORMATO — UNES V2
// =========================================================================
window.DB = {
  loaded: false,
  pilots: [],
  pilotsBySid: {},
  races: [],
  results: [],
  resultsByRace: {},
  blacklistSet: new Set(),
  penaltiesBySid: {}
};

window.APP_STATE = {
  dateStatsCache: null,
  clasifMode: 'tabla',
  salonGran: 'week',
  rankingPage: 1,
  rankingPageSize: 50,
  combosSheetLoaded: false,
  combosFilter: 'all',
  combosPageSize: 25,
  combosPage: 1,
  combosList: [],
  liveSrvStatus: null,
  joinVrMode: '',
  statsChartInstance: null,
  profileChartInstance: null
};

window.esc = function(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

window.fmtLapMs = function(ms) {
  const n = Number(ms || 0);
  if (!n || n <= 0 || n >= 90000000) return '--:--.---';
  const mins = Math.floor(n / 60000);
  const secs = Math.floor((n % 60000) / 1000);
  const rem = Math.floor(n % 1000);
  return `${mins}:${String(secs).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
};

window.fmtSectorMs = function(ms) {
  const n = Number(ms || 0);
  if (!n || n <= 0 || n >= 90000000) return '--';
  const mins = Math.floor(n / 60000);
  const secs = Math.floor((n % 60000) / 1000);
  const rem = Math.floor(n % 1000);
  if (mins > 0) return `${mins}:${String(secs).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
  return `${secs}.${String(rem).padStart(3, '0')}`;
};

window.fmtDateTs = function(ts) {
  const n = Number(ts || 0);
  if (!n) return '--';
  return new Date(n * 1000).toLocaleString('es-ES', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit'
  });
};

window.fmtTrackPretty = function(name) {
  return String(name || 'Circuito').replace(/_/g, ' ');
};

window.getRowStage = function(r) {
  return String((r && r.stage) || 'race1').toLowerCase();
};

window.getStageResults = function(raceUid, stageKey) {
  const all = DB.resultsByRace[raceUid] || [];
  return all.filter(r => getRowStage(r) === stageKey).sort((a, b) => (a.position || 999) - (b.position || 999));
};

window.switchRaceStage = function(btnEl, raceUid, stageKey) {
  const card = btnEl && btnEl.closest('.glass-card');
  if (!card) return;
  card.querySelectorAll('.stage-tab-pill').forEach(b => b.classList.toggle('active', b === btnEl));
  card.querySelectorAll('.stage-pane').forEach(p => p.classList.toggle('active', p.getAttribute('data-stage') === stageKey));
};

window.toggleAccordionCard = function(headerEl, containerId) {
  const card = headerEl && headerEl.parentElement;
  if (!card) return;
  const wasOpen = card.classList.contains('open');
  const container = document.getElementById(containerId);
  if (container) {
    container.querySelectorAll('.glass-card.open').forEach(c => c.classList.remove('open'));
  }
  if (!wasOpen) card.classList.add('open');
};

window.normalizeTrackFileStem = function(trackName) {
  return String(trackName || '').trim()
    .replace(/\bVelo[\s_]+Park\b/gi, 'Velopark')
    .replace(/\s+/g, '_');
};

window.getTrackImgUrl = function(trackName) {
  if (!trackName) return '';
  return `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(normalizeTrackFileStem(trackName))}.png`;
};

window.getTrackImgCandidates = function(trackName) {
  const raw = String(trackName || '').trim();
  if (!raw) return [];
  const u = normalizeTrackFileStem(raw);
  const uPlain = raw.replace(/\s+/g, '_');
  const noSep = raw.replace(/[\s_]+/g, '');
  const list = [
    `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(u)}.png`,
    `${UNES_CONFIG.SERRANO_IMG_CDN}/tracks/${encodeURIComponent(u)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(uPlain)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(raw)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(noSep)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(u.toLowerCase())}.png`
  ];
  return [...new Set(list)];
};

window.getTrackBgCandidates = function(trackName) {
  const raw = String(trackName || '').trim();
  if (!raw) return [];
  const u = normalizeTrackFileStem(raw);
  const uPlain = raw.replace(/ /g, '_');
  const s = raw.replace(/_/g, ' ');
  const list = [
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(u)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(u)}.jpg`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(uPlain)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(uPlain)}.jpg`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(u.toLowerCase())}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(u.toLowerCase())}.jpg`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(s)}.png`,
    `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(s)}.jpg`
  ];
  return [...new Set(list)];
};

window.getCarImgCandidates = function(carName) {
  if (!carName) return [];
  const clean = String(carName).replace(/\//g, '_').trim();
  const evoUp = clean.replace(/\bEvo\b/g, 'EVO');
  const list = [
    `${UNES_CONFIG.SERRANO_IMG_CDN}/cars/${encodeURIComponent(clean)}.png`,
    `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(clean)}.png`,
    `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(evoUp)}.png`,
    `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(clean)}.jpg`
  ];
  return [...new Set(list)];
};

window.handleCarImgError = function(img) {
  try {
    const list = JSON.parse(img.getAttribute('data-fallbacks') || '[]');
    const nextIdx = (parseInt(img.getAttribute('data-fb-idx') || '0', 10) || 0) + 1;
    if (nextIdx < list.length) {
      img.setAttribute('data-fb-idx', String(nextIdx));
      img.src = list[nextIdx];
      return;
    }
  } catch (e) {}
  img.style.display = 'none';
  const fb = img.parentElement && img.parentElement.querySelector('.car-fallback-txt');
  if (fb) fb.style.display = 'inline';
};

window.handleComboBgError = function(img) {
  try {
    const list = JSON.parse(img.getAttribute('data-fallbacks') || '[]');
    const nextIdx = parseInt(img.getAttribute('data-fb-idx') || '0', 10) + 1;
    if (nextIdx < list.length) {
      img.setAttribute('data-fb-idx', String(nextIdx));
      img.src = list[nextIdx];
      return;
    }
  } catch (e) {}
  img.style.display = 'none';
};

window.renderCarThumbCell = function(carName, fallbackLabel) {
  const label = String(carName || fallbackLabel || '-').trim();
  const cands = getCarImgCandidates(carName);
  if (cands.length === 0) {
    return `<span style="color:#cbd5e1;font-size:0.78rem;">${esc(label)}</span>`;
  }
  const fbJson = esc(JSON.stringify(cands));
  return `
    <div class="car-cell">
      <span class="car-thumb-wrap" title="${esc(label)}">
        <img class="driver-car-img" src="${cands[0]}" data-fallbacks="${fbJson}" data-fb-idx="0" alt="${esc(label)}" loading="lazy"
             onerror="handleCarImgError(this)">
        <span class="car-fallback-txt">${esc(label)}</span>
        <span class="car-hover-tip">${esc(label)}</span>
      </span>
    </div>`;
};

window.getComboWeatherInfo = function(w) {
  const raw = String(w || '').trim();
  const norm = raw.toLowerCase();
  let emoji = '⛅';
  if (!raw || norm.includes('despejado') || norm.includes('soleado')) emoji = '☀️';
  else if (norm.includes('nube ligera')) emoji = '🌤️';
  else if (norm.includes('nublado') || norm.includes('nube pesada') || norm.includes('cubierto')) emoji = '☁️';
  else if (norm.includes('lluvia') || norm.includes('tormenta')) emoji = '🌧️';
  else if (norm.includes('niebla') || norm.includes('bruma')) emoji = '🌫️';
  else if (norm.includes('aleatorio')) emoji = '🎲';
  const imgUrl = `${UNES_CONFIG.IMG_CDN}/climas/${encodeURIComponent(raw || 'Despejado')}.png`;
  return { raw: raw || 'Despejado', emoji, imgUrl };
};

window.getExperienceRank = function(vt) {
  const ranks = UNES_CONFIG.EXPERIENCE_RANKS;
  const laps = Math.max(0, Number(vt || 0));
  let idx = 0;
  for (let i = 0; i < ranks.length; i++) {
    if (laps >= ranks[i].min) idx = i;
  }
  const cur = ranks[idx];
  const next = ranks[idx + 1] || null;
  return { cur, next, level: idx + 1, totalLevels: ranks.length, laps };
};

window.renderExpRankPill = function(vt) {
  const { cur, next, level, totalLevels, laps } = getExperienceRank(vt);
  const tip = next
    ? `Nivel ${level}/${totalLevels} · ${laps} VT · Faltan ${next.min - laps} vueltas para ${next.name}`
    : `Nivel máximo (${totalLevels}/${totalLevels}) · ${laps} vueltas totales`;
  const cls = cur.legend ? 'exp-rank-pill exp-rank-legend' : 'exp-rank-pill';
  return `<span class="${cls}" style="background:${cur.bg};color:${cur.color};border-color:${cur.border};" title="${esc(tip)}">${cur.icon} ${esc(cur.name)}</span>`;
};

window.renderPermInlineIcons = function(p) {
  if (!p) return '';
  const out = [];
  if (p.es_admin) out.push('<span class="perm-inline-icon" title="Administrador">👑</span>');
  else if (p.es_socio) out.push('<span class="perm-inline-icon" title="Socio">⭐</span>');
  else if (p.es_confianza) out.push('<span class="perm-inline-icon" title="Piloto de Confianza">🤝</span>');
  else if (p.puede_banear) out.push('<span class="perm-inline-icon" title="Moderador">🛡️</span>');
  return out.join('');
};

window.getPilotRoleInfo = function(sid) {
  const p = DB.pilotsBySid[sid] || {};
  const isBl = DB.blacklistSet.has(sid);
  const pen = DB.penaltiesBySid[sid];
  if (isBl) return { cls: 'r-baneado', icon: '⛔', label: 'Lista Negra', pen };
  if (p.es_admin) return { cls: 'r-admin', icon: '👑', label: 'Admin', pen };
  if (p.es_socio) return { cls: 'r-socio', icon: '⭐', label: 'Socio', pen };
  if (p.es_confianza) return { cls: 'r-confianza', icon: '🤝', label: 'Confianza', pen };
  if (p.puede_banear) return { cls: 'r-mod', icon: '🛡️', label: 'Mod', pen };
  return { cls: '', icon: '', label: 'Piloto', pen };
};

window.fmtPsicoVal = function(v) {
  const n = Math.round(Math.max(0, Math.min(5, Number(v || 0))) * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
};

window.renderSrBadge = function(srVal, psicoVal = 0) {
  const n = Number(srVal ?? 100);
  const cls = n >= 70 ? 'sr-high' : (n >= 40 ? 'sr-mid' : 'sr-low');
  const ps = Math.round(Math.max(0, Math.min(5, Number(psicoVal || 0))) * 10) / 10;
  const psStr = fmtPsicoVal(ps);
  const psHtml = ps > 0 ? `<span class="sr-psico-tag" title="Comodín SR del Psicotécnico (+${psStr} disponibles)">+${psStr}</span>` : '';
  return `<span class="sr-pill ${cls}">${n.toFixed(1)}%</span>${psHtml}`;
};

window.getIsoWeekInfo = function(tsSec) {
  const d = new Date(Number(tsSec || 0) * 1000);
  const localMid = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = localMid.getUTCDay() || 7;
  const mon = new Date(localMid);
  mon.setUTCDate(localMid.getUTCDate() - (dayNum - 1));
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);

  const thu = new Date(localMid);
  thu.setUTCDate(localMid.getUTCDate() + 4 - dayNum);
  const isoYear = thu.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNum = Math.ceil((((thu - yearStart) / 86400000) + 1) / 7);

  const sm = UNES_CONFIG.SHORT_MONTHS_ES;
  const rangeStr = `${mon.getUTCDate()} ${sm[mon.getUTCMonth()]} – ${sun.getUTCDate()} ${sm[sun.getUTCMonth()]}`;
  const key = `W:${isoYear}-${String(weekNum).padStart(2, '0')}`;
  return { isoYear, weekNum, key, rangeStr };
};

window.getIsoWeekRange = function(isoYear, weekNum) {
  const jan4 = new Date(Date.UTC(isoYear, 0, 4));
  const dayNum = jan4.getUTCDay() || 7;
  const w1Mon = new Date(jan4);
  w1Mon.setUTCDate(jan4.getUTCDate() - (dayNum - 1));
  const mon = new Date(w1Mon);
  mon.setUTCDate(w1Mon.getUTCDate() + (weekNum - 1) * 7);
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);
  const sm = UNES_CONFIG.SHORT_MONTHS_ES;
  return `${mon.getUTCDate()} ${sm[mon.getUTCMonth()]} – ${sun.getUTCDate()} ${sm[sun.getUTCMonth()]}`;
};

window.raceMatchesYMW = function(race, f) {
  if (!f) return true;
  const { year, month, week } = f;
  if (year === 'all' && month === 'all' && week === 'all') return true;
  const ts = Number(race.end_time || race.start_time || 0);
  if (!ts) return false;
  if (week && week !== 'all') return getIsoWeekInfo(ts).key === week;
  const d = new Date(ts * 1000);
  if (year && year !== 'all' && d.getFullYear() !== Number(year)) return false;
  if (month && month !== 'all' && (d.getMonth() + 1) !== Number(month)) return false;
  return true;
};

window.computeDateStats = function() {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  const curWeek = getIsoWeekInfo(Math.floor(Date.now() / 1000));
  const yearCounts = {};
  const monthCounts = {};
  const monthAllYearsCounts = {};
  const weekCounts = {};
  const yearsSet = new Set([curYear, curWeek.isoYear]);

  DB.races.forEach(r => {
    const ts = Number(r.end_time || r.start_time || 0);
    if (ts <= 0) return;
    const d = new Date(ts * 1000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    yearsSet.add(y);
    yearCounts[y] = (yearCounts[y] || 0) + 1;
    monthCounts[`${y}-${m}`] = (monthCounts[`${y}-${m}`] || 0) + 1;
    monthAllYearsCounts[m] = (monthAllYearsCounts[m] || 0) + 1;
    const wi = getIsoWeekInfo(ts);
    yearsSet.add(wi.isoYear);
    weekCounts[wi.key] = (weekCounts[wi.key] || 0) + 1;
  });

  const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
  return { curYear, curMonth, curWeek, yearCounts, monthCounts, monthAllYearsCounts, weekCounts, sortedYears };
};
