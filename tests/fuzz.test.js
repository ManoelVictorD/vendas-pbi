// Fuzzing leve (A46) — entradas malformadas e aleatórias nunca podem quebrar
// os filtros, os KPIs ou a exportação CSV: o resultado é sempre um valor
// válido (lista, número ou string), nunca exceção nem crash.
// Roda dentro de `npm test` (CI) com PRNG de semente fixa — reproduzível.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aggregateBy,
  computeKpis,
  filterSales,
  generateSales,
  monthlySeries,
  mulberry32,
  salesToCsv,
  sanitizeFilters,
} from "../src/analytics.mjs";

const sales = generateSales({ seed: 42, count: 1500 });
const rng = mulberry32(20261211);

const JUNK_STRINGS = [
  "", " ", "null", "undefined", "NaN", "0", "-1", "999999999999999999999",
  "'; DROP TABLE vendas; --", "<script>alert(1)</script>", "<img src=x onerror=alert(1)>",
  "{{7*7}}", "${7*7}", "%s%d%n", "\\", "\\\\", "\n\r\t", "🚀".repeat(50),
  "a".repeat(5000), "2025-13-45", "2025-02-30", "2025/01/01", "01-01-2025",
  "=cmd|' /C calc'!A0", "@SUM(A1:A10)", "+2+2", "-2+2", "\t=1+1", "\r=1+1",
  "cafe\u0000", "café\u0301", "ＣＡＦÉ", "loja\0", "0x1p-2", "1e999", "Infinity",
];

function randomFilter() {
  const keys = ["period", "channel", "region", "seller", "product", "search"];
  const out = {};
  for (const key of keys) {
    if (rng() < 0.7) out[key] = JUNK_STRINGS[Math.floor(rng() * JUNK_STRINGS.length)];
  }
  if (rng() < 0.2) out.period = ["30d", "90d", "180d", "365d", "2025", "2026", "tudo"][Math.floor(rng() * 7)];
  return out;
}

describe("fuzz — filtros e sanitização", () => {
  it("500 filtros aleatórios/malformados nunca lançam e sempre devolvem lista", () => {
    for (let i = 0; i < 500; i += 1) {
      const raw = randomFilter();
      const clean = sanitizeFilters(raw);
      assert.equal(typeof clean, "object");
      const rows = filterSales(sales, clean);
      assert.ok(Array.isArray(rows), `não é lista: ${JSON.stringify(raw)}`);
      assert.ok(rows.length <= sales.length);
      // KPIs e agregações sobre o resultado também não podem lançar.
      computeKpis(rows, []);
      aggregateBy(rows, "channel");
      monthlySeries(rows);
      salesToCsv(rows);
    }
  });

  it("sanitizeFilters aceita só valores da allowlist", () => {
    for (const junk of JUNK_STRINGS) {
      const clean = sanitizeFilters({ period: junk, channel: junk, region: junk, seller: junk, product: junk, search: junk });
      assert.equal(clean.period, "180d");
      assert.equal(clean.channel, "todos");
      assert.equal(clean.region, "todas");
      assert.equal(clean.seller, "todos");
      assert.equal(clean.product, "todos");
      assert.ok(clean.search.length <= 60);
    }
  });

  it("vendas com campos ausentes/nulos não quebram filtros nem agregações", () => {
    const dirty = [
      null, undefined, 42, "texto", {}, { date: "2026-01-01" },
      { date: null, total: "lixo", qty: "dez" },
      { date: "2026-01-01", total: Number.NaN, qty: Number.POSITIVE_INFINITY },
      { date: "2026-13-01", total: 10, qty: 1 },
      ...sales.slice(0, 10),
    ];
    assert.doesNotThrow(() => {
      const rows = filterSales(dirty, { period: "tudo" });
      computeKpis(rows, dirty);
      aggregateBy(rows, "product");
      monthlySeries(rows);
      salesToCsv(rows);
    });
  });

  it("CSV de entrada hostil nunca começa célula com fórmula", () => {
    for (let i = 0; i < 200; i += 1) {
      const name = JUNK_STRINGS[Math.floor(rng() * JUNK_STRINGS.length)];
      const csv = salesToCsv([
        { id: 1, date: "2026-01-01", productName: name, category: name, channelName: name, sellerName: name, regionName: name, qty: 1, unitPrice: 1, total: 1 },
      ]);
      for (const line of csv.split("\r\n").filter(Boolean).slice(1)) {
        for (const cell of line.split(";")) {
          const raw = cell.startsWith('"') ? cell.slice(1) : cell;
          assert.ok(!/^[=+\-@\t\r]/.test(raw), `célula sem neutralizar: ${JSON.stringify(cell)}`);
        }
      }
    }
  });
});
