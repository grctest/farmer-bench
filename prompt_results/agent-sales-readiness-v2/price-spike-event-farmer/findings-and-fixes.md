# Findings and fixes — price-spike-event farmer

Original v2 source audit of the price-spike sales loop. Each section-4 symbol was opened in current source and callers traced (roll, breadth/ceiling, market overlay, sale settlement, observation, schema). v1 findings were re-derived. The fixed-seed probe could not run (`bun` EIO on `cli/commands/verify-bundle.ts` and `catalog/loader.ts`); no live model provider was used and no result fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Spike is a 1-tick event; the bump lingers only until the next evening close, with no event-level sale signal at the decision point. | 1, 4, 6 |
| F-02 | Medium-High | Bump is a blanket multiplier on every price key; no affected-crop targeting or per-crop bump provenance. | 3, 5 |
| F-03 | Medium | No spike magnitude/quote/`enablingTool` in event alerts and no spike opportunity; alert lifetime outlives the bump window. | 1, 6 |
| F-04 | Medium | `sell_spot` fallback schema advertises a `priceCents` arg the handler rejects; prompt says "ignored" not rejected. | 7 |
| F-05 | Medium | Premium-graded lots can pay book value instead of the bumped quote, muting the event effect. | 6, 8 |
| F-06 | **High** | No spike counterfactual/driver; seed 1 remains unprofitable and no artifact shows the bump reaching NAV. | 8 |
| F-07 | Low | Parallel `rollEvents` catalog seam and `stockOutImpact` are dead code; compounding weather `price_spike` step not on the live path. | 2, 3 |
| F-08 | Info (works) | Live event→bump→quote→cash/receivables/NAV/standing chain, ceiling/severity scaling, all-alias caller-price rejection. | all |
| F-09 | Info | Fixed-seed probe unreproducible in this environment (`EIO` on `src/**`); no result fabricated. | all |

---

## F-01 — Medium-High — one-tick spike, no capture signal

- **Evidence:** `price_spike` has `duration_ticks:1` (`catalog/data/events/events.json:36`); `isEventActive` uses a half-open window (`events.ts:101-112`). The bump overlay is applied while active and otherwise returns the previous (still bumped) `pricesCents` until the next evening close recomputes from `basePricesCents` (`market-system.ts:187-201`; `markets.ts:400-437`). No `bumpActiveThroughTick` or spike-specific sale alert exists (`observe-views.ts:1677-1683`).
- **Effect:** an agent usually cannot perceive the event at the sale decision point and must rely on a generically elevated quote; the window is short and unexplained.
- **Fix:** publish the bump window and emit a spike alert with `enablingTool:'sell_spot'`; consider a multi-tick duration so a full selling window is covered.

## F-02 — Medium-High — blanket cross-crop bump

- **Evidence:** `marketAfterEvent` multiplies every entry of `basePrices` by `spikeMultiplier` (`market-system.ts:189-201`); the catalog event declares only `affected_systems:['markets']` (`events.json:31-39`), no target commodity.
- **Effect:** a "price spike" lifts all commodities at once, so the agent cannot target a crop and NAV uplift is not attributable to one market.
- **Fix:** add affected crop ids to the event payload/seam, multiply only those profiles and persist a per-crop `bumpCentsPerUnit`.

## F-03 — Medium — spike not surfaced at decision point; alert lifetime mismatch

- **Evidence:** event alerts carry only name/severity/expiry (`observe-views.ts:1676-1683`), `PROFIT_OPPORTUNITIES` has no spike entry (`profit-opportunities.ts:16-300`, generic `sell_spot` at `:308-313`), and `activeEvents` filters `expiresAtTick >= clock.ticks` (`observe-views.ts:1648`) while `isEventActive` uses `<` (`events.ts:110`).
- **Effect:** no default-view cue that a spike is live or that `sell_spot` is the response; a false "still spiking" cue for 1 tick.
- **Fix:** add magnitude/affected crops/current quote/`enablingTool:'sell_spot'` to the alert, a spike-sale opportunity, and share one exclusive upper bound.

## F-04 — Medium — schema/handler and prompt mismatch

- **Evidence:** `sell_spot` rejects caller price aliases (`markets.ts:91-103`; `markets-tool-sell-spot.ts:132-144`) while `COMMON_TOOL_ARG_KEYS` advertises `priceCents` (`input-schema-fallbacks.ts:424,471-478`) and `registry.ts:378-397` publishes the generated schema; `prompt.ts:113` says caller `priceCents` is "ignored" rather than rejected.
- **Effect:** a schema-conformant attempt to "pass the observed spike price" is rejected, burning a round.
- **Fix:** hand-write a closed `sell_spot` schema without price keys, or remove them from the fallback entry, and align prompt wording.

## F-05 — Medium — book value can mute the bump

- **Evidence:** `settledLotPriceCents` treats lot settled value as authoritative when `premiumSignalled` (an explicit non-discount grade qualifies) and uses the grade-adjusted quote only as a floor (`market-sale-paths.ts:101-194`, `:164-185`); harvest lots carry `valueCentsPerUnit = base_price * settledValueFactor` (`crop-completion.ts:1129-1131`).
- **Effect:** a small spike bump may not increase realized cash, so event timing is only conditionally valuable.
- **Fix:** echo `settledPricing.source` and both candidate prices in `sell_spot` data; add a fixed-seed test that a higher bumped quote raises cash for the same lot.

## F-06 — High — no spike evidence artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records seed 1 −470,673c unprofitable, seeds 2/3 profitable, one harvested lot; no spike scenario exists and the scripted driver never reads events (`runner/scripted.ts:685-733`). `[[lat.md/validity-evidence#Baselines]]`
- **Effect:** nothing proves the bump changed cash/NAV, and a regression that makes the overlay cosmetic would pass.
- **Fix:** add a `price_spike_response` driver and a labeled bumped-vs-control counterfactual with per-crop trace and published NAV band.

## F-07 — Low — dead parallel price-spike seams

- **Evidence:** `rollEvents`/`EVENT_CATALOG` (`events.ts:114-152`) are referenced only by public barrels (`public/engine-misc.ts:59`, `public/engine.ts:776`); `stockOutImpact` (`events-breadth.ts:103-118`) has no caller; the weather compound-disaster `price_spike` step is scheduled only through `activeCompoundDisasters` on campaign runs (`createEventSystem:315-336`, not part of standard seed-1).
- **Effect:** multiple published "price spike" mechanics suggest wired behaviour that does not exist in a standard run.
- **Fix:** route each helper through the live market overlay or delete it; add a coverage test that no exported `price_spike` symbol lacks a production caller.

## F-08 — Info (verified working, no fix required)

- Live roll and wiring: `createEventSystem` (`events.ts:231-313`), `systems.ts:162-164`, `dispatcher.ts:392`, `tick.ts:26-40`.
- Phase-independent bump with ceiling/severity: `market-system.ts:150-201`; `events-breadth.ts:56-70`; `events.ts:88-97`; `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382`.
- Quote and settlement: `counterpartySalePriceCents` (`market-system.ts:890-904`), `sell_spot` (`markets-tool-sell-spot.ts:103-673`), `sellSpotLot` cash/receivables (`markets.ts:567-681`), `recordSaleReputation` (`reputation.ts:154-161`), NAV (`observe.ts:1273`).
- Caller-price rejection: `IGNORED_SALE_PRICE_ARGS` (`markets.ts:91-103`) enforced at `markets-tool-sell-spot.ts:132-144`.

## F-09 — Info — fixed-seed probe unreproducible

- **Evidence:** `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → `EIO reading ".../cli/commands/verify-bundle.ts"`; `bun -e "import ... from './src/farmbench/engine/facade.ts'"` → `EIO reading ".../catalog/loader.ts"`. Only `node_modules/.bin/bun` (v1.3.14) available; no live model provider invoked.
- **Effect:** no runtime observation of a rolled spike, bumped close or NAV delta; all findings source-verified or artifact-backed.
- **Fix:** re-run the seed-1 probe in a clean filesystem and publish the trace as an artifact; no code change.

## Resolved since v1

- **v1 F-01 (bump only on evening rolls):** fixed — overlay applies in every phase (`market-system.ts:187-201`) and `newClose` gates only the notice (`:206-224`); unit test asserts all four phases (`tests/unit/engine/p0-markets-core-integrity.test.ts:357-369`).
- **v1 F-02 (`EVENT_MAGNITUDE_CEILING` dead):** fixed — used by `eventMagnitude` (`events-breadth.ts:56-70`) and clamped in `market-system.ts:171-186`, with severity sensitivity tested at `p0-markets-core-integrity.test.ts:370-381`.
- **v1 F-05 (no price in observation):** substantially fixed — `saleableLots` engine quote + `enablingTool:'sell_spot'` at `src/farmbench/engine/observe-views.ts:325-375` and `sell_spot` opportunity at `profit-opportunities.ts:308-313`; residual spike-specific cue is F-03.
- **v1 F-08 (all seeds unprofitable):** substantially fixed — seeds 2/3 profitable per `docs/reference/scripted-year-baseline.json:25-44`; seed 1 and the missing counterfactual remain open (F-06).
- **v1 F-09 (parallel seams dead):** partially fixed — `activeCompoundDisasters` is now called by `createEventSystem` (`events.ts:315-336`); `rollEvents`/`stockOutImpact` remain open (F-07).

## Recommended fix order

1. **F-01, F-03** — make the spike perceivable and sellable at the decision point (window + alert + enabling tool).
2. **F-02** — target affected crops and publish bump provenance so cash effects are attributable.
3. **F-05** — expose why a bumped quote did or did not change proceeds.
4. **F-04** — align the `sell_spot` schema/prompt with the handler.
5. **F-06** — publish the spike counterfactual/driver and re-evaluate seed 1.
6. **F-07** — collapse dead parallel seams.
7. **F-09** — restore runtime probes and re-verify before publication.
