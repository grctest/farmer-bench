# Calf-piglet-product farmer — agentic readiness audit (v2)

This folder audits FarmBench for agentic readiness under one narrow sales/valuation lens: **catalog product coverage for young stock**. The persona raises a cow-calf and a piglet cohort, looks up a catalog product for each, calls the public livestock-product sale tool, and checks that the right species and engine-derived price settle to cash, receivables, NAV or buyer standing over a 365-day season. Every mechanic is treated as suspect until a live caller and a real settlement effect are traced. No live model provider was invoked.

## Scope and method

- Grounded in `README.md` plus the non-test `lat.md` topic docs named by the prompt ([[lat.md/livestock#Herds]], [[lat.md/catalog-domains#Products, markets, and finance]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/scoring#NAV and outcomes]]) and the core docs [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels#Direct channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Phase clock]].
- Traced every section-4 symbol to its real definition and ALL callers across `src/` and `tests/`: `sellLivestockProduct`, `speciesForLivestockProduct`, `speciesIdsForLivestockProduct`, `isMappedLivestockProduct`, `gradeMultiplier`, `PRODUCT_PRICE_ARGS`, the `livestock.json` rows, the `sell_product` dispatcher route, `process_livestock` lot minting, settlement into cash / receivables / reputation, and the `buildObservation` sales slices.
- Runtime probe: one fixed-seed `--seed 1` dispatcher probe was attempted. The shared 9p mount injected `Input/output error` on the `bun` executable and on `src/**` imports; after a few retries no probe result could be produced, so **no runtime outcome is claimed here**. Findings rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json`. This limitation is recorded as F-09.

## Verdict

**Partially ready.** The **beef-calf** half of the edge is genuinely live: a catalog-priced `beef-calf` lot can be minted by `process_livestock` and settled by `sell_product` through `sellLivestockProduct`, with the engine quote authoritative, caller price keys rejected (`INVALID_SALE`), and real cash / inventory-book / `livestock_sales` / reputation effects. The single most important gap is **no piglet product anywhere in the live chain** — `livestock.json` has `pork` (75¢/lb) and `beef-calf` (150,000¢/head) but no `piglet` row, `animals.json` permits `swine` to produce only `pork`/`manure`, and `speciesForLivestockProduct` has no `piglet` case. A second, smaller gap is that `process_livestock` hardcodes `grade:'A'`, so `gradeMultiplier` (live into cash) cannot vary a young-stock quote.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Sales slices expose minted lots with grain-style `sell_spot` hint; no young-stock product id, catalog price or `sell_product` opportunity. |
| 2. Catalog lookup | [stage-2-catalog-lookup.md](stage-2-catalog-lookup.md) | `beef-calf` at 150,000¢/head exists; **no piglet row**; `pork` is a per-pound live-hog product, not a young-stock head product. |
| 3. Species mapping | [stage-3-species-mapping.md](stage-3-species-mapping.md) | Nine-case switch maps `beef-calf → beef_cow_calf` and `pork → swine`; no piglet case; unmapped ids now rejected, not no-op'd. |
| 4. Grade outcome | [stage-4-grade-outcome.md](stage-4-grade-outcome.md) | `gradeMultiplier` is live into cash but every processed young-stock lot is hardcoded `grade:'A'`. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | `sell_product` route is live and phase-safe; engine quote authoritative; caller price rejected; a pre-minted lot and standstill must be satisfied first. |
| 6. Animal mutation | [stage-6-animal-mutation.md](stage-6-animal-mutation.md) | Head removal happens at `process_livestock`; spot `sell_product` removes no head; a piglet id would map to no species. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Cash/receivables/NAV settle for real; success reputation writes `reputation.counterparties.processor`, read by the cull-quote slice. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Reference year is profitable on seeds 2–3 and unprofitable on seed 1, but contains no young-stock sale; doc prose has drifted from the JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]). `sell_product` is registered phase M/A/E at `src/farmbench/tools/registry/markets.ts:526-532`.
- `beef-calf` is a catalog livestock product priced 150,000¢/head (`src/farmbench/catalog/data/products/livestock.json:115-129`); `pork` is 75¢/lb (`:99-113`); **there is no `piglet` row** in the 227-line file. [[lat.md/catalog-domains#Products, markets, and finance]]
- `beef_cow_calf` animals may produce `beef-calf`; `swine` animals may produce only `pork` and `manure` (`src/farmbench/catalog/data/animals/animals.json:95-101`). Piglets are young `swine`, not a separate species.
- `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:75-97`) is a hand-written switch with `default: null` (`:94-95`); `speciesIdsForLivestockProduct` (`:99-112`) returns `[]` for unmapped ids. `isMappedLivestockProduct` (`:125-130`) now rejects an unmapped catalog product at `:222-229`.
- `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:220-223`) is live on settlement through `lotQualityMultiplier`/`productQualityMultiplier` (`registry-livestock-sales.ts:305-341`, `baseRevenueCents` at `:660-667`); other live callers are `registry-livestock-bees-actions.ts` and `registry-apiary-harvest.ts:228,231,248`. `process_livestock` mints every lot with `grade:'A'` (`src/farmbench/tools/registry/animal-care.ts:973`).
- Caller prices are rejected, not ignored: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:133-142`) and the guard at `:215-226`; the `sell_product` fallback schema has no price key (`src/farmbench/tools/input-schema-fallbacks.json#tools.sell_product`).
- Cash vs receivable: spot sales debit `cash` (`registry-livestock-sales.ts:826-830`); processor-pickup sales debit `receivables` and schedule collection (`:803-824`, `:843-874`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `docs/reference/scripted-year-baseline.json` records seed 1 profit −470,673¢ (`profitable:false`), seeds 2/3 +883,993¢ / +1,511,275¢ (`profitable:true`). The scripted driver's only product sale is eggs (`src/farmbench/runner/scripted.ts:740`), so no young-stock sale is evidenced. The prose in `README.md:3` and [[lat.md/validity-evidence#Baselines]] quotes different figures (−478,835 / +945,707 / +1,469,650) and has drifted.
