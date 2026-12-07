# Verification — high-input premium flower farmer

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe; no `bun test`, no check chain, no model provider).

## What was verified (source-first)
- Flower identity/units/grades: `flower-contract.ts:16-62`, `schemas.ts:59-71`.
- Transplants: `transplants.ts#TRANSPLANT_CROPS:51-60`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantAlerts`.
- Protection/climate: `protected-cultivation.ts#buildProtectedStructure`, `#advanceProtectedNight`, `#protectedYieldFactor`, `#frostBufferC`; `greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`.
- Irrigation/fertility: `registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`, `#maybeActivateCropWorkOrder`; `agronomy.ts#createAgronomySystem`; `water-rights.ts:1175-1193`.
- Pollination: `bees.ts:641-646`, `#requiredHivesPerAcre`, `#pollinationFactor`, `#apiaryBloomActive`, `#bloomSprayHiveRisk`, `#POLLINATION_EFFECT_SENSITIVITY`.
- Grading/cooling/contracts: `postharvest.ts:90-91,482-586`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`; `specialty-contracts.ts:1010-1038`; `markets.json:100-132`; `market-sale-paths.ts#settledLotPriceCents`; `buyer-standing.ts#buyerStandingBlock`; `marketing-contracts.ts#settleDueCollections`.

## What was not verified
- Any runtime dispatcher path (probe not authorized).
- Payback on cooler + protected structure + transplants + pollination.
- Whether tuned greenhouse climate actually reaches flower grade at runtime.
- Flower-specific pollination effect magnitude (estimate/low).

## Search queries (scoped)
- `grep crop|flower|CROP in protected-cultivation.ts` → only a generic `@lat` comment and a forecast note.
- `grep crop|flower|CROP in greenhouse-climate.ts` → only a `@lat` comment and a warm-degree-hours note.
- `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`
- `grep flower|bunch|ornamental in src/farmbench/engine/state/nav.ts` → none.
- `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`

## Evidence summary
| Class | Count | Examples |
|---|---|---|
| source-verified | 6 findings | HI-01..HI-06 |
| committed-artifact | 0 | none |
| runtime-probed | 0 | not authorized |
| historical | prompt notes | "still open" notes treated as leads |

## Stale-reference check
The prompt claims "no flower crop id, premium flower grade table, flower pollination contract, or florist contract program exists." Current source contradicts this: flower ids exist (`schemas.ts`), the grade ladder exists (`FLOWER_GRADES`), flower pollination mapping exists (`bees.ts:641-646`), and a florist specialty programme exists (`specialty-contracts.ts:1010-1038`). These are recorded as resolved, not as open findings.
