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
