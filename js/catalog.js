/**
 * SkinMatch — Catálogo dermocosmético, biblioteca de activos y reglas clínicas.
 * 100 % estático y local (sin dependencias externas ni módulos ES que bloqueen file://).
 */
(function (global) {
  'use strict';

  const SkinMatch = (global.SkinMatch = global.SkinMatch || {});

  /**
   * Configuración prevista para la fase de producción (Versión final):
   * Conexión mediante API REST con proveedores y laboratorios dermocosméticos
   * para sincronizar stock, precios, fichas INCI e imágenes en tiempo real.
   * En este prototipo MVP se utiliza el catálogo local con fotografías reales.
   */
  SkinMatch.PROVIDER_API_CONFIG = {
    mode: 'prototype-local', // En producción: 'live-provider-api'
    endpoints: {
      catalogSync: '',       // Ej: 'https://api.proveedor-beauty.com/v1/products'
      inventoryCheck: '',    // Ej: 'https://api.proveedor-beauty.com/v1/stock'
      orderFulfillment: ''   // Ej: 'https://api.proveedor-beauty.com/v1/orders'
    },
    capabilities: [
      'Sincronización automática de precios, imágenes y stock en tiempo real',
      'Lectura estructurada de ingredientes INCI para el Semáforo de Compatibilidad',
      'Envío directo desde proveedor (dropshipping / fulfillment sin stock inmovilizado)'
    ]
  };

  /**
   * Biblioteca de activos dermatológicos y su comportamiento AM/PM.
   */
  SkinMatch.ACTIVES = {
    niacinamida: {
      id: 'niacinamida',
      name: 'Niacinamida (Vitamina B3)',
      short: 'Niacinamida 4–5 %',
      timing: 'AM/PM',
      role: 'Regula el sebo, minimiza poros visibles y refuerza la barrera cutánea sin irritar.'
    },
    zinc_pca: {
      id: 'zinc_pca',
      name: 'Zinc PCA',
      short: 'Zinc PCA',
      timing: 'AM/PM',
      role: 'Ayuda a controlar brillos e imperfecciones respetando el equilibrio de hidratación.'
    },
    acido_hialuronico: {
      id: 'acido_hialuronico',
      name: 'Ácido Hialurónico',
      short: 'Ácido Hialurónico',
      timing: 'AM/PM',
      role: 'Retiene agua en distintas capas de la epidermis para aportar confort inmediato.'
    },
    pantenol: {
      id: 'pantenol',
      name: 'Pantenol (Provitamina B5)',
      short: 'Pantenol B5',
      timing: 'AM/PM',
      role: 'Calma la tirantez, reduce rojeces leves y acelera la recuperación de la barrera.'
    },
    ceramidas: {
      id: 'ceramidas',
      name: 'Ceramidas Biomiméticas',
      short: 'Ceramidas NP/AP',
      timing: 'AM/PM',
      role: 'Reconstruyen el cemento lipídico de la piel para frenar la pérdida de hidratación.'
    },
    centella: {
      id: 'centella',
      name: 'Centella Asiática (Madecassoside)',
      short: 'Centella Asiática',
      timing: 'AM/PM',
      role: 'Activo calmante y reparador ideal en pieles reactivas o con rojeces estacionales.'
    },
    ectoina: {
      id: 'ectoina',
      name: 'Ectoína',
      short: 'Ectoína 1 %',
      timing: 'AM/PM',
      role: 'Molécula extremolita que protege la piel frente al estrés ambiental, frío y polución.'
    },
    escualano: {
      id: 'escualano',
      name: 'Escualano Vegetal',
      short: 'Escualano',
      timing: 'AM/PM',
      role: 'Emoliente ligero no comedogénico que suaviza la piel sin sensación grasa.'
    },
    avena_coloidal: {
      id: 'avena_coloidal',
      name: 'Avena Coloidal',
      short: 'Avena Coloidal',
      timing: 'AM/PM',
      role: 'Alivia el picor y la sequedad extrema con alta tolerancia dermatológica.'
    },
    aminoacidos: {
      id: 'aminoacidos',
      name: 'Complejo de Aminoácidos',
      short: 'Aminoácidos suaves',
      timing: 'AM/PM',
      role: 'Limpia maquillaje y exceso de grasa preservando el pH fisiológico de la piel.'
    },
    vitamina_c: {
      id: 'vitamina_c',
      name: 'Vitamina C (Antioxidante)',
      short: 'Vitamina C estable',
      timing: 'AM',
      role: 'Ilumina el tono apagado, difumina manchas y potencia la defensa antioxidante junto al SPF.'
    },
    acido_ferulico: {
      id: 'acido_ferulico',
      name: 'Ácido Ferúlico + Vitamina E',
      short: 'Ácido Ferúlico',
      timing: 'AM',
      role: 'Estabiliza la vitamina C y neutraliza radicales libres causados por la radiación UV.'
    },
    peptidos: {
      id: 'peptidos',
      name: 'Péptidos Señal',
      short: 'Péptidos',
      timing: 'AM/PM',
      role: 'Mejoran la elasticidad y suavizan las primeras líneas de expresión sin irritación.'
    },
    acido_azelaico: {
      id: 'acido_azelaico',
      name: 'Ácido Azelaico 10 %',
      short: 'Ácido Azelaico 10 %',
      timing: 'PM',
      role: 'Desobstruye poros, calma rojeces y atenúa marcas post-imperfección en piel sensible.'
    },
    bha: {
      id: 'bha',
      name: 'Ácido Salicílico (BHA)',
      short: 'BHA 2 % encapsulado',
      timing: 'PM',
      role: 'Exfoliante liposoluble que limpia el interior del poro y reduce puntos negros y granitos.'
    },
    aha: {
      id: 'aha',
      name: 'Ácido Glicólico / Láctico (AHA)',
      short: 'AHA (Glicólico/Láctico)',
      timing: 'PM',
      role: 'Exfolia la superficie cutánea para mejorar textura y luminosidad (usar con moderación).'
    },
    pha: {
      id: 'pha',
      name: 'Gluconolactona (PHA)',
      short: 'PHA 6 % suave',
      timing: 'PM',
      role: 'Exfoliación progresiva de molécula grande, apta incluso para pieles sensibles.'
    },
    acido_tranexamico: {
      id: 'acido_tranexamico',
      name: 'Ácido Tranexámico',
      short: 'Ácido Tranexámico 3 %',
      timing: 'PM',
      role: 'Unifica el tono y trata manchas persistentes sin fotosensibilizar la piel.'
    },
    bakuchiol: {
      id: 'bakuchiol',
      name: 'Bakuchiol 1 %',
      short: 'Bakuchiol 1 %',
      timing: 'PM',
      role: 'Alternativa vegetal suave a los retinoides para firmeza y textura con mínima irritación.'
    },
    retinol: {
      id: 'retinol',
      name: 'Retinol / Retinal (Retinoides)',
      short: 'Retinal 0,05 %',
      timing: 'PM',
      role: 'Estándar dermatológico en renovación celular, primeras líneas y marcas; requiere SPF diario.'
    },
    peroxido_benzoilo: {
      id: 'peroxido_benzoilo',
      name: 'Peróxido de Benzoilo',
      short: 'Peróxido de Benzoilo',
      timing: 'PM',
      role: 'Activo antibacteriano focalizado contra imperfecciones inflamatorias (puede resecar o decolorar).'
    },
    spf: {
      id: 'spf',
      name: 'Protector Solar SPF 50+ Amplio Espectro',
      short: 'Filtros UV SPF 50+',
      timing: 'AM',
      role: 'Escudo diario imprescindible frente a manchas, envejecimiento prematuro y sensibilización.'
    }
  };

  /**
   * Activos disponibles en la herramienta "¿Combina con lo que ya tengo en casa?".
   */
  SkinMatch.HOME_ACTIVES = [
    { id: 'retinol', label: 'Retinol / Retinal', tag: 'Renovador noche' },
    { id: 'aha', label: 'Ácido Glicólico / Láctico (AHA)', tag: 'Exfoliante' },
    { id: 'bha', label: 'Ácido Salicílico (BHA)', tag: 'Poros / acné' },
    { id: 'vitamina_c', label: 'Vitamina C pura', tag: 'Antioxidante' },
    { id: 'niacinamida', label: 'Niacinamida', tag: 'Equilibrante' },
    { id: 'acido_azelaico', label: 'Ácido Azelaico', tag: 'Rojeces / marcas' },
    { id: 'peroxido_benzoilo', label: 'Peróxido de Benzoilo', tag: 'Brote localizado' },
    { id: 'acido_hialuronico', label: 'Ácido Hialurónico', tag: 'Hidratante' },
    { id: 'ceramidas', label: 'Ceramidas / Pantenol / Centella', tag: 'Barrera' },
    { id: 'bakuchiol', label: 'Bakuchiol', tag: 'Alternativa retinol' },
    { id: 'pha', label: 'PHA (Gluconolactona)', tag: 'Exfoliante suave' },
    { id: 'spf', label: 'Protector Solar SPF 50+', tag: 'Fotoprotección' }
  ];

  /**
   * Matriz de compatibilidad dermatológica entre pares de activos.
   * Estados: 'verde' (compatible/sinergia), 'ambar' (separar AM/PM o alternar), 'rojo' (evitar juntos).
   */
  SkinMatch.PAIR_RULES = [
    {
      pair: ['retinol', 'aha'],
      status: 'rojo',
      title: 'Evitar en la misma noche',
      reason: 'Sumar retinoides y ácidos AHA (glicólico/láctico) en el mismo paso multiplica el riesgo de irritación, descamación y daño en la barrera cutánea.',
      advice: 'Altérnalos en noches distintas (por ejemplo, AHA 1–2 noches/semana y retinoide otras 2–3 noches) y refuerza la hidratación.'
    },
    {
      pair: ['retinol', 'bha'],
      status: 'rojo',
      title: 'Evitar en la misma rutina nocturna',
      reason: 'El ácido salicílico (BHA) combinado directamente con retinol o retinal aumenta la sequedad y sensibiliza incluso a pieles grasas.',
      advice: 'Usa el BHA en noches alternas o en días específicos de control de poros, nunca superpuesto al retinoide.'
    },
    {
      pair: ['retinol', 'peroxido_benzoilo'],
      status: 'rojo',
      title: 'Incompatibilidad directa en el mismo paso',
      reason: 'El peróxido de benzoilo puede oxidar e inactivar el retinol tradicional y disparar la irritación cutánea.',
      advice: 'Si los necesitas, utiliza el peróxido de benzoilo por la mañana (o en limpiador corto) y el retinoide exclusivamente por la noche.'
    },
    {
      pair: ['vitamina_c', 'peroxido_benzoilo'],
      status: 'rojo',
      title: 'Evitar combinarlos',
      reason: 'El peróxido de benzoilo es un agente oxidante que neutraliza la acción antioxidante de la vitamina C y favorece la irritación.',
      advice: 'Mantén la vitamina C en la mañana y reserva el peróxido de benzoilo únicamente para uso puntual nocturno en zonas concretas.'
    },
    {
      pair: ['aha', 'peroxido_benzoilo'],
      status: 'rojo',
      title: 'Alto riesgo de irritación',
      reason: 'La combinación de exfoliación ácida superficial y peróxido de benzoilo reseca en exceso y altera la barrera lipídica.',
      advice: 'No los apliques el mismo día y acompaña siempre con una crema rica en ceramidas.'
    },
    {
      pair: ['bha', 'peroxido_benzoilo'],
      status: 'ambar',
      title: 'Precaución: posible sequedad intensa',
      reason: 'Aunque ambos actúan sobre imperfecciones, aplicarlos juntos puede descamar la piel y provocar efecto rebote.',
      advice: 'Sepáralos en días distintos o aplica el peróxido de benzoilo solo de forma puntual sobre el granito.'
    },
    {
      pair: ['retinol', 'vitamina_c'],
      status: 'ambar',
      title: 'Separar: Vitamina C de día, Retinoide de noche',
      reason: 'Trabajan a pH distintos y usados en el mismo momento pueden producir escozor. Separados forman una de las parejas más eficaces.',
      advice: 'Aplica Vitamina C por la mañana antes del SPF 50+ y reserva el Retinol/Retinal únicamente para la rutina de noche.'
    },
    {
      pair: ['aha', 'bha'],
      status: 'ambar',
      title: 'No duplicar exfoliantes en la misma noche',
      reason: 'Usar dos ácidos exfoliantes por separado en la misma rutina suele llevar a sobreexfoliación y rojeces.',
      advice: 'Elige un solo exfoliante por noche (máximo 2–3 veces por semana), salvo fórmulas ya equilibradas por laboratorio.'
    },
    {
      pair: ['vitamina_c', 'aha'],
      status: 'ambar',
      title: 'Mejor en momentos distintos del día',
      reason: 'Unir vitamina C ácida y AHA en el mismo paso baja demasiado el pH sobre la piel y puede generar sensibilidad.',
      advice: 'Vitamina C por la mañana + SPF, y AHA solo por la noche 1–2 veces por semana.'
    },
    {
      pair: ['vitamina_c', 'bha'],
      status: 'ambar',
      title: 'Separar AM y PM para mayor confort',
      reason: 'Aunque no se anulan, en piel mixta o sensible aplicar ambos seguidos puede causar picor o tirantez.',
      advice: 'Mantén la vitamina C por la mañana y el BHA en la rutina nocturna.'
    },
    {
      pair: ['retinol', 'acido_azelaico'],
      status: 'ambar',
      title: 'Combinable con precaución en piel tolerante',
      reason: 'Ambos son activos transformadores; juntos en la misma capa pueden resultar intensos para pieles sensibles o reactivas.',
      advice: 'Lo más seguro es usar el Ácido Azelaico en la mañana (o noches alternas) y el retinoide en noches independientes.'
    },
    {
      pair: ['acido_azelaico', 'aha'],
      status: 'ambar',
      title: 'Alternar noches para cuidar la barrera',
      reason: 'Sumar ácidos exfoliantes con azelaico puede desencadenar rojeces temporales en piel sensible.',
      advice: 'Utilízalos en noches alternas y observa la tolerancia durante 2 semanas.'
    },
    {
      pair: ['acido_azelaico', 'bha'],
      status: 'ambar',
      title: 'Alternar salvo indicación específica',
      reason: 'Ambos desobstruyen el poro; usados juntos de inicio pueden resecar las zonas más finas del rostro.',
      advice: 'Usa BHA 2 noches por semana y Ácido Azelaico el resto de días, siempre sellando con hidratante.'
    },
    {
      pair: ['retinol', 'pha'],
      status: 'ambar',
      title: 'Separar en noches distintas',
      reason: 'Aunque el PHA es mucho más suave que los AHA, sigue siendo un exfoliante químico.',
      advice: 'Alterna PHA y retinoide en noches diferentes para maximizar tolerancia.'
    },
    {
      pair: ['retinol', 'niacinamida'],
      status: 'verde',
      title: 'Sinergia dermatológica excelente',
      reason: 'La niacinamida estimula la síntesis de ceramidas y reduce drásticamente la irritación típica al iniciar retinoides.',
      advice: 'Aplica la niacinamida antes o junto a tu hidratante y el retinoide después por la noche.'
    },
    {
      pair: ['vitamina_c', 'niacinamida'],
      status: 'verde',
      title: 'Compatible en fórmulas modernas estables',
      reason: 'El mito antiguo de incompatibilidad no aplica a cosmética estable actual; juntas aportan luminosidad y refuerzo de barrera.',
      advice: 'Si tu piel es muy reactiva, deja absorber 60 segundos la vitamina C antes de aplicar niacinamida.'
    },
    {
      pair: ['vitamina_c', 'spf'],
      status: 'verde',
      title: 'Pareja estrella de la mañana',
      reason: 'La vitamina C neutraliza los radicales libres que escapan a los filtros UV, potenciando la protección frente a manchas y fotoenvejecimiento.',
      advice: 'Aplica Vitamina C sobre piel limpia y sella siempre con SPF 50+ como último paso de mañana.'
    },
    {
      pair: ['retinol', 'spf'],
      status: 'verde',
      title: 'Combinación obligatoria (noche + día)',
      reason: 'Los retinoides aceleran la renovación celular y hacen que proteger la piel del sol a la mañana siguiente sea indispensable.',
      advice: 'Retinoide exclusivamente por la noche y SPF 50+ cada mañana sin excepción.'
    },
    {
      pair: ['acido_azelaico', 'niacinamida'],
      status: 'verde',
      title: 'Combinación ideal para rojeces e imperfecciones',
      reason: 'Trabajan de forma complementaria reduciendo inflamación, regulando grasa y atenuando marcas sin agredir la barrera.',
      advice: 'Pueden coexistir en la misma rutina o repartirse entre mañana (niacinamida) y noche (azelaico).'
    },
    {
      pair: ['bha', 'niacinamida'],
      status: 'verde',
      title: 'Gran dúo para poros y brillos',
      reason: 'El BHA limpia el interior del poro mientras la niacinamida calma la piel y regula el exceso de sebo.',
      advice: 'Usa niacinamida por la mañana y BHA por la noche para un control equilibrado.'
    },
    {
      pair: ['bakuchiol', 'vitamina_c'],
      status: 'verde',
      title: 'Compatible y bien tolerado',
      reason: 'El bakuchiol no genera la sensibilidad del retinol tradicional y complementa la acción antioxidante de la vitamina C.',
      advice: 'Vitamina C por la mañana y Bakuchiol por la noche para firmeza y luminosidad suave.'
    },
    {
      pair: ['vitamina_c', 'acido_azelaico'],
      status: 'verde',
      title: 'Sinergia luminosa y antimanchas (AM / PM)',
      reason: 'Son altamente compatibles: la vitamina C protege e ilumina durante el día mientras el ácido azelaico calma rojeces y unifica marcas por la noche.',
      advice: 'Aplica tu Vitamina C por la mañana antes del SPF 50+ y mantén el Ácido Azelaico en tu rutina de noche.'
    },
    {
      pair: ['acido_azelaico', 'peroxido_benzoilo'],
      status: 'ambar',
      title: 'Separar para evitar sequedad',
      reason: 'Ambos combaten imperfecciones, pero usados en el mismo paso pueden causar tirantez y descamación en pieles reactivas.',
      advice: 'Aplica el peróxido de benzoilo solo puntualmente en otra franja horaria o en noches alternas.'
    },
    {
      pair: ['bakuchiol', 'niacinamida'],
      status: 'verde',
      title: 'Sinergia antiedad suave para piel sensible',
      reason: 'Mejoran textura y elasticidad manteniendo la barrera cutánea calmada e hidratada.',
      advice: 'Puedes usar niacinamida en tu rutina de día y bakuchiol en la de noche.'
    }
  ];

  /**
   * Catálogo realista SkinMatch (24 productos dermocosméticos en €).
   * Precios calibrados para que el pack recomendado (4 pasos) ronde ~55 €,
   * la gama esencial ~40 € y la gama avanzada ~75 €+.
   */
  SkinMatch.CATALOG = [
    // ==================== 1. LIMPIADORES (5) ====================
    {
      id: 'cln-gel-equilibrio',
      image: './assets/products/prod-cleanser-gel.jpg',
      category: 'limpiador',
      categoryLabel: 'Limpiador',
      name: 'Gel Limpiador Purificante Suave',
      brand: 'DermaPure Lab',
      size: '200 ml',
      price: 8.90,
      tier: 'eco',
      durationDays: 70,
      skinTypes: ['grasa', 'mixta', 'normal'],
      concerns: ['imperfecciones', 'brillos'],
      actives: ['niacinamida', 'zinc_pca'],
      activeLabels: ['Niacinamida 2 %', 'Zinc PCA', 'Tensioactivos sin sulfatos'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Masajea 30 segundos sobre rostro húmedo y aclara con agua tibia.',
      usagePM: 'Limpia el exceso de sebo y restos del día sin dejar tirantez.',
      benefitCore: 'Retira exceso de grasa e impurezas respetando el pH fisiológico para evitar el efecto rebote.'
    },
    {
      id: 'cln-suave-avena',
      image: './assets/products/prod-cleanser-milk.jpg',
      category: 'limpiador',
      categoryLabel: 'Limpiador',
      name: 'Gel-Crema Limpiador Avena + Glicerina',
      brand: 'SaviaLab',
      size: '200 ml',
      price: 9.50,
      tier: 'eco',
      durationDays: 70,
      skinTypes: ['seca', 'sensible', 'normal', 'mixta'],
      concerns: ['deshidratacion', 'sensibilidad', 'lineas'],
      actives: ['avena_coloidal', 'pantenol'],
      activeLabels: ['Avena coloidal', 'Glicerina 6 %', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Limpia suavemente con agua tibia sin generar espuma agresiva.',
      usagePM: 'Retira suciedad diaria manteniendo la piel confortable y flexible.',
      benefitCore: 'Fórmula esencial sin jabón que protege los lípidos naturales desde el primer paso.'
    },
    {
      id: 'cln-espuma-calma',
      image: './assets/products/prod-cleanser-water.jpg',
      category: 'limpiador',
      categoryLabel: 'Limpiador',
      name: 'Espuma Micelar Barrera Calmante',
      brand: 'CliniCalm',
      size: '150 ml',
      price: 11.50,
      tier: 'mid',
      durationDays: 65,
      skinTypes: ['sensible', 'mixta', 'normal', 'seca'],
      concerns: ['sensibilidad', 'deshidratacion', 'imperfecciones'],
      actives: ['pantenol', 'centella'],
      activeLabels: ['Pantenol B5', 'Centella Asiática', 'Glicerina 5 %'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Una pulsación suave sobre piel húmeda; aclara sin frotar.',
      usagePM: 'Limpia protector solar y suciedad ambiental calmando rojeces.',
      benefitCore: 'Limpieza ultrasuave sin sulfatos ni perfume diseñada para pieles que se enrojecen o tiran tras lavarse.'
    },
    {
      id: 'cln-leche-lipidos',
      image: './assets/products/prod-cleanser-botanical.jpg',
      category: 'limpiador',
      categoryLabel: 'Limpiador',
      name: 'Emulsión Limpiadora Relipidizante',
      brand: 'SaviaLab',
      size: '200 ml',
      price: 12.90,
      tier: 'mid',
      durationDays: 75,
      skinTypes: ['seca', 'sensible', 'normal'],
      concerns: ['deshidratacion', 'sensibilidad', 'lineas'],
      actives: ['ceramidas', 'escualano', 'avena_coloidal'],
      activeLabels: ['Ceramidas', 'Escualano vegetal', 'Avena coloidal'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica con yemas húmedas y retira suavemente con agua templada.',
      usagePM: 'Disuelve impurezas dejando un velo sedoso que evita la sequedad nocturna.',
      benefitCore: 'Limpia sin espumas agresivas, aportando lípidos protectores desde el primer paso.'
    },
    {
      id: 'cln-balsamo-amino',
      image: './assets/products/prod-cream-linen.jpg',
      category: 'limpiador',
      categoryLabel: 'Limpiador',
      name: 'Gel-Bálsamo Desmaquillante Aminoácidos',
      brand: 'VelaSkin Pro',
      size: '150 ml',
      price: 16.90,
      tier: 'pro',
      durationDays: 60,
      skinTypes: ['grasa', 'mixta', 'seca', 'normal', 'sensible'],
      concerns: ['brillos', 'manchas', 'lineas', 'deshidratacion', 'imperfecciones'],
      actives: ['aminoacidos', 'escualano', 'pantenol'],
      activeLabels: ['Aminoácidos de avena', 'Escualano', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      makeupBonus: true,
      usageAM: 'Emulsiona con un poco de agua para una limpieza rápida y suave.',
      usagePM: 'Masajea primero en seco para fundir maquillaje y SPF, luego emulsiona y aclara.',
      benefitCore: 'Retira maquillaje y fotoprotector en un solo paso sin resecar ni obstruir el poro.'
    },

    // ==================== 2. SÉRUMS MAÑANA / EQUILIBRIO (5) ====================
    {
      id: 'srm-niacinamida-5',
      image: './assets/products/prod-serum-pipette.jpg',
      category: 'serum_am',
      categoryLabel: 'Sérum equilibrante',
      name: 'Sérum Niacinamida 5 % + Zinc Equilibrante',
      brand: 'DermaPure Lab',
      size: '30 ml',
      price: 10.90,
      tier: 'eco',
      durationDays: 55,
      skinTypes: ['grasa', 'mixta', 'normal', 'sensible'],
      concerns: ['brillos', 'imperfecciones', 'manchas'],
      actives: ['niacinamida', 'zinc_pca', 'pantenol'],
      activeLabels: ['Niacinamida 5 %', 'Zinc PCA 1 %', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica 3 gotas tras la limpieza sobre rostro y cuello antes de la crema.',
      usagePM: 'Apto también por la noche para reforzar tolerancia y minimizar poros.',
      benefitCore: 'Concentración óptima (5 %) con máxima eficacia clínica para poros y sebo sin irritar.'
    },
    {
      id: 'srm-hialuronico-b5',
      image: './assets/products/prod-serum-drop.jpg',
      category: 'serum_am',
      categoryLabel: 'Sérum hidratante',
      name: 'Sérum Ácido Hialurónico Multi-Peso + B5',
      brand: 'SaviaLab',
      size: '30 ml',
      price: 11.90,
      tier: 'eco',
      durationDays: 55,
      skinTypes: ['seca', 'mixta', 'normal', 'sensible', 'grasa'],
      concerns: ['deshidratacion', 'sensibilidad', 'lineas'],
      actives: ['acido_hialuronico', 'pantenol', 'centella'],
      activeLabels: ['Ácido Hialurónico 2 %', 'Pantenol B5', 'Madecassoside'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica 3–4 gotas sobre piel ligeramente húmeda y sella de inmediato con hidratante.',
      usagePM: 'Aporta hidratación profunda de apoyo tras climas secos o calefacción.',
      benefitCore: 'Rellena la deshidratación superficial y suaviza líneas finas por falta de agua.'
    },
    {
      id: 'srm-centella-calma',
      image: './assets/products/prod-serum-nature.jpg',
      category: 'serum_am',
      categoryLabel: 'Sérum calmante',
      name: 'Sérum Concentrado Centella + Ectoína Calm',
      brand: 'CliniCalm',
      size: '30 ml',
      price: 14.90,
      tier: 'mid',
      durationDays: 50,
      skinTypes: ['sensible', 'mixta', 'seca', 'normal'],
      concerns: ['sensibilidad', 'deshidratacion', 'imperfecciones'],
      actives: ['centella', 'ectoina', 'niacinamida'],
      activeLabels: ['Centella Asiática', 'Ectoína 1 %', 'Niacinamida 4 %'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica 3 gotas cada mañana como escudo anti-rojeces y anti-estrés ambiental.',
      usagePM: 'Refuerza la calma cutánea cuando notas sensibilidad estacional.',
      benefitCore: 'Reduce la reactividad visible y protege la barrera frente al frío, estrés y cambios de estación.'
    },
    {
      id: 'srm-vitc-derivada',
      image: './assets/products/prod-serum-vitc.jpg',
      category: 'serum_am',
      categoryLabel: 'Sérum antioxidante',
      name: 'Sérum Vitamina C Estable 10 % + Ferúlico',
      brand: 'NuoDerm',
      size: '30 ml',
      price: 15.50,
      tier: 'mid',
      durationDays: 50,
      skinTypes: ['normal', 'mixta', 'seca', 'grasa'],
      concerns: ['manchas', 'lineas', 'deshidratacion'],
      actives: ['vitamina_c', 'acido_ferulico'],
      activeLabels: ['Vitamina C Estable 10 %', 'Ácido Ferúlico', 'Vitamina E'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica 3–4 gotas por la mañana antes de tu hidratante y SPF 50+.',
      usagePM: 'Reservado exclusivamente para la mañana para aprovechar su efecto fotoprotector.',
      benefitCore: 'Derivado estable de vitamina C que unifica el tono e ilumina sin el picor del ácido ascórbico puro.'
    },
    {
      id: 'srm-peptidos-glow',
      image: './assets/products/prod-serum-eucalyptus.jpg',
      category: 'serum_am',
      categoryLabel: 'Sérum avanzado',
      name: 'Sérum Péptidos Señal + Vitamina C THD',
      brand: 'VelaSkin Pro',
      size: '30 ml',
      price: 20.90,
      tier: 'pro',
      durationDays: 50,
      skinTypes: ['seca', 'normal', 'mixta', 'sensible'],
      concerns: ['lineas', 'manchas', 'deshidratacion'],
      actives: ['peptidos', 'vitamina_c', 'acido_hialuronico'],
      activeLabels: ['Péptidos Matrixyl', 'Vitamina C THD', 'Ácido Hialurónico'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica 3 gotas en rostro y cuello por la mañana antes del protector solar.',
      usagePM: 'Aporta soporte de colágeno sin interferir con activos suaves.',
      benefitCore: 'Fórmula pro-luminosidad y firmeza de alta tolerancia, apta incluso en pieles reactivas.'
    },

    // ==================== 3. TRATAMIENTOS NOCTURNOS (5) ====================
    {
      id: 'pm-bha-poros',
      image: './assets/products/prod-pm-amber-mirror.jpg',
      category: 'serum_pm',
      categoryLabel: 'Tratamiento noche',
      name: 'Sérum Noche BHA 2 % Encapsulado + Pantenol',
      brand: 'DermaPure Lab',
      size: '30 ml',
      price: 11.50,
      tier: 'eco',
      durationDays: 60,
      skinTypes: ['grasa', 'mixta'],
      concerns: ['imperfecciones', 'brillos'],
      actives: ['bha', 'pantenol'],
      activeLabels: ['Ácido Salicílico 2 %', 'Pantenol', 'Té verde calmante'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'No usar de día. Aplicar protector solar cada mañana.',
      usagePM: 'Aplica 3 gotas sobre piel seca 3–4 noches por semana; evita el contorno de ojos.',
      benefitCore: 'Desobstruye los poros desde el interior reduciendo puntos negros y brotes con liberación lenta.'
    },
    {
      id: 'pm-azelaico-10',
      image: './assets/products/prod-pm-trio-amber.jpg',
      category: 'serum_pm',
      categoryLabel: 'Tratamiento noche',
      name: 'Tratamiento Nocturno Ácido Azelaico 10 %',
      brand: 'CliniCalm',
      size: '30 ml',
      price: 13.90,
      tier: 'mid',
      durationDays: 55,
      skinTypes: ['mixta', 'grasa', 'sensible', 'normal'],
      concerns: ['imperfecciones', 'sensibilidad', 'manchas', 'brillos'],
      actives: ['acido_azelaico', 'niacinamida'],
      activeLabels: ['Ácido Azelaico 10 %', 'Niacinamida 3 %', 'Bisabolol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Uso preferente nocturno; recuerda siempre tu SPF 50+ al despertar.',
      usagePM: 'Aplica una capa fina (tamaño guisante) tras limpiar y secar bien el rostro, antes de la crema.',
      benefitCore: 'Activo multiacción avalado por dermatólogos: trata imperfecciones, calma rojeces y atenúa marcas a la vez.'
    },
    {
      id: 'pm-bakuchiol-suave',
      image: './assets/products/prod-serum-eucalyptus.jpg',
      category: 'serum_pm',
      categoryLabel: 'Tratamiento noche',
      name: 'Sérum Renovador Bakuchiol 1 % + Escualano',
      brand: 'SaviaLab',
      size: '30 ml',
      price: 15.90,
      tier: 'mid',
      durationDays: 55,
      skinTypes: ['sensible', 'seca', 'normal', 'mixta'],
      concerns: ['lineas', 'manchas', 'sensibilidad', 'deshidratacion'],
      actives: ['bakuchiol', 'escualano', 'ceramidas'],
      activeLabels: ['Bakuchiol 1 %', 'Escualano vegetal', 'Ceramidas'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Reservado a la noche para trabajar durante la regeneración celular.',
      usagePM: 'Aplica 3–4 gotas cada noche antes de tu hidratante de barrera.',
      benefitCore: 'Ofrece beneficios similares al retinol sobre líneas finas y textura sin provocar irritación ni pelado.'
    },
    {
      id: 'pm-pha-tranexamico',
      image: './assets/products/prod-pm-sleep-renew.jpg',
      category: 'serum_pm',
      categoryLabel: 'Tratamiento noche',
      name: 'Loción Nocturna PHA 6 % + Tranexámico 3 %',
      brand: 'NuoDerm',
      size: '50 ml',
      price: 16.50,
      tier: 'pro',
      durationDays: 65,
      skinTypes: ['sensible', 'seca', 'mixta', 'normal'],
      concerns: ['manchas', 'deshidratacion', 'sensibilidad', 'brillos'],
      actives: ['pha', 'acido_tranexamico', 'pantenol'],
      activeLabels: ['Gluconolactona PHA 6 %', 'Ácido Tranexámico 3 %', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Uso nocturno; complementa con fotoprotección diaria SPF 50+.',
      usagePM: 'Aplica con las manos 3–4 noches por semana tras la limpieza y antes de la hidratante.',
      benefitCore: 'Renueva suavemente la textura e iguala manchas persistentes respetando pieles intolerantes a los AHA.'
    },
    {
      id: 'pm-retinal-005',
      image: './assets/products/prod-pm-sleep-renew.jpg',
      category: 'serum_pm',
      categoryLabel: 'Tratamiento noche',
      name: 'Emulsión Nocturna Retinal 0,05 % + Ceramidas',
      brand: 'VelaSkin Pro',
      size: '30 ml',
      price: 19.90,
      tier: 'pro',
      durationDays: 60,
      skinTypes: ['normal', 'mixta', 'grasa', 'seca'],
      concerns: ['lineas', 'manchas', 'imperfecciones', 'brillos'],
      actives: ['retinol', 'ceramidas', 'niacinamida'],
      activeLabels: ['Retinaldehído 0,05 %', 'Ceramidas NP', 'Niacinamida 4 %'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Exclusivo de noche. Obligatorio usar SPF 50+ todas las mañanas.',
      usagePM: 'Empieza 2 noches por semana (tamaño guisante sobre piel seca) y sube gradualmente según tolerancia.',
      benefitCore: 'Retinoide de nueva generación más eficaz y mejor tolerado que el retinol clásico, encapsulado con ceramidas.'
    },

    // ==================== 4. HIDRATANTES DE BARRERA (5) ====================
    {
      id: 'hid-gel-oilfree',
      image: './assets/products/prod-cream-bamboo.jpg',
      category: 'hidratante',
      categoryLabel: 'Hidratante',
      name: 'Gel-Crema Hidratante Oil-Free Equilibrante',
      brand: 'DermaPure Lab',
      size: '50 ml',
      price: 10.90,
      tier: 'eco',
      durationDays: 60,
      skinTypes: ['grasa', 'mixta'],
      concerns: ['brillos', 'imperfecciones', 'deshidratacion'],
      actives: ['niacinamida', 'acido_hialuronico', 'zinc_pca'],
      activeLabels: ['Niacinamida 3 %', 'Ácido Hialurónico', 'Zinc PCA'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Textura gel fresca de rápida absorción ideal antes del protector solar o maquillaje.',
      usagePM: 'Sella el tratamiento nocturno hidratando sin aportar peso ni brillos.',
      benefitCore: 'Hidrata en profundidad con acabado ligero mate natural para que la piel grasa no produzca sebo extra.'
    },
    {
      id: 'hid-confort-esencial',
      image: './assets/products/prod-cream-tube.jpg',
      category: 'hidratante',
      categoryLabel: 'Hidratante',
      name: 'Crema Hidratante Confort Diario Ceramidas',
      brand: 'SaviaLab',
      size: '50 ml',
      price: 11.50,
      tier: 'eco',
      durationDays: 60,
      skinTypes: ['seca', 'normal', 'sensible', 'mixta'],
      concerns: ['deshidratacion', 'sensibilidad', 'lineas', 'manchas'],
      actives: ['ceramidas', 'acido_hialuronico', 'pantenol'],
      activeLabels: ['Ceramidas esenciales', 'Ácido Hialurónico', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Hidratación equilibrada de rápida absorción perfecta antes del SPF 50+.',
      usagePM: 'Sella la hidratación nocturna devolviendo suavidad sin sensación pesada.',
      benefitCore: 'Fórmula diaria accesible y sin perfume para mantener una barrera cutánea estable.'
    },
    {
      id: 'hid-barrera-ceramidas',
      image: './assets/products/prod-cream-pedestal.jpg',
      category: 'hidratante',
      categoryLabel: 'Hidratante',
      name: 'Crema Barrera Ligera Ceramidas + Pantenol',
      brand: 'CliniCalm',
      size: '50 ml',
      price: 13.90,
      tier: 'mid',
      durationDays: 60,
      skinTypes: ['mixta', 'sensible', 'normal', 'seca'],
      concerns: ['sensibilidad', 'deshidratacion', 'imperfecciones'],
      actives: ['ceramidas', 'pantenol', 'centella'],
      activeLabels: ['3 Ceramidas esenciales', 'Pantenol 2 %', 'Centella Asiática'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica una cantidad moderada para proteger la piel frente al viento y cambios de temperatura.',
      usagePM: 'Sella tus activos nocturnos evitando la sequedad y reparando la barrera mientras duermes.',
      benefitCore: 'Equilibrio exacto entre reparación de barrera y textura ligera no comedogénica.'
    },
    {
      id: 'hid-nutritiva-escualano',
      image: './assets/products/prod-cream-linen.jpg',
      category: 'hidratante',
      categoryLabel: 'Hidratante',
      name: 'Crema Rica Reparadora Escualano + Ceramidas',
      brand: 'SaviaLab',
      size: '50 ml',
      price: 15.50,
      tier: 'mid',
      durationDays: 60,
      skinTypes: ['seca', 'sensible', 'normal'],
      concerns: ['deshidratacion', 'sensibilidad', 'lineas'],
      actives: ['ceramidas', 'escualano', 'acido_hialuronico'],
      activeLabels: ['Escualano 5 %', 'Ceramidas', 'Manteca de karité pura'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aporta confort inmediato y evita la tirantez durante toda la jornada.',
      usagePM: 'Envuelve la piel seca en lípidos biomiméticos para amanecer flexible y calmada.',
      benefitCore: 'Nutrición prolongada que devuelve elasticidad a las pieles secas o castigadas por el frío.'
    },
    {
      id: 'hid-peptidos-firmeza',
      image: './assets/products/prod-cream-pedestal.jpg',
      category: 'hidratante',
      categoryLabel: 'Hidratante',
      name: 'Crema Restauradora Péptidos + 5 Ceramidas',
      brand: 'VelaSkin Pro',
      size: '50 ml',
      price: 21.50,
      tier: 'pro',
      durationDays: 60,
      skinTypes: ['seca', 'normal', 'mixta', 'sensible'],
      concerns: ['lineas', 'deshidratacion', 'manchas'],
      actives: ['peptidos', 'ceramidas', 'escualano'],
      activeLabels: ['Complejo de Péptidos', '5 Ceramidas', 'Escualano'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Prepara y rellena la piel con acabado aterciopelado bajo el SPF.',
      usagePM: 'Maximiza la recuperación nocturna junto a tratamientos renovadores.',
      benefitCore: 'Fórmula pro-barrera y elasticidad que refuerza la densidad cutánea día y noche.'
    },

    // ==================== 5. PROTECTORES SOLARES SPF 50+ (4) ====================
    {
      id: 'spf-fluido-invisible',
      image: './assets/products/prod-spf-golden.jpg',
      category: 'protector',
      categoryLabel: 'Protección solar',
      name: 'Fluido Solar Diario SPF 50+ Tacto Seco',
      brand: 'DermaPure Lab',
      size: '50 ml',
      price: 11.90,
      tier: 'eco',
      durationDays: 45,
      skinTypes: ['grasa', 'mixta', 'normal'],
      concerns: ['brillos', 'imperfecciones', 'manchas'],
      actives: ['spf', 'niacinamida'],
      activeLabels: ['SPF 50+ UVA/UVB', 'Niacinamida', 'Acabado invisible'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica la medida de dos dedos como último paso de la mañana, 15 min antes de salir.',
      usagePM: 'Solo uso diurno.',
      benefitCore: 'Ultraligero, sin brillos ni residuo blanco y no comedogénico para poder usarlo cada día.'
    },
    {
      id: 'spf-mineral-calma',
      image: './assets/products/prod-spf-sensitive.jpg',
      category: 'protector',
      categoryLabel: 'Protección solar',
      name: 'Protector Solar Calmante SPF 50+ Piel Reactiva',
      brand: 'CliniCalm',
      size: '50 ml',
      price: 14.50,
      tier: 'mid',
      durationDays: 45,
      skinTypes: ['sensible', 'mixta', 'normal', 'seca'],
      concerns: ['sensibilidad', 'manchas', 'imperfecciones'],
      actives: ['spf', 'centella', 'pantenol'],
      activeLabels: ['SPF 50+ filtros suaves', 'Centella Asiática', 'Pantenol'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica dos dedos de producto cada mañana sobre rostro y cuello; no pica en los ojos.',
      usagePM: 'Solo uso diurno.',
      benefitCore: 'Alta fotoprotección de tolerancia testada para pieles sensibles que suelen reaccionar a los solares comunes.'
    },
    {
      id: 'spf-hidratante-glow',
      image: './assets/products/prod-spf-sensitive.jpg',
      category: 'protector',
      categoryLabel: 'Protección solar',
      name: 'Crema Solar Hidratante SPF 50+ Hialurónico',
      brand: 'SaviaLab',
      size: '50 ml',
      price: 14.90,
      tier: 'mid',
      durationDays: 45,
      skinTypes: ['seca', 'normal', 'sensible'],
      concerns: ['deshidratacion', 'lineas', 'manchas'],
      actives: ['spf', 'acido_hialuronico', 'ceramidas'],
      activeLabels: ['SPF 50+ PA++++', 'Ácido Hialurónico', 'Ceramidas'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Último paso de mañana; aporta hidratación extra y acabado luminoso saludable.',
      usagePM: 'Solo uso diurno.',
      benefitCore: 'Combina alta protección solar diaria con hidratación duradera para pieles secas o tirantes.'
    },
    {
      id: 'spf-antimanchas-pro',
      image: './assets/products/prod-spf-golden.jpg',
      category: 'protector',
      categoryLabel: 'Protección solar',
      name: 'Fluido Fotoprotector SPF 50+ Antimanchas & Ferúlico',
      brand: 'VelaSkin Pro',
      size: '50 ml',
      price: 18.90,
      tier: 'pro',
      durationDays: 45,
      skinTypes: ['normal', 'mixta', 'seca', 'grasa', 'sensible'],
      concerns: ['manchas', 'lineas', 'brillos'],
      actives: ['spf', 'acido_ferulico', 'niacinamida'],
      activeLabels: ['SPF 50+ Luz Azul/UVA', 'Ácido Ferúlico', 'Niacinamida 2 %'],
      fragranceFree: true,
      vegan: true,
      usageAM: 'Aplica generosamente cada mañana; ideal bajo maquillaje diario.',
      usagePM: 'Solo uso diurno.',
      benefitCore: 'Defensa avanzada frente a radiación UVA larga y luz visible, clave para frenar manchas y fotoenvejecimiento.'
    }
  ];

  /**
   * Caso de ejemplo destacado en la landing: Laura (29 años).
   */
  SkinMatch.PRESET_LAURA = {
    name: 'Laura (ejemplo, 29 años)',
    skinType: 'mixta',
    concerns: ['imperfecciones', 'sensibilidad'],
    habits: ['clima_seco', 'estres', 'maquillaje'],
    dailySpf: 'no',
    routineLevel: 'completa',
    preferences: ['sin_perfume'],
    budget: '55',
    photoDataUrl: null,
    photoAnalysis: null,
    isPreset: true
  };

  /**
   * Escenarios de reajuste inteligente del panel "Evoluciona contigo" (9,90 €/mes).
   */
  SkinMatch.EVOLUTION_SCENARIOS = {
    base: {
      id: 'base',
      label: 'Rutina base equilibrada',
      badge: 'Estado óptimo',
      summary: 'Tu rutina mantiene el equilibrio exacto entre eficacia de activos y confort de la barrera cutánea.',
      changes: [
        'Mantén tu limpieza suave mañana y noche sin cambiar la temperatura del agua.',
        'Conserva la frecuencia actual de tu tratamiento nocturno y tu fotoprotección diaria SPF 50+.',
        'Próxima revisión automática programada dentro de 14 días según tus registros.'
      ],
      metricHint: 'Sin alteraciones activas · Rutina en fase de consolidación.'
    },
    frio: {
      id: 'frio',
      label: 'Cambio a clima frío / viento',
      badge: 'Ajuste invierno / aire seco',
      summary: 'El frío y la calefacción aumentan la pérdida de agua transepidérmica y debilitan los lípidos de superficie.',
      changes: [
        'Mañana: reduce la limpieza matinal a agua tibia o media pulsación del limpiador suave.',
        'Noche: espacia los activos renovadores (azelaico, BHA o retinal) a noches alternas durante 10 días.',
        'Hidratación: aplica una segunda capa fina de tu crema de ceramidas en mejillas y aletas de la nariz.'
      ],
      metricHint: 'Objetivo del ajuste: +30 % retención de hidratación y prevención de tirantez.'
    },
    sol: {
      id: 'sol',
      label: 'Más sol / clima húmedo',
      badge: 'Ajuste verano / humedad',
      summary: 'El aumento de radiación UV y humedad eleva la producción de sebo y el riesgo de hiperpigmentación.',
      changes: [
        'Mañana: si notas peso, puedes aplicar tu sérum ligero directamente seguido del SPF 50+ sin sobrecargar capas.',
        'Fotoprotección: activa el recordatorio de reaplicación cada 2–3 horas si estás en exterior.',
        'Noche: asegura una limpieza minuciosa de 45 segundos para retirar bien restos de SPF y sudor.'
      ],
      metricHint: 'Objetivo del ajuste: controlar brillos sin desproteger frente a manchas.'
    },
    brote: {
      id: 'brote',
      label: 'Sensibilidad puntual o brote',
      badge: 'Protocolo SOS 7 días',
      summary: 'Cuando aparecen rojeces, escozor o un brote reactivo, la prioridad absoluta es calmar la inflamación y reparar la barrera.',
      changes: [
        'Pausa 5–7 días cualquier exfoliante ácido (AHA/BHA) o retinoide hasta recuperar confort.',
        'Quédate en modo esencial: Limpiador suave + Hidratante de ceramidas/pantenol + SPF 50+.',
        'Evita introducir productos nuevos o mascarillas arcillosas astringentes durante esta semana.'
      ],
      metricHint: 'Objetivo del ajuste: devolver la barrera cutánea a nivel de calma 4,5/5 en 7 días.'
    },
    estres: {
      id: 'estres',
      label: 'Semana de estrés / poco sueño',
      badge: 'Modo recuperación nocturna',
      summary: 'El cortisol elevado altera la microbiota cutánea, apaga el tono y dispara imperfecciones en mandíbula o zona T.',
      changes: [
        'Simplifica tu rutina nocturna a 3 pasos exactos para mantener constancia sin saltarte la limpieza.',
        'Refuerza la hidratación nocturna para contrarrestar la deshidratación asociada a la falta de descanso.',
        'Por la mañana, prioriza antioxidantes calmantes y SPF 50+ para evitar tono apagado.'
      ],
      metricHint: 'Objetivo del ajuste: adherencia 100 % con mínimo esfuerzo y control de reactividad.'
    }
  };

  /**
   * Historial inicial demostrativo de 4 semanas para la gráfica SVG de evolución.
   */
  SkinMatch.DEFAULT_EVOLUTION_LOG = [
    { dateLabel: 'Sem 1', hydration: 2.6, calm: 2.4, clarity: 2.5, note: 'Inicio tras reducir exceso de activos' },
    { dateLabel: 'Sem 2', hydration: 3.3, calm: 3.1, clarity: 3.0, note: 'Menos tirantez tras cambiar a limpiador suave' },
    { dateLabel: 'Sem 3', hydration: 3.9, calm: 3.8, clarity: 3.5, note: 'Rojeces estacionales más controladas' },
    { dateLabel: 'Sem 4', hydration: 4.3, calm: 4.2, clarity: 4.1, note: 'Barrera estable y tono más uniforme' }
  ];
})(window);
