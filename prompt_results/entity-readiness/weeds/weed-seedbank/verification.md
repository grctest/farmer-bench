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

## Enhancement pass

Re-derived each finding from current source (no runtime probe; setup seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** WS-01 `application-constraints.ts:997-1022`, `registry-work-orders.ts:1003-1053`, `crop-operations.ts:1613`, `:916-921`, `:1620-1630`; WS-02 `agronomy.ts:1417`, `:1425-1436`, `soil.ts:1263`, `crop-operations.ts:1678-1698`, `:1128-1152`; WS-03 `agronomy.ts:1425-1441`, `:1472`, `:1515-1516`; WS-04 `observability.ts:446`, `observe-alerts.ts:2101-2105`, `:2128`.
- **Corrected:** none.
- **Invalidated:** none.
- **New:** none.
- **Fix improved:** WS-02 - `advanceWeedSeedbank`'s `control` term is per-call, not `days`-scaled, so wiring `controlled: weededRecently(...)` into the 4-ticks/day loop would over-control; scale control by `days` or call once per day.
- **Could not re-verify:** terminal-state completion, entity profitability, dispatcher success, and work-order retention - these need a runtime probe, which was not authorized.

Queries used (read/grep only): `advanceWeedSeedbank|decayHerbicideCarryover|projectWeedSeedbank`, `weedToolForOrder`, `herbicideCarryover`, `plantBackAppliedDay|plantBackUntilDay`.

Evidence-class summary for this pass: source-verified 4; runtime-probed none; committed-artifact none; historical none.
