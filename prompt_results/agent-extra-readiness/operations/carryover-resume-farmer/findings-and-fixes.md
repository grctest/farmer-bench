# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| High | Generic `cancel_work_order` bypasses `autoResumeDecision` on paused orders | `tools/registry/scheduler.ts#cancel_work_order:449-483` → `cancelWorkOrder` direct; runtime-probed on `WO-001` (source-verified + runtime-probed) | Gate paused statuses through `autoResumeDecision`+`applyResumeCancel`, or reject with an enabling tool |
| High | Night inline cancels bypass the decision and sunk-cost booking | `scheduler/index.ts:1905` (TTL), `:1962` (overdue) before decision plan at `:2004-2027`; `applyResumeCancel` only at `:1788` (source-verified) | Route both through `applyResumeDecisionPlan` |
| Medium | `isPastAutoCancelThreshold` is not the single night comparator as documented | `scheduler/index.ts:1901` inline `>=`, helper only at `carry-over.ts:519`/`automation.ts:426`; doc `scheduler.md:53` (source-verified + committed-artifact) | Call `isPastAutoCancelThreshold(daysPaused(...))` at `:1901` |
| Medium | Overdue cancel uses strict `>` while paused TTL uses `>=` | `carry-over.ts#overdueCancelDue:430` vs `scheduler/index.ts:1901` (source-verified) | Unify comparators via the shared helper |
| Low | Doc closed gate set omits `lightning_clear` | `scheduler.md:53` vs `carry-over.ts:71,90,84-91` (source-verified + committed-artifact) | Add `lightning_clear` to `lat.md/scheduler.md:53` |
| Low | `NO_OPERATOR` unreachable on morning paths due to external pre-filter | `scheduler/index.ts:1453,1534` pass `operatorAvailable:true` (source-verified) | Consolidate operator availability into `autoResumeDecision` |

## Now fixed / resolved vs. the prior audit
- **Single comparator helper exists now:** `carry-over.ts#isPastAutoCancelThreshold:39-41` was added and is called by `autoResumeDecision:519` and automation stale cleanup `automation.ts:426`. The stale claim "no such single helper" is resolved; the remaining gap is that `scheduler/index.ts` night path still duplicates it.
- **`setResumeConditions`/`resumeConditionsMet` indeed have live callers** (tool at `registry/scheduler.ts:1175`, decision at `carry-over.ts:574`) — confirmed, not a dead-seam finding.

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.
