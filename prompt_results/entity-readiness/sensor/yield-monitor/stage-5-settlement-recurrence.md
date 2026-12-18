# Stage 5 — Settlement and recurrence

**Verdict: Fully functional.** Purchase posts one cash expense; the monitor's residual reaches NAV once at catalogue cost and stops at expiry; the device persists through tick, phase and year boundaries; canonical yield truth is untouched.

## Complete trace

| Aspect | Current reality (source-verified) |
|---|---|
| Public tool / action / schema | `buy_sensor` (`info-economy.ts:275-425`) for the purchase; `get_sensors` (`:430-465`) for residual disclosure; scoring is internal (`engine/scoring.ts`), not a tool. |
| Registration / availability predicate | Single admitted entries as in Stage 1; scoring runs in the settlement/NAV path, not through dispatch. |
| Handler | `payCash(state, costCents, 'Sensor purchase: yield_monitor', 'equipment')` :393-398 debits equipment/credits cash once; installed record appended once :399-410. |
| Engine mutation | `payCash` (`tools/registry/info-common.ts:55-82`) posts one `postLedgerEntry` and recomputes `finance.cashCents` from the ledger; no duplicate settlement on retry (dispatcher idempotency `runner/dispatcher.ts#invokeTool` :944-966). |
| Scheduler / Night caller | No Night settlement specific to sensors. `sensorCapitalCents` is read by NAV computation (`scoring.ts:817, 853, 905, 964, 987`) and scoring (`:1067, 1099, 1395`); expiry is derived from the catalogue clock, not a Night job. |
| Persisted state / invariants | `infoNetwork.sensors` + `state.sensors` mirrors; `toSensorState` (`info-records.ts:28-39`) maps `field_sensor`/`sensorId=yield_monitor` → `SensorState.kind = 'yield_monitor'` (:38), preserving `sensorId`. Scoring resolves by `sensorId` via `SENSOR_CATALOG.find` (`scoring.ts:366-369`). |
| Observation / alert | `get_sensors.residualBySensorId` (`info-economy.ts:449-460`) uses `sensorDefinition(sensor.sensorId).costCents` = 42,000c, matching scoring's `definition.costCents` (`scoring.ts:379`). No double count: the sensor is one line item in NAV. |
| Ledger / NAV settlement | One 42,000c debit at purchase; residual 42,000c while active and unexpired, zero after `compareInfoDates(current, expires) > 0` (`scoring.ts:372-379`). Purchase is NAV-neutral at t=0; no mint. |
| Exact source symbols | `info-economy.ts#buy_sensor` :393-410, `#get_sensors` :449-460; `info-common.ts#payCash` :55-82; `scoring.ts#sensorCapitalCents` :361-381, `sensorResidualCents` import :22; `info-sensors.ts#sensorResidualCents` :272-284; `info-records.ts#toSensorState` :28-39. |
| Evidence class | source-verified. |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Purchase and residual-read tools are single admitted entries. |
| Reachable | Pass | Cash/owner-hour gates with enabling hints; no hidden prerequisite. |
| Executed | Pass | Single `payCash` + record append; idempotency key prevents replay minting. |
| Effective | Pass | Cash falls once; `get_sensors` residual and NAV residual both 42,000c from the same catalog. |
| Observable/recoverable | Pass | `residualBySensorId` and active/expired lists published; expired units drop residual and free the cap/duplicate slot. |
| Settled/durable | Pass | Expiry from `addInfoDays(installedAt, 3_650)`; scoring re-derives expiry from the catalog each tick; invariants unchanged across year rollover. |
| Repeatable/economical | Pass (static) | Expired unit can be replaced (duplicate/cap checks use `activeSensors`); no runtime 365-day run performed. |

## Canonical-yield check (source-verified)

`get_sensors` and every scouting/trial handler derive observations from `infoNetwork` and noisy helpers only. Harvest settlement uses `engine/yield.ts#yieldPotential/#harvestedYield` and `engine/harvest.ts#harvestGrade/#harvestToInventory` (design intent in `lat.md/crops.md#Yield and harvest` :56-60). A source-wide search finds no sensor read inside `engine/yield.ts`, `engine/harvest.ts`, `engine/crop-completion*.ts`, or `engine/scoring.ts` harvest paths. Installing or removing a yield monitor cannot change canonical yield inventory or sale proceeds.

## Economic note (source-derived, not runtime-probed)

- Price 42,000c + 2 owner-hours; residual 42,000c while active → purchase is NAV-neutral at t=0 (owner-hours are a real opportunity cost, not a mint).
- At expiry after 3,650 days the residual drops to zero; the cap and duplicate slot free up, so replacement is possible.
- No sale/resale tool for installed sensors exists (`sellAutomationAsset` at `engine/automation-assets.ts:552-...` is for automation assets, not sensors), so recovery is limited to expiry-based replacement — documented, not a defect in the advertised loop.
