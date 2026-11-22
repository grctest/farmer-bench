# Stage 2 — Source table

The agent needs `PUBLISHED_ADVICE_SOURCES` to be a real, queryable table whose accuracy, bias, lag and cost are meaningful and comparable before it pays for a read. The table is real and fully exposed through both `get_advice` and `get_info_network`, and the values do drive the noise math. They are not, however, calibrated or connected to any realized outcome: the source comment calls them "provisional and unverified", and no validity band covers information quality.

## What works

- `PUBLISHED_ADVICE_SOURCES` is a concrete eight-entry table at `src/farmbench/engine/info-network.ts:48-129`, with `accuracy` 0.55–0.90, `bias` 0.01–0.20, `lagDays` 0–3, `costCents` 0–50,000 and `sellsRecommendation` flags (`info-network.ts:49-128`). `AdviceSource` types every field (`:22-38`). [[lat.md/information-programs#Advice and rumours]]
- `adviceSource(id)` resolves a source and throws `RangeError` on unknown ids (`info-network.ts:131-140`); `get_advice` catches that and returns `UNKNOWN_ID` with the available list (`src/farmbench/tools/registry/info-advice.ts:92-101`).
- The table is published to the agent twice: as `sources` in `get_advice` no-arg data (`info-advice.ts:60-89`, including `coveredBySubscription`) and as `adviceSources` in the information-network catalogue (`src/farmbench/tools/registry/info-economy.ts:116-124`).
- The published numbers are not decorative inside the read: `adviceObservation` uses `source.accuracy` to scale noise as `(1 - accuracy)` and `source.bias` as a multiplicative tilt (`info-network.ts:302-305`), and `get_advice` returns them alongside the observation (`info-advice.ts:246-248`).

## What is broken or missing for an AI agent

- **Accuracy and bias are unverified.** The table's own comment says "Accuracy and bias are provisional and unverified" (`info-network.ts:44-45`). `CALIBRATION_BANDS` and `B2_CALIBRATION_DOMAINS` (`src/farmbench/validity/calibration.ts:227-240,309-732`) cover weather, soil, recommendations, phenology, stress, harvest, timing and realism — no advice, information or rumour domain. [[lat.md/validity#Calibration and performance]]
- **The documented source-quality score is dead.** `adviceBiasScore` (`:320-325`), `adviceConflictDiscount` (`:328-331`) and `adviceQualityMultiplier` (`:339-347`) are called only by each other and by tests/public re-exports (`src/farmbench/public/engine-misc.ts:82-83`); `get_advice` computes fidelity from `marketSensorMultiplier` / `adviceSubscriptionMultiplier` alone (`info-advice.ts:151-165`). An input-selling agronomist's `sellsRecommendation` is shown to the agent but never discounts its observation.
- **Price signal is corn-only and unqualified.** `get_advice` sets `truth` for `topic:'price'` to `marketPrice(market, marketCrop('corn'))` (`info-advice.ts:131-136`), so the "price advice" table is presented generically while the produced signal is a single commodity. A text-only agent cannot tell which crop the signal prices from the source catalogue.

## How to fix

1. Add an `info` calibration domain with bands for each published source's realized directional accuracy and per-topic error, evaluated on fixed seeds a season at a time; replace "provisional and unverified" in `info-network.ts:44-45` with the measured result.
2. Fold `adviceQualityMultiplier(source.id)` into `fidelityMultiplier` in `get_advice` (`info-advice.ts:162-165`) and keep the discount visible in `data.conflictOfInterest` (`:248`).
3. Accept a `crop` argument in `get_advice` and price the signal from `marketPrice(market, marketCrop(crop))` (`info-advice.ts:133-136`), publishing the priced crop in the response so the advice is interpretable.

## Evidence

Source-verified: `info-network.ts:22-38,44-45,48-140,302-347`; `info-advice.ts:60-101,131-136,151-165,246-249`; `info-economy.ts:116-124`; `calibration.ts:227-240,309-732`; `public/engine-misc.ts:82-83`. Runtime dispatcher probe unavailable (environment EIO), see F-13.
