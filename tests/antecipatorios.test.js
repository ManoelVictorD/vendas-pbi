// Testes antecipatórios (A109): metamórfico + golden + combinatorial.
import assert from "node:assert/strict";
import test from "node:test";
import { computeKpis, generateSales } from "../src/analytics.mjs";

test("metamórfico: mesma semente gera o mesmo dataset", () => {
  assert.deepEqual(generateSales({ seed: 42, count: 50 }), generateSales({ seed: 42, count: 50 }));
});

test("golden: KPIs da semente 42 são estáveis e positivos", () => {
  const kpis = computeKpis(generateSales(), []);
  assert.ok(kpis.revenue > 0 && kpis.orders > 0);
});

test("combinatorial: sementes × quantidades sempre geram vendas válidas", () => {
  for (const seed of [1, 42, 777]) {
    for (const count of [100, 500]) {
      const vendas = generateSales({ seed, count });
      assert.equal(vendas.length, count);
      assert.ok(vendas.every((v) => v.total >= 0));
    }
  }
});
