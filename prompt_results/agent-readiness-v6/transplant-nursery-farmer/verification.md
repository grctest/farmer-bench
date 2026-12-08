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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed):

- **F102-N1 (Confirmed, Medium)** - `crop-completion.ts:999` still nullish-coalesces `establishmentBonusPct ?? transplantBonusPct ?? 0`, and `:1233` still persists `establishmentBonusPct: 0` at harvest; the readout mirrors it at `observe-views.ts:582`. A second-cycle transplant premium is still masked.
- **F102-L1 (Confirmed, Low)** - `transplants.ts:342-351` still floors the weather factor at 0.9; weather cannot kill a batch.
- **F102-L2 (Confirmed, Low)** - expired alert still points at `raise_transplants` (`transplants.ts:504-525`) while `raiseTransplants` prunes expired batches (`:263-266`).
- **F102-L3 (Confirmed, Low)** - `advanceTransplantNight` still returns batches unchanged when the nursery has no `greenhouseClimate` (`transplants.ts:443-446`).
- **F102-01 prior High (Confirmed resolved)** - `healthPct` exists (`transplants.ts:82`), the health factor reaches stand population in both paths (`crop-completion.ts:922-934`, `crop-zone-commit.ts:270-279`), and 0 health yields factor 0 (`:214-220`).
- **NEW-01 (New, Medium)** - zone settlement reads the transplant bonus as a percentage (`crop-zone-commit.ts:280-287`) while the handler stores a fraction (`crop-animal-expansion.ts:1009-1012`; unit set at `transplants.ts:402-409`, bounded `0..0.05` at `invariants-foundation.ts:95-98`), so the zone-path premium is applied at 1/100 strength.

What could not be re-verified: any runtime behaviour (no dispatcher probe, `bun test`, check chain, model provider or lat CLI), the 365-day economics, and the exported schema of `raise_transplants`.

Queries used in this pass: `establishmentBonusPct|transplantBonusPct|transplantHealth` over `src/farmbench/**/*.ts`; `restoreTransplantBatchAfterAbandonedPlanting|clearTransplantFieldMarkers`; `advanceTransplantNight|transplantAlerts`; `transplantHealthFactor` in `crop-zone-commit.ts`.

Evidence-class summary: every enhancement claim is **source-verified** (file:line); none is committed-artifact, runtime-probed or historical. Runtime remains "not re-probed".
