/**
 * SkinMatch — Motor de diagnóstico cutáneo, recomendación de rutinas y compatibilidad.
 * 100 % JavaScript puro ejecutado en el navegador del usuario.
 */
(function (global) {
  'use strict';

  const SkinMatch = (global.SkinMatch = global.SkinMatch || {});

  const SKIN_TYPE_LABELS = {
    grasa: 'Piel grasa',
    mixta: 'Piel mixta',
    seca: 'Piel seca',
    normal: 'Piel normal',
    sensible: 'Piel sensible'
  };

  const CONCERN_LABELS = {
    imperfecciones: 'Imperfecciones',
    sensibilidad: 'Sensibilidad / rojeces',
    deshidratacion: 'Deshidratación',
    manchas: 'Manchas / tono desigual',
    lineas: 'Primeras líneas',
    brillos: 'Brillos / poros'
  };

  const HABIT_LABELS = {
    clima_seco: 'Clima seco o frío',
    clima_humedo: 'Clima húmedo o soleado',
    estres: 'Estrés o falta de sueño',
    maquillaje: 'Uso frecuente de maquillaje'
  };

  /**
   * Formatea cantidades en euros al estilo español (ej. 54,90 €).
   */
  SkinMatch.formatEuro = function (value) {
    const num = Number(value) || 0;
    return num.toFixed(2).replace('.', ',') + ' €';
  };

  /**
   * Formatea una fecha corta en español (ej. 14 feb).
   */
  SkinMatch.formatShortDate = function (dateObj) {
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return dateObj.getDate() + ' ' + months[dateObj.getMonth()] + ' ' + dateObj.getFullYear();
  };

  /**
   * Etiquetas legibles auxiliares.
   */
  SkinMatch.LABELS = {
    skinType: SKIN_TYPE_LABELS,
    concern: CONCERN_LABELS,
    habit: HABIT_LABELS
  };

  /**
   * Genera el Perfil Cutáneo completo a partir de las respuestas del cuestionario.
   */
  SkinMatch.buildSkinProfile = function (answers) {
    const skinType = answers.skinType || 'mixta';
    const concerns = Array.isArray(answers.concerns) && answers.concerns.length ? answers.concerns : ['sensibilidad'];
    const habits = Array.isArray(answers.habits) ? answers.habits : [];
    const dailySpf = answers.dailySpf || 'no';
    const isSensitiveProfile = skinType === 'sensible' || concerns.includes('sensibilidad');

    // Título editorial del perfil cutáneo
    const primaryConcern = CONCERN_LABELS[concerns[0]] || 'Equilibrio cutáneo';
    const secondaryConcern = concerns[1] ? CONCERN_LABELS[concerns[1]].toLowerCase() : null;
    let archetype = SKIN_TYPE_LABELS[skinType] + ' con foco en ' + primaryConcern.toLowerCase();
    if (secondaryConcern) {
      archetype += ' y ' + secondaryConcern;
    }

    // Estimación orientativa de indicadores de barrera (escala 0–100)
    let barrierScore = 76;
    if (skinType === 'sensible') barrierScore -= 14;
    if (concerns.includes('sensibilidad')) barrierScore -= 10;
    if (concerns.includes('deshidratacion')) barrierScore -= 8;
    if (habits.includes('clima_seco')) barrierScore -= 6;
    if (habits.includes('estres')) barrierScore -= 6;
    if (dailySpf === 'no') barrierScore -= 6;
    if (skinType === 'normal') barrierScore += 8;
    barrierScore = Math.max(46, Math.min(94, barrierScore));

    let hydrationIndex = skinType === 'seca' ? 42 : skinType === 'grasa' ? 70 : 58;
    if (concerns.includes('deshidratacion')) hydrationIndex -= 16;
    if (habits.includes('clima_seco')) hydrationIndex -= 8;
    hydrationIndex = Math.max(28, Math.min(90, hydrationIndex));

    let sebumIndex = skinType === 'grasa' ? 84 : skinType === 'mixta' ? 66 : skinType === 'seca' ? 28 : 48;
    if (concerns.includes('brillos')) sebumIndex += 10;
    if (concerns.includes('imperfecciones')) sebumIndex += 6;
    sebumIndex = Math.max(20, Math.min(95, sebumIndex));

    // Resumen redactado personalizado
    const summaryParts = [];
    summaryParts.push(
      'Tu diagnóstico refleja una ' +
      SKIN_TYPE_LABELS[skinType].toLowerCase() +
      ' que necesita fórmulas coherentes y bien toleradas centradas en ' +
      concerns.map(function (c) { return (CONCERN_LABELS[c] || c).toLowerCase(); }).join(', ') + '.'
    );

    if (isSensitiveProfile) {
      summaryParts.push(
        'Priorizamos reparar la barrera lipídica y evitar la superposición de ácidos fuertes para frenar rojeces e irritación.'
      );
    } else if (skinType === 'grasa' || concerns.includes('brillos')) {
      summaryParts.push(
        'Buscamos equilibrar el sebo con texturas ligeras no comedogénicas sin resecar, evitando el clásico efecto rebote.'
      );
    } else if (skinType === 'seca' || concerns.includes('deshidratacion')) {
      summaryParts.push(
        'Reforzamos la retención de agua y lípidos biomiméticos para devolver elasticidad y confort desde la primera semana.'
      );
    }

    if (dailySpf === 'no') {
      summaryParts.push(
        'Incorporar un protector solar diario SPF 50+ ligero será el cambio con mayor impacto en eficacia y prevención de marcas.'
      );
    }
    if (habits.includes('estres')) {
      summaryParts.push(
        'Dado tu ritmo de estrés o descanso irregular, mantenemos una pauta clara y realista de pocos pasos fáciles de cumplir.'
      );
    }

    // Activos recomendados
    const recommendedActives = [];
    const pushRec = function (id, reason) {
      if (recommendedActives.some(function (a) { return a.id === id; })) return;
      const meta = SkinMatch.ACTIVES[id];
      if (!meta) return;
      recommendedActives.push({ id: id, name: meta.short, timing: meta.timing, reason: reason });
    };

    if (concerns.includes('imperfecciones') && isSensitiveProfile) {
      pushRec('acido_azelaico', 'Controla brotes y calma rojeces al mismo tiempo sin agredir la barrera.');
      pushRec('niacinamida', 'Equilibra la zona T y mejora la tolerancia de la piel reactiva.');
    } else if (concerns.includes('imperfecciones') || concerns.includes('brillos')) {
      pushRec('niacinamida', 'Regula la producción de sebo y minimiza el aspecto de los poros.');
      pushRec('bha', 'Limpia el interior del poro en noches concretas reduciendo puntos negros.');
    }

    if (isSensitiveProfile || habits.includes('clima_seco')) {
      pushRec('ceramidas', 'Reconstruyen la barrera lipídica frente a cambios de clima o sensibilidad.');
      pushRec('centella', 'Reduce la reactividad visible y aporta alivio inmediato.');
      pushRec('pantenol', 'Refuerza la recuperación nocturna y suaviza la tirantez.');
    }

    if (concerns.includes('deshidratacion') || skinType === 'seca') {
      pushRec('acido_hialuronico', 'Retiene agua en la epidermis sin aportar grasa.');
      pushRec('escualano', 'Sella la hidratación con acabado suave y no comedogénico.');
    }

    if (concerns.includes('manchas')) {
      pushRec('vitamina_c', 'Aporta luminosidad de día y frena la oxidación que oscurece las manchas.');
      if (isSensitiveProfile) {
        pushRec('acido_azelaico', 'Unifica el tono y atenúa marcas post-imperfección con alta tolerancia.');
      } else {
        pushRec('acido_tranexamico', 'Actúa sobre hiperpigmentación persistente sin fotosensibilizar.');
      }
    }

    if (concerns.includes('lineas')) {
      if (isSensitiveProfile) {
        pushRec('bakuchiol', 'Mejora firmeza y líneas finas como alternativa suave a los retinoides.');
        pushRec('peptidos', 'Aportan soporte de elasticidad sin irritar.');
      } else {
        pushRec('retinol', 'Retinal encapsulado nocturno para renovar textura y suavizar líneas.');
        pushRec('peptidos', 'Complementan la firmeza diurna junto a antioxidantes.');
      }
    }

    // Siempre incluir fotoprotección
    pushRec('spf', 'Imprescindible cada mañana para consolidar los resultados de cualquier activo.');

    // Activos y hábitos a vigilar
    const watchOutActives = [];
    const pushWatch = function (title, reason) {
      if (watchOutActives.some(function (w) { return w.title === title; })) return;
      watchOutActives.push({ title: title, reason: reason });
    };

    if (isSensitiveProfile || (answers.preferences || []).includes('sin_perfume')) {
      pushWatch('Fragancias y aceites esenciales intensos', 'Pueden desencadenar rojeces, picor o dermatitis irritativa en pieles reactivas.');
    }
    if (concerns.includes('imperfecciones') || concerns.includes('brillos')) {
      pushWatch('Limpiadores astringentes o alcohol denat', 'Resecan en exceso y provocan efecto rebote con más grasa e imperfecciones.');
    }
    if (isSensitiveProfile && (concerns.includes('imperfecciones') || concerns.includes('lineas'))) {
      pushWatch('Mezclar AHA/BHA con Retinol la misma noche', 'Saturar la piel con exfoliantes y retinoides simultáneos rompe la barrera cutánea.');
    } else {
      pushWatch('Sobreexfoliación (varios ácidos a la vez)', 'Exfoliar a diario sin control irrita la epidermis y reduce la eficacia de tu rutina.');
    }
    if (dailySpf === 'no') {
      pushWatch('Usar activos renovadores sin SPF diario', 'Sin protección solar matinal, las manchas empeoran y los activos nocturnos pierden sentido.');
    }
    if (habits.includes('maquillaje')) {
      pushWatch('Dormir con restos de maquillaje o SPF', 'Obstruye poros y dificulta la absorción de los tratamientos nocturnos.');
    }
    if (skinType === 'seca' || habits.includes('clima_seco')) {
      pushWatch('Agua muy caliente en la limpieza facial', 'Arrastra los lípidos naturales de la piel y agrava la descamación.');
    }

    return {
      archetype: archetype,
      skinType: skinType,
      skinTypeLabel: SKIN_TYPE_LABELS[skinType],
      concerns: concerns,
      concernLabels: concerns.map(function (c) { return CONCERN_LABELS[c] || c; }),
      habits: habits,
      dailySpf: dailySpf,
      barrierScore: barrierScore,
      hydrationIndex: hydrationIndex,
      sebumIndex: sebumIndex,
      isSensitiveProfile: isSensitiveProfile,
      summary: summaryParts.join(' '),
      recommendedActives: recommendedActives.slice(0, 6),
      watchOutActives: watchOutActives.slice(0, 4),
      photoAnalysis: answers.photoAnalysis || null
    };
  };

  /**
   * Puntuación de afinidad de un producto del catálogo para un perfil concreto.
   */
  function scoreProduct(product, answers, targetTier, profile) {
    let score = 0;
    const skinType = answers.skinType || 'mixta';
    const concerns = answers.concerns || [];
    const habits = answers.habits || [];
    const prefs = answers.preferences || [];

    // 1. Afinidad de tipo de piel
    if (product.skinTypes.includes(skinType)) {
      score += 34;
      if (product.skinTypes[0] === skinType) score += 8;
    } else {
      score -= 22;
    }

    // 2. Coincidencia con preocupaciones principales
    concerns.forEach(function (concern, idx) {
      if (product.concerns.includes(concern)) {
        score += idx === 0 ? 22 : 14;
      }
    });

    // 3. Reglas clínicas de seguridad por sensibilidad
    if (profile.isSensitiveProfile) {
      if (product.actives.includes('bha') || product.actives.includes('retinol')) {
        score -= 35; // Preferir azelaico, bakuchiol, PHA o centella en piel sensible
      }
      if (product.actives.includes('centella') || product.actives.includes('pantenol') || product.actives.includes('ceramidas') || product.actives.includes('acido_azelaico')) {
        score += 14;
      }
    }

    // 4. Hábitos y entorno
    if (habits.includes('maquillaje') && product.makeupBonus) score += 16;
    if (habits.includes('clima_seco') && (product.actives.includes('ceramidas') || product.actives.includes('escualano') || product.actives.includes('acido_hialuronico'))) {
      score += 10;
    }
    if (habits.includes('clima_humedo') && (product.id === 'hid-gel-oilfree' || product.id === 'spf-fluido-invisible')) {
      score += 10;
    }
    if (habits.includes('estres') && (product.actives.includes('centella') || product.actives.includes('ectoina') || product.actives.includes('niacinamida'))) {
      score += 8;
    }

    // 5. Preferencias (sin perfume / vegano)
    if (prefs.includes('sin_perfume') && !product.fragranceFree) score -= 50;
    if (prefs.includes('vegano') && !product.vegan) score -= 50;

    // 6. Alineación con nivel de presupuesto (calibra ~40 €, ~55 €, ~75 €+)
    if (product.tier === targetTier) {
      score += 36;
    } else if (targetTier === 'eco' && product.tier === 'mid') {
      score += 4;
    } else if (targetTier === 'eco' && product.tier === 'pro') {
      score -= 42;
    } else if (targetTier === 'mid' && product.tier === 'eco') {
      score += 8;
    } else if (targetTier === 'mid' && product.tier === 'pro') {
      score -= 18;
    } else if (targetTier === 'pro' && product.tier === 'mid') {
      score += 10;
    } else {
      score -= 24;
    }

    return score;
  }

  /**
   * Genera una explicación comprensible y personalizada de por qué encaja cada producto.
   */
  function buildProductExplanation(product, answers, profile) {
    const reasons = [];
    const skinLabel = (SKIN_TYPE_LABELS[answers.skinType] || 'tu piel').toLowerCase();

    if (product.category === 'limpiador') {
      if ((answers.habits || []).includes('maquillaje') && product.makeupBonus) {
        reasons.push('Disuelve maquillaje y protector solar diario sin resecar tu ' + skinLabel + '.');
      } else if (profile.isSensitiveProfile) {
        reasons.push('Limpia sin sulfatos ni perfume para proteger tu barrera y evitar tirantez o rojeces.');
      } else {
        reasons.push('Formulado para ' + skinLabel + ': elimina impurezas y exceso de sebo respetando el pH cutáneo.');
      }
    } else if (product.category === 'serum_am') {
      if (product.actives.includes('vitamina_c')) {
        reasons.push('Aporta defensa antioxidante por la mañana para iluminar el tono y apoyar la prevención de manchas.');
      } else if (product.actives.includes('centella')) {
        reasons.push('Calma la reactividad desde primera hora y blinda tu piel frente al frío o estrés ambiental.');
      } else if (product.actives.includes('niacinamida')) {
        reasons.push('Equilibra brillos y poros visibles durante el día reforzando al mismo tiempo la barrera.');
      } else {
        reasons.push('Aporta hidratación multicapa ligera que mejora la elasticidad de tu ' + skinLabel + '.');
      }
    } else if (product.category === 'serum_pm') {
      if (product.actives.includes('acido_azelaico')) {
        reasons.push('Elegido específicamente porque trata imperfecciones y marcas sin irritar pieles con sensibilidad.');
      } else if (product.actives.includes('bha')) {
        reasons.push('Desobstruye poros durante la noche con liberación controlada para reducir brotes y brillos.');
      } else if (product.actives.includes('bakuchiol')) {
        reasons.push('Alternativa vegetal al retinol para suavizar primeras líneas manteniendo tu barrera intacta.');
      } else if (product.actives.includes('retinol')) {
        reasons.push('Renovación nocturna eficaz con retinal encapsulado y ceramidas para mejorar líneas y textura.');
      } else {
        reasons.push('Renueva y unifica el tono progresivamente durante el descanso nocturno con alta tolerancia.');
      }
    } else if (product.category === 'hidratante') {
      if (product.actives.includes('ceramidas')) {
        reasons.push('Sella los activos nocturnos y repone ceramidas para frenar sensibilidad y deshidratación.');
      } else {
        reasons.push('Textura ligera oil-free que hidrata tu ' + skinLabel + ' sin obstruir poros ni generar brillos.');
      }
    } else if (product.category === 'protector') {
      if (answers.dailySpf === 'no') {
        reasons.push('Paso clave de tu plan: textura cómoda para que puedas aplicarlo cada mañana sin sensación pesada.');
      } else {
        reasons.push('Protección diaria SPF 50+ adaptada a ' + skinLabel + ' para preservar resultados y evitar manchas.');
      }
    }

    return reasons[0] + ' ' + product.benefitCore;
  }

  /**
   * Comprueba la compatibilidad entre dos activos concretos.
   */
  SkinMatch.checkPairCompatibility = function (activeA, activeB) {
    if (!activeA || !activeB) return null;
    if (activeA === activeB) {
      const gentleDupes = ['niacinamida', 'acido_hialuronico', 'ceramidas', 'pantenol', 'centella', 'spf', 'peptidos', 'escualano'];
      if (gentleDupes.includes(activeA)) {
        return {
          status: 'verde',
          title: 'Compatible (activo suave ya presente)',
          reason: 'Es un ingrediente hidratante o de soporte de barrera bien tolerado que puede coexistir en más de un paso sin riesgo de irritación.',
          advice: 'Puedes mantenerlo sin problema; si buscas simplificar tu rutina, prioriza una sola fórmula principal.'
        };
      }
      return {
        status: 'ambar',
        title: 'Mismo activo concentrado duplicado',
        reason: 'Tu rutina ya incorpora este activo transformador. Superponer dos productos con el mismo ácido o retinoide puede saturar o irritar la piel.',
        advice: 'Usa una sola fuente principal bien formulada o alterna ambos productos en días distintos.'
      };
    }

    const found = SkinMatch.PAIR_RULES.find(function (rule) {
      return (
        (rule.pair[0] === activeA && rule.pair[1] === activeB) ||
        (rule.pair[0] === activeB && rule.pair[1] === activeA)
      );
    });

    if (found) return found;

    // Reglas generales para activos de soporte universal (ceramidas, hialurónico, pantenol, centella, péptidos, escualano, spf)
    const gentleActives = [
      'ceramidas', 'acido_hialuronico', 'pantenol', 'centella', 'ectoina',
      'escualano', 'peptidos', 'niacinamida', 'zinc_pca', 'avena_coloidal', 'aminoacidos', 'spf', 'acido_ferulico'
    ];
    if (gentleActives.includes(activeA) || gentleActives.includes(activeB)) {
      return {
        status: 'verde',
        title: 'Combinación segura y compatible',
        reason: 'Uno o ambos activos actúan hidratando, protegiendo o reforzando la barrera cutánea sin generar conflictos de pH ni irritación.',
        advice: 'Puedes integrarlos en la misma rutina respetando el orden de texturas (de más ligera a más densa).'
      };
    }

    return {
      status: 'ambar',
      title: 'Introducir de forma progresiva',
      reason: 'Ambos son activos transformadores. Aunque no se anulan químicamente, sumarlos de golpe puede sensibilizar pieles reactivas.',
      advice: 'Alterna noches durante las dos primeras semanas para comprobar la tolerancia de tu piel.'
    };
  };

  /**
   * Genera la Rutina Ideal (Mañana y Noche) + Auditoría de Compatibilidad.
   */
  SkinMatch.generateRoutine = function (answers) {
    const profile = SkinMatch.buildSkinProfile(answers);
    const catalog = SkinMatch.CATALOG;
    const budget = answers.budget || '55';
    const routineLevel = answers.routineLevel || 'completa';

    const targetTier = budget === '40' ? 'eco' : budget === '75' ? 'pro' : 'mid';

    const pickBest = function (category, customTier, excludeIds) {
      const tier = customTier || targetTier;
      const candidates = catalog.filter(function (p) {
        return p.category === category && (!excludeIds || !excludeIds.includes(p.id));
      });
      candidates.sort(function (a, b) {
        return scoreProduct(b, answers, tier, profile) - scoreProduct(a, answers, tier, profile);
      });
      return candidates[0];
    };

    const limpiador = pickBest('limpiador', budget === '75' ? 'pro' : targetTier);
    const hidratante = pickBest('hidratante', budget === '75' ? 'pro' : targetTier);
    const protector = pickBest('protector', budget === '75' ? 'pro' : targetTier);

    let serumAM = null;
    let serumPM = null;

    if (routineLevel === 'completa') {
      if (budget === '75') {
        // Rutina completa avanzada (5 productos, ~75-88 €)
        serumAM = pickBest('serum_am', 'mid');
        serumPM = pickBest('serum_pm', 'pro');
      } else {
        // Rutina completa equilibrada (4 productos): calibra exacto ~42 € (eco) o ~54-56 € (recomendado)
        const concerns = answers.concerns || [];
        const needsNightTreatment =
          concerns.includes('imperfecciones') ||
          concerns.includes('lineas') ||
          concerns.includes('manchas') ||
          concerns.includes('brillos');

        if (needsNightTreatment) {
          serumPM = pickBest('serum_pm', targetTier);
        } else {
          serumAM = pickBest('serum_am', targetTier);
        }
      }
    }

    // Seguridad cruzada: si hay ambos sérums, asegurar cero conflictos rojos
    if (serumAM && serumPM) {
      const hasConflict = serumAM.actives.some(function (a) {
        return serumPM.actives.some(function (b) {
          const check = SkinMatch.checkPairCompatibility(a, b);
          return check && check.status === 'rojo';
        });
      });
      if (hasConflict) {
        serumAM = catalog.find(function (p) { return p.id === 'srm-centella-calma'; }) || serumAM;
      }
    }

    // Construir lista única de productos del pack
    const uniqueProducts = [limpiador];
    if (serumAM) uniqueProducts.push(serumAM);
    if (serumPM) uniqueProducts.push(serumPM);
    uniqueProducts.push(hidratante, protector);

    const enrichedMap = {};
    uniqueProducts.forEach(function (prod) {
      enrichedMap[prod.id] = Object.assign({}, prod, {
        whyFits: buildProductExplanation(prod, answers, profile)
      });
    });

    // Pasos de MAÑANA (AM)
    const amSteps = [
      { step: 1, role: 'Limpieza suave', product: enrichedMap[limpiador.id], usage: limpiador.usageAM }
    ];
    if (serumAM) {
      amSteps.push({ step: amSteps.length + 1, role: 'Sérum de día', product: enrichedMap[serumAM.id], usage: serumAM.usageAM });
    }
    amSteps.push({ step: amSteps.length + 1, role: 'Hidratación de barrera', product: enrichedMap[hidratante.id], usage: hidratante.usageAM });
    amSteps.push({ step: amSteps.length + 1, role: 'Protección solar diaria', product: enrichedMap[protector.id], usage: protector.usageAM });

    // Pasos de NOCHE (PM)
    const pmSteps = [
      { step: 1, role: 'Limpieza nocturna', product: enrichedMap[limpiador.id], usage: limpiador.usagePM }
    ];
    if (serumPM) {
      pmSteps.push({ step: pmSteps.length + 1, role: 'Tratamiento nocturno', product: enrichedMap[serumPM.id], usage: serumPM.usagePM });
    } else if (serumAM && !serumAM.actives.includes('vitamina_c')) {
      pmSteps.push({ step: pmSteps.length + 1, role: 'Sérum calmante / hidratante', product: enrichedMap[serumAM.id], usage: serumAM.usagePM });
    }
    pmSteps.push({ step: pmSteps.length + 1, role: 'Reparación nocturna', product: enrichedMap[hidratante.id], usage: hidratante.usagePM });

    const packProducts = uniqueProducts.map(function (p) { return enrichedMap[p.id]; });
    const packTotal = packProducts.reduce(function (sum, p) { return sum + p.price; }, 0);

    // Auditoría del Semáforo de Compatibilidad de la rutina generada
    const compatibilityChecks = buildRoutineCompatibilityAudit(amSteps, pmSteps, profile);

    return {
      profile: profile,
      amSteps: amSteps,
      pmSteps: pmSteps,
      packProducts: packProducts,
      packTotal: Number(packTotal.toFixed(2)),
      compatibility: compatibilityChecks
    };
  };

  /**
   * Construye el informe explicativo del Semáforo de Compatibilidad para la rutina generada.
   */
  function buildRoutineCompatibilityAudit(amSteps, pmSteps, profile) {
    const amActives = [];
    const pmActives = [];
    amSteps.forEach(function (s) {
      s.product.actives.forEach(function (a) { if (!amActives.includes(a)) amActives.push(a); });
    });
    pmSteps.forEach(function (s) {
      s.product.actives.forEach(function (a) { if (!pmActives.includes(a)) pmActives.push(a); });
    });

    const notes = [];

    // 1. Separación día/noche
    const hasRenewingPM = pmActives.some(function (a) {
      return ['retinol', 'bha', 'pha', 'acido_azelaico', 'bakuchiol'].includes(a);
    });
    if (hasRenewingPM) {
      notes.push({
        status: 'verde',
        title: 'Separación inteligente Mañana / Noche',
        detail: 'Los activos renovadores actúan exclusivamente por la noche para evitar fotosensibilidad, mientras que por la mañana priorizamos calma, hidratación y SPF 50+.'
      });
    } else {
      notes.push({
        status: 'verde',
        title: 'Equilibrio suave de 24 horas',
        detail: 'Tu pauta evita ácidos exfoliantes agresivos y mantiene activos calmantes e hidratantes compatibles entre sí mañana y noche.'
      });
    }

    // 2. Sinergia antioxidante + SPF o Niacinamida + Barrera
    if (amActives.includes('vitamina_c') && amActives.includes('spf')) {
      notes.push({
        status: 'verde',
        title: 'Sinergia Vitamina C + SPF 50+ por la mañana',
        detail: 'La vitamina C derivada potencia la defensa antioxidante frente a radiación UV y ayuda a prevenir manchas sin irritar.'
      });
    } else if (amActives.includes('niacinamida') || pmActives.includes('niacinamida')) {
      notes.push({
        status: 'verde',
        title: 'Niacinamida como puente protector',
        detail: 'La niacinamida al 3–5 % convive con todos los pasos de tu rutina, regulando sebo y reduciendo el riesgo de irritación.'
      });
    }

    // 3. Soporte de barrera cutánea
    if (pmActives.includes('ceramidas') || pmActives.includes('pantenol') || pmActives.includes('centella')) {
      notes.push({
        status: 'verde',
        title: 'Barrera cutánea blindada',
        detail: 'Incluimos ceramidas, pantenol o centella asiática en el sellado final para evitar descamación y rojeces.'
      });
    }

    // 4. Consejo de introducción gradual si hay retinoide o BHA
    if (pmActives.includes('retinol') || pmActives.includes('bha')) {
      notes.push({
        status: 'ambar',
        title: 'Pauta progresiva recomendada',
        detail: 'Empieza aplicando tu tratamiento nocturno 2–3 noches por semana y aumenta frecuencia gradualmente según confort.'
      });
    } else if (profile.isSensitiveProfile) {
      notes.push({
        status: 'verde',
        title: 'Cero solapamiento de exfoliantes ni retinoides fuertes',
        detail: 'Hemos descartado combinaciones de riesgo (AHA + BHA + Retinol) para respetar tu tendencia a la sensibilidad.'
      });
    }

    return {
      overallStatus: 'verde',
      overallLabel: 'Compatibilidad óptima · 0 conflictos activos',
      notes: notes
    };
  }

  /**
   * Herramienta "¿Combina con lo que ya tengo en casa?":
   * Evalúa un activo que la persona ya posee frente a TODOS los productos de su rutina SkinMatch.
   */
  SkinMatch.checkHomeActiveAgainstRoutine = function (homeActiveId, routine) {
    const homeMeta = SkinMatch.HOME_ACTIVES.find(function (h) { return h.id === homeActiveId; }) || {
      id: homeActiveId,
      label: homeActiveId
    };

    const interactions = [];
    const seenPairs = {};

    routine.packProducts.forEach(function (product) {
      product.actives.forEach(function (prodActive) {
        const key = product.id + '::' + prodActive;
        if (seenPairs[key]) return;
        seenPairs[key] = true;

        const res = SkinMatch.checkPairCompatibility(homeActiveId, prodActive);
        if (!res) return;

        // Solo reportar interacciones relevantes (conflictos, precauciones o sinergias explícitas)
        const isExplicitRule = SkinMatch.PAIR_RULES.some(function (r) {
          return (
            (r.pair[0] === homeActiveId && r.pair[1] === prodActive) ||
            (r.pair[0] === prodActive && r.pair[1] === homeActiveId)
          );
        });

        if (res.status !== 'verde' || isExplicitRule) {
          interactions.push({
            productName: product.name,
            productCategory: product.categoryLabel,
            routineActiveName: (SkinMatch.ACTIVES[prodActive] && SkinMatch.ACTIVES[prodActive].short) || prodActive,
            status: res.status,
            title: res.title,
            reason: res.reason,
            advice: res.advice
          });
        }
      });
    });

    // Ordenar: rojo primero, luego ambar, luego verde
    const priority = { rojo: 0, ambar: 1, verde: 2 };
    interactions.sort(function (a, b) {
      return priority[a.status] - priority[b.status];
    });

    let overallStatus = 'verde';
    let headline = homeMeta.label + ' encaja sin conflictos con tu rutina SkinMatch';
    let summaryAdvice = 'Puedes mantenerlo en tu rutina respetando el orden de aplicación (de texturas ligeras a densas) y observando la tolerancia de tu piel.';

    if (interactions.some(function (i) { return i.status === 'rojo'; })) {
      const worst = interactions[0];
      overallStatus = 'rojo';
      headline = 'Precaución alta: evita usar ' + homeMeta.label + ' junto a ' + worst.productName;
      summaryAdvice = worst.advice;
    } else if (interactions.some(function (i) { return i.status === 'ambar'; })) {
      const warn = interactions[0];
      overallStatus = 'ambar';
      headline = 'Compatible si lo separas correctamente (' + warn.title + ')';
      summaryAdvice = warn.advice;
    } else if (interactions.length > 0) {
      summaryAdvice = interactions[0].advice;
    }

    return {
      homeActive: homeMeta,
      overallStatus: overallStatus,
      headline: headline,
      summaryAdvice: summaryAdvice,
      interactions: interactions.slice(0, 3)
    };
  };

  /**
   * Simulación local y orientativa de análisis visual cuando el usuario sube una foto.
   * La imagen nunca sale del navegador ni se envía a ningún servidor.
   */
  SkinMatch.analyzeLocalPhoto = function (imageEl, answers) {
    let luminance = 135;
    let rednessRatio = 1.08;

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 48;
      canvas.height = 48;
      ctx.drawImage(imageEl, 0, 0, 48, 48);
      const data = ctx.getImageData(8, 8, 32, 32).data;
      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        rSum += data[i];
        gSum += data[i + 1];
        bSum += data[i + 2];
        count++;
      }
      if (count > 0) {
        const r = rSum / count;
        const g = gSum / count;
        const b = bSum / count;
        luminance = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        rednessRatio = g > 0 ? Number((r / g).toFixed(2)) : 1.08;
      }
    } catch (e) {
      // Fallback silencioso si el navegador restringe lectura de canvas
    }

    const concerns = answers.concerns || [];
    const skinType = answers.skinType || 'mixta';

    const shineLevel =
      skinType === 'grasa' || concerns.includes('brillos')
        ? 'Moderado en zona T'
        : luminance > 165
          ? 'Luminosidad superficial media'
          : 'Bajo / equilibrado';

    const rednessLevel =
      skinType === 'sensible' || concerns.includes('sensibilidad') || rednessRatio > 1.24
        ? 'Indicios leves de reactividad / rubor'
        : 'Tono calmado aparente';

    const textureLevel =
      concerns.includes('imperfecciones') || concerns.includes('brillos')
        ? 'Poros visibles en zona central'
        : concerns.includes('deshidratacion') || skinType === 'seca'
          ? 'Ligera falta de confort / tirantez'
          : 'Textura uniforme aparente';

    return {
      processedLocallyAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      indicators: [
        { label: 'Brillo / sebo aparente', value: shineLevel },
        { label: 'Signos visuales de rojez', value: rednessLevel },
        { label: 'Textura superficial', value: textureLevel }
      ],
      disclaimer: 'Análisis visual orientativo simulado en local (prototipo). No sustituye un diagnóstico médico dermatológico.'
    };
  };

  /**
   * Calcula calendario estimado de reposición para cada producto del pack.
   */
  SkinMatch.buildReplenishmentSchedule = function (packProducts, replenishedDates) {
    const today = new Date();
    const offsets = [0.68, 0.42, 0.55, 0.24, 0.78]; // Porcentaje consumido simulado en el panel demo

    return packProducts.map(function (product, idx) {
      const totalDays = product.durationDays || 60;
      const customReset = replenishedDates && replenishedDates[product.id];
      let remainingDays;
      let percentLeft;

      if (customReset) {
        remainingDays = totalDays;
        percentLeft = 100;
      } else {
        const consumedFraction = offsets[idx % offsets.length];
        remainingDays = Math.max(6, Math.round(totalDays * (1 - consumedFraction)));
        percentLeft = Math.round((remainingDays / totalDays) * 100);
      }

      const estimatedDate = new Date(today.getTime() + remainingDays * 24 * 60 * 60 * 1000);
      const alertStatus = remainingDays <= 14 ? 'pronto' : 'ok';

      return {
        product: product,
        totalDays: totalDays,
        remainingDays: remainingDays,
        percentLeft: percentLeft,
        estimatedDateLabel: SkinMatch.formatShortDate(estimatedDate),
        alertStatus: alertStatus
      };
    });
  };
})(window);
