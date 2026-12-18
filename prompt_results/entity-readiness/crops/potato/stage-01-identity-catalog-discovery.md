# Stage 1 — Identity, catalog and discovery

Verdict: **partially functional** (E/R/X pass, F partial, O/S pass). Evidence:
source-verified + committed-artifact. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `get_crop_guide` (`tools/registry/observability.ts#getCropGuide`, order 7.5, domain `observe`, phase `*`); `get_field_status` (`tools/registry/observability.ts#getFieldStatus`, order 1.5, domain `observe`, phase `*`, paginated 25/call). Provider schemas are generated via `tools/registry.ts#fallbackInputSchema` + `withRequiredArgs`; read tools are limited to ids/filters/paging (`tools/registry.ts#exportToolSchemas`). |
| Registration / availability | One entry per name in `TOOL_REGISTRY`; duplicate names throw at module load (`tools/registry.ts#TOOL_BY_NAME`). `providerVisibleTools()` filters `placeholder`/`agentSafe`; `availableToolsForState()` applies phase + `available(state)` + prerequisites. Both tool entries are phase `*`, so they are reachable in any phase. |
| Handler → engine mutation | Read-only; no mutation. `findCropDefinition` is guarded by `isCatalogCropId` (`catalog/crops.ts#findCropDefinition`). |
| Persisted state / invariants | Catalog validation: `catalog/loader.ts#assertCropFlagConsistency` cross-checks `pollination_dependent` ↔ `pollination_effect` and `root_crop` ↔ `ROOT_CROPS`. |
| Observation / alert | `get_crop_guide` publishes stage names from the catalog GDD basis, a potato prose alias ("tuber initiation/bulking = vegetative/grain_fill; vine kill = mature"), N reference, seed rates and storage/cellar notes; `get_field_status` publishes stand/prescription/soil summary. |
| Ledger / NAV | none (read-only). |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `id: potato`, `name: Potatoes`, GDD 7.2/29, 1,350 °C-days, no vernalization | `catalog/data/crops/potato.json` | committed-artifact | present |
| Plant Mar 25–May 5, optimum Apr 5–25; harvest Aug 15–Oct 15 | `catalog/data/crops/potato.json`; `catalog/crops.ts#cropCalendarWindow` | source-verified | present; both windows inside the 365-day horizon |
| 2,200 lb/ac seed pieces, `typical_final_stand_fraction: null`, 3,733 seed pieces/ha FS25 reference | `catalog/data/crops/potato.json`; `catalog/seed-populations.ts#seedPopulationForCrop` (line 254: `standFraction === null ? null : …`) | source-verified | present; final stand resolves to `null` by design |
| 550 cwt/ac ceiling, 1,200¢/cwt `basis: contract_estimate`, `nitrogen_reference_lb_ac: 200` | `catalog/data/crops/potato.json` | committed-artifact | present (paper gross only) |
| `CROP_IDS` includes `potato` | `catalog/schemas.ts#CROP_IDS` | source-verified | present |
| `root_crop`/`row_crop` flags load and cross-check | `catalog/loader.ts#assertCropFlagConsistency`; `catalog/schemas.ts` | source-verified | `root_crop` is a live gate in `store_root_crop` (`registry/storage.ts#store_root_crop`); `row_crop` is disclosure-only |
| `CONTRACT_GATED_CROPS` membership live | `timing-curves.ts#CONTRACT_GATED_CROPS`, `#contractSaleMode`, `#contractSettlementMode`; `market-sale-paths.ts#settledLotPriceCents` | source-verified | live at harvest and at every sale outlet |
| `SPECIALTY_CROP_IDS` membership | `catalog/crops.ts#SPECIALTY_CROP_IDS` | source-verified | **only** consumed as a display flag in `registry/observability.ts#isSpecialtyCrop`; settlement keys on explicit per-crop branches — see POT-L2 |
| Tuber profile 75–80 % water, 4–10 °C / 90–95 % RH, 168–336 h holding, cure 10–14 d at 10–15 °C | `catalog/data/grain-handling.json` (potato row) | committed-artifact | present; note catalog cure band is 10–15 °C, prompt says 13–16 °C — see POT-M1 fix |
| `pollination_dependent` identity | `catalog/data/crops/potato.json` (`pollination_effect: null`, no flag); `engine/bees.ts#CROP_POLLINATION` (no potato) | source-verified | **absent** — see POT-L1 |

## Findings

- **POT-L1 (Low)** and **POT-L2 (Low)** — see `findings-and-fixes.md`.
- No runtime success is claimed; this stage is a discovery/read surface only.

## Resolved since prior audit

The prior "pollination_dependent missing" lead is unchanged in current source; it
is retained (not silently closed) as POT-L1 because the prompt still asserts it.
`loadCropCatalog`/`findCropDefinition` resolution and the 2,200 lb/ac / null-final-
stand load are confirmed live and were not disputed by the prior pack.
