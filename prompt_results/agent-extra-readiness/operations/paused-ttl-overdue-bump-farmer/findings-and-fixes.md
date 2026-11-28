# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| High | Night TTL/overdue inline cancels bypass `autoResumeDecision` and sunk cost | `scheduler/index.ts:1905` and `:1962` before decision plan at `:2004-2027`; `applyResumeCancel` only at `:1788` (source-verified) | Remove inline cancels and route through `applyResumeDecisionPlan`, or call `applyResumeCancel` in those branches |
| Medium | Overdue cancel comparator `>` vs paused TTL `>=` | `carry-over.ts#overdueCancelDue:430` vs `scheduler/index.ts:1901` (source-verified) | Unify via `isPastAutoCancelThreshold` |
| Medium | Generic `reorder_work_order` can jump priority past `OVERDUE_BUMP_CAP` | `carry-over.ts#reorderWorkOrder:355-364`, `registry/scheduler.ts:489-543` (source-verified) | Bound priority or scope the cap documentation to overdue bumps |
| Medium | Generic `cancel_work_order` also bypasses the decision on paused orders | `registry/scheduler.ts#cancel_work_order:449-483` (source-verified + runtime-probed on proposed order) | Gate paused statuses through the decision |
| Low | Night path duplicates the TTL comparator despite docs naming a single helper | `scheduler/index.ts:1901` vs `carry-over.ts#isPastAutoCancelThreshold:39-41` (source-verified + committed-artifact) | Call the helper at `:1901` |
| Low | No runtime breakdown→repair→reactivate probe | `07-resume-probe.md` source-only (source-verified) | Add a `--seed 1` dispatcher probe |

## Now fixed / resolved vs. the prior audit
- **No single auto-cancel comparator helper / off-by-one risk** — resolved: `carry-over.ts#isPastAutoCancelThreshold:39-41` now exists with `>=` and is used by `autoResumeDecision:519` and automation stale cleanup `automation.ts:426`; night and decision numerically agree at 21 days. The stale finding is reduced to the Low "helper not called in night path" item.
- **TTL (21d), bump cap (7), overdue horizon (21d) enforced** — confirmed in source: `carry-over.ts:30,48,57`, `scheduler/index.ts:1901,1973,1956`.
- **Pause creation with running clock** — confirmed: `carry-over.ts#pausedKindForReason`, `pauseWorkOrder` stamps `pausedDay`/`pausedYearIndex`.

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.
