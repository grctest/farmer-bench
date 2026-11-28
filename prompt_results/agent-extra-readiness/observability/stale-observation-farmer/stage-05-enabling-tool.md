# Stage 5 — Enabling tool

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — refresh tool named..

## What works
- Every `imageryAlerts` entry sets `enablingTool: 'order_imagery'` (375). Post-fan-in inference in `observe-views.ts` (2965–2976) preserves it.
- Runtime probe: observation at day 16 contained the imagery alert with `enablingTool: order_imagery`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/imagery.ts#imageryAlerts` (375), `engine/observe-views.ts#buildObservationTail` (2965–2976).
- runtime-probed: seed 1 observation included `enablingTool: order_imagery` on the stale alert.

## Stage verdict
PASS — refresh tool named.
