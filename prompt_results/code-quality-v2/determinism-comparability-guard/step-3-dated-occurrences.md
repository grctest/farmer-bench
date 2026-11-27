# Step 3 — Dated occurrences (two-run comparison)

Compare day-by-day ground truth across two fresh processes at `--seed 1`.

## Runtime-probed method

Two independent `bun -e` processes (seed `1`, no model provider) each:
1. called `dailyWeather('1', day)` for days 1/30/90/180/270/365;
2. advanced `createMarketState({corn:500, soybeans:1200})` with `stepMarketPrices(state,'1',day,'evening',0)` — only the evening close mutates prices (`markets.ts:460-470`);
3. called `rollEvents('1', day, 'evening', pYear, 0)` (`events.ts:131-148`) and, separately, sampled the per-day `events` stream draw via `uniform('1','events',day,rngPhaseCoordinate(0,'evening','event','storm'),0)`;
4. folded the whole row set into `canonicalHash`.

Both processes wrote to `/tmp/opencode/det-occ-1.txt` and `det-occ-2.txt`; `diff` was empty and `diff -q` for the event probe was empty.

## Comparison table — run A vs run B (identical)

| Day | tMax °C (A / B) | Precip mm (A / B) | Corn close ¢ (A / B) | Soy close ¢ (A / B) | `events` draw for storm (A / B) | Triggered events at `pYear=1` (A / B) |
|---:|---|---|---|---|---|---|
| 1 | 9.6 / 9.6 | 2.2 / 2.2 | 502 / 502 | 1197 / 1197 | 0.396743 / 0.396743 | breakdown,drought,frost,price_spike (both) |
| 30 | 10.2 / 10.2 | 0 / 0 | 520 / 520 | 1196 / 1196 | 0.852292 / 0.852292 | same 4 (both) |
| 90 | 21.5 / 21.5 | 0 / 0 | 528 / 528 | 1201 / 1201 | 0.280651 / 0.280651 | same 4 (both) |
| 180 | 29.6 / 29.6 | 0 / 0 | 513 / 513 | 1199 / 1199 | 0.715370 / 0.715370 | same 4 (both) |
| 270 | 9.6 / 9.6 | 0 / 0 | 504 / 504 | 1188 / 1188 | 0.322386 / 0.322386 | same 4 (both) |
| 365 | 6.7 / 6.7 | 0 / 0 | 517 / 517 | 1240 / 1240 | 0.595244 / 0.595244 | same 4 (both) |

Whole-row canonical hash: `a237c8f0f4d797d3a5edaf284c0070ac7d12fbeea56fceb173da0ed6c3e1cfc3` in **both** runs. A second probe over weather + named streams produced `ae2e9bdca5df0ab524621e18f2ca0b6638e48e0bb32ea172fc6fd7a6df4af8b4` in both runs.

## Interpretation and limits

- The event trigger probe used `pYear=1`, which forces `pTick=1` (`events.ts:136`) and therefore triggers every catalog entry; it demonstrates identical *dated* event selection, not realistic annual frequency. At realistic `pYear=0.999` no event triggered on the sampled days in either run, and the event stream draws were still identical.
- Buyer bids were sampled via the `markets` close path (`stepMarketPrices`) and `cashBidCents` (`market-rhythm.ts:137-149`) reads the `markets.report` stream; the full buyer/bid surface was **not** enumerated across a 1,460-tick run. No claim is made about unsampled dates.
- Pest pressure and yield noise are driven by named `agronomy.pest` / `agronomy.yield_noise` streams (`rng.ts:11-13`); no whole-season trace of those domains was collected in this audit.

## Proposed fixes

None for the core dated-occurrence path. See F1 for a locale-ordering seam that can affect an agent-visible tool payload digest.
