// mutation-check.mjs — elevação onda 2 (16/12/2026): mutação dirigida.
// Mutantes nomeados em cópias temporárias; a suíte alvo tem que matar
// cada um. Mutante vivo = teste fraco = exit 1. Sem tocar o repo.
//
// Break ratchet medido (reconciliação itens C, 16/12/2026): o score
// medido é 2/2 mutantes mortos = 100% (CI do HEAD ef62948, run
// 49877280565, job Testes executando `npm run mutation` verde — a
// ferramenta já reprovava com qualquer mutante vivo). O break fica
// fixado nesse valor medido, nunca abaixo dele; ao adicionar mutantes,
// o break só sobe (ou se mantém) com o novo score medido registrado.
const thresholds = { break: 100 };
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const COPIAR = ["src", "tests", "data", "index.html", "styles.css", "package.json", "scripts"];
const TEST_CMD = ["node", "--test", "tests/analytics.test.js", "tests/data.test.js", "tests/elevacao.test.js"];
const MUTANTES = [
  [
    "src/analytics.mjs",
    "return Math.round(value * 100) / 100;",
    "return value;",
    "round2 sem arredondar"
  ],
  [
    "src/analytics.mjs",
    "export const DEFAULT_SEED = 42;",
    "export const DEFAULT_SEED = 43;",
    "seed do dataset fictício trocada"
  ]
];
let vivos = 0;
for (const [arquivo, original, mutado, descricao] of MUTANTES) {
  const tmp = mkdtempSync(join(tmpdir(), "onda2-mut-"));
  try {
    for (const nome of COPIAR) {
      if (existsSync(join(raiz, nome))) cpSync(join(raiz, nome), join(tmp, nome), { recursive: true });
    }
    if (existsSync(join(raiz, "node_modules"))) spawnSync("ln", ["-s", join(raiz, "node_modules"), join(tmp, "node_modules")]);
    const alvo = join(tmp, arquivo);
    const fonte = readFileSync(alvo, "utf8");
    if (!fonte.includes(original)) { console.error(`ERRO: trecho do mutante não encontrado em ${arquivo}: ${original}`); process.exit(2); }
    writeFileSync(alvo, fonte.replace(original, mutado));
    const proc = spawnSync(TEST_CMD[0], TEST_CMD.slice(1), { cwd: tmp, encoding: "utf8", timeout: 300000 });
    const morto = proc.status !== 0;
    console.log(`${morto ? "MORTO" : "VIVO "} — ${descricao}`);
    if (!morto) vivos += 1;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
const mortos = MUTANTES.length - vivos;
const score = MUTANTES.length === 0 ? 0 : (100 * mortos) / MUTANTES.length;
console.log(`mutação: ${mortos}/${MUTANTES.length} mortos = score ${score}% (break: ${thresholds.break}%)`);
if (score < thresholds.break) {
  console.error(`FALHA: score ${score}% abaixo do break ${thresholds.break}% (${vivos} mutante(s) vivo(s)).`);
  process.exit(1);
}
console.log(`OK: ${mortos}/${MUTANTES.length} mutantes mortos.`);
