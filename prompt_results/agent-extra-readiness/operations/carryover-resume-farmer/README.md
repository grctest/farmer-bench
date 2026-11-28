# README — Carry-over-resume farmer (bounded resume/cancel)

## Lens
Paused and overdue orders follow bounded resume and cancel rules through the public tool surface and the Night pass.

## Persona
AI agent playing a 365-day season through public tools with `--seed 1`, pausing orders, setting resume conditions, and letting days pass to observe bounded auto-resume/auto-cancel and to probe bypasses. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — paused orders, conditions, age visibility
- `02-set-conditions.md` — `setResumeConditions` persists
- `03-condition-check.md` — `resumeConditionsMet` gates resume
- `04-auto-resume.md` — `autoResumeDecision` bounds resume
- `05-machine-hold.md` — `MACHINE_HOLD_DAYS` honored
- `06-overdue-cancel.md` — `OVERDUE_AUTO_CANCEL_DAYS` honored
- `07-bypass-probe.md` — generic cancel / night pass bypass
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
Conditions, gates and day bounds are live with real callers (`autoResumeDecision`, `resumeConditionsMet`, `applyResumeCancel`). The decisive gap is unchanged: generic `cancel_work_order` and both Night inline cancel paths cancel paused/overdue orders without the decision state machine or sunk-cost booking. `isPastAutoCancelThreshold` is now present and used by `autoResumeDecision` and the automation stale path, but the scheduler night path still duplicates the comparator despite docs claiming it is shared.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run; every claim cites `path:symbol` plus live-caller chain.
- **runtime-probed** = a `--seed 1` dispatcher probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is a finding, not a pass.
