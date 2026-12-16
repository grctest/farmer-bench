# Opportunity rotation - agent-readiness audit

Lens: opportunities rotate to newly active domains across a pivot season.
Persona: an AI agent on a fixed-seed (`--seed 1`) pivot season watches the
opportunity feed as new domains activate mid-year.

**Verdict: READY-WITH-GAPS.** Opportunities are recomputed from state every
read and relevance-ordered, with a reserved persona-critical slot, and every
lever id has an enforced relevance case. But the observation keeps only eight,
rotation is by relevance rather than by "new domain first", and no test asserts
that a newly active domain's lever surfaces within a run.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observation + `get_profit_levers`. |
| 2 | Opportunity source | [02-opportunity-source.md](02-opportunity-source.md) | Relevance sort, catalog tie-break. |
| 3 | Active-domain trigger | [03-active-domain-trigger.md](03-active-domain-trigger.md) | Availability reads state, so a pivot can add levers. |
| 4 | Slice selection | [04-slice-selection.md](04-slice-selection.md) | Eight slots, one reserved. |
| 5 | Count reconciliation | [05-count-reconciliation.md](05-count-reconciliation.md) | Doc says eight; source is eight. |
| 6 | Action | [06-action.md](06-action.md) | Each lever resolves to a registered tool. |
| 7 | Feedback | [07-feedback.md](07-feedback.md) | Re-read reflects state; no rotation history. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Coverage enforced; rotation untested. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
