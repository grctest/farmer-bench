# Stage 4: Scheduling, capacity and duties — Stockperson

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Standing duties | `src/farmbench/engine/workforce.ts:296` `setStandingDuty` with interval/phase assignees; `src/farmbench/engine/task-assignments.ts:440-442` night_check/lambing_watch/feeding_assist are stockperson-bound. | source-verified | pass |
| Night work exposure | `src/farmbench/engine/labor.ts:96-103` `nightWorkExposure`/`nightWorkRecoveryDays`; `src/farmbench/engine/labor-system.ts:1017-1044` Night charges +5 per exposure and burns one recovery night. | source-verified | pass |
| Capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` budgets crew from hired workers and onboarding ramp (`labour-ramp.ts:5,72-80`). | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Duties are rostered with real hours and fatigue; night_work is a work-exposure attribute, not an off-duty simulation.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
