# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 0, Medium 1, Low 0.

F15-01 and F15-03 were re-verified as resolved in current source and are not re-reported. The opportunity-slice persona-critical slot and relevance remain in `visibleProfitOpportunities`.

---

## F15-02 (Medium) - `retire_enterprise target=livestock` orphans linked state

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/diversification.ts#retire_enterprise` livestock branch (665-677); compare the apiary branch (678-697).
- Why: the livestock branch counts herds with `head > 0` and returns `{ ...state, livestock: [] }`. It does not settle or remove linked inventory lots (e.g. pork/meat), queued or active work orders, marketing contracts, or receivables. The apiary branch at least marks contracts `settled`. After the call, the domain deactivates (no herds) but orphaned lots/orders still exist and may keep incurring costs or block invariants. The tool description promises to "remove its assets and records", which is materially misleading for livestock.
- Exact fix: in the livestock branch, mirror the apiary settlement: cancel or settle linked work orders, settle open contracts, and either liquidate or explicitly retain linked inventory with a recorded disposition; return the settled ids and cents in `data`. Add an invariant that no work order or contract references a retired enterprise after retirement.
- Positive regression: retiring a herd with an active work order and an open contract leaves zero linked orders/contracts, records settlement entries, and keeps unrelated enterprises intact.
- Negative regression: retiring when no herds exist still returns `NOT_FOUND` and mutates nothing; a second retire cannot collect twice.

---

## Re-verified resolved (no finding)

- F15-01: the carry-over resume path is live: `setResumeConditions` (`scheduler/carry-over.ts:207`) and `autoResumeDecision` (`:640`) are called from `runScheduler` (`scheduler/index.ts:1646,1750`) and exposed by `registry/scheduler.ts:1158,1232,1294`.
- F15-03: the standard system set stays fixed across pivots (`CANONICAL_SYSTEM_ORDER`, `tick.ts:33`; `standardSystemNames`, `systems.ts:142`); newly present domains advance inside their slots.
