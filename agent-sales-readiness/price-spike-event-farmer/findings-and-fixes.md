# Findings and fixes — price-spike-event farmer

Severity-ranked findings from a source-verified audit of the price-spike sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, through the dispatcher/registry, canonical tick order, ledger settlement and scoring. The intended fixed-seed `--seed 1` dispatcher/driver probe could not be reproduced because this environment intermittently injects `EIO reading ...` failures on `src/**` files (the full probe failed on `src/farmbench/engine/facade.ts`; the brief records the same on `core/rng.ts`) across every available `bun` binary; no live model provider was used. Effect claims therefore rest on live-caller chains or the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Spike bump only fires when the event rolls on the `evening` phase; ~3 of 4 seeded rolls are inert. | 2, 4–6 |
| F-02 | **Medium-High** | `EVENT_MAGNITUDE_CEILING` is dead; the bump is a hard-coded 15% ignoring magnitude/severity. | 3, 5 |
| F-03 | **Medium** | Bump is a blanket 15% on every crop, not a targeted product event. | 3, 5 |
| F-04 | **Medium** | `sell_spot` fallback schema advertises `priceCents`, which the handler rejects. | 6, 7 |
| F-05 | **Medium** | No price in `buildObservation`, no spike enabling tool, no spike opportunity. | 1, 6 |
| F-06 | **Low** | Event alert lifetime (`>= expiresAtTick`) mismatches `isEventActive` (`<`). | 1, 6 |
| F-07 | Info (verified working, no fix required) | Live event→bump→quote→cash/receivables/NAV/standing chain; caller prices rejected. | all |
| F-08 | **High** | No profitable fixed seed and no spike counterfactual/driver proving NAV impact. | 8 |
| F-09 | **Medium** | Parallel price-spike seams are dead code (`rollEvents`, weather compound step, `stockOutImpact`). | 1–3, 5 |
| F-10 | Info (probe limitation) | Fixed-seed runtime probe unreproducible under EIO; no fabricated results. | all |

---

## F-01 — High — bump only fires on evening-phase rolls

- **Evidence:** `createEventSystem` rolls catalog events on every phase tick with `tickProbability = 1 - (1 - annualProbability) ** (1/1460)` and a phase-addressed draw (`src/farmbench/engine/events.ts:99-126`); it is wired via `events: run.catalog.events` (`src/farmbench/engine/facade.ts:249`, `src/farmbench/runner/dispatcher.ts:395`). The bump in `createMarketSystem` is gated on `priceSpike && newClose` (`src/farmbench/engine/market-system.ts:130-156`); `newClose` (`:142-146`) can only be true when `stepMarketPrices` actually advances, which it does only for `phase === 'evening'` (`src/farmbench/engine/markets.ts:262-265`). Canonical order runs `events` before `markets` (`src/farmbench/engine/tick.ts:18`).
- **Effect:** a `price_spike` rolled in morning/afternoon/night writes an `EventState` and a notice but changes no price. With four phase ticks per day, roughly three quarters of seeded rolls cannot produce the persona's edge. The evening-only `sell_spot` phase (`src/farmbench/tools/registry/markets.ts:163`) further means the bump is written at the close of the only phase in which selling is allowed, so it is never sellable in the same evening.
- **Fix:** decouple the event term from `newClose` — apply the bump whenever `price_spike` is active, or roll market events only on the evening tick; alternatively compute the evening close at the start of the evening phase. Add a fixed-seed test that asserts a bumped close and an elevated `sell_spot` quote for a spike rolled in each of the four phases. [[lat.md/events-markets#Events]]

## F-02 — Medium-High — magnitude ceiling dead; literal 15% bump

- **Evidence:** `EVENT_MAGNITUDE_CEILING = 1.5` (`src/farmbench/engine/events-breadth.ts:58`) has no caller in any of the 526 `.ts` files searched; `eventMagnitude` (`:49-55`) is consumed only by `stockOutImpact`, `eventLossCents` and `summarizeEventBreadth` (`:99,119,145`). `createMarketSystem` does not import the breadth module; its event term is `Math.round(price * 1.15)` (`src/farmbench/engine/market-system.ts:147-156`). [[lat.md/events-markets#Event magnitude and breadth]]
- **Effect:** the documented "bounded magnitude" and ceiling are cosmetic; a `'low'` severity event always receives the same fixed 15% as any severity, and no calibration ties the bump to event magnitude. The agent reading `get_events_summary` sees magnitude 0.80 that has no effect on proceeds.
- **Fix:** derive the multiplier from `eventMagnitude('price_spike', severity)` clamped by `EVENT_MAGNITUDE_CEILING`, thread severity/affected-crop data into `createMarketSystem`, and add a test asserting both the ceiling and severity sensitivity of realized sale price.

## F-03 — Medium — blanket cross-crop bump

- **Evidence:** `marketAfterEvent` maps over every entry of `steppedMarket.pricesCents` and multiplies each by 1.15 (`src/farmbench/engine/market-system.ts:151-154`). The catalog event carries only `affected_systems: ['markets']` (`src/farmbench/catalog/data/events/events.json`), no crop list, and no state seam records a target commodity.
- **Effect:** a "price spike" lifts all commodity profiles at once, so the agent cannot target a specific crop, and the resulting market-wide NAV uplift is not attributable to one market. Stored lots whose settled value already exceeds the spiked quote can realize book value instead (`src/farmbench/engine/market-sale-paths.ts:152-180`), further muddying attribution.
- **Fix:** add affected crop ids to the event payload/seam and multiply only those profiles; persist a per-crop `bumpCentsPerUnit` for observation and audit.

## F-04 — Medium — schema advertises a rejected sale argument

- **Evidence:** `TOOL_ARG_KEYS_BY_NAME['sell_spot']` in `src/farmbench/tools/input-schema-fallbacks.json` includes `priceCents`; `COMMON_TOOL_ARG_KEYS` includes it again (`src/farmbench/tools/input-schema-fallbacks.ts:115,193`); `fallbackArgKeysFor` (`:250-258`) and `registry.ts#fallbackInputSchema` (`src/farmbench/tools/registry.ts:233-247`) publish it as an allowed closed property. The handler rejects it with `INVALID_SALE` / `'spot price is engine-controlled'` (`src/farmbench/tools/registry/markets.ts:185-194`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a schema-conformant agent trying to "pass the observed spike price" burns a round on a rejection instead of selling; the published tool contract contradicts the handler.
- **Fix:** remove `priceCents` from the `sell_spot` fallback entry and add a hand-written closed `inputSchema` (`crop`, `lotId`, `quantity`/`qty`, delivery options); include `allowedArgs` in the rejection data and test schema/handler agreement.

## F-05 — Medium — spike not surfaced at the decision point

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667`) contains no price/close field; the event alert at `:885-892` carries only name/severity/expiry and no `enablingTool`; `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-300`) has no spike-sale entry. The separate `get_market_prices` tool works (`src/farmbench/tools/registry/observe.ts:743-752`) but is not advertised by the observation. [[lat.md/tools#Observations]]
- **Effect:** an agent relying on the default observation cannot tell that the close is elevated or that `sell_spot` is the response; `manage_markets action=bid` returns a noisy bid (`src/farmbench/engine/market-rhythm.ts:132-149`), not the settlement quote. [[lat.md/events-markets#Market report rhythm]]
- **Fix:** add `marketPrices`/`eveningClose` to `Observation`, attach `magnitude`, affected crops, current quote and `enablingTool: 'sell_spot'` to the event alert, and add a spike-sale opportunity gated on an active spike plus a saleable lot.

## F-06 — Low — event alert outlives the bump window

- **Evidence:** `activeEvents` filters with `event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks` (`src/farmbench/engine/observe.ts:881-884`) while `isEventActive` uses `tick < event.expiresAtTick` (`src/farmbench/engine/events.ts:38-39`). A `price_spike` has `duration_ticks: 1` (`src/farmbench/catalog/data/events/events.json`).
- **Effect:** the observation advertises the spike as active for one tick after the market system stops treating it as active — a false "still spiking" cue for a 1-tick event.
- **Fix:** use the same exclusive upper bound in `activeEvents` (or share `isEventActive`) so observation and pricing agree.

## F-07 — Info (verified working, no fix required)

- **Evidence:** live chain verified by caller trace: catalog `price_spike` → `createEventSystem` (`events.ts:84-145`) → `state.events` → `isEventActive` in `createMarketSystem` (`market-system.ts:130-133`) → `×1.15` bump into `state.market.pricesCents` (`:147-161`) → `marketPrice`/`counterpartySalePriceCents` (`:820-833`, `markets.ts:325-327`) → `sell_spot` quote (`tools/registry/markets.ts:201-210`) → `sellSpotLot` cash/receivables and `crop_sales` posting (`markets.ts:423-501`) → `recordSaleReputation` standing (`reputation.ts:154-160`) → NAV via `scoreFarmRun` (`scoring.ts`; [[lat.md/scoring#NAV and outcomes]]). Caller prices are rejected (`tools/registry/markets.ts:185-194`); the 4-phase/1460-tick clock and dual-basis scoring are intact ([[lat.md/simulation#Phase clock]]).
- **Effect:** the core sales mechanics are real and settle balanced ledger entries; this is why the verdict is *Partly* rather than *Not* agent-ready.
- **Fix:** none required; preserve these behaviours when implementing F-01–F-05.

## F-08 — High — no profitable seed; no spike evidence artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots: 1`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] note uncalibrated fixed costs/yields and no enforced profitability floor. No price-spike driver or counterfactual exists in `docs/reference/`, and `PROFIT_OPPORTUNITIES` has no spike entry.
- **Effect:** even a correctly timed spike sale cannot make the published year profitable, and no committed artifact demonstrates the bumped price reaching cash/NAV. The persona's profitability claim is unproven.
- **Fix:** add a `price_spike_response` driver and a labeled counterfactual artifact with a per-crop bump trace; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Calibration and performance]]

## F-09 — Medium — parallel price-spike seams are dead code

- **Evidence:** `rollEvents` and its hard-coded `EVENT_CATALOG` (which lists `price_spike` at `src/farmbench/engine/events.ts:55,59-81`) are referenced only by public-barrel re-exports (`src/farmbench/public/engine-misc.ts:59`, `src/farmbench/public/engine.ts:775`). `stockOutImpact` (`src/farmbench/engine/events-breadth.ts:91-106`) has no caller. The weather compound-disaster `price_spike` step (`src/farmbench/engine/weather.ts:1031-1036`) and `activeCompoundDisasters` (`:1100`) have no production callers. [[lat.md/weather#Climate regimes]]
- **Effect:** multiple published "price spike" mechanics suggest wired behaviour that does not exist; an agent reading public exports or docs could follow a dead seam.
- **Fix:** route each helper through the one live pricing path or delete it; add a coverage test that no exported `price_spike` symbol lacks a production caller.

## F-10 — Info (probe limitation)

- **Evidence:** per the brief, the fixed-seed `--seed 1` dispatcher/driver probe cannot run in this environment: `bun` fails with `EIO reading ".../src/farmbench/core/rng.ts"`. Attempts here reproduced the failure with `EIO reading ".../src/farmbench/engine/facade.ts"` across `/workspace/.tools/bun`, `node_modules/.bin/bun` and `/home/opencode/bun`; the environment also intermittently denies file reads via `ls`, `read` and `grep`. One minimal `bun -e` import printed `probe-ok`, but the full 1460-tick probe never executed.
- **Effect:** no runtime observation of a seed-1 spike, bumped close, or NAV delta is available; all findings are source-verified plus the committed baseline artifact. No probe result was fabricated.
- **Fix:** re-run the seed-1 probe in a healthy environment and publish the trace as an artifact; treat F-01 and F-02 as source-verified until then.

## Recommended fix order

1. **F-01** — make every rolled spike actually bump a close (or constrain rolls to evening), and align sale timing; without this the strategy is mostly inert.
2. **F-02, F-03** — replace the literal blanket 15% with a severity/magnitude-derived, per-crop multiplier bounded by `EVENT_MAGNITUDE_CEILING`.
3. **F-04, F-05, F-06** — make the strategy observable and executable: fix the `sell_spot` schema, add price/quote to observation and a spike opportunity, align alert lifetime.
4. **F-09** — collapse the duplicate dead price-spike seams into one live path.
5. **F-08** — publish a spike counterfactual/driver, calibrate economics and enforce a profitability floor.
6. **F-10** — re-run the fixed-seed probe once the environment permits and reconcile source findings with observed results.
