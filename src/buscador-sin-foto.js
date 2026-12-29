// Products without a photo don't show in the store's search (owner request 2026-12-29).
// Shopify hides a product from storefront search with the metafield seo.hidden = 1 (this also keeps it
// out of Google). It is set here on published products without a photo and removed as soon as they get one.
// The mark gestion.oculto_sin_foto says it was this module: a seo.hidden set by hand is never touched.
const { gql, revisarErrores } = require('./shopify');

const LOTE = 12; // metafieldsSet takes 25 metafields; each product needs two

// Pure decision, so it can be tested without Shopify
function decidir(productos) {
  const oculto = (p) => !!(p.oculto && p.oculto.value === '1');
  return {
    ocultar: productos.filter((p) => !p.featuredMedia && !oculto(p)),
    mostrar: productos.filter((p) => p.featuredMedia && p.marca),
  };
}

async function leerActivos() {
  const out = [];
  let after = null;
  for (;;) {
    const { products } = await gql(
      `query($after: String) { products(first: 250, query: "status:active published_status:published", after: $after) { nodes { id featuredMedia { id } oculto: metafield(namespace: "seo", key: "hidden") { value } marca: metafield(namespace: "gestion", key: "oculto_sin_foto") { value } } pageInfo { hasNextPage endCursor } } }`,
      { after }
    );
    out.push(...products.nodes);
    if (!products.pageInfo.hasNextPage) return out;
    after = products.pageInfo.endCursor;
  }
}

async function ocultarSinFotoDelBuscador() {
  const { ocultar, mostrar } = decidir(await leerActivos());
  for (let i = 0; i < ocultar.length; i += LOTE) {
    const metafields = ocultar.slice(i, i + LOTE).flatMap((p) => [
      { ownerId: p.id, namespace: 'seo', key: 'hidden', type: 'number_integer', value: '1' },
      { ownerId: p.id, namespace: 'gestion', key: 'oculto_sin_foto', type: 'boolean', value: 'true' },
    ]);
    revisarErrores((await gql(`mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { field message } } }`, { m: metafields })).metafieldsSet, 'Ocultar del buscador');
  }
  for (let i = 0; i < mostrar.length; i += LOTE) {
    const m = mostrar.slice(i, i + LOTE).flatMap((p) => [
      { ownerId: p.id, namespace: 'seo', key: 'hidden' },
      { ownerId: p.id, namespace: 'gestion', key: 'oculto_sin_foto' },
    ]);
    revisarErrores((await gql(`mutation($m: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $m) { userErrors { field message } } }`, { m })).metafieldsDelete, 'Mostrar en el buscador');
  }
  return { ocultados: ocultar.length, mostrados: mostrar.length };
}

module.exports = { ocultarSinFotoDelBuscador, decidir };
