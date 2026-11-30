# Stage 6 — Bunch grading and cooling — cut-flower farmer (v6 re-run)

**Verdict:** Functional (source-only); FF-04 resolved. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `build_postharvest_line`, `process_harvest_lot`, `hold_flowers` | `tools/registry/value-added-processing.ts`, `tools/registry/storage.ts#holdFlowers` | M/A/E | source-verified |
| Effective | grade + vase life | `engine/flower-quality.ts#flowerHarvestGrade`, `GRADE_DISCOUNTS`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | state-derived grade | source-verified |
| Effective | cooler asset and gates | `engine/infrastructure-assets.ts#flowerCoolingGate:305`, `flowerCoolerCapacityGate:379`, `buildFlowerCoolerStructure:423` | `COOLING_REQUIRED`/`COOLER_FULL` | source-verified |
| Executed | `holdFlowers` | `tools/registry/storage.ts:1039-1137`: calls `flowerCoolingGate` at `:1073`, writes `holdingSource:'cooler'` at `:1137` | caller temp/grade/price ignored | source-verified |
| Durable | invariants | `invariants.ts:999`, `invariants-sensing-marketing-water.ts:195` | cut ledger + flower quality snapshot | source-verified |

## Trace

Graded-lot minting, stem-to-bunch conversion, grade table, daily capacity, grade shelf life and one-time spoilage are live through the postharvest and flower-quality helpers. The prior FF-04 gap is closed: a buildable `flower_cooler` asset gates holding (`COOLING_REQUIRED` when absent, `COOLER_FULL` over capacity), `holdFlowers` writes the cooler's setpoints and structure onto the lot, and flower cut/quality invariants survive ticks and year boundaries. `lat.md/flowers.md:41-47` documents the cooler asset (**committed-artifact**). No open finding at this stage.

Finding link: none (FF-04 resolved — see [findings-and-fixes.md](../findings-and-fixes.md#resolved-in-current-source-do-not-re-report)).

## Renewal (current source)

Renewed 2026-11-30: FF-04 resolved via `flowerCoolingGate`; AUD-02 still generic heat weighting. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
