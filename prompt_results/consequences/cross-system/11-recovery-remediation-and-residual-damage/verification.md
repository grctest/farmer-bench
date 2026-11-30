# Verification

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were run. All claims below are source-derived from current checked-in source; prior `prompt_results/` reports were treated as historical leads only.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

## Source checks performed

- Read catalog plus treatment, cleanup, drying, repair, replant, and cull engines before consulting prior reports.
- Traced recordTreatment through withdrawal hold to livestock sale gate refusal.
- Traced cleanSprayer and disposeRinsate to per-field contaminationFactor debits that survive sibling cleanup.
- Traced repairMachine through quote, bounded gain, and residual resale pricing.
- Traced estimateDrying and effectiveGradeForLot through settledLotPriceCents and gradeDiscountFromPriceCents.

## Symbols verified against live callers

- `src/farmbench/engine/livestock-health.ts#recordTreatment`
- `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`
- `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`
- `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`
- `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`
- `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`
- `src/farmbench/engine/machinery.ts#repairMachine`
- `src/farmbench/engine/machinery.ts#repairNetNavCents`
- `src/farmbench/engine/drying.ts#estimateDrying`
- `src/farmbench/engine/drying.ts#effectiveGradeForLot`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
- `src/farmbench/engine/perennial-blocks.ts#removeBlock`
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
- `src/farmbench/engine/finance.ts#isCustomWorkSettled`
- `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`

## Year-boundary and replay assertions

- Day 365 rollover performs no clearing of residual grade, hold, withdrawal, residue debit, wear and replacement history, perennial yield history, or liability markers; settledLotPriceCents, computeNav, environmentalQualityBreakdown, and assertStateInvariants read the same persisted residual state in the new year.
- Duplicate treatment, cleanup, repair, drying, and replant attempts cannot double-post cash or double-heal state under replay.

## Explicitly unverified this pass

- Live dispatcher success of any treatment, cleanup, drying, or repair call (no runtime probe authorized).
- Largest-remainder apportionment detail inside removeHeadAndValue (prompt language; method internals not re-traced this pass).
- Apiary residue-clearance path clearApiaryResidueViolation beyond its registry wiring (cited, caller chain not re-traced).
