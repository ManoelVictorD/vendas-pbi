// vendas-pbi — UI do dashboard (módulo ES, sem dependências externas).
//
// Frame-buster (compensação A7 no GitHub Pages, que não permite header):
// se a página for embutida num frame, sai dele. A leitura de window.top
// nunca acontece (só a comparação de identidade e a escrita de location,
// ambas permitidas entre origens) e o bloco está em try/catch — nenhuma
// mensagem no console (A39).
try {
  if (window.self !== window.top) {
    window.top.location = window.self.location;
  }
} catch {
  // Frame de outra origem bloqueou a navegação: nada a fazer sem logar erro.
}

import {
  CHANNELS,
  DEFAULT_COUNT,
  DEFAULT_SEED,
  PRODUCTS,
  REGIONS,
  SELLERS,
  aggregateBy,
  clampInt,
  computeKpis,
  emptyFilters,
  filterByRange,
  filterSales,
  formatBRL,
  formatNumber,
  formatTrend,
  generateSales,
  monthlySeries,
  periodRange,
  previousRange,
  salesToCsv,
  sanitizeFilters,
} from "./analytics.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("aria-") || key === "role" || key === "tabindex") node.setAttribute(key, String(value));
    else node.setAttribute(key, String(value));
  }
  if (text !== null && text !== undefined) node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function svgText(x, y, text, attrs = {}) {
  const node = svgEl("text", { x, y, ...attrs });
  node.textContent = text;
  return node;
}

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
let sales = generateSales({ seed: DEFAULT_SEED, count: DEFAULT_COUNT });
let seed = DEFAULT_SEED;
let count = DEFAULT_COUNT;
let filters = emptyFilters();

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeFilters({
    period: params.get("periodo") ?? undefined,
    channel: params.get("canal") ?? undefined,
    region: params.get("regiao") ?? undefined,
    seller: params.get("vendedor") ?? undefined,
    product: params.get("produto") ?? undefined,
    search: params.get("busca") ?? undefined,
  });
}

function syncUrl() {
  const params = new URLSearchParams();
  if (filters.period !== "180d") params.set("periodo", filters.period);
  if (filters.channel !== "todos") params.set("canal", filters.channel);
  if (filters.region !== "todas") params.set("regiao", filters.region);
  if (filters.seller !== "todos") params.set("vendedor", filters.seller);
  if (filters.product !== "todos") params.set("produto", filters.product);
  if (filters.search) params.set("busca", filters.search);
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

// ---------------------------------------------------------------------------
// Renderização
// ---------------------------------------------------------------------------
function setTrend(node, value) {
  node.textContent = formatTrend(value);
  node.classList.remove("positiva", "negativa", "neutra");
  if (value === null || value === undefined || value === 0) node.classList.add("neutra");
  else if (value > 0) node.classList.add("positiva");
  else node.classList.add("negativa");
}

function renderKpis(current, previous) {
  const kpis = computeKpis(current, previous);
  document.getElementById("kpi-receita-valor").textContent = formatBRL(kpis.revenue);
  setTrend(document.getElementById("kpi-receita-tendencia"), kpis.revenueTrend);
  document.getElementById("kpi-pedidos-valor").textContent = formatNumber(kpis.orders);
  setTrend(document.getElementById("kpi-pedidos-tendencia"), kpis.ordersTrend);
  document.getElementById("kpi-ticket-valor").textContent = formatBRL(kpis.ticket);
  setTrend(document.getElementById("kpi-ticket-tendencia"), kpis.ticketTrend);
  document.getElementById("kpi-itens-valor").textContent = formatNumber(kpis.items);
  setTrend(document.getElementById("kpi-itens-tendencia"), kpis.itemsTrend);
  return kpis;
}

function renderLineChart(container, series) {
  container.replaceChildren();
  const width = 960;
  const height = 300;
  const padL = 96;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const svg = svgEl("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": "Evolução mensal da receita",
  });
  if (series.length === 0) {
    svg.appendChild(svgText(width / 2, height / 2, "Sem vendas no período filtrado.", { "text-anchor": "middle" }));
    container.appendChild(svg);
    return;
  }
  const max = Math.max(...series.map((s) => s.revenue), 1);
  const x = (i) => padL + (i * (width - padL - padR)) / Math.max(series.length - 1, 1);
  const y = (v) => padT + (1 - v / max) * (height - padT - padB);
  // Grade + eixo Y.
  for (let g = 0; g <= 4; g += 1) {
    const value = (max * g) / 4;
    const gy = y(value);
    svg.appendChild(svgEl("line", { x1: padL, y1: gy, x2: width - padR, y2: gy, class: "grade-linha" }));
    svg.appendChild(svgText(padL - 8, gy + 4, formatBRL(value), { "text-anchor": "end", class: "eixo" }));
  }
  const points = series.map((s, i) => `${x(i)},${y(s.revenue)}`).join(" ");
  const area = svgEl("polygon", {
    points: `${padL},${y(0)} ${points} ${x(series.length - 1)},${y(0)}`,
    class: "area-receita",
  });
  svg.appendChild(area);
  svg.appendChild(svgEl("polyline", { points, class: "linha-receita" }));
  series.forEach((s, i) => {
    svg.appendChild(svgEl("circle", { cx: x(i), cy: y(s.revenue), r: 4, class: "ponto-receita" }));
    const title = svgEl("title");
    title.textContent = `${s.month}: ${formatBRL(s.revenue)} em ${formatNumber(s.orders)} pedidos`;
    svg.lastChild.appendChild(title);
    if (series.length <= 24 || i % 2 === 0) {
      // Primeiro e último rótulos ancorados para dentro (nunca cortados na borda).
      const anchor = i === 0 ? "start" : i === series.length - 1 ? "end" : "middle";
      const lx = i === 0 ? padL : i === series.length - 1 ? width - padR : x(i);
      svg.appendChild(svgText(lx, height - 10, s.month, { "text-anchor": anchor, class: "eixo" }));
    }
  });
  container.appendChild(svg);
}

function renderBarChart(container, rows, key, onDrill) {
  container.replaceChildren();
  const top = rows.slice(0, 8);
  const width = 560;
  const rowH = 44;
  const height = Math.max(top.length * rowH + 8, 60);
  const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}`, role: "list", "aria-label": "Vendas por categoria" });
  if (top.length === 0) {
    svg.appendChild(svgText(width / 2, height / 2, "Sem vendas no período filtrado.", { "text-anchor": "middle" }));
    container.appendChild(svg);
    return;
  }
  const max = Math.max(...top.map((r) => r.revenue), 1);
  const labelW = 150;
  const valueW = 96;
  const barMax = width - labelW - valueW - 12;
  top.forEach((row, i) => {
    const y = 8 + i * rowH;
    const barW = Math.max((row.revenue / max) * barMax, 2);
    const g = svgEl("g", {
      class: "barra",
      tabindex: "0",
      role: "listitem",
      "aria-label": `${row.label}: ${formatBRL(row.revenue)} em ${formatNumber(row.orders)} pedidos. Ativar para filtrar.`,
    });
    g.appendChild(svgEl("rect", { x: labelW, y: y + 4, width: barMax, height: 22, rx: 4, class: "fundo" }));
    g.appendChild(svgEl("rect", { x: labelW, y: y + 4, width: barW, height: 22, rx: 4, class: "valor" }));
    const label = svgText(0, y + 20, row.label.length > 22 ? `${row.label.slice(0, 21)}…` : row.label);
    const title = svgEl("title");
    title.textContent = row.label;
    label.appendChild(title);
    g.appendChild(label);
    g.appendChild(svgText(width - valueW + 8, y + 20, formatBRL(row.revenue), { "text-anchor": "start" }));
    const activate = () => onDrill(key, row.id);
    g.addEventListener("click", activate);
    g.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
    svg.appendChild(g);
  });
  container.appendChild(svg);
}

function renderTable(rows, totalRevenue) {
  const tbody = document.querySelector("#tabela-top-produtos tbody");
  tbody.replaceChildren();
  const top = rows.slice(0, 10);
  document.getElementById("tabela-subtitulo").textContent =
    top.length === 0
      ? "Nenhum produto no período filtrado."
      : `Os 10 produtos com maior receita no período filtrado (${formatNumber(rows.length)} produtos com vendas).`;
  top.forEach((row, i) => {
    const tr = document.createElement("tr");
    const product = PRODUCTS.find((p) => p.id === row.id);
    const cells = [
      String(i + 1),
      row.label,
      product?.category ?? "—",
      formatBRL(row.revenue),
      formatNumber(row.orders),
      formatNumber(row.items),
      formatBRL(row.orders > 0 ? row.revenue / row.orders : 0),
      totalRevenue > 0 ? `${((row.revenue / totalRevenue) * 100).toFixed(1).replace(".", ",")}%` : "—",
    ];
    cells.forEach((value, j) => {
      const cell = document.createElement(j === 0 ? "th" : "td");
      if (j === 0) cell.setAttribute("scope", "row");
      if (j >= 3) cell.className = "numero";
      cell.textContent = value;
      tr.appendChild(cell);
    });
    tbody.appendChild(tr);
  });
}

function renderActiveFilters() {
  const node = document.getElementById("filtros-ativos");
  const parts = [];
  if (filters.channel !== "todos") {
    parts.push(`canal: ${CHANNELS.find((c) => c.id === filters.channel)?.name ?? filters.channel}`);
  }
  if (filters.region !== "todas") {
    parts.push(`região: ${REGIONS.find((r) => r.id === filters.region)?.name ?? filters.region}`);
  }
  if (filters.seller !== "todos") {
    parts.push(`vendedor: ${SELLERS.find((s) => s.id === filters.seller)?.name ?? filters.seller}`);
  }
  if (filters.product !== "todos") {
    parts.push(`produto: ${PRODUCTS.find((p) => p.id === filters.product)?.name ?? filters.product}`);
  }
  if (filters.search) parts.push(`busca: “${filters.search}”`);
  node.replaceChildren();
  if (parts.length === 0) {
    node.textContent = "Mostrando todas as vendas do período. Clique numa barra para detalhar.";
    return;
  }
  node.appendChild(document.createTextNode("Filtros ativos: "));
  const strong = el("strong", {}, parts.join(" · "));
  node.appendChild(strong);
  node.appendChild(document.createTextNode(" — clique numa barra para detalhar mais, ou em “Limpar filtros”."));
}

function render() {
  const carregando = document.querySelector("[data-estado='carregando']");
  if (carregando) carregando.remove();
  const range = periodRange(sales, filters.period);
  const current = filterSales(sales, filters);
  // Período anterior com os MESMOS filtros de dimensão (só o período muda).
  const prevFilters = { ...filters };
  const prevRange = range ? previousRange(range) : null;
  const previous = prevRange
    ? filterByRange(
        filterSales(sales, { ...prevFilters, period: "tudo" }),
        prevRange,
      )
    : [];
  renderKpis(current, previous);

  const series = monthlySeries(current);
  renderLineChart(document.getElementById("grafico-evolucao"), series);
  document.getElementById("evolucao-subtitulo").textContent = range
    ? `Receita mensal de ${range.from.split("-").reverse().join("/")} a ${range.to.split("-").reverse().join("/")} · ${formatNumber(current.length)} pedidos`
    : "Receita mensal no período filtrado";

  const drill = (key, id) => {
    if (key === "product") filters.product = id;
    else if (key === "channel") filters.channel = id;
    else if (key === "seller") filters.seller = id;
    else if (key === "region") filters.region = id;
    syncSelects();
    syncUrl();
    render();
  };
  renderBarChart(document.getElementById("grafico-produto"), aggregateBy(current, "product"), "product", drill);
  renderBarChart(document.getElementById("grafico-canal"), aggregateBy(current, "channel"), "channel", drill);
  renderBarChart(document.getElementById("grafico-vendedor"), aggregateBy(current, "seller"), "seller", drill);
  renderBarChart(document.getElementById("grafico-regiao"), aggregateBy(current, "region"), "region", drill);

  const byProduct = aggregateBy(current, "product");
  const totalRevenue = byProduct.reduce((acc, r) => acc + r.revenue, 0);
  renderTable(byProduct, totalRevenue);
  renderActiveFilters();
  syncUrl();
}

// ---------------------------------------------------------------------------
// Formulários
// ---------------------------------------------------------------------------
function fillSelect(selectId, options, allLabel) {
  const select = document.getElementById(selectId);
  select.replaceChildren();
  select.appendChild(el("option", { value: options.allValue }, allLabel));
  for (const opt of options.items) {
    select.appendChild(el("option", { value: opt.id }, opt.name));
  }
}

function syncSelects() {
  document.getElementById("filtro-canal").value = filters.channel;
  document.getElementById("filtro-regiao").value = filters.region;
  document.getElementById("filtro-vendedor").value = filters.seller;
  document.getElementById("filtro-produto").value = filters.product;
  document.getElementById("filtro-busca").value = filters.search;
  for (const button of document.querySelectorAll("[data-periodo]")) {
    const active = button.getAttribute("data-periodo") === filters.period;
    button.classList.toggle("ativo", active);
    button.setAttribute("aria-pressed", String(active));
  }
}

function init() {
  filters = readFiltersFromUrl();

  fillSelect("filtro-canal", { allValue: "todos", items: CHANNELS }, "Todos os canais");
  fillSelect("filtro-regiao", { allValue: "todas", items: REGIONS }, "Todas as regiões");
  fillSelect("filtro-vendedor", { allValue: "todos", items: SELLERS }, "Todos os vendedores");
  fillSelect("filtro-produto", { allValue: "todos", items: PRODUCTS }, "Todos os produtos");

  document.getElementById("filtro-canal").addEventListener("change", (e) => {
    filters.channel = sanitizeFilters({ channel: e.target.value }).channel;
    render();
  });
  document.getElementById("filtro-regiao").addEventListener("change", (e) => {
    filters.region = sanitizeFilters({ region: e.target.value }).region;
    render();
  });
  document.getElementById("filtro-vendedor").addEventListener("change", (e) => {
    filters.seller = sanitizeFilters({ seller: e.target.value }).seller;
    render();
  });
  document.getElementById("filtro-produto").addEventListener("change", (e) => {
    filters.product = sanitizeFilters({ product: e.target.value }).product;
    render();
  });
  document.getElementById("filtro-busca").addEventListener("input", (e) => {
    filters.search = sanitizeFilters({ search: e.target.value }).search;
    render();
  });
  for (const button of document.querySelectorAll("[data-periodo]")) {
    button.addEventListener("click", () => {
      filters.period = sanitizeFilters({ period: button.getAttribute("data-periodo") }).period;
      syncSelects();
      render();
    });
  }
  document.getElementById("limpar-filtros").addEventListener("click", () => {
    const period = filters.period;
    filters = emptyFilters();
    filters.period = period;
    syncSelects();
    render();
  });

  document.getElementById("exportar-csv").addEventListener("click", () => {
    const filtered = filterSales(sales, filters);
    const blob = new Blob([salesToCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vendas-pbi-${filters.period}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.getElementById("form-gerador").addEventListener("submit", (event) => {
    event.preventDefault();
    const seedBruta = Number(document.getElementById("gerador-seed").value);
    const countBruta = Number(document.getElementById("gerador-count").value);
    const erroEl = document.querySelector("[data-estado='erro']");
    if (!Number.isInteger(seedBruta) || seedBruta < 0 || seedBruta > 2147483647
        || !Number.isInteger(countBruta) || countBruta < 100 || countBruta > 10000) {
      if (erroEl) {
        erroEl.hidden = false;
        erroEl.textContent = "Erro: semente deve ser inteira entre 0 e 2147483647 e quantidade entre 100 e 10000. O dataset atual foi mantido — corrija e gere de novo.";
      }
      return;
    }
    if (erroEl) erroEl.hidden = true;
    const nextSeed = clampInt(document.getElementById("gerador-seed").value, 0, 2147483647, DEFAULT_SEED);
    const nextCount = clampInt(document.getElementById("gerador-count").value, 100, 10000, DEFAULT_COUNT);
    seed = nextSeed;
    count = nextCount;
    sales = generateSales({ seed, count });
    document.getElementById("gerador-seed").value = String(seed);
    document.getElementById("gerador-count").value = String(count);
    document.getElementById("gerador-nota").textContent =
      `Dataset atual: semente ${seed}, ${formatNumber(count)} vendas, jan/2025 – nov/2026. ` +
      `Os números do dashboard foram recalculados com o novo dataset.`;
    render();
  });

  syncSelects();
  render();
}

init();
