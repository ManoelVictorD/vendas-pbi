// Testes de segurança estática do front-end (A3/A7/A9/A39):
// - nenhum uso de innerHTML / document.write / eval no código do app
//   (XSS por renderização de dado — a UI só usa textContent/createElement);
// - CSP via meta sem frame-ancestors (diretiva inválida em meta, A39);
// - nenhum http:// fora localhost; nenhum segredo no código.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function listJs(dir) {
  const out = [];
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) out.push(...listJs(join(dir, entry.name)).map((f) => f));
    else if (entry.name.endsWith(".mjs") || entry.name.endsWith(".js")) out.push(join(dir, entry.name));
  }
  return out;
}

describe("segurança estática do front-end", () => {
  it("nenhum innerHTML, document.write, eval ou Function() em src/", () => {
    for (const file of listJs("src")) {
      const code = readFileSync(join(root, file), "utf8");
      assert.ok(!/innerHTML/.test(code), `${file}: innerHTML proibido`);
      assert.ok(!/document\.write/.test(code), `${file}: document.write proibido`);
      assert.ok(!/\beval\s*\(/.test(code), `${file}: eval proibido`);
      assert.ok(!/new\s+Function\s*\(/.test(code), `${file}: Function() proibido`);
      assert.ok(!/outerHTML/.test(code), `${file}: outerHTML proibido`);
    }
  });

  it("CSP via meta existe e NÃO contém frame-ancestors (A39)", () => {
    const html = read("index.html");
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(csp, "meta CSP ausente");
    assert.ok(!csp[1].includes("frame-ancestors"), "frame-ancestors em meta gera mensagem no console");
    assert.ok(csp[1].includes("default-src 'self'"), "CSP sem default-src 'self'");
    assert.ok(!csp[1].includes("unsafe-inline") && !csp[1].includes("unsafe-eval"), "CSP com unsafe-inline/unsafe-eval");
  });

  it("nenhuma dependência externa (script/link) e nenhum http:// fora localhost", () => {
    const html = read("index.html");
    assert.ok(!/<script[^>]+src="https?:/.test(html), "script externo");
    assert.ok(!/<link[^>]+href="https?:/.test(html), "recurso externo via link");
    for (const rel of ["index.html", "src/app.mjs", "src/analytics.mjs", "styles.css"]) {
      // O namespace SVG (http://www.w3.org/2000/svg) é um identificador, não
      // uma URL buscada — removido antes do teste.
      const content = read(rel).replaceAll("http://www.w3.org/2000/svg", "");
      const hits = content.match(/http:\/\/(?!localhost|127\.0\.0\.1)/g);
      assert.ok(!hits, `${rel}: http:// fora localhost`);
    }
  });

  it("nenhum segredo ou token no código-fonte versionado", () => {
    const suspicious = [
      /sk-[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/,
      /AKIA[0-9A-Z]{16}/, /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
      /api[_-]?key\s*[:=]\s*["'][^"']{8,}["']/i,
    ];
    for (const file of [...listJs("src"), ...listJs("scripts"), ...listJs("tests"), "index.html", "styles.css"]) {
      const content = readFileSync(join(root, file), "utf8");
      for (const re of suspicious) assert.ok(!re.test(content), `${file}: padrão de segredo (${re})`);
    }
  });

  it("index.html não carrega recurso sem SRI externo nem usa on* inline com dado", () => {
    const html = read("index.html");
    assert.ok(!/[\s"']on(click|dblclick|load|error|input|change|submit|focus|mouseover|keydown)\s*=/.test(html), "handler inline no HTML");
    assert.ok(html.includes('<script type="module" src="src/app.mjs">'), "app.mjs não referenciado");
  });
});
