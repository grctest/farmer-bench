# Verification - 47 deadstock-versus-cull farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Deadstock clock: `deadStockConditionSeverity`, `deadStockDeadlineHours`, `deadStockCompliance` (`src/farmbench/engine/waste-system.ts:341-380`); callers in `src/farmbench/engine/livestock-husbandry.ts:1506,1572-1600,1670-1780`, `src/farmbench/engine/predation.ts:849`, `src/farmbench/engine/observe-views.ts:1170-1176`, `src/farmbench/engine/waste-system.ts:651-700`.
- Sale gate: `livestockSaleGate`/`saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1720-1790`; `src/farmbench/engine/livestock-sale-gate.ts:673-688`), `liveHeadSaleGateBlock` (`src/farmbench/tools/livestock/registry-livestock.ts:2640-2690`), scoped dead-id check (2849-2870).
- Disposal: `manage_livestock action:dispose` (`src/farmbench/tools/registry/animal-care.ts:657-775`), feed-safety disposal (`registry-livestock-followups.ts:1339-1380`).
- Cull sale: `sellLivestock` (`registry-livestock.ts:2720-3040`), dispatch at `src/farmbench/tools/livestock/livestock.ts:88-110`.
- Observation: disposal and cull slices (`observe-views.ts:1120-1190`).

## What was not verified

- No fixed-seed 365-day run, no dispatcher invocation, no cash/NAV/standing measurement. **Runtime not re-probed.**

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Deadstock blocks sale explicitly | livestock-sale-gate.ts:673-688; registry-livestock.ts:2849-2870 | source-verified |
| Disposal settles cost and late fine | animal-care.ts:720-760 | source-verified |
| Night compounding posts charge + standing + outbreak | livestock-husbandry.ts:1670-1780 | source-verified |
| Caller cull price ignored, not rejected | registry-livestock.ts:2742-2754 | source-verified |
| Inspection uses fixed 0.5 severity | waste-system.ts:662 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
