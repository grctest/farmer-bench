# Stage 5: Settlement and recurrence

Verdict: **Fully functional with one Low note (Pass; F-05)**. All evidence **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Evidence | Exact symbol / line | Class |
|---|---|---|---|
| VRI settings persisted | `setVariableIrrigation` validates 1–6 zones, factors `0.5..1.5`, no duplicate zone, known zone ids; clears stale `vriSettlement`. | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` :136–165; tool `crop-animal-expansion.ts#set_variable_irrigation` :253–289 | source-verified |
| Zone settlement is real | `settleVariableIrrigation(field, appliedMm)` returns per-zone `appliedMm`, `effectiveMm = appliedMm * factor`, `acres`; `water-rights.ts` weight-averages by acres into `effectiveMm`. | `variable-irrigation.ts#settleVariableIrrigation` :101–125; `water-rights.ts#applyIrrigateCompletion` :1890–1904 | source-verified |
| Water & energy posted once | `irrigationEvents` appended with deterministic id `IRR-<order.id>`; right `usedMl` incremented; field soil and per-zone `soilWaterMm` updated; energy `costCents` posted as a `utilities` debit / `cash` credit. | `water-rights.ts#applyIrrigateCompletion` :1933–1956, :1957–1993, ledger :2073–2089 | source-verified |
| Once-only | Completion runs only when a scheduler order transitions to `complete` (`progressed.order.status === 'complete'`); the completion is applied to newly-progressed orders, not all completed orders. A burst/no-right path returns state unchanged or fails the order, booking nothing. | `engine/scheduler/index.ts` :2674–2706; `water-rights.ts#applyIrrigateCompletion` :1744–1795 | source-verified |
| Burst / no-right / saturation at settlement | Same `applyBurstFromField` gate and `ensureFieldWater` authority at completion; `NO_WATER_RIGHT`/expired notices name `buy_water_right`; no permit usage, soil water or energy booked when blocked. | `water-rights.ts#applyIrrigateCompletion` :1743–1795 | source-verified |
| Persist through tick / year boundary | Field `soil.waterMm`, `water.rights[].usedMl`, `water.irrigationEvents[]`, `field.vriSettlement`, zone `soilWaterMm` all persisted on `FarmState`; `lastIrrigationYearIndex/Day` stamped. | `water-rights.ts#applyIrrigateCompletion` :1948–1993 | source-verified |
| NAV settlement | Sensor residual counted once in `NAV.sensors` via `sensorCapitalCents`; `soil_probe` maps to catalog `soil_moisture_probe` cost 24,000c and is zeroed past catalogue expiry; `NAV.sensors` participates in total NAV and liquidation. | `scoring.ts#sensorCapitalCents` :362–380; call :817; bucket :853/:905/:964; liquidation :1727 | source-verified |
| Recurrence / recovery | Drift accrues continuously and is bounded; `recalibrate_sensor` repeatable at a fixed fee; expired probe can be replaced by a fresh `buy_sensor` (the one-active-per-scope guard ignores expired units). | `sensor-irrigation.ts#accrueSensorDrift` :78–87, `#recalibrateSensor` :326–400; `info-sensors.ts#activeSensors` :174–187 | source-verified |
| Residual honesty | `sensorResidualCents('soil_probe') = 24,000` equals purchase cost; `sensorCapitalCents` prefers catalog-by-sensorId and only falls back to the kind map for unknown-id records. | `info-sensors.ts#sensorResidualCents` :272–284; `scoring.ts#sensorCapitalCents` :366–379 | source-verified |

## Complete trace

- **Public actions & schemas:** `set_variable_irrigation` (`rates[]` with `zoneId`/`factor`), `schedule_irrigation`, `irrigate_field` (depth), `recalibrate_sensor` (`sensorId`). `irrigate_field` args include `mm`/`depth_mm`, `field_id`, `growthStage`, `uniformityPct` — caller growth-stage/uniformity values are resolved against persisted truth via `resolveIrrigationAuthority`.
- **Registration / availability:** `set_variable_irrigation` (order 146) and `schedule_irrigation` (146.5) in `cropAnimalExpansionToolEntries`; `recalibrate_sensor` (46.75) in `repairToolEntries`; `irrigate_field` in `field-work.ts` :470. All single entries.
- **Handlers:** `setVariableIrrigation` → field seam; `schedule_irrigation` → work order; scheduler → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` → `settleVariableIrrigation` + ledger.
- **Engine mutations:** per-zone settlement, field soil water, water right usage, irrigation event, notices (capacity clamp, over-application, pivot uniformity, caller-input, setback escalation), `utilities`/`cash` ledger.
- **Scheduler / Night caller:** `scheduler/index.ts` progression loop (`:2538–2706`) calls completion on `complete` orders; Night drift via `machinery-system.ts:682`; burst/winterisation via water Night paths.
- **Persisted state & invariants:** `vriSettlement[]`, `variableIrrigation[]`, `irrigationEvents[]` (capped by `MAX_IRRIGATION_EVENTS`), `water.rights[].usedMl`, sensor drift/accuracy in `[0,1]`, NAV buckets; `assertIrrigationOrderGates` and water-rights invariant checks.
- **Observation / alert:** `get_field_status`/observation expose zone soil water and `vriSettlement`; notices name enabling tools (`repair_burst_pipe`, `buy_water_right`, `recalibrate_sensor`).
- **Ledger / NAV:** energy `utilities` debit / `cash` credit; purchase residual in `NAV.sensors` once; no second posting on re-observation.
- **Rejection codes:** `VALIDATION_ERROR`, `UNKNOWN_FIELD` for VRI; gate codes at completion surfaced as notices.

## Resolved since prior audit

- **NAV identity/price authority** — `sensorResidualCents('soil_probe')` is counted once in `computeNav` via `sensorCapitalCents`; confirmed live (historical fix retained). For `soil_probe` the residual equals the 24,000c purchase cost, so buying cannot mint NAV.
- **Repeatability** — nightly drift and priced recalibration remain live and repeatable; no runtime re-probe was performed, so a fixed-seed 365-day terminal-state claim is not made.

## Open findings touching this stage

- **F-05 (Low)** — `sensorResidualCents`' hand-written kind→catalog map is not one-to-one (e.g. `soil_moisture`/`field_sensor`→`rain_gauge`, `imagery`→`market_terminal`). Conservative and correct for `soil_probe`; only reached for records whose `sensorId` has no catalog definition.
