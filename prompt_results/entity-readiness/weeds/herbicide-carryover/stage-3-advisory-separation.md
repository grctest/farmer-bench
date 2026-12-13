# Stage 3 - Advisory separation (planting gate)

Verdict: **Fully functional** - the plant-back gate is live (source-verified). Runtime not re-probed.

The prompt's working hypothesis was that decay is live but no planting decision consumes the residue. Current source contradicts that: the plant-back gate exists and is reachable from `plant_field`.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Gate exists | Planting consults carryover | `plant_field` computes `requiredDays = carryoverPlantBackDays(field.herbicideCarryover ?? 0)` before creating the order | `src/farmbench/tools/registry/field-work.ts` (319-322) |
| Elapsed clock | State-derived, not a caller label | Last completed spray order's `lastProgressTick` -> absolute ordinal; `nowOrdinal - lastChemicalOrdinal` | `field-work.ts` (323-342) |
| Decision | Shared helper | `carryoverPlantBackMet(carryover, elapsed)` -> `plantBackMet(elapsed, round(carryover x 30))` | `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` (430-437), `#carryoverPlantBackMet` (440-445); `#plantBackMet` (420-427) |
| Rejection | Specific, non-destructive, recoverable | `PRECONDITION_FAILED` with `code: 'PLANT_BACK_RESIDUE'`, `requiredDays`, `elapsedDays`, `carryover`, `enablingTool: 'advance_one_day'` | `field-work.ts` (343-360) |
| Positive path | Gate opens | Once elapsed >= requiredDays the handler calls `createPlantingWorkOrder` | `field-work.ts` (361-363) |
| Units | Days and 0..1 residue | 30 days per unit carryover, `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT` | `application-constraints.ts` (428) |

## Trace

`plant_field` -> carryover gate -> `createPlantingWorkOrder`. The gate is a real production decision input, so carryover is not merely advisory: it can refuse a planting order. It is also priced into planting fitness (`crop-completion.ts` 830) and harvest yield (`yield.ts` 377).

## Findings

None. The prior WD-01 gap does not reproduce.

## Regression scenarios

- Positive: carryover 0.2, last spray 6+ days ago -> planting proceeds.
- Negative: carryover 0.2, spray yesterday -> `PLANT_BACK_RESIDUE` with `requiredDays: 6`, no order created.
