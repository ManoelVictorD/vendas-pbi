// elevacao.test.js — onda 2 (16/12/2026): frescor do dataset fictício,
// snapshot de KPIs, performance da agregação. innerHTML já proibido em
// security.test.js (confirmado nesta passada).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { computeKpis, generateSales, DATA_END, DATA_START } from "../src/analytics.mjs";

test("frescor: janela fictícia declarada jan/2025–nov/2026", () => {
  assert.equal(DATA_START, "2025-01-01");
  assert.equal(DATA_END, "2026-11-30");
  assert.match(readFileSync("README.md", "utf8"), /fict/i);
  const linhas = readFileSync("data/vendas.csv", "utf8").trim().split("\n").slice(1);
  const datas = linhas.map((l) => l.split(";")[1]).sort();
  assert.ok(datas[datas.length - 1] <= DATA_END && datas[0] >= DATA_START);
});

test("snapshot determinístico de KPIs (seed 42)", (t) => {
  const vendas = generateSales();
  const kpis = computeKpis(vendas, []);
  t.assert.snapshot({ receita: kpis.revenue, pedidos: kpis.orders, ticket: kpis.ticket, itens: kpis.items });
});

test("performance: gerar+agregar 1500 vendas bem abaixo de 2s", () => {
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) computeKpis(generateSales(), []);
  assert.ok(performance.now() - t0 < 2000);
});
