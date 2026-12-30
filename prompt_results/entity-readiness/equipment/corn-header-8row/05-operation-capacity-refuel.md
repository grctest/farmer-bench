# 05 — Operation and capacity

## Scope

6.1 m cut × 8 kph ceiling; qualified operator + configured combine; queue with
an actionable activation path; one-hour header switch consumed; integer bushel
accounting; 56 lb/bu test weight where required; idempotent completion; rollback
on rejection.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Order needs operator + machine | `harvest_field` | `src/farmbench/tools/registry-work-order-harvest.ts`; `createOperationWorkOrder` | source-verified | Pass — `machine_id` + `operator` bind or order stays proposed/queued |
| Capacity ceiling | `harvest_field` | `src/farmbench/tools/registry-work-orders.ts` (`headerRow.working_width_m`, `working_speed_kph`) | source-verified; committed-artifact F-03 | Pass — 6.1 m / 8 kph rate; caller geometry echoed in `ignoredArgs` |
| Qualified resource binding | `activate_work_order` | `src/farmbench/tools/registry-work-order-activation.ts` | source-verified | Pass — grounded, out-of-service, undelivered, laid-up machines refused |
| Queue + activation path | scheduler | `src/farmbench/engine/scheduler/index.ts`, `scheduler/work-orders.ts` | source-verified | Pass — `queued`/`reserved` status with operator and machine claims; `activate_work_order` resumes |
| Switch hours consumed | scheduler | `machinery-configure.ts` / `registry-work-order-activation.ts` → `switchHoursPending`; `scheduler/index.ts` debits before field hours | source-verified; committed-artifact F-02 | Pass — one hour is debited before productive work |
| Tank / unloading respect | harvest | `grainTankCapacityBu`/`grainTankBu`; `unload_grain` | source-verified | Pass — combine tank is a persisted seam; `unload_grain` moves lots |
| Integer bushel accounting | harvest | `#harvestToInventory` (`Math.round`) | source-verified | Pass — integer quantity and integer `valueCents`; safe-integer guard |
| 56 lb/bu test weight | harvest grading | `harvestGradeForCrop` / `testWeightBand` | source-verified | Pass — realized test weight persisted and graded per crop |
| Idempotent completion | harvest completion | `applyCropWorkOrderCompletion` | source-verified | Pass — order status/progress prevents re-settlement; `combineLossApplied` once-key |
| Rejected order rollback | handler + dispatcher | `dispatcher.ts#invokeTool` (returns pre-state on error; `assertStateInvariants` post-invoke) | source-verified | Pass — rejected harvest returns unchanged state (committed-artifact F-05 negative) |

## Trace

A harvest order is planned at the catalog header's 6.1 m and 8 kph
(`planOperation` with `baseEfficiency: 0.8`). Activation binds a combine and
operator; the scheduler then consumes `switchHoursPending` from the field-hours
budget before productive progress, seeds the operator, applies weather slips,
`machineWorkRateFactor(condition)` and `workerSkillFactor` to the productive
hours, and advances the order. `harvest_field` checks
`field.trafficable`, crop maturity and window, and refuses with specific codes.
Completion produces integer quantity and value (`Math.round`) with the
realized test weight and grade. `harvestToInventory` enforces
`Math.isSafeInteger` on quantity and value, and the completion is idempotent on
order status. Rejected calls return the pre-state.

## Defects

- No new defect beyond CH-01 (a header can be bound from the catalog without
  an owned record, so capacity and a zero-wear "header" are available).
- The opening grain bin (1,000 bu) is smaller than a full 40-acre corn crop,
  so the `BIN_FULL` gate queues the harvest until the agent sells grain or
  builds storage (intended capacity gate, recorded for the operator).

## Runtime status

Not re-probed.
