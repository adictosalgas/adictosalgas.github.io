// =========================================================================
// ENRUTADOR SHELL EN L INVERTIDA (ENLACES REALES <a href="?p=...">) — UNES V2
// =========================================================================
(function () {
  const ROUTES = {
    'inicio': {
      file: 'secciones/inicio.html',
      title: 'Inicio · UNES Adictos al Gas',
      label: 'Inicio',
      init: (p) => initInicioSection(p)
    },
    'carreras': {
      file: 'secciones/carreras.html',
      title: 'Carreras · UNES Adictos al Gas',
      label: 'Carreras',
      init: (p) => initCarrerasSection(p)
    },
    'clasificacion': {
      file: 'secciones/clasificacion.html',
      title: 'Clasificación · UNES Adictos al Gas',
      label: 'Clasificación',
      init: (p) => initClasificacionSection(p)
    },
    'records': {
      file: 'secciones/records.html',
      title: 'Récords · UNES Adictos al Gas',
      label: 'Récords',
      init: (p) => initRecordsSection(p)
    },
    'ranking': {
      file: 'secciones/ranking.html',
      title: 'Ranking · UNES Adictos al Gas',
      label: 'Ranking',
      init: (p) => initRankingSection(p)
    },
    'stats': {
      file: 'secciones/stats.html',
      title: 'Estadísticas · UNES Adictos al Gas',
      label: 'Stats',
      init: (p) => initStatsSection(p)
    },
    'combos': {
      file: 'secciones/combos.html',
      title: 'Planificación de Combos · UNES Adictos al Gas',
      label: 'Planificación de Combos',
      init: (p) => initCombosSection(p)
    },
    'editor-combos': {
      file: 'secciones/editor-combos.html',
      title: 'Configurar Combo · UNES Adictos al Gas',
      label: 'Configurar Combo',
      init: (p) => initComboEditor(p)
    },
    'contacto': {
      file: 'secciones/contacto.html',
      title: 'Contacto · UNES Adictos al Gas',
      label: 'Contacto',
      init: (p) => initContactoSection(p)
    },
    'podio3d': {
      file: 'secciones/podio3d.html',
      title: 'Podio 3D · UNES Adictos al Gas',
      label: 'Podium 3D',
      init: null
    },
    'psicotecnico': {
      file: 'secciones/psicotecnico.html',
      title: 'Psicotécnico DGT · UNES Adictos al Gas',
      label: 'Psicotécnico',
      init: (p) => {
        const sid = p && p.get('steamid');
        const frame = document.getElementById('psico-iframe');
        if (sid && frame) frame.src = `psicotecnico.html?embed=1&steamid=${encodeURIComponent(sid)}`;
      }
    },
    'app': {
      file: 'secciones/app.html',
      title: 'Nuestra App · UNES Adictos al Gas',
      label: 'Nuestra App',
      init: null
    }
  };

  const SECTION_CACHE = new Map();
  let activeRoute = 'inicio';
  let activeParams = new URLSearchParams();
  let navSeq = 0;

  function resolveRouteFromUrl(searchStr) {
    const params = new URLSearchParams(searchStr || window.location.search);
    let p = params.get('p');

    // Compatibilidad con enlaces antiguos (?tab=combos&cmode=config)
    if (!p) {
      const legacyTab = params.get('tab');
      const cmode = params.get('cmode');
      if (legacyTab === 'combos' && cmode === 'config') p = 'editor-combos';
      else if (legacyTab && ROUTES[legacyTab]) p = legacyTab;
    }

    if (!p || !ROUTES[p]) p = 'inicio';
    return { routeKey: p, params };
  }

  function updateActiveNavLinks(routeKey, params) {
    const mode = params ? params.get('mode') : null;
    document.querySelectorAll('.v2-nav-link[data-nav]').forEach(a => {
      const target = a.getAttribute('data-nav');
      const targetMode = a.getAttribute('data-mode');
      let isActive = false;
      if (routeKey === 'clasificacion') {
        if (target === 'clasificacion') {
          isActive = (mode === 'salon') ? (targetMode === 'salon') : (!targetMode);
        }
      } else {
        isActive = (target === routeKey);
      }
      a.classList.toggle('active', isActive);
    });
  }

  window.updateSubModeUrl = function(routeKey, extraParams) {
    const u = new URL(window.location.href);
    u.searchParams.set('p', routeKey);
    u.searchParams.delete('tab');
    u.searchParams.delete('cmode');
    u.searchParams.delete('mode');
    if (extraParams) {
      Object.entries(extraParams).forEach(([k, v]) => {
        if (v) u.searchParams.set(k, v);
      });
    }
    history.replaceState({ p: routeKey }, '', u.toString());
    activeParams = u.searchParams;
    updateActiveNavLinks(routeKey, activeParams);
    const crumb = document.getElementById('v2-current-title');
    if (crumb) {
      crumb.textContent = (routeKey === 'clasificacion' && u.searchParams.get('mode') === 'salon')
        ? 'Salón de Podios'
        : ROUTES[routeKey].label;
    }
  };

  window.closeMobileNav = function() {
    document.getElementById('v2-left-nav')?.classList.remove('open');
    document.getElementById('v2-nav-backdrop')?.classList.remove('open');
  };

  window.openMobileNav = function() {
    document.getElementById('v2-left-nav')?.classList.add('open');
    document.getElementById('v2-nav-backdrop')?.classList.add('open');
  };

  async function loadSectionHtml(file) {
    if (SECTION_CACHE.has(file)) return SECTION_CACHE.get(file);
    const res = await fetch(file);
    if (!res.ok) throw new Error(`HTTP ${res.status} cargando ${file}`);
    const html = await res.text();
    SECTION_CACHE.set(file, html);
    return html;
  }

  window.navigateTo = async function(hrefOrRoute, pushHistory = true) {
    let targetSearch = '';
    if (hrefOrRoute.includes('?')) {
      targetSearch = hrefOrRoute.slice(hrefOrRoute.indexOf('?'));
    } else if (ROUTES[hrefOrRoute]) {
      targetSearch = `?p=${encodeURIComponent(hrefOrRoute)}`;
    } else {
      targetSearch = window.location.search;
    }

    const { routeKey, params } = resolveRouteFromUrl(targetSearch);
    const cfg = ROUTES[routeKey];
    const seq = ++navSeq;

    activeRoute = routeKey;
    activeParams = params;

    if (pushHistory) {
      const targetUrl = new URL(window.location.href);
      targetUrl.search = targetSearch;
      history.pushState({ p: routeKey }, '', targetUrl.toString());
    }

    document.title = (routeKey === 'clasificacion' && params.get('mode') === 'salon')
      ? 'Salón de Podios · UNES Adictos al Gas'
      : cfg.title;

    const crumb = document.getElementById('v2-current-title');
    if (crumb) {
      crumb.textContent = (routeKey === 'clasificacion' && params.get('mode') === 'salon')
        ? 'Salón de Podios'
        : cfg.label;
    }

    updateActiveNavLinks(routeKey, params);
    closeMobileNav();

    const host = document.getElementById('v2-section-host');
    if (!host) return;

    if (!SECTION_CACHE.has(cfg.file)) {
      host.innerHTML = `<div class="unes-loader"><div class="unes-spinner"></div><div>Cargando ${esc(cfg.label)}...</div></div>`;
    }

    try {
      const html = await loadSectionHtml(cfg.file);
      if (seq !== navSeq) return;
      host.innerHTML = html;
      if (typeof cfg.init === 'function') {
        await cfg.init(params);
      }
      if (window.lucide) lucide.createIcons();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (seq !== navSeq) return;
      console.error('Error navegando a sección:', err);
      const localTip = location.protocol === 'file:'
        ? '<br><span style="color:#fbbf24;font-size:0.84rem;">Estás abriendo el HTML con <code>file://</code>; para cargar las subpáginas en local abre la carpeta con un servidor HTTP (o súbelo a GitHub Pages).</span>'
        : '';
      host.innerHTML = `<div class="glass-card section-card-pad" style="text-align:center;color:#fca5a5;">No se pudo cargar esta sección (${esc(err.message)}).${localTip}</div>`;
    }
  };

  window.onDataReadyRenderActiveSection = function() {
    const cfg = ROUTES[activeRoute];
    if (cfg && typeof cfg.init === 'function') {
      cfg.init(activeParams);
    }
  };

  function adjustLocalPreviewLinks() {
    if (location.pathname.includes('/web_v2/')) {
      document.querySelectorAll('a[data-root-rel]').forEach(a => {
        const orig = a.getAttribute('href');
        if (orig && !orig.startsWith('../') && !orig.startsWith('http')) {
          a.setAttribute('href', '../' + orig);
        }
      });
    }
  }

  function initLinkInterception() {
    document.addEventListener('click', (e) => {
      // Respetar clic derecho, botón central, Ctrl/Cmd/Shift/Alt para abrir en pestaña nueva o copiar enlace
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.startsWith('?p=') || a.hasAttribute('data-nav')) {
        e.preventDefault();
        navigateTo(href, true);
      }
    });

    window.addEventListener('popstate', () => {
      navigateTo(window.location.search || '?p=inicio', false);
    });
  }

  function initSidebarToggle() {
    const layout = document.getElementById('unes-main-layout');
    const btn = document.getElementById('btn-toggle-sidebar');
    if (!layout || !btn) return;
    try {
      if (localStorage.getItem('unes_sidebar_hidden') === '1') {
        layout.classList.add('sidebar-hidden');
      }
    } catch {}
    btn.addEventListener('click', () => {
      const hidden = layout.classList.toggle('sidebar-hidden');
      try { localStorage.setItem('unes_sidebar_hidden', hidden ? '1' : '0'); } catch {}
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    adjustLocalPreviewLinks();
    initLinkInterception();
    initSidebarToggle();
    initGlobalModalBindings();

    document.getElementById('btn-menu-toggle')?.addEventListener('click', openMobileNav);
    document.getElementById('v2-nav-backdrop')?.addEventListener('click', closeMobileNav);
    document.getElementById('btn-refresh-all')?.addEventListener('click', () => {
      loadAllSupabaseData();
      loadCombosSheetOnce(true);
    });

    if (window.lucide) lucide.createIcons();

    initRandomBackground();
    renderSidebarServerStatus();
    navigateTo(window.location.search || '?p=inicio', false);

    loadAllSupabaseData();
    pollLiveServerStatus();
    loadCombosSheetOnce(false);
    loadDiscordWidget();

    setInterval(pollLiveServerStatus, 30000);
    setInterval(loadDiscordWidget, 45000);
  });
})();
