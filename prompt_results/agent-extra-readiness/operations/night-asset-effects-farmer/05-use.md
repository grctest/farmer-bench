# Use — once-per-night wear

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

Prompt section 3.5 asks that `useAutomationAsset` charge wear once per Night, not per call.

## What I checked against current source

- `executeAutomationAsset` calls `useAutomationAsset` only when `didWork` and updates `next` (`automation.ts:134-140`) (source-verified).
- `wornAssets` set prevents a second charge for the same asset even if several rules target it (`automation.ts:590-591`) (source-verified).
- No second wear path exists outside `automation.ts` (source-verified).

## Verdict

Works.

## Related findings

F2 (evidence only)
