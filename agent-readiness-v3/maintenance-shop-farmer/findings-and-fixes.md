# Findings and fixes — maintenance-shop farmer (v3)

All findings are derived from the current tree. No v1 or v2 folder exists for this scenario (`agent-readiness/maintenance-shop-farmer/` and `agent-readiness-v2/maintenance-shop-farmer/` are absent), so there are no prior findings to re-status; every defect below is `NEW` except the externally-blocked calibration item, which is `still-open` from the cross-persona record in `lat.md/agent-readiness#Final remediation pass (current implemented state)`.

## Severity-ranked summary

| ID | Severity | Status | Finding | Primary source |
|---|---|---|---|---|
| MSH-01 | High | NEW | Shop quote uses current resale, not stable full-condition basis; +126,000c NAV mint on seed 1 | `src/farmbench/engine/shop.ts:251` |
| MSH-02 | High | NEW | Shop downtime is a completion date gate; no `outOfService`/`readyTick`, hard-coded 1 day | `src/farmbench/engine/shop.ts:244-250,285-315` |
| MSH-03 | High | NEW | Shop repair never resets `lastServiceEngineHours`; service-due and neglect uplift persist | `src/farmbench/engine/shop.ts:285-315`; `src/farmbench/engine/machinery-system.ts:904-909` |
| MSH-10 | High | still-open (external data) | 365-day margin stays about −$58k; shop changes it only by value arbitrage | `docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence#Baselines` |
| MSH-04 | Medium | NEW | Scheduled service restores full condition at depreciated-basis price; +227,400c NAV mint | `src/farmbench/engine/machinery.ts:37-44`; `src/farmbench/engine/machinery-system.ts:878,904-927` |
| MSH-05 | Medium | NEW | Orientation split: parts/jobs absent from `get_machinery_status`/observation; `due` lacks hours; stale ETA | `src/farmbench/tools/registry/machinery.ts:183-211`; `src/farmbench/engine/shop.ts:186-217` |
| MSH-06 | Medium | NEW | Upkeep debt hidden and inert in `standard` (`get_upkeep` reserve-only, debt points gated) | `src/farmbench/tools/registry/finance.ts:755-763`; `src/farmbench/engine/machinery-system.ts:769-775` |
| MSH-07 | Medium | NEW | Lay-up notices and odometer are `realism_v1`-only; standard season has no lay-up signal | `src/farmbench/engine/machinery-system.ts:788-807` |
| MSH-08 | Low | NEW | Fixed 16 bay-hours / 4h per job caps concurrent repairs at four; no upgrade tool | `src/farmbench/engine/shop.ts:30-32,234` |
| MSH-09 | Low | NEW | `coldStartFailureRisk` unwired; live cold-start effect is 5% additive hazard | `src/farmbench/engine/machinery.ts:641-648`; `src/farmbench/engine/machinery-system.ts:64,121-129` |
| MSH-12 | Low | NEW | Event damage writes condition 0 without recomputing resale; NAV inconsistency | `src/farmbench/engine/events.ts:211-216` |
| MSH-11 | Info (n-a) | verified working | Parts ETAs, ledger postings, on-hand/bay/readiness gates, condition gain, schema exposure | `src/farmbench/engine/shop.ts:119-315`; `src/farmbench/tools/registry/shop.ts:22-105` |

## High severity

### MSH-01 — Shop repair quote uses the depreciated basis

`openRepairJob` prices a job with `repairQuoteCents(machine.resaleValueCents, 20, false)` (`src/farmbench/engine/shop.ts:251`), while the live `repair_machine` tool prices with `repairQuoteCents(fullConditionValueCents(machine), conditionGainApplied, express)` (`src/farmbench/tools/registry/machinery-repair.ts:174-178`). `lat.md/machinery-labor#Machinery wear` explicitly says quotes scale from the stable basis so low-condition repairs cannot compound NAV, and `lat.md/validity-evidence#Baselines` records that this compounding was removed — but the shop path was missed.

Probe (seed 1): `utility_tractor_75` condition 65, resale 1,170,000c, full 1,800,000c. Shop quote 234,000c; `completeRepairJob` raised resale to 1,530,000c (+360,000c). Net +126,000c NAV from the action.

Fix: in `src/farmbench/engine/shop.ts:251`, import `fullConditionValueCents` and compute `appliedGain = Math.min(20, 100 − machine.condition)`; call `repairQuoteCents(fullConditionValueCents(machine), appliedGain, false)`. Pass the same `appliedGain` to `repairMachine` in `completeRepairJob` (`src/farmbench/engine/shop.ts:302-306`) instead of the literal 20. Add a regression test in `tests/unit/engine/shop.test.ts` asserting quote equals 20% of the full-condition basis and that NAV does not rise on repair.

### MSH-02 — Shop downtime is cosmetic

`repairDowntimeDays` is called with hard-coded `partsInStock: true, peakSeason: false, express: false, vendor: 'yard'` (`src/farmbench/engine/shop.ts:244-250`), so a 20-point job is always 1 day. `completeRepairJob` then only rewrites condition/resale (`src/farmbench/engine/shop.ts:300-312`); it never sets `outOfService`, `readyTick`, `repairTimeDays`, or `partsStatus`. The scheduler excludes out-of-service machines (`src/farmbench/engine/scheduler/index.ts:405,874-875`; `src/farmbench/engine/scheduler/capacity.ts:63-66`), so the machine can keep working. The parallel `repair_machine` tool does this correctly (`src/farmbench/tools/registry/machinery-repair.ts:205-221`) and `completeReadyRepairs` restores it (`src/farmbench/engine/machinery-system.ts:363-383`).

Probe: after opening `JOB-0-4-0` the machine still showed `out: undefined, readyTick: undefined` and condition 65.

Fix: in `openRepairJob`, stamp the machine with `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks, days)`, `partsStatus: 'in_stock'`, and a `workshopJobId`; derive `peakSeason: isPeakRepairSeason(clock.day)`, `partsInStock: onHandParts(state, partId) > 0`, and a caller-supplied `express`. In `completeRepairJob`, clear those fields when the job completes (or rely on `completeReadyRepairs`) so downtime actually blocks capacity.

### MSH-03 — Shop repair does not make the machine service-current

`repairMachine` (`src/farmbench/engine/machinery.ts:108-122`) updates condition/resale only. Only `runScheduledMaintenance` resets `lastServiceEngineHours` (`src/farmbench/engine/machinery-system.ts:904-909`). Consequently `machineHoursUntilService`/`maintenanceDue` still show service due and `machineryNeglectUpliftPct` still adds breakdown uplift after a shop repair (`src/farmbench/engine/machinery.ts:28-35,248-258`).

Probe: after completing the shop job, M1 still had `hours: 3200, lastSvc: 3200` and an unchanged `maintenanceDue` entry. A separate `schedule_maintenance` call did reset the flag and restored condition 85→100.

Fix: add a `kind` to `RepairJobRecord` (`src/farmbench/engine/shop.ts:42-54`); when `kind === 'service'`, set `lastServiceEngineHours: engineHours at completion` and clear `maintenanceScheduled` in `completeRepairJob`. For pure repairs, emit a `shop:service-due` alert naming `schedule_maintenance` rather than silently leaving the due flag.

### MSH-10 — No profitability floor (still-open, external data)

Seed-1 401 day-advances: baseline profit −5,852,479c; one-repair shop run −5,771,622c. `README.md`, `lat.md/validity-evidence#Baselines`, and `lat.md/agent-readiness#Final remediation pass (current implemented state)` all state that fixed-cost/yield calibration and a profitability floor are unresolved and require external economic data or a product decision.

Fix: none local. After the pricing fixes land, add a seed-1 counterfactual driver with real work orders and re-evaluate; enforce a floor only once calibrated yields/fixed costs are available.

## Medium severity

### MSH-04 — Scheduled service mints NAV

`runScheduledMaintenance` calls `repairMachine(machine, 100 − machine.condition, 0)` and charges `machineMaintenanceCostCents` (`src/farmbench/engine/machinery-system.ts:878,904-927`). That cost is `round(resaleValueCents × 0.02) + 12,000` (`src/farmbench/engine/machinery.ts:37-44`), while the value restored is condition points × full-condition basis.

Probe: at condition 85 (resale 1,530,000c), `schedule_maintenance` quoted 42,600c and restored condition 100 / resale 1,800,000c — +270,000c value for 42,600c cost.

Fix: price scheduled service from `fullConditionValueCents(machine)` and applied condition gain, matching `repairQuoteCents`; keep the published fixed fee as an additive line.

### MSH-05 — Orientation is split and partly blind

`get_machinery_status` has no shop fields (`src/farmbench/tools/registry/machinery.ts:183-211`); `maintenanceDue` returns only a boolean `overdue` (`src/farmbench/engine/shop.ts:186-217`); `shopAlerts` messages carry no `enablingTool` (`src/farmbench/engine/shop.ts:317-353`) and `noticeEnablingTool` has no `shop:due:` case (`src/farmbench/engine/observe.ts:1952-1966`); delivered parts keep a stale `arrivesDay` because `onHandParts` uses date math only (`src/farmbench/engine/shop.ts:176-184`).

Fix: add a shop summary to `Observation` or `get_machinery_status`; add `hoursUntilService`/`dueInHours`/`enablingTool` to `maintenanceDue`; add shop alert cases to `noticeEnablingTool`; project `arrivesDay: null` for delivered lines in `shopFor`.

### MSH-06 — Upkeep debt hidden and inert in standard runs

`get_upkeep` returns only `reserveCents` unless `rulesetId === 'realism_v1'` (`src/farmbench/tools/registry/finance.ts:755-763`), and `machineryLedgerDebtPoints` returns 0 under the same gate (`src/farmbench/engine/machinery-system.ts:769-775`). Probe: `defer_upkeep` and `complete_upkeep` worked (9,700c posted) but `get_upkeep` returned the same `reserveCents: 856500` throughout.

Fix: publish items/debt in `get_upkeep` for standard runs when the seam exists; feed `upkeepTimeWeightedDebtPoints`/`assetDebtHaircutPct` into the standard machinery hazard path or document deferral as cosmetic in standard.

### MSH-07 — Lay-up notices are realism-only

`applyMachineLayUp` and `applyMachineOdometer` early-return unless `realism_v1` (`src/farmbench/engine/machinery-system.ts:788-807`), so `MACHINE_LAY_UP_NOTICE` never appears in a default-season shop run despite `lat.md/machinery-labor#Acquisition and auctions` listing it.

Fix: either lift the guard (with golden-hash review) or state the limitation in `manage_shop due`/`get_machinery_status`.

## Low severity

### MSH-08 — Fixed bay capacity

`DEFAULT_SHOP_BAY_HOURS = 16`, `labourHours = 4`, no setter (`src/farmbench/engine/shop.ts:30-32,234`). Probe: four jobs succeeded, fifth `CAPACITY_EXCEEDED`. Fix: add a `bay_hours`/upgrade tool or derive bay hours from a structure.

### MSH-09 — Unwired cold-start helper

`coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:641-648`) has no live caller; the operative effect is `COLD_START_UPSET_PCT = 0.05` in `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:64,121-129`). Fix: call the helper in the tick or correct `lat.md/machinery-labor#Machinery wear`; add `coldStartRiskPct` to `get_machinery_status`.

### MSH-12 — Event damage leaves resale stale

`src/farmbench/engine/events.ts:211-216` sets `condition: 0` without recomputing `resaleValueCents`. Probe: condition 0 with resale 1,170,000c; a shop repair then wrote it down to 360,000c. Fix: recompute resale from `fullConditionValueCents` wherever event damage writes condition.

## Verified working (MSH-11)

- `manage_shop` registered once, M/A/E phases, generated schema exposes `action`, `partId`/`part_id`, `quantity`, `machineId`/`machine_id`, `jobId`/`job_id` (`src/farmbench/tools/registry.ts:76,114`; `src/farmbench/tools/registry/shop.ts:22-105`; `src/farmbench/tools/input-schema-fallbacks.json`).
- Parts cost/ETA/on-hand gate and ledger postings work (`src/farmbench/engine/shop.ts:97-174,176-184`); probe: `INSUFFICIENT_INVENTORY` before arrival, success after, part consumed on open.
- Bay-hours cap and readiness gate work (`src/farmbench/engine/shop.ts:231-243,286-299`); probe: `CAPACITY_EXCEEDED` on fifth job, `NOT_READY` on premature completion.
- Real condition gain on completion (`src/farmbench/engine/shop.ts:302-314`); probe: 65→85.
- `shopAlerts` wired into observation (`src/farmbench/engine/observe.ts:936`) and unit-tested (`tests/unit/engine/shop.test.ts:90-109`).
- `buyMachine`/`sellMachine`/`leaseMachineCostCents` are intentionally unwired helpers (`src/farmbench/engine/equipment-acquisition.ts:1-51`), confirming the shop path does not depend on machine trading.

## Probe evidence

- `probe-maintenance-shop-farmer.ts` — seed 1: orientation, two part orders with ETAs, early `INSUFFICIENT_INVENTORY`, job open/quote, `NOT_READY`, completion, condition and service-hour deltas, quote-basis comparison.
- `probe-maintenance-shop-farmer-2.ts` — seed 1: bay capacity (4 jobs, fifth rejected), NAV before/after repair, `schedule_maintenance` cost/condition reset.
- `probe-maintenance-shop-farmer-3.ts` — seed 1: baseline vs one-repair 401-day outcome and profit delta.
- `probe-maintenance-shop-farmer-4.ts` — seed 1: event-broken machine repaired through the shop and NAV/resale effect.
- `probe-maintenance-shop-farmer-5.ts` — seed 1: `get_upkeep`/`defer_upkeep`/`complete_upkeep` reachability and standard-ruleset visibility.

All probes used `createRun({seed:'1'})` → `createSession` → `invokeTool` from the public dispatcher, with no live model provider.
