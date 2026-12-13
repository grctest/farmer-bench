# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

6.1 m at 8 kph sets a real harvest ceiling bounded by the combine tank, unloading and operator hours. A harvest order binds a qualified operator and configured combine, queues with an actionable activation path, consumes switch hours between the grain and corn headers, accounts whole bushels (56 lb/bu test weight where the crop requires it), completes idempotently and rolls back on rejection.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Capacity from header | `src/farmbench/tools/registry-work-orders.ts` 930-980: header row is capacity row (6.1 m, 8 kph); `planForZoneRequest` -> `areaRateAcH`; `src/farmbench/engine/physics.ts` 75-98 | source-verified |
| Caller geometry ignored | Same block; requested width/speed only used with no catalog row | source-verified |
| Operator qualification | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (certification, skill floor, specialty, shift cap) | source-verified |
| Binding | `activate_work_order` (registry-work-order-activation.ts) resolves machine/operator/header and stamps them; switch hours become `switchHoursPending` | source-verified |
| Queue + path | `activateWorkOrder` + `withActivationView` (`src/farmbench/tools/work-order-planning.ts`); `WORK_ORDER_REASSIGNED` notice | source-verified |
| Switch consumed | `scheduler/index.ts` 1084-1095 subtracts pending switch hours from field hours | source-verified |
| Whole bushels | `harvestToInventory` (`harvest.ts` 806+) rejects non-safe-integer quantity; `applyCombineLoss` floors kept bushels | source-verified |
| Test weight | `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` 2702+ reads the grain-handling profile per crop (sorghum clamped to its 56 lb/bu grade band; corn's 56 is an advisory reference), persisted on the lot | source-verified |
| Idempotent completion | Lot id `L-<order.id>`, `hasCombineLossApplied`, order-keyed completion, idempotent `commitZone` | source-verified |
| Rejection rollback | Every refusal branch returns the unchanged `state` (e.g. `COMBINE_SETTINGS_OUT_OF_BOUNDS`, `IMPLEMENT_INCOMPATIBLE`) | source-verified |

## Notes

- The combine's 350 bu tank and truck slots are the downstream constraints; the header sets the field rate.
- Partial unload splits one onboard lot (`GrainLotUnloadSplit`) so bushels cannot exist in both tank and bin.
- No runtime dispatch was probed.
