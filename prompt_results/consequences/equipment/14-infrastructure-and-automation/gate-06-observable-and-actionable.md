# Gate 6 — Observable and actionable

**Required proof**: infrastructure due notices, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts` disclose cause, ids and deadline in time.

**Verdict**: Partially functional (source-verified).

## Observed surfaces

| Surface | Source symbol | Contents | Enabling tool | Evidence |
|---|---|---|---|---|
| Infrastructure due notice | `advanceInfrastructureNight` | `INFRASTRUCTURE_INSPECTION_DUE`, message `kind id inspection due`, per-year stamp | `inspect_infrastructure_asset` | source-verified |
| Infrastructure failure notice | `advanceInfrastructureNight` | `INFRASTRUCTURE_FAILED` plus `INFRASTRUCTURE_FAILED_<KIND>`, `failedAssetIds` | `repair_infrastructure_asset` | source-verified |
| Infrastructure status / asset watch | `infrastructureToolEntries` (`get_infrastructure_status`), `projectAssetWatch` | condition, due day, overdue days, service factor, blocking code, failed ids, paused orders | repair / inspect | source-verified |
| Drainage status | `get_drainage_status` | tile condition, blowout, outlet blocked/control, retention %, blowout probability | `install_tile`, `repair_tile`, `manage_water_ops` | source-verified |
| `waterOpsAlerts` | `water-operations.ts#waterOpsAlerts` | unresolved frost arms (high, deadline day) and frozen troughs (medium) | `manage_water_ops action:frost/trough` | source-verified |
| `predationAlerts` | `predation.ts#predationAlerts` | low bedding, high pests, hygiene overdue, undisposed carcass with deadline hours, kill/injury events | `manage_predation`, `manage_livestock` | source-verified |
| `automationAssetConditionAlerts` | `automation-assets.ts#automationAssetConditionAlerts` | service due ≤10%, worn out ≤0, id, kind, cost, `serviceDueDay` | `service_automation` | source-verified |
| `lowGeneratorReserveAlert` | `power-system.ts#lowGeneratorReserveAlert` | fuel L, nights remaining, `runsOutDay` when <2 nights | `refuel_generator` | source-verified |
| Outage fuel exhausted notice | `advancePowerNight` | `OUTAGE_FUEL_EXHAUSTED` | `refuel_generator` | source-verified |
| `POWER_UNAVAILABLE` notice | `runNightAutomations` | asset id + kind | `refuel_generator` | source-verified |
| `SENSOR_DRIFT_DUE` notice | `sensor-irrigation.ts#advanceSensorDriftNight` | sensor ids, enabling tool | `recalibrate_sensor` | source-verified |
| Energy settlement notice | `systems.ts#settleEnergyAtYearEndNight` | `ENERGY_AUTO_SETTLED` | `settle_energy_contracts` | source-verified |
| Greenhouse fault | `greenhouseAlerts` | protected-structure failure / residual debit | `service_greenhouse` | source-verified |
| Observation fan-in | `observe.ts#buildObservation` → `observe-views` `alertFanIn` | all of the above merged, sorted, enabling tool inferred | — | source-verified |

## Gaps

- **No alert for a blocked tile outlet** (`waterOpsAlerts` has no outlet/block row; F6). The only observation is the manual `get_drainage_status`/water-desk field.
- **No escape/predation alert when fence/gate fails** (F1).
- **No notice/deadline for a digester revenue due** (F7); a missed `settle_biogas_revenue` is silent.
- `lowGeneratorReserveAlert` is published only when a power seam exists and `fuel > 0`; a zero-fuel generator is covered by a `generator_refuel` deadline elsewhere (`get_power_status` message says so) — the alert itself returns undefined for zero fuel.
- Infrastructure due notices have a day (`dueDay`) but no explicit `deadlineDay` field; the asset watch exposes `overdueDays`/`daysUntilDue`.

## Severity / actionable timing

- Infrastructure due: emitted on the due night (in time before failure roll on the same night? `advanceInfrastructureNight` rolls failure first and then emits; so a same-night failure notice is emitted instead of a "before loss" warning). The prior night carries no warning until `overdueDays > 0` after due day. That means a due-day failure can occur before an actionable due notice; F1 in the prompt's list (deadline notice in time) is only partially met. This is worth noting as an observation-timing gap.
- Automation alerts fire at ≤10 condition, before worn out (0); good.
- Generator reserve <2 nights, before exhaustion; good.
- Water ops and predation alerts carry severity and enabling tools; good.

## Evidence

Source-verified. No runtime probe.
