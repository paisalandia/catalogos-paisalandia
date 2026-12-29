// Store subcategories (owner approved 2026-12-29). Every active product gets one subcategory from its
// name, saved in the product metafield gestion.subcategoria ("Familia > Subcategoría"), and each
// subcategory collection fills itself from that value.
//  - Only products without a valid value are classified: a value changed by hand in Shopify is kept.
//  - Collections are created once; one deleted later in Shopify is not created again.
const { gql, revisarErrores } = require('./shopify');
const { tiendaOnline } = require('./publicar-nuevos');

const CAMPO = { namespace: 'gestion', key: 'subcategoria' };

// [family, subcategory, collection title, handle]. Without a handle, the menu uses a collection the
// store already had.
const TABLA = [
  ['Ropa interior', 'Brasieres', 'Brasieres', 'brasieres'],
  ['Ropa interior', 'Panties', 'Panties', 'panties'],
  ['Ropa interior', 'Tops y mompirris', 'Tops y mompirris', 'tops-y-mompirris'],
  ['Ropa interior', 'Bóxer dama', 'Bóxer dama', 'boxer-dama'],
  ['Ropa interior', 'Tangas y brasileras', 'Tangas y brasileras', 'tangas-y-brasileras'],
  ['Ropa interior', 'Cacheteros', 'Cacheteros', 'cacheteros'],
  ['Ropa interior', 'Fajas y control', 'Fajas y control', 'fajas-y-control'],
  ['Ropa interior', 'Dúos y conjuntos', 'Dúos y conjuntos de ropa interior', 'duos-y-conjuntos-interiores'],
  ['Ropa interior', 'Juvenil', 'Ropa interior juvenil', 'ropa-interior-juvenil'],
  ['Ropa interior', 'Bóxer hombre', 'Bóxer hombre', 'boxer-hombre'],
  ['Ropa interior', 'Niña', 'Ropa interior niña', 'ropa-interior-nina'],
  ['Ropa interior', 'Niño', 'Ropa interior niño', 'ropa-interior-nino'],
  ['Medias', 'Hombre', 'Medias hombre', 'medias-hombre'],
  ['Medias', 'Dama', 'Medias dama', 'medias-dama'],
  ['Medias', 'Niños y niñas', 'Medias niños y niñas', 'medias-ninos-y-ninas'],
  ['Medias', 'Bebé', 'Medias bebé', 'medias-bebe'],
  ['Medias', 'Tobilleras y unisex', 'Medias tobilleras y unisex', 'medias-tobilleras'],
  ['Medias', 'Fútbol y canilleras', 'Medias de fútbol y canilleras', 'medias-futbol'],
  ['Medias', 'Valetas y veladas', 'Medias valetas y veladas', 'medias-valetas-y-veladas'],
  ['Medias', 'Escolares', 'Medias escolares', 'medias-escolares'],
  ['Ropa dama', 'Blusas y camisetas', 'Blusas y camisetas dama', 'blusas-y-camisetas-dama'],
  ['Ropa dama', 'Bodys', 'Bodys', 'bodys'],
  ['Ropa dama', 'Leggins, shorts y pantalones', 'Leggins, shorts y pantalones', 'leggins-shorts-y-pantalones'],
  ['Ropa dama', 'Pijamas y batas', 'Pijamas y batas dama', 'pijamas-y-batas-dama'],
  ['Ropa dama', 'Vestidos, faldas y enterizos', 'Vestidos, faldas y enterizos', 'vestidos-faldas-y-enterizos'],
  ['Ropa dama', 'Conjuntos', 'Conjuntos dama', 'conjuntos-dama'],
  ['Ropa dama', 'Busos', 'Busos dama', 'busos-dama'],
  ['Ropa hombre', 'Pantalonetas', 'Pantalonetas hombre', 'pantalonetas-hombre'],
  ['Ropa hombre', 'Camisetas y camisillas', 'Camisetas y camisillas hombre', 'camisetas-y-camisillas-hombre'],
  ['Ropa hombre', 'Sudaderas y pantalones', 'Sudaderas y pantalones hombre', 'sudaderas-y-pantalones-hombre'],
  ['Ropa hombre', 'Busos y chaquetas', 'Busos y chaquetas hombre', 'busos-y-chaquetas-hombre'],
  ['Ropa hombre', 'Conjuntos y otros'],
  ['Ropa niños', 'Niña'],
  ['Ropa niños', 'Niño'],
  ['Ropa niños', 'Pijamas', 'Pijamas niños y niñas', 'pijamas-ninos'],
  ['Bebé', 'Ropa de bebé', 'Ropa de bebé', 'ropa-de-bebe'],
  ['Bebé', 'Teteros, vasos y chupos', 'Teteros, vasos y chupos', 'teteros-vasos-y-chupos'],
  ['Bebé', 'Medias y zapatos', 'Medias y zapatos de bebé', 'medias-y-zapatos-de-bebe'],
  ['Bebé', 'Cobijas, toallas y baberos', 'Cobijas, toallas y baberos de bebé', 'cobijas-toallas-y-baberos-de-bebe'],
  ['Bebé', 'Cuidado y accesorios', 'Cuidado y accesorios de bebé', 'cuidado-y-accesorios-de-bebe'],
  ['Lencería hogar', 'Sábanas'],
  ['Lencería hogar', 'Tendidos y edredones'],
  ['Lencería hogar', 'Cobijas'],
  ['Lencería hogar', 'Toallas'],
  ['Lencería hogar', 'Cortinas y velos'],
  ['Lencería hogar', 'Protectores y forros'],
  ['Lencería hogar', 'Manteles, limpiones y delantales', 'Manteles, limpiones y delantales', 'manteles-limpiones-y-delantales'],
  ['Lencería hogar', 'Tapetes', 'Tapetes', 'tapetes'],
  ['Lencería hogar', 'Almohadas y cojines', 'Almohadas y cojines', 'almohadas-y-cojines'],
  ['Lencería hogar', 'Aseo, baño y organización', 'Aseo, baño y organización', 'aseo-bano-y-organizacion'],
  ['Cocina', 'Utensilios y cuchillos', 'Utensilios y cuchillos de cocina', 'utensilios-y-cuchillos'],
  ['Cocina', 'Recipientes y loncheras', 'Recipientes y loncheras', 'recipientes-y-loncheras'],
  ['Cocina', 'Vasos, termos y jarras', 'Vasos, termos y jarras', 'vasos-termos-y-jarras'],
  ['Cocina', 'Vajilla y mesa', 'Vajilla y mesa', 'vajilla-y-mesa'],
  ['Cocina', 'Ollas, sartenes y electro', 'Ollas, sartenes y electro', 'ollas-sartenes-y-electro'],
  ['Belleza', 'Cabello', 'Cuidado del cabello', 'cuidado-del-cabello'],
  ['Belleza', 'Cremas y cuidado corporal', 'Cremas y cuidado corporal', 'cremas-y-cuidado-corporal'],
  ['Belleza', 'Baño y aseo personal', 'Baño y aseo personal', 'bano-y-aseo-personal'],
  ['Belleza', 'Lociones y perfumes', 'Lociones y perfumes', 'lociones-y-perfumes'],
  ['Belleza', 'Accesorios de belleza', 'Accesorios de belleza', 'accesorios-de-belleza'],
  ['Bolsos', 'Billeteras y monederos', 'Billeteras y monederos', 'billeteras-y-monederos'],
  ['Bolsos', 'Morrales y tulas', 'Morrales y tulas', 'morrales-y-tulas'],
  ['Bolsos', 'Bolsos y viaje', 'Bolsos y viaje', 'bolsos-y-viaje'],
  ['Bolsos', 'Riñoneras y manos libres', 'Riñoneras y manos libres', 'rinoneras-y-manos-libres'],
  ['Bolsos', 'Correas', 'Correas', 'correas'],
  ['Bolsos', 'Cosmetiqueras', 'Cosmetiqueras', 'cosmetiqueras'],
  ['Juguetería', 'Piscinas e inflables', 'Piscinas e inflables', 'piscinas-e-inflables'],
  ['Juguetería', 'Muñecas y juego de roles'],
  ['Juguetería', 'Carros, pistas y lanzadores'],
  ['Juguetería', 'Balones y patines'],
  ['Juguetería', 'Peluches'],
  ['Juguetería', 'Didácticos y otros', 'Juguetes didácticos y otros', 'juguetes-didacticos-y-otros'],
  ['Escolar', 'Lápices y lapiceros'],
  ['Escolar', 'Colores y plumones'],
  ['Escolar', 'Resaltadores y marcadores'],
  ['Escolar', 'Borradores y correctores'],
  ['Escolar', 'Tijeras y plastilina'],
  ['Escolar', 'Útiles y papelería'],
  ['Tecnología y ferretería', 'Herramientas y candados', 'Herramientas y candados', 'herramientas-y-candados'],
  ['Tecnología y ferretería', 'Lámparas', 'Lámparas', 'lamparas'],
  ['Tecnología y ferretería', 'Audio, cargadores y cables', 'Audio, cargadores y cables', 'audio-cargadores-y-cables'],
  ['Tecnología y ferretería', 'Linternas'],
  ['Tecnología y ferretería', 'Extensiones y eléctricos', 'Extensiones y eléctricos', 'extensiones-y-electricos'],
  ['Mascotas', 'Collares y arneses', 'Collares y arneses para mascotas', 'collares-y-arneses'],
  ['Mascotas', 'Juguetes', 'Juguetes para mascotas', 'juguetes-para-mascotas'],
  ['Mascotas', 'Camas, comederos y aseo', 'Camas, comederos y aseo para mascotas', 'camas-comederos-y-aseo-mascotas'],
  ['Regalos y variedades', 'Flores, velas y decoración', 'Flores, velas y decoración', 'flores-velas-y-decoracion'],
  ['Regalos y variedades', 'Sombrillas e impermeables'],
  ['Regalos y variedades', 'Deporte, guantes y camping', 'Deporte, guantes y camping', 'deporte-guantes-y-camping'],
  ['Regalos y variedades', 'Gorras y sombreros'],
  ['Navidad', 'Navidad'],
];
const valor = (familia, sub) => `${familia} > ${sub}`;
const VALORES = TABLA.map(([f, s]) => valor(f, s));

// Families that had no collection of their own
const FAMILIAS = [
  ['Ropa niños', 'Ropa niños', 'ropa-ninos'],
  ['Tecnología y ferretería', 'Tecnología y ferretería', 'tecnologia-y-ferreteria'],
  ['Regalos y variedades', 'Regalos y variedades', 'regalos-y-variedades'],
];
const COLECCIONES = [
  ...TABLA.filter((t) => t[3]).map(([f, s, titulo, handle]) => ({ titulo, handle, valores: [valor(f, s)] })),
  ...FAMILIAS.map(([f, titulo, handle]) => ({ titulo, handle, valores: TABLA.filter((t) => t[0] === f).map((t) => valor(t[0], t[1])) })),
];
COLECCIONES.find((c) => c.handle === 'medias-bebe').valores.push(valor('Bebé', 'Medias y zapatos'));

const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Pure decision: { title, productType, colecciones: [handles] } → value, or null when nothing fits
function clasificar({ title, productType, colecciones = [] }) {
  const n = normalizar(title);
  const y = normalizar(productType || '');
  const c = new Set(colecciones);
  const r = (re) => re.test(n);
  const en = (...t) => t.includes(y);

  const nina = r(/\bninas?\b|\bbebitas?\b/);
  const nino = r(/\bninos?\b|\bnin@s?\b/);
  const hombre = r(/\bhombres?\b|\bhbre\b|\bcaballeros?\b|\badulto\b|corvus|xfiles|\bfiles\b/);
  const dama = r(/\bdamas?\b|\bdma\b|\bmujer\b/);
  const ropa = en('ropa', 'ropa dama', 'ropa hombre', 'ropa nina', 'ropa nino', 'ropa interior', 'ropa outlet');
  const infantil = nina || nino || en('ropa nina', 'ropa nino');

  if (en('navidad')) return valor('Navidad', 'Navidad');
  if (r(/^linterna/)) return valor('Tecnología y ferretería', 'Linternas');

  // Names that would fall in the wrong family by one of their words
  if (!en('mascotas', 'escolar') && !c.has('mascotas')) {
    if (r(/^cepillo (de |para )?lavar|esquinero ducha|^jabonera|^silla infantil|guantes? de caucho para limpieza/)) return valor('Lencería hogar', 'Aseo, baño y organización');
    if (r(/^porta ?cepillos?/)) return valor('Belleza', 'Baño y aseo personal');
    if (r(/depilador/)) return valor('Belleza', 'Accesorios de belleza');
    if (r(/guante.*(cocina|agarradera)/)) return valor('Cocina', 'Utensilios y cuchillos');
    if (r(/guante (de )?moto|senderismo/)) return valor('Regalos y variedades', 'Deporte, guantes y camping');
    if (r(/vasenilla|panalera|^cepillo.*bebe/)) return valor('Bebé', 'Cuidado y accesorios');
    if (r(/portaleche/)) return valor('Bebé', 'Teteros, vasos y chupos');
    if (r(/^pantaloncillo/) && !infantil) return valor('Ropa interior', 'Bóxer hombre');
    if (r(/^cartuchera/)) return valor('Escolar', 'Útiles y papelería');
    if (r(/^mangas? (de |para )?moto/)) return valor('Regalos y variedades', 'Deporte, guantes y camping');
    if (r(/^almohada/) && !r(/bebe|mascota/)) return valor('Lencería hogar', 'Almohadas y cojines');
  }

  if (en('mascotas') || c.has('mascotas')) {
    if (r(/arnes|collar|pechera|bozal|lazo|correa/)) return valor('Mascotas', 'Collares y arneses');
    if (r(/juguete|varita|pelota|hueso|balon/)) return valor('Mascotas', 'Juguetes');
    return valor('Mascotas', 'Camas, comederos y aseo');
  }

  if ((en('medias') && !r(/^(blusa|manga)/)) || (ropa && r(/^medias?\b/))) {
    const m = (s) => valor('Medias', s);
    if (r(/bebe/)) return m('Bebé');
    if (r(/escolar|colegial/)) return m('Escolares');
    if (r(/futbol|canillera/)) return m('Fútbol y canilleras');
    if (r(/valeta|baleta|velada|skala|aerobica|\bmaya\b/)) return m('Valetas y veladas');
    if (nina || nino || r(/infantil|orejitas/)) return m('Niños y niñas');
    if (hombre) return m('Hombre');
    if (dama) return m('Dama');
    return m('Tobilleras y unisex');
  }

  if (en('bebe') || r(/^baberos?\b|antireflujo/)) {
    const b = (s) => valor('Bebé', s);
    if (r(/media|zapat/)) return b('Medias y zapatos');
    if (r(/tetero|vaso|chup|rasca|rasc|extractor|termo|vajilla|leche|cuchara/)) return b('Teteros, vasos y chupos');
    if (r(/^baberos?\b|antireflujo/)) return b('Cobijas, toallas y baberos');
    if (r(/conjunto|vestido|enterizo|mameluco|pijama|body|semanario|sudadera|pantalon|set (dos|tres|pantal|piezas|cucos|primer|x|por)|camiseta|calzon|primer dia|fajero|blusa|gorro|top|boxer/)) return b('Ropa de bebé');
    if (r(/toalla|tolla|cobija|almohada|babero|panal|mosquitero|nido|cambiador|sabana|colchon/)) return b('Cobijas, toallas y baberos');
    return b('Cuidado y accesorios');
  }

  // Home textiles are recognised by name before clothing: some are typed as "Ropa"
  if (ropa || en('', 'lenceria hogar', 'cacharro', 'bolsos', 'hogar y decoracion', 'medias')) {
    const h = (s) => valor('Lencería hogar', s);
    if (en('lenceria hogar') && r(/^short|salida de bano/)) return valor('Ropa dama', r(/^short/) ? 'Leggins, shorts y pantalones' : 'Pijamas y batas');
    if (r(/^(juego |semijuego )?(de )?sabanas?|^semijuego|^fundas? (de |para )?almohada/)) return h('Sábanas');
    if (r(/^tendido|^edredon|^colcha\b|^acolchado|^cubrelecho|^pie de cama|^pie cama/)) return h('Tendidos y edredones');
    if (r(/^cobija|^sleeping/)) return h('Cobijas');
    if (r(/^(protector|forro|colchoneta|kit protector)/) && !r(/celular/)) return h('Protectores y forros');
    if (r(/^cortinas?|^velo\b/)) return h('Cortinas y velos');
    if (r(/^toalla|^kit toalla/)) return h('Toallas');
    if (r(/^tapete/)) return h('Tapetes');
    if (r(/^mantel|limpion|delantal|sacudidor|dulce abrigo|faldon|coge ?olla|kit coje|^individual/)) return h('Manteles, limpiones y delantales');
    if (r(/^almohada|^cojin|^funda coj/)) return h('Almohadas y cojines');
    if (r(/toldillo|hamaca|organizador (en )?tela/)) return h('Aseo, baño y organización');
  }

  if (ropa || c.has('ropa-interior-general') || (en('medias') && r(/^blusa/))) {
    const i = (s) => valor('Ropa interior', s);
    if (r(/pijama|batola|baby doll|\bbata\b/)) return infantil ? valor('Ropa niños', 'Pijamas') : valor('Ropa dama', 'Pijamas y batas');
    const prenda = r(/^(blusa|vestido|conjunto|enterizo|buso|camibuso)/);
    const interior = r(/brasier|brazier|\bpant[yi]s?\b|tanga|brasiler|cachetero|boxer|mompirr|calzon|\bcucos?\b|bikini|\bfaja|cinturilla|corset|crop ?top|\btop\b|reductor/) && !prenda;
    const enInterior = (en('ropa interior') || c.has('ropa-interior-general')) && !r(/^(blusa|vestido|body|buso)/);
    if (interior || enInterior) {
      if (r(/faja|cinturilla|corset|control|reductor/)) return i('Fajas y control');
      if (infantil) return i(nina || en('ropa nina') ? 'Niña' : 'Niño');
      if (r(/juvenil|principiante|junior/)) return i('Juvenil');
      if (r(/brasier|brazier/)) return i('Brasieres');
      if (r(/^(duo|trio|conjunto|set)/)) return i('Dúos y conjuntos');
      if (r(/cachetero/)) return i('Cacheteros');
      if (r(/tanga|brasiler/)) return i('Tangas y brasileras');
      if (r(/\bpant[yi]s?\b|calzon/)) return i('Panties');
      if (r(/boxer|bikini/)) return i(dama && !hombre ? 'Bóxer dama' : 'Bóxer hombre');
      if (r(/top|mompirr/)) return i('Tops y mompirris');
      return null;
    }
    if (infantil || c.has('ropa-nina') || c.has('ropa-nino')) return valor('Ropa niños', nina || en('ropa nina') || (!nino && c.has('ropa-nina')) ? 'Niña' : 'Niño');
    if (en('ropa hombre') || hombre || (!dama && c.has('ropa-hombre'))) {
      const s = (z) => valor('Ropa hombre', z);
      if (r(/pantaloneta|bermuda|short/)) return s('Pantalonetas');
      if (r(/sudadera|jogu?er|jogger|pantalon/)) return s('Sudaderas y pantalones');
      if (r(/buso|chaqueta|chompa/)) return s('Busos y chaquetas');
      if (r(/camis|polo/)) return s('Camisetas y camisillas');
      return s('Conjuntos y otros');
    }
    const d = (s) => valor('Ropa dama', s);
    if (r(/^(camibuso|buso|chaqueta)/)) return d('Busos');
    if (r(/body/)) return d('Bodys');
    if (r(/^(conjunto|set|duo)/)) return d('Conjuntos');
    if (r(/vestido|falda|enterizo/)) return d('Vestidos, faldas y enterizos');
    if (r(/^blus/)) return d('Blusas y camisetas');
    if (r(/leggin|ciclista|short|licra|biker|pantalon|sudadera|jogu?er/)) return d('Leggins, shorts y pantalones');
    if (r(/buso|chaqueta/)) return d('Busos');
    if (r(/blus|camis|polo|top|esqueleto|estraple|cuello|polera/)) return d('Blusas y camisetas');
    return null;
  }

  const g = (s) => valor('Regalos y variedades', s);
  const j = (s) => valor('Juguetería', s);
  const t = (s) => valor('Tecnología y ferretería', s);
  const z = (s) => valor('Belleza', s);

  if (en('escolar')) {
    const e = (s) => valor('Escolar', s);
    if (r(/borrador|corrector|sacapunta/)) return e('Borradores y correctores');
    if (r(/tijera|plastilina|foam|\bpega\b|silicona|cinta|bisturi|grapadora/)) return e('Tijeras y plastilina');
    if (r(/resaltador|marcador/)) return e('Resaltadores y marcadores');
    if (r(/lapicero|\blapiz|\blapices|portamina/) && !r(/^colou?r/)) return e('Lápices y lapiceros');
    if (r(/^colou?r|plumon|crayon|acuarela|pintura|pincel/)) return e('Colores y plumones');
    return e('Útiles y papelería');
  }

  if (r(/\bpeluche/) && !r(/tapete/)) return j('Peluches');
  if (r(/carta royal|crta royal/)) return j('Didácticos y otros');
  if (r(/camping|carpa/) && !r(/^morral/)) return g('Deporte, guantes y camping');
  if (r(/piscina|flotador|snorkel|inflador|inflable|dona neon/)) return j('Piscinas e inflables');
  if (r(/^flor|^girasol|^rosas? |incienso|portaretrat|^vela |llavero|^adorno|ramo de|bolsa.*regalo|^figura|^bombonera|flamenco|^muneco|^oso |animales (pq|surtidos)|porcelana|bandera|vuvuzela|recordatorio/)) return g('Flores, velas y decoración');
  if (c.has('sentimientos') && !en('jugueteria', 'cocina') && r(/\boso\b|flor|rosa\b|ramo|figura|vela\b/)) return g('Flores, velas y decoración');
  if (r(/sombrilla|paraguas|imper(t)?meable|poncho/)) return g('Sombrillas e impermeables');
  if (r(/^gorr|sombrero|^pava|panoleta/) && !r(/bano/)) return g('Gorras y sombreros');

  if (r(/lonchera/)) return valor('Cocina', 'Recipientes y loncheras');
  if (en('bolsos') || r(/^(morral|bolso|billetera|monedero|rinonera|correa|cosmetiquera|mochila|tula|neceser|bolsa viajera|pechera|piernera)/)) {
    const b = (s) => valor('Bolsos', s);
    if (r(/morral|mochila|tula/)) return b('Morrales y tulas');
    if (r(/billetera|monedero|porta documentos/)) return b('Billeteras y monederos');
    if (r(/correa/)) return b('Correas');
    if (r(/rinonera|piernera|pechera|manos libre|carriel|canguro/)) return b('Riñoneras y manos libres');
    if (r(/cosmetiquera|neceser/)) return b('Cosmetiqueras');
    return b('Bolsos y viaje');
  }

  if (en('cosmeticos') || c.has('cosmeticos') || r(/afeitar|cortadora|patillera|plancha.*pelo|secador|gorro de bano|bomba de bano|raspacallo|cortaunas|copitos/)) {
    if (r(/shamp|acondicionador|tratamiento|capilar|cabello|gomina|peinar|crecepelo|plancha|cepillo|peinilla|patillera|afeitar|cortadora|maquina de cortar|secador/) && !r(/dental|bano/)) return z('Cabello');
    if (r(/crema|exfoliante|aceite|placenta|mascarilla|agua (de )?rosas|gel (arnica|calendula|caliente|artiko|frio)/)) return z('Cremas y cuidado corporal');
    if (r(/locion|colonia|desodorante|perfume/)) return z('Lociones y perfumes');
    if (r(/jabon|ducha|panitos|desinfectante|bano|dental|copitos/)) return z('Baño y aseo personal');
    return z('Accesorios de belleza');
  }

  if (en('jugueteria') || (c.has('jugueteria') && en('cacharro'))) {
    if (r(/balon|patines|pelota|guante/)) return j('Balones y patines');
    if (r(/carro|pista|grua|retroexc|helicop|volqueta|tanque|moto|avion|lanzador|impulso|construccion/)) return j('Carros, pistas y lanzadores');
    if (r(/mune[cq]|bebe|cocina|doctor|mueble|tocador|kokolino|pipo/)) return j('Muñecas y juego de roles');
    return j('Didácticos y otros');
  }

  if (en('tecnologia') || r(/lampara|audifono|cargador|\bcable\b|antena|\bradio|calculadora|\bpilas\b/)) {
    if (r(/maquina|mini plancha/)) return z('Cabello');
    if (r(/lampara/)) return t('Lámparas');
    if (r(/^flor|^oso |almohada/)) return g('Flores, velas y decoración');
    return t('Audio, cargadores y cables');
  }
  if (en('ferreteria', 'herramienta', 'herramientas') || c.has('ferreteria-y-sombrillas') || r(/pistola|pega magica|pulpo caucho|eslinga|malla caucho/)) {
    if (r(/linterna/)) return t('Linternas');
    if (r(/extension|multitoma|interruptor|\btoma|bombillo|circuito|aislante/)) return t('Extensiones y eléctricos');
    return t('Herramientas y candados');
  }

  if (r(/tetero|chup|rasca enc|rascaenc|panalera|bebe|vasenilla/)) return valor('Bebé', 'Teteros, vasos y chupos');
  if (r(/guante|rodillera|canillera|balon|pelota/)) return g('Deporte, guantes y camping');
  if (r(/camiseta|buso/)) return valor('Ropa hombre', 'Camisetas y camisillas');

  if (en('cocina', 'termos') || c.has('cocina') || r(/termo|vaso|\bcoca|recipiente|escurridor|colador|cuchar|cuchill|sarten|\bolla|hielera|jarra|copa|bandeja|batidor|quesera|porta ?comida|molde|abrelatas|triturador|picador|\bpicar\b|vajilla|cubiertos|cafetera|condimentero|w(h)?iskera|destapador/)) {
    const k = (s) => valor('Cocina', s);
    if (r(/termo|botilito|\bvaso|copa|jarra|\btaza|botella|cervecero|hielera|wh?iskera/)) return k('Vasos, termos y jarras');
    if (r(/sarten|\bolla|cacerola|cafetera|estufa|waflera|licuadora|refractaria|molde/)) return k('Ollas, sartenes y electro');
    if (r(/recipiente|\bcoca|tarro|porta ?comida|conservatodo|organizador|sanduchera|ponchera|platon|balde|papelera|canasta|condimentero/)) return k('Recipientes y loncheras');
    if (r(/\bplato|vajilla|ensaladera|bandeja|servilletero|quesera|bowl|individual|salero|\bmesa\b/)) return k('Vajilla y mesa');
    return k('Utensilios y cuchillos');
  }

  if (r(/organizador|jabonera|cepillo|gancho|perchero|estante|zapatero|matera|cenicero|papelera|caneo|esquinero|espejo|reloj|puff|butaco|balde|\bcaja|canasta|bolsa|costurero|pastillero|kit lava|dispensador|gramera|pesa|porta|betun/)) return valor('Lencería hogar', 'Aseo, baño y organización');
  return null;
}

async function definicion() {
  const { metafieldDefinitions } = await gql(`{ metafieldDefinitions(first: 1, ownerType: PRODUCT, namespace: "${CAMPO.namespace}", key: "${CAMPO.key}") { nodes { id } } }`);
  if (metafieldDefinitions.nodes[0]) return metafieldDefinitions.nodes[0].id;
  const r = revisarErrores(
    (
      await gql(`mutation($d: MetafieldDefinitionInput!) { metafieldDefinitionCreate(definition: $d) { createdDefinition { id } userErrors { field message } } }`, {
        d: {
          ...CAMPO,
          name: 'Subcategoría de la tienda',
          description: 'Decide en qué subcategoría del menú aparece el producto. Se llena sola; si la cambias a mano, se respeta.',
          ownerType: 'PRODUCT',
          type: 'single_line_text_field',
          pin: true,
          validations: [{ name: 'choices', value: JSON.stringify(VALORES) }],
          capabilities: { smartCollectionCondition: { enabled: true }, adminFilterable: { enabled: true } },
        },
      })
    ).metafieldDefinitionCreate,
    'Crear campo de subcategoría'
  );
  return r.createdDefinition.id;
}

async function leerActivos() {
  const out = [];
  let after = null;
  for (;;) {
    const { products } = await gql(
      `query($after: String) { products(first: 100, query: "status:active", after: $after) { nodes { id title productType valor: metafield(namespace: "gestion", key: "subcategoria") { value } collections(first: 15) { nodes { handle } } } pageInfo { hasNextPage endCursor } } }`,
      { after }
    );
    out.push(...products.nodes);
    if (!products.pageInfo.hasNextPage) return out;
    after = products.pageInfo.endCursor;
  }
}

async function crearColecciones(definitionId) {
  const { shop } = await gql(`{ shop { id metafield(namespace: "gestion", key: "subcategorias_creadas") { value } } }`);
  let creadas = [];
  try {
    creadas = JSON.parse((shop.metafield && shop.metafield.value) || '[]');
  } catch (e) {
    // start again from an empty record; existing handles are still skipped below
  }
  const faltan = COLECCIONES.filter((c) => !creadas.includes(c.handle));
  if (!faltan.length) return [];
  const publicationId = await tiendaOnline();
  const nuevas = [];
  for (const c of faltan) {
    const { collectionByIdentifier: existe } = await gql(`query($h: String!) { collectionByIdentifier(identifier: { handle: $h }) { id } }`, { h: c.handle });
    if (!existe) {
      const { collection } = revisarErrores(
        (
          await gql(`mutation($c: CollectionCreateInput!) { collectionCreate(collection: $c) { collection { id } userErrors { field message } } }`, {
            c: {
              title: c.titulo,
              handle: c.handle,
              sortOrder: 'MANUAL',
              seo: { title: `${c.titulo} al por mayor | Paisalandia`, description: `${c.titulo} al por mayor en Paisalandia, distribuidora mayorista en Medellín. Precios de mayorista y envíos a toda Colombia.` },
              sources: [{ source: { title: 'Subcategoría', inclusion: { matchType: 'ANY', conditions: [{ metafieldString: { definitionId, matchType: 'ANY', relation: 'EQUALS', values: c.valores } }] } } }],
            },
          })
        ).collectionCreate,
        `Crear colección ${c.handle}`
      );
      revisarErrores(
        (await gql(`mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }`, { id: collection.id, input: [{ publicationId }] })).publishablePublish,
        `Publicar colección ${c.handle}`
      );
      nuevas.push(c.handle);
    }
    creadas.push(c.handle);
    // Saved after each one, so a run cut short continues where it stopped
    revisarErrores(
      (
        await gql(`mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { field message } } }`, {
          m: [{ ownerId: shop.id, namespace: 'gestion', key: 'subcategorias_creadas', type: 'json', value: JSON.stringify(creadas) }],
        })
      ).metafieldsSet,
      'Guardar colecciones creadas'
    );
  }
  return nuevas;
}

async function mantenerSubcategorias() {
  const definitionId = await definicion();
  const productos = await leerActivos();
  const validos = new Set(VALORES);
  const cambios = [];
  const sinUbicar = [];
  for (const p of productos) {
    if (p.valor && validos.has(p.valor.value)) continue;
    const v = clasificar({ title: p.title, productType: p.productType, colecciones: p.collections.nodes.map((c) => c.handle) });
    if (v) cambios.push({ ownerId: p.id, ...CAMPO, type: 'single_line_text_field', value: v });
    else sinUbicar.push(p.title);
  }
  for (let i = 0; i < cambios.length; i += 25) {
    revisarErrores((await gql(`mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { field message } } }`, { m: cambios.slice(i, i + 25) })).metafieldsSet, 'Guardar subcategoría');
  }
  const creadas = await crearColecciones(definitionId);
  return { clasificados: cambios.length, sinUbicar: sinUbicar.length, ejemplos: sinUbicar.slice(0, 40), creadas };
}

module.exports = { mantenerSubcategorias, clasificar, VALORES, COLECCIONES };
