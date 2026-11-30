# Stage 5: Task assignment and review/delegation authority — Milker

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Task kinds & binding | `src/farmbench/engine/task-assignments.ts:55,437-447` `TASK_KIND_SPECS` includes `milking:'milker'`; `:458,835` `SPECIALTY_TASK_REQUIREMENTS` gates binding. | source-verified | pass |
| Qualification re-check | `scheduler/index.ts:271-377,1119-1138,1441` rechecks `operatorQualifiedForOperation` at dispatch/resume. | source-verified | pass |
| Review authority | `src/farmbench/engine/delegation.ts#delegateWorkOrder` / `#verifyTask` and `ORG_OWNER_ID` (`:30`); `src/farmbench/engine/labor-system.ts#failedReviewWithholdingCents` escrows pay on failed critical work. | source-verified | pass |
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

A rejected binding does not book hours or mint yield; the review hold is released by a specific enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
