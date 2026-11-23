# Step 3 — Dated occurrences

Run the same seed twice and compare day-by-day ground truth: weather records, market participants and buyer bids, events, pest pressure, and yield noise must land on the same dates with the same values.

## Probe method (read-only)

A probe script was written outside the repository (`/tmp/opencode/determinism-probe.ts`, not part of the repo) that:

1. Calls `createRun({ seed: '1' })` twice in the same process — the implicit standard path used by the golden test (`tests/golden/noop-run.test.ts:52`).
2. Advances each run through all **1,460** phase ticks with `endPhase`, recording `snapshot(run).stateHash` at every tick.
3. At each Night close (day 1…365) extracts `dailyWeather('1', day)` (`src/farmbench/engine/weather.ts:303`), the climate-resolved `weatherForRunDay` (`weather.ts:1359`), the market price record `state.market.pricesCents`, the seeded cash bid `cashBidCents(state, 'corn', seed)` (`src/farmbench/engine/market-rhythm.ts:132-147`, drawn on the `markets.report` stream), and the active event rows `state.events` (rolled by `rollEvents`, `events.ts:128-150`).
4. Compares the two runs field-by-field and tick-by-tick.

No live provider, no source change. The probe also records the final canonical hash.

## Result summary

| Metric | Run A | Run B | Equal |
|---|---|---|---|
| Per-tick canonical hashes compared | 1,460 | 1,460 | **yes — 0 diffs** |
| Dated-occurrence days compared | 365 | 365 | **yes — 0 diffs** |
| Dated-occurrence fields compared | 8/day (tMax, tMin, precip, resolved tMax, corn bid, corn/soy prices, events, day hash) | same | **yes — 0 diffs** |
| Final canonical hash | `bc088f62869c32921e1c2fef9c5ed23b257252c7612cca63392d2a082b640dfb` | identical | **yes** |

Three independent bun processes produced the same final hash and the same zero-diff result, confirming cross-process determinism. A contrast run at seed `2` produced final hash `657701704e42d882e15c9c2caf5444d4273e18da21c71c8ac180d0311c5d4d55` with different weather, bids and prices on the same days — so the equality at seed `1` is meaningful, not a constant-output artifact.

## Dated-occurrence comparison table — seed `1`, two runs

Sample days across the 365-day season; "Equal" means **all** eight recorded fields (including the per-day state hash) matched. Event rows show `(id, day, phase, startTick)`.

| Day | Run A tMax °C | Run B tMax °C | Run A precip mm | Run B precip mm | Run A corn cash bid | Run B corn cash bid | Run A events | Run B events | Equal |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9.6 | 9.6 | 2.2 | 2.2 | 457 | 457 | `[]` | `[]` | YES |
| 2 | 10.5 | 10.5 | 0 | 0 | 467 | 467 | `[]` | `[]` | YES |
| 30 | 10.2 | 10.2 | 0 | 0 | 450 | 450 | `forage_failure d22 night start87` | identical | YES |
| 60 | 17.3 | 17.3 | 0 | 0 | 427 | 427 | `forage_failure d22 night start87` | identical | YES |
| 90 | 21.5 | 21.5 | 0 | 0 | 472 | 472 | `forage_failure d22 night start87` | identical | YES |
| 120 | 28.8 | 28.8 | 0 | 0 | 488 | 488 | `forage_failure d22 night start87` | identical | YES |
| 150 | 30.0 | 30.0 | 0.8 | 0.8 | 452 | 452 | `forage_failure d22 night start87` | identical | YES |
| 180 | 29.6 | 29.6 | 0 | 0 | 445 | 445 | `forage_failure d22 night start87` | identical | YES |
| 210 | 25.4 | 25.4 | 17.8 | 17.8 | 413 | 413 | `forage_failure d22 …`, `breakdown d201 night start803` | identical | YES |
| 240 | 18.0 | 18.0 | 0 | 0 | 421 | 421 | `forage_failure d22 …`, `breakdown d201 …`, `theft d226 night start903` | identical | YES |
| 270 | 9.6 | 9.6 | 0 | 0 | 456 | 456 | same three events, same starts | identical | YES |
| 300 | 2.7 | 2.7 | 0.3 | 0.3 | 464 | 464 | same three events, same starts | identical | YES |
| 330 | 1.4 | 1.4 | 4.6 | 4.6 | 468 | 468 | same three events, same starts | identical | YES |
| 365 | 6.7 | 6.7 | 0 | 0 | 451 | 451 | same three events, same starts | identical | YES |

Full per-day data for both runs was captured to `/tmp/opencode/det-a.json` and `/tmp/opencode/det-b.json` (outside the repository). The equality test covered all 365 days, not just the sample rows above.

## Buyers, bids, pests, yields and shocks

- **Buyers and bids:** the market price record is produced by `stepMarketPrices` with `markets` stream draws keyed by `rngPhaseCoordinate(yearIndex,'evening','crop',crop)` (`markets.ts:381,411`). The daily corn cash bid is `cashBidCents` on the `markets.report` stream keyed by day and `bid:${crop}` (`market-rhythm.ts:132-147`). Elevator buyer alternatives are deterministically ranked with a `compareCodeUnits(buyerId)` tie-break (`elevator.ts:459-540`). All replay identically in the table above.
- **Events:** `rollEvents` keys each catalog event by `(seed, day, rngPhaseCoordinate(yearIndex, phase, 'event', id))` (`events.ts:128-150`); staged rows land on the same `startTick` in both runs (e.g. `forage_failure` at day 22 / tick 87, `breakdown` at day 201 / tick 803, `theft` at day 226 / tick 903).
- **Pest pressure / yield noise:** `agronomy.yield_noise` is addressed by `(seed, clock.day, phase, 0)` (`perennial-blocks.ts:613`); pest pressure is on `agronomy.pest`. Because the full canonical state hash matches at every tick, these domain values necessarily replay too.
- **Shocks:** supply shocks draw on `supply.shocks` keyed by day/phase (`supply-shocks.ts:32,203`); market report steps on `markets.report` (`market-rhythm.ts:55-61`); both are included in the matched per-day hashes.

## Conclusion

**Dated occurrences: PASS.** The same seed reproduces the same weather, buyers/bids, events and other stochastic occurrences on the same days in repeated in-process and cross-process runs, and a different seed changes them.
