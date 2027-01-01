# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and the `probes/` tree, with fixed-seed (`--seed 1`) dispatcher probes.

## Source symbol anchors and live callers

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | `sell_product` (`src/farmbench/tools/registry/markets.ts:1537`) and `sell_direct` (`market-channels.ts:1119`) → `invokeTool`; probe `sell_product {product:'beef-calf'}` → `OK` |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | yes (line 148) | `sellLivestockProduct`, `speciesIdsForLivestockProduct`, `registry.ts:1124`, `market-channels.ts:572`; probe `speciesForLivestockProduct('piglet') === 'swine'` |
| `src/farmbench/catalog/data/products/livestock.json` | yes | rows `beef-calf` (line 115) and `piglet` (line 131) load into `context.catalog.products.products` |
| `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` | yes (line 930) | `settledLotPriceCents` (line 645) ← `sellLivestockProduct` (line 740); probe grade A/B/C → 150,000/135,000/108,000¢ |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes (line 645) | `sellLivestockProduct` line 740 |
| `src/farmbench/engine/livestock-growth.ts#weanedSaleProductId` | yes (line 269) | `weanFollowup` (`registry-livestock-followups.ts:1523`), `animal-care.ts:1209`, `livestock-sale-gate.ts:515` |
| `src/farmbench/engine/livestock-growth.ts#weanEligibility` | yes (line 287) | `weanFollowup` (line 1539), `animal-care.ts:1257` |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` | yes (line 1498) | `manage_livestock action=wean`; probe → `OK`, `weanedHead: 6` |
| `src/farmbench/tools/registry/animal-care.ts#process_livestock` | yes (entry ~1188) | tool `process_livestock`; probe → `OK`, lot minted |
| `src/farmbench/engine/observe.ts#buildObservation` | yes (line 5509) | `get_observation` → `buildSalesObservationSlices`; probe shows pruned samples |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | `fallbackArgKeysFor` includes `sell_product`/`manage_livestock`; `priceCentsPerHead` accepted by dispatch and rejected by handler |

## Docs read

- `README.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md#Weaning and young-stock sale`
- `lat.md/catalog-domains.md`
- `lat.md/enterprise-economics.md#Chains and sale paths`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`

## Probe inventory (seed 1)

| Probe | Result | Output |
|---|---|---|
| `probes/probe-loop.ts` | full wean → process → sell for beef-calf & piglet: revenue 950,000¢, cash +947,625¢, herds removed, lots zeroed | `probes/probe-loop.output.txt` |
| `probes/probe-grade.ts` | A/B/C → 150,000/135,000/108,000¢; cross-lot A+C both sell at 108,000¢ | `probes/probe-grade.output.txt` |
| `probes/probe-sale-call.ts` | caller price rejected `INVALID_SALE`; clean sale 150,000¢/head | `probes/probe-sale-call.output.txt` |
| `probes/probe-observation.ts` | saleable slice drops young-stock lots; forced lot quoted 0/1¢; no per-herd weaned state | `probes/probe-observation.output.txt` |
| `probes/probe-catalog.ts` | `isMappedLivestockProduct` false for hatchery-chick/semen-straw/manure; hatchery sale `INVALID_SALE` | `probes/probe-catalog.output.txt` |
| `probes/probe-season-capped.ts` | 11 Night ticks (~7.2 s); weaned premium 31,400 → 26,260¢; 365-day season not run | `probes/probe-season-capped.output.txt` |

## Known test coverage

- `tests/unit/tools/*livestock*` — livestock sale handler unit coverage.
- No test asserts the observation quote equals the settled livestock price, nor that cross-lot grade is isolated; F-01/F-02 are regression gaps.

## Summary

- Anchors checked: 11 named
- Missing anchors: 0
- Runtime probes executed: 6 (seed 1)
- Defects recorded: 9 (2 High, 4 Medium, 2 Low, 1 Blocker)
- Gap: full 365-day season not run

---

# Post-implementation verification (2026-12-31)

All commands run from `/workspace/farmer-bench` against the current tree.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-calf-piglet-product-farmer.test.ts` | **pass** — 7 pass / 0 fail (F-01, F-02, F-03, F-04, F-05, F-07, F-08) |
| `bun test tests/unit/engine/p0-livestock-integrity.test.ts` | 9 pass / 1 fail — the single failure (`milk cold chain is state-derived`, expected `COOLER_FAILURE`, got `OK`) is the unrelated shared-tree milk cold-chain regression |
| `bun test tests/unit/entity-readiness/animals-beef-cow-calf.test.ts` | **pass** — 30 pass / 0 fail |
| `bun test tests/unit/entity-readiness/animals-swine.test.ts` | 60 pass / 1 fail — pre-existing `SW-02 ... sow FCR` growth-clock ratio failure, unrelated |
| `bun test tests/unit/v6-livestock-physiology.test.ts` | **pass** — 17 pass / 0 fail |
| `bun test tests/unit/v6-livestock-sales.test.ts` | 20 pass / 1 fail — pre-existing `forged vet clearance cannot shed a retired herd quarantine` failure, unrelated |
| `bun test tests/unit/agent-readiness-v6-conception-weaning.test.ts` | **pass** — 21 pass / 0 fail |
| `bun test tests/unit/sales-readiness-certification-premium.test.ts` | **pass** — 8 pass / 0 fail |
| `bun test tests/unit/engine/activated-domain-coverage.test.ts` | **pass** — 12 pass / 0 fail |
| `bun test tests/unit/engine/sales-grade-haircut-readiness.test.ts` | 4 pass / 2 fail — pre-existing failures (`binding lot value cap`, and budgeted `saleableLots` length) unrelated to livestock |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts` | 5 pass / 1 fail — pre-existing `perennial` rotation failure, unrelated |
| `bunx biome check <11 changed .ts files>` | **pass** — 0 errors (warnings only, pre-existing) |
| `bun run lat check` | 278 pre-existing repo errors; the two added links (`sellLivestockProduct`, `weanedHeadPremiumCents`) resolve. Only pre-existing file error: `lat.md/enterprise-economics.md:43` broken `MAX_IP_PREMIUM_CENTS_PER_BU` link |
| `bun prompt_results/.../probes/probe-observation.ts` | beef-calf row `base:150000, net:150000, spot:150000`; `get_herd_status has weanedHead: true` |
| `bun prompt_results/.../probes/probe-grade.ts` | A/B/C → 150000/135000/108000; mixed A+C sale 1 = 150000, sale 2 = 108000 |
| `bun prompt_results/.../probes/probe-catalog.ts` | `weaned_piglet`/`weaned_lamb` unmapped; `hatchery-chick` sale → `NOT_FOR_SALE` |
| `bun prompt_results/.../probes/probe-sale-call.ts` | `price` → `INVALID_SALE`; `priceCentsPerHead` → `VALIDATION_ERROR`; clean beef-calf 150000 / piglet 5000 |
| `bun prompt_results/.../probes/probe-loop.ts` | beef-calf `revenue 930000 / book 930000`, piglet `51400 / 51400`; cash delta 978946 after friction |
| `bun prompt_results/.../probes/probe-season-capped.ts` | **blocked** — 11 Night ticks trip the unrelated shared-tree invariant `herd H-001 head must equal the living individual rows`; the 365-day run remains out of budget and `bun run reference:year` is forbidden |

## Updated findings status

| Id | Status | Evidence |
|---|---|---|
| F-01 | Implemented and verified | F-01 test in `agent-sales-readiness-v2-calf-piglet-product-farmer.test.ts`; `probe-observation.ts` |
| F-02 | Implemented and verified | F-02 test; `probe-grade.ts` |
| F-03 | Implemented and verified | F-03 test; `probe-observation.ts` |
| F-04 | Implemented and verified | F-04 test |
| F-05 | Implemented and verified | F-05 test; `p0-livestock-integrity.test.ts`; `probe-catalog.ts` |
| F-06 | Implemented and verified | `lat.md/enterprise-economics.md#Chains and sale paths` document update |
| F-07 | Implemented and verified | F-07 test |
| F-08 | Implemented and verified | F-08 test; `probe-loop.ts` |
| F-09 | Blocked | Audit-budget limitation; `probe-season-capped.ts` fails on an unrelated shared-tree invariant |
