# Findings and fixes — flower holiday-demand farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**. Classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — `marketPriceProvenance` has no callers (Medium, advisory-only) — source-verified

Definition `engine/markets.ts:422-430`; a repo-wide caller scan found zero production call sites. `createMarketState` stores `priceProvenance` at `:405-408`, but no sale, quote or nightly path reads it. An agent cannot verify from the live surface whether a holiday quote came from catalog provenance or the low-confidence code literal.
**Fix:** include `marketPriceProvenance(state, crop)` in `get_market_prices`/quote payloads (`tools/registry/observe.ts`, `tools/registry/quotes.ts:203`) and in the sale response. A new observation field alone does not close this unless a sale tool consumes the same state.

## F-02 — Pulse days and volatility are uncalibrated literals (Medium, uncalibrated) — source-verified

`DEFAULT_PRICE_PROFILES.cut_flowers`/`sunflower_flowers` at `engine/markets.ts:344-355` hard-code bases 650/900c and peaks 45/130 with the comment "Provisional magnitudes pending a flower buyer quote" (`:339-343`); volatility literals at `:368-370`; catalog flower economics are `estimate`/`low` (`lat.md/flowers#Catalog identity and units`). The pulses reach real cash, so a season's proceeds depend on unverified constants.
**Fix:** add per-crop `pre_harvest_peak_day`, `harvest_peak_day` and `daily_volatility` to the crop catalog with provenance, load them in `createMarketState` as it already loads base prices (`:383-398`), and keep literals as documented fallbacks. Add a calibration band under `validity/`.

## F-03 — Sale-time expiry reads a nightly flag, not the shelf-life date (Medium, silent default) — source-verified

`advanceProcessingNight` sets `batch.spoiled` on Night (`engine/value-added-processing.ts:818-890`, flag at `:882-886`); sale blocks read the flag (`tools/registry/markets.ts:144-148`, `tools/registry/market-channels.ts:660-674`). `gradedLotSaleGate` (`:332-358`) likewise reads `gradedSpoiled` and is wired only to `market-channels.ts:638`. A lot can settle after its dated shelf life if sold before the nightly driver.
**Fix:** add a clock-vs-`producedDay + shelfLifeDays` check inside `finishedGoodSaleGate` (`:417-451`) and call it from all sale outlets before quoting; keep the nightly write-down as the NAV effect.

## F-04 — No non-proxy holiday proof; proxy lens only (High, advisory-only evidence) — committed-artifact

`proxyLens` (`runner/lifecycle-drivers-environmental.ts:1453-1456`); lens 64 at `:1505-1512`. `docs/reference/scripted-year-baseline.json` publishes seed-3 **cash** delta **4,946c**, `pass: true` — a priced proxy, not a pulse-day sale vs off-peak sale. No fresh seed-1 probe could run here (F-05).
**Fix:** add a non-proxy counterfactual with a pulse-day and off-peak arm dispatching `sell_direct` through `florist_direct` on seed 1; assert cash ratio follows the close ratio and the unsold arm's inventory value falls by 60% after shelf life.

## F-05 — Runtime probe unavailable (Info, environment fault) — runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run: `bun` absent; `node v26.13.1 --experimental-strip-types` aborts with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... 'bun:'`. No engine defect inferred.
**Fix:** rerun on a host with Bun 1.3.14 and attach the observed ledger delta to stages 3 and 8.

## Now fixed since the original audit (verified, not findings)

- Flower price profiles now exist with holiday peaks (`engine/markets.ts:344-355`): Valentine's day 45 for `cut_flowers`, Mother's day ~130 for `sunflower_flowers` — the old "no flower profile" premise is resolved.
- `MARKET_PRICE_UNITS` (`:216-219`) and `marketPriceUnit` (`:228-240`) pin flower quotes to `bunch`, so a pulse cannot be read as a bushel quote.
- The seeded step is deterministic and evening-only (`:460-534`) with a live nightly caller (`engine/market-system.ts:198`); `seasonalMarketFactor` (`:433-457`) puts the pulse into the close.
- Daily capacity is capped on the live sale path (`engine/direct-channels.ts:115-126`; `tools/registry/market-channels.ts:713-727`), and caller close keys are ignored (`engine/markets.ts:118`; `tools/registry/markets-tool-sell-spot.ts:95`).

## Verified working (not findings)

- `createMarketState` (`:376-408`) loads catalog base prices when supplied and falls back to `DEFAULT_PRICE_PROFILES`.
- Channel capacity/grade/unit agreement is enforced before cash (`tools/registry/market-channels.ts:466-471,497-535`).
- Nightly expiry write-down is a balanced ledger posting (`engine/value-added-processing.ts:844-863`).
