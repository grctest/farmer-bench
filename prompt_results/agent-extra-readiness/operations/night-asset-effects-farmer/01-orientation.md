# Orientation — asset, power and service state

**Audit lens:** night asset effects farmer  
**Stage verdict:** Partial: state exists, no rule-binding view  
**Evidence:** source-verified

## What the design promises

Prompt section 3.1 and `lat.md/scheduler.md#Capital automation:71-73` require the agent to see profiles, power status and service state before each Night.

## What I checked against current source

- `get_automation_status` exposes power and asset state (`tools/registry/operations.ts:986,1028`) (source-verified).
- `lat.md/land-water.md#Farm utilities` defines power prerequisites; `powerAvailable` is the live predicate (`power-system.ts:155`) (source-verified).
- No tool surface reports which assets are bound by an enabled rule before the Night; `boundAssetIdsForRules` (`automation-assets.ts:318`) is internal (source-verified).

## Verdict

Partial: state exists, no rule-binding view.

## Related findings

F1
