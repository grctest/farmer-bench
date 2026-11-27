# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| High | Night TTL/overdue inline cancels bypass autoResumeDecision and sunk cost | scheduler/index.ts:1898-1914 and :1952-1970 before autoResumePlan at :2004; applyResumeCancel only at :1788 | Route through applyResumeDecisionPlan |
| Medium | Overdue cancel comparator `>` vs paused TTL `>=` | carry-over.ts#overdueCancelDue:430 vs scheduler/index.ts:1901 | Unify via isPastAutoCancelThreshold |
| Medium | Generic reorder_work_order can jump priority past OVERDUE_BUMP_CAP | carry-over.ts#reorderWorkOrder:355-364; tool registry/scheduler.ts:480+ | Bound priority or scope cap documentation |
| Low | No runtime breakdown→repair→reactivate probe | stage 07 source-only | Add --seed 1 dispatcher probe |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
