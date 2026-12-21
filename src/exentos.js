// IVA-exempt products. The Colombia market adds 19% to every price because the ERP sends taxed
// products without IVA; exempt products come with their final price, so for them this keeps:
//  - a fixed price in the Colombia price list equal to the ERP price (no +19%), and
//  - "charge tax" off.
// A product is exempt when it has the tag ETIQUETA. If the ERP ever wipes the tag, it stays exempt
// while "charge tax" is off and it has its fixed price. To make it taxed again: remove the tag AND
// turn "charge tax" on; the fixed price is then removed here.
const { gql, revisarErrores } = require('./shopify');

const ETIQUETA = 'exento-iva';
const VARIANTE = 'id sku price taxable product { id tags }';

const iguales = (a, b) => Math.abs(Number(a) - Number(b)) < 0.005;

async function listaColombia() {
  const { priceLists } = await gql(`{ priceLists(first: 20) { nodes { id currency catalog { title } } } }`);
  const lista = priceLists.nodes.find((l) => l.catalog && /colombia/i.test(l.catalog.title));
  if (!lista) throw new Error('No se encontró la lista de precios del mercado Colombia');
  return lista;
}

async function variantesEtiquetadas() {
  const out = [];
  let after = null;
  for (;;) {
    const { productVariants } = await gql(
      `query($q: String!, $after: String) { productVariants(first: 200, query: $q, after: $after) { nodes { ${VARIANTE} } pageInfo { hasNextPage endCursor } } }`,
      { q: `tag:${ETIQUETA}`, after }
    );
    // The search index can lag behind or match loosely: trust the product's own tags
    out.push(...productVariants.nodes.filter((v) => v.product.tags.includes(ETIQUETA)));
    if (!productVariants.pageInfo.hasNextPage) return out;
    after = productVariants.pageInfo.endCursor;
  }
}

async function preciosFijos(listaId) {
  const out = [];
  let after = null;
  for (;;) {
    const { priceList } = await gql(
      `query($id: ID!, $after: String) { priceList(id: $id) { prices(first: 200, originType: FIXED, after: $after) { nodes { price { amount } variant { ${VARIANTE} } } pageInfo { hasNextPage endCursor } } } }`,
      { id: listaId, after }
    );
    out.push(...priceList.prices.nodes);
    if (!priceList.prices.pageInfo.hasNextPage) return out;
    after = priceList.prices.pageInfo.endCursor;
  }
}

// Pure decision, so it can be tested without Shopify
function decidir(etiquetadas, fijos) {
  const fijoDe = new Map(fijos.map((f) => [f.variant.id, f.price.amount]));
  const exentas = new Map(etiquetadas.map((v) => [v.id, v]));
  const retirar = [];
  for (const { variant: v, price } of fijos) {
    if (exentas.has(v.id) || v.product.tags.includes(ETIQUETA) || !v.taxable) exentas.set(v.id, v);
    // Only prices equal to the ERP's are ours: a different one was set by hand and is left alone
    else if (iguales(price.amount, v.price)) retirar.push(v);
  }
  const lista = [...exentas.values()].filter((v) => Number(v.price) > 0);
  return {
    exentas: lista,
    fijar: lista.filter((v) => !fijoDe.has(v.id) || !iguales(fijoDe.get(v.id), v.price)),
    sinImpuesto: lista.filter((v) => v.taxable),
    retirar,
  };
}

async function mantenerExentos() {
  const lista = await listaColombia();
  const { exentas, fijar, sinImpuesto, retirar } = decidir(await variantesEtiquetadas(), await preciosFijos(lista.id));

  for (let i = 0; i < fijar.length; i += 200) {
    const prices = fijar.slice(i, i + 200).map((v) => ({ variantId: v.id, price: { amount: v.price, currencyCode: lista.currency } }));
    revisarErrores(
      (await gql(`mutation($l: ID!, $p: [PriceListPriceInput!]!) { priceListFixedPricesAdd(priceListId: $l, prices: $p) { userErrors { field message } } }`, { l: lista.id, p: prices })).priceListFixedPricesAdd,
      'Precio de producto exento'
    );
  }
  for (const v of sinImpuesto) {
    revisarErrores(
      (await gql(`mutation($p: ID!, $v: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $p, variants: $v) { userErrors { field message } } }`, { p: v.product.id, v: [{ id: v.id, taxable: false }] }))
        .productVariantsBulkUpdate,
      'Quitar impuesto'
    );
  }
  if (retirar.length) {
    revisarErrores(
      (await gql(`mutation($l: ID!, $v: [ID!]!) { priceListFixedPricesDelete(priceListId: $l, variantIds: $v) { userErrors { field message } } }`, { l: lista.id, v: retirar.map((v) => v.id) })).priceListFixedPricesDelete,
      'Retirar precio de producto exento'
    );
  }
  return { exentos: exentas.length, precios: fijar.map((v) => v.sku), sinImpuesto: sinImpuesto.map((v) => v.sku), retirados: retirar.map((v) => v.sku) };
}

module.exports = { mantenerExentos, decidir };
