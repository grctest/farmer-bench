# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

With 6.1 m cut width and an 8 kph rating the header sets a real harvest ceiling that the combine tank, unloading and operator hours must respect. A harvest work order binds a qualified operator and configured combine, queues with an actionable activation path when a resource is busy, consumes switch hours, accounts whole bushels, completes idempotently and rolls back a rejected order.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Capacity from header | `src/farmbench/tools/registry-work-orders.ts` 930-980: `headerRow` is the capacity row; `implementWidthM` 6.1 and `speedKmh` 8 from catalog; `planForZoneRequest` -> `areaRateAcH`; `src/farmbench/engine/physics.ts` 75-98 converts area/time to hours | source-verified |
| Caller geometry ignored | Same block: `requestedWidth`/`requestedSpeed` only used when no catalog row exists; test F-03 covers the negative | source-verified |
| Operator qualification | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (certification, skill floor, specialty, shift cap) | source-verified |
| Binding | `activate_work_order` (registry-work-order-activation.ts) resolves machine/operator/header, stamps the combine and order, and charges `switchHoursPending` | source-verified |
| Queue + activation path | `activateWorkOrder` keeps a proposal with `enablingTool` via `withActivationView` (`src/farmbench/tools/work-order-planning.ts`); `WORK_ORDER_REASSIGNED` notice when a delegated hand is unavailable | source-verified |
| Switch consumption | `scheduler/index.ts` 1084-1095 debits pending switch hours from field hours before productive work | source-verified |
| Whole bushels | `harvestToInventory` (`harvest.ts` 806+) rejects non-safe-integer quantity; `applyCombineLoss` floors kept quantity | source-verified |
| Idempotent completion | harvest lot id `L-<order.id>`; `hasCombineLossApplied` stamp; work-order completion keyed by order id; `commitZone` idempotent (`scheduler.md#Coverage and zones`) | source-verified |
| Rejected order rolls back | create/activate tools return the unchanged `state` on every refusal branch (e.g. `COMBINE_SETTINGS_OUT_OF_BOUNDS`, `IMPLEMENT_INCOMPATIBLE`) | source-verified |

## Notes

- The combine's 350 bu tank and grain-truck slot bound the pass independently of the header; the header is the field-rate ceiling.
- Partial unload splits one onboard lot so the bin and tank cannot both hold the same bushels (`GrainLotUnloadSplit` in `machinery.ts`).
- No runtime dispatch was probed; all claims above are source-level.
