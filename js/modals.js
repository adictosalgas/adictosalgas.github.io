// =========================================================================
// MODALES GLOBALES Y BARRA LATERAL DERECHA — UNES V2
// =========================================================================
window.renderSidebarServerStatus = function() {
  const stWrap = document.getElementById('sb-srv-status');
  const stTxt = document.getElementById('sb-srv-state-txt');
  const bar = document.getElementById('sb-srv-bar');
  const footMain = document.getElementById('sb-srv-foot-main');
  const footSub = document.getElementById('sb-srv-foot-sub');
  const joinBox = document.getElementById('sb-srv-join');
  if (!stWrap || !stTxt || !bar) return;

  const nowSec = Math.floor(Date.now() / 1000);
  const hb = APP_STATE.liveSrvStatus;
  const hbFresh = hb && hb.online && (nowSec - Number(hb.updated_at || 0)) <= 125;

  if (hbFresh) {
    const pCnt = Number(hb.players_count || 0);
    const pMax = Number(hb.max_players || 24);
    const srvName = String(hb.server_name || '').trim() || 'UNES (Adictos al Gas)';
    const rawTrk = String(hb.track_name || '').trim();
    const trk = (rawTrk && rawTrk !== '0' && rawTrk !== '-1') ? fmtTrackPretty(rawTrk) : '';
    const cls = hb.vehicle_class ? String(hb.vehicle_class).trim() : '';
    const stg = hb.stage ? String(hb.stage).trim() : '';

    stWrap.classList.add('online');
    stTxt.textContent = `Servidor activo · ${pCnt}/${pMax} pilotos`;
    bar.className = 'ams2-srv-foot live-green';
    if (footMain) {
      footMain.textContent = srvName;
      footMain.style.cursor = 'pointer';
      footMain.title = 'Clic para entrar a la sala';
      footMain.onclick = () => openJoinServerModal('');
    }
    if (footSub) {
      const detail = [trk, cls, stg].filter(Boolean).join(' · ');
      footSub.textContent = detail || 'Lobby listo · Esperando pilotos';
    }
    if (joinBox) joinBox.classList.add('visible');
  } else {
    const h = new Date().getHours();
    const nowStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    stWrap.classList.remove('online');
    bar.className = 'ams2-srv-foot';
    if (joinBox) joinBox.classList.remove('visible');
    if (footMain) { footMain.style.cursor = ''; footMain.onclick = null; footMain.title = ''; }
    stTxt.textContent = 'Sin servidor activo';
    if (h < 17) {
      if (footMain) footMain.textContent = 'Próxima sesión: hoy 17:00h';
      if (footSub) footSub.textContent = `Comprobado ${nowStr} · Horario 17:00h – 20:00h`;
    } else if (h < 20) {
      if (footMain) footMain.textContent = 'En pausa · Franja de tardes';
      if (footSub) footSub.textContent = `Comprobado ${nowStr} · Esperando apertura`;
    } else {
      if (footMain) footMain.textContent = 'Próxima sesión: mañana 17:00h';
      if (footSub) footSub.textContent = `Comprobado ${nowStr} · Horario 17:00h – 20:00h`;
    }
  }
};

window.renderSidebarCombos = function() {
  const listEl = document.getElementById('sb-combos-list');
  const pillEl = document.getElementById('sb-combos-used-pill');
  if (!listEl) return;

  const last30 = APP_STATE.combosList.slice(0, 30);
  const usedCount30 = last30.filter(c => c.isUsed).length;
  if (pillEl) {
    pillEl.textContent = `${usedCount30} USADOS`;
    pillEl.style.display = usedCount30 > 0 ? '' : 'none';
  }

  if (last30.length === 0) {
    listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:0.74rem;padding:14px 6px;">Sin combos recientes.</div>';
    return;
  }

  listEl.innerHTML = last30.map(c => {
    const trkPretty = fmtTrackPretty(c.track);
    const trkCands = getTrackImgCandidates(c.track);
    const trkFbJson = esc(JSON.stringify(trkCands));
    const usedDateStr = c.lastUsedTs
      ? new Date(c.lastUsedTs * 1000).toLocaleDateString('es-ES')
      : c.shortDate;
    const stampHtml = c.isUsed
      ? `<div class="sb-stamp"><span class="sb-stamp-top">CELEBRADO</span><span class="sb-stamp-date">${esc(usedDateStr)}</span></div>`
      : '';
    return `
      <div class="sb-combo-row ${c.isUsed ? 'is-used' : ''}" onclick="openComboDetailModal(${c.idx})" title="Ver detalles de ${esc(trkPretty)} · ${esc(c.car)}">
        <div class="sb-combo-ico">
          ${trkCands.length ? `<img src="${trkCands[0]}" data-fallbacks="${trkFbJson}" data-fb-idx="0" alt="" loading="lazy" onerror="handleComboBgError(this)">` : ''}
        </div>
        <div class="sb-combo-info">
          <div class="sb-combo-track">${esc(trkPretty)}</div>
          <div class="sb-combo-car">${esc(c.car)}</div>
          <div class="sb-combo-author">por ${esc(c.author)}</div>
        </div>
        ${stampHtml}
      </div>`;
  }).join('');
};

window.toggleSidebarCardMobile = function(cardId) {
  if (window.innerWidth > 960) return;
  const card = document.getElementById(cardId);
  if (card) card.classList.toggle('sb-collapsed');
};

window.selectJoinVrMode = function(mode) {
  APP_STATE.joinVrMode = mode || '';
  document.querySelectorAll('#jsm-vr-row .join-vr-opt').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-vr') === APP_STATE.joinVrMode);
  });
};

window.openJoinServerModal = function(preselectMode) {
  if (window.innerWidth <= 780) return;
  const hb = APP_STATE.liveSrvStatus || {};
  const srvName = String(hb.server_name || '').trim() || 'UNES (Adictos al Gas)';
  const ip = String(hb.server_ip || '').trim();
  const port = Number(hb.server_port || 27015);
  const hasPwd = Boolean(hb.has_password);

  const titleEl = document.getElementById('jsm-room-name');
  const subEl = document.getElementById('jsm-sub');
  const pwdEl = document.getElementById('jsm-pwd');
  if (titleEl) titleEl.textContent = srvName;
  if (subEl) {
    if (ip) {
      subEl.textContent = hasPwd
        ? `Conexión directa (${ip}:${port}) · Esta sala requiere contraseña`
        : `Conexión directa (${ip}:${port}) · Contraseña opcional`;
    } else {
      subEl.textContent = 'Introduce la contraseña (si tiene) · Requiere SD_SERRA v1.2.80 para IP directa';
    }
  }
  if (pwdEl) {
    pwdEl.placeholder = hasPwd ? 'Introduce la contraseña de la sala' : 'Contraseña (opcional)';
    try { pwdEl.value = sessionStorage.getItem('unes_last_room_pwd') || ''; } catch { pwdEl.value = ''; }
  }
  selectJoinVrMode(preselectMode || '');
  document.getElementById('join-server-modal')?.classList.add('open');
  setTimeout(() => pwdEl?.focus(), 60);
};

window.closeJoinServerModal = function() {
  document.getElementById('join-server-modal')?.classList.remove('open');
};

window.confirmJoinServer = function() {
  const hb = APP_STATE.liveSrvStatus || {};
  const ip = String(hb.server_ip || '').trim();
  const port = Number(hb.server_port || 27015);
  const pwdEl = document.getElementById('jsm-pwd');
  const pwd = pwdEl ? pwdEl.value.trim() : '';
  try { if (pwd) sessionStorage.setItem('unes_last_room_pwd', pwd); } catch {}
  closeJoinServerModal();

  const args = [];
  if (ip) args.push(`-connect ${ip}:${port}`);
  if (pwd) args.push(/\s/.test(pwd) ? `-password "${pwd}"` : `-password ${pwd}`);
  if (APP_STATE.joinVrMode) args.push(APP_STATE.joinVrMode);

  if (args.length > 0) {
    window.location.href = `steam://run/1066890//${args.join(' ')}`;
  } else {
    window.location.href = 'steam://rungameid/1066890';
  }
};

window.openComboDetailModal = function(comboIdx) {
  const c = APP_STATE.combosList.find(x => x.idx === comboIdx);
  const modal = document.getElementById('combo-detail-modal');
  const box = document.getElementById('combo-detail-content');
  if (!c || !modal || !box) return;

  const trkPretty = fmtTrackPretty(c.track);
  const trkCands = getTrackImgCandidates(c.track);
  const trkFbJson = esc(JSON.stringify(trkCands));
  const bgCands = getTrackBgCandidates(c.track);
  const bgFbJson = esc(JSON.stringify(bgCands));
  const carCands = getCarImgCandidates(c.car);
  const carFbJson = esc(JSON.stringify(carCands));

  const statusBadge = c.isUsed
    ? `<span class="c-badge-used">🏆 USADO ${c.usedCount} ${c.usedCount === 1 ? 'VEZ' : 'VECES'}${c.lastUsedTs ? ` · Últ: ${fmtDateTs(c.lastUsedTs)}` : ''}</span>`
    : `<span class="c-badge-pending">⏳ PENDIENTE DE DISPUTARSE</span>`;

  const weatherSlots = c.weather.length > 0 ? c.weather : ['Despejado'];
  const weatherHtml = weatherSlots.map((w, i) => {
    const wi = getComboWeatherInfo(w);
    return `
      <div class="cd-w-slot">
        <span style="font-size:0.65rem;font-weight:800;color:#94a3b8;text-transform:uppercase;">Slot ${i + 1}</span>
        <img src="${wi.imgUrl}" alt="${esc(wi.raw)}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';">
        <span style="display:none;font-size:1.45rem;">${wi.emoji}</span>
        <span style="font-size:0.74rem;font-weight:800;color:#e2e8f0;text-transform:uppercase;">${esc(wi.raw)}</span>
      </div>`;
  }).join('');

  const pitTxt = (c.pitstop && c.pitstop.toLowerCase() !== 'no') ? `PARADA EN BOX: ${c.pitstop}` : 'SIN PARADAS EN BOX';
  const scTxt = (c.safetycar && c.safetycar.toLowerCase() !== 'no' && c.safetycar.toLowerCase() !== 'no reagrupar')
    ? `SAFETY CAR: ${c.safetycar}` : 'SIN SAFETY CAR';
  const dmgTxt = [c.damagetype, c.damagescale].filter(Boolean).join(' · ') || 'Real';

  box.innerHTML = `
    <div class="combo-card-bg-wrap" style="border-radius:19px;">
      ${bgCands.length ? `<img class="combo-card-bg-img" style="opacity:0.22;" src="${bgCands[0]}" data-fallbacks="${bgFbJson}" data-fb-idx="0" alt="" onerror="handleComboBgError(this)">` : ''}
    </div>
    <button type="button" class="profile-close" onclick="closeComboDetailModal()" title="Cerrar">✕</button>
    <div class="cd-hero" style="position:relative;z-index:2;">
      <div class="cd-hero-left">
        <div class="cd-thumb-lg" title="${esc(trkPretty)}">
          ${trkCands.length ? `<img src="${trkCands[0]}" data-fallbacks="${trkFbJson}" data-fb-idx="0" alt="${esc(trkPretty)}" onerror="handleComboBgError(this)">` : ''}
        </div>
        <div class="cd-thumb-lg" title="${esc(c.car)}">
          ${carCands.length
            ? `<img src="${carCands[0]}" data-fallbacks="${carFbJson}" data-fb-idx="0" alt="${esc(c.car)}" onerror="handleCarImgError(this)">`
            : `<span style="font-size:1.6rem;">🏎️</span>`}
        </div>
        <div style="min-width:0;padding-right:28px;">
          <div style="font-size:1.2rem;font-weight:900;color:#fff;line-height:1.15;">${esc(trkPretty)}</div>
          <div style="font-size:0.95rem;font-weight:800;color:var(--gold);margin-top:2px;">${esc(c.car)}</div>
          <div style="font-size:0.76rem;color:#94a3b8;margin-top:4px;">Propuesto por <strong style="color:#38bdf8;">${esc(c.author)}</strong> · ${esc(c.timestamp)}</div>
        </div>
      </div>
      <div style="padding-right:34px;">${statusBadge}</div>
    </div>
    <div class="cd-body" style="position:relative;z-index:2;">
      <div>
        <div class="cd-sec-lbl">Parámetros de la Sesión</div>
        <div class="cd-params-4">
          <div class="cd-param-box"><div class="cd-param-k">Hora Salida</div><div class="cd-param-v">${esc(c.startHour)}h</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Paso del Tiempo</div><div class="cd-param-v">${esc(c.timeProg)}</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Progreso Clima</div><div class="cd-param-v">${esc(c.weatherProg)}</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Fecha Simulación</div><div class="cd-param-v">${esc(c.historicalDate || 'Actual')}</div></div>
        </div>
      </div>
      <div>
        <div class="cd-sec-lbl">Pista, Consumos y Daños</div>
        <div class="cd-params-4">
          <div class="cd-param-box"><div class="cd-param-k">LiveTrack (Pista)</div><div class="cd-param-v">${esc(c.livetrack)}</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Desgaste Neumáticos</div><div class="cd-param-v">${esc(c.tirewear)}</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Consumo Gasolina</div><div class="cd-param-v">${esc(c.fuelusage)}</div></div>
          <div class="cd-param-box"><div class="cd-param-k">Daños del Auto</div><div class="cd-param-v">${esc(dmgTxt)}</div></div>
        </div>
      </div>
      <div>
        <div class="cd-sec-lbl">Previsión Climatológica (${weatherSlots.length} ${weatherSlots.length === 1 ? 'ranura' : 'ranuras'})</div>
        <div class="cd-weather-row">${weatherHtml}</div>
      </div>
      <div>
        <div class="cd-sec-lbl">Reglas de Competición y Ajustes</div>
        <div class="cd-rules-row">
          <span class="cd-rule-pill accent">CONFIGURACIÓN: ${esc(c.setup)}</span>
          <span class="cd-rule-pill">OPONENTES: ${esc(c.rivalClass)}</span>
          <span class="cd-rule-pill">${esc(pitTxt)}</span>
          <span class="cd-rule-pill">${esc(scTxt)}</span>
          ${c.manualStart && c.manualStart.toLowerCase() !== 'no' ? `<span class="cd-rule-pill">SALIDA: ${esc(c.manualStart)}</span>` : ''}
        </div>
      </div>
      ${c.lockRemaining > 0 ? `
        <div class="cd-lock-bar">
          <span class="c-badge-lock">🔒 Bloqueado en el formulario: Faltan ${c.lockRemaining} combos para liberarse</span>
          <span class="c-badge-lock">🔒 A ${c.lockRemaining} COMBOS</span>
        </div>` : ''}
    </div>`;

  modal.classList.add('open');
};

window.closeComboDetailModal = function() {
  document.getElementById('combo-detail-modal')?.classList.remove('open');
};

function computePilotFunStats(sid, p, myRaces) {
  const sidStr = String(sid);
  const totalR = myRaces.length;

  let deltaSum = 0, deltaCnt = 0;
  let bestComeback = null;
  let finishedCnt = 0, dnfCnt = 0;
  let bestFinish = null;
  let totalTimeMs = 0;
  const trackMap = {};
  const carMap = {};
  const h2h = {};

  myRaces.forEach(({ race, res }) => {
    const rPos = Number(res.position || 0);
    const stLow = String(res.state || '').toLowerCase();
    const isDnf = stLow.includes('dnf') || stLow.includes('retir') || stLow.includes('disqual') || stLow.includes('dq');
    if (isDnf) dnfCnt++;
    else if (rPos > 0) finishedCnt++;

    const tt = Number(res.total_time_ms || 0);
    if (tt > 0 && tt < 7200000) totalTimeMs += tt;

    const trkKey = String(race.track_name || '').trim();
    if (trkKey && rPos > 0) {
      if (!trackMap[trkKey]) trackMap[trkKey] = { sum: 0, cnt: 0, pts: 0, best: 999 };
      trackMap[trkKey].sum += rPos;
      trackMap[trkKey].cnt++;
      trackMap[trkKey].pts += Number(res.points_smippa || 0);
      if (rPos < trackMap[trkKey].best) trackMap[trkKey].best = rPos;
    }

    const carKey = String(res.vehicle_name || race.vehicle_class || '').trim();
    if (carKey) {
      if (!carMap[carKey]) carMap[carKey] = { cnt: 0, sumPos: 0, validPos: 0, pts: 0 };
      carMap[carKey].cnt++;
      carMap[carKey].pts += Number(res.points_smippa || 0);
      if (rPos > 0) { carMap[carKey].sumPos += rPos; carMap[carKey].validPos++; }
    }

    if (rPos > 0 && (!bestFinish || rPos < bestFinish.pos)) {
      bestFinish = { pos: rPos, track: fmtTrackPretty(trkKey) };
    }

    const qList = getStageResults(race.race_uid, 'qualifying1');
    const qRow = qList.find(x => String(x.steamid) === sidStr);
    const qPos = qRow ? Number(qRow.position || 0) : 0;
    if (qPos > 0 && rPos > 0) {
      const gain = qPos - rPos;
      deltaSum += gain;
      deltaCnt++;
      if (!bestComeback || gain > bestComeback.gain) {
        bestComeback = { gain, qPos, rPos, track: fmtTrackPretty(trkKey) };
      }
    }

    if (rPos > 0) {
      const rList = getStageResults(race.race_uid, 'race1');
      rList.forEach(o => {
        const oSid = String(o.steamid || '');
        const oPos = Number(o.position || 0);
        if (!oSid || oSid === sidStr || oPos <= 0) return;
        if (!h2h[oSid]) {
          const op = DB.pilotsBySid[oSid];
          h2h[oSid] = { sid: oSid, name: (op && op.nombre) || o.nombre || 'Piloto', wins: 0, losses: 0 };
        }
        if (rPos < oPos) h2h[oSid].wins++;
        else if (rPos > oPos) h2h[oSid].losses++;
      });
    }
  });

  let curTop5 = 0, bestTop5 = 0;
  [...myRaces].reverse().forEach(({ res }) => {
    const pos = Number(res.position || 0);
    if (pos > 0 && pos <= 5) { curTop5++; if (curTop5 > bestTop5) bestTop5 = curTop5; }
    else curTop5 = 0;
  });

  const trackArr = Object.entries(trackMap).map(([k, v]) => ({
    name: fmtTrackPretty(k), avg: v.sum / v.cnt, cnt: v.cnt, best: v.best
  }));
  let bestTrack = null, worstTrack = null;
  if (trackArr.length >= 2) {
    const byBest = [...trackArr].sort((a, b) => (a.avg - b.avg) || (b.cnt - a.cnt));
    bestTrack = byBest[0];
    const byWorst = [...trackArr].sort((a, b) => (b.avg - a.avg) || (b.cnt - a.cnt));
    if (byWorst[0].name !== bestTrack.name) worstTrack = byWorst[0];
  }

  const carArr = Object.entries(carMap).map(([k, v]) => ({
    name: k, cnt: v.cnt, avg: v.validPos > 0 ? (v.sumPos / v.validPos) : null
  })).sort((a, b) => (b.cnt - a.cnt) || (b.pts || 0) - (a.pts || 0));
  const favCar = carArr[0] || null;

  const h2hArr = Object.values(h2h).filter(x => (x.wins + x.losses) >= 3);
  const nemesis = [...h2hArr].filter(x => x.losses > x.wins)
    .sort((a, b) => ((b.losses - b.wins) - (a.losses - a.wins)) || (b.losses - a.losses))[0] || null;
  const victim = [...h2hArr].filter(x => x.wins > x.losses)
    .sort((a, b) => ((b.wins - b.losses) - (a.wins - a.losses)) || (b.wins - a.wins))[0] || null;

  const recBest = {};
  DB.races.forEach(race => {
    const trk = String(race.track_name || '').trim();
    const cls = String(race.vehicle_class || '').trim();
    if (!trk || !cls) return;
    const k = `${trk}|||${cls}`;
    ['qualifying1', 'race1'].forEach(st => {
      getStageResults(race.race_uid, st).forEach(r => {
        const ms = Number(r.best_lap_ms || 0);
        if (ms > 15000 && ms < 1200000 && (!recBest[k] || ms < recBest[k].ms)) {
          recBest[k] = { ms, sid: String(r.steamid || '') };
        }
      });
    });
  });
  const activeRecords = Object.values(recBest).filter(x => x.sid === sidStr).length;

  const srN = Number(p.sr ?? 100);
  const finishRate = (finishedCnt + dnfCnt) > 0 ? Math.round((finishedCnt / (finishedCnt + dnfCnt)) * 100) : 100;
  const avgDelta = deltaCnt > 0 ? (deltaSum / deltaCnt) : null;
  const podiumRate = totalR > 0 ? (Number(p.podios || 0) / totalR) * 100 : 0;

  let dna = '🏁 Piloto de Pachanga';
  if (totalR < 3) dna = '🆕 Piloto en Rodaje';
  else if (Number(p.victorias || 0) >= 3 && podiumRate >= 45) dna = '👑 Dominador de Parrilla';
  else if (avgDelta !== null && avgDelta >= 1.3) dna = '🚀 Remontador Nato';
  else if (avgDelta !== null && avgDelta <= -1.2) dna = '⚡ Sniper de Qualy';
  else if (srN >= 85 && finishRate >= 85) dna = '🕊️ Reloj Suizo';
  else if (podiumRate >= 30) dna = '🏆 Imán de Podios';
  else if (dnfCnt >= 4 && finishRate < 75) dna = '💥 Todo o Nada';
  else if (totalR >= 15) dna = '🔥 Veterano de UNES';

  return {
    dna, totalR, avgDelta, deltaCnt, bestComeback,
    finishedCnt, dnfCnt, finishRate, bestFinish,
    bestTrack, worstTrack, favCar, nemesis, victim,
    bestTop5, totalTimeMs, activeRecords
  };
}

function fmtDurationCompact(ms) {
  const mins = Math.round(Number(ms || 0) / 60000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function renderPilotFunStatsHtml(sid, p, myRaces) {
  const s = computePilotFunStats(sid, p, myRaces);
  if (s.totalR === 0) {
    return `<div class="p-fun-head"><span class="section-heading" style="margin-bottom:0;font-size:0.78rem;"><span class="dot-accent"></span> Curiosidades</span><span class="p-dna-pill">${esc(s.dna)}</span></div>`;
  }

  const cards = [];
  if (s.avgDelta !== null) {
    const sign = s.avgDelta >= 0 ? '+' : '';
    const col = s.avgDelta >= 0.3 ? '#4ade80' : (s.avgDelta <= -0.5 ? '#fbbf24' : '#e2e8f0');
    const sub = (s.bestComeback && s.bestComeback.gain > 0)
      ? `Mejor: +${s.bestComeback.gain} en ${s.bestComeback.track} (${s.bestComeback.qPos}º→${s.bestComeback.rPos}º)`
      : `Comparado en ${s.deltaCnt} carreras con Qualy`;
    cards.push(`
      <div class="p-fun-card">
        <div class="p-fun-lbl">🚀 Qualy → Carrera</div>
        <div class="p-fun-val" style="color:${col};">${sign}${s.avgDelta.toFixed(1)} puestos / car.</div>
        <div class="p-fun-sub" title="${esc(sub)}">${esc(sub)}</div>
      </div>`);
  }

  const relCol = s.finishRate >= 85 ? '#4ade80' : (s.finishRate >= 65 ? '#fbbf24' : '#f87171');
  const relSub = s.bestFinish ? `Mejor meta: ${s.bestFinish.pos}º en ${s.bestFinish.track}` : `${s.finishedCnt} acabadas`;
  cards.push(`
    <div class="p-fun-card">
      <div class="p-fun-lbl">🔧 Fiabilidad</div>
      <div class="p-fun-val" style="color:${relCol};">${s.finishRate}% acabadas${s.dnfCnt > 0 ? ` · ${s.dnfCnt} DNF` : ' · 0 DNF'}</div>
      <div class="p-fun-sub" title="${esc(relSub)}">${esc(relSub)}</div>
    </div>`);

  if (s.bestTrack) {
    const badSub = s.worstTrack ? `💀 Maldito: ${s.worstTrack.name} (${s.worstTrack.avg.toFixed(1)}º)` : `Mejor: ${s.bestTrack.best}º (${s.bestTrack.cnt} car.)`;
    cards.push(`
      <div class="p-fun-card">
        <div class="p-fun-lbl">🍀 Circuito Talismán</div>
        <div class="p-fun-val" title="${esc(s.bestTrack.name)}">${esc(s.bestTrack.name)} <span style="color:#4ade80;font-size:0.74rem;">(${s.bestTrack.avg.toFixed(1)}º)</span></div>
        <div class="p-fun-sub" title="${esc(badSub)}">${esc(badSub)}</div>
      </div>`);
  }

  if (s.favCar) {
    const carSub = s.favCar.avg ? `${s.favCar.cnt} carreras · media ${s.favCar.avg.toFixed(1)}º` : `${s.favCar.cnt} carreras`;
    cards.push(`
      <div class="p-fun-card">
        <div class="p-fun-lbl">🏎️ Coche Fetiche</div>
        <div class="p-fun-val" title="${esc(s.favCar.name)}">${esc(s.favCar.name)}</div>
        <div class="p-fun-sub">${esc(carSub)}</div>
      </div>`);
  }

  if (s.nemesis) {
    cards.push(`
      <div class="p-fun-card">
        <div class="p-fun-lbl">⚔️ Tu Némesis</div>
        <div class="p-fun-val"><span class="p-fun-link" onclick="openPilotProfile('${esc(s.nemesis.sid)}')">${esc(s.nemesis.name)}</span></div>
        <div class="p-fun-sub" style="color:#fca5a5;">Cara a cara: ${s.nemesis.wins} – ${s.nemesis.losses} (${s.nemesis.wins + s.nemesis.losses} car.)</div>
      </div>`);
  }

  if (s.victim) {
    cards.push(`
      <div class="p-fun-card">
        <div class="p-fun-lbl">🎯 Tu Víctima</div>
        <div class="p-fun-val"><span class="p-fun-link" onclick="openPilotProfile('${esc(s.victim.sid)}')">${esc(s.victim.name)}</span></div>
        <div class="p-fun-sub" style="color:#86efac;">Cara a cara: ${s.victim.wins} – ${s.victim.losses} (${s.victim.wins + s.victim.losses} car.)</div>
      </div>`);
  }

  const chips = [];
  const avgPts = s.totalR > 0 ? (Number(p.puntos_totales || 0) / s.totalR).toFixed(1) : '0.0';
  chips.push(`<span class="p-fun-chip">📊 <strong>${avgPts}</strong> pts/car</span>`);
  if (s.bestTop5 >= 2) chips.push(`<span class="p-fun-chip">🔥 Racha Top-5: <strong>${s.bestTop5}</strong></span>`);
  if (s.totalTimeMs >= 60000) chips.push(`<span class="p-fun-chip">⏱️ <strong>${fmtDurationCompact(s.totalTimeMs)}</strong> en carrera</span>`);
  if (s.activeRecords > 0) chips.push(`<span class="p-fun-chip" style="border-color:rgba(255,204,0,0.35);color:#fde047;">👑 <strong>${s.activeRecords}</strong> récord${s.activeRecords > 1 ? 's' : ''}</span>`);
  if (Number(p.veces_conectado || 0) > 0) chips.push(`<span class="p-fun-chip">🔌 <strong>${p.veces_conectado}</strong> sesiones</span>`);

  return `
    <div class="p-fun-head">
      <div class="section-heading" style="margin-bottom:0;font-size:0.78rem;"><span class="dot-accent"></span> Curiosidades y Cara a Cara</div>
      <span class="p-dna-pill">${esc(s.dna)}</span>
    </div>
    <div class="p-fun-grid">${cards.join('')}</div>
    <div class="p-fun-chips">${chips.join('')}</div>`;
}

window.openPilotProfile = function(sid) {
  const p = DB.pilotsBySid[sid] || { steamid: sid, nombre: 'Piloto', sr: 100, total_limpias: 0, total_sucias: 0, puntos_totales: 0, carreras: 0, victorias: 0, podios: 0, poles: 0, vueltas_rapidas: 0 };
  const ri = getPilotRoleInfo(sid);
  const modal = document.getElementById('pilot-profile-modal');
  if (!modal) return;

  const av = document.getElementById('mp-avatar');
  av.dataset.sid = String(sid || '');
  av.onerror = () => { av.src = UNES_CONFIG.DEFAULT_AVATAR; };
  const cachedAv = getCachedSteamAvatarUrl(sid);
  av.src = cachedAv || UNES_CONFIG.DEFAULT_AVATAR;
  if (!cachedAv && sid) {
    resolveSteamAvatarUrl(sid).then(url => {
      if (url && av.dataset.sid === String(sid)) av.src = url;
    });
  }

  const nameEl = document.getElementById('mp-name');
  nameEl.className = `profile-name ${ri.cls}`;
  nameEl.innerHTML = `${esc(p.nombre || 'Piloto')}${renderPermInlineIcons(p)}`;

  const vl = Number(p.total_limpias || 0);
  const vs = Number(p.total_sucias || 0);
  const vt = vl + vs;
  const expPill = renderExpRankPill(vt);
  const extraBadges = [];
  if (ri.pen) extraBadges.push(`<span class="mini-badge b-pen">🚩 ${ri.pen.restantes} carrera(s)</span>`);
  if (DB.blacklistSet.has(sid)) extraBadges.push('<span class="mini-badge b-bl">⛔ Lista Negra</span>');
  document.getElementById('mp-badges').innerHTML = `${expPill}${extraBadges.join('')}`;

  document.getElementById('mp-pts').textContent = p.puntos_totales || 0;
  const srN = Number(p.sr ?? 100);
  const psN = Math.round(Math.max(0, Math.min(5, Number(p.sr_psico || 0))) * 10) / 10;
  const srEl = document.getElementById('mp-sr');
  const psHtml = psN > 0 ? ` <span class="sr-psico-tag" style="font-size:0.82rem;" title="Puntos comodín del Psicotécnico">+${fmtPsicoVal(psN)}</span>` : '';
  srEl.innerHTML = (vt > 0 ? `${srN.toFixed(1)}%` : '--') + psHtml;
  srEl.style.color = srN >= 70 ? '#4ade80' : (srN >= 40 ? '#fbbf24' : '#f87171');
  document.getElementById('mp-vlvt').innerHTML = `${vl} limpias / ${vt} totales · <a href="?p=psicotecnico&steamid=${encodeURIComponent(sid)}" data-nav="psicotecnico" onclick="closePilotProfile()" style="color:#00ffcc;text-decoration:none;font-weight:800;">🪪 Psicotécnico</a>`;

  const xpBox = document.getElementById('mp-xp-progress');
  if (xpBox) {
    const { cur, next, level, totalLevels } = getExperienceRank(vt);
    if (next) {
      const span = Math.max(1, next.min - cur.min);
      const pct = Math.max(0, Math.min(100, Math.round(((vt - cur.min) / span) * 100)));
      xpBox.innerHTML = `
        <div style="font-size:0.66rem;color:#94a3b8;display:flex;justify-content:space-between;">
          <span>Nv.${level}/${totalLevels} ${esc(cur.name)}</span>
          <span>${next.min - vt} VT → ${next.icon} ${esc(next.name)}</span>
        </div>
        <div class="xp-progress-track"><div class="xp-progress-fill" style="width:${pct}%;"></div></div>`;
    } else {
      xpBox.innerHTML = `<div style="font-size:0.68rem;color:#fef08a;font-weight:800;margin-top:4px;">🏆 Nivel máximo alcanzado (${totalLevels}/${totalLevels})</div>`;
    }
  }

  const aliases = (Array.isArray(p.nombres_anteriores) ? p.nombres_anteriores : []).filter(a => a && a !== p.nombre);
  document.getElementById('mp-aliases').textContent = aliases.length > 0 ? `También conocido como: ${aliases.join(', ')}` : '';
  document.getElementById('mp-last-conn').textContent = p.ultima_conexion ? `Última conexión: ${p.ultima_conexion}` : '';
  document.getElementById('mp-steam-link').href = `https://steamcommunity.com/profiles/${encodeURIComponent(sid)}`;

  const myRaces = [];
  DB.races.forEach(race => {
    const r = getStageResults(race.race_uid, 'race1').find(x => String(x.steamid) === sid);
    if (r) myRaces.push({ race, res: r });
  });
  const validPositions = myRaces.filter(x => Number(x.res.position || 0) > 0).map(x => Number(x.res.position));
  const avgPos = validPositions.length > 0 ? (validPositions.reduce((a, b) => a + b, 0) / validPositions.length).toFixed(1) + 'º' : '-';

  document.getElementById('mp-wins').textContent = p.victorias || 0;
  document.getElementById('mp-podiums').textContent = p.podios || 0;
  document.getElementById('mp-poles').textContent = p.poles || 0;
  document.getElementById('mp-vrs').textContent = p.vueltas_rapidas || 0;
  document.getElementById('mp-races').textContent = p.carreras || myRaces.length;
  document.getElementById('mp-avgpos').textContent = avgPos;

  const funWrap = document.getElementById('mp-fun-wrap');
  if (funWrap) funWrap.innerHTML = renderPilotFunStatsHtml(sid, p, myRaces);

  const listEl = document.getElementById('mp-races-list');
  listEl.innerHTML = myRaces.length > 0 ? myRaces.slice(0, 20).map(({ race, res }) => `
    <div class="p-list-row">
      <div>
        <strong>${esc(fmtTrackPretty(race.track_name))}</strong>
        <span style="color:#94a3b8;"> · ${esc(res.vehicle_name || race.vehicle_class || '')}</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;white-space:nowrap;">
        <span class="pos-num ${res.position <= 3 ? 'pos-' + res.position : ''}">${res.position || '-'}º</span>
        <span style="font-family:monospace;color:var(--cyan);font-size:0.74rem;">${fmtLapMs(res.best_lap_ms)}</span>
        <span class="pts-val" style="font-size:0.72rem;">+${res.points_smippa || 0}</span>
      </div>
    </div>`).join('') : '<div style="padding:16px;text-align:center;color:#64748b;font-size:0.8rem;">Sin carreras registradas todavía.</div>';

  const pCtx = document.getElementById('profilePosChart');
  if (pCtx && window.Chart) {
    if (APP_STATE.profileChartInstance) APP_STATE.profileChartInstance.destroy();
    const chrono = [...myRaces].reverse().slice(-15);
    APP_STATE.profileChartInstance = new Chart(pCtx, {
      type: 'line',
      data: {
        labels: chrono.map(x => fmtTrackPretty(x.race.track_name).slice(0, 10)),
        datasets: [{
          label: 'Posición',
          data: chrono.map(x => Number(x.res.position || 0) || null),
          borderColor: '#a855f7',
          backgroundColor: 'rgba(168, 85, 247, 0.2)',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
          pointBackgroundColor: '#e024c3'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { reverse: true, min: 1, ticks: { color: '#94a3b8', stepSize: 2 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { ticks: { color: '#94a3b8', font: { size: 9 } }, grid: { display: false } }
        }
      }
    });
  }

  modal.classList.add('open');
  if (window.lucide) lucide.createIcons();
};

window.closePilotProfile = function() {
  document.getElementById('pilot-profile-modal')?.classList.remove('open');
};

window.initGlobalModalBindings = function() {
  document.getElementById('combo-detail-modal')?.addEventListener('click', e => {
    if (e.target.id === 'combo-detail-modal') closeComboDetailModal();
  });
  document.getElementById('btn-close-profile')?.addEventListener('click', closePilotProfile);
  document.getElementById('pilot-profile-modal')?.addEventListener('click', e => {
    if (e.target.id === 'pilot-profile-modal') closePilotProfile();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closePilotProfile();
      closeComboDetailModal();
      closeJoinServerModal();
      if (typeof window.closeMobileNav === 'function') window.closeMobileNav();
    }
  });
};
