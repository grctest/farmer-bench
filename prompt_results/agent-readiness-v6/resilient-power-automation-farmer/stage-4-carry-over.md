# Stage 4 — Carry-over (resilient-power farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`get_work_order_resume`, `set_resume_conditions`, `resume_work_order`: standing rules/assets persist, paused orders revalidate windows/conditions/resources, stale orders cancel with priced sunk cost, operator pauses not silently auto-resumed.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_work_order_resume:1063`, `set_resume_conditions:1137`, `resume_work_order:1199`. | source-verified |
| Reachable | Resume conditions validated against observed state. | source-verified |
| Executed | `autoResumeDecision:502`, `resumeConditionsMet:144`, `applyResumeCancel:600`. | source-verified |
| Effective | Cancellation posts sunk cost; rules/assets persist across carry-over. | source-verified |
| Observable/recoverable | `get_work_order_resume` and alerts name revalidation needs. | source-verified |
| Settled/durable | Pause/resume markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Stale orders cancel once; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_work_order_resume`, `set_resume_conditions(workOrderId, conditions)`, `resume_work_order(workOrderId)`.
- **Registration/availability:** `scheduler.ts:1063,1137,1199`; `TOOL_REGISTRY:579`.
- **Handler:** scheduler resume handlers.
- **Engine mutation:** `carry-over.ts#autoResumeDecision:502`, `#resumeConditionsMet:144`, `#applyResumeCancel:600`.
- **Scheduler/Night caller:** Night stale-cancel path and auto-resume share the same helper (`carry-over.ts:35`).
- **Persisted state/invariants:** pause conditions/aging; `assertStateInvariants:115`.
- **Observation/alert:** `get_work_order_resume`; enabling tool `get_work_order_resume` surfaced at `scheduler.ts:1381`.
- **Ledger/NAV:** sunk cost posts once via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/scheduler/carry-over.ts:35,144,502,574,600,651`; `src/farmbench/tools/registry/scheduler.ts:1063,1137,1199,1381`.

## Positive path
Pause an order, satisfy conditions, resume; assert revalidated window and successful completion.

## Negative / guard path
Let a paused order go stale; assert cancellation with one priced sunk cost and no silent auto-resume of an operator pause.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
