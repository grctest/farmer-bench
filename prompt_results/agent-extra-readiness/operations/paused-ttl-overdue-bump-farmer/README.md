# README — Paused-TTL-overdue-bump farmer (bounded TTL cancel + nightly bump)

## Lens
Paused orders cancel at a bounded TTL while overdue orders get only a bounded nightly priority bump.

## Persona
AI agent pausing orders through breakdowns/operator gaps, counting nights to the TTL, letting work go overdue, watching the nightly priority bump, then repairing machines and reactivating work to test bounded resume.

## Deliverables index
- `01-orientation.md` — paused/overdue status and counters
- `02-pause-creation.md` — breakdown/operator gap creates paused order
- `03-ttl-boundary.md` — AUTO_CANCEL_PAUSED_DAYS enforced
- `04-overdue-bump.md` — OVERDUE_BUMP_CAP bounds nightly bump
- `05-overdue-cancel.md` — OVERDUE_AUTO_CANCEL_DAYS enforced
- `06-resume-decision.md` — autoResumeDecision vs generic cancel
- `07-resume-probe.md` — repair + reactivate within TTL
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
TTL (21d), overdue bump (cap 7) and overdue horizon (21d) are enforced in the Night pass and observable via capacity/status. The decisive gap is bypass: the Night TTL and overdue cancels call `cancelWorkOrder` directly before `autoResumePlan`, skipping `autoResumeDecision` and sunk-cost booking; also a generic `reorder_work_order` can jump priority unbounded.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
