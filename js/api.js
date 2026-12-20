// =========================================================================
// CONEXIONES DE DATOS (SUPABASE, GOOGLE SHEETS, DISCORD, STEAM) — UNES V2
// =========================================================================
(function () {
  const STEAM_AVATAR_CACHE_KEY = 'unes_steam_avatars_v1';
  const STEAM_AVATAR_TTL_MS = 24 * 60 * 60 * 1000;
  const steamAvatarMem = new Map();
  const steamAvatarInflight = new Map();

  function readSteamAvatarStore() {
    try { return JSON.parse(localStorage.getItem(STEAM_AVATAR_CACHE_KEY) || '{}') || {}; } catch { return {}; }
  }

  function writeSteamAvatarStore(sid, url) {
    try {
      const store = readSteamAvatarStore();
      store[sid] = { url, ts: Date.now() };
      localStorage.setItem(STEAM_AVATAR_CACHE_KEY, JSON.stringify(store));
    } catch {}
  }

  window.getCachedSteamAvatarUrl = function(sid) {
    const key = String(sid || '').trim();
    if (!key) return null;
    if (steamAvatarMem.has(key)) return steamAvatarMem.get(key);
    const entry = readSteamAvatarStore()[key];
    if (entry && entry.url && (Date.now() - Number(entry.ts || 0)) < STEAM_AVATAR_TTL_MS) {
      steamAvatarMem.set(key, entry.url);
      return entry.url;
    }
    return null;
  };

  window.resolveSteamAvatarUrl = async function(sid) {
    const key = String(sid || '').trim();
    if (!/^\d{15,20}$/.test(key)) return null;
    const cached = getCachedSteamAvatarUrl(key);
    if (cached) return cached;
    if (steamAvatarInflight.has(key)) return steamAvatarInflight.get(key);

    const job = (async () => {
      try {
        const r = await fetch(`https://playerdb.co/api/player/steam/${encodeURIComponent(key)}`);
        if (r.ok) {
          const j = await r.json();
          const url = j && j.data && j.data.player && j.data.player.avatar;
          if (url && /^https?:\/\//i.test(url)) {
            steamAvatarMem.set(key, url);
            writeSteamAvatarStore(key, url);
            return url;
          }
        }
      } catch {}

      try {
        const xmlUrl = `https://steamcommunity.com/profiles/${encodeURIComponent(key)}/?xml=1`;
        const r = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(xmlUrl)}`);
        if (r.ok) {
          const j = await r.json();
          const xml = String((j && j.contents) || '');
          const m = xml.match(/<avatarFull><!\[CDATA\[(https?:\/\/[^\]]+)\]\]><\/avatarFull>/i)
                 || xml.match(/<avatarMedium><!\[CDATA\[(https?:\/\/[^\]]+)\]\]><\/avatarMedium>/i);
          if (m && m[1]) {
            steamAvatarMem.set(key, m[1]);
            writeSteamAvatarStore(key, m[1]);
            return m[1];
          }
        }
      } catch {}

      return null;
    })().finally(() => {
      steamAvatarInflight.delete(key);
    });

    steamAvatarInflight.set(key, job);
    return job;
  };
})();

window.sbFetchAll = async function(tableQuery) {
  const headers = { 'apikey': UNES_CONFIG.SUPABASE_ANON_KEY, 'Accept': 'application/json' };
  if (UNES_CONFIG.SUPABASE_ANON_KEY.split('.').length === 3) {
    headers['Authorization'] = `Bearer ${UNES_CONFIG.SUPABASE_ANON_KEY}`;
  }
  const sep = tableQuery.includes('?') ? '&' : '?';
  const all = [];
  let offset = 0;
  const limit = 1000;
  while (true) {
    const res = await fetch(`${UNES_CONFIG.SUPABASE_URL}/rest/v1/${tableQuery}${sep}limit=${limit}&offset=${offset}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status} en ${tableQuery}`);
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    all.push(...chunk);
    if (chunk.length < limit) break;
    offset += limit;
  }
  return all;
};

window.loadAllSupabaseData = async function() {
  const pill = document.getElementById('cloud-status-pill');
  if (pill) pill.innerHTML = '<span class="live-dot" style="background:#fbbf24;box-shadow:0 0 8px #fbbf24;"></span> Cargando...';

  try {
    const [pilots, races, results, bl, pen] = await Promise.all([
      sbFetchAll('sd_pilots?select=*&order=puntos_totales.desc,sr.desc'),
      sbFetchAll('sd_races?select=*&order=end_time.desc'),
      sbFetchAll('sd_race_results?select=*&order=position.asc'),
      sbFetchAll('sd_blacklist?select=steamid,activo&activo=eq.true'),
      sbFetchAll('sd_penalties?select=steamid,restantes,total_inicial,motivo,activo&activo=eq.true')
    ]);

    DB.pilots = pilots;
    DB.pilotsBySid = {};
    pilots.forEach(p => { DB.pilotsBySid[String(p.steamid)] = p; });

    DB.races = races;
    DB.results = results;
    DB.resultsByRace = {};
    results.forEach(r => {
      if (!DB.resultsByRace[r.race_uid]) DB.resultsByRace[r.race_uid] = [];
      DB.resultsByRace[r.race_uid].push(r);
    });
    Object.values(DB.resultsByRace).forEach(arr => arr.sort((a, b) => (a.position || 999) - (b.position || 999)));

    DB.blacklistSet = new Set(bl.map(x => String(x.steamid)));
    DB.penaltiesBySid = {};
    pen.forEach(x => {
      if (Number(x.restantes || 0) > 0) DB.penaltiesBySid[String(x.steamid)] = x;
    });

    DB.loaded = true;
    APP_STATE.dateStatsCache = computeDateStats();

    renderSidebarServerStatus();
    recomputeCombosUsage();
    if (typeof window.onDataReadyRenderActiveSection === 'function') {
      window.onDataReadyRenderActiveSection();
    }

    if (pill) {
      pill.innerHTML = `<span class="live-dot"></span> ${races.length} carreras · ${pilots.length} pilotos`;
    }
    if (window.lucide) lucide.createIcons();
  } catch (err) {
    console.error('Error cargando Supabase:', err);
    if (pill) {
      pill.innerHTML = '<span class="live-dot" style="background:#f85149;box-shadow:0 0 8px #f85149;"></span> Error conexión';
    }
    const host = document.getElementById('v2-section-host');
    const loader = host && host.querySelector('#global-loader');
    if (loader) {
      loader.innerHTML = `<div style="color:#f87171;font-weight:800;">Error conectando con Supabase: ${esc(err.message)}</div>`;
    }
  }
};

window.normComboToken = function(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
};

window.parseCsvRows = function(csvText) {
  const rows = [];
  const lines = String(csvText || '').split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const cells = [];
    let inQuotes = false;
    let cur = '';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
};

window.buildUsedCombosMapFromSupabase = function() {
  const map = new Map();
  DB.races.forEach(race => {
    const tNorm = normComboToken(race.track_name);
    if (!tNorm) return;
    let res = getStageResults(race.race_uid, 'race1');
    if (res.length === 0) res = DB.resultsByRace[race.race_uid] || [];
    const carsInRace = new Set();
    res.forEach(r => {
      const cNorm = normComboToken(r.vehicle_name);
      if (cNorm) carsInRace.add(cNorm);
    });
    const ts = Number(race.end_time || race.start_time || 0);
    carsInRace.forEach(cNorm => {
      const key = `${tNorm}|${cNorm}`;
      const prev = map.get(key);
      if (!prev) map.set(key, { count: 1, lastTs: ts });
      else {
        prev.count += 1;
        if (ts > prev.lastTs) prev.lastTs = ts;
      }
    });
  });
  return map;
};

window.recomputeCombosUsage = function() {
  if (!APP_STATE.combosList.length) return;
  const usedMap = buildUsedCombosMapFromSupabase();
  APP_STATE.combosList.forEach(c => {
    const info = usedMap.get(c.pairKey);
    c.usedCount = info ? info.count : 0;
    c.isUsed = c.usedCount > 0;
    c.lastUsedTs = info ? info.lastTs : 0;
  });
  if (typeof renderSidebarCombos === 'function') renderSidebarCombos();
  if (typeof renderCombosPlanificacion === 'function') renderCombosPlanificacion();
};

window.loadCombosSheetOnce = async function(forceReload) {
  if (APP_STATE.combosSheetLoaded && !forceReload) {
    recomputeCombosUsage();
    return;
  }
  const grid = document.getElementById('combos-cards-grid');
  if (grid && (!APP_STATE.combosSheetLoaded || forceReload)) {
    grid.innerHTML = '<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#94a3b8;">Cargando combos de la comunidad desde Google Sheets...</div>';
  }
  try {
    const res = await fetch(`${UNES_CONFIG.COMMUNITY_SHEETS_CSV}&cachebuster=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const csvText = await res.text();
    const rows = parseCsvRows(csvText);
    const valid = rows.slice(1).filter(r => r.length > 5 && r[3] && r[3].trim() !== '');
    const usedMap = buildUsedCombosMapFromSupabase();

    APP_STATE.combosList = valid.reverse().map((row, idx) => {
      const track = row[3] || 'Desconocido';
      const car = row[5] || 'Desconocido';
      const pairKey = `${normComboToken(track)}|${normComboToken(car)}`;
      const usedInfo = usedMap.get(pairKey);
      const rawTs = row[0] || '';
      const shortDate = rawTs.split(' ')[0] || '---';
      return {
        idx,
        timestamp: rawTs || '---',
        shortDate,
        author: row[2] || 'Piloto',
        track,
        rivalClass: row[4] || 'Idéntico',
        car,
        pairKey,
        setup: row[6] || 'Cerrada',
        startHour: row[7] || '14',
        timeProg: row[8] || 'Real',
        weatherProg: row[9] || 'Real',
        weather: [row[10], row[11], row[12], row[13]].filter(w => w && w.trim() !== ''),
        livetrack: row[14] || 'Por defecto',
        manualStart: row[15] || 'No',
        pitstop: row[16] || 'No',
        safetycar: row[17] || 'No',
        tirewear: row[18] || 'Real',
        fuelusage: row[19] || 'Real',
        damagetype: row[20] || 'Real',
        damagescale: row[21] || 'Real',
        historicalDate: row[22] || '',
        usedCount: usedInfo ? usedInfo.count : 0,
        isUsed: !!(usedInfo && usedInfo.count > 0),
        lastUsedTs: usedInfo ? usedInfo.lastTs : 0,
        lockRemaining: idx < UNES_CONFIG.COMBOS_COOLDOWN_LIMIT ? (UNES_CONFIG.COMBOS_COOLDOWN_LIMIT - idx) : 0
      };
    });
    APP_STATE.combosSheetLoaded = true;
    APP_STATE.combosPage = 1;
    if (typeof renderSidebarCombos === 'function') renderSidebarCombos();
    if (typeof renderCombosPlanificacion === 'function') renderCombosPlanificacion();
  } catch (err) {
    console.error('Error cargando combos:', err);
    if (grid) {
      if (location.protocol === 'file:') {
        grid.innerHTML = `<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#fbbf24;line-height:1.55;">
          <strong>ℹ️ Aviso de prueba en local (<code>file://</code>)</strong><br>
          <span style="color:#cbd5e1;font-size:0.86rem;">Google Sheets bloquea las peticiones desde archivos locales (<code>Origin: null</code>), pero en tu web publicada (<strong>adictosalgas.github.io</strong>) o en <code>http://localhost</code> funciona automáticamente sin errores.</span>
        </div>`;
      } else {
        grid.innerHTML = `<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#fca5a5;">No se pudo cargar la hoja de combos (${esc(err.message)}).</div>`;
      }
    }
    const sbList = document.getElementById('sb-combos-list');
    if (sbList) {
      sbList.innerHTML = location.protocol === 'file:'
        ? '<div style="text-align:center;color:#fbbf24;font-size:0.72rem;padding:12px 6px;">Disponible en adictosalgas.github.io</div>'
        : '<div style="text-align:center;color:#fca5a5;font-size:0.72rem;padding:12px 6px;">Error cargando combos</div>';
    }
  }
};

window.pollLiveServerStatus = async function() {
  try {
    const headers = { 'apikey': UNES_CONFIG.SUPABASE_ANON_KEY, 'Accept': 'application/json' };
    if (UNES_CONFIG.SUPABASE_ANON_KEY.split('.').length === 3) {
      headers['Authorization'] = `Bearer ${UNES_CONFIG.SUPABASE_ANON_KEY}`;
    }
    const res = await fetch(`${UNES_CONFIG.SUPABASE_URL}/rest/v1/sd_server_status?select=*&id=eq.1`, { headers });
    if (!res.ok) return;
    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0) {
      APP_STATE.liveSrvStatus = rows[0];
      if (typeof renderSidebarServerStatus === 'function') renderSidebarServerStatus();
    }
  } catch {}
};

window.loadDiscordWidget = async function() {
  const kpiEl = document.getElementById('inicio-kpi-discord');
  const sbStatusEl = document.getElementById('sb-discord-status');
  const sbListEl = document.getElementById('sb-discord-list');
  try {
    const res = await fetch(UNES_CONFIG.DISCORD_WIDGET_URL);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const online = Number(data.presence_count || 0);
    if (kpiEl) kpiEl.textContent = `${online} en línea`;
    if (sbStatusEl) {
      sbStatusEl.textContent = `${online} en línea`;
      sbStatusEl.classList.toggle('is-online', online > 0);
    }

    if (sbListEl) {
      const members = Array.isArray(data.members) ? data.members.slice(0, 14) : [];
      if (members.length > 0) {
        sbListEl.innerHTML = members.map(m => `
          <div class="sb-disc-user">
            <div class="sb-disc-av">
              <img src="${esc(m.avatar_url || '')}" alt="" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'">
              <span class="sb-disc-dot ${m.status === 'online' ? '' : 'idle'}"></span>
            </div>
            <span class="sb-disc-name">${esc(m.username || 'Piloto')}</span>
          </div>`).join('');
      } else {
        sbListEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:0.74rem;padding:10px 4px;">Paddock tranquilo ahora mismo.</div>';
      }
    }
  } catch {
    if (kpiEl) kpiEl.textContent = 'Paddock UNES';
    if (sbStatusEl) {
      sbStatusEl.textContent = 'Acceso por invitación';
      sbStatusEl.classList.remove('is-online');
    }
    if (sbListEl) {
      sbListEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:0.74rem;padding:10px 4px;">Solicita invitación para acceder al Discord.</div>';
    }
  }
};

window.initRandomBackground = function() {
  const bg = document.getElementById('unes-dynamic-bg');
  if (!bg) return;
  const list = UNES_CONFIG.CIRCUIT_BG_LIST;
  const track = list[Math.floor(Math.random() * list.length)];
  const enc = encodeURIComponent(track);
  const srcs = [`${UNES_CONFIG.IMG_CDN}/circuitoA/${enc}.png`, `${UNES_CONFIG.IMG_CDN}/circuitoA/${enc}.jpg`];
  const tryImg = (i) => {
    if (i >= srcs.length) return;
    const img = new Image();
    img.onload = () => { bg.style.backgroundImage = `url("${srcs[i]}")`; };
    img.onerror = () => tryImg(i + 1);
    img.src = srcs[i];
  };
  tryImg(0);
};
