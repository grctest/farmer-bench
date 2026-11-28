# Orientation — coverage masks, zone acreage, setbacks

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Gap: mask preview absent  
**Evidence:** source-verified

## What the design promises

Prompt 3.1 asks whether the agent sees coverage masks, zone acreage and setback geometry before a half-field pass.

## What I checked against current source

- `get_grid_status` exposes cell geometry/coverage metadata but no decoded mask preview (source-verified).
- Zone acreage is available via zone readers; setback geometry is enforced in `manure-application.ts` (source-verified).
- No tool publishes a worked-vs-headland cell mask (source-verified).

## Verdict

Gap: mask preview absent.

## Related findings

F4
