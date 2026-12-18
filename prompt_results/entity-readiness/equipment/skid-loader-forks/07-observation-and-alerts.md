# Stage 7 — Observation and alerts

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe. `get_machinery_status`, configure status and `buildObservation` disclose `skid_loader_forks`'s condition, hours, attachment state, service due, cold/lay-up state and next enabling tool.

`get_machinery_status` (`tools/registry/machinery.ts:638–825`, phase `'*'`) publishes per machine: `machineId`, `equipmentId`, `condition`, `engineHours`, `outOfService`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `maintenanceScheduled`, `grounded`, `delivered`, `availableDay`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, `fuelTankL`/`fuelCapacityL`/`winterDiesel`/`inFuelRegime`, `coldExposureApplicable`, `fuelReserveL`/`usableFuelL`/`lowFuelReserve`, `setupHint`, `freezing`/`freezingBasis`, `coldStartRiskPct` (25% on freezing summer diesel; water-freeze risk for tankless implements with `winterExposureEligible`), `leased`/lease expiry/remaining days, `laidUp`/`layUpYearIndex`, `sprayerLayUp`, `mudWorkHours`/`weatherWearDeltaPct`, `attachmentId`/`headerId`/`configure`, `milkCapacityL`/`fullConditionValueCents`/`resaleValueCents`/`bookValueCents`/`saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents`, and `equipmentCatalog` prices/lead times. Because records are mapped one-per-machine, forks is distinguishable from the loader by `equipmentId`.

Configure status is published both by `configure_machine` itself (`switchHours`, `switchKm`, `attachChanged`, `plannedOnly`, `preWorkQuote`, `loaderMisuse`, `switchLabour`, line 794–855) and by `get_machinery_status`'s `configure`/`attachmentId` fields.

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, line 4013) projects state-derived views: `infrastructure.machines` (line 3119–3131) exposes per machine `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `condition`, `grounded`, `available`, `layUpStructureId`, `readyTick` and `enablingTool`; fuel-reserve rows (line 266–284); auctions/resale quotes (line 2296–2307, 2449–2455); asset watch (line 3111–3118) with `machineId`-attributed paused orders. Notices/alerts carry `enablingTool` normalized by `noticeEnablingTool`/`resolveEnablingTool` (`observe-alerts.ts`), e.g. `FROZEN_GROUND` → `get_field_status`, `MACHINE_GROUNDED` → `repair_machine`, paused breakdown → `repair_machine` + `activate_work_order`, low fuel → `refuel`, cold start → `refuel` (machine-capability.ts:286), missing attachment → `buy_machine`/`configure_machine`. Observation basis labels distinguish `persisted-state` from advisory figures (`ADVISORY_PROJECTION_BASIS`, `FORECAST_BASIS`), and `settlementBasis.persistedIds` excludes advisory numbers.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machinery_status` provider-visible phase `'*'`; `buildObservation` called by provider loop; read tools excluded from dry-run |
| Reachable | PASS | no domain/state predicate; available any phase, including reflection window for reads |
| Executed | PASS | handlers/observe builders read persisted machine records only |
| Effective | PASS | condition, hours, attachment, service due, cold/laid-up, resale and enabling tool disclosed per machine |
| Observable and recoverable | PASS | specific codes with enabling tools; no forged caller value trusted |
| Settled and durable | PASS | read-only; no mutation; numbers trace to persisted state used by settlement |
| Repeatable and economical | NOT VERIFIED | source-only; no fixed-seed run |

## Trace

`TOOL_REGISTRY` → `get_machinery_status` invoke → `state.machinery.machines.map(...)` + catalog → observation payload; provider loop also calls `buildObservation(state)` → `buildObservationContext`/`buildObservationTail` → `infrastructure.machines`, notices/deadlines/opportunities with `noticeEnablingTool` → prompt projection. No mutation; invariant check at dispatcher is a no-op for a read. Evidence class: **source-verified**.

Back to the [pack index](README.md).
