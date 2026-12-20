/**
 * Regressão design 16/12/2026: KPIs abriam com "—" (cards vazios na
 * primeira tela / sem JS). Os valores do recorte padrão vêm
 * pré-renderizados no HTML; o JS recalcula ao filtrar/interagir.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("nenhum KPI abre com traço vazio", () => {
  assert.ok(!/class="kpi-valor"[^>]*>—</.test(html), "kpi-valor pré-renderizado");
  assert.ok(!/id="kpi-[^"]*">—</.test(html), "nenhum id kpi-* com — inicial");
});

test("CLS AUD-04: gráficos, filtros e tabela pré-renderizados, sem aviso que desloca (20/12/2026)", () => {
  // Sem pré-renderização, o módulo deferido expandia os gráficos
  // (0 -> 352px desktop) e removia o "Carregando…" após a pintura:
  // CLS local medido 0,458 desktop / 0,099 mobile.
  assert.ok(!html.includes('data-estado="carregando"'));
  for (const id of ["grafico-evolucao", "grafico-produto", "grafico-canal", "grafico-vendedor", "grafico-regiao"]) {
    assert.match(html, new RegExp(`id="${id}" class="grafico"[^>]*><svg viewBox=`), id);
  }
  assert.match(html, /<select id="filtro-canal"><option/);
  assert.match(html, /id="filtros-ativos" aria-live="polite">Mostrando todas as vendas/);
  assert.match(html, /<tbody><tr>/);
  assert.ok(!html.includes('style="')); // CSP style-src 'self' bloqueia inline
});
