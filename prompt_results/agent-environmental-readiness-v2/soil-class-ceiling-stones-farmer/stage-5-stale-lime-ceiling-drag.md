# Stage 5 — Stale lime ceiling drag

Old lime must stop lifting pH and drag yield response.

## What works
`limeStaleStatus` and `LIME_STALE_SEASONS = 3` (`src/farmbench/engine/soil-grading.ts:301-303,347-365`) now default to a within-horizon window while honoring an explicit three-season request. `crop-completion-harvest.ts:630-640` passes lime state to grading, and `limeStalenessYieldFactor` (`:412,461`) applies the drag; `lat.md/crops.md#Soil` documents the rule. A runtime probe of the field observation found `limeStale`, confirming the state is agent-visible. The former unreachable-within-horizon finding is fixed.

## What is broken or missing for an agent
No tool exposes the exact staleness deadline as a countdown; the agent sees a status but cannot plan a re-test precisely.

## Fix
Publish `limeStaleDueDay` and `limePaybackBeyondHorizon` on the field observation, reusing the existing status helper.

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is fully functional: `limeStaleStatus` (`soil-grading.ts:301-365`) now defaults within the horizon, `crop-completion-harvest.ts:630-640` passes lime state, and `limeStalenessYieldFactor` applies the drag. The former unreachable-lime finding is resolved.
