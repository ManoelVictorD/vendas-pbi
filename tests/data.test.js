// Testes do dataset embutido: data/vendas.csv tem que ser exatamente o que o
// gerador produz com a semente padrão (o dashboard e o CSV nunca divergem).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DEFAULT_COUNT, DEFAULT_SEED, generateSales, salesToCsv } from "../src/analytics.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("dataset embutido (data/vendas.csv)", () => {
  it("existe, tem cabeçalho e 1.500 linhas", () => {
    const csv = readFileSync(join(root, "data", "vendas.csv"), "utf8");
    const lines = csv.split("\r\n").filter(Boolean);
    assert.equal(lines.length, 1501);
    assert.equal(lines[0], "id;data;produto;categoria;canal;vendedor;regiao;quantidade;preco_unitario;total");
  });

  it("é byte a byte igual ao gerador com seed 42", () => {
    const csv = readFileSync(join(root, "data", "vendas.csv"), "utf8");
    const expected = salesToCsv(generateSales({ seed: DEFAULT_SEED, count: DEFAULT_COUNT }));
    assert.equal(csv, expected);
  });

  it("nenhuma linha tem campo vazio ou data fora do intervalo", () => {
    const csv = readFileSync(join(root, "data", "vendas.csv"), "utf8");
    for (const line of csv.split("\r\n").filter(Boolean).slice(1)) {
      const cols = line.split(";");
      assert.equal(cols.length, 10, line);
      assert.ok(cols.every((c) => c.length > 0), line);
      assert.ok(cols[1] >= "2025-01-01" && cols[1] <= "2026-11-30", line);
    }
  });

  it("o script gerador é determinístico (rodar 2x dá o mesmo arquivo)", async () => {
    const { execFileSync } = await import("node:child_process");
    const before = readFileSync(join(root, "data", "vendas.csv"), "utf8");
    execFileSync(process.execPath, [join(root, "scripts", "generate-data.mjs")], { encoding: "utf8" });
    const after = readFileSync(join(root, "data", "vendas.csv"), "utf8");
    assert.equal(after, before);
  });
});
