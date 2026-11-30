# Stage 9: Stockperson duties and interactions with herd and diagnostics — Stockperson

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Persisted duty records | `care.ts#recordCareTask` and `MAX_CARE_TASK_RECORDS` (`care.ts:158`) keep bounded care records per herd; duty completions on standing-duty state. | source-verified | pass |
| Diagnostic readings | BCS/FEC/quarantine/movement readings are partly herd-view values rather than distinct persisted diagnostic fields; `observe-views.ts:1972-2030,2432` publishes health/withdrawal ticks. | source-verified | partially fixed |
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

Duties reach herd state, but not every advertised diagnostic has its own persisted value; downgrade those claims or persist a care record per reading.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
