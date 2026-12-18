# Gate 5 - Persistent

**Verdict: PASS with caveats.** Loader/attachment condition, engine hours, fuel, service clocks, resale, configuration stamps, structure/asset condition, failure flags and crop damage live in `FarmState` and survive ticks, phases and the 365 -> 1 year boundary. Year-scoped notice and exposure counters reset by design, not the damage they record.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | Any mutating machinery/infrastructure tool; `get_infrastructure_status`, `get_structure_status`, `get_observation` read back |
| Registration/availability predicate | Phase gates; year-scoped predicates (`machineLaidUpForYear`, `lastDueNoticeYearIndex`) only gate actions |
| Handler | Machinery, scheduler, infrastructure, auction, repair registries |
| Engine mutation | Persisted on `machinery.machines[]`, `structures[]`, `extendedSystems.infrastructure.assets[]`, `fields[]`, `ledger` |
| Scheduler/Night caller | `advancePhase` (clock only), all Night passes |
| Persisted state | `condition`, `engineHours`, `fuelTankL`, `lastServiceEngineHours`, `odometerKm`, `resaleValueCents`, `fullConditionValueCents`, `attachmentId`, `configure`, `calibrationDays`, `layUp*`, `lastFireEventId`, `stormDamagePct`, `lastFloodDamageEventId`, asset `failed`/`failedYearIndex`/`lastConstructWorkOrderId`, structure `constructReady`, field `compaction`/`drainage.assetServiceFactor` |
| Observation/alert | Read-back through observation and status tools; year-scoped notices re-emit only once per year |
| Recovery action | Repair/service/inspect/construct rework; no persistence-erasing outlet except a priced repair |
| Buyer/disposal gate | Sale removes the asset but not other machines' configure stamps (see F-09-A05) |
| Ledger/NAV settlement | Ledger is append-only with once keys; NAV reads persisted condition each score |
| Exact source symbol(s) | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/state/land-state.ts#MachineState`; `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState`; `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | source-verified |

## Year-boundary evidence

- `advancePhase` at day 365 returns `{ yearIndex: yearIndex + 1, day: 1, phase: 'morning' }` and touches no other state. There is no year-rollover reset of machinery anywhere in `src/farmbench/engine` (grep for machinery/year-rollover reset symbols finds none). source-verified.
- `machineLaidUpForYear(machine, yearIndex)` compares the stamped lay-up year, so a prior-year lay-up stops suppressing capacity in the next year while `condition`/`hours` persist. source-verified.
- `coldExposureCount` resets when `lastColdExposureYearIndex` differs from the current year, because the annual cap is per machine-year; the condition loss already written persists. source-verified.
- `lastDueNoticeYearIndex` and `lastFailureNoticeYearIndex` suppress duplicate notices only; `failed`, `conditionPct` and `repairCostCents` persist. source-verified.
- Completed construct work orders remain in `workOrders` (no pruning path found), so `repair_structure`'s `structure.lastConstructWorkOrderId === order.id` check still resolves after year rollover. The 730-day horizon was not executed.
- Fire history: the machine record keeps only `lastFireEventId`, but each settled fire's cash and cleanup are once-keyed in the append-only ledger (`machine-fire-loss:<eventId>`, `machine-fire-cleanup:<eventId>`), so the settlement history survives even though the machine field is overwritten. source-verified.

## Caveats

- The 730-day infrastructure persistence horizon was not run; the persistence claim is source-derived.
- `maintenanceScheduled` is cleared when cash is short, which is request state, not accrued debt; the service debt itself remains visible as overdue hours.
- A configured attachment sold through any outlet leaves the power unit's `attachmentId`/`configure.attachmentId` stamp behind, so a *capability* persists past the asset's ownership (F-09-A05).

## Positive/negative scenarios

- Positive: damage the loader on day 300, cross day 365, and `condition`, `engineHours`, `resaleValueCents` and service overdue are unchanged except for clock-driven exposure.
- Negative: laying a machine up for year N does not exempt it in year N+1 (`machineLaidUpForYear` false), while its cold-exposure condition loss is still on the record.
