# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Every mutation persists into `FarmState` through the dispatcher's commit; reads (`get_infrastructure_status`, `get_power_status`, `get_automation_status`, `get_sensors`, `get_drainage_status`) re-derive from state. |
| Registration/availability predicate | No tool clears persisted failure/drift/outage/blockage implicitly; the only clearers are `repair_infrastructure_asset`, `repair_tile`, `manage_water_ops` unblock, `service_automation`, `recalibrate_sensor`, `refuel_generator`, `retire_enterprise`. |
| Handler | `infrastructure.ts`, `operations.ts`, `machinery-repair.ts`, `water-operations.ts`, `diversification.ts`. |
| Engine mutation | Persisted fields survive because they are plain `FarmState` members under `extendedSystems` (canonically omitted only when absent): `InfrastructureAssetState.failed/failedYearIndex/failedDay/lastInspected*/lastDueNoticeYearIndex/lastFailureNoticeYearIndex`, `InfrastructureState.runoffStamps`, `FieldDrainage.outletBlocked/assetServiceFactor`, `AutomationAssetState.conditionPct/lastMaintenanceYearIndex`, `PowerState.gridUp/outageDaysRemaining/generatorFuelL`, `SensorState.drift/lastDrift*/expires*`, `DiversifiedEnterprisesState.energySites/digesters`, `SuccessionTransferState`. |
| Scheduler/Night caller | Same Night chain as Gates 1-4; `infrastructureOverdueDays` uses the absolute `yearIndex * 365 + day` coordinate so a year roll never resets overdue days. |
| Persisted state | The above; validated by `infrastructure-assets.ts#assertInfrastructureState`, `invariants-extra.ts#assertPowerAvailabilityParity`, `#assertDiversifiedState`, `#assertSensingMarketingWaterState`. |
| Observation/alert | Re-derived each read: overdue days, failure codes, drift and reserve alerts are functions of persisted state, not cached labels. |
| Recovery action | Bounded and once-only (Gate 7); repair clears the episode stamps but leaves the history visible through condition and ledger postings. |
| Buyer/disposal gate | Sale quotes read the same persisted condition; a liened asset is refused. |
| Ledger/NAV settlement | Ledger postings are append-only (`POST-` sequence), and NAV reads persisted condition; a restore cannot re-mint because postings persist in the journal. |
| Exact source symbol | `infrastructure-service.ts#infrastructureOverdueDays` (origin = last inspection year or registration year or previous year); `infrastructure-assets.ts#assertInfrastructureState`; `state/canonical.ts` snapshot path. |
| Evidence class | source-verified |

## Boundary behaviour

- **Year boundary:** `dueDay` is a day-of-year, but origin is a *year-indexed* stamp, so on day 1 of the next year an uninspected asset is already overdue by `365 + 1 - dueDay`. No stamp is cleared by the clock.
- **Snapshot/restore:** state is canonical JSON validated on read; failed stamps require both `failedYearIndex` and `failedDay` (invariant rejects a half stamp), so a corrupt restore fails closed rather than silently un-failing an asset.
- **730-day claim:** source-derived only. The 730-day horizon was **not executed**; persistence follows from the absolute-day arithmetic and from no year-boundary reset in `advanceInfrastructureNight`, `advanceSensorDriftNight`, `advancePowerNight` or the energy once keys.
- **FIFO cap:** runoff stamps keep the newest 60 (`MAX_DRAINAGE_RUNOFF_STAMPS`); that is a bounded retention, not a reset of live liability.

## Verdict

**PASS.** Condition, failure/overdue stamps, blockage, drift, outage debt, automation condition and energy meters are persisted and survive the year boundary by construction (source-verified; 730-day run not executed).
