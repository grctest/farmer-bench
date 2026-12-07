# Weed seedbank — verification record

## Fixed evidence setup
- Seed: **42**
- Ruleset: **current** (default)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**

## What was verified (source-verified)
- `advanceWeedSeedbank`, `projectWeedSeedbank`, `decayHerbicideCarryover` bodies
  (`src/farmbench/engine/soil.ts:1249-1340`).
- Live Night-loop caller and writeback (`src/farmbench/engine/agronomy.ts:1425-1441`, `1498-1516`).
- Control writers (`src/farmbench/engine/crop-operations.ts:1128-1152`, `1678-1698`).
- Yield consumption (`src/farmbench/engine/yield.ts:373-382`, `agronomy.ts:1752-1761`).
- Decision + economics + charge + settlement
  (`application-constraints.ts:911-966`, `1620-1630`, `1716-1727`;
  `agronomy.ts:770-812`, `2156-2169`).
- Activation guards (`tools/registry-work-order-activation.ts:848-919`).
- Observation (`tools/registry/observability.ts:390-455`;
  `engine/observe-alerts.ts:2107-2182`; `engine/observe-views.ts:2140-2171`).
- Invariants (`engine/state/invariants.ts:624-642`).

## What could not be verified
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Entity profitability or second-season economic magnitude.
- Dispatcher success for any specific tool call (a source read cannot prove a
  dispatcher path succeeds).
- Whether `weed` work orders are ever pruned (which would silently reset
  work-order-derived resistance) — not established here.

## Queries / commands used
No shell was used (hard constraint). Reads and searches were done with the file
read/grep/glob tools over `src/farmbench`. Representative search patterns:
`advanceWeedSeedbank|decayHerbicideCarryover|projectWeedSeedbank`,
`resistanceFactorAfterSpray|weedToolDecision|WEED_TOOL_ECONOMICS`,
`weedSeedbank|herbicideCarryover`, `MIN_WEED_SEEDBANK_FOR_PASS|weedCompletionCharges`.

## Evidence-class summary
- source-verified: all material claims above.
- committed-artifact: none used.
- runtime-probed: **none** (not authorized).
- historical: none relied on.
