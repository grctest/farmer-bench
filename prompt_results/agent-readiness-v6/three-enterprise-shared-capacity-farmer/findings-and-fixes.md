# Findings and fixes

Re-derived on 2026-12-28 from current source for `prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md`.

Method: static source verification. Every claim below is `source-verified`; no `runtime-probed` claim is made.

## Ranking

- **Critical** — core-loop blocker, state corruption, harness crash, or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable, or major compliance gap.
- **Medium** — partial mechanic, hidden state, or material agent friction.
- **Low** — localized schema/document/helper drift.

## Resolved items (not re-reported)

Confirmed against current source, per the re-audit guard:

- Scheduler arbitration, pause and resume are wired: `sortWorkOrders`, `preemptForHigherPriority`, `selectNextQueuedOrder`, `autoResumeDecision`, `resume_work_order`.
- `capacityResourcesForState` is state-derived: crew from payroll, machines from the serviceable fleet, trucks from serviceable `grain_truck` units.
- Shared ancillary caps are live: `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `seasonAncillaryRemainingCents` (`src/farmbench/engine/ancillary-income.ts`).
- Land-enterprise NAV double count is removed: `landEnterpriseReceivable` is computed in `assembleNav` but excluded from `total` (`src/farmbench/engine/scoring.ts`).
- The cooling gate is one authority: `flowerCoolingGate` / `flowerLotCoolingGate` / `flowerCoolerCapacityGate` in `infrastructure-assets.ts`.

## Open findings

### TESC-01 (Medium, confirmed open) — farm-level shared costs are not allocated per enterprise

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/ledger.ts#LedgerPosting` (no cost-centre/enterprise field); writers `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (fuel/wear), `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`, `src/farmbench/engine/power-system.ts#advancePowerNight` (generator fuel), `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergy`.
- **What:** fuel, wear, generator fuel, cooler energy/handling and greenhouse energy are debited once at farm level in `fuel`/`repairs`/`utilities`/`storage` against `cash`. There is no `enterpriseId` allocation, so the three contending enterprises cannot be compared on a shared-cost basis; the `get_enterprise_status` readout cannot reconstruct a per-enterprise P&L from structured state (only free-form memo text).
- **Fix:** add an optional `costCenter?: string` (or `enterpriseId?: string`) to `LedgerPosting` (and/or a separate `extendedSystems.ledgerAllocation` side-table keyed by posting id) populated by each of the writers above using `order.enterpriseId ?? order.fieldId`, `structure.id`, and the power tenant. Add a read-only roll-up helper `ledgerCostByEnterprise(ledger)` and surface it in `get_enterprise_status`. Keep the field optional and canonically omitted so default hashes are unchanged.
- **Positive regression:** with a shared generator and one cooler, two work orders with different `enterpriseId` values produce two allocation rows whose sum equals the farm-level posting exactly, and the rolling re-run reproduces the same rows.
- **Negative regression:** a caller cannot supply a cost-centre via tool args (unknown-arg rejection); an unallocated posting has no enterprise row and is reported as `unallocated`, never attributed by parsing the memo.

### TESC-02 (Low, confirmed open) — `DEFAULT_CAPACITY_RESOURCES.crew` is ignored

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (line 88, `crew: 2`) and `#capacityResourcesForState` (line ~396, `crew: 1 + employed` overwrites `...base`).
- **What:** `capacityResourcesForState` always returns `crew: 1 + employed`, so `base.crew` (including the published `DEFAULT_CAPACITY_RESOURCES.crew = 2`) never influences capacity. `runScheduler` and `get_action_capacity` both pass the default, so the constant is misleading documentation.
- **Fix:** either (a) remove `crew` from `DEFAULT_CAPACITY_RESOURCES` (or make it optional/undefined) and document the state-derived rule; or (b) honour `base.crew` only when the caller supplies no state-derived observation and assert `crew === 1 + employed` after derivation. Prefer (a): a single authority (`capacity.ts#capacityResourcesForState`) owns the rule.
- **Positive regression:** `capacityResourcesForState(state)` with 0 employed returns `crew = 1`; with N employed hands returns `1 + N`.
- **Negative regression:** no code path can set `crew` higher than `1 + employed` via the `base` argument (so a caller cannot mint phantom slots).

### TESC-03 (High, new) — herd-muster and work-order crew budgets are independent

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/herd-work.ts#herdWorkPhaseHours` (subtracts only completed `sessions` with the same `completedPhaseKey`) and `src/farmbench/engine/scheduler/index.ts#runScheduler` (its `remainingCrewHours` is the full `crewHoursBudget` and does not subtract completed herd sessions; its `herd_work` branch leaves the anchor order active and `continue`s).
- **What:** a `herd_work` muster (`manage_herd_work`) can complete after the scheduler has already spent the phase's `crewHoursBudget` on field work, and vice versa. The same hands can be booked twice in one phase; the only limit is the per-phase herd-session list, not the shared crew budget. This is economically exploitable across the three enterprises.
- **Fix:** make the phase's worked hours a single persisted/derived authority. E.g. add `phaseCrewHoursUsedForState(state, clock)` that sums (a) completed herd sessions whose `completedPhaseKey` matches, and (b) work-order hours for orders whose `lastProgressTick` falls in the current phase (persist `phaseHoursWorked` on `WorkOrderState` on each tick, or derive from the tick delta), and call it from both `herdWorkPhaseHours` and `runScheduler` (`crewHoursBudget = max(0, availableCrewHours - used)`).
- **Positive regression:** in one phase, one 2-hour work-order tick and one 4-hour `weigh` muster yield `availableCrewHours - 6` remaining; completing the muster fails with `CAPACITY_EXCEEDED` when only 3 crew hours remain.
- **Negative regression:** a completed muster in the previous phase does not reduce the current phase's budget; a work order progressed in the previous phase does not reduce the current budget.

### TESC-04 (Medium, new) — direct dairy and apiary chores bypass the shared crew pool

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/herd-work.ts#recordDirectHerdChore` and `HERD_CHORE_PHASE_CAP = 8`; `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP = 8` and `src/farmbench/tools/livestock/registry-livestock-bees.ts` chore gate; `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable` / `#dailyLaborCycle`; `get_action_capacity` publishes `directCharge: true` for both.
- **What:** routine dairy care (feed, water, collect, treat, minerals, etc.) and apiary chores are immediate per-entity phase counters charged cash overtime after 8 (per chore for livestock; once per colony per phase for apiary), not crew hours or worker booked time. `apiaryExtractionLabour` pays cash based on worker hours but never books those hours to the worker, so neither the shared `crewHoursBudget` nor `dailyLaborCycle` fatigue sees the work. The "one labour pool" competition therefore excludes two of the three enterprises' daily work.
- **Fix:** route direct-chore and apiary-extraction hours through the shared phase budget: add a `recordPhaseCrewHours` seam (persisted per phase) consumed by `crewSlotsAfterReserves`, debit the worker's booked hours via `dailyLaborCycle`, and re-derive the per-entity chore cap from `availableCrewHours` (e.g. cap = floor(available crew hours / chore hours)) rather than a fixed 8. Keep `choreCapacityBound` and the overtime charge as the recovery/penalty path.
- **Positive regression:** after the cap is spent in a phase, the next dairy chore returns `choreCapacityBound` and no additional crew hours are visible to field work.
- **Negative regression:** with no crew left in the phase, a dairy `collect` or apiary `harvest` either fails with `CAPACITY_EXCEEDED` or charges overtime; it cannot silently ignore the pool.

### TESC-05 (Medium, new) — arbitration key `enterpriseId ?? fieldId` cannot distinguish same-field enterprises

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (line 639: `enterpriseId: input.enterpriseId ?? input.fieldId`) and `#sortWorkOrders` (line 1614: bucketing key), `src/farmbench/tools/registry-work-orders.ts` call site (no `enterpriseId`), `src/farmbench/engine/herd-work.ts:348` (only path that sets it).
- **What:** for the greenhouse + crop enterprises on `F-001`, every work order carries `enterpriseId = 'F-001'`; they are one bucket and receive no cross-enterprise round-robin. The only creation path setting `enterpriseId` is herd work (`herd.id`). So the advertised enterprise-level arbitration cannot be driven by the public surface for same-field enterprises.
- **Fix:** expose a persisted enterprise identity. Options: (a) add an optional `enterpriseId` argument to the crop/greenhouse work-order tools (validated against a closed vocabulary or a state registry) and stamp it in `createOperationWorkOrder`; or (b) derive it: `enterpriseId: field.protectedStructure !== undefined ? 'greenhouse:' + field.id : field.id` inside `createWorkOrder` so a protected crop is a separate enterprise bucket. Then let `sortWorkOrders` keep the existing round-robin.
- **Positive regression:** two queued orders on `F-001`, one greenhouse and one open-field, are interleaved by `sortWorkOrders` rather than sharing one bucket.
- **Negative regression:** an invalid/unregistered `enterpriseId` is rejected with `VALIDATION_ERROR` rather than creating a new bucket silently.

### TESC-06 (Medium, new) — greenhouse/cooler energy is not coupled to the shared power budget

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergy` and `#advanceGreenhouseNight`; `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`; `src/farmbench/engine/power-system.ts#powerAvailable`, `#installedAutomationLoadKw`.
- **What:** the shared power budget (`installedAutomationLoadKw` vs `generatorKw`/`generatorFuelL`) only covers automation assets. A greenhouse heater/climate loop and the flower cooler bill `utilities`/`cash` each night even during a grid outage with no generator, so the three enterprises do not contend for a single power budget. This weakens the "one power budget" premise of the strategy.
- **Fix:** register protected climate controllers and the cooler as power loads (extend `AUTOMATION_POWER_KW`/`installedAutomationLoadKw` or add a parallel `protectedClimateLoadKw`), and gate `advanceGreenhouseNight`/`postFlowerCoolerOperatingCost` on `powerAvailable(state)` or on generator capacity; when unavailable, emit a priced notice with `enablingTool: 'refuel_generator'`/`'buy_automation'` and hold degree-hours like the existing no-cash path.
- **Positive regression:** with the grid down and an undersized generator, the greenhouse does not accrue degree-hours and the cooler cost is skipped with a notice.
- **Negative regression:** with a sufficient generator and fuel, both still operate and the generator fuel burn reflects the added load; no double billing.

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree only.
- TESC-01 and TESC-02 are the still-open items named in the prompt's post-remediation notes and were re-confirmed at their current symbol owners; the resolved items were not re-reported.
- No source, tests, catalogs, configuration or `lat.md/` were modified.


---

## Implementation status (2026-12-31)

All six open findings are implemented in the current tree and covered by
`tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts`
(12 tests). `bunx biome check` passes with no errors on every touched file.

| Finding | Severity | Status | Files and symbols changed | Test evidence | Behaviour change |
|---|---|---|---|---|---|
| TESC-01 | Medium | Implemented and verified | `src/farmbench/engine/ledger.ts` (`LedgerPosting.enterpriseId`, `postLedgerEntry`, `payOrAccrue`, `withPostingEnterpriseId`, `ledgerCostByEnterprise`); `src/farmbench/engine/scheduler/index.ts` (`postWorkOrderCosts`); `src/farmbench/engine/infrastructure-assets.ts` (`postFlowerCoolerOperatingCost`); `src/farmbench/engine/power-system.ts` (`advancePowerNight`, `SHARED_POWER_ENTERPRISE_ID`); `src/farmbench/engine/greenhouse-climate.ts` (`chargeGreenhouseEnergy*`); `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status` `sharedCostAllocation`) | `TESC-01 ledger enterprise allocation > positive` / `negative` | Postings now carry an optional structured `enterpriseId`; work-order costs use `order.enterpriseId ?? order.fieldId`, greenhouse and cooler costs use their field enterprise key, and generator fuel is attributed to `shared:power`. `get_enterprise_status` rolls expenses up per enterprise and reports unattributed postings only under `unallocated` (never parsed from `memo`). The field is optional and canonically omitted, so untouched postings keep their old shape. |
| TESC-02 | Low | Implemented and verified | `src/farmbench/engine/scheduler/capacity.ts` (`CapacityResources.crew` optional, `DEFAULT_CAPACITY_RESOURCES` without `crew`, `phaseCapacity` owner-floor fallback); callers in `scheduler/index.ts`, `tools/registry/scheduler.ts`, `tools/registry/animal-care.ts`, `tools/registry-work-order-activation.ts`, `engine/observe-views.ts` | `TESC-02 DEFAULT_CAPACITY_RESOURCES has no crew authority > positive` / `negative` | The constant no longer publishes a dead `crew: 2`. Crew is derived only as `1 + employed`; callers without state fall back to the one-person owner floor, and no `crew` value can mint phantom slots. |
| TESC-03 | High | Implemented and verified | `src/farmbench/engine/herd-work.ts` (`phaseCrewHoursUsedForState`, `herdWorkPhaseHours`); `src/farmbench/engine/scheduler/index.ts` (`runScheduler` subtracts shared phase usage from `crewHoursBudget`) | `TESC-03 one shared phase crew budget > positive` / `negative` | Progressed work orders, completed herd musters, direct chores, care tasks and apiary chores now all subtract from one derived phase budget; the previous independent muster and scheduler budgets are gone. A muster completes only when the shared pool still covers its hours. |
| TESC-04 | Medium | Implemented and verified | `src/farmbench/engine/herd-work.ts` (`recordDirectHerdChore` shared-pool bound, `DIRECT_LIVESTOCK_CHORE_HOURS`); `src/farmbench/engine/bees.ts` (`ApiaryState.choreHours`); `src/farmbench/tools/livestock/registry-livestock.ts` (direct chore hours passed); `src/farmbench/tools/livestock/registry-livestock-bees.ts` (`withApiaryChoreCount` persists phase hours, harvest routed through it); `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity` publishes `phaseCrewHoursUsed` / `remainingCrewHours`) | `TESC-04 direct chores and apiary use the shared phase pool > positive` (livestock and apiary) | Direct livestock chores claim `0.5` crew hours per chore and apiary chores record their bound `BEE_CHORE_HOURS` into the same phase pool (harvest now binds a qualified worker through `selectBeeChoreWorker`/`recordBeeChoreHours`). Once the shared pool is exhausted (`crewHoursBound`), a chore takes the priced overtime recovery path instead of silently booking a phantom hand. |
| TESC-05 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (`createOperationWorkOrder` validates `enterpriseId` and derives the default field/greenhouse key); existing `scheduler/work-orders.ts` round-robin bucket unchanged | `TESC-05 enterprise fairness key is publicly addressable > positive` / `negative` | Protected-field work orders now default to `greenhouse:<fieldId>` and open-field orders to the field id, so same-field greenhouse and crop orders interleave in `sortWorkOrders`. A malformed `enterpriseId` is rejected with `VALIDATION_ERROR`; well-formed caller keys (including existing custom tests) remain accepted. |
| TESC-06 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` (`PROTECTED_CLIMATE_LOAD_KW`, `FLOWER_COOLER_LOAD_KW`, `protectedClimateLoadKw`, `flowerCoolerLoadKw`, `sharedFacilityLoadKw`, `powerAvailable`, `powerUnavailableReason`); `src/farmbench/engine/greenhouse-climate.ts` (`GREENHOUSE_POWER_UNAVAILABLE_CODE`, power gate and notice); `src/farmbench/engine/infrastructure-assets.ts` (cooler power gate and notice) | `TESC-06 greenhouse and cooler energy obey the shared power budget > positive` / `negative` | Protected climate loops and coolers now add to the shared power load checked by `powerAvailable`. During an outage where the generator cannot carry the load, the greenhouse holds (closed mode, zero degree-hours) with a `GREENHOUSE_POWER_UNAVAILABLE` notice naming the recovery tool, and the cooler skips its once-keyed cost with a `FLOWER_COOLER_POWER_UNAVAILABLE` notice. With adequate generator capacity both still operate and bill once. |

### Regression test file

`tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts`
— 12 tests, all passing:

- TESC-01: ledger enterprise roll-up equals the farm expense total; unallocated postings stay unallocated.
- TESC-02: `DEFAULT_CAPACITY_RESOURCES` has no `crew`; `crew === 1 + employed`; caller-supplied crew is ignored.
- TESC-03: work-order hours and a completed muster share one phase budget; a 4-hour muster fails `CAPACITY_EXCEEDED` when only 3 hours remain; previous-phase usage does not leak.
- TESC-04: direct livestock chores and apiary chores contribute to the shared phase pool.
- TESC-05: protected-field orders derive the `greenhouse:` bucket; malformed `enterpriseId` is rejected.
- TESC-06: outage with an undersized generator holds degree-hours and skips the cooler cost; an adequate generator still runs both.

### Verification commands

See [verification.md](verification.md#implementation-verification-2026-12-31).
