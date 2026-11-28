# Stage 4 — Slice selection

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — slice rotates with relevance; not a fixed leading slice..

## What works
- `selectObservedOpportunities` (`observe.ts` 618–635) reserves one persona-critical slot (`PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1`, line 87) and fills the rest from the relevance-ordered list.
- `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES = 8` (line 68).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe.ts#selectObservedOpportunities`, `#MAX_OBSERVED_OPPORTUNITIES`, `#PERSONA_CRITICAL_OPPORTUNITY_IDS`.
- runtime-probed: opening slice ids `sell_cull,poultry,crop,livestock_processing,herd,health,bootstrap_herd,soil_test`; later `tax` replaces a lower-relevance entry.

## Stage verdict
PASS — slice rotates with relevance; not a fixed leading slice.
