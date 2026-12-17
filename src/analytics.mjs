// vendas-pbi — lógica pura do dashboard (sem DOM, sem I/O).
//
// Separada da UI de propósito: tudo aqui é função pura e determinística,
// testada por tests/*.test.js com node:test. A UI (src/app.mjs) só renderiza
// o que estas funções devolvem. Nenhum dado pessoal, nenhum segredo, nenhum
// acesso a rede — o dataset é fictício e gerado localmente (seed fixa).

// ---------------------------------------------------------------------------
// PRNG determinístico (mulberry32) — o mesmo seed gera sempre o mesmo dataset.
// ---------------------------------------------------------------------------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Catálogo — mercadinho de bairro fictício ("Mercadinho Bom Preço").
// Preços em R$ (valores de referência de varejo brasileiro, 2025/2026).
// ---------------------------------------------------------------------------
export const PRODUCTS = [
  { id: "arroz-5kg", name: "Arroz branco 5 kg", category: "Mercearia", price: 24.9 },
  { id: "feijao-1kg", name: "Feijão carioca 1 kg", category: "Mercearia", price: 8.49 },
  { id: "cafe-500g", name: "Café torrado 500 g", category: "Mercearia", price: 19.9 },
  { id: "acucar-1kg", name: "Açúcar cristal 1 kg", category: "Mercearia", price: 4.99 },
  { id: "oleo-900ml", name: "Óleo de soja 900 ml", category: "Mercearia", price: 7.89 },
  { id: "leite-1l", name: "Leite integral 1 L", category: "Laticínios", price: 5.49 },
  { id: "pao-kg", name: "Pão francês (kg)", category: "Padaria", price: 16.9 },
  { id: "ovos-12", name: "Ovos brancos 12 un.", category: "Laticínios", price: 13.9 },
  { id: "sabao-1kg", name: "Sabão em pó 1 kg", category: "Limpeza", price: 12.9 },
  { id: "shampoo-350", name: "Shampoo 350 ml", category: "Higiene", price: 15.9 },
  { id: "frango-kg", name: "Frango resfriado (kg)", category: "Açougue", price: 12.49 },
  { id: "banana-kg", name: "Banana prata (kg)", category: "Hortifruti", price: 6.99 },
];

export const CHANNELS = [
  { id: "loja", name: "Loja física", weight: 0.46 },
  { id: "whatsapp", name: "WhatsApp", weight: 0.22 },
  { id: "site", name: "Site", weight: 0.14 },
  { id: "marketplace", name: "Marketplace", weight: 0.11 },
  { id: "representante", name: "Representante", weight: 0.07 },
];

export const SELLERS = [
  { id: "ana", name: "Ana Souza" },
  { id: "bruno", name: "Bruno Lima" },
  { id: "carla", name: "Carla Mendes" },
  { id: "diego", name: "Diego Ramos" },
  { id: "elisa", name: "Elisa Prado" },
  { id: "fabio", name: "Fábio Nunes" },
];

export const REGIONS = [
  { id: "sudeste", name: "Sudeste", weight: 0.44 },
  { id: "sul", name: "Sul", weight: 0.18 },
  { id: "nordeste", name: "Nordeste", weight: 0.17 },
  { id: "centro-oeste", name: "Centro-Oeste", weight: 0.12 },
  { id: "norte", name: "Norte", weight: 0.09 },
];

// Vendedor atende só algumas regiões (regra de negócio realista do dataset).
export const SELLER_REGIONS = {
  ana: ["sudeste", "sul"],
  bruno: ["sudeste", "centro-oeste"],
  carla: ["nordeste", "norte"],
  diego: ["sudeste", "sul"],
  elisa: ["sul", "centro-oeste"],
  fabio: ["nordeste", "sudeste"],
};

export const DEFAULT_SEED = 42;
export const DEFAULT_COUNT = 1500;
export const DATA_START = "2025-01-01";
export const DATA_END = "2026-11-30";

// ---------------------------------------------------------------------------
// Utilidades de data (strings YYYY-MM-DD, sem fuso — o dataset é por dia).
// ---------------------------------------------------------------------------
export function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null; // ex.: 2025-02-30 não existe
  }
  return date;
}

export function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function pickWeighted(rng, entries) {
  let roll = rng();
  for (const entry of entries) {
    if (roll < entry.weight) return entry;
    roll -= entry.weight;
  }
  return entries[entries.length - 1];
}

// ---------------------------------------------------------------------------
// Gerador de dados — determinístico para (seed, count, start, end).
// Sazonalidade: dezembro forte, janeiro fraco; crescimento ~0,8%/mês.
// ---------------------------------------------------------------------------
export function generateSales(options = {}) {
  const seed = Number.isInteger(options.seed) ? options.seed : DEFAULT_SEED;
  const count = clampInt(options.count, 100, 10000, DEFAULT_COUNT);
  const start = parseDate(options.start) ?? parseDate(DATA_START);
  const end = parseDate(options.end) ?? parseDate(DATA_END);
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (endMs < startMs) throw new RangeError("data final anterior à data inicial");
  const spanDays = Math.floor((endMs - startMs) / 86400000);

  const rng = mulberry32(seed);
  const sales = [];
  for (let i = 0; i < count; i += 1) {
    // Dia sorteado com viés de sazonalidade (dezembro pesa mais).
    let dayOffset = Math.floor(rng() * (spanDays + 1));
    const probe = new Date(startMs + dayOffset * 86400000);
    const month = probe.getUTCMonth(); // 0–11
    const seasonal = month === 11 ? 1.35 : month === 0 ? 0.8 : month === 6 ? 0.9 : 1.0;
    if (rng() > seasonal) {
      dayOffset = Math.floor(rng() * (spanDays + 1));
    }
    const date = new Date(startMs + dayOffset * 86400000);
    const product = PRODUCTS[Math.floor(rng() * PRODUCTS.length)];
    const channel = pickWeighted(rng, CHANNELS);
    const seller = SELLERS[Math.floor(rng() * SELLERS.length)];
    const regions = SELLER_REGIONS[seller.id] ?? REGIONS.map((r) => r.id);
    const region = regions[Math.floor(rng() * regions.length)];
    const qty = 1 + Math.floor(rng() * rng() * 12); // 1–12, viés para pouco
    // Preço com variação de ±5% (promoção / arredondamento de caixa).
    const unitPrice = round2(product.price * (0.95 + rng() * 0.1));
    sales.push({
      id: i + 1,
      date: formatDate(date),
      product: product.id,
      productName: product.name,
      category: product.category,
      channel: channel.id,
      channelName: channel.name,
      seller: seller.id,
      sellerName: seller.name,
      region,
      regionName: REGIONS.find((r) => r.id === region).name,
      qty,
      unitPrice,
      total: round2(qty * unitPrice),
    });
  }
  // Ordem cronológica (estável por id) — o CSV e o dashboard leem na mesma ordem.
  sales.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
  return sales;
}

export function round2(value) {
  return Math.round(value * 100) / 100;
}

export function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

// ---------------------------------------------------------------------------
// Filtros — tudo validado contra allowlists; valor desconhecido = ignorado.
// ---------------------------------------------------------------------------
export const PERIOD_PRESETS = ["30d", "90d", "180d", "365d", "2025", "2026", "tudo"];

export function emptyFilters() {
  return {
    period: "180d",
    channel: "todos",
    region: "todas",
    seller: "todos",
    product: "todos",
    search: "",
  };
}

/** Valida filtros vindos da URL, do formulário ou do drill-down. Nunca lança.
 * @param {Record<string, unknown>} [raw] filtros não confiáveis
 * @returns {ReturnType<typeof emptyFilters>} filtros validados
 */
export function sanitizeFilters(raw = {}) {
  const out = emptyFilters();
  if (typeof raw !== "object" || raw === null) return out;
  if (typeof raw.period === "string" && PERIOD_PRESETS.includes(raw.period)) out.period = raw.period;
  if (typeof raw.channel === "string" && (raw.channel === "todos" || CHANNELS.some((c) => c.id === raw.channel))) {
    out.channel = raw.channel;
  }
  if (typeof raw.region === "string" && (raw.region === "todas" || REGIONS.some((r) => r.id === raw.region))) {
    out.region = raw.region;
  }
  if (typeof raw.seller === "string" && (raw.seller === "todos" || SELLERS.some((s) => s.id === raw.seller))) {
    out.seller = raw.seller;
  }
  if (typeof raw.product === "string" && (raw.product === "todos" || PRODUCTS.some((p) => p.id === raw.product))) {
    out.product = raw.product;
  }
  if (typeof raw.search === "string") out.search = raw.search.trim().slice(0, 60);
  return out;
}

/** Intervalo [from, to] (inclusive) de um preset, relativo à última data do dataset. */
export function periodRange(sales, period) {
  const valid = (Array.isArray(sales) ? sales : []).filter(
    (s) => s && typeof s === "object" && typeof s.date === "string" && parseDate(s.date),
  );
  if (valid.length === 0) return null;
  const maxDateStr = valid.reduce((m, s) => (s.date > m ? s.date : m), valid[0].date);
  const minDateStr = valid.reduce((m, s) => (s.date < m ? s.date : m), valid[0].date);
  const maxDate = parseDate(maxDateStr);
  if (period === "tudo") {
    return { from: minDateStr, to: maxDateStr };
  }
  if (period === "2025") return { from: "2025-01-01", to: "2025-12-31" };
  if (period === "2026") return { from: "2026-01-01", to: "2026-12-31" };
  const days = { "30d": 30, "90d": 90, "180d": 180, "365d": 365 }[period] ?? 180;
  return { from: formatDate(addDays(maxDate, -(days - 1))), to: formatDate(maxDate) };
}

/** Período anterior, do mesmo tamanho, imediatamente antes de [from, to]. */
export function previousRange(range) {
  const from = parseDate(range.from);
  const to = parseDate(range.to);
  if (!from || !to) return null;
  const days = Math.floor((to.getTime() - from.getTime()) / 86400000) + 1;
  return { from: formatDate(addDays(from, -days)), to: formatDate(addDays(from, -1)) };
}

export function filterSales(sales, filters) {
  const f = sanitizeFilters(filters);
  const range = periodRange(sales, f.period);
  const needle = f.search.toLowerCase();
  return (Array.isArray(sales) ? sales : []).filter((s) => {
    if (!s || typeof s !== "object") return false;
    if (range && (s.date < range.from || s.date > range.to)) return false;
    if (f.channel !== "todos" && s.channel !== f.channel) return false;
    if (f.region !== "todas" && s.region !== f.region) return false;
    if (f.seller !== "todos" && s.seller !== f.seller) return false;
    if (f.product !== "todos" && s.product !== f.product) return false;
    if (needle && !`${s.productName} ${s.category}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export function filterByRange(sales, range) {
  if (!range) return Array.isArray(sales) ? [...sales] : [];
  return (Array.isArray(sales) ? sales : []).filter(
    (s) => s && typeof s === "object" && s.date >= range.from && s.date <= range.to,
  );
}

// ---------------------------------------------------------------------------
// KPIs e agregações.
// ---------------------------------------------------------------------------
export function computeKpis(current, previous) {
  const rows = (list) => (Array.isArray(list) ? list.filter((s) => s && typeof s === "object") : []);
  const sum = (list) => rows(list).reduce((acc, s) => acc + (Number.isFinite(s.total) ? s.total : 0), 0);
  const items = (list) => rows(list).reduce((acc, s) => acc + (Number.isFinite(s.qty) ? s.qty : 0), 0);
  const cur = rows(current);
  const prev = rows(previous);
  const revenue = sum(cur);
  const prevRevenue = sum(prev);
  const orders = cur.length;
  const prevOrders = prev.length;
  const ticket = orders > 0 ? revenue / orders : 0;
  const prevTicket = prevOrders > 0 ? prevRevenue / prevOrders : 0;
  const totalItems = items(current);
  const prevItems = items(previous);
  return {
    revenue: round2(revenue),
    revenueTrend: pctChange(revenue, prevRevenue),
    orders,
    ordersTrend: pctChange(orders, prevOrders),
    ticket: round2(ticket),
    ticketTrend: pctChange(ticket, prevTicket),
    items: totalItems,
    itemsTrend: pctChange(totalItems, prevItems),
  };
}

export function pctChange(current, previous) {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

/** Agrega por chave (produto, canal, vendedor, região ou categoria). */
export function aggregateBy(sales, key) {
  const map = new Map();
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!s || typeof s !== "object") continue;
    const id = s[key];
    const label = s[`${key}Name`] ?? id;
    const entry = map.get(id) ?? { id, label, revenue: 0, orders: 0, items: 0 };
    entry.revenue = round2(entry.revenue + (Number.isFinite(s.total) ? s.total : 0));
    entry.orders += 1;
    entry.items += Number.isFinite(s.qty) ? s.qty : 0;
    map.set(id, entry);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

/** Série temporal: receita por dia (para o gráfico de evolução). */
export function dailySeries(sales) {
  const map = new Map();
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!s || typeof s !== "object" || typeof s.date !== "string" || !parseDate(s.date)) continue;
    const entry = map.get(s.date) ?? { date: s.date, revenue: 0, orders: 0 };
    entry.revenue = round2(entry.revenue + (Number.isFinite(s.total) ? s.total : 0));
    entry.orders += 1;
    map.set(s.date, entry);
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Série mensal: receita por mês YYYY-MM (para o gráfico de evolução). */
export function monthlySeries(sales) {
  const map = new Map();
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!s || typeof s !== "object" || typeof s.date !== "string" || !parseDate(s.date)) continue;
    const month = s.date.slice(0, 7);
    const entry = map.get(month) ?? { month, revenue: 0, orders: 0 };
    entry.revenue = round2(entry.revenue + (Number.isFinite(s.total) ? s.total : 0));
    entry.orders += 1;
    map.set(month, entry);
  }
  return [...map.values()].sort((a, b) => (a.month < b.month ? -1 : 1));
}

// ---------------------------------------------------------------------------
// Exportação CSV — com neutralização de injeção de fórmula (OWASP: CSV Injection).
// Célula que começa com =, +, -, @, tab ou CR ganha prefixo de aspas
// simples — inclusive com espaço(s) antes do sinal (" =2+2"), que
// planilhas podem aparar e interpretar como fórmula.
// ---------------------------------------------------------------------------
const CSV_HEADERS = ["id", "data", "produto", "categoria", "canal", "vendedor", "regiao", "quantidade", "preco_unitario", "total"];

export function csvEscape(value) {
  let text = String(value ?? "");
  if (/^[\s\uFEFF]*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
  if (/[";\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function salesToCsv(sales) {
  const lines = [CSV_HEADERS.join(";")];
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!s || typeof s !== "object") continue;
    lines.push(
      [
        s.id,
        s.date,
        s.productName,
        s.category,
        s.channelName,
        s.sellerName,
        s.regionName,
        s.qty,
        Number.isFinite(s.unitPrice) ? s.unitPrice.toFixed(2).replace(".", ",") : "",
        Number.isFinite(s.total) ? s.total.toFixed(2).replace(".", ",") : "",
      ]
        .map(csvEscape)
        .join(";"),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------------------
// Formatação pt-BR.
// ---------------------------------------------------------------------------
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const num = new Intl.NumberFormat("pt-BR");

export function formatBRL(value) {
  return brl.format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value) {
  return num.format(Number.isFinite(value) ? value : 0);
}

export function formatTrend(value) {
  if (value === null || value === undefined) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${String(value).replace(".", ",")}%`;
}
