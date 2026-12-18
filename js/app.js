/**
 * SkinMatch — Controlador de interfaz, navegación por vistas/hash y prototipo interactivo.
 * 100 % JavaScript puro (ES6) sin dependencias externas ni módulos ES.
 */

// ============================================================================
// CONFIGURACIÓN OPCIONAL DE FORMULARIO EXTERNO PARA VALIDACIÓN PILOTO
// ============================================================================
// Si publicas la web en GitHub Pages y quieres recibir automáticamente las
// respuestas reales de personas que prueben tu prototipo:
//   1. Crea una cuenta gratuita en https://formspree.io (o un endpoint propio).
//   2. Crea un nuevo formulario y copia su URL (ej. "https://formspree.io/f/abcd1234").
//   3. Pégala entre las comillas de abajo y guarda el archivo.
// Mientras permanezca vacío (""), todas las validaciones se guardan en
// localStorage y pueden copiarse con el botón "Copiar resumen de validación".
const FORM_ENDPOINT_URL = "";

(function (global, doc) {
  'use strict';

  const SkinMatch = global.SkinMatch;
  const STORAGE_KEY_ANSWERS = 'skinmatch_answers_v1';
  const STORAGE_KEY_PILOT = 'skinmatch_pilot_responses_v1';
  const STORAGE_KEY_EVOLUTION = 'skinmatch_evolution_log_v1';
  const STORAGE_KEY_REPLENISH = 'skinmatch_replenish_v1';
  const STORAGE_KEY_OVERRIDES = 'skinmatch_overrides_v1';

  const VALID_VIEWS = ['inicio', 'diagnostico', 'rutina', 'catalogo', 'suscripcion', 'dossier'];

  // Estado central de la aplicación
  const state = {
    view: 'inicio',
    wizardStep: 1, // 1..6 o 'result'
    hasCompletedQuiz: false,
    answers: {
      name: '',
      skinType: '',
      concerns: [],
      habits: [],
      dailySpf: 'no',
      routineLevel: 'completa',
      preferences: [],
      budget: '55',
      photoDataUrl: null,
      photoAnalysis: null,
      isPreset: false
    },
    routine: null,
    selectedPackIds: {},
    includeSubscription: false,
    homeCheckerMode: 'routine', // 'routine' | 'pair'
    selectedHomeActive: 'retinol',
    pairA: 'retinol',
    pairB: 'aha',
    validation: {
      usefulness: 0,
      clarity: 0,
      buyIntent: '',
      subInterest: '',
      comment: ''
    },
    pilotResponses: [],
    evolutionLog: [],
    replenishedDates: {},
    replenishAlerts: {},
    activeScenario: 'base',
    homeShelfSkin: 'mixta',
    customOverrides: {},
    catalogCategory: 'todos',
    catalogVerdict: 'todos',
    catalogPriceRange: 'todos',
    catalogOnlyFragranceFree: false,
    catalogOnlyVegan: false,
    catalogQuery: ''
  };

  // ==========================================================================
  // UTILIDADES SEGURAS (HTML escape, localStorage, Toast, Portapapeles)
  // ==========================================================================
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeReadStorage(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Silencioso en navegación privada restrictiva
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const el = doc.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 3200);
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast(successMsg); },
        function () { fallbackCopyText(text, successMsg); }
      );
    } else {
      fallbackCopyText(text, successMsg);
    }
  }

  function fallbackCopyText(text, successMsg) {
    const ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    try {
      doc.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('No se pudo copiar automáticamente. Selecciona el texto manualmente.');
    }
    doc.body.removeChild(ta);
  }

  // ==========================================================================
  // PERSISTENCIA Y SINCRONIZACIÓN DE RUTINA
  // ==========================================================================
  function loadPersistedState() {
    const savedAnswers = safeReadStorage(STORAGE_KEY_ANSWERS, null);
    if (savedAnswers && savedAnswers.skinType) {
      state.answers = Object.assign({}, state.answers, savedAnswers, {
        photoDataUrl: null, // La foto nunca se guarda en almacenamiento persistente
        photoAnalysis: null
      });
      state.hasCompletedQuiz = true;
    }

    const savedPilot = safeReadStorage(STORAGE_KEY_PILOT, []);
    state.pilotResponses = Array.isArray(savedPilot) ? savedPilot : [];

    const savedEvolution = safeReadStorage(STORAGE_KEY_EVOLUTION, null);
    state.evolutionLog =
      Array.isArray(savedEvolution) && savedEvolution.length
        ? savedEvolution
        : SkinMatch.DEFAULT_EVOLUTION_LOG.slice();

    const savedReplenish = safeReadStorage(STORAGE_KEY_REPLENISH, {});
    state.replenishedDates = savedReplenish || {};

    const savedOverrides = safeReadStorage(STORAGE_KEY_OVERRIDES, {});
    state.customOverrides = savedOverrides && typeof savedOverrides === 'object' ? savedOverrides : {};
  }

  function saveAnswersToStorage() {
    const clean = Object.assign({}, state.answers, {
      photoDataUrl: null,
      photoAnalysis: null
    });
    safeWriteStorage(STORAGE_KEY_ANSWERS, clean);
  }

  function saveOverridesToStorage() {
    safeWriteStorage(STORAGE_KEY_OVERRIDES, state.customOverrides || {});
  }

  function clearCustomOverrides() {
    state.customOverrides = {};
    saveOverridesToStorage();
  }

  function ensureRoutineReady() {
    const sourceAnswers = state.answers.skinType ? state.answers : SkinMatch.PRESET_LAURA;
    const routine = SkinMatch.generateRoutine(sourceAnswers, state.customOverrides);
    state.routine = routine;

    // Inicializar checkboxes del pack solo si cambiaron los productos
    const currentIds = routine.packProducts.map(function (p) { return p.id; });
    const existingKeys = Object.keys(state.selectedPackIds);
    const samePack =
      existingKeys.length === currentIds.length &&
      currentIds.every(function (id) { return Object.prototype.hasOwnProperty.call(state.selectedPackIds, id); });

    if (!samePack) {
      const prevSelected = state.selectedPackIds || {};
      state.selectedPackIds = {};
      currentIds.forEach(function (id) {
        state.selectedPackIds[id] = Object.prototype.hasOwnProperty.call(prevSelected, id) ? prevSelected[id] : true;
        if (!Object.prototype.hasOwnProperty.call(state.replenishAlerts, id)) {
          state.replenishAlerts[id] = true;
        }
      });
    }
    return routine;
  }

  function loadLauraPreset(targetView) {
    state.answers = Object.assign({}, SkinMatch.PRESET_LAURA, {
      concerns: SkinMatch.PRESET_LAURA.concerns.slice(),
      habits: SkinMatch.PRESET_LAURA.habits.slice(),
      preferences: SkinMatch.PRESET_LAURA.preferences.slice(),
      photoDataUrl: null,
      photoAnalysis: null
    });
    state.hasCompletedQuiz = true;
    state.wizardStep = 'result';
    clearCustomOverrides();
    saveAnswersToStorage();
    ensureRoutineReady();

    if (targetView === 'rutina') {
      navigateTo('rutina');
      showToast('Perfil de Laura (29 años) cargado en tu rutina.');
    } else {
      navigateTo('diagnostico');
      showToast('Perfil de Laura (29 años) cargado. Puedes revisarlo o generar su rutina.');
    }
  }

  // ==========================================================================
  // ENRUTADOR SPA POR HASH (#inicio, #diagnostico, #rutina, #suscripcion, #dossier)
  // ==========================================================================
  function getViewFromHash() {
    const raw = (global.location.hash || '#inicio').replace(/^#/, '').toLowerCase();
    if (raw === 'como-funciona') return 'inicio';
    return VALID_VIEWS.includes(raw) ? raw : 'inicio';
  }

  function navigateTo(viewName) {
    const target = VALID_VIEWS.includes(viewName) ? viewName : 'inicio';
    if (global.location.hash !== '#' + target) {
      global.location.hash = '#' + target;
    } else {
      renderCurrentView(target);
    }
  }

  function renderCurrentView(viewName) {
    state.view = viewName;

    VALID_VIEWS.forEach(function (v) {
      const section = doc.getElementById('view-' + v);
      if (section) {
        section.classList.toggle('is-active', v === viewName);
      }
    });

    // Resaltar enlace activo en cabecera
    doc.querySelectorAll('[data-view-link]').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-view-link') === viewName);
    });

    // Cerrar menú móvil si estaba abierto
    const nav = doc.getElementById('main-nav');
    const menuBtn = doc.getElementById('mobile-menu-btn');
    if (nav && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }

    // Renderizado específico de cada vista
    if (viewName === 'inicio') {
      renderHomeShelf();
    } else if (viewName === 'diagnostico') {
      renderDiagnosticView();
    } else if (viewName === 'rutina') {
      renderRoutineView();
    } else if (viewName === 'catalogo') {
      renderCatalogView();
    } else if (viewName === 'suscripcion') {
      renderSubscriptionView();
    } else if (viewName === 'dossier') {
      renderDossierView();
    }

    if (global.location.hash !== '#como-funciona') {
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ==========================================================================
  // VISTA 1: ESTANTERÍA INTERACTIVA KYLIE × RHODE POR TIPO DE PIEL
  // ==========================================================================
  const SHELF_PRESETS = {
    mixta: {
      label: 'Piel mixta',
      answers: { skinType: 'mixta', concerns: ['imperfecciones', 'sensibilidad'], habits: ['estres', 'clima_seco'], dailySpf: 'no', routineLevel: 'completa', preferences: ['sin_perfume'], budget: '55' }
    },
    sensible: {
      label: 'Piel sensible',
      answers: { skinType: 'sensible', concerns: ['sensibilidad', 'deshidratacion'], habits: ['clima_seco'], dailySpf: 'si', routineLevel: 'completa', preferences: ['sin_perfume'], budget: '55' }
    },
    grasa: {
      label: 'Piel grasa',
      answers: { skinType: 'grasa', concerns: ['brillos', 'imperfecciones'], habits: ['clima_humedo'], dailySpf: 'no', routineLevel: 'completa', preferences: ['sin_perfume'], budget: '55' }
    },
    seca: {
      label: 'Piel seca',
      answers: { skinType: 'seca', concerns: ['deshidratacion', 'lineas'], habits: ['clima_seco'], dailySpf: 'si', routineLevel: 'completa', preferences: ['sin_perfume'], budget: '55' }
    },
    normal: {
      label: 'Piel normal',
      answers: { skinType: 'normal', concerns: ['manchas', 'lineas'], habits: ['estres'], dailySpf: 'si', routineLevel: 'completa', preferences: ['sin_perfume'], budget: '55' }
    }
  };

  function renderHomeShelf() {
    const gridEl = doc.getElementById('home-shelf-grid');
    const summaryEl = doc.getElementById('home-shelf-summary');
    const filtersEl = doc.getElementById('home-shelf-filters');
    if (!gridEl || !summaryEl) return;

    const skinKey = SHELF_PRESETS[state.homeShelfSkin] ? state.homeShelfSkin : 'mixta';
    const preset = SHELF_PRESETS[skinKey];
    const previewRoutine = SkinMatch.generateRoutine(preset.answers);

    if (filtersEl) {
      filtersEl.querySelectorAll('[data-shelf-skin]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-shelf-skin') === skinKey);
      });
    }

    gridEl.innerHTML = previewRoutine.packProducts
      .map(function (p, idx) {
        return (
          '<article class="kylie-card">' +
            '<div class="kylie-tile" data-shelf-try="' + skinKey + '" role="button" tabindex="0" aria-label="Ver ' + escapeHtml(p.name) + ' en la rutina">' +
              '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy">' +
              '<div class="kylie-badges">' +
                '<span class="kylie-badge">0' + (idx + 1) + ' · ' + escapeHtml(p.categoryLabel) + '</span>' +
              '</div>' +
              '<button type="button" class="kylie-quick-btn" data-shelf-try="' + skinKey + '">Ver en mi rutina →</button>' +
            '</div>' +
            '<div>' +
              '<div class="kylie-info-top">' +
                '<strong>' + escapeHtml(p.name) + '</strong>' +
                '<span class="kylie-price">' + SkinMatch.formatEuro(p.price) + '</span>' +
              '</div>' +
              '<div class="kylie-brand-line">' + escapeHtml(p.brand) + ' · ' + escapeHtml(p.size) + '</div>' +
              '<div class="kylie-dots">' +
                p.activeLabels.slice(0, 2).map(function (lbl) {
                  return '<span class="kylie-dot-tag">' + escapeHtml(lbl) + '</span>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    summaryEl.innerHTML =
      '<div>' +
        '<strong style="display:block; color:var(--ink); font-size:0.95rem;">' +
          'Pack sugerido · ' + escapeHtml(preset.label) + ' (' + previewRoutine.packProducts.length + ' pasos)' +
        '</strong>' +
        '<span class="muted">Total orientativo: <strong style="color:var(--ink);">' + SkinMatch.formatEuro(previewRoutine.packTotal) + '</strong> · Semáforo de compatibilidad: <strong style="color:var(--status-green);">0 conflictos</strong></span>' +
      '</div>' +
      '<div style="display:flex; gap:10px; flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-shelf-try="' + skinKey + '">Abrir esta rutina</button>' +
        '<a href="#diagnostico" class="btn btn-primary btn-sm">Personalizar en 2 min</a>' +
      '</div>';

    const bindTry = function (btn) {
      const trigger = function (evt) {
        if (evt && evt.stopPropagation) evt.stopPropagation();
        const key = btn.getAttribute('data-shelf-try');
        const chosen = SHELF_PRESETS[key];
        if (!chosen) return;
        state.answers = Object.assign({}, chosen.answers, {
          name: chosen.label + ' (vista rápida)',
          concerns: chosen.answers.concerns.slice(),
          habits: chosen.answers.habits.slice(),
          preferences: chosen.answers.preferences.slice(),
          photoDataUrl: null,
          photoAnalysis: null,
          isPreset: false
        });
        state.hasCompletedQuiz = true;
        state.wizardStep = 'result';
        saveAnswersToStorage();
        ensureRoutineReady();
        navigateTo('rutina');
        showToast('Rutina orientativa para ' + chosen.label.toLowerCase() + ' cargada.');
      };
      btn.addEventListener('click', trigger);
      if (btn.tagName !== 'BUTTON') {
        btn.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            trigger(e);
          }
        });
      }
    };

    gridEl.querySelectorAll('[data-shelf-try]').forEach(bindTry);
    summaryEl.querySelectorAll('[data-shelf-try]').forEach(bindTry);
  }

  // ==========================================================================
  // VISTA 2: DIAGNÓSTICO PASO A PASO + PERFIL CUTÁNEO
  // ==========================================================================
  const WIZARD_STEPS_META = [
    { num: 1, title: '¿Cómo describirías tu tipo de piel?', subtitle: 'Piensa en cómo se siente tu rostro 2 horas después de lavarlo sin aplicar cremas.' },
    { num: 2, title: '¿Cuáles son tus preocupaciones principales?', subtitle: 'Selecciona una o varias opciones para priorizar los activos adecuados.' },
    { num: 3, title: 'Tus hábitos y entorno diario', subtitle: 'El clima, el estrés y el protector solar influyen directamente en qué tolera tu piel.' },
    { num: 4, title: 'Preferencias de rutina y formulación', subtitle: 'Ajustamos la complejidad para que puedas mantener la constancia sin esfuerzo.' },
    { num: 5, title: 'Presupuesto orientativo para tu pack', subtitle: 'Calculamos una selección realista en euros sin productos innecesarios.' },
    { num: 6, title: 'Fotografía voluntaria (100 % local y privada)', subtitle: 'Opcional: añade una foto con luz natural para un análisis visual orientativo simulado o salta este paso.' }
  ];

  function renderDiagnosticView() {
    const wizardEl = doc.getElementById('wizard-container');
    const resultEl = doc.getElementById('profile-result-container');
    if (!wizardEl || !resultEl) return;

    if (state.wizardStep === 'result' && state.answers.skinType) {
      wizardEl.style.display = 'none';
      resultEl.style.display = 'block';
      renderSkinProfileResult(resultEl);
      return;
    }

    wizardEl.style.display = 'block';
    resultEl.style.display = 'none';

    const step = typeof state.wizardStep === 'number' ? state.wizardStep : 1;
    const meta = WIZARD_STEPS_META[step - 1];
    const progressPct = Math.round((step / 6) * 100);

    let bodyHtml = '';

    if (step === 1) {
      const options = [
        { id: 'grasa', title: 'Grasa', desc: 'Brillos visibles en todo el rostro, poros marcados y tendencia a imperfecciones.' },
        { id: 'mixta', title: 'Mixta', desc: 'Zona T (frente, nariz y barbilla) con brillos y mejillas normales o ligeramente tirantes.' },
        { id: 'seca', title: 'Seca', desc: 'Sensación frecuente de tirantez, poca grasa natural o zonas con descamación.' },
        { id: 'normal', title: 'Normal', desc: 'Equilibrada, confortable y con poros poco visibles.' },
        { id: 'sensible', title: 'Sensible', desc: 'Se enrojece o pica con facilidad ante cambios de clima, estrés o cosméticos nuevos.' }
      ];
      bodyHtml = renderOptionCards(options, [state.answers.skinType], 'skinType', false);
    } else if (step === 2) {
      const options = [
        { id: 'imperfecciones', title: 'Imperfecciones', desc: 'Granitos puntuales, puntos negros o marcas post-brote.' },
        { id: 'sensibilidad', title: 'Sensibilidad / rojeces', desc: 'Reactividad estacional, rubor o barrera alterada.' },
        { id: 'deshidratacion', title: 'Deshidratación', desc: 'Falta de agua, tirantez y tono apagado incluso en piel mixta.' },
        { id: 'manchas', title: 'Manchas / tono desigual', desc: 'Hiperpigmentación solar o marcas oscuras persistentes.' },
        { id: 'lineas', title: 'Primeras líneas', desc: 'Líneas de expresión finas y búsqueda de firmeza preventiva.' },
        { id: 'brillos', title: 'Brillos / poros', desc: 'Exceso de sebo a media tarde y poros dilatados.' }
      ];
      bodyHtml = renderOptionCards(options, state.answers.concerns, 'concerns', true);
    } else if (step === 3) {
      const habitsOpts = [
        { id: 'clima_seco', title: 'Clima seco / frío', desc: 'Viento, calefacción o humedad ambiental baja.' },
        { id: 'clima_humedo', title: 'Clima húmedo / sol', desc: 'Calor, alta radiación UV o sudoración frecuente.' },
        { id: 'estres', title: 'Estrés / falta de sueño', desc: 'Jornadas intensas o descanso irregular.' },
        { id: 'maquillaje', title: 'Maquillaje frecuente', desc: 'Base, corrector o polvos varios días a la semana.' }
      ];
      bodyHtml =
        renderOptionCards(habitsOpts, state.answers.habits, 'habits', true) +
        '<div class="sub-question-block">' +
          '<h4>¿Aplicas protector solar facial todos los días?</h4>' +
          '<p class="muted" style="margin-bottom: 6px;">Es el factor decisivo para elegir activos renovadores con seguridad.</p>' +
          '<div class="toggle-pills">' +
            '<button type="button" class="choice-pill ' + (state.answers.dailySpf === 'si' ? 'is-selected' : '') + '" data-set-spf="si">Sí, todos los días</button>' +
            '<button type="button" class="choice-pill ' + (state.answers.dailySpf === 'no' ? 'is-selected' : '') + '" data-set-spf="no">No, o solo en verano / playa</button>' +
          '</div>' +
        '</div>';
    } else if (step === 4) {
      const levelOpts = [
        { id: 'esencial', title: 'Rutina esencial (3 pasos)', desc: 'Limpiador + Hidratante con activos + Protector Solar SPF 50+. Mínimo tiempo, máxima constancia.' },
        { id: 'completa', title: 'Rutina completa (4–5 pasos)', desc: 'Añade tratamiento específico (sérum de día y/o noche) para resultados más precisos.' }
      ];
      const prefSinPerfume = state.answers.preferences.includes('sin_perfume');
      const prefVegano = state.answers.preferences.includes('vegano');
      bodyHtml =
        renderOptionCards(levelOpts, [state.answers.routineLevel], 'routineLevel', false) +
        '<div class="sub-question-block">' +
          '<h4>Filtros opcionales de formulación</h4>' +
          '<div class="toggle-pills">' +
            '<button type="button" class="choice-pill ' + (prefSinPerfume ? 'is-selected' : '') + '" data-toggle-pref="sin_perfume">' +
              (prefSinPerfume ? '✓ ' : '') + 'Sin perfume añadido' +
            '</button>' +
            '<button type="button" class="choice-pill ' + (prefVegano ? 'is-selected' : '') + '" data-toggle-pref="vegano">' +
              (prefVegano ? '✓ ' : '') + 'Fórmulas veganas' +
            '</button>' +
          '</div>' +
        '</div>';
    } else if (step === 5) {
      const budgetOpts = [
        { id: '40', title: '~40 € · Esencial accesible', desc: 'Fórmulas dermatológicas eficaces con excelente relación calidad-precio.' },
        { id: '55', title: '~55 € · Recomendado SkinMatch', desc: 'Equilibrio óptimo en activos clínicos y texturas de alta tolerancia (ticket medio).' },
        { id: '75', title: '~75 €+ · Gama avanzada', desc: 'Incluye doble sérum AM/PM y activos concentrados como péptidos o retinal encapsulado.' }
      ];
      bodyHtml = renderOptionCards(budgetOpts, [state.answers.budget], 'budget', false);
    } else if (step === 6) {
      bodyHtml =
        '<div class="privacy-box">' +
          '<img src="./assets/icon-shield.svg" alt="" width="26" height="26">' +
          '<div>' +
            '<strong style="display: block; color: var(--accent-sage-dark); margin-bottom: 3px;">Privacidad 100 % local en tu navegador</strong>' +
            '<span class="muted" style="color: var(--text-muted);">Tu fotografía nunca sale de tu dispositivo, no se sube a servidores externos ni se almacena en la nube. Al cerrar la pestaña desaparece por completo.</span>' +
          '</div>' +
        '</div>' +
        '<div class="upload-zone">' +
          '<p style="margin-bottom: 12px;"><strong>Sube una foto de tu rostro con luz natural (opcional)</strong></p>' +
          '<p class="muted" style="margin-bottom: 16px;">Formatos JPG, PNG o WEBP. Puedes saltarte este paso sin afectar a tu diagnóstico.</p>' +
          '<div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">' +
            '<label class="btn btn-secondary" for="photo-file-input" style="cursor: pointer;">Seleccionar fotografía</label>' +
            '<input type="file" id="photo-file-input" accept="image/*" class="sr-only">' +
            '<button type="button" class="btn btn-ghost" id="skip-photo-btn">Saltar este paso →</button>' +
          '</div>' +
        '</div>' +
        renderPhotoPreviewBlock();
    }

    const canProceed =
      (step === 1 && Boolean(state.answers.skinType)) ||
      (step === 2 && state.answers.concerns.length > 0) ||
      step >= 3;

    wizardEl.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:0.86rem; color:var(--text-subtle);">' +
        '<span>Paso ' + step + ' de 6</span>' +
        '<span>' + progressPct + ' % completado</span>' +
      '</div>' +
      '<div class="progress-track" role="progressbar" aria-valuenow="' + progressPct + '" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="progress-fill" style="width:' + progressPct + '%;"></div>' +
      '</div>' +
      '<div class="card wizard-card">' +
        '<h2 style="font-size: clamp(1.4rem, 2.5vw, 1.85rem); margin-bottom: 6px;">' + escapeHtml(meta.title) + '</h2>' +
        '<p class="muted" style="margin-bottom: 4px;">' + escapeHtml(meta.subtitle) + '</p>' +
        bodyHtml +
        '<div class="wizard-nav">' +
          (step > 1
            ? '<button type="button" class="btn btn-secondary" id="wizard-prev-btn">← Anterior</button>'
            : '<a href="#inicio" class="btn btn-ghost">← Volver al inicio</a>') +
          (step < 6
            ? '<button type="button" class="btn btn-primary" id="wizard-next-btn" ' + (canProceed ? '' : 'disabled') + '>Continuar →</button>'
            : '<button type="button" class="btn btn-primary" id="wizard-finish-btn">Ver mi Perfil Cutáneo →</button>') +
        '</div>' +
      '</div>';

    bindWizardEvents(step);
  }

  function renderOptionCards(options, selectedValues, fieldName, isMulti) {
    return (
      '<div class="option-grid">' +
      options
        .map(function (opt) {
          const isSelected = selectedValues.includes(opt.id);
          return (
            '<button type="button" class="option-card ' + (isSelected ? 'is-selected' : '') + '"' +
            ' data-option-field="' + fieldName + '"' +
            ' data-option-value="' + opt.id + '"' +
            ' data-option-multi="' + (isMulti ? '1' : '0') + '"' +
            ' aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
              '<span class="option-card-header">' +
                '<span class="option-title">' + escapeHtml(opt.title) + '</span>' +
                '<span class="option-check" aria-hidden="true">✓</span>' +
              '</span>' +
              '<span class="option-desc">' + escapeHtml(opt.desc) + '</span>' +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderPhotoPreviewBlock() {
    if (!state.answers.photoDataUrl || !state.answers.photoAnalysis) return '';
    const analysis = state.answers.photoAnalysis;
    return (
      '<div class="photo-preview-wrap">' +
        '<img src="' + state.answers.photoDataUrl + '" alt="Vista previa local de tu fotografía" class="photo-preview-img">' +
        '<div>' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
            '<span class="pill pill--green">✓ Análisis local completado (' + escapeHtml(analysis.processedLocallyAt) + ')</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="remove-photo-btn">Quitar foto</button>' +
          '</div>' +
          '<div style="display:grid; gap:8px; margin-bottom:10px;">' +
            analysis.indicators
              .map(function (ind) {
                return (
                  '<div style="display:flex; justify-content:space-between; gap:10px; font-size:0.88rem; padding:8px 12px; background:#fff; border-radius:8px; border:1px solid var(--border-hairline);">' +
                    '<span class="muted">' + escapeHtml(ind.label) + '</span>' +
                    '<strong>' + escapeHtml(ind.value) + '</strong>' +
                  '</div>'
                );
              })
              .join('') +
          '</div>' +
          '<p class="muted" style="font-size:0.78rem;">' + escapeHtml(analysis.disclaimer) + '</p>' +
        '</div>' +
      '</div>'
    );
  }

  function bindWizardEvents(step) {
    const wizardEl = doc.getElementById('wizard-container');
    if (!wizardEl) return;

    wizardEl.querySelectorAll('[data-option-field]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const field = btn.getAttribute('data-option-field');
        const value = btn.getAttribute('data-option-value');
        const isMulti = btn.getAttribute('data-option-multi') === '1';

        state.answers.isPreset = false;
        state.answers.name = '';

        if (isMulti) {
          const arr = state.answers[field] || [];
          const idx = arr.indexOf(value);
          if (idx >= 0) {
            arr.splice(idx, 1);
          } else {
            arr.push(value);
          }
          state.answers[field] = arr;
        } else {
          state.answers[field] = value;
        }
        if (state.answers.skinType) {
          state.hasCompletedQuiz = true;
          clearCustomOverrides();
          saveAnswersToStorage();
          ensureRoutineReady();
        }
        renderDiagnosticView();
      });
    });

    wizardEl.querySelectorAll('[data-set-spf]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.answers.dailySpf = btn.getAttribute('data-set-spf');
        clearCustomOverrides();
        saveAnswersToStorage();
        ensureRoutineReady();
        renderDiagnosticView();
      });
    });

    wizardEl.querySelectorAll('[data-toggle-pref]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pref = btn.getAttribute('data-toggle-pref');
        const idx = state.answers.preferences.indexOf(pref);
        if (idx >= 0) state.answers.preferences.splice(idx, 1);
        else state.answers.preferences.push(pref);
        clearCustomOverrides();
        saveAnswersToStorage();
        ensureRoutineReady();
        renderDiagnosticView();
      });
    });

    const prevBtn = doc.getElementById('wizard-prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        state.wizardStep = Math.max(1, step - 1);
        renderDiagnosticView();
      });
    }

    const nextBtn = doc.getElementById('wizard-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        state.wizardStep = Math.min(6, step + 1);
        renderDiagnosticView();
      });
    }

    const finishDiagnostic = function () {
      if (!state.answers.skinType) state.answers.skinType = 'mixta';
      if (!state.answers.concerns.length) state.answers.concerns = ['deshidratacion'];
      state.hasCompletedQuiz = true;
      state.wizardStep = 'result';
      saveAnswersToStorage();
      ensureRoutineReady();
      renderDiagnosticView();
    };

    const finishBtn = doc.getElementById('wizard-finish-btn');
    if (finishBtn) finishBtn.addEventListener('click', finishDiagnostic);

    const skipPhotoBtn = doc.getElementById('skip-photo-btn');
    if (skipPhotoBtn) {
      skipPhotoBtn.addEventListener('click', function () {
        state.answers.photoDataUrl = null;
        state.answers.photoAnalysis = null;
        finishDiagnostic();
      });
    }

    const fileInput = doc.getElementById('photo-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', function (evt) {
        const file = evt.target.files && evt.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          showToast('Por favor, selecciona un archivo de imagen válido.');
          return;
        }
        const reader = new FileReader();
        reader.onload = function (loadEvt) {
          const dataUrl = loadEvt.target.result;
          const tempImg = new Image();
          tempImg.onload = function () {
            state.answers.photoDataUrl = dataUrl;
            state.answers.photoAnalysis = SkinMatch.analyzeLocalPhoto(tempImg, state.answers);
            renderDiagnosticView();
            showToast('Análisis visual local completado en tu navegador.');
          };
          tempImg.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    }

    const removePhotoBtn = doc.getElementById('remove-photo-btn');
    if (removePhotoBtn) {
      removePhotoBtn.addEventListener('click', function () {
        state.answers.photoDataUrl = null;
        state.answers.photoAnalysis = null;
        renderDiagnosticView();
      });
    }
  }

  function renderSkinProfileResult(container) {
    const profile = SkinMatch.buildSkinProfile(state.answers);
    const budgetLabels = { '40': '~40 €', '55': '~55 € recomendado', '75': '~75 €+' };

    let photoBlock = '';
    if (state.answers.photoDataUrl && profile.photoAnalysis) {
      photoBlock =
        '<div class="photo-preview-wrap" style="margin-bottom: 22px;">' +
          '<img src="' + state.answers.photoDataUrl + '" alt="Tu fotografía analizada localmente" class="photo-preview-img">' +
          '<div>' +
            '<span class="pill pill--green" style="margin-bottom:10px;">Análisis visual orientativo local (privado)</span>' +
            '<div style="display:grid; gap:8px; margin-bottom:8px;">' +
              profile.photoAnalysis.indicators
                .map(function (i) {
                  return '<div style="font-size:0.88rem;"><strong>' + escapeHtml(i.label) + ':</strong> ' + escapeHtml(i.value) + '</div>';
                })
                .join('') +
            '</div>' +
            '<p class="muted" style="font-size:0.78rem;">' + escapeHtml(profile.photoAnalysis.disclaimer) + '</p>' +
          '</div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="card wizard-card">' +
        '<div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">' +
          '<div>' +
            '<span class="pill pill--sage">Perfil Cutáneo SkinMatch generado</span>' +
            (state.answers.isPreset ? ' <span class="pill pill--terra">Caso ejemplo: Laura (29 años)</span>' : '') +
            '<h2 style="margin-top:12px; margin-bottom:6px;">' + escapeHtml(profile.archetype) + '</h2>' +
          '</div>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="edit-quiz-btn">Modificar respuestas</button>' +
        '</div>' +

        '<p class="lead" style="font-size:1.03rem;">' + escapeHtml(profile.summary) + '</p>' +

        '<div class="chip-row">' +
          '<span class="pill pill--neutral">' + escapeHtml(profile.skinTypeLabel) + '</span>' +
          profile.concernLabels.map(function (c) { return '<span class="pill pill--sage">' + escapeHtml(c) + '</span>'; }).join('') +
          '<span class="pill pill--neutral">Rutina ' + (state.answers.routineLevel === 'esencial' ? 'esencial (3 pasos)' : 'completa (4–5 pasos)') + '</span>' +
          '<span class="pill pill--neutral">Presupuesto ' + escapeHtml(budgetLabels[state.answers.budget] || '~55 €') + '</span>' +
        '</div>' +

        '<div class="profile-metrics">' +
          '<div class="metric-meter">' +
            '<div class="meter-header"><span>Salud estimada de barrera</span><span>' + profile.barrierScore + '/100</span></div>' +
            '<div class="meter-bar"><span style="width:' + profile.barrierScore + '%;"></span></div>' +
          '</div>' +
          '<div class="metric-meter">' +
            '<div class="meter-header"><span>Nivel de hidratación</span><span>' + profile.hydrationIndex + '/100</span></div>' +
            '<div class="meter-bar"><span style="width:' + profile.hydrationIndex + '%;"></span></div>' +
          '</div>' +
          '<div class="metric-meter">' +
            '<div class="meter-header"><span>Producción de sebo</span><span>' + profile.sebumIndex + '/100</span></div>' +
            '<div class="meter-bar meter-bar--terra"><span style="width:' + profile.sebumIndex + '%;"></span></div>' +
          '</div>' +
        '</div>' +

        photoBlock +

        '<div class="grid-2" style="margin-top: 22px;">' +
          '<div>' +
            '<h3 style="font-size:1.2rem; color:var(--status-green);">Activos recomendados para ti</h3>' +
            profile.recommendedActives
              .map(function (a) {
                return (
                  '<div class="active-item">' +
                    '<div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">' +
                      '<strong>' + escapeHtml(a.name) + '</strong>' +
                      '<span class="pill pill--sage" style="font-size:0.72rem; padding:2px 8px;">' + escapeHtml(a.timing) + '</span>' +
                    '</div>' +
                    '<p class="muted" style="font-size:0.86rem;">' + escapeHtml(a.reason) + '</p>' +
                  '</div>'
                );
              })
              .join('') +
          '</div>' +

          '<div>' +
            '<h3 style="font-size:1.2rem; color:var(--accent-terra-dark);">Activos y hábitos a vigilar</h3>' +
            profile.watchOutActives
              .map(function (w) {
                return (
                  '<div class="active-item" style="border-left: 3px solid var(--accent-terra);">' +
                    '<strong style="display:block; margin-bottom:4px;">' + escapeHtml(w.title) + '</strong>' +
                    '<p class="muted" style="font-size:0.86rem;">' + escapeHtml(w.reason) + '</p>' +
                  '</div>'
                );
              })
              .join('') +
          '</div>' +
        '</div>' +

        '<div class="wizard-nav" style="margin-top: 28px;">' +
          '<button type="button" class="btn btn-secondary" id="restart-quiz-btn">Hacer otro diagnóstico</button>' +
          '<a href="#rutina" class="btn btn-primary btn-lg">Ver mi Rutina Ideal (Mañana y Noche) →</a>' +
        '</div>' +
      '</div>';

    doc.getElementById('edit-quiz-btn').addEventListener('click', function () {
      state.wizardStep = 1;
      renderDiagnosticView();
    });
    doc.getElementById('restart-quiz-btn').addEventListener('click', function () {
      state.answers = {
        name: '',
        skinType: '',
        concerns: [],
        habits: [],
        dailySpf: 'no',
        routineLevel: 'completa',
        preferences: [],
        budget: '55',
        photoDataUrl: null,
        photoAnalysis: null,
        isPreset: false
      };
      state.wizardStep = 1;
      renderDiagnosticView();
    });
  }

  // ==========================================================================
  // VISTA 3: RUTINA IDEAL (AM/PM) + COMPATIBILIDAD + SIMULADOR + VALIDACIÓN
  // ==========================================================================
  function renderRoutineView() {
    const routine = ensureRoutineReady();
    const isUsingDefaultDemo = !state.hasCompletedQuiz || state.answers.isPreset;

    // Banner informativo si se muestra el ejemplo de Laura
    const bannerEl = doc.getElementById('routine-demo-banner');
    if (bannerEl) {
      if (isUsingDefaultDemo) {
        bannerEl.innerHTML =
          '<div class="demo-banner">' +
            '<span><strong>Perfil activo:</strong> Laura (29 años · piel mixta, imperfecciones y sensibilidad estacional). Puedes probar el prototipo con sus datos o personalizar el tuyo.</span>' +
            '<a href="#diagnostico" class="btn btn-primary btn-sm" id="banner-own-quiz">Crear mi propio diagnóstico →</a>' +
          '</div>';
        const ownBtn = doc.getElementById('banner-own-quiz');
        if (ownBtn) {
          ownBtn.addEventListener('click', function () {
            state.wizardStep = 1;
          });
        }
      } else {
        bannerEl.innerHTML = '';
      }
    }

    const subtitleEl = doc.getElementById('routine-profile-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent =
        routine.profile.archetype +
        ' · ' +
        routine.packProducts.length +
        ' productos seleccionados · Pack orientativo: ' +
        SkinMatch.formatEuro(routine.packTotal);
    }

    renderRoutineQuickBar(routine);
    renderAmPmColumns(routine);
    renderCompatibilityAudit(routine);
    renderHomeCompatibilityChecker(routine);
    renderRoutineBridgeToCatalog(routine);
    renderPilotValidationCard(routine);
  }

  function renderAmPmColumns(routine) {
    const colsEl = doc.getElementById('routine-columns');
    if (!colsEl) return;

    const buildStepsHtml = function (steps) {
      return steps
        .map(function (item) {
          const p = item.product;
          const imgHtml = p.image
            ? '<div class="product-photo-box">' +
                '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy">' +
                '<span class="product-step-badge">0' + item.step + '</span>' +
              '</div>'
            : '';
          return (
            '<div class="product-step-card">' +
              '<div class="product-card-layout">' +
                imgHtml +
                '<div>' +
                  '<div class="product-step-top">' +
                    '<div>' +
                      '<div class="product-step-kicker">' + escapeHtml(item.role) + '</div>' +
                      '<h4 style="margin: 3px 0 2px; font-size: 1.02rem;">' + escapeHtml(p.name) + '</h4>' +
                    '</div>' +
                    '<span class="product-price-tag">' + SkinMatch.formatEuro(p.price) + '</span>' +
                  '</div>' +
                  '<div class="product-meta">' +
                    escapeHtml(p.brand) + ' · ' + escapeHtml(p.size) + ' · ~' + p.durationDays + ' días' +
                    (p.fragranceFree ? ' · Sin perfume' : '') +
                    (p.vegan ? ' · Vegano' : '') +
                  '</div>' +
                  '<div class="chip-row">' +
                    p.activeLabels.map(function (lbl) { return '<span class="chip">' + escapeHtml(lbl) + '</span>'; }).join('') +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="product-why"><strong>Por qué encaja contigo:</strong> ' + escapeHtml(p.whyFits) + '</div>' +
              '<div class="product-usage"><strong>Modo de uso:</strong> ' + escapeHtml(item.usage) + '</div>' +
              '<div class="step-card-footer">' +
                '<span class="pill ' + (p.isManualSwap ? 'pill--terra' : 'pill--sage') + '">' +
                  (p.isManualSwap ? 'Elegido manualmente' : p.matchPct + ' % match con tu piel') +
                '</span>' +
                '<button type="button" class="swap-btn" data-open-swap="' + escapeHtml(item.slotCategory) + '">Cambiar producto ⇄</button>' +
              '</div>' +
            '</div>'
          );
        })
        .join('');
    };

    colsEl.innerHTML =
      '<article class="card">' +
        '<div class="routine-col-head">' +
          '<img src="./assets/icon-sun.svg" alt="" width="28" height="28">' +
          '<div>' +
            '<h2 style="font-size:1.4rem; margin-bottom:2px;">Rutina de Mañana (AM)</h2>' +
            '<span class="muted">Protección, equilibrio y defensa antioxidante (' + routine.amSteps.length + ' pasos)</span>' +
          '</div>' +
        '</div>' +
        buildStepsHtml(routine.amSteps) +
      '</article>' +

      '<article class="card">' +
        '<div class="routine-col-head">' +
          '<img src="./assets/icon-moon.svg" alt="" width="28" height="28">' +
          '<div>' +
            '<h2 style="font-size:1.4rem; margin-bottom:2px;">Rutina de Noche (PM)</h2>' +
            '<span class="muted">Tratamiento focalizado y reparación de barrera (' + routine.pmSteps.length + ' pasos)</span>' +
          '</div>' +
        '</div>' +
        buildStepsHtml(routine.pmSteps) +
      '</article>';

    colsEl.querySelectorAll('[data-open-swap]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openSwapModal(btn.getAttribute('data-open-swap'));
      });
    });
  }

  function renderRoutineQuickBar(routine) {
    const el = doc.getElementById('routine-quick-bar');
    if (!el) return;

    const currentAnswers = state.answers.skinType ? state.answers : SkinMatch.PRESET_LAURA;
    const primaryConcern = (currentAnswers.concerns && currentAnswers.concerns[0]) || 'imperfecciones';

    const buildOpts = function (map, selected) {
      return Object.keys(map)
        .map(function (k) {
          return '<option value="' + k + '" ' + (k === selected ? 'selected' : '') + '>' + escapeHtml(map[k]) + '</option>';
        })
        .join('');
    };

    el.innerHTML =
      '<div class="routine-quick-bar">' +
        '<div class="quick-bar-groups">' +
          '<div class="quick-control">' +
            '<label for="qb-skin">Piel:</label>' +
            '<select id="qb-skin" class="quick-select">' + buildOpts(SkinMatch.LABELS.skinType, currentAnswers.skinType) + '</select>' +
          '</div>' +
          '<div class="quick-control">' +
            '<label for="qb-concern">Foco:</label>' +
            '<select id="qb-concern" class="quick-select">' + buildOpts(SkinMatch.LABELS.concern, primaryConcern) + '</select>' +
          '</div>' +
          '<div class="quick-control">' +
            '<label for="qb-budget">Presupuesto:</label>' +
            '<select id="qb-budget" class="quick-select">' +
              '<option value="40" ' + (currentAnswers.budget === '40' ? 'selected' : '') + '>~40 € (Esencial)</option>' +
              '<option value="55" ' + (currentAnswers.budget === '55' ? 'selected' : '') + '>~55 € (Recomendado)</option>' +
              '<option value="75" ' + (currentAnswers.budget === '75' ? 'selected' : '') + '>~75 €+ (Avanzado)</option>' +
            '</select>' +
          '</div>' +
          '<div class="quick-control">' +
            '<label for="qb-level">Pasos:</label>' +
            '<select id="qb-level" class="quick-select">' +
              '<option value="completa" ' + (currentAnswers.routineLevel === 'completa' ? 'selected' : '') + '>Completa (4–5)</option>' +
              '<option value="esencial" ' + (currentAnswers.routineLevel === 'esencial' ? 'selected' : '') + '>Esencial (3)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        (routine.hasManualSwaps
          ? '<button type="button" class="btn btn-secondary btn-sm" id="reset-swaps-btn">Restaurar recomendación IA</button>'
          : '<span class="muted" style="font-size:0.78rem;">Cambia cualquier opción para recalcular el pack al instante</span>') +
      '</div>';

    const applyQuickChange = function (mutateFn, toastMsg) {
      if (!state.answers.skinType) {
        state.answers = Object.assign({}, SkinMatch.PRESET_LAURA, {
          concerns: SkinMatch.PRESET_LAURA.concerns.slice(),
          habits: SkinMatch.PRESET_LAURA.habits.slice(),
          preferences: SkinMatch.PRESET_LAURA.preferences.slice(),
          photoDataUrl: null,
          photoAnalysis: null
        });
      }
      state.answers.isPreset = false;
      state.answers.name = '';
      mutateFn();
      state.hasCompletedQuiz = true;
      clearCustomOverrides();
      saveAnswersToStorage();
      renderRoutineView();
      showToast(toastMsg);
    };

    doc.getElementById('qb-skin').addEventListener('change', function (e) {
      applyQuickChange(function () { state.answers.skinType = e.target.value; }, 'Pack recalculado para ' + SkinMatch.LABELS.skinType[e.target.value].toLowerCase() + '.');
    });
    doc.getElementById('qb-concern').addEventListener('change', function (e) {
      applyQuickChange(function () {
        const rest = (state.answers.concerns || []).filter(function (c) { return c !== e.target.value; });
        state.answers.concerns = [e.target.value].concat(rest.slice(0, 1));
      }, 'Activos y productos actualizados para ' + SkinMatch.LABELS.concern[e.target.value].toLowerCase() + '.');
    });
    doc.getElementById('qb-budget').addEventListener('change', function (e) {
      applyQuickChange(function () { state.answers.budget = e.target.value; }, 'Pack ajustado al presupuesto ~' + e.target.value + ' €.');
    });
    doc.getElementById('qb-level').addEventListener('change', function (e) {
      applyQuickChange(function () { state.answers.routineLevel = e.target.value; }, 'Rutina actualizada a modo ' + (e.target.value === 'esencial' ? 'esencial (3 pasos).' : 'completo (4–5 pasos).'));
    });

    const resetBtn = doc.getElementById('reset-swaps-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        clearCustomOverrides();
        renderRoutineView();
        showToast('Recomendación automática de SkinMatch restaurada.');
      });
    }
  }

  function applyProductToRoutine(product) {
    if (!product) return;
    state.customOverrides[product.category] = product.id;
    saveOverridesToStorage();

    // Asegurar que el nuevo producto aparece marcado en el simulador de compra
    state.selectedPackIds[product.id] = true;
    if (state.view === 'catalogo') {
      renderCatalogView();
    } else {
      renderRoutineView();
    }
    showToast(product.brand + ' · ' + product.name + ' añadido a tu rutina y pack.');
  }

  function openSwapModal(category) {
    const modal = doc.getElementById('swap-modal');
    const content = doc.getElementById('swap-modal-content');
    if (!modal || !content) return;

    const sourceAnswers = state.answers.skinType ? state.answers : SkinMatch.PRESET_LAURA;
    const routine = ensureRoutineReady();
    const currentInSlot = routine.packProducts.find(function (p) { return p.category === category; });
    const currentId = currentInSlot ? currentInSlot.id : null;

    const catTitles = {
      limpiador: 'Limpiadores faciales',
      serum_am: 'Sérums de mañana / equilibrio',
      serum_pm: 'Tratamientos nocturnos',
      hidratante: 'Hidratantes de barrera',
      protector: 'Protectores solares SPF 50+'
    };

    const options = SkinMatch.scoreCatalogForProfile(sourceAnswers, category, routine.packProducts);

    content.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:8px;">' +
        '<div>' +
          '<span class="kicker kicker--accent" style="margin-bottom:2px;">Personalizar paso</span>' +
          '<h2 id="swap-modal-title" style="font-size:1.35rem; margin-bottom:0;">' + escapeHtml(catTitles[category] || 'Alternativas del catálogo') + '</h2>' +
        '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="close-swap-modal-x" aria-label="Cerrar">✕</button>' +
      '</div>' +
      '<p class="muted" style="margin-bottom:6px;">Ordenados por afinidad con tu perfil (' + escapeHtml(routine.profile.skinTypeLabel) + '). Al cambiar un producto se recalcula el precio del pack y el Semáforo de Compatibilidad.</p>' +
      '<div class="swap-list">' +
        options
          .map(function (prod) {
            const isCurr = prod.id === currentId;
            return (
              '<div class="swap-option-row ' + (isCurr ? 'is-current' : '') + '">' +
                '<img src="' + escapeHtml(prod.image) + '" alt="' + escapeHtml(prod.name) + '" class="swap-option-img">' +
                '<div>' +
                  '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-bottom:3px;">' +
                    '<strong style="font-size:0.9rem; color:var(--ink);">' + escapeHtml(prod.name) + '</strong>' +
                    '<span class="pill pill--' + prod.matchTone + '">' + escapeHtml(prod.verdictLabel) + ' · ' + prod.matchPct + ' %</span>' +
                  '</div>' +
                  '<div class="muted" style="font-size:0.78rem; margin-bottom:5px;">' +
                    escapeHtml(prod.brand) + ' · ' + escapeHtml(prod.size) + ' · <strong style="color:var(--ink);">' + SkinMatch.formatEuro(prod.price) + '</strong>' +
                    (prod.fragranceFree ? ' · Sin perfume' : '') +
                    (prod.vegan ? ' · Vegano' : '') +
                  '</div>' +
                  '<div class="chip-row" style="margin:0 0 6px;">' +
                    prod.activeLabels.slice(0, 3).map(function (lbl) { return '<span class="chip">' + escapeHtml(lbl) + '</span>'; }).join('') +
                  '</div>' +
                  '<div class="catalog-verdict-box catalog-verdict-box--' + prod.verdict + '" style="margin-top:0;">' + escapeHtml(prod.verdictReason) + '</div>' +
                '</div>' +
                '<div>' +
                  (isCurr
                    ? '<span class="pill pill--green">✓ Seleccionado</span>'
                    : '<button type="button" class="btn btn-primary btn-sm" data-choose-swap="' + prod.id + '">Elegir</button>') +
                '</div>' +
              '</div>'
            );
          })
          .join('') +
      '</div>';

    modal.classList.add('is-open');

    const closeSwap = function () { modal.classList.remove('is-open'); };
    doc.getElementById('close-swap-modal-x').addEventListener('click', closeSwap);

    content.querySelectorAll('[data-choose-swap]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const chosenId = btn.getAttribute('data-choose-swap');
        const chosenProd = SkinMatch.CATALOG.find(function (p) { return p.id === chosenId; });
        closeSwap();
        applyProductToRoutine(chosenProd);
      });
    });
  }

  function renderRoutineBridgeToCatalog(routine) {
    const el = doc.getElementById('routine-to-catalog-cta');
    if (!el) return;
    el.innerHTML =
      '<div class="routine-bridge-card">' +
        '<div>' +
          '<span class="kicker kicker--accent" style="margin-bottom:3px;">Catálogo y compra</span>' +
          '<h3 style="margin-bottom:3px;">¿Quieres explorar otros productos o configurar tu pedido?</h3>' +
          '<p class="muted" style="margin-bottom:0;">Tu pack actual incluye <strong>' + routine.packProducts.length + ' productos (' + SkinMatch.formatEuro(routine.packTotal) + ')</strong>. En el catálogo evaluamos los 38 productos frente a tu piel.</p>' +
        '</div>' +
        '<a href="#catalogo" class="btn btn-primary">Abrir Catálogo y Pack →</a>' +
      '</div>';
  }

  function renderCatalogView() {
    const routine = ensureRoutineReady();
    const subtitleEl = doc.getElementById('catalog-profile-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent =
        'Evaluando los ' + SkinMatch.CATALOG.length + ' productos para tu perfil: ' + routine.profile.archetype + '.';
    }

    renderCatalogPackBar(routine);
    renderCatalogExplorer(routine);
    renderCheckoutSimulator(routine);
  }

  function renderCatalogPackBar(routine) {
    const el = doc.getElementById('catalog-pack-bar');
    if (!el) return;

    const selectedProducts = routine.packProducts.filter(function (p) {
      return state.selectedPackIds[p.id] !== false;
    });
    const subtotal = selectedProducts.reduce(function (s, p) { return s + p.price; }, 0);

    el.innerHTML =
      '<div class="catalog-pack-bar">' +
        '<div>' +
          '<strong>Tu pack actual: ' + selectedProducts.length + ' producto(s) · ' + SkinMatch.formatEuro(subtotal) + '</strong>' +
          '<span style="display:block;">' +
            (routine.hasManualSwaps
              ? 'Personalizado manualmente · Semáforo: ' + escapeHtml(routine.compatibility.overallLabel)
              : 'Selección recomendada para ' + escapeHtml(routine.profile.skinTypeLabel) + ' · ' + escapeHtml(routine.compatibility.overallLabel)) +
          '</span>' +
        '</div>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          (routine.hasManualSwaps
            ? '<button type="button" class="btn btn-secondary btn-sm" id="cat-reset-ia-btn" style="color:#fff; border-color:rgba(255,255,255,0.4);">Restaurar pack IA</button>'
            : '') +
          '<button type="button" class="btn btn-light btn-sm" id="cat-jump-checkout-btn">Ir a simular compra ↓</button>' +
        '</div>' +
      '</div>';

    const jumpBtn = doc.getElementById('cat-jump-checkout-btn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', function () {
        const target = doc.getElementById('checkout-simulator');
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      });
    }

    const resetBtn = doc.getElementById('cat-reset-ia-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        clearCustomOverrides();
        renderCatalogView();
        showToast('Pack recomendado por SkinMatch restaurado.');
      });
    }
  }

  function renderCatalogExplorer(routine) {
    const el = doc.getElementById('catalog-explorer-section');
    if (!el) return;

    const sourceAnswers = state.answers.skinType ? state.answers : SkinMatch.PRESET_LAURA;
    const inRoutineIds = routine.packProducts.map(function (p) { return p.id; });
    const allEvaluated = SkinMatch.scoreCatalogForProfile(sourceAnswers, 'todos', routine.packProducts);

    // Contadores de idoneidad para tu perfil
    const countBuena = allEvaluated.filter(function (p) { return p.verdict === 'buena'; }).length;
    const countAlt = allEvaluated.filter(function (p) { return p.verdict === 'alternativa'; }).length;
    const countNo = allEvaluated.filter(function (p) { return p.verdict === 'no_recomendada'; }).length;

    const query = (state.catalogQuery || '').trim().toLowerCase();
    const filtered = allEvaluated.filter(function (p) {
      if (state.catalogCategory !== 'todos' && p.category !== state.catalogCategory) return false;
      if (state.catalogVerdict !== 'todos' && p.verdict !== state.catalogVerdict) return false;
      if (state.catalogOnlyFragranceFree && !p.fragranceFree) return false;
      if (state.catalogOnlyVegan && !p.vegan) return false;
      if (state.catalogPriceRange === 'hasta12' && p.price > 12) return false;
      if (state.catalogPriceRange === '12a18' && (p.price < 12 || p.price > 18)) return false;
      if (state.catalogPriceRange === 'mas18' && p.price <= 18) return false;
      if (query) {
        const haystack = (p.name + ' ' + p.brand + ' ' + p.categoryLabel + ' ' + p.activeLabels.join(' ') + ' ' + p.verdictReason).toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    const cats = [
      { id: 'todos', label: 'Todos (' + SkinMatch.CATALOG.length + ')' },
      { id: 'limpiador', label: 'Limpiadores' },
      { id: 'serum_am', label: 'Sérums Día' },
      { id: 'serum_pm', label: 'Tratamientos Noche' },
      { id: 'hidratante', label: 'Hidratantes' },
      { id: 'protector', label: 'SPF 50+' }
    ];

    const hasActiveFilters =
      state.catalogCategory !== 'todos' ||
      state.catalogVerdict !== 'todos' ||
      state.catalogPriceRange !== 'todos' ||
      state.catalogOnlyFragranceFree ||
      state.catalogOnlyVegan ||
      Boolean(query);

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">' +
        '<div>' +
          '<h2 style="font-size:1.38rem; margin-bottom:4px;">Semáforo de idoneidad por producto</h2>' +
          '<p class="muted">Cada producto te indica honestamente si es buena opción o no para tu <strong>' + escapeHtml(routine.profile.skinTypeLabel.toLowerCase()) + '</strong> y si encaja con tu pack actual.</p>' +
        '</div>' +
        '<span class="pill pill--neutral">Mostrando ' + filtered.length + ' de ' + SkinMatch.CATALOG.length + '</span>' +
      '</div>' +

      '<div class="catalog-filters-box">' +
        '<!-- Fila 1: Búsqueda + Precio + Formulación -->' +
        '<div class="catalog-filter-row">' +
          '<input type="search" id="catalog-search-input" class="catalog-search" placeholder="Buscar marca, producto o activo (ej. CeraVe, Retinal, ISDIN)..." value="' + escapeHtml(state.catalogQuery) + '">' +
          '<select id="catalog-price-select" class="quick-select" aria-label="Filtrar por precio">' +
            '<option value="todos" ' + (state.catalogPriceRange === 'todos' ? 'selected' : '') + '>Todos los precios</option>' +
            '<option value="hasta12" ' + (state.catalogPriceRange === 'hasta12' ? 'selected' : '') + '>Hasta 12 €</option>' +
            '<option value="12a18" ' + (state.catalogPriceRange === '12a18' ? 'selected' : '') + '>De 12 € a 18 €</option>' +
            '<option value="mas18" ' + (state.catalogPriceRange === 'mas18' ? 'selected' : '') + '>Más de 18 €</option>' +
          '</select>' +
          '<button type="button" class="verdict-filter-pill ' + (state.catalogOnlyFragranceFree ? 'is-active' : '') + '" id="cat-filter-ff">' +
            (state.catalogOnlyFragranceFree ? '✓ ' : '') + 'Sin perfume' +
          '</button>' +
          '<button type="button" class="verdict-filter-pill ' + (state.catalogOnlyVegan ? 'is-active' : '') + '" id="cat-filter-vegan">' +
            (state.catalogOnlyVegan ? '✓ ' : '') + 'Vegano' +
          '</button>' +
          (hasActiveFilters ? '<button type="button" class="btn btn-ghost btn-sm" id="cat-clear-filters">Limpiar filtros</button>' : '') +
        '</div>' +

        '<!-- Fila 2: Filtro por idoneidad para TU piel -->' +
        '<div class="catalog-filter-row catalog-filter-row--scroll">' +
          '<button type="button" class="verdict-filter-pill ' + (state.catalogVerdict === 'todos' ? 'is-active' : '') + '" data-verdict-tab="todos">Todos (' + allEvaluated.length + ')</button>' +
          '<button type="button" class="verdict-filter-pill verdict-filter-pill--buena ' + (state.catalogVerdict === 'buena' ? 'is-active' : '') + '" data-verdict-tab="buena">● Buena opción (' + countBuena + ')</button>' +
          '<button type="button" class="verdict-filter-pill verdict-filter-pill--alternativa ' + (state.catalogVerdict === 'alternativa' ? 'is-active' : '') + '" data-verdict-tab="alternativa">● Alternativa (' + countAlt + ')</button>' +
          '<button type="button" class="verdict-filter-pill verdict-filter-pill--no ' + (state.catalogVerdict === 'no_recomendada' ? 'is-active' : '') + '" data-verdict-tab="no_recomendada">● No recomendada (' + countNo + ')</button>' +
        '</div>' +

        '<!-- Fila 3: Categorías -->' +
        '<div class="catalog-cat-tabs" style="margin-bottom:0;">' +
          cats
            .map(function (c) {
              return '<button type="button" class="skin-filter-pill ' + (state.catalogCategory === c.id ? 'is-active' : '') + '" data-cat-tab="' + c.id + '">' + escapeHtml(c.label) + '</button>';
            })
            .join('') +
        '</div>' +
      '</div>' +

      (filtered.length === 0
        ? '<div class="active-item" style="text-align:center; padding:24px;">No hay productos que coincidan con estos filtros. Prueba a limpiar alguno o cambiar de categoría.</div>'
        : '<div class="catalog-grid">' +
            filtered
              .map(function (p) {
                const isIn = inRoutineIds.includes(p.id);
                const badgeClass =
                  p.verdict === 'buena'
                    ? 'catalog-match-badge--green'
                    : p.verdict === 'alternativa'
                      ? 'catalog-match-badge--amber'
                      : 'catalog-match-badge--red';
                const btnLabel =
                  p.verdict === 'no_recomendada'
                    ? 'Elegir igualmente'
                    : 'Usar en mi pack';

                return (
                  '<article class="catalog-item-card ' + (isIn ? 'is-in-routine' : '') + '">' +
                    '<div>' +
                      '<div class="catalog-item-thumb">' +
                        '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy">' +
                        '<span class="catalog-match-badge ' + badgeClass + '">' + escapeHtml(p.verdictLabel) + ' · ' + p.matchPct + ' %</span>' +
                      '</div>' +
                      '<div class="product-step-kicker" style="margin-bottom:2px;">' + escapeHtml(p.brand) + ' · ' + escapeHtml(p.categoryLabel) + '</div>' +
                      '<div class="kylie-info-top">' +
                        '<strong>' + escapeHtml(p.name) + '</strong>' +
                        '<span class="kylie-price">' + SkinMatch.formatEuro(p.price) + '</span>' +
                      '</div>' +
                      '<div class="kylie-dots" style="display:flex; margin-top:5px;">' +
                        p.activeLabels.slice(0, 2).map(function (lbl) { return '<span class="kylie-dot-tag">' + escapeHtml(lbl) + '</span>'; }).join('') +
                      '</div>' +
                      '<div class="catalog-verdict-box catalog-verdict-box--' + p.verdict + '">' +
                        escapeHtml(p.verdictReason) +
                      '</div>' +
                    '</div>' +
                    (isIn
                      ? '<span class="pill pill--green" style="justify-content:center; padding:7px 10px;">✓ En tu pack y rutina</span>'
                      : '<button type="button" class="btn ' + (p.verdict === 'buena' ? 'btn-primary' : 'btn-secondary') + ' btn-sm btn-block" data-catalog-use="' + p.id + '">' + btnLabel + '</button>') +
                  '</article>'
                );
              })
              .join('') +
          '</div>');

    const searchInput = doc.getElementById('catalog-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.catalogQuery = e.target.value;
        const caret = e.target.selectionStart;
        renderCatalogExplorer(routine);
        const restored = doc.getElementById('catalog-search-input');
        if (restored) {
          restored.focus();
          if (typeof caret === 'number') restored.setSelectionRange(caret, caret);
        }
      });
    }

    const priceSelect = doc.getElementById('catalog-price-select');
    if (priceSelect) {
      priceSelect.addEventListener('change', function (e) {
        state.catalogPriceRange = e.target.value;
        renderCatalogExplorer(routine);
      });
    }

    const ffBtn = doc.getElementById('cat-filter-ff');
    if (ffBtn) {
      ffBtn.addEventListener('click', function () {
        state.catalogOnlyFragranceFree = !state.catalogOnlyFragranceFree;
        renderCatalogExplorer(routine);
      });
    }

    const veganBtn = doc.getElementById('cat-filter-vegan');
    if (veganBtn) {
      veganBtn.addEventListener('click', function () {
        state.catalogOnlyVegan = !state.catalogOnlyVegan;
        renderCatalogExplorer(routine);
      });
    }

    const clearBtn = doc.getElementById('cat-clear-filters');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.catalogCategory = 'todos';
        state.catalogVerdict = 'todos';
        state.catalogPriceRange = 'todos';
        state.catalogOnlyFragranceFree = false;
        state.catalogOnlyVegan = false;
        state.catalogQuery = '';
        renderCatalogExplorer(routine);
      });
    }

    el.querySelectorAll('[data-verdict-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.catalogVerdict = btn.getAttribute('data-verdict-tab');
        renderCatalogExplorer(routine);
      });
    });

    el.querySelectorAll('[data-cat-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.catalogCategory = btn.getAttribute('data-cat-tab');
        renderCatalogExplorer(routine);
      });
    });

    el.querySelectorAll('[data-catalog-use]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pid = btn.getAttribute('data-catalog-use');
        const chosen = SkinMatch.CATALOG.find(function (p) { return p.id === pid; });
        applyProductToRoutine(chosen);
      });
    });
  }

  function renderCompatibilityAudit(routine) {
    const el = doc.getElementById('routine-compat-audit');
    if (!el) return;
    const compat = routine.compatibility;

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">' +
        '<h3 style="margin-bottom:0;">Semáforo de Compatibilidad</h3>' +
        '<span class="pill pill--' + (compat.overallStatus === 'rojo' ? 'red' : compat.overallStatus === 'ambar' ? 'amber' : 'green') + '">● ' + escapeHtml(compat.overallLabel) + '</span>' +
      '</div>' +
      '<p class="muted" style="margin-bottom:16px;">' +
        'SkinMatch verifica automáticamente las interacciones entre retinoides, exfoliantes químicos, vitamina C, niacinamida y fotoprotección para proteger tu barrera cutánea.' +
      '</p>' +
      compat.notes
        .map(function (n) {
          return (
            '<div class="compat-note compat-note--' + n.status + '">' +
              '<span class="traffic-dot traffic-dot--' + n.status + '" aria-hidden="true"></span>' +
              '<div>' +
                '<strong style="display:block; margin-bottom:3px; color:var(--text-graphite);">' + escapeHtml(n.title) + '</strong>' +
                '<span style="font-size:0.88rem; color:var(--text-muted);">' + escapeHtml(n.detail) + '</span>' +
              '</div>' +
            '</div>'
          );
        })
        .join('');
  }

  function renderHomeCompatibilityChecker(routine) {
    const el = doc.getElementById('home-compat-checker');
    if (!el) return;

    const isRoutineMode = state.homeCheckerMode === 'routine';
    let interactiveHtml = '';

    if (isRoutineMode) {
      const result = SkinMatch.checkHomeActiveAgainstRoutine(state.selectedHomeActive, routine);
      const statusPillLabel =
        result.overallStatus === 'rojo'
          ? '🔴 Evitar en el mismo paso'
          : result.overallStatus === 'ambar'
            ? '🟡 Separar AM/PM o alternar'
            : '🟢 Compatible con tu rutina';
      const pillClass =
        result.overallStatus === 'rojo' ? 'pill--red' : result.overallStatus === 'ambar' ? 'pill--amber' : 'pill--green';

      interactiveHtml =
        '<p class="muted" style="margin-bottom:10px;">Pulsa un activo que ya tengas en casa para verificar si encaja con tu rutina generada:</p>' +
        '<div class="home-active-grid">' +
          SkinMatch.HOME_ACTIVES.map(function (item) {
            return (
              '<button type="button" class="active-pill-btn ' + (state.selectedHomeActive === item.id ? 'is-active' : '') + '"' +
              ' data-home-active="' + item.id + '">' + escapeHtml(item.label) + '</button>'
            );
          }).join('') +
        '</div>' +
        '<div class="compat-note compat-note--' + result.overallStatus + '" style="flex-direction:column; gap:8px;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; width:100%; flex-wrap:wrap; gap:8px;">' +
            '<span class="pill ' + pillClass + '">' + statusPillLabel + '</span>' +
            '<small class="muted">Evaluado frente a tus ' + routine.packProducts.length + ' productos</small>' +
          '</div>' +
          '<strong style="color:var(--text-graphite);">' + escapeHtml(result.headline) + '</strong>' +
          '<p style="font-size:0.89rem; margin-bottom:4px;"><strong>Cómo integrarlo:</strong> ' + escapeHtml(result.summaryAdvice) + '</p>' +
          (result.interactions.length
            ? '<div style="width:100%; border-top:1px solid rgba(0,0,0,0.08); padding-top:8px; display:grid; gap:6px;">' +
              result.interactions
                .map(function (inter) {
                  return (
                    '<div style="font-size:0.83rem; color:var(--text-muted);">' +
                      '• Con <strong>' + escapeHtml(inter.productName) + '</strong> (' + escapeHtml(inter.routineActiveName) + '): ' +
                      escapeHtml(inter.reason) +
                    '</div>'
                  );
                })
                .join('') +
              '</div>'
            : '') +
        '</div>';
    } else {
      const pairRes = SkinMatch.checkPairCompatibility(state.pairA, state.pairB);
      const pillClass =
        pairRes.status === 'rojo' ? 'pill--red' : pairRes.status === 'ambar' ? 'pill--amber' : 'pill--green';
      const statusText =
        pairRes.status === 'rojo' ? '🔴 Evitar juntos' : pairRes.status === 'ambar' ? '🟡 Precaución / separar' : '🟢 Compatible';

      const buildOptions = function (selectedId) {
        return SkinMatch.HOME_ACTIVES.map(function (a) {
          return '<option value="' + a.id + '" ' + (a.id === selectedId ? 'selected' : '') + '>' + escapeHtml(a.label) + '</option>';
        }).join('');
      };

      interactiveHtml =
        '<p class="muted" style="margin-bottom:10px;">Compara dos ingredientes cosméticos cualquiera al instante:</p>' +
        '<div class="pair-select-row">' +
          '<div>' +
            '<label for="pair-a-select" class="muted" style="display:block; font-size:0.8rem; margin-bottom:4px;">Ingrediente A</label>' +
            '<select id="pair-a-select" class="field-select">' + buildOptions(state.pairA) + '</select>' +
          '</div>' +
          '<div>' +
            '<label for="pair-b-select" class="muted" style="display:block; font-size:0.8rem; margin-bottom:4px;">Ingrediente B</label>' +
            '<select id="pair-b-select" class="field-select">' + buildOptions(state.pairB) + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="compat-note compat-note--' + pairRes.status + '" style="flex-direction:column; gap:8px;">' +
          '<span class="pill ' + pillClass + '">' + statusText + '</span>' +
          '<strong style="color:var(--text-graphite);">' + escapeHtml(pairRes.title) + '</strong>' +
          '<p style="font-size:0.89rem; margin-bottom:2px;">' + escapeHtml(pairRes.reason) + '</p>' +
          '<p style="font-size:0.86rem; color:var(--text-graphite);"><strong>Recomendación:</strong> ' + escapeHtml(pairRes.advice) + '</p>' +
        '</div>';
    }

    el.innerHTML =
      '<h3 style="margin-bottom:6px;">¿Combina con lo que ya tengo en casa?</h3>' +
      '<div class="home-checker-tabs">' +
        '<button type="button" class="btn btn-sm ' + (isRoutineMode ? 'btn-primary' : 'btn-secondary') + '" data-checker-mode="routine">Comprobar frente a mi rutina</button>' +
        '<button type="button" class="btn btn-sm ' + (!isRoutineMode ? 'btn-primary' : 'btn-secondary') + '" data-checker-mode="pair">Comparar 2 ingredientes</button>' +
      '</div>' +
      interactiveHtml;

    el.querySelectorAll('[data-checker-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.homeCheckerMode = btn.getAttribute('data-checker-mode');
        renderHomeCompatibilityChecker(routine);
      });
    });

    el.querySelectorAll('[data-home-active]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedHomeActive = btn.getAttribute('data-home-active');
        renderHomeCompatibilityChecker(routine);
      });
    });

    const selA = doc.getElementById('pair-a-select');
    const selB = doc.getElementById('pair-b-select');
    if (selA) {
      selA.addEventListener('change', function () {
        state.pairA = selA.value;
        renderHomeCompatibilityChecker(routine);
      });
    }
    if (selB) {
      selB.addEventListener('change', function () {
        state.pairB = selB.value;
        renderHomeCompatibilityChecker(routine);
      });
    }
  }

  function renderCheckoutSimulator(routine) {
    const el = doc.getElementById('checkout-simulator');
    if (!el) return;

    const selectedProducts = routine.packProducts.filter(function (p) {
      return state.selectedPackIds[p.id] !== false;
    });

    const productsSubtotal = selectedProducts.reduce(function (acc, p) { return acc + p.price; }, 0);
    const shipping = selectedProducts.length === 0 ? 0 : productsSubtotal >= 40 || state.includeSubscription ? 0 : 3.90;
    const subAmount = state.includeSubscription ? 9.90 : 0;
    const grandTotal = productsSubtotal + shipping + subAmount;

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:18px;">' +
        '<div>' +
          '<span class="eyebrow" style="margin-bottom:8px;">Simulador transparente en euros</span>' +
          '<h2 style="font-size:1.55rem; margin-bottom:4px;">Configura tu Pack SkinMatch</h2>' +
          '<p class="muted">Desmarca cualquier producto que ya tengas en casa: solo compras lo que realmente te falta.</p>' +
        '</div>' +
        '<span class="pill pill--sage">Pack completo: ' + SkinMatch.formatEuro(routine.packTotal) + '</span>' +
      '</div>' +

      '<div class="checkout-grid">' +
        '<div>' +
          routine.packProducts
            .map(function (p) {
              const checked = state.selectedPackIds[p.id] !== false;
              return (
                '<label class="pack-item-row ' + (checked ? '' : 'is-unchecked') + '">' +
                  '<span class="pack-item-left">' +
                    '<input type="checkbox" data-pack-toggle="' + p.id + '" ' + (checked ? 'checked' : '') + '>' +
                    (p.image ? '<img src="' + escapeHtml(p.image) + '" alt="" class="mini-thumb" loading="lazy">' : '') +
                    '<span>' +
                      '<strong style="display:block; color:var(--text-graphite);">' + escapeHtml(p.name) + '</strong>' +
                      '<small class="muted">' + escapeHtml(p.brand) + ' · ' + escapeHtml(p.categoryLabel) + ' · ' + escapeHtml(p.size) + '</small>' +
                    '</span>' +
                  '</span>' +
                  '<strong>' + SkinMatch.formatEuro(p.price) + '</strong>' +
                '</label>'
              );
            })
            .join('') +

          '<label class="sub-upsell-toggle">' +
            '<input type="checkbox" id="toggle-subscription-chk" ' + (state.includeSubscription ? 'checked' : '') + '>' +
            '<span style="flex:1;">' +
              '<span style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:4px;">' +
                '<strong style="color:var(--accent-sage-dark);">Añadir Suscripción «Evoluciona contigo»</strong>' +
                '<span class="pill pill--sage">+9,90 € / mes</span>' +
              '</span>' +
              '<small style="display:block; color:var(--text-muted);">' +
                'Incluye seguimiento mensual de tu piel, reajustes automáticos por estación o brote, avisos de reposición y envío gratuito sin mínimo. Sin permanencia.' +
              '</small>' +
            '</span>' +
          '</label>' +
        '</div>' +

        '<div class="order-summary-box">' +
          '<h3 style="font-size:1.25rem; margin-bottom:12px;">Resumen de tu selección</h3>' +
          '<div class="summary-line">' +
            '<span>Productos seleccionados (' + selectedProducts.length + ')</span>' +
            '<strong>' + SkinMatch.formatEuro(productsSubtotal) + '</strong>' +
          '</div>' +
          '<div class="summary-line">' +
            '<span>Envío estimado</span>' +
            '<span>' + (selectedProducts.length === 0 ? '—' : shipping === 0 ? '<strong style="color:var(--status-green);">Gratis</strong>' : SkinMatch.formatEuro(shipping)) + '</span>' +
          '</div>' +
          (state.includeSubscription
            ? '<div class="summary-line"><span>Suscripción Evoluciona (1.er mes)</span><strong>9,90 €</strong></div>'
            : '') +
          '<div class="summary-line summary-line--total">' +
            '<span>Total estimado hoy</span>' +
            '<span>' + SkinMatch.formatEuro(grandTotal) + '</span>' +
          '</div>' +
          (state.includeSubscription
            ? '<p class="muted" style="font-size:0.8rem; margin-top:4px;">Renovación mensual flexible de 9,90 €/mes cancelable en 1 clic.</p>'
            : '<p class="muted" style="font-size:0.8rem; margin-top:4px;">Envío gratis desde 40 € o al activar la suscripción.</p>') +

          '<button type="button" class="btn btn-primary btn-block" style="margin-top:16px;" id="simulate-order-btn" ' +
            (selectedProducts.length === 0 && !state.includeSubscription ? 'disabled' : '') + '>' +
            'Simular pedido' +
          '</button>' +
          '<p class="muted" style="font-size:0.76rem; text-align:center; margin-top:10px;">' +
            'Prototipo MVP (imágenes de catálogo). En versión final, stock y pedido conectados vía API con proveedores.' +
          '</p>' +
        '</div>' +
      '</div>';

    el.querySelectorAll('[data-pack-toggle]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const id = chk.getAttribute('data-pack-toggle');
        state.selectedPackIds[id] = chk.checked;
        renderCatalogPackBar(routine);
        renderCheckoutSimulator(routine);
      });
    });

    const subChk = doc.getElementById('toggle-subscription-chk');
    if (subChk) {
      subChk.addEventListener('change', function () {
        state.includeSubscription = subChk.checked;
        renderCheckoutSimulator(routine);
      });
    }

    const orderBtn = doc.getElementById('simulate-order-btn');
    if (orderBtn) {
      orderBtn.addEventListener('click', function () {
        openSimulatedOrderModal(selectedProducts, productsSubtotal, shipping, subAmount, grandTotal);
      });
    }
  }

  function openSimulatedOrderModal(products, subtotal, shipping, subAmount, total) {
    const modal = doc.getElementById('order-modal');
    const content = doc.getElementById('order-modal-content');
    if (!modal || !content) return;

    const orderRef = 'SM-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));

    content.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">' +
        '<span class="pill pill--green">✓ Pedido simulado correctamente</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="close-order-modal-x" aria-label="Cerrar">✕</button>' +
      '</div>' +
      '<h2 id="order-modal-title" style="font-size:1.55rem; margin-bottom:6px;">¡Gracias por probar SkinMatch!</h2>' +
      '<p class="muted">Referencia de demostración: <strong>' + orderRef + '</strong> · Prototipo interactivo del Máster (sin cargo real).</p>' +

      '<div style="margin:18px 0; padding:16px; background:var(--bg-ivory); border:1px solid var(--border-hairline); border-radius:12px;">' +
        products
          .map(function (p) {
            return (
              '<div class="summary-line" style="padding:7px 0; gap:10px;">' +
                '<span style="display:flex; align-items:center; gap:10px;">' +
                  (p.image ? '<img src="' + escapeHtml(p.image) + '" alt="" class="mini-thumb mini-thumb--sm">' : '') +
                  '<span>' + escapeHtml(p.name) + '</span>' +
                '</span>' +
                '<strong style="white-space:nowrap;">' + SkinMatch.formatEuro(p.price) + '</strong>' +
              '</div>'
            );
          })
          .join('') +
        (subAmount > 0
          ? '<div class="summary-line" style="padding:5px 0; color:var(--accent-sage-dark);"><span>Suscripción Evoluciona contigo</span><strong>9,90 €/mes</strong></div>'
          : '') +
        '<div class="summary-line" style="padding:5px 0;"><span>Envío</span><span>' + (shipping === 0 ? 'Gratis' : SkinMatch.formatEuro(shipping)) + '</span></div>' +
        '<div class="summary-line summary-line--total"><span>Total simulado</span><span>' + SkinMatch.formatEuro(total) + '</span></div>' +
      '</div>' +

      '<div style="display:flex; gap:10px; flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary" style="flex:1;" id="modal-go-dashboard">Abrir panel Evoluciona contigo →</button>' +
        '<button type="button" class="btn btn-secondary" id="close-order-modal-btn">Seguir aquí</button>' +
      '</div>';

    modal.classList.add('is-open');

    const closeModal = function () { modal.classList.remove('is-open'); };
    doc.getElementById('close-order-modal-x').addEventListener('click', closeModal);
    doc.getElementById('close-order-modal-btn').addEventListener('click', closeModal);
    doc.getElementById('modal-go-dashboard').addEventListener('click', function () {
      closeModal();
      navigateTo('suscripcion');
    });
  }

  function renderPilotValidationCard(routine) {
    const el = doc.getElementById('pilot-validation-card');
    if (!el) return;

    const v = state.validation;
    const renderStars = function (field, currentVal) {
      return [1, 2, 3, 4, 5]
        .map(function (n) {
          return (
            '<button type="button" class="rate-btn ' + (currentVal === n ? 'is-selected' : '') + '"' +
            ' data-val-rate="' + field + '" data-val-num="' + n + '">' + n + ' / 5</button>'
          );
        })
        .join('');
    };

    const buyOptions = ['Muy probable', 'Probable', 'Indeciso/a', 'Poco probable'];
    const subOptions = ['Sí, me suscribiría', 'Lo probaría 1 mes', 'Solo compraría el pack', 'No me interesa'];

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:14px;">' +
        '<div>' +
          '<span class="eyebrow eyebrow--terra" style="margin-bottom:8px;">Validación Piloto · Prototipo</span>' +
          '<h2 style="font-size:1.5rem; margin-bottom:4px;">Ayúdanos a validar SkinMatch en 30 segundos</h2>' +
          '<p class="muted">Tus respuestas se guardan localmente en este dispositivo' +
            (FORM_ENDPOINT_URL ? ' y también se envían al formulario conectado.' : ' y puedes copiar el resumen listo para compartir.') +
          '</p>' +
        '</div>' +
        '<span class="pill pill--neutral">Respuestas en este navegador: ' + state.pilotResponses.length + '</span>' +
      '</div>' +

      '<div class="grid-2">' +
        '<div>' +
          '<div class="validation-field">' +
            '<label>1. ¿Qué utilidad percibes en el diagnóstico y la rutina generada?</label>' +
            '<div class="rating-group">' + renderStars('usefulness', v.usefulness) + '</div>' +
          '</div>' +
          '<div class="validation-field">' +
            '<label>2. ¿Te ha resultado clara la explicación y compatibilidad de ingredientes?</label>' +
            '<div class="rating-group">' + renderStars('clarity', v.clarity) + '</div>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="validation-field">' +
            '<label>3. Intención de compra del pack personalizado (~55 €)</label>' +
            '<div class="toggle-pills">' +
              buyOptions.map(function (opt) {
                return '<button type="button" class="choice-pill ' + (v.buyIntent === opt ? 'is-selected' : '') + '" data-val-choice="buyIntent" data-val-text="' + escapeHtml(opt) + '">' + escapeHtml(opt) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="validation-field">' +
            '<label>4. Interés en la suscripción de seguimiento (9,90 €/mes)</label>' +
            '<div class="toggle-pills">' +
              subOptions.map(function (opt) {
                return '<button type="button" class="choice-pill ' + (v.subInterest === opt ? 'is-selected' : '') + '" data-val-choice="subInterest" data-val-text="' + escapeHtml(opt) + '">' + escapeHtml(opt) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="validation-field">' +
        '<label for="pilot-comment">5. ¿Qué mejorarías o qué te ha parecido más valioso? (opcional)</label>' +
        '<textarea id="pilot-comment" class="field-textarea" placeholder="Ej. Me encantó el semáforo para comprobar mi retinol de casa...">' + escapeHtml(v.comment) + '</textarea>' +
      '</div>' +

      '<div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">' +
        '<button type="button" class="btn btn-primary" id="save-pilot-btn">Guardar valoración</button>' +
        '<button type="button" class="btn btn-secondary" id="copy-pilot-btn">Copiar resumen de validación</button>' +
        '<span class="muted" id="pilot-save-feedback" style="font-size:0.86rem;"></span>' +
      '</div>';

    el.querySelectorAll('[data-val-rate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const field = btn.getAttribute('data-val-rate');
        state.validation[field] = Number(btn.getAttribute('data-val-num'));
        renderPilotValidationCard(routine);
      });
    });

    el.querySelectorAll('[data-val-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const field = btn.getAttribute('data-val-choice');
        state.validation[field] = btn.getAttribute('data-val-text');
        renderPilotValidationCard(routine);
      });
    });

    const commentEl = doc.getElementById('pilot-comment');
    if (commentEl) {
      commentEl.addEventListener('input', function () {
        state.validation.comment = commentEl.value;
      });
    }

    const buildSummaryText = function () {
      const val = state.validation;
      return [
        '=== RESUMEN DE VALIDACIÓN PILOTO — SKINMATCH ===',
        'Fecha: ' + new Date().toLocaleString('es-ES'),
        'Perfil probado: ' + routine.profile.archetype,
        'Importe pack generado: ' + SkinMatch.formatEuro(routine.packTotal),
        '1. Utilidad percibida: ' + (val.usefulness ? val.usefulness + '/5' : 'Sin puntuar'),
        '2. Claridad de ingredientes: ' + (val.clarity ? val.clarity + '/5' : 'Sin puntuar'),
        '3. Intención de compra pack (~55 €): ' + (val.buyIntent || 'Sin responder'),
        '4. Interés suscripción (9,90 €/mes): ' + (val.subInterest || 'Sin responder'),
        '5. Comentario: ' + (val.comment.trim() || 'Ninguno')
      ].join('\n');
    };

    doc.getElementById('save-pilot-btn').addEventListener('click', function () {
      const val = state.validation;
      if (!val.usefulness || !val.clarity || !val.buyIntent || !val.subInterest) {
        showToast('Completa las 4 preguntas rápidas antes de guardar.');
        return;
      }

      const record = {
        timestamp: new Date().toISOString(),
        profile: routine.profile.archetype,
        packTotal: routine.packTotal,
        usefulness: val.usefulness,
        clarity: val.clarity,
        buyIntent: val.buyIntent,
        subInterest: val.subInterest,
        comment: val.comment.trim()
      };

      state.pilotResponses.push(record);
      safeWriteStorage(STORAGE_KEY_PILOT, state.pilotResponses);

      const feedbackEl = doc.getElementById('pilot-save-feedback');
      if (FORM_ENDPOINT_URL && FORM_ENDPOINT_URL.trim()) {
        fetch(FORM_ENDPOINT_URL.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(record)
        })
          .then(function () {
            showToast('¡Valoración guardada y enviada al formulario!');
            if (feedbackEl) feedbackEl.textContent = '✓ Guardada en local y enviada.';
          })
          .catch(function () {
            showToast('Guardada en local (no se pudo contactar con el endpoint externo).');
            if (feedbackEl) feedbackEl.textContent = '✓ Guardada en local.';
          });
      } else {
        showToast('¡Gracias! Valoración guardada en tu navegador.');
      }

      renderPilotValidationCard(routine);
      const updatedFeedback = doc.getElementById('pilot-save-feedback');
      if (updatedFeedback) updatedFeedback.textContent = '✓ Última valoración guardada correctamente.';
    });

    doc.getElementById('copy-pilot-btn').addEventListener('click', function () {
      copyTextToClipboard(buildSummaryText(), 'Resumen de validación copiado al portapapeles.');
    });
  }

  // ==========================================================================
  // VISTA 4: PANEL EVOLUCIONA CONTIGO (SUSCRIPCIÓN 9,90 €/MES)
  // ==========================================================================
  function renderSubscriptionView() {
    const routine = ensureRoutineReady();
    const metaEl = doc.getElementById('dashboard-profile-meta');
    if (metaEl) {
      metaEl.textContent =
        'Perfil activo: ' +
        routine.profile.archetype +
        ' · Plan activo en modo demo · Próxima revisión automática en 12 días.';
    }

    renderReplenishmentPanel(routine);
    renderEvolutionTrackerPanel();
    renderRoutineRecalibratorPanel(routine);
  }

  function renderReplenishmentPanel(routine) {
    const el = doc.getElementById('replenishment-panel');
    if (!el) return;

    const schedule = SkinMatch.buildReplenishmentSchedule(routine.packProducts, state.replenishedDates);

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
        '<h2 style="font-size:1.38rem; margin-bottom:0;">Calendario estimado de reposición</h2>' +
        '<span class="pill pill--sage">Cálculo automático</span>' +
      '</div>' +
      '<p class="muted" style="margin-bottom:16px;">' +
        'Estimamos el consumo real de cada envase según tu pauta AM/PM para avisarte antes de quedarte sin producto.' +
      '</p>' +
      schedule
        .map(function (item) {
          const p = item.product;
          const alertOn = state.replenishAlerts[p.id] !== false;
          const isLow = item.alertStatus === 'pronto';
          return (
            '<div class="replenish-item">' +
              '<div class="replenish-top">' +
                '<div class="replenish-product-info">' +
                  (p.image ? '<img src="' + escapeHtml(p.image) + '" alt="" class="mini-thumb" loading="lazy">' : '') +
                  '<div>' +
                    '<strong style="display:block; color:var(--text-graphite);">' + escapeHtml(p.name) + '</strong>' +
                    '<small class="muted">' + escapeHtml(p.brand) + ' · ' + escapeHtml(p.size) + ' (' + SkinMatch.formatEuro(p.price) + ')</small>' +
                  '</div>' +
                '</div>' +
                '<span class="pill ' + (isLow ? 'pill--amber' : 'pill--green') + '">' +
                  (isLow ? 'Quedan ~' + item.remainingDays + ' días' : '~' + item.remainingDays + ' días') +
                '</span>' +
              '</div>' +
              '<div class="replenish-bar ' + (isLow ? 'replenish-bar--low' : '') + '">' +
                '<span style="width:' + item.percentLeft + '%;"></span>' +
              '</div>' +
              '<div class="replenish-actions">' +
                '<span class="muted">Reposición estimada: <strong>' + escapeHtml(item.estimatedDateLabel) + '</strong></span>' +
                '<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-ghost btn-sm" data-toggle-alert="' + p.id + '">' +
                    (alertOn ? '🔔 Aviso 7d activo' : '🔕 Aviso pausado') +
                  '</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-mark-replenished="' + p.id + '">' +
                    'Marcar repuesto' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        })
        .join('');

    el.querySelectorAll('[data-toggle-alert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-toggle-alert');
        state.replenishAlerts[id] = state.replenishAlerts[id] === false;
        renderReplenishmentPanel(routine);
      });
    });

    el.querySelectorAll('[data-mark-replenished]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-mark-replenished');
        state.replenishedDates[id] = true;
        safeWriteStorage(STORAGE_KEY_REPLENISH, state.replenishedDates);
        renderReplenishmentPanel(routine);
        showToast('Envase renovado: calendario de reposición reiniciado.');
      });
    });
  }

  function buildEvolutionSvg(log) {
    const width = 500;
    const height = 210;
    const padL = 36;
    const padR = 20;
    const padT = 18;
    const padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const pointsCount = log.length;
    const xPos = function (idx) {
      if (pointsCount <= 1) return padL + chartW / 2;
      return padL + (idx / (pointsCount - 1)) * chartW;
    };
    const yPos = function (val) {
      const clamped = Math.max(1, Math.min(5, Number(val) || 1));
      return padT + chartH - ((clamped - 1) / 4) * chartH;
    };

    const buildLinePath = function (key) {
      return log
        .map(function (entry, i) {
          return (i === 0 ? 'M' : 'L') + xPos(i).toFixed(1) + ',' + yPos(entry[key]).toFixed(1);
        })
        .join(' ');
    };

    const gridLines = [1, 2, 3, 4, 5]
      .map(function (lvl) {
        const y = yPos(lvl).toFixed(1);
        return (
          '<line x1="' + padL + '" y1="' + y + '" x2="' + (width - padR) + '" y2="' + y + '" stroke="#E5DCD0" stroke-width="1" stroke-dasharray="3,3"/>' +
          '<text x="' + (padL - 10) + '" y="' + (Number(y) + 4) + '" text-anchor="end" font-size="11" fill="#6E7772">' + lvl + '</text>'
        );
      })
      .join('');

    const xLabels = log
      .map(function (entry, i) {
        return '<text x="' + xPos(i).toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="11" fill="#6E7772">' + escapeHtml(entry.dateLabel) + '</text>';
      })
      .join('');

    const buildDots = function (key, color) {
      return log
        .map(function (entry, i) {
          return '<circle cx="' + xPos(i).toFixed(1) + '" cy="' + yPos(entry[key]).toFixed(1) + '" r="4.2" fill="' + color + '" stroke="#FFFFFF" stroke-width="1.5"/>';
        })
        .join('');
    };

    return (
      '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="auto" role="img" aria-label="Gráfica de evolución de hidratación, calma y claridad de la piel">' +
        gridLines +
        xLabels +
        '<path d="' + buildLinePath('hydration') + '" fill="none" stroke="#4E6B5C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + buildLinePath('calm') + '" fill="none" stroke="#C4785B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + buildLinePath('clarity') + '" fill="none" stroke="#6E7772" stroke-width="2.2" stroke-dasharray="5,3" stroke-linecap="round" stroke-linejoin="round"/>' +
        buildDots('hydration', '#4E6B5C') +
        buildDots('calm', '#C4785B') +
        buildDots('clarity', '#6E7772') +
      '</svg>'
    );
  }

  function renderEvolutionTrackerPanel() {
    const el = doc.getElementById('evolution-tracker-panel');
    if (!el) return;

    const log = state.evolutionLog;
    const first = log[0];
    const last = log[log.length - 1];
    const avgFirst = (first.hydration + first.calm + first.clarity) / 3;
    const avgLast = (last.hydration + last.calm + last.clarity) / 3;
    const improvement = Math.round(((avgLast - avgFirst) / Math.max(avgFirst, 1)) * 100);

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">' +
        '<h2 style="font-size:1.38rem; margin-bottom:0;">Evolución de tu piel</h2>' +
        '<span class="pill ' + (improvement >= 0 ? 'pill--green' : 'pill--amber') + '">' +
          (improvement >= 0 ? '+' + improvement + ' % confort global' : improvement + ' % ajuste recomendado') +
        '</span>' +
      '</div>' +
      '<p class="muted" style="margin-bottom:10px;">Registra en 10 segundos cómo sientes tu piel para detectar mejoras reales y adaptar tus activos.</p>' +

      '<div class="svg-chart-wrap">' +
        '<div class="chart-legend">' +
          '<span><span class="legend-dot" style="background:#4E6B5C;"></span>Hidratación</span>' +
          '<span><span class="legend-dot" style="background:#C4785B;"></span>Calma / sin rojeces</span>' +
          '<span><span class="legend-dot" style="background:#6E7772;"></span>Claridad / textura</span>' +
        '</div>' +
        buildEvolutionSvg(log) +
      '</div>' +

      '<div style="border-top:1px solid var(--border-hairline); padding-top:16px;">' +
        '<h4 style="margin-bottom:4px;">Nuevo registro rápido de hoy</h4>' +
        '<div class="checkin-sliders">' +
          '<div class="slider-box">' +
            '<div style="display:flex; justify-content:space-between; font-size:0.84rem;"><span>Hidratación</span><strong id="lbl-hyd">4.4</strong></div>' +
            '<input type="range" id="rng-hyd" min="1" max="5" step="0.5" value="4.5">' +
          '</div>' +
          '<div class="slider-box">' +
            '<div style="display:flex; justify-content:space-between; font-size:0.84rem;"><span>Calma</span><strong id="lbl-calm">4.5</strong></div>' +
            '<input type="range" id="rng-calm" min="1" max="5" step="0.5" value="4.5">' +
          '</div>' +
          '<div class="slider-box">' +
            '<div style="display:flex; justify-content:space-between; font-size:0.84rem;"><span>Claridad</span><strong id="lbl-clar">4.0</strong></div>' +
            '<input type="range" id="rng-clar" min="1" max="5" step="0.5" value="4.0">' +
          '</div>' +
        '</div>' +
        '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">' +
          '<input type="text" id="evo-note-input" class="field-input" style="flex:1; min-width:190px;" placeholder="Nota opcional (ej. menos brillos esta semana)">' +
          '<button type="button" class="btn btn-primary btn-sm" id="add-evo-btn">Registrar evolución</button>' +
        '</div>' +
      '</div>';

    const bindSlider = function (rngId, lblId) {
      const r = doc.getElementById(rngId);
      const l = doc.getElementById(lblId);
      if (r && l) {
        l.textContent = r.value;
        r.addEventListener('input', function () { l.textContent = r.value; });
      }
    };
    bindSlider('rng-hyd', 'lbl-hyd');
    bindSlider('rng-calm', 'lbl-calm');
    bindSlider('rng-clar', 'lbl-clar');

    doc.getElementById('add-evo-btn').addEventListener('click', function () {
      const hyd = Number(doc.getElementById('rng-hyd').value);
      const calm = Number(doc.getElementById('rng-calm').value);
      const clar = Number(doc.getElementById('rng-clar').value);
      const note = doc.getElementById('evo-note-input').value.trim();

      const nextNum = state.evolutionLog.length + 1;
      state.evolutionLog.push({
        dateLabel: 'Sem ' + nextNum,
        hydration: hyd,
        calm: calm,
        clarity: clar,
        note: note || 'Registro rápido actualizado'
      });
      if (state.evolutionLog.length > 8) {
        state.evolutionLog = state.evolutionLog.slice(-8);
      }
      safeWriteStorage(STORAGE_KEY_EVOLUTION, state.evolutionLog);
      renderEvolutionTrackerPanel();
      showToast('Evolución registrada y gráfica actualizada.');
    });
  }

  function renderRoutineRecalibratorPanel(routine) {
    const el = doc.getElementById('routine-recalibrator-panel');
    if (!el) return;

    const scenarios = Object.keys(SkinMatch.EVOLUTION_SCENARIOS).map(function (k) {
      return SkinMatch.EVOLUTION_SCENARIOS[k];
    });
    const active = SkinMatch.EVOLUTION_SCENARIOS[state.activeScenario] || SkinMatch.EVOLUTION_SCENARIOS.base;

    el.innerHTML =
      '<span class="eyebrow" style="margin-bottom:8px;">Adaptación dinámica en 1 clic</span>' +
      '<h2 style="font-size:1.45rem; margin-bottom:4px;">Reajusta tu rutina ante cambios de estación, clima o sensibilidad puntual</h2>' +
      '<p class="muted">Selecciona qué ha cambiado esta semana para ver cómo SkinMatch recalibra tus pasos sin obligarte a comprar todo desde cero.</p>' +

      '<div class="scenario-pills">' +
        scenarios
          .map(function (sc) {
            return (
              '<button type="button" class="choice-pill ' + (state.activeScenario === sc.id ? 'is-selected' : '') + '"' +
              ' data-scenario-id="' + sc.id + '">' + escapeHtml(sc.label) + '</button>'
            );
          })
          .join('') +
      '</div>' +

      '<div class="scenario-result">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">' +
          '<h3 style="margin-bottom:0; font-size:1.25rem;">' + escapeHtml(active.label) + '</h3>' +
          '<span class="pill pill--terra">' + escapeHtml(active.badge) + '</span>' +
        '</div>' +
        '<p>' + escapeHtml(active.summary) + '</p>' +
        '<ul>' +
          active.changes.map(function (ch) { return '<li>' + escapeHtml(ch) + '</li>'; }).join('') +
        '</ul>' +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:14px; padding-top:12px; border-top:1px solid var(--border-hairline);">' +
          '<span class="muted"><strong>' + escapeHtml(active.metricHint) + '</strong></span>' +
          '<button type="button" class="btn btn-primary btn-sm" id="apply-recalib-btn">Aplicar ajuste a mi plan activo</button>' +
        '</div>' +
      '</div>';

    el.querySelectorAll('[data-scenario-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeScenario = btn.getAttribute('data-scenario-id');
        renderRoutineRecalibratorPanel(routine);
      });
    });

    doc.getElementById('apply-recalib-btn').addEventListener('click', function () {
      showToast('Ajuste «' + active.label + '» aplicado a tu calendario de rutina.');
    });
  }

  // ==========================================================================
  // VISTA 5: DOSSIER DEL PROYECTO (MÁSTER)
  // ==========================================================================
  function renderDossierView() {
    renderDossierRevenueChart();
    renderDossierPilotSummary();
  }

  function renderDossierRevenueChart() {
    const el = doc.getElementById('dossier-revenue-chart');
    if (!el) return;

    const bars = [
      { label: 'Año 1', value: 175000, display: '175.000 €', color: '#A9A299' },
      { label: 'Año 2', value: 420000, display: '420.000 €', color: '#445E50' },
      { label: 'Año 3', value: 850000, display: '850.000 €', color: '#9F5A52' }
    ];
    const maxVal = 900000;
    const width = 460;
    const height = 200;
    const baseLine = 165;
    const maxBarH = 122;

    const svgBars = bars
      .map(function (b, idx) {
        const barW = 84;
        const x = 48 + idx * 140;
        const h = Math.round((b.value / maxVal) * maxBarH);
        const y = baseLine - h;
        return (
          '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="8" fill="' + b.color + '"/>' +
          '<text x="' + (x + barW / 2) + '" y="' + (y - 8) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#1E2421">' + b.display + '</text>' +
          '<text x="' + (x + barW / 2) + '" y="' + (baseLine + 20) + '" text-anchor="middle" font-size="12" fill="#4B544F">' + b.label + '</text>'
        );
      })
      .join('');

    el.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="auto" role="img" aria-label="Proyección de facturación años 1 a 3: 175.000 €, 420.000 € y 850.000 €">' +
        '<line x1="24" y1="' + baseLine + '" x2="' + (width - 24) + '" y2="' + baseLine + '" stroke="#CFC3B3" stroke-width="1.2"/>' +
        svgBars +
      '</svg>';
  }

  function renderDossierPilotSummary() {
    const el = doc.getElementById('dossier-pilot-summary');
    if (!el) return;

    const list = state.pilotResponses;
    if (!list.length) {
      el.innerHTML =
        '<h3>Datos de validación piloto en este navegador</h3>' +
        '<p class="muted">Todavía no se ha registrado ninguna respuesta en el cuestionario de validación situado al final de la vista <strong>Mi Rutina</strong>.</p>' +
        '<div style="margin-top:14px;">' +
          '<a href="#rutina" class="btn btn-secondary btn-sm">Ir al cuestionario de validación →</a>' +
        '</div>';
      return;
    }

    const avgUse = (list.reduce(function (s, r) { return s + r.usefulness; }, 0) / list.length).toFixed(1);
    const avgClarity = (list.reduce(function (s, r) { return s + r.clarity; }, 0) / list.length).toFixed(1);
    const buyPos = Math.round(
      (list.filter(function (r) { return r.buyIntent === 'Muy probable' || r.buyIntent === 'Probable'; }).length / list.length) * 100
    );
    const subPos = Math.round(
      (list.filter(function (r) { return r.subInterest === 'Sí, me suscribiría' || r.subInterest === 'Lo probaría 1 mes'; }).length / list.length) * 100
    );

    el.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">' +
        '<h3 style="margin-bottom:0;">Validación piloto recogida (local)</h3>' +
        '<span class="pill pill--green">' + list.length + ' respuesta(s)</span>' +
      '</div>' +
      '<div class="grid-2" style="gap:12px; margin-bottom:14px;">' +
        '<div class="active-item"><strong>' + avgUse + ' / 5</strong><br><span class="muted">Utilidad percibida</span></div>' +
        '<div class="active-item"><strong>' + avgClarity + ' / 5</strong><br><span class="muted">Claridad de ingredientes</span></div>' +
        '<div class="active-item"><strong>' + buyPos + ' %</strong><br><span class="muted">Intención compra pack (~55 €)</span></div>' +
        '<div class="active-item"><strong>' + subPos + ' %</strong><br><span class="muted">Interés suscripción (9,90 €)</span></div>' +
      '</div>' +
      '<div style="display:flex; gap:10px; flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="dossier-copy-all">Copiar todas las respuestas</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="dossier-clear-pilot">Limpiar registros locales</button>' +
      '</div>';

    doc.getElementById('dossier-copy-all').addEventListener('click', function () {
      const report =
        '=== INFORME VALIDACIÓN PILOTO SKINMATCH (' + list.length + ' respuestas) ===\n' +
        'Media utilidad: ' + avgUse + '/5 | Media claridad: ' + avgClarity + '/5\n' +
        'Intención compra pack (~55 €): ' + buyPos + '% | Interés suscripción (9,90 €): ' + subPos + '%\n\n' +
        list
          .map(function (r, idx) {
            return (
              '#' + (idx + 1) + ' (' + r.profile + '): Utilidad ' + r.usefulness + '/5, Claridad ' + r.clarity + '/5, Compra: ' + r.buyIntent + ', Suscripción: ' + r.subInterest + (r.comment ? ' | Nota: ' + r.comment : '')
            );
          })
          .join('\n');
      copyTextToClipboard(report, 'Informe completo de validación copiado.');
    });

    doc.getElementById('dossier-clear-pilot').addEventListener('click', function () {
      state.pilotResponses = [];
      safeWriteStorage(STORAGE_KEY_PILOT, []);
      renderDossierPilotSummary();
      showToast('Registros locales de validación eliminados.');
    });
  }

  // ==========================================================================
  // INICIALIZACIÓN GLOBAL Y EVENTOS
  // ==========================================================================
  function bindGlobalEvents() {
    // Menú hamburguesa en móvil
    const menuBtn = doc.getElementById('mobile-menu-btn');
    const mainNav = doc.getElementById('main-nav');
    if (menuBtn && mainNav) {
      menuBtn.addEventListener('click', function () {
        const isOpen = mainNav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    // Botones de acceso directo al caso de Laura
    doc.querySelectorAll('[data-load-laura]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadLauraPreset(btn.getAttribute('data-load-laura'));
      });
    });

    // Cerrar modales haciendo clic fuera o pulsando Escape
    const orderModal = doc.getElementById('order-modal');
    const swapModal = doc.getElementById('swap-modal');
    [orderModal, swapModal].forEach(function (m) {
      if (m) {
        m.addEventListener('click', function (e) {
          if (e.target === m) m.classList.remove('is-open');
        });
      }
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (orderModal && orderModal.classList.contains('is-open')) orderModal.classList.remove('is-open');
        if (swapModal && swapModal.classList.contains('is-open')) swapModal.classList.remove('is-open');
      }
    });

    // Filtros interactivos de la estantería de portada (Kylie × Rhode)
    doc.querySelectorAll('[data-shelf-skin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.homeShelfSkin = btn.getAttribute('data-shelf-skin');
        renderHomeShelf();
      });
    });

    // Escuchar cambios de hash para navegación SPA
    global.addEventListener('hashchange', function () {
      renderCurrentView(getViewFromHash());
    });
  }

  function init() {
    loadPersistedState();
    ensureRoutineReady();
    bindGlobalEvents();
    renderCurrentView(getViewFromHash());
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
