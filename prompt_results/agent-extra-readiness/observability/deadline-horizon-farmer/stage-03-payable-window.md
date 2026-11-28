# Stage 3 — Payable window

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — short payable window present as documented..

## What works
- `observe-views.ts#NEAR_TERM_DEADLINE_DAYS = 3` (line 20) filters obligations and scheduled items into the near-term part of `deadlines` (2995).
- `cashFlow` uses a 14-day horizon (`observe-views.ts` 3094–3117) and a high-severity `cash_flow:payable_wall` alert (3120–3130).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS`, `#buildObservationTail` (2995, 3094–3130).

## Stage verdict
PASS — short payable window present as documented.
