# Stage 2 — Stop rules (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/compliance-trade.md#Application label checks` and `lat.md/weather.md#Field weather` intend rain and wind cutoffs to stop a spray job mid-run rather than merely annotate it.

## Exposed / reachable / functional — helpers wired, halt absent

- `weatherForSprayStop` (`src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop:226-238`) reads per-field `fieldWeather(dailyWeather(seed, day), ...)` and returns `windKph = windMs*3.6` and `precipMm`.
- `sprayStopBreach` (`:241-258`) compares against the ticket's `stopRule` (`windKphMax`, `rainRisk`) and returns `{breached, reasons}`.
- Both helpers are live: `applySprayWorkOrderCore` computes `stopWeather` at `src/farmbench/engine/crop-operations.ts:757-765` and calls `priceSprayStopBreach` at `:765-774`; `get_spray_stop_status` calls them at `tools/registry/observability.ts:1357-1364`. The old "dead code" finding is resolved.
- An agent **can** avoid a breach by pausing: `pause_work_order` with `reason` containing "weather" maps to `paused_weather` (`engine/scheduler/carry-over.ts#pausedKindForReason:204-220`), and weather-paused orders are recoverable (auto-cancel after 21 days, revalidation on resume). The work-window tool `manage_work_windows` exposes spray status.

## Broken / missing for an AI agent

- There is **no automatic mid-job stop**. `applySprayWorkOrderCore` applies the full spray (efficacy, `sprayApplications`, carryover, REI, weed-seedbank changes) at `crop-operations.ts:663-744`, then prices the breach at `:765-832`. The order completes regardless of the cutoff; the only consequence is an after-the-fact penalty. A wind/rain event does not pause or truncate the pass.
- Nothing in `createSprayWorkOrder` (`tools/registry-work-orders.ts#createSprayWorkOrder`, label checks at `:1125`) refuses or marks a job `proposed` because a cutoff is currently exceeded; `BLOCKING_LABEL_REASONS` (`tools/work-order-label-checks.ts:226-227`) includes only PHI/REI/PLANT_BACK/BUFFER, so wind/rain/rainfast remain advisory at creation.
- The breach is evaluated at **completion day** weather only (`crop-operations.ts:760-764`); a job spanning days is not checked slice-by-slice.

## How to fix

Add a stop gate in the scheduler's per-slice progression (`engine/scheduler/index.ts#runScheduler`) that evaluates `weatherForSprayStop` + `sprayStopBreach` against the active ticket and sets `paused_stop_rule` with `resumeConditions` from `carry-over.ts#setResumeConditions`; re-evaluate at each slice and only complete the remaining fraction when the rule clears. Keep the settlement-day pricing as the consequence for an agent that explicitly overrides the gate.
