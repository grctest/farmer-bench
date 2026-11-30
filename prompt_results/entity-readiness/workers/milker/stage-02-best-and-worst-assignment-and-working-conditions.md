# Stage 2: Best and worst assignment and working conditions — Milker

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Skill floor enforced | `src/farmbench/engine/workforce.ts:942-944` returns `SKILL_TOO_LOW` below 0.5; `src/farmbench/engine/scheduler/index.ts:356-360` re-checks the floor at booking/tick. | source-verified | pass |
| Missing specialty blocks parlour | `scheduler/index.ts:347-352` returns false when required specialty absent; `src/farmbench/engine/observe-views.ts:2374-2378` publishes `parlorQualified` so the agent sees the gate before binding. | source-verified | pass |
| Availability, fatigue & Night recovery | `src/farmbench/engine/labor.ts:144-164,289,418` `updateWorkerDay` / `workerAvailable`; `src/farmbench/engine/labor-system.ts:876-893,1020-1044` Night forces `orderHours=0` and applies −12 recovery to ordinary hands; skipped for overtime, injury and outstanding `nightWorkExposure` (+5/chore instead). | source-verified | partially fixed |
| Best/worst conditions | `parlorHoursForState` (`src/farmbench/engine/scheduler/capacity.ts:246-268`) derives hours from herd head/cadence; a serviceable parlor or robotic milker is required — no parlor means no hours reserved. | source-verified | pass |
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

A rested skilled hand works; a sub-0.5 or unassigned hand is refused rather than silently defaulted. Recovery still exempts overtime/injured/night-exposed hands.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
