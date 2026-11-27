# Stage 4 — Best and worst use — `fertilizer-n`

Good and bad N use diverge in source: split staging and incorporation preserve N; single early passes leach; top-dress past cut-off, excessive soil N, and fall warm-soil applications are penalised and observable. Corn reference N is 148 lb/ac with 0.90 lb/bu removal.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Two staged N passes deliver full rate; lone early pass leaches (0.67) | source-verified | PASS | src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy:206-217 |
| Unincorporated surface urea loses efficacy | source-verified | PASS | src/farmbench/engine/crop-operations.ts:250-258; src/farmbench/engine/nutrient-timing.ts:280 |
| Top-dress past crop stage cut-off refused | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:937-965 (`TOP_DRESS_CUTOFF`) |
| Fall N warm-soil gate with retention factor | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1185-1206; src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed |
| Salt/burn factor for excess soil N (trigger 1.4, floor 0.3, slope 0.25) | source-verified | PASS | src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER:77; src/farmbench/engine/crop-nutrients.ts:285-302 |
| Acidification by heavy N programs | source-verified | PASS | src/farmbench/engine/crop-operations.ts:275-283 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` with `growthStageAtApplication`, `incorporationPlanned`, `nitrogenForm`, `inhibitorUsed`, `springPrecipMm`, `spreaderId`, `uniformityPct`, `wornSpreader`, `calibrationDaysAgo`, `spillKg`, `mixingPadContained`, `nearWellhead`.
- **Registration/availability.** As stage 1; phase M/A/E; no hidden state beyond inventory.
- **Handler.** `createFertilizerWorkOrder` gates top-dress (`isTopDressPastCutoff`), expiry (`isFertilizerProductExpired`), fall N (`fallNitrogenOrderCheck`), and computes `spreaderUniformityOutcome`/`mixingPadSpillOutcome` warnings and cleanup cost.
- **Engine mutation.** `applyFertilizerWorkOrder` applies `splitEfficacy × incorporationEfficacy` to the N application; `crop-nutrients.ts#applyCropNutrientUptake` computes `nutrientQuality = min(sufficiency…) × burnFactor × …`; burn thresholds are the same magnitudes as the spatial path.
- **Scheduler/Night caller.** Night agronomy pass (`agronomy.ts#createAgronomySystem`) consumes persisted soil; harvest settlement at `crop-completion.ts:1392`.
- **Persisted state/invariants.** `field.soil.nitrogenKgHa`, `field.cropStand.cumulativeQuality`, work-order `effectData.growthStageAtApplication`; invariants check positive rate and completed progress tick.
- **Observation/alert.** Warnings returned in order result (`warnings`, `smallGrainIgnoredArgs`); status tools disclose soil N. No dedicated burn/leach alert kind in `buildObservation`.
- **Ledger/NAV.** Spill cleanup posts `losses`/`cash` at creation; burn lowers harvested grade/value at settlement.
- **Exact source symbols.** `nutrient-timing.ts#splitNitrogenEfficacy:206`, `#fallAnhydrousAllowed`; `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER:77`, `#N_BURN_FLOOR:79`; `crop-nutrients.ts#applyCropNutrientUptake`; `registry-work-orders.ts:937-965`.
- **Evidence class.** Source-verified; no paired good/bad runtime run was executed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL (outcome in status, no dedicated alert). Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — differential penalties are wired, not runtime-measured.
