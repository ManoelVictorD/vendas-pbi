// Servidor estático mínimo para o console-check (A39) — sem dependência.
// Uso: node scripts/serve.mjs [porta] — serve o diretório do projeto em
// 127.0.0.1, com Content-Type correto e sem logar nada no console do navegador.
import { createReadStream, existsSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(join(new URL(".", import.meta.url).pathname, ".."));
const port = Number(process.argv[2] ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

// Resolve o caminho pedido DENTRO da raiz ou devolve null. Duas travas:
// (1) lexical com separador — "/../vendas-pbi-evil/x" (irmão cujo nome
// começa com o da raiz) não passa, porque exige raiz + sep; (2) realpath
// — symlink dentro da raiz apontando para fora também não passa.
export function caminhoSeguro(raiz, pathname) {
  let raizReal;
  try {
    raizReal = realpathSync(raiz);
  } catch {
    return null;
  }
  let decodificado;
  try {
    decodificado = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decodificado.includes("\0")) return null;
  let caminho = normalize(join(raizReal, decodificado));
  if (caminho !== raizReal && !caminho.startsWith(raizReal + sep)) return null;
  if (!existsSync(caminho)) return null;
  if (statSync(caminho).isDirectory()) caminho = join(caminho, "index.html");
  if (!existsSync(caminho)) return null;
  let real;
  try {
    real = realpathSync(caminho);
  } catch {
    return null;
  }
  if (real !== raizReal && !real.startsWith(raizReal + sep)) return null;
  if (!statSync(real).isFile()) return null;
  return real;
}

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const path = caminhoSeguro(root, url.pathname);
    if (!path) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" });
    createReadStream(path).pipe(res);
  } catch {
    res.writeHead(500);
    res.end("error");
  }
});

// Só escuta quando executado direto (os testes importam caminhoSeguro).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, "127.0.0.1", () => {
    console.log(`servindo ${root} em http://127.0.0.1:${port}/`);
  });
}
