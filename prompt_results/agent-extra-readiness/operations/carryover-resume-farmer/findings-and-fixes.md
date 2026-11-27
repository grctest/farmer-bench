# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| High | Generic `cancel_work_order` bypasses autoResumeDecision on paused orders | registry/scheduler.ts#cancel_work_order:442-477 → cancelWorkOrder directly | Gate paused statuses through autoResumeDecision or reject with enabling tool |
| High | Night inline cancels bypass the decision and sunk-cost booking | scheduler/index.ts:1898-1914 (TTL), :1952-1970 (overdue); applyResumeCancel only at :1788 | Route both through applyResumeDecisionPlan/applyResumeCancel |
| Medium | isPastAutoCancelThreshold is not the single night comparator as documented | scheduler/index.ts:1901 inline `>= AUTO_CANCEL_PAUSED_DAYS`; doc scheduler.md:53 | Call isPastAutoCancelThreshold(daysPaused) at :1901 |
| Medium | Overdue cancel uses strict `>` while paused TTL uses `>=` | carry-over.ts#overdueCancelDue:430 vs scheduler/index.ts:1901 | Unify comparators via shared helper |
| Low | Doc closed gate set omits `lightning_clear` | scheduler.md:53 vs carry-over.ts:71,90 | Add gate to doc |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
