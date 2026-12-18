# Gate 6 - Observable and actionable

**Gate question:** do cut-window, moisture, combustion, storage, cover/feed and repair alerts disclose cause, severity, ids, deadline and enabling tool before loss, and does `enablingTool` resolve?

**Verdict: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days. Runtime not re-probed.

## Consequence record

| Alert/readout | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cut window | `manage_forage status`; `get_observation` | Always | Tool/observation | None (advisory) | n/a | Forecast only | `cutWindow {canCut, detail, enablingTool:manage_forage, operation:mow_forage, deferred?}` | Mow or defer | None | None | `forage.ts#forageCutWindow`; `observe.ts:588`; `registry-work-order-forage.ts:272` | source-verified |
| Windrow moisture band | `manage_forage status`; `get_observation` | Windrow live | `projectForageWindrows` | None | n/a | Windrow | `moistureBandReason`, `cureAdvice`, `daysToBaleWindow`, `rainRiskDays`, `safeMoistureBandPct` | Bale/defer | None | Lot value | `forage.ts#projectForageWindrows` | source-verified |
| Rain hit | Status alerts | `rainHits > 0` | `forageAlerts` | None | n/a | Windrow | `forage:rain:<field>` severity low | Bale/salvage | Rain price | Lot value | `forage.ts#forageAlerts` | source-verified |
| Ready to bale | Status alerts | `status === 'ready'` | `forageAlerts` | None | n/a | Windrow | `forage:ready:<field>` severity medium | Bale | None | Lot value | `forage.ts#forageAlerts` | source-verified |
| Combustion risk | `manage_forage status` only | `combustionRiskPct > 0` | `forageAlerts` | None | n/a | Lot | `forage:combustion:<lot>` severity high, message names status/sell_forage | Sell/test | Sale gate | Lot value | `forage.ts:1714-1725` | source-verified - **not in `get_observation`** (F-07-11) |
| Combustion event | Notice wall | After a Night burn | `advanceForageNight` | Burn + posting | Labor Night pass | Ledger, lot | `FORAGE_COMBUSTION` notice; `observe-alerts` maps it to `manage_forage` | Sell remainder | Sale gate | Loss posting | `forage.ts:875-888`; `observe-alerts.ts:4530` | source-verified |
| Bale blocked | Notice + order | Storage full / cap | `forageBaleBlockedNotice` | Requeue + reverse costs | Scheduler | Notice + order | `FORAGE_BALE_BLOCKED` with `blockedCode`, `resumable`, `enablingTool`, detail with `nextStorage`/`sell_forage` | Free storage, rebind | Sell hint | Reversed costs | `forage.ts:1256-1292` | source-verified |
| Storage capacity | `manage_forage status` bands | Always | Tool | None | n/a | n/a | Monthly loss and cost only; **no capacity headroom** | n/a | `STORAGE_FULL` at bale | None | `registry-work-order-forage.ts:350-357` | source-verified (F-07-15) |
| Mower calibration | Notice | Overdue mower on a mow order | `applyCalibrationConsequences` | Windrow quality reduced by `mowerCutQualityLossPct` | Machinery tick | Windrow quality | `MOWER_UNCALIBRATED` message names `calibrate_equipment {kind:'mower'}` | Calibrate | None | Lot value | `machinery-system.ts:1367-1405` | source-verified |
| Baler calibration | Notice | Overdue baler on bale order | `applyCalibrationConsequences` | Intended lot quality cut; lot lookup dead | Machinery tick | None (dead) | `BALER_UNCALIBRATED` | Calibrate | None | Lot value | `machinery-system.ts:1406-1449` | source-verified (F-07-04) |
| Service due | Notice | 100 h / 500 km crossed | `runScheduledMaintenance` | Service posts at Night when cash allows | Machinery Night pass | Machine hours | `SERVICE_DUE` naming `schedule_maintenance` | Schedule/repair | None | Repair ledger | `machinery-system.ts:2680-2711` | source-verified |
| Breakdown | Pause + alert | Bound unit breaks | Machinery tick / observation | Order paused, machine out of service | Machinery tick | Order + machine | `paused_operator` alert naming `repair_machine` and `activate_work_order` (per `lat.md/tools.md`); pause reason | Repair/resume | None | Repair ledger | `machinery-system.ts:553-570`; `observe.ts` | source-verified + committed-artifact |
| Cover/feed budget | `manage_forage budget` response; observation | Budget set | `forageBudgetClosure` | None | n/a | Budget | `coverDays`, `budgetClosure`, `forage:cover` high alert in status; `FORAGE_FEED_COVER_SHORTFALL` notice at purchase | Buy/bale | None | Cash/inventory | `forage.ts:1610-1679, 1726-1735` | source-verified |

Every `enablingTool` above resolves to a registered tool name (`manage_forage`, `calibrate_equipment`, `repair_machine`, `activate_work_order`, `schedule_maintenance`); `enablingTool-integrity` normalizes and validates references (per `lat.md/tools.md`).

## Per-asset decisions

- **Baler:** has service/breakdown/blocked/calibration alerts. The combustion-risk pre-loss alert is not in the observation, and the baler calibration notice describes a lot haircut that does not land.
- **Forage cutter:** has windrow/moisture/rain/cut-window and mower-calibration readouts.
- **Roller:** has roll-window notices; no hazard alert because no hazard exists.
- **Mulcher:** has poor-condition notice; no calibration alert and no safety alert.

## Notes

Cause/ids/enabling tool are generally present. Severity is present only on status alerts, not on notices; deadlines are absent from forage notices. The High gap is the missing pre-loss combustion alert in `get_observation` (F-07-11).
