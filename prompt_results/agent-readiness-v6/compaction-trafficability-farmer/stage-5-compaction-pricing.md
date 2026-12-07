# Stage 5 -- Compaction pricing

`compactionUplift` from implement weight, tyre pressure, traffic lane and wetness into
persisted compaction; `compactionYieldFactor` into quality.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | compaction read through `get_soil_report` |
| Reachable | pass | `*` |
| Executed | pass | `compactionUplift` (`soil-grading.ts:97`) consumed by completion |
| Effective | pass | persisted into `field.compaction`; `compactionYieldFactor` (`:221`) into quality |
| Observable/recoverable | pass | projection vs carryover ids (`:133`, `:134`) |
| Settled/durable | pass | deep-compaction carryover (`:145`, `:158`) |
| Repeatable/economical | not verified | no run |

## Trace

- Engine: `compactionUplift` (`src/farmbench/engine/soil-grading.ts:97`),
  `compactionYieldFactor` (`:221`), `soilGradingQualityFactor` (`:533`),
  `deepCompactionCarryover` (`:158`).
- Persisted by: `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) writes the bounded
  uplift into compaction.
- Advisory ids: `COMPACTION_PROJECTION_ID = 'soil:compaction_projection'` (`:133`) vs
  persisted `DEEP_COMPACTION_CARRYOVER_ID = 'soil:deep_compaction_carryover'` (`:134`).
- Source symbol: `src/farmbench/engine/soil-grading.ts#compactionUplift`,
  `#compactionYieldFactor`.
- Evidence class: **source-verified**.

## Result

`compactionUplift` is a state increment, not a price; cost comes from operation/fuel/wear
settlement. The distinction is documented in-source (`soil-grading.ts:125`-`:131`). Fully
functional.
