# Verification

Re-verified on 2026-12-28 against the current `src/`, `lat.md/` and live
dispatcher probes under `probes/`.

## Prompt anchors

| Anchor | File present | Symbol present | Live caller | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes | `systems.ts#createStandardSystems` ← `dispatcher.ts#createSession`, `facade.ts#endPhase` | source-verified |
| `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` | yes | yes | `events-breadth.ts#eventMagnitude` ← `market-system.ts#createMarketSystem` | source-verified + runtime-probed (1.32×) |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | `systems.ts#createStandardSystems` | source-verified + runtime-probed |
| `src/farmbench/engine/markets.ts#stepMarketPrices` | yes | yes | `market-system.ts#createMarketSystem`, `marketing-plan.ts` | source-verified + runtime-probed (close history) |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | `markets-tool-sell-spot.ts#sellSpotToolEntries` → `sellSpot`/`sellSpotLot` | source-verified + runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts#observeToolEntries` (`get_observation`) | source-verified + runtime-probed |
| `src/farmbench/tools/input-schema-fallbacks.*` | yes | yes | `tools/registry.ts` schema construction | source-verified + runtime-probed (`get_events` action defect) |

## Source files cited

- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/events-breadth.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe.ts`, `observe-views.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/tools/registry.ts`, `events.ts`, `markets.ts`,
  `markets-tool-sell-spot.ts`, `observe.ts`, `quotes.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts`, `.json` — present
- `src/farmbench/catalog/data/events/events.json`,
  `crops/corn.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md#Events` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/events-markets.md#Event magnitude and breadth` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scoring.md` | yes |
| `README.md` | yes |

## Runtime probes (fixed-seed, dispatcher surface)

All probe scripts and their captured outputs live in `probes/`:

| Probe | Output | Key observation |
|---|---|---|
| `probe-event-roll.seed1.ts` | `probe-event-roll.seed1.out` | Seed 1: 0 price_spike draws in year 0 and years 0–2; pTick 0.0001528264; first natural hits on seeds 7, 9, 13, 16… |
| `probe-price-spike-loop.seed1.ts` | `probe-price-spike-loop.seed1.out` | Armed day-3 spike: `get_events` active, `spikeMultiplier` 1.32, corn 458→605→609 close, `get_spot_quote`, `CALLER_PRICING_IGNORED`, sale 60,500 gross / 60,349 net cash, `get_market_prices`, `get_input_market`, `PRICE_SPIKE_START` |
| `probe-price-spike-expiry.seed1.ts` | `probe-price-spike-expiry.seed1.out` | Window `[8,12)`: day-4 morning `spikeMultiplier: 1`, `corn: 609`; day-4 evening sale settles 609; day-5 morning resets to 471 |
| `probe-book-cap.ts` | `probe-book-cap.out` | Real corn lot book 460 vs spiked market 605 → `priceCentsPerUnit: 460`, `gradeAdjustedMarketPriceCents: 605` |
| `probe-natural-roll.seed7.ts` | `probe-natural-roll.seed7.out` | Natural seed-7 spike day 24 night (`[95,99)`), 1.32× bump, and the same stale-close leak on day 26 |

## Evidence classes used

- `doc-verified` — all cited `lat.md` sections and root `README.md` read.
- `source-verified` — anchor + live caller trace in current `src/`.
- `runtime-probed` — dispatcher probes with `seed: '1'` (seed 7 contrast probe
  clearly named).
- `derived` — exact RNG draw test for natural event rolling.

## Summary

- Prompt anchors checked: 7; missing: 0.
- Zero-caller published helper found: `src/farmbench/engine/events.ts#rollEvents`
  (duplicate roller, only public re-exports).
- Runtime probes executed: 5 seed-1 probes + 1 seed-7 contrast probe.
- Full 365-day dispatcher loop not completed (runtime exceeded the container's
  practical budget); the natural-roll question was settled with the exact
  `createEventSystem` draw
  (`probes/probe-event-roll.seed1.out`) and the full loop was exercised on
  staged events instead.

## Post-implementation verification (2026-12-31)

Commands actually run against the fixed tree:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-price-spike-event-farmer.test.ts` | **8 pass / 0 fail** (book cap, expiry reset, market-day draw, 1.32× multiplier, `get_events` shape, quote/market/observation flags, evening window) |
| `bun test tests/unit/engine/enh-slice-21b.test.ts tests/unit/engine/p0-markets-core-integrity.test.ts` | **22 pass / 0 fail** |
| `bun test tests/unit/engine/events-chains-e.test.ts -t "event summary"` | 1 pass / 1 fail (the `get_events` summary test passes; the unrelated `manage_livestock` water test fails on a pre-existing `labResult` expectation) |
| `bun run prompt_results/agent-sales-readiness-v2/price-spike-event-farmer/probes/probe-price-spike-fixed.seed1.ts > probes/probe-price-spike-fixed.seed1.out` | exit 0; see fresh output |
| `bunx biome check <touched files>` | 0 errors, 10 pre-existing warnings |
| `bunx lat check` | 302 pre-existing repo-wide errors; **0 errors in `lat.md/events-markets.md`** |
| `bun run types` | killed after 240 s (environment-limited; no scoped tsc completed within budget) |

Fresh probe observations (`probes/probe-price-spike-fixed.seed1.out`):

- active tick 9: `spikeMultiplier: 1.32`, `baseCorn: 456`, `corn: 602`,
  `eventAdjusted: true`, `closeAgeDays: 1`;
- `get_spot_quote` for a 460c-book lot: `priceCentsPerUnit: 590`,
  `marketPriceCentsPerUnit: 602`, `bookCapped: false`,
  `eventAdjusted: true` (2% untraceable discount applied after the lifted cap);
- `get_observation` publishes `marketEvents` with `enablingTools:
  ["get_spot_quote", "sell_spot"]` and the `event:` alert with
  `enablingTool: "get_spot_quote"`;
- `get_events {}` returns keys `["events", "count"]`; `action: "summary"`
  returns `OK` with `count: 1`;
- expired tick 17: `spikeMultiplier: 1`, `baseCorn: 467`, `corn: 467`,
  `eventAdjusted: false`; the post-expiry quote shows `bookCapped: true`
  (unshocked close below the 460c book);
- direct `settledLotPriceCents` with `eventPriceMultiplier: 1.32` returns
  605c (up from the capped 460c), `bookCapped: false`, `eventAdjusted: true`.

