# Findings and fixes - stale-signal farmer

Ranked by severity. Each finding cites current source; runtime probes used fixed
seed 1 through the play loop.

## SS-1 - High - Cross-topic advice noise reuse leaks hidden yield truth

- **Evidence class:** runtime-probed + source-verified
  (`src/farmbench/tools/registry/info-advice.ts:580-597`,
  `src/farmbench/core/rng.ts:110-123`).
- **What:** the advice noise draw is keyed by `yearIndex`, `phase`, `'advice'` and
  `source.id` only. Topic and subject are absent, so two reads from one source on one
  day/phase share the same uniform draw (scaled by published fidelity and lag). In a
  runtime probe, `price` and `yield` reads from `market_analyst` both stored
  `noise: -0.2796550085290731`.
- **Why it matters:** `price` truth is the public market quote. Solving the price
  observation for the shared noise and substituting it into the yield observation
  recovers the hidden yield truth `sum(cumulativeQuality * acres)` exactly (up to
  2-dp rounding). This defeats the documented guarantee that paid advice cannot reveal
  ground truth.
- **Exact fix:** include topic and subject in the RNG identity, e.g.
  `rngPhaseCoordinate(state.clock.yearIndex, state.clock.phase, 'advice', `${source.id}:${topic}:${subjectId ?? ''}`)`
  (or add a per-request salt derived from `adviceReadId`). Keep the draw stable for a
  retry of the same request; the pending request already persists its noise, so only
  the draw key changes.
- **Regression scenario:** positive - price and yield reads on one day now store
  different noise, and the recovered yield from the price-derived noise no longer
  matches state. Negative - a retry of the same source/topic/subject/day returns the
  same deduplicated request and the same stored noise.

## SS-2 - Low - Error-band scale jumps at |value| = 1

- **Evidence class:** source-verified (`src/farmbench/engine/info-network.ts:453-458`).
- **What:** the bound uses `Math.max(1, Math.abs(rounded))`. For `|value| < 1` the band
  is constant in the value; just above 1 it becomes proportional, so adjacent days that
  straddle 1 produce a discontinuous band and an intersection that can be much wider
  than the published accuracy suggests.
- **Why it matters:** it is not a truth leak (the band never reads the noise), but it
  makes the published interval inconsistent for low-valued topics (yield index, small
  prices).
- **Exact fix:** use a continuous scale such as `Math.max(0.25, Math.abs(rounded))`,
  or document the deliberate floor and its discontinuity in
  `lat.md/information-programs.md#Advice and rumours`.
- **Regression scenario:** positive - values 0.99 and 1.01 now produce a continuous
  band. Negative - the band still never narrows to zero.

## SS-3 - Info - Price cap is clamped twice

- **Evidence class:** source-verified
  (`src/farmbench/engine/market-advice.ts:409, 546-551`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:709-716`).
- **What:** the delivered signal's `capBps` is written from the constant, and both
  `adviceBoundedMultiplier` and `sell_spot` clamp it again with
  `min(ADVICE_SALE_PRICE_CAP_BPS, ...)`.
- **Why it matters:** no bypass exists, but two clamp owners can drift if one is edited.
- **Exact fix:** keep one clamp in `adviceBoundedMultiplier` and have `sell_spot` echo
  the applied multiplier instead of recomputing the cap, or drop `capBps` from
  `PriceSignal` and always read the constant.
- **Regression scenario:** positive - a hand-built signal with `capBps: 99_999` still
  settles within ±1%. Negative - a signal with `capBps: 0` cannot be used to bypass the
  cap entirely.

## Prior-report leads

- Previous F1 (band discontinuity) is still present - re-reported as SS-2.
- Previous F2 (double clamp) is still present - re-reported as SS-3.
