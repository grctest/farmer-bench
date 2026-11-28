# Field quality and NAV

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Works structurally; NAV delta not probed  
**Evidence:** source-verified, committed-artifact

## What the design promises

Prompt 3.6 asks that changing one zone quality move field quality and NAV by the correctly weighted amount.

## What I checked against current source

- `qDayRollup.field` weights zone means by acres (`:1218-1221`) (source-verified).
- `gridQualityFactorFor` feeds scoring (source-verified).
- A prior synthetic NAV probe returned `growingCrops: null`; no seeded tool-driven delta was produced (committed-artifact).

## Verdict

Works structurally; NAV delta not probed.

## Related findings

F1, F4
