// Testes da lógica do dashboard — KPIs, filtros, agregações, séries e CSV.
// Roda com: node --test tests/ (sem dependências externas).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_COUNT,
  DEFAULT_SEED,
  aggregateBy,
  computeKpis,
  dailySeries,
  filterByRange,
  filterSales,
  formatBRL,
  formatTrend,
  generateSales,
  monthlySeries,
  pctChange,
  periodRange,
  previousRange,
  salesToCsv,
} from "../src/analytics.mjs";

const sales = generateSales({ seed: DEFAULT_SEED, count: DEFAULT_COUNT });

describe("gerador de dados", () => {
  it("gera a quantidade pedida, ordenada por data", () => {
    assert.equal(sales.length, 1500);
    for (let i = 1; i < sales.length; i += 1) {
      assert.ok(sales[i].date >= sales[i - 1].date, "fora de ordem cronológica");
    }
  });

  it("é determinístico: mesmo seed, mesmo dataset", () => {
    const again = generateSales({ seed: 42, count: 1500 });
    assert.deepEqual(again, sales);
  });

  it("seed diferente gera dataset diferente", () => {
    const other = generateSales({ seed: 7, count: 1500 });
    assert.notDeepEqual(other, sales);
  });

  it("total = quantidade × preço unitário em todas as vendas", () => {
    for (const s of sales) {
      assert.equal(s.total, Math.round(s.qty * s.unitPrice * 100) / 100);
      assert.ok(s.qty >= 1 && s.qty <= 12);
      assert.ok(s.unitPrice > 0);
    }
  });

  it("vendedor só vende nas regiões dele", () => {
    for (const s of sales) {
      assert.ok(sellerRegions[s.seller].includes(s.region), `${s.seller} em ${s.region}`);
    }
  });

  it("cobre o intervalo 2025-01-01 a 2026-11-30", () => {
    assert.equal(sales[0].date >= "2025-01-01", true);
    assert.equal(sales[sales.length - 1].date <= "2026-11-30", true);
    const months = new Set(sales.map((s) => s.date.slice(0, 7)));
    assert.equal(months.size, 23);
  });

  it("rejeita count fora da faixa e data final anterior à inicial", () => {
    assert.equal(generateSales({ count: 1 }).length, 100);
    assert.equal(generateSales({ count: 999999 }).length, 10000);
    assert.throws(() => generateSales({ start: "2026-01-01", end: "2025-01-01" }), RangeError);
  });
});

// SELLER_REGIONS é importado aqui (imports em ESM são içados, então o teste
// acima já pode usá-lo).
import { SELLER_REGIONS as sellerRegions } from "../src/analytics.mjs";

describe("filtros", () => {
  it("período 30d retorna só os últimos 30 dias do dataset", () => {
    const rows = filterSales(sales, { period: "30d" });
    assert.ok(rows.length > 0 && rows.length < sales.length);
    for (const s of rows) assert.ok(s.date >= "2026-10-31" && s.date <= "2026-11-29");
  });

  it("período 2025 retorna só 2025; 2026 só 2026", () => {
    assert.ok(filterSales(sales, { period: "2025" }).every((s) => s.date.startsWith("2025-")));
    assert.ok(filterSales(sales, { period: "2026" }).every((s) => s.date.startsWith("2026-")));
  });

  it("canal/região/vendedor/produto filtram de verdade", () => {
    assert.ok(filterSales(sales, { channel: "whatsapp" }).every((s) => s.channel === "whatsapp"));
    assert.ok(filterSales(sales, { region: "sul" }).every((s) => s.region === "sul"));
    assert.ok(filterSales(sales, { seller: "ana" }).every((s) => s.seller === "ana"));
    assert.ok(filterSales(sales, { product: "cafe-500g" }).every((s) => s.product === "cafe-500g"));
  });

  it("filtros combinados fazem interseção", () => {
    const rows = filterSales(sales, { period: "tudo", channel: "site", region: "sudeste" });
    assert.ok(rows.length > 0);
    assert.ok(rows.every((s) => s.channel === "site" && s.region === "sudeste"));
    assert.ok(rows.length < filterSales(sales, { period: "tudo", channel: "site" }).length);
  });

  it("busca casa produto e categoria, sem diferenciar maiúsculas", () => {
    const rows = filterSales(sales, { period: "tudo", search: "CAFÉ" });
    assert.ok(rows.length > 0);
    assert.ok(rows.every((s) => s.productName.toLowerCase().includes("café")));
    const limpeza = filterSales(sales, { period: "tudo", search: "limpeza" });
    assert.ok(limpeza.length > 0 && limpeza.every((s) => s.category === "Limpeza"));
  });

  it("valor de filtro desconhecido é ignorado (não quebra, não filtra tudo)", () => {
    const rows = filterSales(sales, { period: "tudo", channel: "telegram", region: "atlantida" });
    assert.equal(rows.length, sales.length);
    assert.equal(filterSales(sales, { period: "ontem" }).length, filterSales(sales, {}).length);
  });

  it("filtros com entrada nula/malformada devolvem o padrão sem lançar", () => {
    assert.equal(filterSales(sales, null).length, filterSales(sales, {}).length);
    assert.equal(filterSales(null, {}).length, 0);
    assert.equal(filterSales("lixo", {}).length, 0);
    assert.equal(filterSales(sales, { search: 12345 }).length, filterSales(sales, {}).length);
  });

  it("periodRange e previousRange têm o mesmo tamanho e são adjacentes", () => {
    // A última data do dataset é a maior data gerada (não necessariamente 30/11).
    const maxDate = sales.reduce((m, s) => (s.date > m ? s.date : m), sales[0].date);
    assert.equal(maxDate, "2026-11-29");
    const range = periodRange(sales, "90d");
    assert.deepEqual(range, { from: "2026-09-01", to: "2026-11-29" });
    const prev = previousRange(range);
    assert.deepEqual(prev, { from: "2026-06-03", to: "2026-08-31" });
    assert.equal(filterByRange(sales, range).length + filterByRange(sales, prev).length, filterSales(sales, { period: "180d" }).length);
  });
});

describe("KPIs e agregações", () => {
  it("computeKpis soma receita, pedidos, ticket e itens", () => {
    const current = filterSales(sales, { period: "30d" });
    const kpis = computeKpis(current, []);
    const expectedRevenue = current.reduce((a, s) => a + s.total, 0);
    assert.equal(kpis.revenue, Math.round(expectedRevenue * 100) / 100);
    assert.equal(kpis.orders, current.length);
    assert.equal(kpis.items, current.reduce((a, s) => a + s.qty, 0));
    assert.equal(kpis.ticket, Math.round((expectedRevenue / current.length) * 100) / 100);
  });

  it("tendência compara com o período anterior", () => {
    const kpis = computeKpis([{ total: 120, qty: 2 }], [{ total: 100, qty: 1 }]);
    assert.equal(kpis.revenueTrend, 20);
    assert.equal(kpis.ordersTrend, 0);
    assert.equal(kpis.itemsTrend, 100);
  });

  it("pctChange trata base zero sem dividir por zero", () => {
    assert.equal(pctChange(10, 0), null);
    assert.equal(pctChange(0, 0), 0);
    assert.equal(pctChange(0, 100), -100);
    assert.equal(pctChange(150, 100), 50);
  });

  it("dataset vazio não quebra os KPIs", () => {
    const kpis = computeKpis([], []);
    assert.deepEqual(kpis, {
      revenue: 0, revenueTrend: 0, orders: 0, ordersTrend: 0,
      ticket: 0, ticketTrend: 0, items: 0, itemsTrend: 0,
    });
  });

  it("aggregateBy ordena por receita desc e soma certo", () => {
    const byChannel = aggregateBy(sales, "channel");
    assert.equal(byChannel.length, 5);
    assert.equal(byChannel[0].id, "loja"); // maior peso do dataset
    for (let i = 1; i < byChannel.length; i += 1) {
      assert.ok(byChannel[i].revenue <= byChannel[i - 1].revenue);
    }
    const total = byChannel.reduce((a, r) => a + r.revenue, 0);
    const expected = sales.reduce((a, s) => a + s.total, 0);
    assert.ok(Math.abs(total - expected) < 0.01);
  });

  it("aggregateBy por produto cobre os 12 produtos", () => {
    assert.equal(aggregateBy(sales, "product").length, 12);
    assert.equal(aggregateBy(sales, "region").length, 5);
    assert.equal(aggregateBy(sales, "seller").length, 6);
  });

  it("monthlySeries soma 23 meses e bate com a receita total", () => {
    const series = monthlySeries(sales);
    assert.equal(series.length, 23);
    const total = series.reduce((a, m) => a + m.revenue, 0);
    assert.ok(Math.abs(total - sales.reduce((a, s) => a + s.total, 0)) < 0.01);
    assert.equal(series[0].month, "2025-01");
    assert.equal(series[22].month, "2026-11");
  });

  it("dailySeries é ordenada e sem dia duplicado", () => {
    const daily = dailySeries(sales);
    const dates = daily.map((d) => d.date);
    assert.equal(new Set(dates).size, dates.length);
    for (let i = 1; i < dates.length; i += 1) assert.ok(dates[i] > dates[i - 1]);
  });

  it("dezembro vende mais que janeiro (sazonalidade do gerador)", () => {
    const byMonth = monthlySeries(sales);
    const dez2025 = byMonth.find((m) => m.month === "2025-12");
    const jan2025 = byMonth.find((m) => m.month === "2025-01");
    assert.ok(dez2025.revenue > jan2025.revenue);
  });
});

describe("exportação CSV", () => {
  it("cabeçalho pt-BR com ponto e vírgula e 1.500 linhas de dados", () => {
    const csv = salesToCsv(sales);
    const lines = csv.split("\r\n");
    assert.equal(lines[0], "id;data;produto;categoria;canal;vendedor;regiao;quantidade;preco_unitario;total");
    assert.equal(lines.filter(Boolean).length, 1501);
  });

  it("neutraliza injeção de fórmula (CSV Injection) em qualquer campo", () => {
    const hostil = [
      { id: 1, date: "2026-01-01", productName: "=2+5+cmd|' /C calc'!A0", category: "X", channelName: "Y", sellerName: "Z", regionName: "W", qty: 1, unitPrice: 1, total: 1 },
      { id: 2, date: "2026-01-01", productName: "@SUM(1+1)", category: "+mal", channelName: "-mal", sellerName: "\tmal", regionName: "W", qty: 1, unitPrice: 1, total: 1 },
    ];
    const csv = salesToCsv(hostil);
    assert.ok(!csv.includes("\r\n=2+5"), "fórmula sem neutralização");
    assert.ok(csv.includes("'=2+5+cmd"), "prefixo de proteção ausente");
    assert.ok(csv.includes("'@SUM(1+1)"));
    assert.ok(csv.includes("'+mal") && csv.includes("'-mal"));
  });

  it("neutraliza fórmula com espaço(s) antes do sinal", () => {
    const hostil = [
      { id: 1, date: "2026-01-01", productName: " =2+2", category: " @SUM(A1)", channelName: "  +mal", sellerName: " -mal", regionName: "W", qty: 1, unitPrice: 1, total: 1 },
    ];
    const csv = salesToCsv(hostil);
    assert.ok(csv.includes("' =2+2"), "espaço+fórmula sem neutralização");
    assert.ok(csv.includes("' @SUM(A1)"));
    assert.ok(csv.includes("'  +mal") && csv.includes("' -mal"));
  });

  it("escapa aspas e ponto e vírgula dentro de campo", () => {
    const csv = salesToCsv([
      { id: 1, date: "2026-01-01", productName: 'Arroz "tipo 1"; premium', category: "X", channelName: "Y", sellerName: "Z", regionName: "W", qty: 1, unitPrice: 1, total: 1 },
    ]);
    assert.ok(csv.includes('"Arroz ""tipo 1""; premium"'));
  });

  it("valores decimais usam vírgula (pt-BR)", () => {
    const csv = salesToCsv([
      { id: 1, date: "2026-01-01", productName: "Café", category: "X", channelName: "Y", sellerName: "Z", regionName: "W", qty: 2, unitPrice: 19.9, total: 39.8 },
    ]);
    assert.ok(csv.includes("19,90;39,80"));
  });
});

describe("formatação pt-BR", () => {
  it("formatBRL usa R$ e separador brasileiro", () => {
    assert.equal(formatBRL(1234.56), "R$ 1.234,56");
    assert.equal(formatBRL(0), "R$ 0,00");
  });

  it("formatTrend mostra sinal e vírgula decimal", () => {
    assert.equal(formatTrend(12.5), "+12,5%");
    assert.equal(formatTrend(-3), "-3%");
    assert.equal(formatTrend(null), "-");
  });
});
