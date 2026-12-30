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
