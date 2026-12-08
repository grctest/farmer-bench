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

## Enhancement pass
Re-verified every finding against current source; runtime was **not re-probed**.

- **Confirmed (source-verified):** HI-01 (`protected-cultivation.ts`/`greenhouse-climate.ts` have no flower branch), HI-03 (`bees.ts:626-646,690-715` generic factors only), HI-04 (no flower slice in `scoring.ts#computeDetailedNav`/`zone-observability.ts`), HI-05 (`tools/registry/storage.ts#holdFlowers:1283-1372` persists no `holdingMode`), HI-06 (`crop-completion.ts:1605-1626` charges cash when `labor.ts:249-271` returned no posting).
- **Corrected:** HI-02 - Medium -> Low; the florist premium is multiplied by bunch quantity and the lot unit is enforced (`markets-specialty.ts:1099-1121,1352-1377`), so the defect is the bushel-named field/type, not a live mispayment.
- **Invalidated:** none.
- **New:** NEW-01 - `flowerCutPostingKey` (`labor.ts:210-216`) omits the field, so two fields of the same crop and cut number share one posting.
- **Stale symbol:** HI-05's `storage.ts:1348-1390` no longer exists; the owner is `src/farmbench/tools/registry/storage.ts#holdFlowers:1283-1372`.
- **Could not re-verify:** payback on cooler/structure/transplants/pollination, runtime grade effects, and flower-specific pollination magnitude (runtime not re-probed).

Search/read queries used: `grep -i flower|crop` in `protected-cultivation.ts` and `greenhouse-climate.ts`; `premiumCentsPerBu|FLOWER_SALE_UNIT|specialtyProgrammePremiumCentsPerBu` in `specialty-contracts.ts` and `markets-specialty.ts`; `CROP_POLLINATION|pollinationFactor|pollinationSensitivity` in `bees.ts`; `flower|bunch` in `state/nav.ts`, `scoring.ts`, `zone-observability.ts`; `holdFlowers|holdingMode` across `src/farmbench`; `flowerCutLabour|flowerCutPostingKey|postFlowerCutLabour|cutsThisYear` across the engine; direct reads of `labor.ts`, `crop-completion.ts`, `storage.ts`, `crop-quality.ts`, `flower-quality.ts`, `markets-specialty.ts`, `specialty-contracts.ts`.

Evidence-class summary: source-verified for all enhanced findings; committed-artifact unchanged; runtime-probed none; historical unchanged.
