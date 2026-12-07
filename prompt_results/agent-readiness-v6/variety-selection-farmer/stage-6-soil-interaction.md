# Stage 6 -- Soil interaction

Soil-class ceiling, lime staleness, compaction and stone effects into establishment, cost,
quality and yield.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `get_soil_report`/`get_soil_status` registered |
| Reachable | pass | `*` read tools |
| Executed | pass | factors consumed by yield/quality paths |
| Effective | pass | `soilClassYieldMultiplier`, `limeStalenessYieldFactor`, `compactionYieldFactor`, `stoneDamageProbability` have callers |
| Observable/recoverable | pass | status/report readout |
| Settled/durable | pass | persisted soil state |
| Repeatable/economical | not verified | no run |

## Trace

- Factors: `soilClassYieldMultiplier` / `SOIL_CLASS_YIELD_MULT`
  (`src/farmbench/engine/soil-grading.ts`), `compactionUplift` (`:97`),
  `compactionYieldFactor` (`:221`), `LIME_STALE_SEASONS` (`:397`),
  `limeStalenessYieldFactor` (`:508`), `stoneDamageProbability`.
- Yield: `yieldPotential` / `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts`).
- Observation: `buildObservation` (`src/farmbench/engine/observe.ts`),
  `fieldDecisionProjection` / `noticeEnablingTool`
  (`src/farmbench/engine/observe-alerts.ts`).
- Ledger/NAV: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `computeNav`
  (`src/farmbench/engine/scoring.ts`).
- Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- Source symbol: `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
  `#compactionUplift`, `#limeStalenessYieldFactor`.
- Evidence class: **source-verified**.

## Notes

The fixed soil-class ceiling is separate from pH sufficiency: `soilGradingQualityFactor`
multiplies the class ceiling, compaction, stone and lime-staleness terms independently
(`soil-grading.ts:552`). This stage is fully functional at the source level.
