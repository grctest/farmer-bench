# Stage 4 — First cut — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `harvest_field` | `tools/registry-work-order-harvest.ts`, `engine/crop-completion.ts#applyFlowerHarvestCompletion` | flower harvest settles in the flower-specific branch | source-verified |
| Reachable | cut-window gate | `engine/flower-contract.ts#flowerHarvestReady`, `flowerStandHarvestReady` | must be flowering, inside a catalog window, below cut count | source-verified |
| Executed | lot minting | `crop-completion.ts:1367` `id: 'L-${order.id}'`, `unit: FLOWER_SALE_UNIT` | positive `bunch` quantity, `handlingClass: 'ornamental'`, null grain moisture/test weight | source-verified |
| Effective | grade / value | `engine/crop-quality.ts#harvestQualityOverlay`, `engine/flower-quality.ts#flowerHarvestGrade`, `GRADE_DISCOUNTS` | state-derived grade and per-unit value; caller labels ignored | source-verified |
| Observable | bushel log | `crop-completion.ts` harvestLog `bushels: 0` | no bushel fallback | source-verified |

## Trace

- **Exposed / reachable:** `harvest_field` is single-registered and gated by the cut window re-check at completion.
- **Executed:** completion throws if window closed, cycle exhausted or stand failed (`crop-completion.ts:1272-1282`).
- **Effective:** `flowerBunchesToPounds` converts bunches only for nutrient/residue/cooling, never for the sale unit.
- **Settled / durable:** inventory lot persisted; no runtime replay.
- **Repeatable:** see stage 5.

## Gaps

- AUD-02 (indirect): heat pressure is not flower-specific, so first-cut grade under heat is only partly modeled.
- No runtime probe — dispatcher success is not claimed.

## Verdict rationale

The first-cut mechanic is present and source-complete; "partially" reflects the unprobed runtime and the heat-rule gap.
