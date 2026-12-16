// check-frescor.mjs — elevação onda 2: dataset FICTÍCIO declarado.
// Frescor aqui é honestidade da janela: dados jan/2025–nov/2026 gerados
// por seed; se a janela passar do declarado sem atualizar README/gerador,
// falha. Nunca apresentar fictício como venda real atual.
import { readFileSync } from "node:fs";
const csv = readFileSync(new URL("../data/vendas.csv", import.meta.url), "utf8").trim().split("\n").slice(1);
const datas = csv.map((l) => l.split(";")[1]).sort();
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
console.log(`vendas.csv: ${csv.length} linhas, ${datas[0]}..${datas[datas.length - 1]}`);
if (!/fict/i.test(readme)) { console.error("FRESCOR: README não declara dados fictícios."); process.exit(1); }
if (datas[datas.length - 1] > "2026-11-30" || datas[0] < "2025-01-01") {
  console.error("FRESCOR: janela fora do declarado (jan/2025–nov/2026)."); process.exit(1);
}
console.log("OK: janela fictícia declarada e consistente.");
