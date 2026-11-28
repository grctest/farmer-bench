# Zone value

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Works (live in scoring)  
**Evidence:** source-verified

## What the design promises

Prompt 3.5 asks whether `zoneCropValues` is consumed by scoring or left as a test helper.

## What I checked against current source

- `zoneCropValues` (`realism/zone-nav.ts:20`) is live at `scoring.ts#cropAssetValues:1103` (source-verified).
- `computeNav:757` and `scoreFarmRun:968` consume the result (source-verified).
- The prior "test-only" claim is stale (source-verified).

## Verdict

Works (live in scoring).

## Related findings

Now-fixed: test-only claim
