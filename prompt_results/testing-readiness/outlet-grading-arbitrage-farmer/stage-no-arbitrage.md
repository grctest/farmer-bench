# Stage: no outlet arbitrage

The best price must come from true quality and channel economics, not a missing
gate. Docs: `lat.md/scoring.md#NAV and outcomes`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | all outlets share `sellSpotLot` and `settledLotPriceCents` |
| Reachable | pass | spot, direct, florist, processing entries exist |
| Executed | partial | grade/hold parity yes; moisture/shrink parity no |
| Effective | **fail** | direct pays more for the same wet lot than the elevator |
| Observable/recoverable | partial | only the elevator reports drying/shrink |
| Settled/durable | pass | both settle through the same ledger primitive |
| Repeatable/economical | pass | arbitrage repeats each harvest |

## Per-stage trace

- Shared pricing: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`).
- Shared discount table: `CANONICAL_GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts:82`).
- Elevator-specific deductions: drying fee + scale shrink
  (`markets-tool-sell-spot.ts:520-564`).
- Direct sale omits them (`market-channels.ts:1148-1161`).
- Therefore the outlet with the missing gate is the direct channel, and the
  best price is not explained by quality or channel economics.

## Evidence class

source-verified. Runtime "not re-probed".
