# Findings and fixes — flower holiday-demand farmer

Evidence is source-verified unless a probe result is quoted. Defect classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — `marketPriceProvenance` has no callers (Medium, advisory-only)

- Evidence: definition `engine/markets.ts:422-430`; repo-wide caller scan found zero production call sites (the only occurrences are the definition and the fallback constant references at `:408,428`). `createMarketState` stores `priceProvenance` at `:405-408`, but no sale, quote or nightly path reads it.
- Impact: an agent cannot verify from the live surface that a holiday quote came from catalog provenance versus the low-confidence code literal; the provenance field is decorative.
- Fix: include `marketPriceProvenance(state, crop)` in the `get_market_prices`/`quote` tool payloads (`tools/registry/observe.ts:839`, `tools/registry/quotes.ts:203`) and in the sale response so the agent sees the authority behind the pulse price. A new observation field alone is not enough unless a sale tool consumes the same state.

## F-02 — Pulse days and volatility are uncalibrated code literals (Medium, uncalibrated)

- Evidence: `DEFAULT_PRICE_PROFILES.cut_flowers`/`sunflower_flowers` at `engine/markets.ts:344-355` hard-code peaks 45/130 and bases 650/900 with the comment "Provisional magnitudes pending a flower buyer quote" (`:339-343`); volatility literals at `:368-370`; `catalog/data/crops/*.json` marks flower economics `estimate`/`low` (`lat.md/flowers#Catalog identity and units`).
- Impact: holiday timing and amplitude are real cash drivers but not catalog-authoritative, so a season's realized proceeds depend on unverified constants.
- Fix: add per-crop `pre_harvest_peak_day`, `harvest_peak_day` and `daily_volatility` to the crop catalog with provenance, and have `createMarketState` load them (as it already loads base prices at `:383-398`) with the current literals retained only as documented fallbacks. Add a calibration band under `validity/`.

## F-03 — Sale-time expiry reads a nightly flag, not the shelf-life date (Medium, silent default)

- Evidence: `advanceProcessingNight` sets `batch.spoiled` on Night (`engine/value-added-processing.ts:830-837`, caller `labor-system.ts:691`); sale blocks read the flag (`tools/registry/markets.ts:144-148`, `tools/registry/market-channels.ts:660-674`). `gradedLotSaleGate` (`value-added-processing.ts:332-358`) likewise reads `gradedSpoiled` and is wired only to `market-channels.ts:638`.
- Impact: a lot can settle after its dated shelf life if sold before the nightly driver runs; perishability is driver-order dependent rather than lot-date driven.
- Fix: add a clock-vs-`producedDay + shelfLifeDays` check inside `finishedGoodSaleGate` (`value-added-processing.ts:417-451`) and call that gate from all sale outlets before quoting. Keep the nightly write-down as the NAV effect.

## F-04 — No fixed-seed runtime proof; proxy lens only (High, advisory-only evidence)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times, all aborted before dispatch with injected `EIO` on CLI command modules. Registered lens: `proxyLens(marketLens('64-flower-holiday-demand-farmer', 'holiday flower demand pulse (priced proxy)', 650, 300))` at `runner/lifecycle-drivers-environmental.ts:1505-1512`, with `proxyLens` defined at `:1453-1456` as an advisory seam priced proxy.
- Impact: no committed 365-day artifact shows a holiday close being captured into cash, nor an unsold lot being written down, on seed 1.
- Fix: add a non-proxy counterfactual with a pulse-day arm and an off-peak arm dispatching `sell_direct` through `florist_direct` on seed 1, asserting the cash ratio follows the close ratio and that the unsold arm's inventory value falls by 60% after the shelf life. Documentation-only changes do not close this.

## F-05 — Informational: probe environment fault (Info)

- Evidence: five CLI attempts returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<run|archive-run|timeline|report>.ts"`; no engine code was reached.
- Fix: rerun the fixed-seed probe on a host without injected read faults and attach the observed ledger delta to stages 2 and 8.

## Verified working (not findings)

- Flower price profiles and bunch quote units (`markets.ts:216-219,344-355`).
- Deterministic evening-only mean-reverting step with live nightly caller (`markets.ts:460-534`; `market-system.ts:224-240`; `systems.ts:206`).
- Holiday pulse reaches the quoted close through `seasonalMarketFactor` (`:433-457`, `:520-526`).
- Daily capacity cap on the live sale path (`direct-channels.ts:115-126`; `market-channels.ts:713-727`).
- Caller price/close keys reported ignored and unit mismatch fails closed (`markets-tool-sell-spot.ts:95`; `markets.ts:548-563`).
