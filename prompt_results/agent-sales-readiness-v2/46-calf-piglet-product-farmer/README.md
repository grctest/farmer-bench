# Calf-piglet-product farmer — agentic readiness audit (v2)

**Lens.** Catalog product coverage for young stock: a `beef-calf` row exists and a `piglet` row exists, but the piglet row has no species mapping, so young-swine product sales are rejected. No live model provider invoked.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Partially ready / piglet path blocked (source-verified).** The suspected "no piglet row" premise is stale: `src/farmbench/catalog/data/products/livestock.json` carries both `beef-calf` (150000c/head) and `piglet` (5000c/head). The real defect is that `speciesForLivestockProduct` has no `piglet` case, so `sellLivestockProduct` rejects every piglet sale with `INVALID_SALE` before any inventory or cash moves. Beef-calf sales, grade multipliers and settlement are fully live.

## Grounding

Non-test docs: root `README.md`, `lat.md/livestock.md#Herds`, `lat.md/catalog-domains.md#Products, markets, and finance`, `lat.md/catalog-loaders.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots are observable; no young-stock-specific catalog slice. |
| 2. Catalog lookup | [stage-2-catalog-lookup.md](stage-2-catalog-lookup.md) | Both `beef-calf` and `piglet` rows exist (premise stale). |
| 3. Species mapping | [stage-3-species-mapping.md](stage-3-species-mapping.md) | `piglet` unmapped -> `INVALID_SALE`; `weaned_piglet` mapped but no catalog row. |
| 4. Grade outcome | [stage-4-grade-outcome.md](stage-4-grade-outcome.md) | `gradeMultiplier` reaches cash via lot quality, not advisory. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | `sellLivestockProduct` routed; caller price rejected. |
| 6. Animal mutation | [stage-6-animal-mutation.md](stage-6-animal-mutation.md) | Correct species herd head removed for mapped products. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Cash/receivables and buyer standing post. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; reference lens duplicate; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-04. |

## Cross-cutting source facts

- `sellLivestockProduct` and `speciesForLivestockProduct` are defined in `src/farmbench/tools/livestock/registry-livestock-sales.ts:356` and `:104`, and re-exported through `src/farmbench/tools/livestock/registry-livestock.ts:2511-2512`. Doc references to the sales file remain valid; references to a registry-local definition are stale.
- Dispatcher callers: `src/farmbench/tools/registry/markets.ts:773` and `src/farmbench/tools/registry/market-channels.ts:758`.
- `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:316`) is imported at `registry-livestock-sales.ts:90` and used at `:528`, feeding `:530-538` and `:975-982`.
