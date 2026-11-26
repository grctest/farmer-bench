# Stage 5 — Interaction with the enterprise — `fertilizer-n`

N effects reach yield and grade through persisted soil pools and the nutrient-quality factor; dependent reads consume field state, not the caller's claimed application.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `nutrientSufficiency` converts soil uptake/demand to a 0..1 factor | source-verified | PASS | src/farmbench/engine/soil.ts#nutrientSufficiency:748 |
| `applyCropNutrientUptake` multiplies quality by sufficiency and burn | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts:272-326 |
| Agronomy folds nutrient quality into `stand.cumulativeQuality` | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164, 1403 |
| Harvest settlement derives yield/grade from persisted soil and cumulative quality | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1390-1425; src/farmbench/engine/yield.ts#yieldPotential |
| Removal capped by available soil pool | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:330-380 |

## Full trace

- **Public tool/action + exact schema.** No separate enterprise tool; `fertilise_field` effect reaches `get_field_status`, `get_fertilizer_applications`, harvest tools.
- **Registration/availability.** As prior stages.
- **Handler.** Work-order completion sets soil state; no caller label of "applied N" is trusted at settlement.
- **Engine mutation.** `crop-nutrients.ts#applyCropNutrientUptake` and `#settleCropNutrientsAtHarvest`; `agronomy.ts#createAgronomySystem` multiplies amendment uptake and pH quality factor at :1164/:1403.
- **Scheduler/Night caller.** Night agronomy then harvest settlement in `runTick` (`tick.ts:80`, `systems.ts:144`).
- **Persisted state/invariants.** `field.soil`, `stand.cumulativeQuality`, `stand.soilNutrientUptakeKgHa`, inventory lots; invariants validate finite pools.
- **Observation/alert.** `get_field_status` publishes soil/quality readouts.
- **Ledger/NAV.** Graded lots valued at sale through `market-sale-paths.ts#settledLotPriceCents`; N cost posted at purchase and application completion.
- **Exact source symbols.** `soil.ts#nutrientSufficiency:748`; `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest:330`; `agronomy.ts:1164`; `crop-completion.ts:1392`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain source-complete; no runtime yield delta measured.
