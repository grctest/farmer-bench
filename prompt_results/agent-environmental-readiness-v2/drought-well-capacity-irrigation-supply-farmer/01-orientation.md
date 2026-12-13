# Stage 1 - Orientation

Stage question: does the water readout expose drought severity, discounted well capacity and pumping energy before an order is planned?

## What works

- `get_water_status` publishes per-field `wellCapacityMmAtAcres` computed with the live severity, `pumpedTodayMm`, burst/winterisation state and a `projectedEnergyCostCents` for a planned mm/acres pass (labelled advisory) (`src/farmbench/tools/registry/water.ts:115-310`).
- Per-source rows publish `droughtSeverity`, `availabilityFactor`, `capacityLpm` and `costCentsPerMl` after the drought cut, and a `recommendedSourceId` chosen from those cut capacities (`src/farmbench/tools/registry/water.ts:155-205`; `src/farmbench/catalog/water.ts:63-150`).
- The outlet advisory resolves drought decisions with severity per outlet (`src/farmbench/engine/water-rights.ts:530-604`).
- `get_field_status` carries a `fieldWaterBudget` with rights, used/remaining ML, well LPM, `droughtAdjustedWellCapacityLpm` and `droughtSeverity`, plus a priority/curtailment advisory (`src/farmbench/tools/registry/observability.ts:637`; `src/farmbench/engine/water-rights.ts:2058-2111`, `2118-2194`).
- The stage-weighted timing advice is published beside the field (`irrigationWindowAdvice`, `src/farmbench/engine/water-rights.ts:864-905`).

## What is broken or missing for an AI agent

- **Severity is not a top-level field and the undiscounted capacity is not shown.** Severity appears only inside source/outlet rows (and the field budget on another tool), and field rows show only the discounted `wellCapacityMmAtAcres`, so the agent cannot see how much the drought removed without arithmetic (WELL-06).
- **The projected energy number is a base pass only.** `projectedEnergyCostCents = irrigationEnergyCostCents(mm, acres, well, tariff)` ignores the stage weight, pivot uniformity and setback that settlement applies to the *effective* water, and ignores drought entirely (WELL-08, WELL-01).
- **Two different drought authorities feed the readout.** The water rows use `droughtSeverityForState` (event only) while the climate view and other systems treat a seeded `drought` regime as drought (`src/farmbench/engine/water-rights.ts:310-319` vs `src/farmbench/engine/events.ts:473-481`; `src/farmbench/engine/bees.ts:1131`; `src/farmbench/engine/forage.ts:848`). In a regime-drought year the agent sees dry weather and a 1.0 capacity factor at once (WELL-02).

## Verdict

Partially exposed. Discounted capacity and a planned-pass energy estimate are visible, but severity and its two authorities are split, and the pre-plan energy number is not the settled one.
