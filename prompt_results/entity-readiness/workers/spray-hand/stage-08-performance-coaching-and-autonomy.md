# Stage 8: Performance, coaching and autonomy — Spray hand

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Performance & skill | `worker-performance.ts:132,163,191`; `workforce.ts:1114-1132` `workerSkillFactor`; `observe-views.ts:2349` performance report. | source-verified | pass |
| Skill differentiation | Skill raises exam pass probability (`workforce.ts:1036-1046`) and grades skill-sensitive settlement (`workerSkillFactor`); low skill lowers both. | source-verified | pass |
| Observation & next enabling tool | `src/farmbench/engine/observe-views.ts:2222-2384` crew view publishes specialty, skill, fatigue, morale, performance, cert attempts/nextAttemptDay, duty status, `parlorQualified`, `noShowProb`, hours and `enablingTool`. | source-verified | pass |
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

The agent sees a performance score and next enabling action (retrain/reassign/replace).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `DRIFT_MIN_WIND_MS`, `MPH_PER_MS`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
