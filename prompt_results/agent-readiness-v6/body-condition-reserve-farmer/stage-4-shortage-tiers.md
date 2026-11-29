# Stage 4: Shortage tiers — body-condition-reserve-farmer

## Stage verdict

Partially functional (Medium BC-02)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Tier helpers exist | source-verified |
| Reachable | Realism per-head allocation only | source-verified |
| Executed | `allocateSequentialShares` consumes tiers | source-verified |
| Effective | Condition drift + production loss from real shortfalls | source-verified |
| Observable | Standard status omits tiers (BC-02) | source-verified |
| Settled | Shortfall production effect live | source-verified |
| Repeatable | Deterministic allocation | source-verified |

## Trace (source-verified)

Sequential allocation, hunger/thirst tiers and condition drift produce real production loss, but the tier that drives mortality is published only in realism cohort detail, not in standard `herdStatus` (BC-02).

## Positive path

A realism-detail short herd shows worst tier and affected heads.

## Negative / guard path

A standard-detail short herd hides the tier driving loss (BC-02).

## Exact source symbols

- `engine/livestock-reserves.ts#allocateSequentialShares#hungerTierForShare#thirstTierForShare#conditionDrift`
- `engine/livestock-tick-helpers.ts#herdSufficiency`

## Stage finding

**BC-02 (Medium):** tier view hidden in standard.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
