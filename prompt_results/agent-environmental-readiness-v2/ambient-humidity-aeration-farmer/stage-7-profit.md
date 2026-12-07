# Stage 7 — Profit

Does a fixed-seed 365-day year reward weather-aware aeration, or is grain moisture cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | moisture, RH, cost readouts |
| Reachable | Yes | aeration and drying tools |
| Executed | Yes | fan cost and fuel/heat paths |
| Effective | Yes | moisture, grade and value change |
| Observable | Yes | tool data, ledger |
| Settled/durable | Yes | lot and ledger persisted |
| Repeatable/economical | Partial | not re-probed |

## Analysis

- Aeration is weather-driven and costs 120 c per fan-hour (`storage.ts:147`), moving moisture toward a
  weather-derived equilibrium (`drying.ts:809-846`).
- Over-drying docks value and grade (`storage.ts:968-981`); wet holding loses bushels
  (`drying.ts:310-319`).
- Without a persisted dryer, drying fuel is free (`storage.ts:998-999`), which weakens the "don't waste
  dryer fuel" trade-off that defines the lens.

## What works

The weather→moisture→cost→grade chain is real, so a weather-aware strategy has a real payoff.

## What is broken or missing

The free-drying-without-dryer path (F-52-M1) removes a core cost from the optimisation.

## Verdict

**Not verifiable.** A fixed-seed 365-day profit result was not re-probed.

## Source symbols

`src/farmbench/engine/drying.ts#aerateGrainLot`,
`src/farmbench/engine/drying.ts#estimateDrying`. Evidence class: source-verified; runtime not re-probed.
