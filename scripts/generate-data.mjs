// Gera data/vendas.csv — o dataset embutido do vendas-pbi.
//
// Uso: node scripts/generate-data.mjs [--seed 42] [--count 1500]
// Determinístico: o mesmo seed gera o mesmo arquivo, byte a byte. O app
// (src/app.mjs) gera os mesmos registros em memória com os mesmos parâmetros,
// então o CSV baixado e o dashboard sempre concordam.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_COUNT, DEFAULT_SEED, generateSales, salesToCsv } from "../src/analytics.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const out = { seed: DEFAULT_SEED, count: DEFAULT_COUNT };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--seed") out.seed = Number(argv[++i]);
    else if (argv[i] === "--count") out.count = Number(argv[++i]);
    else throw new Error(`argumento desconhecido: ${argv[i]}`);
  }
  if (!Number.isInteger(out.seed) || out.seed < 0) throw new Error("seed inválida");
  if (!Number.isInteger(out.count) || out.count < 100 || out.count > 10000) {
    throw new Error("count fora da faixa 100–10000");
  }
  return out;
}

const { seed, count } = parseArgs(process.argv.slice(2));
const sales = generateSales({ seed, count });
const csv = salesToCsv(sales);
writeFileSync(join(root, "data", "vendas.csv"), csv, "utf8");
console.log(`data/vendas.csv: ${sales.length} vendas (seed ${seed}), ${csv.length} bytes.`);
