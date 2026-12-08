# Opportunity-rotation farmer audit

Lens: opportunities rotate to newly active domains across a pivot season.

## Verdict

**Partially functional.** Rotation is real: `visibleProfitOpportunities` recomputes relevance from live state on every observation, and relevance rises when a domain becomes active (`apiary` 35, `pollination_contract` 32, `dairy`/`poultry` 31, `diversified` 25, `pond` 25, and so on). The bounded slice also matches the documented count: `MAX_OBSERVED_OPPORTUNITIES = 8` and `lat.md/tools.md` says "up to eight". The slice-selection step is where it breaks: it can only ever show one persona-critical lever, and it prepends that lever so the returned list is not in the documented descending-relevance order.

**Enhancement pass:** original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. All three findings re-derived from current source at the cited symbols; runtime not re-probed.

## Technical vs economic result

- Technical: rotation, ordering and slicing are source-verified. See `stage-*.md`.
- Economic: a `--seed 1` pivot season was **not re-probed**; no profit figure is claimed.

## Index

| File | Stage |
| --- | --- |
| `stage-1-tool-exposure.md` | observe tool registered/routed |
| `stage-2-opportunity-source.md` | `visibleProfitOpportunities` build and order |
| `stage-3-active-domain-trigger.md` | new domains generate opportunities |
| `stage-4-slice-selection.md` | fixed leading slice vs rotating |
| `stage-5-count-reconciliation.md` | doc count vs source count |
| `stage-6-action.md` | acting on a surfaced opportunity |
| `stage-7-feedback.md` | feed updates after acting |
| `stage-8-evidence-settlement.md` | 365-day evidence |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | what was and was not verified |

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.
