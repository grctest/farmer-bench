# Asset profiles

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Capital automation:71` says profiles publish capital, maintenance, power and residual-labour bands.

## What I checked against current source

- `AUTOMATION_ASSET_PROFILES` (`automation-profiles.ts:65`, re-exported `automation-assets.ts`) defines each kind (source-verified).
- `buyAutomationAsset` gates purchases on enterprise scale and posts capital (`automation-assets.ts`) (source-verified).
- The definition/citation drift noted in the prior audit is resolved in current `lat.md` (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: profile citation
