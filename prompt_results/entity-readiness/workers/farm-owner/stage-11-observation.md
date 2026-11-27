# Stage 11 — Observation, status, and the next enabling tool

Verdict: **Partially functional**. Dedicated status tools publish real owner capacity, fatigue, hours and recovery guidance, but the default `buildObservation` view carries no owner block on a healthy owner-only farm because it is gated on injury/lifecycle seam presence.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_owner_status`, `get_wellbeing_status`, `get_action_capacity`, `get_observation` (all generated fallback schemas, no required args). | `tools/registry/observe.ts:1207-1224`, `:1326-1342`; `tools/registry/scheduler.ts:225-264`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | All phase `*` / read-only; always available including night. | `tools/registry.ts:452-468`, `:498-517` | source-verified |
| Handler | `ownerStatusPayload` publishes `fatigue`, `stress`, `sleepDebt`, `capacityMultiplier`, `condition`, `recoveryDaysRemaining`, `blockedCapabilities`; `ownerHoursForState` publishes budget/used. | `engine/wellbeing-system.ts:433-491`; `engine/scheduler/capacity.ts:196-208` | source-verified |
| Engine mutation | None (read-only); `cachedObservation` memoises by state identity/options. | `lat.md/runner-internals.md#Observation and result caching` (committed map); `engine/observe.ts#cachedObservation` | source-verified / committed-artifact |
| Scheduler/Night caller | `get_action_capacity` derives from `capacityResourcesForState` and `ownerStatusPayload` each call; provider loop rebuilds observation per round. | `tools/registry/scheduler.ts:225-264`; `engine/observe.ts` | source-verified |
| Persisted state + invariants | Reads persisted `extendedSystems.wellbeing`, `ownerInjury`, `ownerLifecycle`; `ownerStatusPayload` tolerates absent seams with neutral defaults. | `engine/wellbeing-system.ts:450-490` | source-verified |
| Observation / alert | **Gap:** `buildObservation` adds `owner` only when `ownerInjury !== undefined || ownerLifecycle !== undefined`; opening has neither. Alert layer adds `owner:recovery` only when unavailable. | `engine/observe.ts:1846-1880`; `engine/observe-alerts.ts:1027-1035`; `engine/scenario.ts:514-523` | source-verified |
| Ledger / NAV settlement | Read-only tools do not post; alerts name enabling tools (`rest_until_fit`, `assign_task`, `delegate_work_order`). | `engine/observe-alerts.ts`; `engine/wellbeing-system.ts:493-519` | source-verified |

## Missing from default observation on a healthy farm

`ownerHoursBudget`, `ownerHoursUsed`, `fatigue`, `capacityMultiplier`, span usage (`orgChart().directReports.length`) and blocked work. An agent that only consumes `buildObservation` (not the explicit status tools) cannot see these without an extra call; this is the "hidden state / material agent friction" class. Source-verified: `grep` of `engine/observe.ts` finds owner only at the gated block (`:1862`) and the import (`:505`). The `get_action_capacity` tool does expose the numbers, so recovery is possible once the agent discovers it.

## Gate assessment

- **Exposed / Reachable / Executed / Settled** — pass.
- **Observable / recoverable** — partial: explicit tools fine, default observation gated.
- **Effective / repeatable** — tool effectiveness pass, default view partial; no runtime probe.

Finding: **FO-05** (Medium).
