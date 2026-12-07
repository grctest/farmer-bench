# Verification - transplant nursery farmer

## What was verified

- Registry exposure and single registration of `raise_transplants` and `plant_transplants` (`crop-animal-expansion.ts:845-1038`).
- Batch lifecycle live: `raiseTransplants` -> `createPlantingWorkOrder` -> `useTransplantBatch`, with queueing returning `PLANTING_NOT_BOUND` and no batch consumption (`crop-animal-expansion.ts:935-976`).
- Night health advance is wired (`labor-system.ts:511`).
- Consumption of the health factor at settlement in both field (`crop-completion.ts:922-934`) and zone (`crop-zone-commit.ts:270-288`) paths.
- Alerts are wired to `manage_greenhouse action=status` and the observe view (`greenhouse.ts:268`, `observe-views.ts:4083`).
- The F102-01 prior claim is not reproducible in current source.

## What was not verified

- No 365-day run, no dispatcher probe, no `bun test`, no check chain (not authorized / not run). Runtime is "not re-probed".
- Economic profitability of the strategy is not proven; no market-price walk or sale simulation was run.
- Exported JSON schema for `raise_transplants` (it declares no `inputSchema`; only runtime parsing was read).

## Search queries used

- `grep` over `src/farmbench/**/*.ts` for `transplantBonusPct|transplantHealthPct|advanceTransplantNight|transplantAlerts|useTransplantBatch|raiseTransplants|transplantWeatherFactor|transplantHealthPopulationFactor`.
- `grep` over `src/farmbench/tools/**/*.ts` for `raise_transplants|plant_transplants|useTransplantBatch|raiseTransplants`.
- `grep` for `zoneStandPlanterParity|applyReplantFieldCompletion`.
- `grep` for `export function establishmentBonusPct`.

## Evidence summary

| Claim | Class | Anchor |
| --- | --- | --- |
| Batch caps and id generation | source-verified | `transplants.ts:173-174, 297-311` |
| Hand-off consumes batch into work order | source-verified | `crop-animal-expansion.ts:915-976` |
| Health reaches population | source-verified | `crop-completion.ts:933`, `crop-zone-commit.ts:278` |
| Bonus masked by persisted 0 | source-verified | `crop-completion.ts:999`, `observe-views.ts:582`, `yield.ts:499-514` |
| Weather floor 0.9 | source-verified | `transplants.ts:342-351` |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
