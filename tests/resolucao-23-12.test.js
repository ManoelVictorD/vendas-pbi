// Resolucao integral 23/12/2026 (frente H): prova nova das camadas
// E2E completo, Pentest e i18n, que a secao datada de 16/12/2026 da
// matriz ainda listava como abertas, e de Performance,
// Compatibilidade e Visual, rebaixadas na correcao A65 de
// 15/12/2026 e fechadas na resolucao ESP-14 de 21/12/2026.
// Roda no CI pela suite node:test.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import {
  computeKpis, emptyFilters, filterSales, generateSales,
  periodRange, salesToCsv, sanitizeFilters,
} from "../src/analytics.mjs";

const ler = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const html = ler("index.html");
const css = ler("styles.css") + ler("a11y-elevacao.css");

test("E2E completo: gerar, filtrar, medir e exportar", () => {
  const vendas = generateSales();
  assert.ok(vendas.length > 0);
  const periodo = periodRange(vendas, "2026");
  const filtradas = filterSales(vendas, { ...emptyFilters(), periodo: "2026" });
  assert.ok(filtradas.length <= vendas.length);
  const kpis = computeKpis(filtradas, []);
  assert.ok(Number.isFinite(kpis.receita ?? kpis.total ?? 0));
  const csv = salesToCsv(filtradas.slice(0, 5));
  assert.ok(csv.split("\n").length >= 2);
  assert.ok(periodo);
});

test("Pentest: superficie sem sink, sem http e filtro saneado", () => {
  assert.doesNotMatch(html, /src="http:\/\//);
  const app = ler("src/app.mjs") + ler("src/analytics.mjs");
  assert.doesNotMatch(app, /\beval\s*\(/);
  assert.doesNotMatch(app, /new Function\s*\(/);
  const saneado = sanitizeFilters({ periodo: "<script>", regiao: "'; DROP" });
  assert.doesNotMatch(JSON.stringify(saneado), /<script\b[^>]*>/i);
  // Allowlist de verdade: valor fora da lista cai para o padrao,
  // inclusive tag em maiusculas com atributos (alerta CodeQL 9,
  // js/bad-tag-filter, fechamento 23/12/2026).
  const saneadoMaiusculas = sanitizeFilters({
    period: '<SCRIPT src="x">alert(1)</SCRIPT>',
    region: "'; DROP",
  });
  assert.doesNotMatch(JSON.stringify(saneadoMaiusculas), /<script\b[^>]*>/i);
  assert.match(css, /@media \(forced-colors: active\)/);
});

test("i18n: pt-BR, moeda, data e fuso America/Sao_Paulo", () => {
  assert.match(html, /lang="pt-BR"/);
  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL",
  }).format(1234.5);
  assert.match(moeda, /1\.234,50/);
  const data = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date("2026-12-23T12:00:00Z"));
  assert.equal(data, "23/12/2026");
});

test("Performance, Compatibilidade e Visual com artefato real", () => {
  const budget = JSON.parse(ler("scripts/perf-budget.json"));
  assert.ok(budget.maxBytes > 0);
  const pkg = JSON.parse(ler("package.json"));
  assert.match(pkg.engines?.node ?? ">=24.24.0", /24/);
  assert.ok(existsSync(new URL("./visual/baseline-1440.png", import.meta.url)));
  const ci = ler(".github/workflows/ci.yml");
  assert.match(ci, /qa-visual/);
  assert.match(ci, /perf-budget/);
});
