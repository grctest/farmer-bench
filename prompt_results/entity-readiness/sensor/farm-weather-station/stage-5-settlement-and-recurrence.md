# Stage 5 — Settlement and recurrence

Question: does purchase post one cash expense, does the station persist through the tick and year boundary, and is its value counted once in NAV with a visible enabling tool when absent?

**Stage verdict: Pass (fully functional).** Source-verified structurally and durably; no runtime 365-day re-probe was performed.

## Complete trace

| Trace item | Current-source detail | Class |
|---|---|---|
| Purchase posting | `payCash` (`info-common.ts:55-82`) posts exactly one balanced ledger pair (`equipment` debit 65,000c / `cash` credit 65,000c) and sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`. A second call is refused by the duplicate guard before any posting. | source-verified |
| Persistence on seams | Installed record appended to `info.sensors` and mirror appended to `state.sensors` in one replacement state (`info-economy.ts:399-410`). No code clears either seam on a normal tick; `activeSensors` only filters reads by expiry. | source-verified |
| Night / scheduler | `advanceSensorDriftNight` mutates only `sensor.drift` and stamps `lastDriftYearIndex/Day` once per night (`sensor-irrigation.ts:101-155`); it never removes the station. `runNightAutomations` reads irrigation advice from persisted sensors. | source-verified |
| Year boundary | `InstalledSensor.expiresYearIndex/Day` and `SensorState.expiresYearIndex/Day` are absolute 365-day dates (`info-state.ts#addInfoDays`); `infoNotExpired` (`:174-187`) and `sensorExpired` (`sensor-irrigation.ts:177-186`) use absolute-day comparison, so rollover preserves expiry semantics. NAV uses `compareInfoDates(current, expires)` (`scoring.ts:372-379`). | source-verified |
| Invariants across ticks | `assertSensors` runs on every validated tick (`invariants-sensing-marketing-water.ts:71-113`): unique ids, bounded accuracy/drift, boolean active, bounded arrays. No sensor-specific invariant can corrupt on rollover. | source-verified |
| NAV counted once | `sensorCapitalCents` (`scoring.ts:361-381`) sums over `state.sensors` only (not `info.sensors`), pricing each active, unexpired unit at `definition.costCents` (65,000c) or the `sensorResidualCents` fallback. Called once from `computeDetailedNav` (`:817`). No second NAV bucket reads `info.sensors`. | source-verified |
| Ledger/NAV consistency | Cash is reduced by 65,000c at purchase and NAV gains a 65,000c sensor asset; the owner-hours cost (4h) is the only unpriced friction. No minting above cost. | source-verified |
| Enabling tool when absent | `get_info_value` publishes every catalog row with `enablingTool: 'buy_sensor'` (`info-value.ts:174-179`), so an agent with no station sees the next tool. `get_sensors` publishes the catalog and residual regardless of installs (`info-economy.ts:447-460`). | source-verified |
| Recovery / guard paths | `recalibrate_sensor` (`machinery-repair.ts:649-733`) is provider-visible in `M/A/E`, charges a fixed 3,500c via `recalibrateSensor` (`sensor-irrigation.ts:326-400`), and returns specific non-destructive codes (`NOT_FOUND`, `PRECONDITION_FAILED` with `EXPIRED`/unsupported reasons, `INSUFFICIENT_CASH`). Expired units can be rebought; `DUPLICATE_SENSOR` blocks a second active unit. | source-verified |
| Observation | `get_sensors` shows active/expired sensors, catalog and residual; `get_info_value` shows price/enabling tool; `SENSOR_DRIFT_DUE` notice names `recalibrate_sensor`. | source-verified |
| Repeatability / economics | Guard paths fail safely by source inspection; a 365-day fixed-seed run was **not** re-probed, so terminal-state survival and economic viability are not claimed. | not re-probed |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buy_sensor`, `get_sensors`, `get_info_value`, `recalibrate_sensor` all provider-visible. |
| Reachable | Pass | Recalibration needs a real installed id and cash; both gated with specific codes. |
| Executed | Pass | Real `payCash`, `createInstalledSensor`, `recalibrateSensor`, ledger posting. |
| Effective | Pass | Cash/ledger/NAV/mirror all change exactly once. |
| Observable/recoverable | Pass | Enabling tool, residual, expiry and drift notice disclosed; non-destructive refusals. |
| Settled/durable | Pass | Structural invariants survive ticks; absolute-day expiry survives year boundary; NAV counts once. |
| Repeatable/economical | Technical Pass / economic not verified | Rebuy-after-expiry path and guards are source-present; no 365-day run. |

## Exact source symbols

`src/farmbench/tools/registry/info-common.ts#payCash`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor`, `get_sensors`); `src/farmbench/engine/info-sensors.ts#sensorCatalogExpiry`, `#activeSensors`, `#sensorResidualCents`; `src/farmbench/engine/info-state.ts#addInfoDays`, `#infoNotExpired`; `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight`, `#sensorExpired`, `#recalibrateSensor`; `src/farmbench/engine/machinery-system.ts` Night caller; `src/farmbench/engine/scoring.ts#sensorCapitalCents`, `#computeDetailedNav`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors`; `src/farmbench/tools/registry/machinery-repair.ts` (`recalibrate_sensor`); `src/farmbench/tools/registry/info-value.ts`.
