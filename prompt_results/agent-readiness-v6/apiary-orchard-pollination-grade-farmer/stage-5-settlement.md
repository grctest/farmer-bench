# Stage 5 - Settlement

Goal: the fruit lot grades and settles once at the state-derived value, the apiary fee pays once, and NAV holds both enterprises without a double credit.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_perennial_block`, apiary settlement | committed-artifact |
| Reachable | pass | bearing block required (strawberry only in-season) | source-verified |
| Executed | pass | `harvestBlock` mints the fruit lot; apiary settlement once-keyed | committed-artifact |
| Effective | **partial** | fruit settlement is state-derived and instant-sale, but the spray-breach signal is not part of it; apiary fee is settled from contract state | source-verified (separation) |
| Observable / recoverable | pass | block status and contract inspection | committed-artifact |
| Settled / durable | pass | graded-lot NAV has one authority at `computeNav`; no double credit found | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot`; `src/farmbench/engine/scoring.ts#computeNav`.

## Findings

- **F106-03 (High, economic)** the orchard enterprise is unplayable in one season except strawberry, and no fixed-seed orchard+apiary margin exists.
