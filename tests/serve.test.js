// Regressão 13/12: traversal por prefixo de irmão e symlink no
// servidor local (scripts/serve.mjs). caminhoSeguro é puro o bastante
// para testar com diretórios temporários, sem subir servidor.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { caminhoSeguro } from "../scripts/serve.mjs";

describe("serve.mjs caminhoSeguro", () => {
  it("serve arquivo da raiz e recusa irmão com mesmo prefixo e symlink para fora", () => {
    const base = mkdtempSync(join(tmpdir(), "vendas-pbi-serve-"));
    try {
      const raiz = join(base, "vendas-pbi");
      const irmao = join(base, "vendas-pbi-evil");
      mkdirSync(raiz);
      mkdirSync(irmao);
      writeFileSync(join(raiz, "index.html"), "ok");
      writeFileSync(join(irmao, "segredo.txt"), "segredo");
      symlinkSync(join(irmao, "segredo.txt"), join(raiz, "atalho.txt"));
      symlinkSync(irmao, join(raiz, "atalho-dir"));

      assert.equal(caminhoSeguro(raiz, "/index.html"), join(raiz, "index.html"));
      assert.equal(caminhoSeguro(raiz, "/"), join(raiz, "index.html"));
      // Irmão cujo nome começa com o da raiz (o bug do startsWith sem sep).
      assert.equal(caminhoSeguro(raiz, "/%2e%2e%2fvendas-pbi-evil/segredo.txt"), null);
      assert.equal(caminhoSeguro(raiz, "/../vendas-pbi-evil/segredo.txt"), null);
      assert.equal(caminhoSeguro(raiz, "/../../etc/passwd"), null);
      // Symlink (arquivo e diretório) apontando para fora da raiz.
      assert.equal(caminhoSeguro(raiz, "/atalho.txt"), null);
      assert.equal(caminhoSeguro(raiz, "/atalho-dir/segredo.txt"), null);
      assert.equal(caminhoSeguro(raiz, "/nao-existe.html"), null);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
});
