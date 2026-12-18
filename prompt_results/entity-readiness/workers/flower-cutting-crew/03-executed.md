# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Work-order handler runs and completes | `applyCropWorkOrderCompletion` is called from the scheduler (`scheduler/index.ts:2689`) and from coop/contractor completion paths; flower harvest settlement is in `crop-completion.ts#applyFlowerHarvestCompletion` (`:1440-1735`) | source-verified |
| Cut labour posted idempotently | `postFlowerCutLabour` de-dupes on `flowerCutPostingKey(cropId, yearIndex, cut, scope)` (`labor.ts:217-234,269-276`); field scope appended by the whole-field caller (`crop-completion.ts:1497-1504`) and `field:zone` by the zoned caller (`crop-zone-commit.ts:698-716`) | source-verified |
| Per-cut hours actually booked | `flowerCutHoursForAcres` → `updateWorkerDay(hoursWorked)` → `recordOperatorHoursWorked` (`labor.ts:296-329`); Night `dailyLaborCycle` also charges `flowerCutBookedHours` per active flower `harvest_crop` order (`labor-system.ts:599-613,771-777`) | source-verified |
| Refusal blocks the cut | If no posting and no owner fallback, completion returns a notice and mints no lot (`crop-completion.ts:1505-1541`) — FCC-03 addressed | source-verified |
| Dispatcher plumbing is live | `invokeToolCore` → `TOOL_REGISTRY`; `assertStateInvariants` after commit (`runner/dispatcher.ts:1620`); alias normalization `normalizeToolArgKeys` in `registry-types.ts` | source-verified |
| Synchronous cut has no safety roll | `postFlowerCutLabour` and `applyFlowerHarvestCompletion` call no `heatInjuryFactor` / `safetyIncidentRate`; those run only in the Night injury hook (`labor-system.ts:816-837`) — FCC-04 | source-verified |
| Restriction at posting is partial | Checks `worker.employed`, `flowerCutPPEStocked`, hours>0, `withinOperatorDailyShiftCap`; **no** `workerAvailable`, specialty or skill check (`labor.ts:280-318`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field` (proposal), `activate_work_order` (binding), `end_phase`/Night tick (completion), all through `invokeToolCore`.
- **Registration and availability predicate:** flower stand ready gate (`flowerStandHarvestReady`), cooler gate (`flowerCoolingGate`), hand-harvest crew window (`handHarvestCrewCovers`), each returning an actionable enabling tool.
- **Handler:** `createHarvestWorkOrder` → `maybeActivateCropWorkOrder` → scheduler `runScheduler` → `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion`.
- **Engine mutation:** worker fatigue/pay/daily-hours seam, `flowerCutLabour.postings`, field stand reset/final-cut history, harvest summary, inventory bunch lot, ledger debit/credit.
- **Scheduler/Night caller:** `createSchedulerSystem` (`scheduler/index.ts`), `createLaborSystem` (`labor-system.ts#dailyLaborCycle`, `#runNightDomainPasses`), `runTick` (`tick.ts:83`).
- **Persisted state and invariants:** `assertStateInvariants` runs at every phase boundary and after dispatch (`tick.ts:117`, `dispatcher.ts:1620`); the `flowerCutLabour` seam has an entry-by-entry invariant (see stage 6).
- **Observation/alert:** refusals emit `NOTICE-*` rows with `code` and `enablingTool` (`crop-completion.ts:1521-1540`); cooler refusal emits `COOLING_REQUIRED` (`:1459-1491`).
- **Ledger/NAV settlement:** stage 6.
- **Exact source symbol / class:** `crop-completion.ts#applyFlowerHarvestCompletion`, `labor.ts#postFlowerCutLabour`, `labor-system.ts#dailyLaborCycle`, `scheduler/index.ts#runScheduler` — **source-verified**.

## Assessment

**Partial.** The work order completes, the cut is booked with real hours and a keyed posting, and a refusal blocks the lot. But the binding uses the wrong specialty (FLC-01), the posting itself is specialty/skill/availability-blind (FLC-02), and the cut carries no synchronous heat/injury roll (FLC-03). No runtime probe was performed.
