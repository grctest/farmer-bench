# Stage 3 - Decay

Does `produceHoldingLoss` change the persisted grade on the Night cadence?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `produceHoldingLoss` is exported and called on Night. |
| Reachable | Yes | Any produce lot with a storage record reaches it. |
| Executed | Source-verified | `src/farmbench/engine/crop-quality.ts:1367-1412`. |
| Effective | Yes | Grade and value are written to the returned lot. |
| Observable/recoverable | Yes | Grade, value and `storageLossPct` are persisted and observable; conditions can be corrected. |
| Settled/durable | Partial | NAV settles the write-down, but no ledger entry records the loss. |
| Repeatable/economical | Yes | Night cadence with a monotonic cumulative-loss guard. |

## Per-stage trace

- **Tool/schema:** `hold_produce` records temperature/RH; the Night agronomy pass ages the lot.
- **Registration/availability:** `hold_produce` is a storage `M/A/E` action (`src/farmbench/tools/registry/storage.ts:2504-2512`).
- **Handler:** `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:1218`), produce branch at `1367-1412`.
- **Engine mutation:** `elapsed = currentDayOrdinal - storedDayOrdinal`; `produceHoldingLoss({ holdingHours: elapsed * 24, temperatureC, relativeHumidityPct })`; a higher `bruisedLoss` converts to `keep = (1 - bruisedLoss)/(1 - previousLoss)` and writes `valueCents`, optional `grade` and `storageQuality.storageLossPct/chillingPct` (`src/farmbench/engine/crop-quality.ts:1396-1411`).
- **Scheduler/Night caller:** `createAgronomySystem` calls it only in the Night phase (`src/farmbench/engine/agronomy.ts:2137-2144`).
- **Persisted state/invariants:** `storageLossPct` is capped 0..1, `chillingPct` is bounded, and the lot value stays non-negative. There is no quantity reduction in this branch.
- **Observation/alert:** postharvest grade and value are read at sale through `effectiveGradeForLot` and the shared sale gates; storage observation shows loss and chilling.
- **Ledger/NAV:** `advanceStoredCropQuality` returns only inventory and receives no ledger. The reduced `valueCents` lowers NAV through `computeNav`'s inventory sum (`src/farmbench/engine/scoring.ts:565-569`), but no `losses`/`inventory` posting is made. This differs from the grain Night shrink, which posts `postMarketRealizedLoss`.
- **Source symbols:** `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts:753`); `advanceStoredCropQuality`; `computeNav`.
- **Evidence class:** source-verified.

## What works

The helper is not advisory-only. On the Night cadence it changes the persisted lot grade (`chilled`/`rotted` when the thresholds fire), reduces the lot's book value, records the cumulative loss and chilling share, and never lets the loss unwind. The value the sale path reads is the decayed value.

## What is broken or missing

The Night write-down is not accompanied by a balanced ledger posting, so the inventory asset in the journal and the summed lot values in NAV diverge. Finding `ENV74-M2`. Holding hours are also computed from whole-day ordinals only, so the decay sees 24-hour steps regardless of phase. Finding `ENV74-L1`.
