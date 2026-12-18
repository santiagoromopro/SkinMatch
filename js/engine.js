/**
 * SkinMatch — Motor de diagnóstico cutáneo, recomendación dinámica, catálogo y compatibilidad.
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

  SkinMatch.formatEuro = function (value) {
    const num = Number(value) || 0;
    return num.toFixed(2).replace('.', ',') + ' €';
  };

  SkinMatch.formatShortDate = function (dateObj) {
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return dateObj.getDate() + ' ' + months[dateObj.getMonth()] + ' ' + dateObj.getFullYear();
  };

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

    const primaryConcern = CONCERN_LABELS[concerns[0]] || 'Equilibrio cutáneo';
    const secondaryConcern = concerns[1] ? CONCERN_LABELS[concerns[1]].toLowerCase() : null;
    let archetype = SKIN_TYPE_LABELS[skinType] + ' con foco en ' + primaryConcern.toLowerCase();
    if (secondaryConcern) archetype += ' y ' + secondaryConcern;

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

    const summaryParts = [];
    summaryParts.push(
      'Tu diagnóstico refleja una ' +
      SKIN_TYPE_LABELS[skinType].toLowerCase() +
      ' enfocada en ' +
      concerns.map(function (c) { return (CONCERN_LABELS[c] || c).toLowerCase(); }).join(', ') + '.'
    );

    if (isSensitiveProfile) {
      summaryParts.push('Priorizamos reparar la barrera lipídica y evitar la superposición de ácidos agresivos para frenar rojeces e irritación.');
    } else if (skinType === 'grasa' || concerns.includes('brillos')) {
      summaryParts.push('Equilibramos el sebo con texturas oil-free no comedogénicas que matifican sin resecar ni generar efecto rebote.');
    } else if (skinType === 'seca' || concerns.includes('deshidratacion')) {
      summaryParts.push('Reforzamos la retención de agua y lípidos biomiméticos para devolver elasticidad y confort desde la primera semana.');
    }

    if (dailySpf === 'no') {
      summaryParts.push('Incorporar un protector solar diario SPF 50+ ligero será el cambio con mayor impacto en eficacia y prevención de marcas.');
    }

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

    pushRec('spf', 'Imprescindible cada mañana para consolidar los resultados de cualquier activo.');

    const watchOutActives = [];
    const pushWatch = function (title, reason) {
      if (watchOutActives.some(function (w) { return w.title === title; })) return;
      watchOutActives.push({ title: title, reason: reason });
    };

    if (isSensitiveProfile || (answers.preferences || []).includes('sin_perfume')) {
      pushWatch('Fragancias y aceites esenciales intensos', 'Pueden desencadenar rojeces, picor o dermatitis irritativa.');
    }
    if (concerns.includes('imperfecciones') || concerns.includes('brillos')) {
      pushWatch('Limpiadores astringentes o alcohol denat', 'Resecan en exceso y provocan efecto rebote con más grasa.');
    }
    if (isSensitiveProfile && (concerns.includes('imperfecciones') || concerns.includes('lineas'))) {
      pushWatch('Mezclar AHA/BHA con Retinol la misma noche', 'Saturar la piel con exfoliantes y retinoides simultáneos rompe la barrera.');
    } else {
      pushWatch('Sobreexfoliación (varios ácidos a la vez)', 'Exfoliar a diario sin control irrita la epidermis y reduce eficacia.');
    }
    if (dailySpf === 'no') {
      pushWatch('Usar activos renovadores sin SPF diario', 'Sin protección solar matinal, las manchas empeoran y el tratamiento pierde sentido.');
    }
    if (habits.includes('maquillaje')) {
      pushWatch('Dormir con restos de maquillaje o SPF', 'Obstruye poros y dificulta la absorción de los tratamientos nocturnos.');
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
   * Sensible a tipo de piel, preocupaciones, entorno, preferencias y presupuesto.
   */
  function scoreProduct(product, answers, targetTier, profile) {
    let score = 0;
    const skinType = answers.skinType || 'mixta';
    const concerns = Array.isArray(answers.concerns) ? answers.concerns : [];
    const habits = Array.isArray(answers.habits) ? answers.habits : [];
    const prefs = Array.isArray(answers.preferences) ? answers.preferences : [];

    // 1. Afinidad de tipo de piel (máxima prioridad para variar según selección)
    if (product.skinTypes[0] === skinType) {
      score += 46;
    } else if (product.skinTypes.includes(skinType)) {
      score += 22;
    } else {
      score -= 38;
    }

    // 2. Coincidencia con preocupaciones principales
    concerns.forEach(function (concern, idx) {
      if (product.concerns.includes(concern)) {
        score += idx === 0 ? 28 : idx === 1 ? 18 : 12;
        if (product.concerns[0] === concern) score += 8;
      }
    });

    // 3. Reglas clínicas de seguridad por sensibilidad
    if (profile.isSensitiveProfile) {
      if (product.actives.includes('bha') || product.actives.includes('retinol')) {
        score -= 42;
      }
      if (product.actives.includes('centella') || product.actives.includes('pantenol') || product.actives.includes('ceramidas') || product.actives.includes('acido_azelaico')) {
        score += 14;
      }
    } else if (concerns.includes('lineas') && product.actives.includes('retinol')) {
      score += 16;
    }

    // 4. Hábitos y entorno
    if (habits.includes('maquillaje') && product.makeupBonus) score += 18;
    if (habits.includes('clima_seco') && (product.actives.includes('ceramidas') || product.actives.includes('escualano') || product.actives.includes('acido_hialuronico'))) {
      score += 12;
    }
    if (habits.includes('clima_humedo') && (product.id === 'hid-gel-oilfree' || product.id === 'spf-fluido-invisible' || product.id === 'spf-heliocare-oilfree')) {
      score += 14;
    }
    if (habits.includes('estres') && (product.actives.includes('centella') || product.actives.includes('ectoina') || product.actives.includes('pantenol'))) {
      score += 9;
    }

    // 5. Preferencias (sin perfume / vegano)
    if (prefs.includes('sin_perfume') && !product.fragranceFree) score -= 65;
    if (prefs.includes('vegano') && !product.vegan) score -= 65;

    // 6. Presupuesto orientativo (~40 €, ~55 €, ~75 €+)
    if (product.tier === targetTier) {
      score += 26;
    } else if (
      (targetTier === 'eco' && product.tier === 'mid') ||
      (targetTier === 'mid' && (product.tier === 'eco' || product.tier === 'pro')) ||
      (targetTier === 'pro' && product.tier === 'mid')
    ) {
      score += 5;
    } else {
      score -= 34;
    }

    return score;
  }

  /**
   * Convierte la puntuación interna en un porcentaje legible (55 % – 99 %).
   */
  function scoreToMatchPercent(rawScore) {
    const pct = Math.round(62 + (rawScore / 135) * 37);
    return Math.max(54, Math.min(99, pct));
  }

  /**
   * Evalúa un producto concreto frente al perfil cutáneo del usuario y su pack actual,
   * devolviendo un veredicto claro: 'buena' (🟢), 'alternativa' (🟡) o 'no_recomendada' (🔴)
   * junto con una explicación comprensible del porqué.
   */
  SkinMatch.evaluateProductForProfile = function (product, answers, currentPackProducts) {
    const profile = SkinMatch.buildSkinProfile(answers);
    const budget = answers.budget || '55';
    const targetTier = budget === '40' ? 'eco' : budget === '75' ? 'pro' : 'mid';
    const raw = scoreProduct(product, answers, targetTier, profile);
    const matchPct = scoreToMatchPercent(raw);
    const skinType = answers.skinType || 'mixta';
    const skinLabel = (SKIN_TYPE_LABELS[skinType] || 'tu piel').toLowerCase();
    const prefs = Array.isArray(answers.preferences) ? answers.preferences : [];
    const concerns = Array.isArray(answers.concerns) ? answers.concerns : [];

    // Comprobar conflicto directo con otros productos del pack (de categorías distintas)
    let packConflict = null;
    if (Array.isArray(currentPackProducts)) {
      for (let k = 0; k < currentPackProducts.length; k++) {
        const other = currentPackProducts[k];
        if (!other || other.category === product.category || other.id === product.id) continue;
        for (let i = 0; i < product.actives.length; i++) {
          for (let j = 0; j < other.actives.length; j++) {
            const check = SkinMatch.checkPairCompatibility(product.actives[i], other.actives[j]);
            if (check && check.status === 'rojo') {
              packConflict = { otherName: other.name, reason: check.reason, advice: check.advice };
              break;
            }
          }
          if (packConflict) break;
        }
        if (packConflict) break;
      }
    }

    const reasonsNegative = [];
    if (prefs.includes('sin_perfume') && !product.fragranceFree) {
      reasonsNegative.push('Contiene perfume y seleccionaste «Sin perfume».');
    }
    if (prefs.includes('vegano') && !product.vegan) {
      reasonsNegative.push('No es 100 % vegano y marcaste preferencia vegana.');
    }
    if (packConflict) {
      reasonsNegative.push('Conflicto directo con ' + packConflict.otherName + ' de tu pack actual.');
    }
    if (profile.isSensitiveProfile && (product.actives.includes('bha') || product.actives.includes('retinol'))) {
      reasonsNegative.push('Activo renovador intenso (BHA/Retinoide): puede irritar tu perfil sensible.');
    }
    if (!product.skinTypes.includes(skinType)) {
      if (skinType === 'grasa') {
        reasonsNegative.push('Textura formulada para piel ' + product.skinTypes[0] + '; podría resultar pesada o dar brillos en piel grasa.');
      } else if (skinType === 'seca') {
        reasonsNegative.push('Pensado para piel ' + product.skinTypes[0] + '; puede quedarse corto de hidratación en tu piel seca.');
      } else {
        reasonsNegative.push('Está formulado principalmente para piel ' + product.skinTypes.join('/') + ', no para ' + skinLabel + '.');
      }
    }

    let verdict = 'buena';
    let verdictLabel = 'Buena opción';
    let matchTone = 'green';
    let verdictReason = '';

    if (reasonsNegative.length > 0 || matchPct < 68) {
      verdict = 'no_recomendada';
      verdictLabel = 'No recomendada';
      matchTone = 'red';
      verdictReason = reasonsNegative[0] || ('Poca afinidad con tus prioridades actuales de ' + skinLabel + '.');
    } else if (matchPct < 82) {
      verdict = 'alternativa';
      verdictLabel = 'Opción alternativa';
      matchTone = 'amber';
      if (product.tier === 'pro' && budget === '40') {
        verdictReason = 'Compatible con tu ' + skinLabel + ', aunque supera tu presupuesto orientativo (~40 €).';
      } else {
        verdictReason = 'Apto para ' + skinLabel + ', aunque existen opciones más enfocadas en tu preocupación principal.';
      }
    } else {
      verdict = 'buena';
      verdictLabel = matchPct >= 92 ? 'Excelente opción' : 'Buena opción';
      matchTone = 'green';
      const matchedConcern = concerns.find(function (c) { return product.concerns.includes(c); });
      if (matchedConcern) {
        verdictReason = 'Muy afín a tu ' + skinLabel + ': ayuda en ' + (CONCERN_LABELS[matchedConcern] || matchedConcern).toLowerCase() + ' con activos compatibles.';
      } else {
        verdictReason = 'Encaja muy bien con tu ' + skinLabel + ' y respeta la barrera cutánea sin conflictos.';
      }
    }

    return {
      rawScore: raw,
      matchPct: matchPct,
      verdict: verdict,
      verdictLabel: verdictLabel,
      verdictReason: verdictReason,
      matchTag: verdictLabel,
      matchTone: matchTone,
      packConflict: packConflict
    };
  };

  /**
   * Devuelve todos los productos del catálogo (o de una categoría) evaluados y ordenados para el perfil.
   */
  SkinMatch.scoreCatalogForProfile = function (answers, categoryFilter, currentPackProducts) {
    const profile = SkinMatch.buildSkinProfile(answers);

    const items = SkinMatch.CATALOG
      .filter(function (p) { return !categoryFilter || categoryFilter === 'todos' || p.category === categoryFilter; })
      .map(function (p) {
        const evalData = SkinMatch.evaluateProductForProfile(p, answers, currentPackProducts);
        return Object.assign({}, p, evalData, {
          whyFits: buildProductExplanation(p, answers, profile)
        });
      });

    items.sort(function (a, b) {
      const order = { buena: 0, alternativa: 1, no_recomendada: 2 };
      if (order[a.verdict] !== order[b.verdict]) return order[a.verdict] - order[b.verdict];
      return b.rawScore - a.rawScore;
    });
    return items;
  };

  function buildProductExplanation(product, answers, profile) {
    const skinLabel = (SKIN_TYPE_LABELS[answers.skinType] || 'tu piel').toLowerCase();
    let lead = '';

    if (product.category === 'limpiador') {
      if ((answers.habits || []).includes('maquillaje') && product.makeupBonus) {
        lead = 'Disuelve maquillaje y protector solar diario sin resecar tu ' + skinLabel + '.';
      } else if (profile.isSensitiveProfile) {
        lead = 'Limpia sin sulfatos agresivos para proteger tu barrera y evitar tirantez o rojeces.';
      } else {
        lead = 'Calibrado para ' + skinLabel + ': elimina impurezas respetando el pH fisiológico.';
      }
    } else if (product.category === 'serum_am') {
      if (product.actives.includes('vitamina_c')) {
        lead = 'Defensa antioxidante de mañana para iluminar el tono y apoyar la prevención de manchas.';
      } else if (product.actives.includes('centella')) {
        lead = 'Calma la reactividad desde primera hora frente al frío, estrés o cambios de estación.';
      } else if (product.actives.includes('niacinamida')) {
        lead = 'Regula brillos y poros visibles durante el día reforzando al mismo tiempo la barrera.';
      } else {
        lead = 'Hidratación multicapa ligera que mejora elasticidad y confort en ' + skinLabel + '.';
      }
    } else if (product.category === 'serum_pm') {
      if (product.actives.includes('acido_azelaico')) {
        lead = 'Trata imperfecciones, calma rojeces y unifica marcas con alta tolerancia.';
      } else if (product.actives.includes('bha')) {
        lead = 'Desobstruye poros durante la noche para reducir puntos negros y brillos.';
      } else if (product.actives.includes('bakuchiol')) {
        lead = 'Alternativa vegetal al retinol para suavizar primeras líneas manteniendo tu barrera intacta.';
      } else if (product.actives.includes('retinol')) {
        lead = 'Renovación nocturna eficaz para suavizar líneas, marcas y mejorar textura.';
      } else {
        lead = 'Actúa durante el descanso nocturno unificando textura e imperfecciones.';
      }
    } else if (product.category === 'hidratante') {
      if (product.actives.includes('ceramidas') || product.actives.includes('pantenol')) {
        lead = 'Sella los activos nocturnos y repone lípidos de barrera para evitar descamación o sensibilidad.';
      } else {
        lead = 'Textura ligera oil-free que hidrata tu ' + skinLabel + ' sin obstruir poros.';
      }
    } else if (product.category === 'protector') {
      if (answers.dailySpf === 'no') {
        lead = 'Paso decisivo de tu rutina: textura cómoda para que puedas aplicarlo cada mañana sin pereza.';
      } else {
        lead = 'Protección diaria SPF 50+ adaptada a ' + skinLabel + ' para preservar resultados y evitar manchas.';
      }
    }

    return lead + ' ' + product.benefitCore;
  }

  /**
   * Comprueba la compatibilidad entre dos activos concretos.
   */
  SkinMatch.checkPairCompatibility = function (activeA, activeB) {
    if (!activeA || !activeB) return null;
    if (activeA === activeB) {
      const gentleDupes = ['niacinamida', 'acido_hialuronico', 'ceramidas', 'pantenol', 'centella', 'spf', 'peptidos', 'escualano', 'zinc_pca'];
      if (gentleDupes.includes(activeA)) {
        return {
          status: 'verde',
          title: 'Compatible (activo suave ya presente)',
          reason: 'Es un ingrediente hidratante o calmante bien tolerado que puede coexistir en más de un paso sin riesgo de irritación.',
          advice: 'Puedes mantenerlo sin problema o simplificar a una sola fórmula principal.'
        };
      }
      return {
        status: 'ambar',
        title: 'Mismo activo concentrado duplicado',
        reason: 'Tu rutina ya incorpora este activo transformador. Superponer dos productos con el mismo ácido o retinoide puede saturar la piel.',
        advice: 'Usa una sola fuente principal bien formulada o alterna ambos productos en noches distintas.'
      };
    }

    const found = SkinMatch.PAIR_RULES.find(function (rule) {
      return (
        (rule.pair[0] === activeA && rule.pair[1] === activeB) ||
        (rule.pair[0] === activeB && rule.pair[1] === activeA)
      );
    });
    if (found) return found;

    const gentleActives = [
      'ceramidas', 'acido_hialuronico', 'pantenol', 'centella', 'ectoina',
      'escualano', 'peptidos', 'niacinamida', 'zinc_pca', 'avena_coloidal', 'aminoacidos', 'spf', 'acido_ferulico'
    ];
    if (gentleActives.includes(activeA) || gentleActives.includes(activeB)) {
      return {
        status: 'verde',
        title: 'Combinación segura y compatible',
        reason: 'Uno o ambos activos hidratan, protegen o refuerzan la barrera cutánea sin generar conflictos de pH ni irritación.',
        advice: 'Puedes integrarlos en la misma rutina respetando el orden de texturas (de ligera a más densa).'
      };
    }

    return {
      status: 'ambar',
      title: 'Introducir de forma progresiva',
      reason: 'Ambos son activos transformadores. Sumarlos de golpe puede sensibilizar pieles reactivas.',
      advice: 'Alterna noches durante las dos primeras semanas para comprobar la tolerancia de tu piel.'
    };
  };

  /**
   * Genera la Rutina Ideal (Mañana y Noche) + Auditoría dinámica de compatibilidad.
   * Acepta `customOverrides` opcional ({ limpiador, serum_am, serum_pm, hidratante, protector })
   * cuando el usuario elige manualmente otro producto del catálogo.
   */
  SkinMatch.generateRoutine = function (answers, customOverrides) {
    const overrides = customOverrides || {};
    const profile = SkinMatch.buildSkinProfile(answers);
    const catalog = SkinMatch.CATALOG;
    const budget = answers.budget || '55';
    const routineLevel = answers.routineLevel || 'completa';
    const targetTier = budget === '40' ? 'eco' : budget === '75' ? 'pro' : 'mid';

    const findById = function (id) {
      return catalog.find(function (p) { return p.id === id; }) || null;
    };

    const pickBest = function (category, customTier) {
      if (overrides[category]) {
        const manual = findById(overrides[category]);
        if (manual) return manual;
      }
      const tier = customTier || targetTier;
      const candidates = catalog.filter(function (p) { return p.category === category; });
      candidates.sort(function (a, b) {
        return scoreProduct(b, answers, tier, profile) - scoreProduct(a, answers, tier, profile);
      });
      return candidates[0];
    };

    const limpiador = pickBest('limpiador', targetTier);
    const hidratante = pickBest('hidratante', targetTier);
    const protector = pickBest('protector', targetTier);

    let serumAM = null;
    let serumPM = null;

    if (overrides.serum_am) {
      serumAM = findById(overrides.serum_am);
    }
    if (overrides.serum_pm) {
      serumPM = findById(overrides.serum_pm);
    }

    if (routineLevel === 'completa') {
      if (budget === '75') {
        if (!serumAM) serumAM = pickBest('serum_am', 'pro');
        if (!serumPM) serumPM = pickBest('serum_pm', 'pro');
      } else if (!serumAM && !serumPM) {
        // Calibra 4 pasos óptimos (~42 € eco / ~53–57 € recomendado)
        const concerns = answers.concerns || [];
        const prefersMorningSerum =
          (concerns.includes('deshidratacion') || concerns.includes('sensibilidad') || concerns.includes('manchas')) &&
          !concerns.includes('imperfecciones') &&
          !concerns.includes('lineas') &&
          concerns[0] !== 'brillos';

        if (prefersMorningSerum) {
          serumAM = pickBest('serum_am', targetTier);
        } else {
          serumPM = pickBest('serum_pm', targetTier);
        }
      }
    }

    // Seguridad automática solo cuando el usuario NO ha forzado manualmente ambos sérums
    if (serumAM && serumPM && !overrides.serum_am && !overrides.serum_pm) {
      const hasConflict = serumAM.actives.some(function (a) {
        return serumPM.actives.some(function (b) {
          const check = SkinMatch.checkPairCompatibility(a, b);
          return check && check.status === 'rojo';
        });
      });
      if (hasConflict) {
        serumAM = findById('srm-centella-calma') || serumAM;
      }
    }

    const uniqueProducts = [limpiador];
    if (serumAM) uniqueProducts.push(serumAM);
    if (serumPM) uniqueProducts.push(serumPM);
    uniqueProducts.push(hidratante, protector);

    const enrichedMap = {};
    uniqueProducts.forEach(function (prod) {
      const raw = scoreProduct(prod, answers, targetTier, profile);
      enrichedMap[prod.id] = Object.assign({}, prod, {
        matchPct: scoreToMatchPercent(raw),
        isManualSwap: Boolean(overrides[prod.category] === prod.id),
        whyFits: buildProductExplanation(prod, answers, profile)
      });
    });

    // Pasos de MAÑANA (AM)
    const amSteps = [
      { step: 1, slotCategory: 'limpiador', role: 'Limpieza suave', product: enrichedMap[limpiador.id], usage: limpiador.usageAM }
    ];
    if (serumAM) {
      amSteps.push({ step: amSteps.length + 1, slotCategory: 'serum_am', role: 'Sérum de día', product: enrichedMap[serumAM.id], usage: serumAM.usageAM });
    }
    amSteps.push({ step: amSteps.length + 1, slotCategory: 'hidratante', role: 'Hidratación de barrera', product: enrichedMap[hidratante.id], usage: hidratante.usageAM });
    amSteps.push({ step: amSteps.length + 1, slotCategory: 'protector', role: 'Protección solar diaria', product: enrichedMap[protector.id], usage: protector.usageAM });

    // Pasos de NOCHE (PM)
    const pmSteps = [
      { step: 1, slotCategory: 'limpiador', role: 'Limpieza nocturna', product: enrichedMap[limpiador.id], usage: limpiador.usagePM }
    ];
    if (serumPM) {
      pmSteps.push({ step: pmSteps.length + 1, slotCategory: 'serum_pm', role: 'Tratamiento nocturno', product: enrichedMap[serumPM.id], usage: serumPM.usagePM });
    } else if (serumAM && !serumAM.actives.includes('vitamina_c')) {
      pmSteps.push({ step: pmSteps.length + 1, slotCategory: 'serum_am', role: 'Sérum calmante / hidratante', product: enrichedMap[serumAM.id], usage: serumAM.usagePM });
    }
    pmSteps.push({ step: pmSteps.length + 1, slotCategory: 'hidratante', role: 'Reparación nocturna', product: enrichedMap[hidratante.id], usage: hidratante.usagePM });

    const packProducts = uniqueProducts.map(function (p) { return enrichedMap[p.id]; });
    const packTotal = packProducts.reduce(function (sum, p) { return sum + p.price; }, 0);
    const compatibilityChecks = buildRoutineCompatibilityAudit(amSteps, pmSteps, profile, packProducts);

    return {
      profile: profile,
      amSteps: amSteps,
      pmSteps: pmSteps,
      packProducts: packProducts,
      packTotal: Number(packTotal.toFixed(2)),
      compatibility: compatibilityChecks,
      hasManualSwaps: Object.keys(overrides).length > 0
    };
  };

  /**
   * Auditoría real del Semáforo de Compatibilidad sobre los productos actualmente elegidos.
   */
  function buildRoutineCompatibilityAudit(amSteps, pmSteps, profile, packProducts) {
    const amActives = [];
    const pmActives = [];
    amSteps.forEach(function (s) {
      s.product.actives.forEach(function (a) { if (!amActives.includes(a)) amActives.push(a); });
    });
    pmSteps.forEach(function (s) {
      s.product.actives.forEach(function (a) { if (!pmActives.includes(a)) pmActives.push(a); });
    });

    const notes = [];
    let overallStatus = 'verde';

    // 1. Detectar posibles conflictos reales si el usuario cambió productos manualmente
    const allActives = Array.from(new Set(amActives.concat(pmActives)));
    const detectedConflicts = [];
    for (let i = 0; i < allActives.length; i++) {
      for (let j = i + 1; j < allActives.length; j++) {
        const res = SkinMatch.checkPairCompatibility(allActives[i], allActives[j]);
        if (res && res.status === 'rojo') {
          overallStatus = 'rojo';
          detectedConflicts.push({
            status: 'rojo',
            title: 'Conflicto detectado: ' + res.title,
            detail: res.reason + ' ' + res.advice
          });
        }
      }
    }

    if (detectedConflicts.length > 0) {
      detectedConflicts.slice(0, 2).forEach(function (c) { notes.push(c); });
    }

    // 2. Separación día/noche
    const hasRenewingPM = pmActives.some(function (a) {
      return ['retinol', 'bha', 'pha', 'acido_azelaico', 'bakuchiol'].includes(a);
    });
    if (hasRenewingPM) {
      notes.push({
        status: 'verde',
        title: 'Separación inteligente Mañana / Noche',
        detail: 'Los activos renovadores trabajan por la noche mientras de día priorizamos hidratación, antioxidantes y SPF 50+.'
      });
    } else {
      notes.push({
        status: 'verde',
        title: 'Equilibrio suave 24 horas',
        detail: 'Tu selección mantiene activos calmantes e hidratantes compatibles entre sí mañana y noche sin saturar la barrera.'
      });
    }

    if (amActives.includes('vitamina_c') && amActives.includes('spf')) {
      notes.push({
        status: 'verde',
        title: 'Sinergia Vitamina C + SPF 50+ por la mañana',
        detail: 'La vitamina C potencia la protección antioxidante frente a la radiación UV y ayuda a frenar manchas.'
      });
    } else if (amActives.includes('niacinamida') || pmActives.includes('niacinamida')) {
      notes.push({
        status: 'verde',
        title: 'Niacinamida como puente equilibrante',
        detail: 'Convive con el resto de pasos de tu rutina, regulando sebo y mejorando la tolerancia cutánea.'
      });
    }

    if (pmActives.includes('ceramidas') || pmActives.includes('pantenol') || pmActives.includes('centella')) {
      notes.push({
        status: 'verde',
        title: 'Barrera cutánea protegida',
        detail: 'Incluimos ceramidas, pantenol o centella asiática en el sellado final para evitar tirantez y rojeces.'
      });
    }

    if (pmActives.includes('retinol') || pmActives.includes('bha')) {
      if (profile.isSensitiveProfile && overallStatus === 'verde') {
        overallStatus = 'ambar';
      }
      notes.push({
        status: 'ambar',
        title: profile.isSensitiveProfile ? 'Activo intenso en piel sensible: usar progresivamente' : 'Pauta progresiva recomendada',
        detail: 'Introduce tu tratamiento nocturno 2–3 noches por semana sobre piel seca y aumenta frecuencia según tolerancia.'
      });
    }

    const overallLabel =
      overallStatus === 'rojo'
        ? 'Conflicto detectado · Conviene ajustar'
        : overallStatus === 'ambar'
          ? 'Compatible con uso progresivo'
          : 'Compatibilidad óptima · 0 conflictos';

    return {
      overallStatus: overallStatus,
      overallLabel: overallLabel,
      notes: notes
    };
  }

  /**
   * Herramienta "¿Combina con lo que ya tengo en casa?"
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

    const priority = { rojo: 0, ambar: 1, verde: 2 };
    interactions.sort(function (a, b) { return priority[a.status] - priority[b.status]; });

    let overallStatus = 'verde';
    let headline = homeMeta.label + ' encaja sin conflictos con tu rutina SkinMatch';
    let summaryAdvice = 'Puedes mantenerlo respetando el orden de aplicación (de texturas ligeras a más densas).';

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
   * Simulación local y orientativa de análisis visual (100 % en el navegador).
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
        rSum += data[i]; gSum += data[i + 1]; bSum += data[i + 2]; count++;
      }
      if (count > 0) {
        const r = rSum / count, g = gSum / count, b = bSum / count;
        luminance = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        rednessRatio = g > 0 ? Number((r / g).toFixed(2)) : 1.08;
      }
    } catch (e) {}

    const concerns = answers.concerns || [];
    const skinType = answers.skinType || 'mixta';

    return {
      processedLocallyAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      indicators: [
        {
          label: 'Brillo / sebo aparente',
          value: skinType === 'grasa' || concerns.includes('brillos') ? 'Moderado en zona T' : luminance > 165 ? 'Luminosidad superficial media' : 'Bajo / equilibrado'
        },
        {
          label: 'Signos visuales de rojez',
          value: skinType === 'sensible' || concerns.includes('sensibilidad') || rednessRatio > 1.24 ? 'Indicios leves de reactividad / rubor' : 'Tono calmado aparente'
        },
        {
          label: 'Textura superficial',
          value: concerns.includes('imperfecciones') || concerns.includes('brillos') ? 'Poros visibles en zona central' : concerns.includes('deshidratacion') || skinType === 'seca' ? 'Ligera falta de confort / tirantez' : 'Textura uniforme aparente'
        }
      ],
      disclaimer: 'Análisis visual orientativo simulado en local (prototipo). No sustituye un diagnóstico médico dermatológico.'
    };
  };

  /**
   * Calcula calendario estimado de reposición para cada producto del pack.
   */
  SkinMatch.buildReplenishmentSchedule = function (packProducts, replenishedDates) {
    const today = new Date();
    const offsets = [0.68, 0.42, 0.55, 0.24, 0.78];

    return packProducts.map(function (product, idx) {
      const totalDays = product.durationDays || 60;
      const customReset = replenishedDates && replenishedDates[product.id];
      const remainingDays = customReset ? totalDays : Math.max(6, Math.round(totalDays * (1 - offsets[idx % offsets.length])));
      const percentLeft = Math.round((remainingDays / totalDays) * 100);
      const estimatedDate = new Date(today.getTime() + remainingDays * 24 * 60 * 60 * 1000);

      return {
        product: product,
        totalDays: totalDays,
        remainingDays: remainingDays,
        percentLeft: percentLeft,
        estimatedDateLabel: SkinMatch.formatShortDate(estimatedDate),
        alertStatus: remainingDays <= 14 ? 'pronto' : 'ok'
      };
    });
  };
})(window);
