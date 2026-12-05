# 104 Stage 2 — Outage

Question: does the seeded `power_outage` event cut grid power for its documented multi-day window, pause export, and report an actionable incident?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `report_grid_outage` order 79, phase `*` (`operations.ts:1016-1057`); `get_power_status` order 80 (:1058+) | Pass |
| Reachable | Seeded paths: catalog event via `GRID_OUTAGE_EVENT_IDS` incl. `power_outage` (`events.ts:426-429,1138-1170`) and exogenous annual roll (`events.ts:1240-1268`, `GRID_OUTAGE_ANNUAL_PROBABILITY=0.25` :93, `GRID_OUTAGE_DAYS=3` :96) | Pass |
| Executed | Triggered event → `reportGridOutage(base, stormDays, eventId)` or `reportStormGridOutage` (:1141-1147); incident auto-opened with `respond_to_incident` message (:1117-1136) + `STORM_GRID_OUTAGE` notice (:1156-1169). Manual tool validates days 1..`MAX_OUTAGE_DAYS=30` (`power-system.ts:249-255`), ALREADY_OUT unless extend (:258-267) | Pass |
| Effective | `gridUp=false`, `outageDaysRemaining=N` persisted (`power-system.ts:287-305`); Night `advancePowerNight` decrements and restores grid at 0 (:350-381), called from `runNightAutomations` (`automation.ts:805-807`) | Pass |
| Observable | Notices name `refuel_generator`/`buy_automation` enabling tools (events.ts:1166,1265); fuel-exhausted notice with `refuel_generator` (`power-system.ts:387-404`) | Pass |
| Settled/durable | Outage state survives ticks via `extendedSystems.power`; cause cleared when remaining hits 0 (:352,374) | Pass |
| Repeatable | Extend path re-arms bounded outage; second event while out is refused ALREADY_OUT (non-destructive) | Pass |

**Gap (F104-01, Medium): export is not paused when a generator carries the farm load.** `settlePowerExport` refuses only when `!powerAvailable(state)` (`power-system.ts:624-634`); `powerAvailable` (:215-224) is true during an outage if `generatorUsable` and generator kW ≥ installed load. So `sell_power_export` can settle (and zero the meter) while `gridUp=false`, contrary to stage-2 "pauses export" and to the lat claim that settlement refuses with GRID_DOWN during an outage (machinery-labor#Automation and energy entities). Physical grid export during a grid outage should require `gridUp`, not farm-power availability.

Cause integrity (prompt M104-01): **resolved** — unknown causes normalize to `'unclassified'` (`power-system.ts:268-283`) and the tool echoes `ignoredArgs:['cause']` (`operations.ts:1039-1043`). Caller cause is no longer persisted verbatim.

**Stage verdict: Partial (source-verified). Runtime not re-probed.**
