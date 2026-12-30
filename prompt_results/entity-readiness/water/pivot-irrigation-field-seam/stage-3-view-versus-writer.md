# Stage 3 — View versus writer

Date 2026-12-29. Evidence class for this stage: **source-verified** (no runtime probe).

## Scope

`fieldWaterBudgetView` only reports limit, used and last event; only
`applyIrrigateCompletion` may write field water.

## Evidence matrix

| Item | Trace | Evidence |
|---|---|---|
| Public tool / action | `get_field_status` (field row `fieldWaterBudget`) | `tools/registry/observability.ts:511` (entry), `:675` (`fieldWaterBudget: fieldWaterBudgetView(state, field)`) |
| Registration / phase | `observe` domain, `*`, `readOnly` by name (`get_*`) | static registry introspection |
| View reader | `fieldWaterBudgetView(state, field)` returns `fieldId, rightsMl, usedMl, remainingMl, wellCapacityLpm, droughtAdjustedWellCapacityLpm, droughtSeverity, lastIrrigationDay/YearIndex, windowAdvice, winterisation, waterPriorityAdvisory` | `engine/water-rights.ts:2173-2257` |
| Read-write classification | pure projection; only reads `state.water.rights`, `state.water.wells`, `state.water.irrigationEvents`, `cropStand`; no spread/write to state | `water-rights.ts:2173-2257` |
| Writer | `applyIrrigateCompletion` | `water-rights.ts:1726`; sole completion caller `engine/crop-completion.ts:1775` |
| Writer mutation | writes `field.soil.waterMm`, `field.zones[].soilWaterMm`, `field.vriSettlement`, `water.rights[].usedMl`, `water.irrigationEvents`, `water.lastIrrigationYearIndex/Day`, `len(ledger)`, `finance.cashCents` | `water-rights.ts:1930-2048` |
| Other writers (non-irrigation) | rain (`agronomy-field-weather.ts:299/308`), drainage (`tile-drainage.ts`), soil seeding (`soil.ts:203`) | those files |
| Second irrigation writer | `applyZoneDECommit` `case 'irrigate_run'` writes `zoneSoils[zoneId].waterMm`/`saturation` with no water-right write | `engine/crop-zone-commit.ts:1948-1980`; `scheduler/index.ts` `deGated && deZoned` skip |
| Scheduler / Night caller | scheduler completion (`applyCropWorkOrderCompletion`) is the only `applyIrrigateCompletion` caller | `crop-completion.ts:1775` |
| Observation / alert | `fieldWaterBudget` on `get_field_status`; `waterService` on the observation; `WATER_CALLER_INPUT_IGNORED`, `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `NO_WATER_RIGHT` | `observe-alerts.ts:4258` / `:4326`; `water-rights.ts:2001-2030` |
| Ledger / NAV | settlement: `utilities` debit, `cash` credit (whole-field path only); NAV: `water.rights[] × 1,000 c/acre` | `water-rights.ts:2028`; `scoring.ts:417` |
| Exact symbols | `water-rights.ts#fieldWaterBudgetView`, `#waterPriorityAdvisory`, `#applyIrrigateCompletion`, `#failIrrigationOrder`; `crop-zone-commit.ts#applyZoneDECommit` | — |

## Trace

1. **Exposed.** `get_field_status` is the single read surface that publishes the budget; it is
   a `get_*` read tool, so the dispatcher's `isReadOnlyTool` classifies it read-only.
2. **Reachable.** No prerequisite; available in every phase.
3. **Executed.** `fieldWaterBudgetView` is a pure function: it filters `rights` by
   `permitId(field.id)` and `wells` by `wellId(field.id)`, sums `annualLimitMl`, sums `usedMl`,
   computes `remainingMl` via `remainingMlForRight`, picks the latest `irrigationEvents` entry by
   `cropDayOrdinal`, and adds `irrigationWindowAdvice`, `winterisationStatus` and
   `waterPriorityAdvisory`. It never mutates state; it returns a new object.
4. **View versus writer.** On the unzoned path the only irrigation writer is
   `applyIrrigateCompletion`, which updates the soil, the right usage, the event log and the
   ledger together. There is no second writer on that path.
   **Defect (SEAM-04):** `applyZoneDECommit` also writes irrigation water (to
   `zoneSoils[zoneId].waterMm`) for `irrigate_run`, without touching the right, the event log
   or the ledger. That is a second writer that violates "only `applyIrrigateCompletion` may
   write field water", and it leaves the budget view reporting `usedMl` unchanged after a real
   pass.
5. **Effective.** The view reads persisted truth, not caller labels, so a readout reconciles
   with the settlement once `applyIrrigateCompletion` ran. After a zoned pass the view reports
   the pre-pass usage (no irrigation occurred from the ledger's point of view).
6. **Observable and recoverable.** `nextRejectionCode` on the observation is a real 1 mm probe
   of `checkIrrigationFeasibility`, and `WATER_REJECTION_SENTENCES` maps every code to a
   sentence. The view itself exposes no `nextRejectionCode`, only the budget numbers.
7. **Settled and durable.** Both `usedMl` and `lastIrrigation*` come from persisted
   `water` state; the view survives phase and year boundaries. `remainingMl` does not include
   the drought cut (cross-ref IEW-01).

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass (view is pure and live) |
| Effective | Partial — a second (zoned) writer desynchronises the view |
| Observable | Pass |
| Settled & durable | Pass for the unzoned settlement |
| Repeatable & economical | Pass for the view |

**Stage verdict: partially functional** (SEAM-04).

