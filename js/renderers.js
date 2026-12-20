// =========================================================================
// RENDERIZADORES E INICIALIZADORES DE SECCIONES — UNES V2
// =========================================================================
window.buildStandingsForRaces = function(racesList) {
  const agg = {};
  (racesList || []).forEach(race => {
    const res = getStageResults(race.race_uid, 'race1');
    res.forEach(r => {
      const sid = String(r.steamid);
      if (!agg[sid]) {
        const p = DB.pilotsBySid[sid] || {};
        agg[sid] = {
          steamid: sid,
          nombre: p.nombre || r.nombre || 'Piloto',
          puntos: 0, carreras: 0, victorias: 0, podios: 0, poles: 0, vrs: 0,
          sr: p.sr ?? 100.0
        };
      }
      const a = agg[sid];
      const stLow = String(r.state || '').toLowerCase();
      const ok = (stLow === 'finished' || stLow === 'racing');
      const pts = Number(r.points_smippa || 0);
      a.puntos += pts;
      if (pts > 0 || ok) a.carreras += 1;
      if (ok && r.position === 1) a.victorias += 1;
      if (ok && r.position >= 1 && r.position <= 3) a.podios += 1;
      if (r.is_pole) a.poles += 1;
      if (r.is_fastest_lap) a.vrs += 1;
    });
  });

  const rows = Object.values(agg).filter(x => x.carreras > 0 || x.puntos > 0);
  rows.sort((a, b) => (b.puntos - a.puntos) || (b.victorias - a.victorias) || (b.podios - a.podios) || (b.sr - a.sr));
  return rows;
};

function getPeriodFilter(prefix) {
  return {
    year:  document.getElementById(`${prefix}-year`)?.value  || 'all',
    month: document.getElementById(`${prefix}-month`)?.value || 'all',
    week:  document.getElementById(`${prefix}-week`)?.value  || 'all'
  };
}

function rebuildMonthAndWeekOptions(prefix, desiredMonth, desiredWeek) {
  const ds = APP_STATE.dateStatsCache || computeDateStats();
  const selY = document.getElementById(`${prefix}-year`);
  const selM = document.getElementById(`${prefix}-month`);
  const selW = document.getElementById(`${prefix}-week`);
  if (!selY || !selM || !selW) return;

  const yearVal = selY.value || 'all';
  const refYear = yearVal === 'all' ? ds.curWeek.isoYear : parseInt(yearVal, 10);

  const prevM = desiredMonth !== undefined ? desiredMonth : selM.value;
  const monthOpts = ['<option value="all">Mes: Todos</option>'];
  for (let idx = 11; idx >= 0; idx--) {
    const mName = UNES_CONFIG.MONTH_NAMES_ES[idx];
    const mm = String(idx + 1).padStart(2, '0');
    const cnt = yearVal === 'all'
      ? (ds.monthAllYearsCounts[mm] || 0)
      : (ds.monthCounts[`${refYear}-${mm}`] || 0);
    const isCurM = ((yearVal === 'all' || refYear === ds.curYear) && (idx + 1) === ds.curMonth);
    if (cnt === 0 && !isCurM) continue;
    monthOpts.push(`<option value="${mm}">${mName}</option>`);
  }
  selM.innerHTML = monthOpts.join('');
  selM.value = (prevM && selM.querySelector(`option[value="${CSS.escape(prevM)}"]`)) ? prevM : 'all';

  const prevW = desiredWeek !== undefined ? desiredWeek : selW.value;
  const weekKeys = new Set();
  if (yearVal === 'all' || refYear === ds.curWeek.isoYear) {
    weekKeys.add(ds.curWeek.key);
  }
  Object.keys(ds.weekCounts).forEach(k => {
    if ((ds.weekCounts[k] || 0) <= 0) return;
    const m = k.match(/^W:(\d{4})-(\d{2})$/);
    if (!m) return;
    if (yearVal === 'all' || parseInt(m[1], 10) === refYear) weekKeys.add(k);
  });

  const sortedWeekKeys = Array.from(weekKeys).sort((a, b) => b.localeCompare(a));
  const weekOpts = ['<option value="all">Semana: Todas</option>'];
  sortedWeekKeys.forEach(wKey => {
    const m = wKey.match(/^W:(\d{4})-(\d{2})$/);
    if (!m) return;
    const wy = parseInt(m[1], 10);
    const wn = parseInt(m[2], 10);
    const yrTag = (yearVal === 'all' && ds.sortedYears.length > 1) ? ` (${wy})` : '';
    weekOpts.push(`<option value="${wKey}">Semana ${wn}${yrTag}</option>`);
  });
  selW.innerHTML = weekOpts.join('');
  selW.value = (prevW && selW.querySelector(`option[value="${CSS.escape(prevW)}"]`)) ? prevW : 'all';
}

function wireYMWFilterGroup(prefix, onChangeFn) {
  const selY = document.getElementById(`${prefix}-year`);
  const selM = document.getElementById(`${prefix}-month`);
  const selW = document.getElementById(`${prefix}-week`);
  if (!selY || !selM || !selW) return;

  const markPicked = () => selY.setAttribute('data-user-picked', '1');

  selY.addEventListener('change', () => {
    markPicked();
    if (selY.value === 'all') {
      rebuildMonthAndWeekOptions(prefix, 'all', 'all');
    } else {
      const curW = selW.value;
      const keepW = (curW !== 'all' && curW.startsWith(`W:${selY.value}-`)) ? curW : 'all';
      rebuildMonthAndWeekOptions(prefix, selM.value, keepW);
    }
    onChangeFn();
  });

  selM.addEventListener('change', () => {
    markPicked();
    if (selM.value !== 'all') {
      const pickedMonth = selM.value;
      if (selY.value === 'all') {
        const ds = APP_STATE.dateStatsCache || computeDateStats();
        selY.value = String(ds.curYear);
        rebuildMonthAndWeekOptions(prefix, pickedMonth, 'all');
      } else {
        selW.value = 'all';
      }
    }
    onChangeFn();
  });

  selW.addEventListener('change', () => {
    markPicked();
    if (selW.value !== 'all') {
      const pickedWeek = selW.value;
      const m = pickedWeek.match(/^W:(\d{4})-\d{2}$/);
      if (m && selY.value !== m[1]) {
        selY.value = m[1];
        rebuildMonthAndWeekOptions(prefix, 'all', pickedWeek);
      } else {
        selM.value = 'all';
      }
    }
    onChangeFn();
  });
}

function populateYMWSelects(prefix) {
  const ds = APP_STATE.dateStatsCache || computeDateStats();
  const selY = document.getElementById(`${prefix}-year`);
  const selM = document.getElementById(`${prefix}-month`);
  const selW = document.getElementById(`${prefix}-week`);
  if (!selY || !selM || !selW) return;

  const yearsHtml = '<option value="all">Año: Todos</option>' +
    ds.sortedYears.map(y => `<option value="${y}">${y}</option>`).join('');
  selY.innerHTML = yearsHtml;
  selY.value = String(ds.curWeek.isoYear);
  rebuildMonthAndWeekOptions(prefix, 'all', ds.curWeek.key);
}

// ---------- SECCIÓN: INICIO ----------
window.switchInicioInfoTab = function(btnEl, paneKey) {
  document.querySelectorAll('#inicio-info-switch .pill-switch-btn').forEach(b => b.classList.toggle('active', b === btnEl));
  document.querySelectorAll('.inicio-info-pane').forEach(p => p.classList.toggle('active', p.getAttribute('data-ipane') === paneKey));
};

window.renderInicioResumen = function() {
  if (!DB.loaded) return;
  const ds = APP_STATE.dateStatsCache || computeDateStats();

  const elLeader = document.getElementById('inicio-kpi-leader');
  const elLeaderSub = document.getElementById('inicio-kpi-leader-sub');
  if (elLeader && elLeaderSub) {
    const curWeekRaces = DB.races.filter(r => raceMatchesYMW(r, { year: String(ds.curWeek.isoYear), month: 'all', week: ds.curWeek.key }));
    const curStandings = buildStandingsForRaces(curWeekRaces);
    if (curStandings.length > 0) {
      const top1 = curStandings[0];
      elLeader.textContent = `🥇 ${top1.nombre}`;
      elLeaderSub.textContent = `Semana ${ds.curWeek.weekNum} · ${top1.puntos} pts · ${top1.victorias} vic`;
    } else {
      elLeader.textContent = `Semana ${ds.curWeek.weekNum} abierta`;
      elLeaderSub.textContent = `¡Empieza desde cero! (${ds.curWeek.rangeStr})`;
    }
  }

  const elLast = document.getElementById('inicio-kpi-lastrace');
  const elLastSub = document.getElementById('inicio-kpi-lastrace-sub');
  if (elLast && elLastSub) {
    const last = DB.races[0];
    if (last) {
      const r1 = getStageResults(last.race_uid, 'race1');
      const win = r1.find(x => x.position === 1) || r1[0];
      const trkPretty = fmtTrackPretty(last.track_name || 'Circuito');
      elLast.textContent = win ? `🏆 ${win.nombre}` : trkPretty;
      elLastSub.textContent = `${trkPretty} · ${fmtDateTs(last.end_time || last.start_time)}`;
    } else {
      elLast.textContent = 'Sin carreras aún';
      elLastSub.textContent = 'Esperando primera sesión';
    }
  }

  const elCom = document.getElementById('inicio-kpi-community');
  const elComSub = document.getElementById('inicio-kpi-community-sub');
  if (elCom && elComSub) {
    const totalLaps = DB.pilots.reduce((acc, p) => acc + Number(p.total_limpias ?? p.vl ?? 0) + Number(p.total_sucias ?? p.vs ?? 0), 0);
    elCom.textContent = `${DB.pilots.length} pilotos`;
    elComSub.textContent = `${DB.races.length} carreras · ${totalLaps.toLocaleString('es-ES')} vueltas`;
  }
};

window.initInicioSection = function() {
  renderInicioResumen();
};

// ---------- SECCIÓN: CARRERAS ----------
window.renderCarreras = function() {
  const box = document.getElementById('carreras-list');
  if (!box) return;
  if (!DB.loaded) {
    box.innerHTML = '<div class="unes-loader" id="global-loader"><div class="unes-spinner"></div><div>Cargando carreras desde Supabase...</div></div>';
    return;
  }
  const periodFilter = getPeriodFilter('carreras');
  const q = (document.getElementById('carreras-search')?.value || '').trim().toLowerCase();
  const lim = parseInt(document.getElementById('carreras-limit')?.value || '20', 10);

  const filtered = DB.races.filter(race => {
    if (!raceMatchesYMW(race, periodFilter)) return false;
    if (!q) return true;
    const res = DB.resultsByRace[race.race_uid] || [];
    const hay = [
      race.track_name, race.vehicle_class, race.server_name,
      ...res.map(x => `${x.nombre} ${x.vehicle_name}`)
    ].join(' ').toLowerCase();
    return hay.includes(q);
  }).slice(0, lim);

  if (filtered.length === 0) {
    box.innerHTML = '<div class="glass-card section-card-pad" style="text-align:center;color:#94a3b8;">No se encontraron carreras con ese filtro.</div>';
    return;
  }

  box.innerHTML = filtered.map((race, idx) => {
    const r1Res = getStageResults(race.race_uid, 'race1');
    const q1Res = getStageResults(race.race_uid, 'qualifying1');
    const p1Res = getStageResults(race.race_uid, 'practice1');
    const winner = r1Res.find(r => r.position === 1) || r1Res[0];
    const isFirstOpen = (idx === 0 && !q) ? 'open' : '';

    const stageDefs = [
      { key: 'race1',       label: `🏁 Carrera (${r1Res.length})`,        rows: r1Res, showPts: true },
      { key: 'qualifying1', label: `⏱️ Clasificación (${q1Res.length})`, rows: q1Res, showPts: false },
      { key: 'practice1',   label: `🔧 Práctica (${p1Res.length})`,       rows: p1Res, showPts: false }
    ].filter(s => s.rows.length > 0);

    const defaultStage = stageDefs[0]?.key || 'race1';
    const tabsHtml = stageDefs.length > 1
      ? `<div class="stage-tabs-row">${stageDefs.map(s =>
          `<button type="button" class="stage-tab-pill ${s.key === defaultStage ? 'active' : ''}" onclick="switchRaceStage(this, '${esc(race.race_uid)}', '${s.key}')">${s.label}</button>`
        ).join('')}</div>`
      : '';

    const panesHtml = stageDefs.map(s => {
      const validS1 = s.rows.map(x => Number(x.s1_ms || 0)).filter(v => v > 0);
      const validS2 = s.rows.map(x => Number(x.s2_ms || 0)).filter(v => v > 0);
      const validS3 = s.rows.map(x => Number(x.s3_ms || 0)).filter(v => v > 0);
      const bestS1 = validS1.length ? Math.min(...validS1) : 0;
      const bestS2 = validS2.length ? Math.min(...validS2) : 0;
      const bestS3 = validS3.length ? Math.min(...validS3) : 0;

      const rowsHtml = s.rows.map(r => {
        const sid = String(r.steamid);
        const ri = getPilotRoleInfo(sid);
        const posCls = r.position <= 3 ? `pos-${r.position}` : '';
        const stateLow = String(r.state || '').toLowerCase();
        const stBadge = (stateLow === 'finished' || stateLow === 'racing')
          ? '<span class="mini-badge b-ok">OK</span>'
          : `<span class="mini-badge b-dnf">${esc(r.state || 'DNF')}</span>`;
        const s1 = Number(r.s1_ms || 0), s2 = Number(r.s2_ms || 0), s3 = Number(r.s3_ms || 0);
        return `
          <tr>
            <td><span class="pos-num ${posCls}">${r.position || '-'}º</span></td>
            <td>
              <span class="pilot-link ${ri.cls}" onclick="openPilotProfile('${esc(sid)}')">
                ${esc(r.nombre)}${renderPermInlineIcons(DB.pilotsBySid[sid])}
              </span>
              ${r.is_pole ? '<span class="mini-badge b-pole" title="Pole Position">POLE</span>' : ''}
              ${r.is_fastest_lap ? '<span class="mini-badge b-vr" title="Vuelta Rápida">⚡ VR</span>' : ''}
            </td>
            <td>${renderCarThumbCell(r.vehicle_name, race.vehicle_class)}</td>
            <td>${r.laps || 0}</td>
            <td style="font-family:monospace;color:${r.is_fastest_lap ? 'var(--cyan)' : '#e2e8f0'};">${fmtLapMs(r.best_lap_ms)}</td>
            <td class="sec-cell ${bestS1 > 0 && s1 === bestS1 ? 'sec-best' : ''}">${fmtSectorMs(s1)}</td>
            <td class="sec-cell ${bestS2 > 0 && s2 === bestS2 ? 'sec-best' : ''}">${fmtSectorMs(s2)}</td>
            <td class="sec-cell ${bestS3 > 0 && s3 === bestS3 ? 'sec-best' : ''}">${fmtSectorMs(s3)}</td>
            <td>${stBadge}</td>
            ${s.showPts ? `<td>${Number(r.points_smippa || 0) > 0 ? `<span class="pts-val">+${r.points_smippa}</span>` : '<span style="color:#64748b;">0</span>'}</td>` : ''}
          </tr>`;
      }).join('');

      return `
        <div class="stage-pane ${s.key === defaultStage ? 'active' : ''}" data-stage="${s.key}">
          <table class="unes-table">
            <thead>
              <tr>
                <th style="width:48px;">Pos</th>
                <th>Piloto</th>
                <th>Vehículo</th>
                <th>Vts</th>
                <th>Mejor Vuelta</th>
                <th>S1</th>
                <th>S2</th>
                <th>S3</th>
                <th>Estado</th>
                ${s.showPts ? '<th>Puntos</th>' : ''}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }).join('');

    return `
      <div class="glass-card ${isFirstOpen}" data-race-card="${esc(race.race_uid)}">
        <div class="race-card-header" onclick="toggleAccordionCard(this, 'carreras-list')">
          <div class="race-left">
            <img class="race-track-thumb" src="${getTrackImgUrl(race.track_name)}" alt="" loading="lazy" onerror="this.style.display='none'">
            <div>
              <div class="race-title">
                <span>${esc(fmtTrackPretty(race.track_name))}</span>
                ${race.vehicle_class ? `<span class="car-tag">${esc(race.vehicle_class)}</span>` : ''}
              </div>
              <div class="race-meta-sub">
                <span>🕒 ${fmtDateTs(race.end_time || race.start_time)}</span>
                <span>• ${race.max_laps || 0} vueltas</span>
                ${race.server_name ? `<span class="srv-tag">${esc(race.server_name)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="race-right">
            ${winner ? `<span class="winner-pill">🏆 ${esc(winner.nombre)}</span>` : ''}
            <span class="grid-pill">👥 ${race.num_starters || r1Res.length} parrilla</span>
            <i data-lucide="chevron-down" class="race-chevron" style="width:18px;height:18px;"></i>
          </div>
        </div>
        <div class="race-body">${tabsHtml}${panesHtml}</div>
      </div>`;
  }).join('');
  if (window.lucide) lucide.createIcons();
};

window.initCarrerasSection = function() {
  if (DB.loaded) populateYMWSelects('carreras');
  wireYMWFilterGroup('carreras', renderCarreras);
  document.getElementById('carreras-search')?.addEventListener('input', renderCarreras);
  document.getElementById('carreras-limit')?.addEventListener('change', renderCarreras);
  renderCarreras();
};

// ---------- SECCIÓN: CLASIFICACIÓN Y SALÓN DE PODIOS ----------
function describePeriodFilter(f) {
  const ds = APP_STATE.dateStatsCache || computeDateStats();
  if (f.week && f.week !== 'all') {
    const m = f.week.match(/^W:(\d{4})-(\d{2})$/);
    if (m) {
      const y = parseInt(m[1], 10);
      const wn = parseInt(m[2], 10);
      const isCur = (f.week === ds.curWeek.key);
      return {
        title: `🏁 Liguilla Semana ${wn} · ${y}`,
        sub: getIsoWeekRange(y, wn),
        isLive: isCur,
        badgeText: isCur ? '⚡ En curso' : '🏆 Finalizada'
      };
    }
  }
  if (f.month && f.month !== 'all') {
    const mn = UNES_CONFIG.MONTH_NAMES_ES[parseInt(f.month, 10) - 1] || f.month;
    const yNum = f.year !== 'all' ? parseInt(f.year, 10) : null;
    const isCur = yNum === ds.curYear && parseInt(f.month, 10) === ds.curMonth;
    return {
      title: `🗓️ Liguilla ${mn}${yNum ? ` ${yNum}` : ' (Todos los años)'}`,
      sub: yNum ? `Clasificación mensual de ${mn} ${yNum}` : `Acumulado histórico de ${mn}`,
      isLive: isCur,
      badgeText: isCur ? '⚡ En curso' : '🏆 Finalizada'
    };
  }
  if (f.year && f.year !== 'all') {
    const yNum = parseInt(f.year, 10);
    const isCur = yNum === ds.curYear;
    return {
      title: `📆 Liguilla Anual ${yNum}`,
      sub: `Temporada completa ${yNum}`,
      isLive: isCur,
      badgeText: isCur ? '⚡ En curso' : '🏆 Finalizada'
    };
  }
  return {
    title: '🏆 Clasificación General Histórica',
    sub: 'Todas las temporadas acumuladas',
    isLive: true,
    badgeText: '🌍 Histórico'
  };
}

window.renderClasificacion = function() {
  const tbody = document.getElementById('clasif-tbody');
  const heroBox = document.getElementById('clasif-podium-hero');
  if (!tbody) return;
  if (!DB.loaded) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px;color:#94a3b8;">Cargando clasificación...</td></tr>';
    return;
  }

  const f = getPeriodFilter('clasif');
  const q = (document.getElementById('clasif-search')?.value || '').trim().toLowerCase();
  const periodRaces = DB.races.filter(race => raceMatchesYMW(race, f));
  const allRows = buildStandingsForRaces(periodRaces);
  const info = describePeriodFilter(f);

  if (heroBox) {
    if (allRows.length > 0) {
      const top3 = allRows.slice(0, 3);
      const medals = ['🥇', '🥈', '🥉'];
      const posLbl = ['1º Campeón', '2º Subcampeón', '3º Podio'];
      heroBox.innerHTML = `
        <div class="podium-hero-card">
          <div class="podium-hero-head">
            <div class="podium-hero-title">
              <span>${esc(info.title)}</span>
              <span style="font-size:0.8rem;font-weight:700;color:#94a3b8;">(${esc(info.sub)})</span>
              <span class="period-status-pill ${info.isLive ? 'live' : 'closed'}">${info.badgeText}</span>
            </div>
            <span class="grid-pill">🏁 ${periodRaces.length} ${periodRaces.length === 1 ? 'carrera' : 'carreras'} · 👥 ${allRows.length} pilotos</span>
          </div>
          <div class="podium-stage">
            ${top3.map((p, i) => {
              const ri = getPilotRoleInfo(p.steamid);
              return `
                <div class="podium-step step-${i + 1}">
                  <div class="podium-medal-big">${medals[i]}</div>
                  <div style="font-size:0.66rem;text-transform:uppercase;letter-spacing:0.6px;color:#94a3b8;font-weight:800;">${info.isLive && i === 0 ? '1º Líder' : posLbl[i]}</div>
                  <div class="podium-pilot-name ${ri.cls}" onclick="openPilotProfile('${esc(p.steamid)}')" title="${esc(p.nombre)}">
                    ${esc(p.nombre)}${renderPermInlineIcons(DB.pilotsBySid[p.steamid])}
                  </div>
                  <div class="podium-pts">${p.puntos} pts</div>
                  <div class="podium-sub">🏆 ${p.victorias} vic · 🏁 ${p.carreras}c · 🏅 ${p.podios} pod</div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    } else {
      heroBox.innerHTML = `
        <div class="podium-hero-card" style="text-align:center;">
          <div class="podium-hero-title" style="justify-content:center;margin-bottom:6px;">
            <span>${esc(info.title)}</span>
            <span style="font-size:0.8rem;font-weight:700;color:#94a3b8;">(${esc(info.sub)})</span>
            <span class="period-status-pill ${info.isLive ? 'live' : 'closed'}">${info.badgeText}</span>
          </div>
          <div style="color:#94a3b8;font-size:0.84rem;">Aún no hay carreras registradas en este periodo. ¡El podio está libre!</div>
        </div>`;
    }
  }

  let rows = allRows;
  if (q) rows = rows.filter(x => x.nombre.toLowerCase().includes(q) || x.steamid.includes(q));
  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px;color:#94a3b8;">No hay resultados para este periodo.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((x, idx) => {
    const pos = idx + 1;
    const medal = pos === 1 ? '🥇' : (pos === 2 ? '🥈' : (pos === 3 ? '🥉' : `${pos}º`));
    const ri = getPilotRoleInfo(x.steamid);
    const avg = x.carreras > 0 ? (x.puntos / x.carreras).toFixed(1) : '0.0';
    return `
      <tr>
        <td><span class="pos-num ${pos <= 3 ? 'pos-' + pos : ''}">${medal}</span></td>
        <td>
          <span class="pilot-link ${ri.cls}" onclick="openPilotProfile('${esc(x.steamid)}')">
            ${esc(x.nombre)}${renderPermInlineIcons(DB.pilotsBySid[x.steamid])}
          </span>
          ${ri.pen ? `<span class="mini-badge b-pen" title="Sanción activa">🚩 ${ri.pen.restantes}c</span>` : ''}
        </td>
        <td><span class="pts-val">${x.puntos}</span></td>
        <td>${x.carreras}</td>
        <td style="color:var(--gold);font-weight:800;">${x.victorias}</td>
        <td style="color:var(--silver);">${x.podios}</td>
        <td style="color:#d8b4fe;">${x.poles}</td>
        <td style="color:var(--cyan);">${x.vrs}</td>
        <td style="color:#94a3b8;">${avg}</td>
        <td>${renderSrBadge(x.sr, DB.pilotsBySid[x.steamid]?.sr_psico || 0)}</td>
      </tr>`;
  }).join('');
};

window.renderSalonDePodios = function() {
  const medBox = document.getElementById('salon-medallero');
  const gridBox = document.getElementById('salon-grid');
  if (!gridBox) return;
  if (!DB.loaded) {
    gridBox.innerHTML = '<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#94a3b8;">Cargando Salón de Podios...</div>';
    return;
  }

  const ds = APP_STATE.dateStatsCache || computeDateStats();
  const gran = APP_STATE.salonGran;
  const yearFilter = (gran === 'year') ? 'all' : (document.getElementById('salon-year')?.value || 'all');
  const q = (document.getElementById('salon-search')?.value || '').trim().toLowerCase();

  const buckets = {};
  DB.races.forEach(r => {
    const ts = Number(r.end_time || r.start_time || 0);
    if (ts <= 0) return;
    const d = new Date(ts * 1000);
    let key, title, sub, isCurrent, bucketYear;

    if (gran === 'week') {
      const wi = getIsoWeekInfo(ts);
      bucketYear = String(wi.isoYear);
      key = wi.key;
      title = `🏁 Semana ${wi.weekNum} · ${wi.isoYear}`;
      sub = wi.rangeStr;
      isCurrent = (wi.key === ds.curWeek.key);
    } else if (gran === 'month') {
      const y = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      bucketYear = String(y);
      key = `${y}-${mo}`;
      title = `🗓️ ${UNES_CONFIG.MONTH_NAMES_ES[d.getMonth()]} ${y}`;
      sub = `Liguilla Mensual`;
      isCurrent = (y === ds.curYear && (d.getMonth() + 1) === ds.curMonth);
    } else {
      const y = d.getFullYear();
      bucketYear = String(y);
      key = String(y);
      title = `📆 Temporada ${y}`;
      sub = `Liguilla Anual`;
      isCurrent = (y === ds.curYear);
    }

    if (yearFilter !== 'all' && bucketYear !== yearFilter) return;
    if (!buckets[key]) buckets[key] = { key, title, sub, isCurrent, races: [] };
    buckets[key].races.push(r);
  });

  const sortedBuckets = Object.values(buckets)
    .sort((a, b) => b.key.localeCompare(a.key))
    .map(b => {
      const standings = buildStandingsForRaces(b.races);
      return { ...b, standings, top3: standings.slice(0, 3) };
    })
    .filter(b => b.top3.length > 0);

  const medMap = {};
  sortedBuckets.forEach(b => {
    b.top3.forEach((p, idx) => {
      if (!medMap[p.steamid]) medMap[p.steamid] = { steamid: p.steamid, nombre: p.nombre, oro: 0, plata: 0, bronce: 0, pts: 0 };
      if (idx === 0) medMap[p.steamid].oro += 1;
      else if (idx === 1) medMap[p.steamid].plata += 1;
      else if (idx === 2) medMap[p.steamid].bronce += 1;
      medMap[p.steamid].pts += p.puntos;
    });
  });

  const medRows = Object.values(medMap).sort((a, b) =>
    (b.oro - a.oro) || (b.plata - a.plata) || (b.bronce - a.bronce) || (b.pts - a.pts)
  );
  const granTitle = gran === 'week' ? 'Semanal' : (gran === 'month' ? 'Mensual' : 'Anual');

  if (medBox) {
    if (medRows.length > 0) {
      medBox.innerHTML = `
        <div class="medallero-card">
          <div class="medallero-head">
            <div class="medallero-title">👑 Medallero ${granTitle} (${sortedBuckets.length} ${sortedBuckets.length === 1 ? 'edición' : 'ediciones'})</div>
            <div style="font-size:0.72rem;color:#94a3b8;">Títulos 🥇🥈🥉 conseguidos en cada ${gran === 'week' ? 'semana' : (gran === 'month' ? 'mes' : 'año')}</div>
          </div>
          <div class="medallero-strip">
            ${medRows.slice(0, 12).map((m, i) => {
              const ri = getPilotRoleInfo(m.steamid);
              return `
                <div class="medallero-chip" onclick="openPilotProfile('${esc(m.steamid)}')" title="Ver perfil de ${esc(m.nombre)}">
                  <span style="color:#94a3b8;font-size:0.72rem;">#${i + 1}</span>
                  <span class="${ri.cls}">${esc(m.nombre)}</span>
                  <span class="medallero-counts">
                    <span style="color:var(--gold);">🥇${m.oro}</span>
                    <span style="color:var(--silver);">🥈${m.plata}</span>
                    <span style="color:#f59e0b;">🥉${m.bronce}</span>
                  </span>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    } else {
      medBox.innerHTML = '';
    }
  }

  const visibleBuckets = q
    ? sortedBuckets.filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.sub.toLowerCase().includes(q) ||
        b.top3.some(p => p.nombre.toLowerCase().includes(q))
      )
    : sortedBuckets;

  if (visibleBuckets.length === 0) {
    gridBox.innerHTML = '<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#94a3b8;">No hay podios registrados con este filtro.</div>';
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  gridBox.innerHTML = visibleBuckets.map(b => `
    <div class="salon-card">
      <div class="salon-card-head">
        <div>
          <div class="salon-card-title">${esc(b.title)}</div>
          <div class="salon-card-sub">${esc(b.sub)} · ${b.races.length} ${b.races.length === 1 ? 'carrera' : 'carreras'} · ${b.standings.length} pilotos</div>
        </div>
        <span class="period-status-pill ${b.isCurrent ? 'live' : 'closed'}">${b.isCurrent ? '⚡ En curso' : '🏆 Cerrada'}</span>
      </div>
      <div class="salon-rows">
        ${b.top3.map((p, idx) => {
          const ri = getPilotRoleInfo(p.steamid);
          return `
            <div class="salon-row p${idx + 1}">
              <div class="salon-row-left">
                <span style="font-size:1.1rem;">${medals[idx]}</span>
                <span class="salon-row-name ${ri.cls}" onclick="openPilotProfile('${esc(p.steamid)}')" title="${esc(p.nombre)}">
                  ${esc(p.nombre)}${renderPermInlineIcons(DB.pilotsBySid[p.steamid])}
                </span>
              </div>
              <div class="salon-row-right">
                <span style="color:#94a3b8;">${p.victorias > 0 ? `🏆${p.victorias}` : `${p.carreras}c`}</span>
                <span style="color:var(--cyan);font-size:0.86rem;">${p.puntos} pts</span>
              </div>
            </div>`;
        }).join('')}
      </div>
      <div class="salon-card-foot">
        <button type="button" class="salon-jump-btn" onclick="jumpToClasifPeriod('${gran}', '${esc(b.key)}')">
          Ver tabla completa →
        </button>
      </div>
    </div>`).join('');
};

window.setClasifMode = function(mode, skipUrlUpdate) {
  APP_STATE.clasifMode = (mode === 'salon') ? 'salon' : 'tabla';
  const vTabla = document.getElementById('clasif-view-tabla');
  const vSalon = document.getElementById('clasif-view-salon');
  const granSw = document.getElementById('salon-gran-switch');
  if (vTabla) vTabla.style.display = (APP_STATE.clasifMode === 'tabla') ? '' : 'none';
  if (vSalon) vSalon.style.display = (APP_STATE.clasifMode === 'salon') ? '' : 'none';
  if (granSw) granSw.style.display = (APP_STATE.clasifMode === 'salon') ? 'inline-flex' : 'none';

  document.querySelectorAll('#clasif-mode-switch .pill-switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mode') === APP_STATE.clasifMode);
  });

  if (!skipUrlUpdate && typeof window.updateSubModeUrl === 'function') {
    window.updateSubModeUrl('clasificacion', APP_STATE.clasifMode === 'salon' ? { mode: 'salon' } : {});
  }

  if (APP_STATE.clasifMode === 'salon') renderSalonDePodios();
  else renderClasificacion();
};

window.setSalonGranularity = function(gran) {
  APP_STATE.salonGran = (gran === 'month' || gran === 'year') ? gran : 'week';
  document.querySelectorAll('#salon-gran-switch .pill-switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-gran') === APP_STATE.salonGran);
  });
  const salonY = document.getElementById('salon-year');
  if (salonY) salonY.style.display = (APP_STATE.salonGran === 'year') ? 'none' : '';
  renderSalonDePodios();
};

window.jumpToClasifPeriod = function(gran, key) {
  const selY = document.getElementById('clasif-year');
  if (!selY) return;
  selY.setAttribute('data-user-picked', '1');
  if (gran === 'week') {
    const m = String(key).match(/^W:(\d{4})-\d{2}$/);
    if (m) {
      selY.value = m[1];
      rebuildMonthAndWeekOptions('clasif', 'all', key);
    }
  } else if (gran === 'month') {
    const [y, mo] = String(key).split('-');
    if (y && mo) {
      selY.value = y;
      rebuildMonthAndWeekOptions('clasif', mo, 'all');
    }
  } else if (gran === 'year') {
    selY.value = String(key);
    rebuildMonthAndWeekOptions('clasif', 'all', 'all');
  }
  setClasifMode('tabla');
  document.getElementById('v2-section-host')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.initClasificacionSection = function(params) {
  if (DB.loaded) {
    populateYMWSelects('clasif');
    const ds = APP_STATE.dateStatsCache || computeDateStats();
    const salonY = document.getElementById('salon-year');
    if (salonY) {
      salonY.innerHTML = '<option value="all">Año: Todos</option>' +
        ds.sortedYears.map(y => `<option value="${y}">${y}</option>`).join('');
    }
  }
  wireYMWFilterGroup('clasif', renderClasificacion);
  document.getElementById('clasif-search')?.addEventListener('input', renderClasificacion);
  document.querySelectorAll('#clasif-mode-switch .pill-switch-btn').forEach(btn => {
    btn.addEventListener('click', () => setClasifMode(btn.getAttribute('data-mode')));
  });
  document.querySelectorAll('#salon-gran-switch .pill-switch-btn').forEach(btn => {
    btn.addEventListener('click', () => setSalonGranularity(btn.getAttribute('data-gran')));
  });
  document.getElementById('salon-year')?.addEventListener('change', renderSalonDePodios);
  document.getElementById('salon-search')?.addEventListener('input', renderSalonDePodios);

  const requestedMode = (params && params.get('mode') === 'salon') ? 'salon' : 'tabla';
  setClasifMode(requestedMode, true);
};

// ---------- SECCIÓN: RÉCORDS ----------
function rebuildRecordsFilters(changedBy) {
  const recTrack = document.getElementById('records-track');
  const recClass = document.getElementById('records-class');
  if (!recTrack || !recClass || !DB.loaded) return;

  const pairs = [];
  const seenPairs = new Set();
  DB.races.forEach(race => {
    const res = DB.resultsByRace[race.race_uid] || [];
    const hasValidLap = res.some(r => {
      const ms = Number(r.best_lap_ms || 0);
      return ms > 1000 && ms < 90000000;
    });
    if (!hasValidLap) return;
    const trk = String(race.track_name || '').trim();
    const cls = String(race.vehicle_class || '').trim();
    if (!trk || !cls) return;
    const k = `${trk}|||${cls}`;
    if (!seenPairs.has(k)) {
      seenPairs.add(k);
      pairs.push({ trk, cls });
    }
  });

  let nextTrk = changedBy === 'init' ? 'all' : (recTrack.value || 'all');
  let nextCls = changedBy === 'init' ? 'all' : (recClass.value || 'all');

  let availTracks, availClasses;
  if (changedBy === 'class') {
    availTracks = Array.from(new Set(pairs.filter(p => nextCls === 'all' || p.cls === nextCls).map(p => p.trk)))
      .sort((a, b) => fmtTrackPretty(a).localeCompare(fmtTrackPretty(b), 'es'));
    if (nextTrk !== 'all' && !availTracks.includes(nextTrk)) nextTrk = 'all';

    availClasses = Array.from(new Set(pairs.filter(p => nextTrk === 'all' || p.trk === nextTrk).map(p => p.cls)))
      .sort((a, b) => a.localeCompare(b, 'es'));
    if (nextCls !== 'all' && !availClasses.includes(nextCls)) nextCls = 'all';
  } else {
    availClasses = Array.from(new Set(pairs.filter(p => nextTrk === 'all' || p.trk === nextTrk).map(p => p.cls)))
      .sort((a, b) => a.localeCompare(b, 'es'));
    if (nextCls !== 'all' && !availClasses.includes(nextCls)) nextCls = 'all';

    availTracks = Array.from(new Set(pairs.filter(p => nextCls === 'all' || p.cls === nextCls).map(p => p.trk)))
      .sort((a, b) => fmtTrackPretty(a).localeCompare(fmtTrackPretty(b), 'es'));
    if (nextTrk !== 'all' && !availTracks.includes(nextTrk)) nextTrk = 'all';
  }

  recTrack.innerHTML = '<option value="all">🏁 Todos los circuitos</option>' +
    availTracks.map(t => `<option value="${esc(t)}">${esc(fmtTrackPretty(t))}</option>`).join('');
  recTrack.value = nextTrk;

  recClass.innerHTML = '<option value="all">🚗 Todas las clases</option>' +
    availClasses.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  recClass.value = nextCls;
}

window.renderRecords = function() {
  const box = document.getElementById('records-list');
  if (!box) return;
  if (!DB.loaded) {
    box.innerHTML = '<div class="unes-loader" id="global-loader"><div class="unes-spinner"></div><div>Cargando récords...</div></div>';
    return;
  }

  const trkFilter = document.getElementById('records-track')?.value || 'all';
  const clsFilter = document.getElementById('records-class')?.value || 'all';
  const q = (document.getElementById('records-search')?.value || '').trim().toLowerCase();

  const groups = {};
  DB.races.forEach(race => {
    if (trkFilter !== 'all' && race.track_name !== trkFilter) return;
    if (clsFilter !== 'all' && race.vehicle_class !== clsFilter) return;
    const res = DB.resultsByRace[race.race_uid] || [];
    res.forEach(r => {
      const lapMs = Number(r.best_lap_ms || 0);
      if (lapMs <= 1000 || lapMs >= 90000000) return;
      const gKey = `${race.track_name}|||${race.vehicle_class || 'General'}`;
      if (!groups[gKey]) groups[gKey] = { track_name: race.track_name, vehicle_class: race.vehicle_class || 'General', bySid: {} };
      const sid = String(r.steamid);
      const prev = groups[gKey].bySid[sid];
      if (!prev || lapMs < prev.best_lap_ms) {
        groups[gKey].bySid[sid] = {
          steamid: sid,
          nombre: (DB.pilotsBySid[sid]?.nombre) || r.nombre || 'Piloto',
          vehicle_name: r.vehicle_name || race.vehicle_class || '-',
          best_lap_ms: lapMs,
          stage: getRowStage(r),
          date_ts: race.end_time || race.start_time || 0
        };
      }
    });
  });

  const list = Object.values(groups).map(g => {
    let entries = Object.values(g.bySid).sort((a, b) => a.best_lap_ms - b.best_lap_ms);
    if (q) {
      const matchGroup = g.track_name.toLowerCase().includes(q) || g.vehicle_class.toLowerCase().includes(q);
      if (!matchGroup) entries = entries.filter(e => e.nombre.toLowerCase().includes(q) || e.vehicle_name.toLowerCase().includes(q));
    }
    return { ...g, entries };
  }).filter(g => g.entries.length > 0).sort((a, b) => a.track_name.localeCompare(b.track_name));

  if (list.length === 0) {
    box.innerHTML = '<div class="glass-card section-card-pad" style="text-align:center;color:#94a3b8;">No hay récords registrados con ese filtro.</div>';
    return;
  }

  box.innerHTML = list.map((g, idx) => {
    const best = g.entries[0];
    const rowsHtml = g.entries.slice(0, 15).map((e, i) => {
      const ri = getPilotRoleInfo(e.steamid);
      const gap = i === 0 ? 'RÉCORD' : `+${((e.best_lap_ms - best.best_lap_ms) / 1000).toFixed(3)}s`;
      return `
        <tr>
          <td><span class="pos-num ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}º</span></td>
          <td>
            <span class="pilot-link ${ri.cls}" onclick="openPilotProfile('${esc(e.steamid)}')">
              ${esc(e.nombre)}${renderPermInlineIcons(DB.pilotsBySid[e.steamid])}
            </span>
          </td>
          <td>${renderCarThumbCell(e.vehicle_name, g.vehicle_class)}</td>
          <td style="font-family:monospace;font-weight:900;color:${i === 0 ? 'var(--cyan)' : '#fff'};">${fmtLapMs(e.best_lap_ms)} <span style="font-size:0.65rem;color:#94a3b8;font-weight:700;">${e.stage === 'qualifying1' ? 'Q' : (e.stage === 'practice1' ? 'P' : 'R')}</span></td>
          <td style="font-family:monospace;color:${i === 0 ? 'var(--gold)' : '#94a3b8'};font-size:0.78rem;">${gap}</td>
          <td style="color:#94a3b8;font-size:0.78rem;">${fmtDateTs(e.date_ts)}</td>
        </tr>`;
    }).join('');

    return `
      <div class="glass-card ${idx === 0 ? 'open' : ''}">
        <div class="race-card-header" onclick="toggleAccordionCard(this, 'records-list')">
          <div class="race-left">
            <img class="race-track-thumb" src="${getTrackImgUrl(g.track_name)}" alt="" loading="lazy" onerror="this.style.display='none'">
            <div>
              <div class="race-title">
                <span>${esc(fmtTrackPretty(g.track_name))}</span>
                <span class="car-tag">${esc(g.vehicle_class)}</span>
              </div>
              <div class="race-meta-sub"><span>${g.entries.length} piloto(s) con tiempo registrado</span></div>
            </div>
          </div>
          <div class="race-right">
            <span class="winner-pill" style="color:var(--cyan);border-color:rgba(0,255,204,0.35);background:rgba(0,255,204,0.1);">
              ⚡ ${fmtLapMs(best.best_lap_ms)} · ${esc(best.nombre)}
            </span>
            <i data-lucide="chevron-down" class="race-chevron" style="width:18px;height:18px;"></i>
          </div>
        </div>
        <div class="race-body">
          <table class="unes-table">
            <thead>
              <tr>
                <th style="width:52px;">Pos</th>
                <th>Piloto</th>
                <th>Vehículo</th>
                <th>Tiempo</th>
                <th>Dif.</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>`;
  }).join('');
  if (window.lucide) lucide.createIcons();
};

window.initRecordsSection = function() {
  rebuildRecordsFilters('init');
  document.getElementById('records-track')?.addEventListener('change', () => { rebuildRecordsFilters('track'); renderRecords(); });
  document.getElementById('records-class')?.addEventListener('change', () => { rebuildRecordsFilters('class'); renderRecords(); });
  document.getElementById('records-search')?.addEventListener('input', renderRecords);
  renderRecords();
};

// ---------- SECCIÓN: RANKING ----------
function renderRankLadderBar() {
  const el = document.getElementById('rank-ladder-bar');
  if (!el) return;
  el.innerHTML = '<span style="font-size:0.72rem;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-right:4px;">Escalera de 15 Rangos (Vueltas Totales):</span>' +
    UNES_CONFIG.EXPERIENCE_RANKS.map((r, i) => {
      const nxt = UNES_CONFIG.EXPERIENCE_RANKS[i + 1];
      const rangeTxt = nxt ? `${r.min.toLocaleString('es-ES')}–${(nxt.min - 1).toLocaleString('es-ES')} VT` : `${r.min.toLocaleString('es-ES')}+ VT`;
      return `<span class="rank-ladder-item">${renderExpRankPill(r.min)} <span style="font-size:0.68rem;color:#94a3b8;">${rangeTxt}</span></span>`;
    }).join('') +
    '<span style="width:100%;font-size:0.7rem;color:#64748b;margin-top:2px;">Iconos junto al nombre: 👑 Admin · ⭐ Socio · 🤝 Confianza · 🛡️ Mod</span>';
}

window.renderRanking = function() {
  const tbody = document.getElementById('ranking-tbody');
  if (!tbody) return;
  if (!DB.loaded) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px;color:#94a3b8;">Cargando ranking...</td></tr>';
    return;
  }

  const q = (document.getElementById('ranking-search')?.value || '').trim().toLowerCase();
  const roleF = document.getElementById('ranking-role')?.value || 'all';
  const sortBy = document.getElementById('ranking-sort')?.value || 'puntos';

  let list = DB.pilots.filter(p => {
    const sid = String(p.steamid);
    const isBl = DB.blacklistSet.has(sid);
    const hasPen = Boolean(DB.penaltiesBySid[sid]);
    if (roleF === 'con_carreras' && Number(p.carreras || 0) <= 0 && Number(p.puntos_totales || 0) <= 0) return false;
    if (roleF === 'admin' && !p.es_admin) return false;
    if (roleF === 'socio' && !p.es_socio) return false;
    if (roleF === 'confianza' && !p.es_confianza) return false;
    if (roleF === 'sancionado' && !hasPen) return false;
    if (roleF === 'baneado' && !isBl) return false;
    if (!q) return true;
    const aliases = Array.isArray(p.nombres_anteriores) ? p.nombres_anteriores.join(' ') : '';
    return `${p.nombre} ${aliases} ${sid}`.toLowerCase().includes(q);
  });

  list.sort((a, b) => {
    if (sortBy === 'sr') {
      const avt = (a.total_limpias || 0) + (a.total_sucias || 0);
      const bvt = (b.total_limpias || 0) + (b.total_sucias || 0);
      if ((bvt > 0) !== (avt > 0)) return (bvt > 0 ? 1 : -1);
      return (Number(b.sr || 0) - Number(a.sr || 0)) || (bvt - avt);
    }
    if (sortBy === 'vl') return (Number(b.total_limpias || 0) - Number(a.total_limpias || 0));
    if (sortBy === 'vt') return (((b.total_limpias || 0) + (b.total_sucias || 0)) - ((a.total_limpias || 0) + (a.total_sucias || 0)));
    if (sortBy === 'carreras') return (Number(b.carreras || 0) - Number(a.carreras || 0)) || (Number(b.puntos_totales || 0) - Number(a.puntos_totales || 0));
    if (sortBy === 'victorias') return (Number(b.victorias || 0) - Number(a.victorias || 0)) || (Number(b.puntos_totales || 0) - Number(a.puntos_totales || 0));
    return (Number(b.puntos_totales || 0) - Number(a.puntos_totales || 0)) || (Number(b.victorias || 0) - Number(a.victorias || 0)) || (Number(b.total_limpias || 0) - Number(a.total_limpias || 0));
  });

  const totalFiltered = list.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / APP_STATE.rankingPageSize));
  if (APP_STATE.rankingPage > totalPages) APP_STATE.rankingPage = totalPages;
  if (APP_STATE.rankingPage < 1) APP_STATE.rankingPage = 1;

  const startIdx = (APP_STATE.rankingPage - 1) * APP_STATE.rankingPageSize;
  const slice = list.slice(startIdx, startIdx + APP_STATE.rankingPageSize);
  const fromN = totalFiltered === 0 ? 0 : startIdx + 1;
  const toN = Math.min(startIdx + APP_STATE.rankingPageSize, totalFiltered);
  const infoTxt = `Página ${APP_STATE.rankingPage} de ${totalPages} (${fromN}–${toN} de ${totalFiltered})`;

  ['top', 'bot'].forEach(pos => {
    const infoEl = document.getElementById(`ranking-page-info-${pos}`);
    const prevBtn = document.getElementById(`ranking-prev-${pos}`);
    const nextBtn = document.getElementById(`ranking-next-${pos}`);
    if (infoEl) infoEl.textContent = infoTxt;
    if (prevBtn) prevBtn.disabled = APP_STATE.rankingPage <= 1;
    if (nextBtn) nextBtn.disabled = APP_STATE.rankingPage >= totalPages;
  });

  if (slice.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px;color:#94a3b8;">No hay pilotos que coincidan con el filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = slice.map((p, idx) => {
    const rankNum = startIdx + idx + 1;
    const sid = String(p.steamid);
    const ri = getPilotRoleInfo(sid);
    const vl = Number(p.total_limpias || 0);
    const vs = Number(p.total_sucias || 0);
    const vt = vl + vs;
    const permInline = renderPermInlineIcons(p);
    const expPill = renderExpRankPill(vt);
    const stateExtras = [];
    if (ri.pen) stateExtras.push(`<span class="mini-badge b-pen" title="${esc(ri.pen.motivo || 'Sanción por carreras')}">🚩 ${ri.pen.restantes}c</span>`);
    if (DB.blacklistSet.has(sid)) stateExtras.push('<span class="mini-badge b-bl" title="En Lista Negra">⛔ BL</span>');

    return `
      <tr>
        <td><span class="pos-num ${rankNum <= 3 ? 'pos-' + rankNum : ''}">${rankNum}º</span></td>
        <td>
          <span class="pilot-link ${ri.cls}" onclick="openPilotProfile('${esc(sid)}')">
            ${esc(p.nombre)}${permInline}
          </span>
        </td>
        <td><div class="rank-cell-wrap">${expPill}${stateExtras.join('')}</div></td>
        <td>${Number(p.puntos_totales || 0) > 0 ? `<span class="pts-val">${p.puntos_totales}</span>` : '<span style="color:#64748b;">0</span>'}</td>
        <td>${vt > 0 ? renderSrBadge(p.sr, p.sr_psico || 0) : '<span style="color:#64748b;">--</span>'}</td>
        <td style="font-size:0.8rem;"><span style="color:#4ade80;font-weight:800;">${vl}</span> <span style="color:#64748b;">/ ${vt}</span></td>
        <td>${p.carreras || 0}</td>
        <td style="color:var(--gold);">${p.victorias || 0}</td>
        <td style="color:var(--silver);">${p.podios || 0}</td>
        <td style="color:#94a3b8;font-size:0.76rem;">${esc(p.ultima_conexion || '--')}</td>
      </tr>`;
  }).join('');
};

window.initRankingSection = function() {
  renderRankLadderBar();
  document.getElementById('ranking-search')?.addEventListener('input', () => { APP_STATE.rankingPage = 1; renderRanking(); });
  document.getElementById('ranking-role')?.addEventListener('change', () => { APP_STATE.rankingPage = 1; renderRanking(); });
  document.getElementById('ranking-sort')?.addEventListener('change', () => { APP_STATE.rankingPage = 1; renderRanking(); });
  document.querySelectorAll('.pager-btn[data-rsize]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sz = btn.getAttribute('data-rsize') || '50';
      APP_STATE.rankingPageSize = parseInt(sz, 10);
      APP_STATE.rankingPage = 1;
      document.querySelectorAll('.pager-btn[data-rsize]').forEach(b => b.classList.toggle('active', b.getAttribute('data-rsize') === sz));
      renderRanking();
    });
  });
  ['top', 'bot'].forEach(pos => {
    document.getElementById(`ranking-prev-${pos}`)?.addEventListener('click', () => {
      if (APP_STATE.rankingPage > 1) {
        APP_STATE.rankingPage--;
        renderRanking();
        if (pos === 'bot') document.getElementById('ranking-pager-top')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    document.getElementById(`ranking-next-${pos}`)?.addEventListener('click', () => {
      APP_STATE.rankingPage++;
      renderRanking();
      if (pos === 'bot') document.getElementById('ranking-pager-top')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });
  document.getElementById('btn-toggle-ladder')?.addEventListener('click', () => {
    document.getElementById('rank-ladder-bar')?.classList.toggle('open');
  });
  renderRanking();
};

// ---------- SECCIÓN: STATS ----------
window.renderStats = function() {
  const kpiBox = document.getElementById('stats-kpi-grid');
  if (!kpiBox) return;
  if (!DB.loaded) {
    kpiBox.innerHTML = '<div class="kpi-card"><span class="kpi-lbl">Cargando...</span><span class="kpi-val">--</span></div>';
    return;
  }

  const totalRaces = DB.races.length;
  const totalPilots = DB.pilots.length;
  const activeRacers = DB.pilots.filter(p => Number(p.carreras || 0) > 0).length;
  const totalVl = DB.pilots.reduce((s, p) => s + Number(p.total_limpias || 0), 0);
  const totalVs = DB.pilots.reduce((s, p) => s + Number(p.total_sucias || 0), 0);
  const avgSr = (totalVl + totalVs) > 0 ? ((totalVl / (totalVl + totalVs)) * 100).toFixed(1) : '100.0';
  const avgGrid = totalRaces > 0 ? (DB.races.reduce((s, r) => s + Number(r.num_starters || 0), 0) / totalRaces).toFixed(1) : '0';

  kpiBox.innerHTML = `
    <div class="kpi-card"><span class="kpi-lbl">Carreras Disputadas</span><span class="kpi-val">${totalRaces}</span><span class="kpi-sub">Parrilla media: ${avgGrid} pilotos</span></div>
    <div class="kpi-card"><span class="kpi-lbl">Pilotos Registrados</span><span class="kpi-val">${totalPilots}</span><span class="kpi-sub">${activeRacers} con carreras oficiales</span></div>
    <div class="kpi-card"><span class="kpi-lbl">SR Medio Comunidad</span><span class="kpi-val" style="color:#4ade80;">${avgSr}%</span><span class="kpi-sub">${totalVl} limpias / ${totalVl + totalVs} totales</span></div>
    <div class="kpi-card"><span class="kpi-lbl">Moderación Activa</span><span class="kpi-val" style="color:#fb923c;">${Object.keys(DB.penaltiesBySid).length}</span><span class="kpi-sub">Sanciones · ${DB.blacklistSet.size} en Lista Negra</span></div>`;

  const chronoRaces = [...DB.races].reverse().slice(-25);
  const ctx = document.getElementById('statsActivityChart');
  if (ctx && window.Chart) {
    if (APP_STATE.statsChartInstance) APP_STATE.statsChartInstance.destroy();
    APP_STATE.statsChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: chronoRaces.map(r => fmtTrackPretty(r.track_name).slice(0, 16)),
        datasets: [
          {
            label: 'Pilotos en parrilla',
            data: chronoRaces.map(r => Number(r.num_starters || getStageResults(r.race_uid, 'race1').length)),
            backgroundColor: 'rgba(168, 85, 247, 0.55)',
            borderColor: '#a855f7',
            borderWidth: 1.5,
            borderRadius: 6
          },
          {
            label: 'Llegaron a meta',
            data: chronoRaces.map(r => getStageResults(r.race_uid, 'race1').filter(x => String(x.state || '').toLowerCase() === 'finished').length),
            type: 'line',
            borderColor: '#00ffcc',
            backgroundColor: 'rgba(0, 255, 204, 0.12)',
            tension: 0.3,
            pointRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#cbd5e1', font: { family: 'Outfit', weight: '700' } } } },
        scales: {
          x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { beginAtZero: true, ticks: { color: '#94a3b8', stepSize: 2 }, grid: { color: 'rgba(255,255,255,0.06)' } }
        }
      }
    });
  }

  const mentionsBox = document.getElementById('stats-mentions-grid');
  if (mentionsBox) {
    const byPts = [...DB.pilots].sort((a, b) => (b.puntos_totales || 0) - (a.puntos_totales || 0))[0];
    const byWins = [...DB.pilots].sort((a, b) => (b.victorias || 0) - (a.victorias || 0))[0];
    const byPoles = [...DB.pilots].sort((a, b) => (b.poles || 0) - (a.poles || 0))[0];
    const byVrs = [...DB.pilots].sort((a, b) => (b.vueltas_rapidas || 0) - (a.vueltas_rapidas || 0))[0];
    const cleanest = [...DB.pilots]
      .filter(p => ((p.total_limpias || 0) + (p.total_sucias || 0)) >= 15)
      .sort((a, b) => (Number(b.sr || 0) - Number(a.sr || 0)) || ((b.total_limpias || 0) - (a.total_limpias || 0)))[0];

    const cards = [
      byPts && { tag: '🏆 Líder de Puntos', p: byPts, val: `${byPts.puntos_totales} pts en ${byPts.carreras} carreras` },
      byWins && (byWins.victorias > 0) && { tag: '🥇 Más Victorias', p: byWins, val: `${byWins.victorias} victoria(s) · ${byWins.podios} podios` },
      byPoles && (byPoles.poles > 0) && { tag: '⏱️ Rey de las Poles', p: byPoles, val: `${byPoles.poles} pole position(s)` },
      byVrs && (byVrs.vueltas_rapidas > 0) && { tag: '⚡ Vueltas Rápidas', p: byVrs, val: `${byVrs.vueltas_rapidas} vuelta(s) rápida(s)` },
      cleanest && { tag: '🛡️ Piloto Más Limpio', p: cleanest, val: `${Number(cleanest.sr).toFixed(1)}% SR (${cleanest.total_limpias} VL)` }
    ].filter(Boolean);

    mentionsBox.innerHTML = cards.map(c => `
      <div class="mention-box" onclick="openPilotProfile('${esc(c.p.steamid)}')">
        <div class="mention-tag">${c.tag}</div>
        <div class="mention-name">${esc(c.p.nombre)}</div>
        <div class="mention-val">${c.val}</div>
      </div>`).join('') || '<div style="color:#94a3b8;">Aún no hay suficientes datos.</div>';
  }

  const trackCount = {};
  const classCount = {};
  DB.races.forEach(r => {
    if (r.track_name) trackCount[r.track_name] = (trackCount[r.track_name] || 0) + 1;
    if (r.vehicle_class) classCount[r.vehicle_class] = (classCount[r.vehicle_class] || 0) + 1;
  });
  const renderBars = (elId, mapObj) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const arr = Object.entries(mapObj).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const maxV = arr[0]?.[1] || 1;
    el.innerHTML = arr.map(([name, cnt]) => `
      <div class="bar-row">
        <div class="bar-row-top">
          <span>${esc(fmtTrackPretty(name))}</span>
          <span style="color:var(--cyan);">${cnt} carrera(s)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((cnt / maxV) * 100)}%;"></div></div>
      </div>`).join('') || '<div style="color:#94a3b8;">Sin datos todavía.</div>';
  };
  renderBars('stats-top-tracks', trackCount);
  renderBars('stats-top-cars', classCount);
};

window.initStatsSection = function() {
  renderStats();
};

// ---------- SECCIÓN: PLANIFICACIÓN DE COMBOS ----------
window.renderCombosPlanificacion = function() {
  const grid = document.getElementById('combos-cards-grid');
  if (!grid) return;

  const list = APP_STATE.combosList;
  const total = list.length;
  const usedTotal = list.filter(c => c.isUsed).length;
  const pendTotal = total - usedTotal;

  const elAll = document.getElementById('ckpi-all');
  const elPen = document.getElementById('ckpi-pending');
  const elUse = document.getElementById('ckpi-used');
  if (elAll) elAll.textContent = `${total} COMBOS REGISTRADOS`;
  if (elPen) elPen.textContent = `${pendTotal} PENDIENTES`;
  if (elUse) elUse.textContent = `${usedTotal} CELEBRADOS`;

  if (!APP_STATE.combosSheetLoaded) return;

  const q = (document.getElementById('combos-search')?.value || '').trim().toLowerCase();
  const filtered = list.filter(c => {
    if (APP_STATE.combosFilter === 'pending' && c.isUsed) return false;
    if (APP_STATE.combosFilter === 'used' && !c.isUsed) return false;
    if (!q) return true;
    return `${c.track} ${fmtTrackPretty(c.track)} ${c.car} ${c.author}`.toLowerCase().includes(q);
  });

  const totalFiltered = filtered.length;
  const pageSize = APP_STATE.combosPageSize;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  if (APP_STATE.combosPage > totalPages) APP_STATE.combosPage = totalPages;
  if (APP_STATE.combosPage < 1) APP_STATE.combosPage = 1;

  const startIdx = (APP_STATE.combosPage - 1) * pageSize;
  const slice = filtered.slice(startIdx, startIdx + pageSize);
  const fromN = totalFiltered === 0 ? 0 : startIdx + 1;
  const toN = Math.min(startIdx + pageSize, totalFiltered);
  const infoTxt = `Página ${APP_STATE.combosPage} de ${totalPages} (${fromN}–${toN} de ${totalFiltered})`;

  ['top', 'bot'].forEach(pos => {
    const infoEl = document.getElementById(`combos-page-info-${pos}`);
    const prevBtn = document.getElementById(`combos-prev-${pos}`);
    const nextBtn = document.getElementById(`combos-next-${pos}`);
    if (infoEl) infoEl.textContent = infoTxt;
    if (prevBtn) prevBtn.disabled = APP_STATE.combosPage <= 1;
    if (nextBtn) nextBtn.disabled = APP_STATE.combosPage >= totalPages;
  });

  if (slice.length === 0) {
    grid.innerHTML = '<div class="glass-card section-card-pad" style="grid-column:1/-1;text-align:center;color:#94a3b8;">No se encontraron combos con ese filtro.</div>';
    return;
  }

  grid.innerHTML = slice.map(c => {
    const trkPretty = fmtTrackPretty(c.track);
    const trkCands = getTrackImgCandidates(c.track);
    const trkFbJson = esc(JSON.stringify(trkCands));
    const bgCands = getTrackBgCandidates(c.track);
    const bgFbJson = esc(JSON.stringify(bgCands));
    const carCands = getCarImgCandidates(c.car);
    const carFbJson = esc(JSON.stringify(carCands));
    const statusPill = c.isUsed
      ? `<span class="c-badge-used">🏆 USADO ${c.usedCount} ${c.usedCount === 1 ? 'VEZ' : 'VECES'}</span>`
      : `<span class="c-badge-pending">PENDIENTE</span>`;
    const lockPill = c.lockRemaining > 0
      ? `<span class="c-badge-lock" title="Bloqueado en el formulario: faltan ${c.lockRemaining} combos para liberarse">🔒 A ${c.lockRemaining} COMBOS</span>`
      : '';

    return `
      <div class="combo-item-card" onclick="openComboDetailModal(${c.idx})">
        <div class="combo-card-bg-wrap">
          ${bgCands.length ? `<img class="combo-card-bg-img" src="${bgCands[0]}" data-fallbacks="${bgFbJson}" data-fb-idx="0" alt="" loading="lazy" onerror="handleComboBgError(this)">` : ''}
        </div>
        <div class="combo-card-top">
          <div class="combo-card-left">
            <div class="combo-thumb-circle is-track" title="${esc(trkPretty)}">
              ${trkCands.length ? `<img src="${trkCands[0]}" data-fallbacks="${trkFbJson}" data-fb-idx="0" alt="${esc(trkPretty)}" loading="lazy" onerror="handleComboBgError(this)">` : ''}
            </div>
            <div class="combo-thumb-circle" title="${esc(c.car)}">
              ${carCands.length
                ? `<img src="${carCands[0]}" data-fallbacks="${carFbJson}" data-fb-idx="0" alt="${esc(c.car)}" loading="lazy" onerror="handleCarImgError(this)">`
                : `<span style="font-size:1.1rem;">🏎️</span>`}
            </div>
            <div class="combo-titles">
              <div class="combo-track-name" title="${esc(trkPretty)}">${esc(trkPretty)}</div>
              <div class="combo-car-name" title="${esc(c.car)}">${esc(c.car)}</div>
            </div>
          </div>
          <div class="combo-date-lbl">${esc(c.shortDate)}</div>
        </div>
        <div class="combo-card-foot">
          ${statusPill}
          <div class="c-badge-author">DE <span>${esc(c.author)}</span></div>
          ${lockPill}
        </div>
      </div>`;
  }).join('');
};

window.initCombosSection = function() {
  document.getElementById('btn-refresh-combos')?.addEventListener('click', () => loadCombosSheetOnce(true));
  document.querySelectorAll('.combo-kpi-pill[data-cfilter]').forEach(btn => {
    btn.addEventListener('click', () => {
      APP_STATE.combosFilter = btn.getAttribute('data-cfilter') || 'all';
      APP_STATE.combosPage = 1;
      document.querySelectorAll('.combo-kpi-pill[data-cfilter]').forEach(b => b.classList.toggle('active', b === btn));
      renderCombosPlanificacion();
    });
  });
  document.getElementById('combos-search')?.addEventListener('input', () => {
    APP_STATE.combosPage = 1;
    renderCombosPlanificacion();
  });
  document.querySelectorAll('.pager-btn[data-csize]').forEach(btn => {
    btn.addEventListener('click', () => {
      APP_STATE.combosPageSize = parseInt(btn.getAttribute('data-csize') || '25', 10);
      APP_STATE.combosPage = 1;
      document.querySelectorAll('.pager-btn[data-csize]').forEach(b => b.classList.toggle('active', b.getAttribute('data-csize') === String(APP_STATE.combosPageSize)));
      renderCombosPlanificacion();
    });
  });
  ['top', 'bot'].forEach(pos => {
    document.getElementById(`combos-prev-${pos}`)?.addEventListener('click', () => {
      if (APP_STATE.combosPage > 1) { APP_STATE.combosPage--; renderCombosPlanificacion(); }
    });
    document.getElementById(`combos-next-${pos}`)?.addEventListener('click', () => {
      APP_STATE.combosPage++; renderCombosPlanificacion();
    });
  });

  if (!APP_STATE.combosSheetLoaded) loadCombosSheetOnce(false);
  else renderCombosPlanificacion();
};
