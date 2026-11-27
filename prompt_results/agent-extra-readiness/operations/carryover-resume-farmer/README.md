# README — Carry-over-resume farmer (bounded resume/cancel)

## Lens
Paused and overdue orders follow bounded resume and cancel rules through public tools and the Night pass.

## Persona
AI agent playing a 365-day season through public tools with `--seed 1`, pausing orders, setting resume conditions and letting days pass to observe bounded auto-resume/auto-cancel and to probe bypasses.

## Deliverables index
- `01-orientation.md` — paused orders, conditions, age visibility
- `02-set-conditions.md` — setResumeConditions persists
- `03-condition-check.md` — resumeConditionsMet gates resume
- `04-auto-resume.md` — autoResumeDecision bounds resume
- `05-machine-hold.md` — MACHINE_HOLD_DAYS honored
- `06-overdue-cancel.md` — OVERDUE_AUTO_CANCEL_DAYS honored
- `07-bypass-probe.md` — generic cancel / night pass bypass
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Conditions, gates and day bounds are live with real callers. The decisive gap is bypass: a generic `cancel_work_order` tool and both Night inline cancel paths cancel paused/overdue orders without `autoResumeDecision`/sunk-cost booking, so the documented state machine is not the only decision path.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
