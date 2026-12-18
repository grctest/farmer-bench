# Gate 6 - Observable and actionable

Verdict: **PASS** (with one advisory-only note). Every audited hazard has an agent-visible readout
that discloses cause, severity, affected ids, deadline and an enabling tool before irreversible
loss, and the readouts are derived from persisted state rather than caller claims.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`), `get_observation`, `get_herd_health_status`, `get_welfare_report`, `get_livestock_movements`, `manage_predation action=status`, `manage_herd_work action=status`, `check_rotation` [source-verified] |
| Registration/availability predicate | Reads are phase `'*'` or M/A/E with `available(state)` livestock present [source-verified] |
| Handler | `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`, placeholder-to-reader mapping), `src/farmbench/tools/registry/herd-health.ts` [source-verified] |
| Engine mutation | None (read-only); the builders run `careStatus`, `reserveQualityReport`, `colostrumStatus`, `disposalCompoundingPreview`, `damSideDystociaRisk`, `mineralStatus` [source-verified] |
| Scheduler/Night caller | Night tick produces the alerts consumed by the next observation [source-verified] |
| Persisted state | The same `HerdState`/`FarmState` fields the tick writes; no hidden oracle [source-verified] |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` -> `HerdObservation`; `observe-views.ts` fans in `herdHealthAlerts`, `predationAlerts`, `herdWorkAlerts`, `speciesChoreAlerts`, `advancedReproductionAlerts`; `observe-alerts.ts` fans in `reserveAlerts`, calving-due, colostrum-window, withdrawal and market alerts [source-verified] |
| Recovery action | Every alert names a registered enabling tool (see table) [source-verified] |
| Buyer/disposal result | Sale refusals publish the gate code plus `enablingTool` (`livestockSaleEnablingTool`) [source-verified] |
| Ledger/NAV settlement | Read-only; no posting [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Earliest actionable observation

| Hazard | Earliest readout | Cause/severity/ids/deadline | Enabling tool | Resolves after action? |
|---|---|---|---|---|
| Low feed/water reserve | `reserveAlerts` (`reserve:feed:<id>`, `reserve:water-frozen:<id>`) in observation; `get_herd_status.reserves` + `herdRationStatus` | days remaining, frozen %, herd id; severity high under one day | `manage_livestock` (feed), `manage_water` / `manage_water_ops` | Yes - reserve report recomputes from persisted reserves |
| Falling condition | `reserve:condition:<id>` from `conditionTrendIsFalling` over the 14-entry BCS history | slope over persisted scores | `get_herd_status` | Yes once trend turns; history is retained (not erased) |
| Overdue bedding/pen cleaning | `careStatus.reasons` (`bedding`, `pen_cleaning_due`) in herd status; `CARE_OVERDUE` notice | days since stamp | `husbandry_task` bedding/clean/pen_cleaning, `manage_livestock action=remediate_pen` | Yes - a new stamp ages out |
| Overstocking | `herdWelfare.issues` (`overstocked`), `spaceScore`, housing `capacityHead` in herd status | head vs cap | `move_herd`, sell | Yes when head/acres change |
| Due health task | `herdHealthAlerts` (`health:<id>:<kind>`, high after 30 days) and `dueHealthTasks`; `get_herd_health_status.due` | task, days overdue, herd id | `run_herd_diagnostic` | Yes - completion stamps `lastDone*` |
| Dystocia risk | `get_herd_status` `dystociaRisk` (`damSideDystociaRisk`) and `calvingDue` on the herd observation; `calving:<id>:due` alert | severity/reasons, due day | `manage_livestock action=assist_birth` / `parturition` | Yes when calved |
| Colostrum window | `colostrum:window:<id>` alert (`give_colostrum`) and `get_herd_status.colostrum` | un-fed count, window age | `give_colostrum` / `manage_livestock action=colostrum` | Yes - `calvesFed` rises; closes at day 2 |
| Disease/quarantine | `HERD_INFECTION` notice, `HERD_PREVALENCE`, `standstill` in herd status, sale `QUARANTINE_BLOCK` | pathogen, severity, prevalence | `call_vet` (script), `treat`, `standstill_status` | Yes - vet clears disease; quarantine releases |
| Withdrawal | `withdrawal` block in herd status, `withdrawalClocks`, sale `WITHDRAWAL_BLOCKED` with `withdrawalCause` | product, ticks/days remaining, treatment id | `manage_livestock action=standstill_status` (read) / wait | Yes when the clock lapses |
| Disposal clock | `get_herd_status.disposalCompoundingPreview`, `DISPOSAL_COMPOUND` notice, `predation:dead-stock:<id>` alert with hours remaining | days late, would-be charge, carcass count | `manage_predation action=dispose` or `husbandry_task dispose` | Yes - dispose task pairs with the death |
| Fire/spill incident | `HERD_FIRE_INCIDENT`/`HERD_SPILL_INCIDENT` notice; incident in state | points, history | `manage_livestock action=clean_incident` | Yes - points drop, residual history kept |
| Uncollected carcasses | `predationAlerts` dead-stock row and `predationRecoveryPath` | count, deadline hours | `manage_predation` | Yes after disposal |
| Weaned calf | `wean` action result `WEAN_NOT_READY` with gate | age/weight | none for `wean` on a normal bought herd (FB-06); `process_livestock` has a weight-derived age fallback | `wean` never becomes eligible |

The one advisory note: `herdDetailNutritionStatus`/`nutritionShareAlerts` (per-head hunger/thirst
tiers) have no live caller; the tick instead publishes the `HERD_HUNGER_THIRST` notice and
`reserveAlerts`. This is a readout gap, not a hidden-truth gap (FB-25).
