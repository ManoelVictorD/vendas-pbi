# Modelo Power BI — vendas-pbi

O equivalente aberto e auditável do `.pbix`. Não há binário `.pbix` neste
repositório (formato proprietário, não gerável de forma reproduzível) — o
modelo abaixo é importável no Power BI Desktop a partir de `data/vendas.csv`
e as medidas estão em `medidas.dax`.

## Modelo dimensional (estrela)

```
dim_produto ──┐
dim_canal ────┤
dim_vendedor ─┼──► fato_vendas ◄── dim_data
dim_regiao ───┘
```

| Tabela | Origem | Chave | Linhas |
|---|---|---|---|
| `fato_vendas` | `data/vendas.csv` | `id` | 1.500 |
| `dim_produto` | derivada de `fato_vendas` (distinta) | `produto` | 12 |
| `dim_canal` | derivada de `fato_vendas` (distinta) | `canal` | 5 |
| `dim_vendedor` | derivada de `fato_vendas` (distinta) | `vendedor` | 6 |
| `dim_regiao` | derivada de `fato_vendas` (distinta) | `regiao` | 5 |
| `dim_data` | gerada (calendário jan/2025 – nov/2026) | `data` | 699 |

Relacionamentos: todos `1:N`, direção única (dimensão → fato). Nenhum
relacionamento bidirecional (evita ambiguidade de filtro).

## Dicionário — `fato_vendas`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | inteiro | Identificador da venda (1–1.500) |
| `data` | data (AAAA-MM-DD) | Data da venda |
| `produto` | texto | Nome do produto (ex.: “Café torrado 500 g”) |
| `categoria` | texto | Mercearia, Laticínios, Padaria, Limpeza, Higiene, Açougue, Hortifruti |
| `canal` | texto | Loja física, WhatsApp, Site, Marketplace, Representante |
| `vendedor` | texto | Ana Souza, Bruno Lima, Carla Mendes, Diego Ramos, Elisa Prado, Fábio Nunes |
| `regiao` | texto | Sudeste, Sul, Nordeste, Centro-Oeste, Norte |
| `quantidade` | inteiro | Itens vendidos na venda (1–12) |
| `preco_unitario` | decimal (R$) | Preço unitário praticado (com variação de ±5%) |
| `total` | decimal (R$) | `quantidade × preco_unitario` |

## Camada semântica (definições únicas)

- **Receita** = soma de `total`.
- **Pedidos** = contagem de linhas de `fato_vendas` (uma linha = um pedido).
- **Ticket médio** = Receita / Pedidos.
- **Itens vendidos** = soma de `quantidade`.
- **Período anterior** = o intervalo de mesmo tamanho imediatamente antes do
  período selecionado (mesma definição do dashboard web).

## Como montar no Power BI Desktop

1. **Obter dados → Texto/CSV** → `data/vendas.csv` (delimitador `;`, decimal `,`).
2. Criar as dimensões com **Nova tabela** (DAX `DISTINCT`/`SUMMARIZE`) ou
   duplicando a fato e removendo duplicadas.
3. Criar `dim_data` com `CALENDAR(DATE(2025,1,1), DATE(2026,11,30))` + colunas
   Ano, Mês, `AnoMês`.
4. Relacionar as dimensões à fato (1:N, direção única).
5. Colar as medidas de `medidas.dax` em **Medidas** da fato.
6. Reproduzir os visuais do dashboard web: cartões de KPI, gráfico de linha
   (Receita por `AnoMês`), gráficos de barras (por produto/canal/vendedor/
   região) e tabela de top produtos — com drill-down por filtro cruzado.
