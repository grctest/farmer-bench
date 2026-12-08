# Observation-delta-integrity farmer audit

Lens: does `observationDelta` report only real notice/work-order/cash changes that reconcile to `buildObservation`?

- Prompt: `prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`
- Fixed setup: seed 42 (source audit; prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe, model provider, or test chain).

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).** Delta mode is live and wired: `get_observation({mode:'delta'})` is parsed by `observationModeFromArgs` and `observationDelta` is called from the dispatcher transcript path, not only from tests. Work-order and cash/debt/operating-line deltas reconcile exactly to the full observation, and a new day returns the full view. It is incomplete as a truthful change summary: several decision-relevant slices (notably the day transcript, cash-flow wall and opportunities) are never included in `changes`, and `noticeCountDelta` cannot be reconciled against `changes.notices` without the separate `noticesDroppedDelta`.

Technical result: no phantom currency delta and no suppressed work-order change found; some real changes are suppressed.
Economic result: not measured.

Enhancement pass: all four original findings re-derived from current source and confirmed (F-11-02 with a cold-exposure precision note); 0 corrected, 0 invalidated, 1 new Medium finding (delta mode reports observability-projection churn as record changes under noisy/missing). Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.

## Document index

| File | Stage |
| --- | --- |
| [stage-1-tool-exposure.md](stage-1-tool-exposure.md) | `get_observation` registered/routed |
| [stage-2-baseline-view.md](stage-2-baseline-view.md) | before observation fields |
| [stage-3-state-mutation.md](stage-3-state-mutation.md) | one action that changes notice/work-order/cash |
| [stage-4-after-view.md](stage-4-after-view.md) | after observation in delta mode |
| [stage-5-count-reconciliation.md](stage-5-count-reconciliation.md) | notice/work-order count deltas |
| [stage-6-currency-reconciliation.md](stage-6-currency-reconciliation.md) | finance delta vs observation |
| [stage-7-no-change-case.md](stage-7-no-change-case.md) | no-change and new-day behaviour |
| [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | real movements only? |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was verified and what was not |
