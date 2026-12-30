# Gate 6 — Observable and actionable

**Verdict: Partially functional (M5 — no SCC/mastitis alert; L2 — tank status phase-bound).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

Tank and herd observations, dump notices, health alerts and milk-hold status disclose cause, severity, ids, deadline and enabling tool in time.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `get_observation`, `get_herd_status`, `get_dairy_status`, `get_food_safety_status`, `get_herd_health_status`, `get_notices` | source-verified |
| Registration / availability predicate | read tools phase `'*'`; `get_dairy_status` is a `manage_dairy` action and therefore phase `M/A/E` | source-verified |
| Handler | `buildObservation`; `herdDetailView`; `enterpriseAlerts`; `tankDumpNotice`; `milkHoldStatus`; `dueHealthTasks`/`herdHealthAlerts` | source-verified |
| Engine mutation | none (read projections) | source-verified |
| Scheduler / Night caller | Night `tankDumpNotice` writes `WARM_TANK` / `COOLER_FAILURE` notices when milk is present and `coolerFailure` or `dumpShare > 0` | source-verified |
| Persisted state | `notices[]`; `herd.milkHoldUntilTick`, `herd.tankTempC`, `herd.scc`, `herd.mastitis`, `herd.lactationDay`; `healthProgramme.tasks` | source-verified |
| Observation / alert | `enterpriseAlerts`: `dairy:tank:<id>` (tankTempC > 3, enabling `manage_dairy action:cool_tank`), `dairy:<id>:WARM|COOLER`, `dairy:<id>:dry_off`; `HerdObservation.milkHold` with `remainingTicks`; `HerdObservation.milk` components; `qualityDetail.dairyTanks` from `bulkTankObservation`; `herdHealthAlerts` for overdue programme tasks | source-verified |
| Recovery action | each alert carries an `enablingTool`: `manage_dairy action:cool_tank`, `manage_dairy`, `manage_livestock`, `run_herd_diagnostic` | source-verified |
| Buyer / disposal gate | sale refusal payloads repeat `remainingTicks`, `temperatureC`, `blockReason`, `enablingTool` | source-verified |
| Ledger / NAV settlement | no observation effect | source-verified |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`, `#bulkTankObservation`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts`, `#dueHealthTasks`; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`get_dairy_status`) | source-verified |

## Gate verdict detail

- **Tank/cooler:** good. `dairy:tank:<id>` fires above 3 °C with cause and `cool_tank` hint; the Night notice fires on `coolerFailure` or warm dump share; `get_dairy_status` publishes `dumpShare`, `requiredCapacityCPerTick`, `holdsTarget`, and `ambientC` before the load is dumped.
- **Hold:** good. `HerdObservation.milkHold` is always present for dairy herds with `active`/`untilTick`/`remainingTicks`/`daysRemaining`; `MILK_HOLD` returns the same data.
- **Dry-off:** good. `dairy:<id>:dry_off` alerts at `dairyDryOffDue`.
- **SCC/mastitis:** weak (`M5`). `herdWelfare` only records issues (`high SCC` above 750, `mastitis > 0`) in the welfare score; `enterpriseAlerts` has no SCC/mastitis alert, so a rising SCC above 250 or an active clinical case is not listed in `alerts[]` until a sale/diagnostic. The value is only readable through `get_dairy_status`/herd fields.
- **Timing:** `get_dairy_status` is `M/A/E`; an overnight tank climb is visible next morning (or in the Night notice) — `L2`.

## Regressions for this gate

- **N-O1 (negative):** at `tankTempC = 5` with milk held, `tankDumpNotice` returns a notice and `enterpriseAlerts` contains `dairy:<id>:WARM` with enabling tool `manage_dairy`; `get_dairy_status.dumpShare === tankDumpShare(5)`.
- **P-O1 (positive):** a clean herd (`scc = 100`, `mastitis = 0`, tank 3 °C) emits none of the tank/dump/dry-off alerts, and a held herd reports `milkHold.active === true` and `remainingTicks > 0`.
