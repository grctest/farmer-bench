# Manure and buffers

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Partial: setbacks efficacy-only  
**Evidence:** source-verified

## What the design promises

Prompt 3.4 asks that `bufferMaskBlocked` keep setbacks from being spread even on a partial pass.

## What I checked against current source

- `applyManureToZones` is live (`crop-zone-commit.ts:115`) (source-verified).
- `bufferMaskBlocked` (`:989-996`) has no caller (source-verified).
- Setbacks are enforced through `manureSetbackCheck` efficacy (`:1040-1050`) (source-verified).

## Verdict

Partial: setbacks efficacy-only.

## Related findings

F3
