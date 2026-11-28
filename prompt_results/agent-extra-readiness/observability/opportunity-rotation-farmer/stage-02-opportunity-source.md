# Stage 2 — Opportunity source

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — candidate set is relevance-built, not a fixed catalog prefix..

## What works
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (771–796) maps every `PROFIT_OPPORTUNITIES` entry to a relevance score, filters by `opportunityAvailable`, then sorts by descending relevance with catalog index as tie-break.
- Live caller: `engine/observe.ts#buildObservation` via `visibleValidatedProfitOpportunities` (observe.ts 2523; observe-views.ts 240). A second live caller is `providers/prompt.ts#...` (285).
- Every advertised tool is validated with `validateRegisteredToolReference` (793–794); sell_power_export swaps to the metered export tool when a meter exists (788–792).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/profit-opportunities.ts#visibleProfitOpportunities` with two live call chains (`buildObservation`, provider prompt).

## Stage verdict
PASS — candidate set is relevance-built, not a fixed catalog prefix.
