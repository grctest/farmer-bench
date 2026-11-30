# Stage 1: Identity, specialty definition and how the agent assigns it — Stockperson

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Specialty definition & assignment | `src/farmbench/engine/workforce.ts:29-34` `WORKER_SPECIALTIES`; `:930-950` `setWorkerSpecialty` enforces minSkill and writes `state.workerSeams[].specialty`; `src/farmbench/engine/labor.ts:55-104` `WorkerState` has role/skill/wage/fatigue only. | source-verified | pass / doc drift |
| Exposed — manage_workforce | `src/farmbench/tools/registry/workforce.ts:33-90,213-218` one `manage_workforce` entry (domain `labor`, phase M/A/E) delegates to `setWorkerSpecialty` and `attemptCertification`. | source-verified | pass |
| Operational consumption path | `scheduler/index.ts:238-255` has no stockperson work-order operation; binding is through `src/farmbench/engine/task-assignments.ts:437-447,458,835` `SPECIALTY_TASK_REQUIREMENTS` (night_check, lambing_watch, feeding_assist) and `src/farmbench/engine/workforce.ts:110-119` `SPECIALTY_FOR_CARE_TASK`. | source-verified | partially fixed |
| Routine husbandry authority | `src/farmbench/engine/routine-husbandry.ts:108` `ROUTINE_HUSBANDRY_SPECIALTY='stockperson'`; `:127` enforces the specialty on chore binding. | source-verified | pass |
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

The prompt's `SPECIALTY_FOR_OPERATION` claim is unsupported; the real binding path is task-kinds/care tasks. Fix the prompt or add a stock work-order operation.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
