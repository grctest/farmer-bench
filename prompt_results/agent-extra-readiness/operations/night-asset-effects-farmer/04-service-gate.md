# Service gate

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Capital automation:73` says a worn-out asset stops executing until `serviceAutomationAsset` restores it.

## What I checked against current source

- `serviceAutomationAsset` (`automation-assets.ts:444`) restores condition; exposed as `service_automation` (`tools/registry/operations.ts:904`) (source-verified).
- `wornAssets` dedup (`automation.ts:591`) skips an already-executed/worn asset for the rest of the Night (source-verified).
- Notice-only no-op codes (`automation.ts:54-60`) prevent phantom wear on camera/generator (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: phantom wear
