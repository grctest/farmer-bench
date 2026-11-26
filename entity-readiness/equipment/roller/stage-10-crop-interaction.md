# Stage 10 — Interaction with the crop and enterprise served

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

A completed `roll` work order reaches `applyFieldOperationCompletion`, mutates residue, roll dates, yield potential and establishment bonus, and persists across ticks. However, it does **not** move crusting/emergence state, and the `establishmentBonusPct` it writes is not consumed at plant settlement (`rollInWindow: false`, prior bonus read from `transplantBonusPct`). Out-of-window rolls are silent no-ops beyond residue haircut.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| `roll` completion handler is live in scheduler | source-verified | `src/farmbench/engine/scheduler/index.ts:1611-1629` | Executed |
| Residue ×0.9, roll dates, yield ×1.025/×0.97, establishmentBonusPct | source-verified | `src/farmbench/engine/crop-operations.ts:1216-1276` | Effective |
| Crusting state NOT moved by roll | source-verified | `crop-operations.ts:1246-1275`; `src/farmbench/engine/agronomy.ts:1258`; `src/farmbench/engine/crop-zones.ts:1284-1291` | Effective (R-04) |
| Plant settlement hard-codes `rollInWindow: false`, reads `transplantBonusPct` | source-verified | `src/farmbench/engine/crop-completion.ts:570-574,732` | Effective (R-04) |
| `ROLL_BONUS_LEG` exists as helper logic | source-verified | `src/farmbench/engine/yield.ts:440-468` | Effective (R-04) |
| `ROLL_WINDOW_DAYS = 5`; out-of-window silently no-op | source-verified | `src/farmbench/engine/timing-curves.ts:837`; `crop-operations.ts:1224-1246` | Observable (R-12) |
| Observation reports before/after crust risk | partial | `src/farmbench/tools/registry/observability.ts:1325-1350`; `crop-completion.ts:1216-1219` | Observable (R-04) |
| Rolled field persists through `runTick` | source-verified | `src/farmbench/engine/tick.ts:63-92`; `crop-operations.ts:1246-1275` | Settled |

## Full trace

- **Public tool / action + exact schema:** `start_work_order({operation:'roll', fieldId, acres, ...})` and `activate_work_order` (generated schemas); `get_field_status` and `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:777,1305`) for before/after crust risk.
- **Registration / availability predicate:** `start_work_order` `src/farmbench/tools/registry/scheduler.ts:269-287`; no availability predicate; phase `M/A/E`.
- **Handler:** `createOperationWorkOrder` `src/farmbench/tools/registry-work-orders.ts:184`; `applyFieldOperationCompletion` `crop-operations.ts`; `applyCropWorkOrderCompletion` `crop-completion.ts`.
- **Engine mutation:** `residueKgHa × 0.9`, `lastRollYearIndex/lastRollDay`, `yieldPotentialPerAcre × (earnsBonus ? 1.025 : 0.97)`, `establishmentBonusPct` clamp to 0.05 `crop-operations.ts:1246-1275`; night crust accumulation writes `stand.crustRain48hMm`/`crustLossPct` `agronomy.ts:1258`.
- **Scheduler / Night caller:** `createSchedulerSystem.run` applies completion only on `status === 'complete'` `scheduler/index.ts:1611-1629`; zoned roll is committed via `isZoneCommittableOp` / `applyZoneCompletion` `scheduler/index.ts:621-665`.
- **Persisted state + invariants:** `field.lastRollYearIndex/lastRollDay`, `field.establishmentBonusPct`, `field.residueKgHa`, `cropStand.yieldPotentialPerAcre`; `invariants-foundation.ts:90-93` validates the optional roll dates and bonus range.
- **Observation / alert:** `get_field_status` exposes `crustLossPct` `observability.ts:295`; `get_replant_advice` computes `crustLossPct` `observability.ts:1325-1350`; crust alert `src/farmbench/engine/observe-alerts.ts:844-849`.
- **Ledger / NAV settlement:** rolling has no direct cash entry; the yield-potential change flows into harvest settlement and growing-crop NAV via `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (NAV authority documented in `lat.md/scoring.md`).
- **Exact source symbols:** `applyFieldOperationCompletion` `crop-operations.ts` (roll branch at `:1216`); `applyCropWorkOrderCompletion` `crop-completion.ts`; `crustingEmergenceLossFraction` `timing-curves.ts:363`; `crustingStandFactor` `timing-curves.ts:194`; `establishmentBonusPct` `yield.ts:453`; `ROLL_WINDOW_DAYS` `timing-curves.ts:837`.

## Result

Rolling changes persisted crop state, but the advertised crust/seed-to-soil mechanism is a yield multiplier with an orphaned establishment bonus (R-04 High). Out-of-window passes are silent (R-12 Medium).
