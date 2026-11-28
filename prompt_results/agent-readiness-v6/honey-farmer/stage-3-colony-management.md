# Stage 3 — Colony management — honey farmer

**Verdict: Fully functional. Evidence: source-verified.**

`feed`/`water`/`treat`/`requeen`/`split`/`reposition` and `stand_upkeep` must verify inventory units, Varroa cost/efficacy, honey condemnation/withdrawal, queen recovery, split ids, move stress and winter loss.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `manage_bees` colony actions, `manage_apiary_upkeep`/`planHiveMove` | `tools/livestock/registry-livestock-bees.ts`, `registry-apiary-upkeep.ts` | source-verified |
| Engine | `engine/bees.ts#updateColony`, `#deriveSplitReady`, `#deriveWinterRisk`, `#effectiveHives`, `#resolveHoneyOversupply` | live observation/settlement callers | source-verified |
| Treatment | `engine/bees-mite-constants.ts`, `engine/calibrated-livestock.ts#CALIBRATED_APIARY`, `engine/food-safety.ts#apiarySaleBlocked`, `#honeyLotHoldUntilTick` | withdrawal lifts residue; held lot retryable | source-verified |
| Capacity | `APIARY_CHORE_PHASE_CAP = 8`, `choreCapacityBound` | enforced and published (`registry-livestock-bees.ts:87`) | source-verified |
| Rejection | stand plan, incompatible species, duplicate ids | specific codes with enabling tools | source-verified |

## Trace

- **Exposed / reachable:** all actions registered; inventory/cash prereqs enforced.
- **Executed / effective:** calibrated Varroa treatment changes colony state and condemned-honey outcome; requeen and split have recovery paths; oversupply resolved by engine.
- **Observable / recoverable:** treatment guard warns before condemnation; chore cap returns `CHORE_CAP_REACHED` with next-phase guidance.
- **Settled / durable:** colony/lot/contract ids unique; invariants hold across Night.
- **Repeatable:** second treatment cycle respects withdrawal.

## What works
Calibrated economics, published chore/colony ceilings, withdrawal holds, actionable rejection recovery.

## What is broken or missing
No colony-management-stage finding.

## How to fix
None required.
