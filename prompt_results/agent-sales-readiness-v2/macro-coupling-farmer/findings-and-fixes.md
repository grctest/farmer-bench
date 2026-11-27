# Findings and fixes — macro-coupling farmer

Original v2 re-derivation from current source. Every section-4 symbol was opened and its callers traced (with retries around intermittent 9p EIO). The intended `--seed 1` dispatcher/driver probe could not run: every available bun binary failed at launch or on `src/**` reads with `EIO reading ...` / `Input/output error` / `FileSystem.stat/open`. No live model provider was invoked; settlement claims rest on live-caller chains plus `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage docs in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Energy leg hard-coded to zero at all three production call sites; four of eight published betas inert. | 2, 4 |
| F-02 | Medium-High | No macro attribution in observation, notices, NAV or a committed counterfactual; pass-through cannot be proven as agent skill. | 1, 8 |
| F-03 | Medium | Calibrated FSA reference still absent from the coupling base; no beta calibration band (base is now catalog/provenance-backed). | 3, 5 |
| F-04 | Medium | Fallback schemas advertise caller price keys (`sell_spot.priceCents`, `get_input_market.unitPriceCents`) inconsistent with handlers. | 1, 7 |
| F-05 | Low | Missing market seam silently zeroes the commodity leg; benchmark hard-coded to corn. | 3 |
| F-06 | Medium | Read-tool quote can diverge from the charged quote on supplier-price-shock policies. | 4, 6 |
| F-07 | Info (works) | Commodity leg is live end-to-end and caller prices are rejected; `get_input_market` is registered and settled cost reaches cash/inventory. | all |
| F-08 | Info | Fixed-seed runtime probe unreproducible under intermittent EIO; no runtime result fabricated. | all |

---

## F-01 — High — energy leg hard-coded to zero

- **Evidence:** `MACRO_COUPLING_BETAS` (`src/farmbench/engine/input-market.ts:44-51`) publishes energy loadings of 0.25/0.15/0.6/0.05. `macroAdjustedUnitPriceCents` (`:87-109`) declares `energyMovePct = 0` (`:91`) and uses it only at `:103`. All three live callers pass three arguments: `input-market.ts:652-656` (`placeInputOrder`, live via `order_input`), `src/farmbench/tools/registry/market-input-quote.ts:72-76` (`get_input_market`), `src/farmbench/engine/machinery.ts:850-854` (refuel). A retry-verified scan finds no fourth argument anywhere in `src/`. [[lat.md/catalog-domains#Products, markets, and finance]]
- **Effect:** a seeded energy rally never moves diesel/chemical/fertilizer/feed quotes; diesel's 0.6 energy loading — the persona's stated edge — can never fire. Half the published table is decorative.
- **Fix:** add a seeded energy reference move and pass it as the fourth argument at all three sites; add a fixed-seed assertion that an energy-only move changes a diesel quote and the `prepaid_expenses`/`cash` posting. Otherwise delete the energy coefficients and fix the `:63-65` comment. [[lat.md/validity#Calibration and performance]]

## F-02 — Medium-High — no macro evidence surface or counterfactual

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no macro field; notices and NAV buckets (`src/farmbench/engine/scoring.ts:400-444`) carry no beta attribution. `docs/reference/scripted-year-baseline.json:47-336` has no macro mechanic scenario; no macro driver exists under `src/farmbench/runner/`.
- **Effect:** a fixed-seed run cannot show that a 10% corn rally produced a specific input-cash delta, so the agent cannot learn from or be scored on the pass-through.
- **Fix:** add `lastCommodityMovePct`, `lastBetaAttributionCents` and `priceSource` to `Observation`; add a `macro_coupling` scenario asserting the exact cash delta and publish its band. [[lat.md/validity-evidence#Baselines]]

## F-03 — Medium — calibrated reference not wired into coupling

- **Evidence:** `FSA_CALIBRATED_REFERENCE_CENTS` (`src/farmbench/engine/calibrated-finance.ts:230`) is imported by `src/farmbench/engine/fsa.ts:77-78`, `src/farmbench/engine/programs.ts:118` and `src/farmbench/tools/registry/programs.ts:141` only — never by `input-market.ts`. The coupling base is instead `market.priceProfiles['corn'].basePriceCents`, now catalog/provenance-backed (`src/farmbench/engine/scenario.ts:376-398,494`). `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:309-732`) has no macro domain; betas are explicitly provisional (`input-market.ts:36-42`).
- **Effect:** the pass-through is measured against a different anchor than the published FSA price, with no band verifying it.
- **Fix:** either use the calibrated reference as the coupling anchor or surface `baseSource`/`confidence` and add a `macro_coupling` calibration band; register the constants via `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).

## F-04 — Medium — fallback schemas advertise ignored price keys

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` key `tools.sell_spot` contains `priceCents`, but the handler rejects it (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`); shared keys `priceCents`/`salePriceCentsPerKg` are merged into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). Key `tools.get_input_market` contains `unitPriceCents` although the handler ignores all args (`src/farmbench/tools/registry/markets.ts:1217`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a native tool caller following the published schema gets a rejection or a silent no-op, and cannot tell whether its price was honoured.
- **Fix:** regenerate the JSON to drop rejected/ignored price keys for derived-price tools; add a registry assertion that each generated key is read or explicitly deny-listed; return `priceSource:'engine'` on success.

## F-05 — Low — silent zero and corn-only benchmark

- **Evidence:** when `state.market` is undefined the callers pass `0` for price and base (`src/farmbench/engine/input-market.ts:645-648`, `src/farmbench/tools/registry/markets.ts:1226-1227`) and `commodityReferenceMovePct` returns `0` (`:71-79`), with no notice. The benchmark `'corn'` is hard-coded at all three sites (`input-market.ts:649-651`, `registry/markets.ts:1229-1231`, `engine/machinery.ts:847-849`).
- **Effect:** a marketless state silently loses the edge, and soybean/wheat rallies cannot drive any quote.
- **Fix:** emit a structured `MARKET_REFERENCE_MISSING` result and map `price_index` → benchmark commodity with corn as documented default.

## F-06 — Medium — read quote can diverge from charged quote

- **Evidence:** `placeInputOrder` draws a seeded supplier price shock for flagged policies (`src/farmbench/engine/input-market.ts:661-677`) before charging, while `inputMarketQuote` applies only the macro adjustment and supply-shock multiplier (`src/farmbench/tools/registry/market-input-quote.ts:63-76`). Both are live (`registry.ts:147,174`).
- **Effect:** an agent that previews `get_input_market` and then orders can be charged a different unit price with no warning, undermining "see the quote before deciding".
- **Fix:** share one seeded quoter between the read and order paths, or label the read as pre-shock and expose `priceShockEvents` prominently (the field already exists at `market-input-quote.ts:138`).

## F-07 — Info (verified working, no fix required)

- `MACRO_COUPLING_BETAS` resolves to catalog `price_index` keys; `commodityReferenceMovePct` uses the real evening close (`src/farmbench/engine/markets.ts:377,436,441-443`) via `stepMarketPrices` wired at `src/farmbench/engine/market-system.ts:159`.
- Coupled cost reaches cash/prepaid/inventory (`src/farmbench/engine/input-market.ts:782-807,827,934`) and refuel (`src/farmbench/engine/machinery.ts:843-854`).
- `get_input_market` is registered (`src/farmbench/tools/registry/markets.ts:1211-1259`, `src/farmbench/tools/registry.ts:147`) and tested (`tests/unit/w1-input-market.test.ts:35-50`).
- Caller prices are rejected on sales (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`) and settlement uses engine/lot values (`src/farmbench/engine/market-sale-paths.ts:101-153`).
- Four-phase/365-day clock and dual-basis scoring are in place (`src/farmbench/engine/clock.ts:20`, `src/farmbench/core/calendar.ts:30`; [[lat.md/simulation#Phase clock]]).
- **Effect:** the commodity half of the lens is genuinely live, settled and engine-priced; only the energy leg and evidence layer are missing.
- **Fix:** none; preserve these paths when implementing F-01/F-02.

## F-08 — Info — fixed-seed probe unavailable

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading ".../src/farmbench/cli/commands/smoke.ts"`; retries with other binaries returned `Input/output error` or missing paths. Several `src/**` reads also intermittently raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked.
- **Effect:** no fresh runtime trace corroborates the source-derived cash deltas; all findings rest on caller chains plus the committed artifact. No probe result was fabricated.
- **Fix:** re-run `bun run farmbench run --driver scripted_farm_year --seed 1` and a new `macro_coupling` scenario in an environment with intact I/O and attach the transcript to Stage 8.

## Resolved since v1

- **No pre-purchase quote tool (v1 F-02): fixed.** `get_input_market` is registered with a state-grounded handler at `src/farmbench/tools/registry/markets.ts:1211-1259` (registry spread `src/farmbench/tools/registry.ts:147`); quote logic lives at `src/farmbench/tools/registry/market-input-quote.ts:53-142` with regeneration tests in `tests/unit/w1-input-market.test.ts:35-50`.
- **Coupling base was a hard-coded provisional literal (v1 F-03): partly fixed.** Opening market bases and provenance now come from the crop catalog at `src/farmbench/engine/scenario.ts:376-398` and are passed to `createMarketState` at `:494`; the FSA calibrated reference is still a separate path (residual F-03 above).
- **No macro enabling alerts (v1 F-04): fixed.** `src/farmbench/engine/observe-alerts.ts:1414-1416` maps shock/report alerts to `enablingTool: 'get_input_market'`.
- **All reference seeds unprofitable / no floor (v1 F-05): fixed.** `docs/reference/scripted-year-baseline.json:16-44` now shows seeds 2–3 profitable with bidirectionally checked flags ([[lat.md/validity-evidence#Baselines]]); the residual gap is the missing *macro* band, not blanket unprofitability.

## Recommended fix order

1. **F-01** — wire a seeded energy move into all three quotes so the published beta table is honest.
2. **F-06, F-04** — unify preview vs charged quote and make the fallback schemas match handler behavior.
3. **F-02** — add macro observation/attribution and a fixed-seed counterfactual scenario with a published band.
4. **F-03** — anchor or label the coupling base and add a beta calibration band.
5. **F-05** — fail loudly on a missing market and generalize the benchmark beyond corn.
6. **F-08** — re-run fixed-seed probes when the mount is healthy and replace source-only evidence with artifacts.
