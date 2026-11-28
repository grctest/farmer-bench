# Stage 4: Shortage tiers — body-condition and reserve farmer

## Stage verdict

Partially functional (source-verified), with Medium BC-02.

## Scope

Sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift and production loss from real shortfalls.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Reserve alerts published | source-verified |
| Reachable | Shortfall seam in herd state | source-verified |
| Executed | `allocateSequentialShares` distributes deterministically | source-verified |
| Effective | `hungerTierForShare`/`thirstTierForShare` drive condition drift in realism detail | source-verified |
| Observable | Standard status omits worst tier/affected heads | source-verified |
| Settled | Production loss settled at Night | source-verified |
| Repeatable | Deterministic allocation | source-verified |

## Positive path

A short herd's per-head shares produce the correct hunger/thirst tier and condition drift.

## Negative / guard path

**BC-02:** in `standard` detail the agent cannot see the tier that drives mortality; only cohort/individual detail exposes it.

## Exact source citations

- src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares#hungerTierForShare#thirstTierForShare#conditionDrift
- src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency#settleMortality

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **BC-02 (Medium):** standard-detail tier blindness.
