# Stage 4 - Night writer

Does the shrink ledger post the loss once and regrade the lot, not merely describe it?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | The Night storage pass is part of the live market system. |
| Reachable | Yes | Every grain/oilseed lot with quantity reaches the shrink block. |
| Executed | Source-verified | `src/farmbench/engine/market-system.ts:495-621`. |
| Effective | Yes | Quantity and value are reduced, grade is rewritten, and the ledger is posted. |
| Observable/recoverable | Partial | Loss is visible through value and the realized-loss observation; there is no per-lot staged notice. |
| Settled/durable | Yes | Balanced ledger entry plus lot write in the same tick. |
| Repeatable/economical | Yes | Runs once in the Night phase of the tick. |

## Per-stage trace

- **Tool/schema:** no direct tool; the Night system owns the write.
- **Registration/availability:** system factory `createMarketSystem` is assembled by the standard system set.
- **Handler:** the Night inventory map in `src/farmbench/engine/market-system.ts:495-621`.
- **Engine mutation:** `quantity = max(0, lot.quantity - loss - heatingLossBu)`; `unitValueCents = lot.valueCents / max(1, lot.quantity)`; `valueCents = round(quantity * unitValueCents)`; grade is recomputed through `grainGradeAfterAging` and `settlementGradeAfterStorage` (`src/farmbench/engine/market-system.ts:579-620`).
- **Scheduler/Night caller:** `clock.phase === 'night'` block (`src/farmbench/engine/market-system.ts:436`).
- **Persisted state/invariants:** inventory quantities stay non-negative; the market realized-loss observation reads postings; the wet clock is independent persisted state.
- **Observation/alert:** `marketRealizedLossObservation` summarizes posted storage/heating/delivery loss (`src/farmbench/engine/market-system.ts:151-187`). Staged lots get no dedicated notice.
- **Ledger/NAV:** `postMarketRealizedLoss` posts `losses` debit / `inventory` credit once per category/day (`src/farmbench/engine/market-system.ts:121-149`), and the storage and heating postings are made at `630-643`. NAV sums `lot.valueCents` (`src/farmbench/engine/scoring.ts:565-569`), so the asset side and the ledger agree.
- **Source symbols:** `postMarketRealizedLoss`; `marketRealizedLossObservation`; `grainGradeAfterAging` (`src/farmbench/engine/markets.ts:1099`); `settlementGradeAfterStorage` (`src/farmbench/engine/elevator.ts:1204`).
- **Evidence class:** source-verified.

## What works

This stage does what the lens asks: the loss is computed once, applied to the lot, regraded, and posted to the ledger in the same Night pass. The NAV read is the reduced lot value, not a stale counter. No finding is raised for the one-time write itself.
