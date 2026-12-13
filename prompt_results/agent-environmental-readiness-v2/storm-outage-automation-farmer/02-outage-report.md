# Stage 2 - Outage report

Question: can the agent report an outage, and is it bounded and modelled?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`report_grid_outage`** (`src/farmbench/tools/registry/operations.ts:834-877`, phase `*`) takes `days`, `cause` and `extend` and calls `reportGridOutage` (`src/farmbench/engine/power-system.ts:248-331`).
- **It is bounded.** `days` must be a safe integer 1..`MAX_OUTAGE_DAYS` (30) or the call returns `VALIDATION_ERROR` (`power-system.ts:265-272,115`). A second call while already down returns `PRECONDITION_FAILED` (`ALREADY_OUT`) unless `extend: true` (`:275-288`, tool mapping `operations.ts:865-873`).
- **It is modelled.** The call writes `gridUp: false`, `outageDaysRemaining`, `cause` (validated against storm ids, `power_outage`, `unspecified`, `unclassified`; unknown causes become `unclassified` and are echoed in `ignoredArgs`), and applies the derived availability bucket. `get_power_status` then reports `available` from `powerAvailable`.
- **Causes are event-bound in the normal path.** Storms report through `reportStormGridOutage` (`power-system.ts:458-475`) and the background annual roll reports 3 days once per year (`src/farmbench/engine/events.ts:1246-1272`, `GRID_OUTAGE_ANNUAL_PROBABILITY` 0.25 at `:93`).

## What is broken or missing

1. **The manual report is caller-controlled and extendable without limit.** `extend: true` sets `min(30, max(prior, days))` with no fee, cause binding to an active event, or annual cap (`power-system.ts:296-303`), so an agent can keep the grid down all year by re-reporting (SOA-07). The result does disclose remaining days, so it is no longer silent.
2. **There is no penalty for a false report.** `report_grid_outage` can put the grid down when nothing happened (`operations.ts:834-877`), which only harms the reporter but makes the outage state agent-controlled rather than event-controlled.
3. **The reported outage is not tied to the weather.** A caller can report an outage on a clear day or a storm without an outage; the event path and the manual path share state but not cause validation against active events.

## Fixes

- Require `extend` to reference an active event/campaign id (or a persisted outage id) and cap cumulative extension per crop year, with a notice on each extension.
- Either remove `report_grid_outage` from the agent-facing registry (keep it as an operator/test hook) or price a false report (standing/credibility) and document its purpose.
- Expose the outage cause and remaining days in the observation alert (already partly done) so the agent can distinguish a storm outage from a background roll.
