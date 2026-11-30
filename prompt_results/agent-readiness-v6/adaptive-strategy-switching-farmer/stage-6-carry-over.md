# Stage 6 — Carry-over

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; `autoResumeDecision`, paused/overdue orders, Night automation, and whether old enterprises keep incurring costs after a pivot.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Scheduler tools registered once with resume/pause/cancel actions. | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Reachable | Resume requires a paused/overdue order; conditions validated. | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` | source-verified | Pass |
| Executed | `runScheduler` applies `autoResumeDecision`; dispatcher routes resume calls. | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `scheduler/index.ts#runScheduler`; `dispatcher.ts#invokeTool` | source-verified | Pass |
| Effective | Paused work carries across phases with content-addressed idempotency; old domains keep costing until exited. | `src/farmbench/engine/finance-night.ts`; `carry-over.ts` | source-verified | Pass |
| Observable / recoverable | Resume state exposed via `get_work_order_resume`; enabling tools on rejection. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Work orders persist across tick/year boundary; no duplicate posting. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second resume cycle structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four scheduler tools named in scope.
- **Registration / availability predicate:** paused/overdue work order present.
- **Handler:** records resume conditions; resume/cancel mutate work order status.
- **Engine mutation:** work order status and resume conditions persisted.
- **Scheduler / Night caller:** `runScheduler` calls `autoResumeDecision` each tick.
- **Persisted state / invariants:** idempotency via content-addressed keys.
- **Observation / alert:** resume notices with enabling tools.
- **Ledger / NAV / settlement:** no duplicate cost posting; carry-over obligations remain visible.

## Positive path

Pause a work order before a pivot, set resume conditions, advance a day, and resume it with the new enterprise's capacity.

## Negative / guard path

Resume an active/nonexistent order; assert typed rejection with unchanged work order state.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
