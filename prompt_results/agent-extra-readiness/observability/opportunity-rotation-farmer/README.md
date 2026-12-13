# Opportunity-rotation audit

Prompt source: `prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md`.
Lens: opportunities rotate to newly active domains across a pivot season.

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live provider, test suite or full check chain was executed; findings
cite `file#symbol` with their caller chain and runtime behaviour is marked
**not re-probed**. Docs read: non-test `lat.md` only
(`tools.md#Observations`, `state-model.md#Active domains`) plus `README.md`.

## Verdict

PASS WITH FINDINGS. The opportunity feed is live, relevance-ranked and
state-driven; a newly active domain that raises a lever's relevance can enter
the eight-slot slice. The claim that cannot be substantiated from source is
that rotation is *guaranteed*: the coverage assertion only proves each lever
has a relevance case, not that it can outrank the permanently high-relevance
set, and no test asserts rotation. The documented count is accurate (eight, not
four).

Severity counts: **1 Medium, 4 Low** (5 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-opportunity-source.md` | 2. Opportunity source |
| `stage-03-active-domain-trigger.md` | 3. Active-domain trigger |
| `stage-04-slice-selection.md` | 4. Slice selection |
| `stage-05-count-reconciliation.md` | 5. Count reconciliation |
| `stage-06-action.md` | 6. Action |
| `stage-07-feedback.md` | 7. Feedback |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (line 22)
- `#visibleProfitOpportunities` (line 1031)
- `#opportunityRelevance` (line 748), `#opportunityAvailable` (line 502)
- `#assertOpportunityRelevanceCoverage` (line 1009)
- `src/farmbench/engine/observe.ts#selectObservedOpportunities` (line 647),
  `#MAX_OBSERVED_OPPORTUNITIES` (line 102), `#buildObservation` (line 3336)
- `src/farmbench/tools/registry/profit-levers.ts` (`get_profit_levers`)
