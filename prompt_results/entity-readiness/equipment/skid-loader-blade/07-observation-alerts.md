# Stage 7 — Observation and alerts

**Verdict: Fully functional.** `get_machinery_status`, `configure_machine` result data and `buildObservation` disclose the blade's condition, hours, attachment state, service due, cold/fuel state and next enabling tools.

**Persona:** seed `3`, `standard`, 365 days. **Runtime:** not re-probed; source-verified.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Status read | `get_machinery_status` (order 43, `*`, read-only) | single registration, all phases | projects machines + catalog read | n/a | reads state only | condition, engineHours, hoursUntilService/dueInKm, attachmentId, configure, ground/fuel/cold, resale marks | n/a | `registry/machinery.ts#get_machinery_status` (638–826) | source-verified | Pass |
| Configure readback | `configure_machine` result | n/a | returns `attachmentId`, `switchHours`, `switchKm`, `preWorkQuote`, `plannedOnly`/`affectedOrderId` | n/a | n/a | pairing disclosed | n/a | `registry/machinery-configure.ts` (794–855) | source-verified | Pass |
| Observation | `get_observation`, `get_work_orders`, `get_notices` (phase `*`) | `observeToolEntries` | `buildObservation` fuel slice + infrastructure.machines + resale slice | n/a | reads persisted machine rows | coldStartRiskPct, laidUp, freezing, mudWorkHours, condition, grounded, available, enablingTool | n/a | `observe.ts#buildObservation` (266, 3119, 2453) | source-verified | Pass |
| Alerts / enabling | `get_notices`, observation alerts | n/a | machine due-service, cold-start, laid-up, mud, condition warning, paused-order messages | Night notice sweep | notices with once-ids | enabling tools `repair_machine`/`refuel`/`lay_up_machine`/`unlay_machine`/`activate_work_order` | n/a | `observe-alerts.ts` (1097, 1668–1710, 4416–4468), `observe-views.ts` (4912–4943) | source-verified | Pass |

## Complete trace

- **Status.** `get_machinery_status` projects a row per machine: `machineId`, `equipmentId`, `condition`, `engineHours`, `outOfService`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `grounded`, `fuelTankL`/`fuelCapacityL`/`usableFuelL`/`lowReserve`, `winterDiesel`, `coldExposureApplicable`, `coldStartRiskPct`, `layUp*`, `mudWorkHours`, `weatherWearDeltaPct`, `attachmentId`, `configure`, `installedOptions`, plus `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`. An agent can distinguish the blade by `equipmentId` and read its attachment state and service due.
- **Configure readback.** The handler returns the stamped attachment equipment id, switch hours/km, pre-work repair quote, and whether the switch was charged to a live order (`affectedOrderId`) or was a yard preview (`plannedOnly: true`); a loader misuse returns `loaderMisuse` with the +25% hours uplift and enabling tool.
- **Observation.** `buildObservation` adds a fuel slice keyed by machine (reserve/usable/alert code) and an `infrastructure.machines` row per machine with `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `condition`, `grounded`, `available`, `layUpStructureId`, `readyTick`, `enablingTool`.
- **Alerts.** `observe-alerts.ts` emits a due-service alert for every machine past its hour clock (`shop:due_service`), a cold-start alert at risk ≥ 25% (`enablingTool: refuel`), a laid-up notice (`unlay_machine`), a mud-work alert (`get_field_status`), and a condition-service warning below `GROUNDED_CONDITION + 30` (`repair_machine`). `noticeEnablingTool` maps codes including `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `MACHINE_COLD_EXPOSURE`, `REPAIR_COMPLETED` and `MACHINE_DELIVERED` to registered ids. `observe-views.ts` emits paused-order messages naming `repair_machine`+`activate_work_order` for breakdowns, `refuel`+`activate_work_order` for dry tanks, and activation guidance for proposed orders.
- **Low caveat:** the status `pumpRateLPerHour` is null for the blade (BLF-FUEL-CATALOG), so one disclosed number does not match the engine's 5 L/h fallback; tracked in [findings-and-fixes.md](findings-and-fixes.md#blf-fuel-catalog--null-catalog-fuel-fields-but-a-stamped-70-l-tank-and-null-status-rate).

**Finding(s):** BLF-FUEL-CATALOG (Low, shared with stage 5). Back to the [pack index](README.md).
