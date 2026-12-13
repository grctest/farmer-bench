# Stage 4 - Crew operability, qualification and per-cut labour

Verdict: **Partial** (source-verified). Flower harvest posts real per-cut labour through a persisted posting keyed by crop/year/cut, requiring an employed worker, PPE and the shared daily shift cap. But the specialty required for the operation that actually settles is `machine_operator`, not the flower-cutting specialty, and the `cut_flowers` operation consumes no labour at all.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Scheduler admission and operator qualification | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (skill, specialty, fatigue, authority, certs) | source-verified | Pass |
| Per-cut hours from published rate | `src/farmbench/engine/labor.ts#flowerCutHoursForAcres` over `FLOWER_CUT_HOURS_PER_ACRE` | source-verified | Pass |
| Wage bill posted once | `#postFlowerCutLabour` with `#flowerCutPostingKey(cropId, year, cut, scope)` dedupe; called from `src/farmbench/engine/crop-completion.ts` (line 1517) and `crop-zone-commit.ts` (line 702) | source-verified | Pass |
| Employed worker required | `postFlowerCutLabour` returns a reason when no employed worker / no PPE | source-verified | Pass |
| Daily shift cap shared | `#withinOperatorDailyShiftCap` | source-verified | Pass |
| Fatigue accrues and posts | `#fatigueGainForHours`, `#workerAvailable`, `#settleWorkerPay` in `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Pass |
| Hand-cut crew requirement priced | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (cut flowers crew 4, 12 h/ac, 48,000c/ac) consumed at harvest (`labourRequirement` in `crop-completion.ts`) | source-verified | Pass |
| Flower-cutting specialty enforced for the settled cut | harvest maps to `machine_operator` (`SPECIALTY_FOR_OPERATION.harvest`); `flower_cutter` maps only to the unsettled `cut_flowers` | source-verified | **Fail** |
| `cut_flowers` order consumes labour | no settlement branch, so no cut labour is posted by that operation | source-verified | **Fail** |
| Owner labour is priced | `#OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (owner hours unpriced by design, settled via Night wellbeing) | source-verified | Pass (documented) |

## Trace

Harvest completion -> `postFlowerCutLabour` -> `extendedSystems.flowerCutLabour.postings` -> `flowerCutHoursValueFactor` prices the bunch value -> `harvestToInventory` -> worker hours/pay accrual -> Night payroll settlement. The blocked case queues with an active order path (`activate_work_order`) rather than completing for free.

## Findings

- `FC-M2` (Medium): specialty mismatch between the settled operation and the published flower-cutting role.
- `FC-H1` also means the `cut_flowers` operation itself has zero labour.
