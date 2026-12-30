# Stage 7 — Observation and alerts

Question: do `get_machinery_status`, configure status and `buildObservation`
disclose `skid_loader_forks`'s condition, hours, attachment state, service due
and next enabling tool?

## Verdict gate

**Partially functional** (source-verified): `get_machinery_status` is rich;
`buildObservation` omits hours, attachment state and service due, and the
enabling tool is only conditional on grounding/out-of-service.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| `get_machinery_status` fields | per machine: `condition`, `engineHours`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `outOfService`, `grounded`, `delivered`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `fuelTankL`, `fuelCapacityL`, `inFuelRegime`, `coldStartRiskPct`, `leased`, `leaseRemainingDays`, `laidUp`, `layUpYearIndex`, `mudWorkHours`, `weatherWearDeltaPct`, `attachmentId`, `headerId`, `configure`, `installedOptions`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents` | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`) | source-verified |
| Catalog readout | `equipmentCatalog` lists the forks row (price, lead, width, capabilities) separately from the loader | same handler | source-verified |
| Next enabling tool (status) | Status handler publishes `setupHint` only for fuel-less machines; no explicit next enabling tool for service-due/grounded/laid-up (clients infer from booleans) | same handler | source-verified |
| Configure status | `configure_machine` result reports `attachmentId`, `attachChanged`, `switchHours`, `switchKm`, `preworkQuote`, and `loaderMisuse` when a misuse override is accepted | `machinery-configure.ts#configure_machine` | source-verified |
| `buildObservation` machines | `infrastructure.machines[]` publishes `machineId`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `condition`, `grounded`, `available`, `layUpStructureId`, `readyTick`, and `enablingTool: 'repair_machine'` only when out-of-service or condition < 40 | `src/farmbench/engine/observe-views.ts#projectInfrastructureView`; `observe.ts` (`infrastructure` type) | source-verified |
| `buildObservation` fuel | `fuel.machines[]` publishes per-tank `fuelL`, `reserveL`, `usableFuelL`, `lowReserve`, `alertCode` | `observe.ts` (fuel block) | source-verified |
| `buildObservation` asset watch | `infrastructure.assetWatch` derived from persisted condition, work-order pauses, water/power seams | `observe.ts`; `projectAssetWatch` | source-verified |
| Alerts — cold start | `coldStartRiskPct >= 25` → `machine:cold_start:<id>` with `enablingTool: 'refuel'` | `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Alerts — laid up | `laidUp` → `machine:laid_up:<id>` with `enablingTool: 'unlay_machine'` | `observe-alerts.ts` | source-verified |
| Alerts — mud | `mudWorkHours >= 2` → `machine:mud:<id>` with `enablingTool: 'get_field_status'` | `observe-alerts.ts` | source-verified |
| Alerts — condition service | `condition < 70` and not out-of-service → `machine:condition_service:<id>` (high below 50), enabling service/repair | `observe-alerts.ts` | source-verified |
| Deadline — service due | `machineServiceOverdue` → deadline `shop:due_service:<id>` with `enablingTool: 'schedule_maintenance'` | `observe-alerts.ts` (deadlines) | source-verified |
| Registration / availability | `get_machinery_status` phase `*`; observation is rendered on every state read via `buildObservation` | `registry.ts`; `observe.ts` | source-verified |
| Evidence class | source-verified for all rows | — | — |

## Complete trace

- **Public tools**: `get_machinery_status`, `configure_machine`,
  `get_observation`/`get_farm_status` (whatever emits `buildObservation`),
  `get_field_status`.
- **Registration / availability**: phase `*` vs `M/A/E`; no state predicates.
- **Handler**: status handler reads `state.machinery.machines` + catalog;
  observation `projectInfrastructureView` reads same; alerts read same.
- **Engine mutation**: none (reads).
- **Scheduler / Night caller**: `applyFuelColdNotice`,
  `applyFuelReserveNotices`, `applyCalibrationConsequences` publish notices.
- **Persisted state / invariants**: all reads derive from persisted machine
  fields; no caller labels.
- **Observation / alert**: see matrix.
- **Ledger / NAV**: no posting.
- **Evidence class**: source-verified.

## Gaps recorded

- `F-SLF-03` (Medium): `buildObservation` does not disclose `engineHours`,
  `hoursUntilService`, `attachmentId`/`configure`, or a next enabling tool for
  service-due/laid-up/unfueled machines. Those live only in
  `get_machinery_status`; an agent that only reads the standard observation
  cannot see attachment state or the service clock.
- The status handler's `setupHint` is only populated for machines without a
  fuel tank; the forks has a phantom tank (`F-SLF-04`), so `setupHint` is null
  even though the catalog is tankless.
