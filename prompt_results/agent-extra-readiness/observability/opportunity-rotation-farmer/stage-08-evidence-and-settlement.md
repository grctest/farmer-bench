# Stage 8 — Evidence and settlement

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — rotation is live, observable and correct; not cosmetic..

## What works
- A `--seed 1` 365-day driver produced observable rotation (`tax` entering at day 90) and stable 8-entry slices.
- The full-list tool `get_profit_levers` remains available when more than 8 levers are relevant, as documented.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- runtime-probed: six season snapshots (days 40/90/150/220/300/360) from `invokeTool` runs.
- committed-artifact: `lat.md/tools.md#Observations`; `CHANGELOG.md:22` (extra-readiness observation remediation pass).

## Stage verdict
PASS — rotation is live, observable and correct; not cosmetic.
