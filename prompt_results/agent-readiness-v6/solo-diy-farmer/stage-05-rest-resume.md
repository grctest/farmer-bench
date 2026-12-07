# Stage 5: Rest and resume

Sleep/Night settlement, carry-over, resume decisions and recovery without hiring.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `resume_work_order`, `activate_work_order`, `end_phase`, `advance_one_day`. |
| Reachable | Verified | Owner-only operator rebinding. |
| Executed | Verified (symbol) | `engine/scheduler/carry-over.ts#autoResumeDecision` (`:640-749`), `#applyResumeCancel` (`:759+`). |
| Effective | Verified | Operator pauses never auto-resume (`:714-723`); past-cap orders cancel with priced sunk cost (`:660-670`); closed windows cancel; unmet gates hold with enabling tool. |
| Observable | Verified | Decision carries `code`, `reason`, `enablingTool`, `restartDelayHours`, `resumeAfterTick`. |
| Settled | Partial | `applyResumeCancel` books losses debit / cash credit only when priced; zero-cost leaves ledger untouched (`:751-757`). |
| Repeatable | Verified | Caps: `MACHINE_HOLD_DAYS` 5, `AUTO_CANCEL_PAUSED_DAYS` 21. |

## Trace

- Public tool/action: resume/activate/phase tools.
- Registration/availability: scheduler group.
- Handler: resume handler rebinds operator and re-checks availability.
- Engine mutation: order status, sunk-cost booking.
- Scheduler/Night caller: `createSchedulerSystem` Night pass.
- Persisted state/invariants: paused day/year, resume conditions.
- Observation/alert: cancel notice with deterministic id.
- Ledger/NAV: losses/cash on priced cancel.
- Source symbol: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
- Evidence class: source-verified.

## Verdict

Partially functional. Resume/cancel policy is implemented and honest about sunk costs; not re-probed at runtime.
