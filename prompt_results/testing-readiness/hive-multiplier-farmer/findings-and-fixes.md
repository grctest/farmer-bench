# Findings and fixes - hive-multiplier farmer

Ranked by severity. One Medium, one Low. (The prompt's `deriveSplitReady` anchor is stale but the concept exists as `splitGate`, so it is not a finding.)

## F-28-01 - Medium - `SPLIT_RECOVERY_DAYS` is unreachable: `lastSplitTick` is never written

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/apiary-gates.ts` lines 16-20 (field declaration), 119-121 (gate read), 132-137 (`splitRecoveryUntilTick`, no caller). The split writer is `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` lines 1152-1183 and never stamps the field.
- **Why:** the documented recovery window (`lat.md/livestock.md#Apiary#Shared apiary gates`) cannot fire because no code sets `lastSplitTick`. A colony that starts large enough can be split repeatedly in the same season segment, each split adding a colony entry and consuming only a package lot. The field and helper exist, so the state model and the docs promise a brake that settlement does not apply.
- **Exact fix:** in the successful split return, stamp the parent (and optionally the daughter) with `lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, rules.requeening_recovery_days ?? SPLIT_RECOVERY_DAYS)` - the gate compares the value to `ticks` as a "recovering until" stamp, so store the until tick, not the split tick. Persist it in the parent entry written at lines 1153-1164. (Alternatively rename the field `splitRecoveryUntilTick` for clarity.)
- **Positive regression:** split a 40,000-bee colony twice: the second call is refused with "colony is inside split recovery" and no state changes.
- **Negative regression:** after 25 days the same colony can split again, and a different, never-split colony is unaffected.

## F-28-02 - Low - `effectiveHives` counts queenless colonies at full weight, multiplying pollination credit

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/bees.ts#effectiveHives` (781-795); consumed by `#pollinationFactor` (688-713).
- **Why:** a fresh split daughter is `queenless` but is credited as a full health-weighted hive for pollination coverage, while honey output is population-weighted. Splitting one healthy colony therefore roughly doubles pollination credit from the same bees until the daughter is requeened or dies from queenless mortality. It is not a phantom identity (the colony exists and the invariant sees it), but it is a billable-hive multiplier bought without viable queens - the economic behaviour the persona probes.
- **Exact fix:** in `effectiveHives`, weight a colony by queen status - e.g. `queenStatus === 'queenright' || queenStatus === 'recovering' ? 1 : 0.25` - or scale by `min(1, population / SPLIT_MIN_POPULATION)` so a halved queenless daughter counts at most half. Keep `pollinationFactor` unchanged.
- **Positive regression:** after one split, total effective hives rise by less than one full hive (daughter discounted) while the parent keeps its credit.
- **Negative regression:** after the daughter is requeued and reaches the recovery cap, it counts fully; an unsplit queenright colony is unchanged.
