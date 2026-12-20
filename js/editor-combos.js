// =========================================================================
// CONFIGURADOR DE COMBOS — UNES V2 (SIN BASE64 NI IFRAME)
// =========================================================================
(function () {
  let submitted = false;
  let carsData = [];
  let tracksData = [];
  let carNames = [];
  let trackNames = [];

  const EXCLUIDOS_CAT = ["Karts", "Rallycross", "Temporario", "Todoterreno"];
  const EXCLUIDOS_CLA = ["F-Dirt", "Kart125cc", "KartGX390", "KartRental", "KartShifter", "Kartcross", "STT", "SuperKart"];

  async function fetchRecentHistory(limit = 20) {
    try {
      const url = `${UNES_CONFIG.COMMUNITY_SHEETS_CSV}&cachebuster=${Date.now()}`;
      const response = await fetch(url);
      const csvText = await response.text();
      const rows = csvText.split('\n').map(row =>
        row.split(',').map(cell => cell.trim().replace(/^"(.*)"$/, '$1'))
      );
      const validRows = rows.slice(1).filter(r => r.length > 5 && r[3] && r[3] !== '');
      return validRows.reverse().slice(0, limit);
    } catch (e) {
      console.error("Error al obtener historial:", e);
      return [];
    }
  }

  function getTrackSolarMinutes(trackObj, dateStr) {
    let day = 15, month = 6, year = 2024;
    const parts = String(dateStr || '15/06/2024').split(/[\/\-]/).map(Number);
    if (parts.length === 3 && parts.every(n => !isNaN(n) && n > 0)) {
      if (parts[0] > 1000) { year = parts[0]; month = parts[1]; day = parts[2]; }
      else { day = parts[0]; month = parts[1]; year = parts[2]; }
    }
    const latNum = (trackObj && trackObj.LATITUD !== undefined && !isNaN(Number(trackObj.LATITUD)))
      ? Number(trackObj.LATITUD) : 40.0;

    const dateObj = new Date(Date.UTC(year, month - 1, day));
    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const dayOfYear = Math.floor((dateObj - startOfYear) / 86400000) + 1;

    const gamma = (2 * Math.PI / 365) * (dayOfYear - 1);
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
               - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
               - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);

    const latRad = (latNum * Math.PI) / 180;
    const zenithRad = (90.833 * Math.PI) / 180;
    const cosH = (Math.cos(zenithRad) - Math.sin(latRad) * Math.sin(decl)) / (Math.cos(latRad) * Math.cos(decl));

    if (cosH > 1) return { sunrise: 1440, sunset: 0 };
    if (cosH < -1) return { sunrise: 0, sunset: 1440 };

    const H = (Math.acos(cosH) * 180) / Math.PI;
    const hourAngle = H / 15.0;
    return {
      sunrise: Math.round((12.0 - hourAngle) * 60),
      sunset: Math.round((12.0 + hourAngle) * 60)
    };
  }

  function populateMulticlassSelects() {
    if (!carsData || carsData.length === 0) return;
    const classes = [...new Set(carsData.map(c => c.CLASE).filter(Boolean))].filter(c => !EXCLUIDOS_CLA.includes(c)).sort();
    ['inMc1', 'inMc2', 'inMc3'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const currentVal = sel.value;
      sel.innerHTML = '<option value="">Ninguna (-)</option>';
      classes.forEach(cls => {
        const opt = document.createElement('option');
        opt.value = opt.textContent = cls;
        sel.appendChild(opt);
      });
      sel.value = currentVal;
    });
  }

  window.toggleMulticlass = function() {
    const rivalEl = document.getElementById('inRival');
    const rivalVal = rivalEl ? rivalEl.value : '';
    const mcBlock = document.getElementById('multiclassBlock');
    if (rivalVal.includes('MultiClase') || rivalVal === 'Multiclase') {
      if (mcBlock) mcBlock.style.display = 'block';
    } else {
      if (mcBlock) mcBlock.style.display = 'none';
      ['inMc1', 'inMc2', 'inMc3'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
    }
  };

  window.randomizeMulticlass = function() {
    if (!carsData || carsData.length === 0) return;
    const classes = [...new Set(carsData.map(c => c.CLASE).filter(Boolean))].filter(c => !EXCLUIDOS_CLA.includes(c));
    const count = Math.floor(Math.random() * 3) + 1;
    const shuffled = [...classes].sort(() => 0.5 - Math.random());
    ['inMc1', 'inMc2', 'inMc3'].forEach((id, idx) => {
      const sel = document.getElementById(id);
      if (sel) sel.value = idx < count ? (shuffled[idx] || '') : '';
    });
    syncPreview();
  };

  window.randomizeForm = function(ev) {
    const form = document.getElementById('googleComboForm');
    if (!form) return;
    form.querySelectorAll('select').forEach(sel => {
      const options = Array.from(sel.options).filter(opt => opt.value !== '');
      if (options.length > 0) {
        sel.value = options[Math.floor(Math.random() * options.length)].value;
      }
    });
    const dateInput = document.getElementById('inDate');
    if (dateInput) {
      const randomDay = Math.floor(Math.random() * 28) + 1;
      const randomMonth = Math.floor(Math.random() * 12) + 1;
      dateInput.value = `${String(randomDay).padStart(2, '0')}/${String(randomMonth).padStart(2, '0')}/2024`;
    }
    syncPreview();
    const btn = ev && ev.currentTarget;
    if (btn && btn.classList.contains('recent-combos-btn')) {
      const originalText = btn.innerHTML;
      btn.innerHTML = '✨ ¡LISTO!';
      setTimeout(() => { btn.innerHTML = originalText; }, 1000);
    }
  };

  window.randomizeField = function(idOrName) {
    let el = document.getElementById(idOrName);
    if (!el) el = document.querySelector(`#googleComboForm [name="${idOrName}"]`);
    if (!el) return;
    if (el.tagName === 'SELECT') {
      const options = Array.from(el.options).filter(opt => opt.value !== '');
      if (options.length > 0) {
        el.value = options[Math.floor(Math.random() * options.length)].value;
      }
    } else if (idOrName === 'inDate') {
      const randomDay = Math.floor(Math.random() * 28) + 1;
      const randomMonth = Math.floor(Math.random() * 12) + 1;
      el.value = `${String(randomDay).padStart(2, '0')}/${String(randomMonth).padStart(2, '0')}/2024`;
    }
    syncPreview();
  };

  function computeNightAndSolar(track, dateStr, hourInt, timeXVal) {
    const timeToMinutes = (t) => {
      if (!t) return 0;
      const parts = t.split(':');
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
    };
    const getMultiplier = (val) => {
      if (!val || val === 'Apagado' || val === '0x') return 0;
      if (val === 'Tiempo Real' || val === '1x') return 1;
      const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
      return isNaN(num) ? 1 : num;
    };
    const getSeasonSuffix = (month) => {
      if (month === 12 || month === 1 || month === 2) return 'INVIERNO';
      if (month >= 3 && month <= 5) return 'PRIMAVERA';
      if (month >= 6 && month <= 8) return 'VERANO';
      return 'OTONO';
    };

    const month = parseInt((dateStr || '15/06/2024').split('/')[1], 10) || 6;
    const season = getSeasonSuffix(month);
    const trackObj = tracksData.find(t => t.CIRCUITO === track);
    let sunrise = 6 * 60;
    let sunset = 20 * 60;

    if (trackObj && trackObj.LATITUD !== undefined) {
      const sol = getTrackSolarMinutes(trackObj, dateStr);
      sunrise = sol.sunrise;
      sunset = sol.sunset;
    } else if (trackObj && trackObj['AMANECER_' + season]) {
      sunrise = timeToMinutes(trackObj['AMANECER_' + season]);
      sunset = timeToMinutes(trackObj['ANOCHECER_' + season]);
    }

    const startMinutes = hourInt * 60;
    const timeX = getMultiplier(timeXVal);
    const virtualMinutes = 10 * (timeX || 1);
    const endMinutesDay = (startMinutes + virtualMinutes) % 1440;

    let isNight = false;
    if (virtualMinutes >= 1440) isNight = true;
    else if (startMinutes <= endMinutesDay) {
      if (startMinutes < sunrise || endMinutesDay > sunset) isNight = true;
    } else {
      isNight = true;
    }

    return { trackObj, startMinutes, virtualMinutes, endMinutesDay, isNight };
  }

  window.syncPreview = function() {
    if (!document.getElementById('googleComboForm')) return;
    toggleMulticlass();

    const w1 = document.getElementById('w1');
    const w2 = document.getElementById('w2');
    const w3 = document.getElementById('w3');
    const w4 = document.getElementById('w4');

    if (w1.value === 'Clima real') {
      w2.value = w3.value = w4.value = '';
      w2.disabled = w3.disabled = w4.disabled = true;
      w2.style.opacity = w3.style.opacity = w4.style.opacity = '0.5';
    } else {
      w2.disabled = w3.disabled = w4.disabled = false;
      w2.style.opacity = w3.style.opacity = w4.style.opacity = '1';
    }

    const author = document.getElementById('inAuthor').value || '';
    const track = document.getElementById('inTrack').value;
    const car = document.getElementById('inCar').value;
    const hourValue = document.getElementById('inHour').value || '14';
    const hourInt = parseInt(hourValue, 10);
    const dateStr = document.getElementById('inDate').value || '15/06/2024';
    const timeXVal = document.getElementById('inTimeX').value;

    const { trackObj, startMinutes, virtualMinutes, endMinutesDay, isNight } =
      computeNightAndSolar(track, dateStr, hourInt, timeXVal);

    const formatTime = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
    const carObj = carsData.find(c => c.AUTO === car);
    const hasLights = carObj ? carObj.LUCES === 'SI' : true;

    document.getElementById('pvAuthor').textContent = author ? 'por ' + author.toUpperCase() : '';
    document.getElementById('pvTrackName').textContent = track || 'SELECCIONA CIRCUITO';
    document.getElementById('pvCarName').textContent = car || 'SELECCIONA AUTO';
    document.getElementById('pvRival').textContent = document.getElementById('inRival').value.toUpperCase();
    document.getElementById('pvSetup').textContent = document.getElementById('inSetup').value.toUpperCase();
    document.getElementById('pvDate').textContent = dateStr;
    document.getElementById('pvTimeX').textContent = `(${timeXVal || 'Apagado'})`;
    document.getElementById('pvWeatherX').textContent = document.getElementById('inWeatherX').value;
    document.getElementById('pvTimeStart').textContent = formatTime(startMinutes);
    document.getElementById('pvTimeEnd').textContent = formatTime(endMinutesDay);

    let durTxt = '';
    if (virtualMinutes >= 60) {
      const h = Math.floor(virtualMinutes / 60);
      const m = virtualMinutes % 60;
      durTxt = h + 'h' + (m > 0 ? ' ' + m + 'm' : '');
    } else {
      durTxt = virtualMinutes + 'm';
    }
    document.getElementById('pvVirtualDur').textContent = durTxt;

    const weatherSlots = document.getElementById('pvWeatherSlots');
    weatherSlots.innerHTML = '';
    const weatherBaseUrl = `${UNES_CONFIG.IMG_CDN}/climas/`;
    for (let i = 1; i <= 4; i++) {
      const val = document.getElementById('w' + i).value;
      if (!val) continue;
      const img = document.createElement('img');
      img.src = `${weatherBaseUrl}${encodeURIComponent(val)}.png`;
      img.onerror = function() {
        const low = val.toLowerCase();
        if (!this.src.includes(encodeURIComponent(low))) {
          this.src = `${weatherBaseUrl}${encodeURIComponent(low)}.png`;
          this.onerror = function() {
            const und = val.replace(/ /g, '_');
            if (!this.src.includes(encodeURIComponent(und))) {
              this.src = `${weatherBaseUrl}${encodeURIComponent(und)}.png`;
              this.onerror = function() {
                this.src = `${weatherBaseUrl}${encodeURIComponent(und.toLowerCase())}.png`;
                this.onerror = null;
              };
            }
          };
        }
      };
      weatherSlots.appendChild(img);
    }

    const header = document.getElementById('pvHeader');
    const mapImgEl = document.getElementById('pvMap');
    const mapContainer = document.getElementById('pvMapContainer');
    const variantsDiv = document.getElementById('pvTrackVariants');
    const trackWarning = document.getElementById('pvTrackWarning');

    if (track) {
      const trackUnderscores = track.replace(/ /g, '_');
      const trackSpaces = track.replace(/_/g, ' ');
      const baseTrack = trackUnderscores.split('_')[0];

      header.style.backgroundImage = '';
      const bgCandidates = [
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackUnderscores)}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackUnderscores)}.jpg`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackSpaces)}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackSpaces)}.jpg`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(baseTrack)}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(baseTrack)}.jpg`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackUnderscores.toLowerCase())}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitoA/${encodeURIComponent(trackUnderscores.toLowerCase())}.jpg`
      ];

      let bgIdx = 0;
      const loadNextBg = () => {
        if (bgIdx >= bgCandidates.length) return;
        const url = bgCandidates[bgIdx++];
        const testImg = new Image();
        testImg.onload = () => {
          if (document.getElementById('inTrack')?.value === track) {
            header.style.backgroundImage = `url("${url}")`;
          }
        };
        testImg.onerror = loadNextBg;
        testImg.src = url;
      };
      loadNextBg();

      const mapCandidates = [
        `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(trackUnderscores)}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(trackSpaces)}.png`,
        `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(baseTrack)}.png`,
        `${UNES_CONFIG.SERRANO_IMG_CDN}/tracks/${encodeURIComponent(trackUnderscores)}.png`
      ];
      let mapIdx = 0;
      const loadNextMap = () => {
        if (mapIdx >= mapCandidates.length) {
          mapContainer.style.display = 'none';
          return;
        }
        const url = mapCandidates[mapIdx++];
        const mTester = new Image();
        mTester.onload = () => {
          if (document.getElementById('inTrack')?.value === track) {
            mapImgEl.src = url;
            mapContainer.style.display = 'flex';
          }
        };
        mTester.onerror = loadNextMap;
        mTester.src = url;
      };
      loadNextMap();

      const baseName = track.split('_')[0];
      const variants = trackNames.filter(t => t.startsWith(baseName) && t !== track);
      if (variants.length > 0) {
        variantsDiv.innerHTML = '';
        variants.forEach(v => {
          const thumb = document.createElement('div');
          thumb.className = 'track-variant-thumb';
          thumb.title = v.replace(/_/g, ' ');
          const vUrl = `${UNES_CONFIG.IMG_CDN}/circuitos/${encodeURIComponent(v)}.png`;
          thumb.style.backgroundImage = `url("${vUrl}")`;
          thumb.onclick = () => {
            document.getElementById('inTrack').value = v;
            syncPreview();
          };
          variantsDiv.appendChild(thumb);
        });
        variantsDiv.style.display = 'flex';
      } else {
        variantsDiv.style.display = 'none';
      }

      const currentBoxes = trackObj ? (trackObj.BOX ?? trackObj.BOXES ?? 32) : 32;
      if (currentBoxes < 26) {
        trackWarning.style.display = 'block';
        trackWarning.innerHTML = `POCO ESPACIO<br><span style="font-size:0.8rem; opacity:0.8;">(${currentBoxes} BOXES)</span>`;
      } else {
        trackWarning.style.display = 'none';
      }
    } else {
      header.style.backgroundImage = '';
      mapContainer.style.display = 'none';
      variantsDiv.style.display = 'none';
      trackWarning.style.display = 'none';
    }

    const carEl = document.getElementById('pvCarImg');
    const lightDiv = document.getElementById('pvLights');
    const warningText = document.getElementById('pvLightsWarning');
    const classCarsDiv = document.getElementById('pvClassCars');

    if (car) {
      const encodedCar = encodeURIComponent(car);
      const carImgUrl = `${UNES_CONFIG.IMG_CDN}/cars/${encodedCar}.png`;
      carEl.style.backgroundImage = `url("${carImgUrl}")`;

      const carTester = new Image();
      carTester.src = carImgUrl;
      carTester.onerror = () => {
        const slashToUnderscore = car.replace(/\//g, '_');
        const urlSlash = `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(slashToUnderscore)}.png`;
        carEl.style.backgroundImage = `url("${urlSlash}")`;
        const carTesterSlash = new Image();
        carTesterSlash.src = urlSlash;
        carTesterSlash.onerror = () => {
          const urlUpper = `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(slashToUnderscore.toUpperCase())}.png`;
          carEl.style.backgroundImage = `url("${urlUpper}")`;
          const carTesterUpper = new Image();
          carTesterUpper.src = urlUpper;
          carTesterUpper.onerror = () => {
            const url4 = `${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(slashToUnderscore.replace(/Evo/g, 'EVO'))}.png`;
            carEl.style.backgroundImage = `url("${url4}")`;
            const carTester4 = new Image();
            carTester4.src = url4;
            carTester4.onerror = () => {
              carEl.style.backgroundImage = `url("${UNES_CONFIG.IMG_CDN}/cars/${encodeURIComponent(slashToUnderscore)}.jpg")`;
            };
          };
        };
      };

      const lightIcon = hasLights
        ? `${UNES_CONFIG.IMG_CDN}/con_luz.png`
        : `${UNES_CONFIG.IMG_CDN}/sin_luz.png`;
      lightDiv.style.backgroundImage = `url("${lightIcon}")`;
      if (!hasLights && isNight) {
        lightDiv.classList.add('lights-warning');
        warningText.style.display = 'block';
        lightDiv.title = '⚠️ ATENCIÓN: El coche no tiene luces y es de noche. Ajusta el horario.';
      } else {
        lightDiv.classList.remove('lights-warning');
        warningText.style.display = 'none';
        lightDiv.title = hasLights ? 'Coche con luces' : 'Coche sin luces (día)';
      }

      const rivalType = document.getElementById('inRival').value;
      if (rivalType === 'Misma Clase') {
        if (!carsData || carsData.length === 0) {
          classCarsDiv.innerHTML = '<div style="font-size:0.65rem; color:#666; padding:5px; width:100%; text-align:center;">⏳ Cargando base de datos de clases...</div>';
          classCarsDiv.style.display = 'flex';
        } else if (carObj) {
          const sameClass = carsData.filter(c => c.CLASE === carObj.CLASE && c.AUTO !== car);
          classCarsDiv.innerHTML = '';
          if (sameClass.length > 0) {
            sameClass.forEach(other => {
              const thumb = document.createElement('div');
              thumb.className = 'class-car-thumb';
              thumb.title = other.AUTO;
              const encodedOther = encodeURIComponent(other.AUTO.replace(/\//g, '_'));
              const imgUrl = `${UNES_CONFIG.IMG_CDN}/cars/${encodedOther}.png`;
              thumb.style.backgroundImage = `url("${imgUrl}")`;
              thumb.onclick = () => {
                document.getElementById('inCar').value = other.AUTO;
                syncPreview();
              };
              const imgTest = new Image();
              imgTest.src = imgUrl;
              imgTest.onerror = () => {
                thumb.style.backgroundImage = `url("${UNES_CONFIG.IMG_CDN}/cars/${encodedOther}.jpg")`;
              };
              classCarsDiv.appendChild(thumb);
            });
            classCarsDiv.style.display = 'flex';
          } else {
            classCarsDiv.innerHTML = '<div style="font-size:0.65rem; color:#666; padding:5px; width:100%; text-align:center;">No hay más coches en esta clase.</div>';
            classCarsDiv.style.display = 'flex';
          }
        } else {
          classCarsDiv.style.display = 'none';
        }
      } else if (rivalType.includes('MultiClase') || rivalType === 'Multiclase') {
        classCarsDiv.innerHTML = '';
        const selected = [document.getElementById('inMc1').value, document.getElementById('inMc2').value, document.getElementById('inMc3').value].filter(v => v !== '');
        if (selected.length > 0) {
          selected.forEach(cls => {
            const tag = document.createElement('span');
            tag.style.cssText = 'font-size:0.65rem; background:rgba(255,204,0,0.15); color:var(--primary); border:1px solid rgba(255,204,0,0.3); padding:2px 6px; border-radius:4px; margin:2px;';
            tag.textContent = `+ ${cls}`;
            classCarsDiv.appendChild(tag);
          });
          classCarsDiv.style.display = 'flex';
          classCarsDiv.style.flexWrap = 'wrap';
        } else {
          classCarsDiv.innerHTML = '<div style="font-size:0.65rem; color:#aaa; padding:5px; width:100%; text-align:center;">Elige hasta 3 clases secundarias abajo.</div>';
          classCarsDiv.style.display = 'flex';
        }
      } else {
        classCarsDiv.style.display = 'none';
      }
    } else {
      carEl.style.backgroundImage = '';
      lightDiv.style.backgroundImage = '';
      lightDiv.classList.remove('lights-warning');
      warningText.style.display = 'none';
      classCarsDiv.style.display = 'none';
    }

    const updateBadge = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      const parent = el.parentElement;
      let fullVal = (val || '').toUpperCase().trim();
      if (fullVal === '') fullVal = 'POR DEFECTO';
      parent.title = fullVal;

      let v = fullVal;
      if (v === 'SIN CONSUMO' || v === 'APAGADO') v = 'OFF';
      if (v === 'PROGRESIVO') v = 'PROG';
      if (v === 'MOJADO') v = 'MOJA';
      if (v === 'HUMEDO' || v === 'HÚMEDO') v = 'HUME';
      if (v === 'LIMPIO') v = 'LIMP';
      if (v === 'RENDIMIENTO') v = 'REND';
      if (v === 'VISUAL') v = 'VISU';
      if (v === 'MÁXIMO') v = 'MAXI';
      if (v.length > 4) v = v.substring(0, 4);
      el.textContent = v;

      let color = '#50505a';
      if (['REAL', 'ALTO', 'X2', 'X3', 'X4', 'X5', 'TODO', 'MAXI'].includes(v)) color = '#ff3333';
      if (['MEDI', 'PROG', 'HUME', 'MOJA', 'REND'].includes(v)) color = '#ffcc00';
      if (['LIMP', 'BAJO', 'OFF', 'VISU', 'LIGE'].includes(v)) color = '#00ff66';
      el.style.borderColor = color;
      el.style.color = color;
    };

    updateBadge('bgTires', document.getElementById('inTires').value);
    updateBadge('bgFuel', document.getElementById('inFuel').value);
    updateBadge('bgGrip', document.getElementById('inGrip').value);
    updateBadge('bgDamage', document.getElementById('inDamageScale').value);
  };

  window.handleSubmit = function() {
    const car = document.getElementById('inCar').value;
    const track = document.getElementById('inTrack').value;
    const hourValue = document.getElementById('inHour').value || '14';
    const hourInt = parseInt(hourValue, 10);
    const dateStr = document.getElementById('inDate').value || '15/06/2024';
    const timeXVal = document.getElementById('inTimeX').value;

    const { trackObj, isNight } = computeNightAndSolar(track, dateStr, hourInt, timeXVal);
    const carObj = carsData.find(c => c.AUTO === car);
    const hasLights = carObj ? carObj.LUCES === 'SI' : true;
    const boxes = trackObj ? (trackObj.BOX ?? trackObj.BOXES ?? 32) : 32;

    if (!hasLights && isNight) {
      alert('⚠️ ENVÍO BLOQUEADO: El coche elegido no tiene luces y el horario es nocturno (o termina de noche). Por favor, cambia la hora, reduce el progreso de tiempo o elige otro coche.');
      return false;
    }
    if (boxes < 26) {
      alert(`⚠️ ENVÍO BLOQUEADO: El circuito elegido solo tiene ${boxes} boxes y se requieren mínimo 26. Por favor, elige otra variante o circuito.`);
      return false;
    }

    submitted = true;
    const btn = document.getElementById('btnSubmit');
    btn.disabled = true;
    btn.innerHTML = '🚀 ENVIANDO...';

    const form = document.getElementById('googleComboForm');
    const dateInput = document.getElementById('inDate');
    if (dateInput && dateInput.value.includes('/')) {
      const parts = dateInput.value.split('/');
      if (parts.length === 3) {
        const day = parts[0].trim().padStart(2, '0');
        const month = parts[1].trim().padStart(2, '0');
        const year = parts[2].trim();
        dateInput.removeAttribute('name');
        document.querySelectorAll('.temp-date-fix').forEach(el => el.remove());
        [
          ['entry.506982970_day', day],
          ['entry.506982970_month', month],
          ['entry.506982970_year', year]
        ].forEach(([name, val]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = name;
          input.value = val;
          input.className = 'temp-date-fix';
          form.appendChild(input);
        });
      }
    }

    setTimeout(() => {
      if (submitted && document.getElementById('googleComboForm')?.style.display !== 'none') {
        showSuccess();
      }
    }, 5000);
    return true;
  };

  window.handleIframeLoad = function() {
    if (submitted) showSuccess();
  };

  function showSuccess() {
    const form = document.getElementById('googleComboForm');
    if (!form) return;
    form.style.display = 'none';
    const topAct = document.getElementById('topActionButtons');
    const rec = document.getElementById('recentPanel');
    const topRow = form.querySelector('.top-row');
    if (topAct) topAct.style.display = 'none';
    if (rec) rec.style.display = 'none';
    if (topRow) topRow.style.display = 'none';
    document.getElementById('successView').style.display = 'block';
    document.getElementById('unes-combo-custom-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      const today = new Date().toISOString().split('T')[0];
      const stats = JSON.parse(localStorage.getItem('combo_submissions') || '{"date":"","count":0}');
      if (stats.date === today) stats.count++;
      else { stats.date = today; stats.count = 1; }
      localStorage.setItem('combo_submissions', JSON.stringify(stats));
    } catch {}
  }

  window.toggleRecent = async function() {
    const panel = document.getElementById('recentPanel');
    if (!panel) return;
    if (panel.style.display === 'block') {
      panel.style.display = 'none';
      return;
    }
    panel.style.display = 'block';
    panel.innerHTML = '<p style="text-align:center; color:#8c8c9b; font-size:0.9em;">🔍 Consultando servidor...</p>';

    const last5 = await fetchRecentHistory(5);
    if (last5.length === 0) {
      panel.innerHTML = '<p style="text-align:center; color:#8c8c9b;">No hay combos registrados aún o error de conexión.</p>';
      return;
    }
    panel.innerHTML = '<h4 style="margin:0 0 15px 0; color:#8c8c9b; font-size:0.75rem; text-transform:uppercase; letter-spacing:2px; font-weight:900;">HISTORIAL RECIENTE</h4>';
    last5.forEach(row => {
      const timestamp = row[0] || '';
      const user = row[2] || 'Piloto';
      const track = (row[3] || '???').replace(/_/g, ' ');
      const car = row[5] || '???';
      const dateParts = timestamp.split(' ');
      const shortDate = dateParts.length > 1 ? `${dateParts[0].substring(0, 5)} ${dateParts[1].substring(0, 5)}` : '';
      const item = document.createElement('div');
      item.className = 'recent-item';
      item.innerHTML = `
        <span class="track">${esc(track)}</span>
        <span class="sep">—</span>
        <span class="car">${esc(car)}</span>
        <span class="sep">—</span>
        <span class="user">por ${esc(user.toUpperCase())}</span>
        <span class="date">${esc(shortDate)}</span>`;
      panel.appendChild(item);
    });
  };

  window.resetComboForm = function() {
    submitted = false;
    const btn = document.getElementById('btnSubmit');
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '📩 ENVIAR COMBO AL SERVIDOR';
    }
    document.querySelectorAll('.temp-date-fix').forEach(el => el.remove());
    initComboEditor(new URLSearchParams(window.location.search));
  };

  window.initComboEditor = async function(params) {
    submitted = false;
    const form = document.getElementById('googleComboForm');
    if (!form) return;

    document.getElementById('topActionButtons').style.display = 'flex';
    form.style.display = 'block';
    const topRow = form.querySelector('.top-row');
    if (topRow) topRow.style.display = 'flex';
    document.getElementById('successView').style.display = 'none';
    document.getElementById('inDate').name = 'entry.506982970';
    form.reset();

    const carSel = document.getElementById('inCar');
    const trackSel = document.getElementById('inTrack');
    carSel.innerHTML = '<option value="">⏳ Consultando historial...</option>';
    trackSel.innerHTML = '<option value="">⏳ Consultando historial...</option>';

    const blockLimit = UNES_CONFIG.COMBOS_COOLDOWN_LIMIT;
    const recentHistory = await fetchRecentHistory(blockLimit);
    const blockedTracks = new Set(recentHistory.map(r => r[3]));
    const blockedCars = new Set(recentHistory.map(r => r[5]));

    if (carsData.length === 0 || tracksData.length === 0) {
      try {
        const [carsRes, tracksRes] = await Promise.all([
          fetch(`${UNES_CONFIG.SERRANO_DATA_CDN}/autos.json`),
          fetch(`${UNES_CONFIG.SERRANO_DATA_CDN}/circuitos.json`)
        ]);
        carsData = await carsRes.json();
        tracksData = await tracksRes.json();
        carNames = [...new Set(carsData.map(c => c.AUTO))].sort();
        trackNames = [...new Set(tracksData.map(t => t.CIRCUITO))].sort();
      } catch (e) {
        console.warn('No se pudo obtener la base de datos de autos/circuitos.', e);
      }
    }

    const filterFn = (name, isTrack) => {
      if (isTrack) {
        if (blockedTracks.has(name)) return false;
        const tInfo = tracksData.find(t => t.CIRCUITO === name);
        if (tInfo && EXCLUIDOS_CAT.includes(tInfo.CATEGORIA)) return false;
      } else {
        if (blockedCars.has(name)) return false;
        const cInfo = carsData.find(c => c.AUTO === name);
        if (cInfo && EXCLUIDOS_CLA.includes(cInfo.CLASE)) return false;
      }
      const n = name.toUpperCase();
      if (n.includes('RX') || n.includes('KART') || n.includes('KARTING') || n.includes('SUPERKART')) return false;
      return true;
    };

    carSel.innerHTML = '<option value="">Selecciona un auto...</option>';
    const availableCars = carNames.filter(c => filterFn(c, false));
    availableCars.forEach(c => {
      const opt = document.createElement('option');
      opt.value = opt.textContent = c;
      carSel.appendChild(opt);
    });

    trackSel.innerHTML = '<option value="">Selecciona un circuito...</option>';
    const availableTracks = trackNames.filter(t => filterFn(t, true));
    availableTracks.forEach(t => {
      const opt = document.createElement('option');
      opt.value = opt.textContent = t;
      trackSel.appendChild(opt);
    });

    if (document.getElementById('carCount')) document.getElementById('carCount').innerText = `${availableCars.length} disponibles`;
    if (document.getElementById('trackCount')) document.getElementById('trackCount').innerText = `${availableTracks.length} disponibles`;

    const blockedInfo = document.getElementById('blockedInfo');
    if (blockedInfo) {
      document.getElementById('blockedNumber').innerText = blockLimit;
      blockedInfo.style.opacity = '1';
    }
    populateMulticlassSelects();

    try {
      const sp = params || new URLSearchParams(window.location.search);
      const targetTrack = sp.get('track');
      const targetCar = sp.get('car');
      if (targetTrack) {
        const normTarget = targetTrack.toLowerCase().replace(/_/g, ' ').replace(/[^a-z0-9]/g, '');
        const foundTrack = Array.from(trackSel.options).find(opt => {
          const n = opt.value.toLowerCase().replace(/_/g, ' ').replace(/[^a-z0-9]/g, '');
          return n === normTarget || n.includes(normTarget);
        });
        if (foundTrack) trackSel.value = foundTrack.value;
      }
      if (targetCar) {
        const normTarget = targetCar.toLowerCase().replace(/_/g, ' ').replace(/[^a-z0-9]/g, '');
        const foundCar = Array.from(carSel.options).find(opt => {
          const n = opt.value.toLowerCase().replace(/_/g, ' ').replace(/[^a-z0-9]/g, '');
          return n === normTarget || n.includes(normTarget);
        });
        if (foundCar) carSel.value = foundCar.value;
      }
    } catch {}

    syncPreview();
  };
})();
