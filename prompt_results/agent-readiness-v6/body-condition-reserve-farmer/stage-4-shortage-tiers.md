# Stage 4: Shortage tiers — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift and production loss from real shortfalls.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Tier functions | `hungerTierForShare`, `thirstTierForShare` map 0..1 shares to tiers | source-verified |
| Allocation | `allocateSequentialShares` feeds those tiers per head/cohort | source-verified |
| Sufficiency | `herdSufficiency` derives feed/water shares for the Night tick | source-verified |
| Condition drift | `conditionDrift` moves condition based on sufficiency | source-verified |
| Production loss | Shortfalls reduce production through the herd tick | source-verified |
| Detail split | Tier computation is used by realism per-head allocation, not by standard herd status | source-verified |
| Ledger / NAV | Production loss reaches herd value at settlement | source-verified |
| Invariants | Livestock invariants bound shares/health | source-verified |

## Positive path

A short herd is allocated sequentially, a hunger tier is computed and condition drifts down on the next Night tick.

## Negative / guard path

**BC-02:** in `standard` detail the agent cannot see worst tier or affected heads in herd status, so early warning is weaker than advertised.

## Exact source citations

- src/farmbench/engine/livestock-reserves.ts#hungerTierForShare#thirstTierForShare#allocateSequentialShares#conditionDrift
- src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/tools/registry/foundation.ts#herdStatus

## Evidence labels

**source-verified** for all rows; prior BC-02 lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **BC-02 (Medium):** standard detail lacks tier/head projection.
