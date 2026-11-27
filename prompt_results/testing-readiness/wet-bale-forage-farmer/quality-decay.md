# Quality decay

**Verdict: GUARDED.** Both forage lots and analogous stored crops downgrade from persisted state on the same Night clock.

## Design intent

[[lat.md/crops.md#Forage enterprise]]: `advanceForageNight` "spoils stored lots on `forage.spoilage` and resolves lab results after the shared latency rule"; [[lat.md/crops.md#Crop quality and rotation memory]]: `advanceStoredCropQuality` "is the single nightly shrink writer: it regrades sugar-beet, root and grain lots in place, caps cumulative loss at 0.95, and drops zero-quantity lots."

## Source trace (source-verified)

- `src/farmbench/engine/forage.ts:544-558` lots at or above the severe moisture gate get `heatingRisk = true`, lose 2 extra quality points per Night, and become `unsaleable` when `qualityPct < 60`; ordinary lots lose 1 point when `roll < dailyLossRate`; quality is floored at 30.
- `src/farmbench/engine/forage.ts:560-591` lab results resolve on the `forage` stream after a persisted `resultDay`, then revalue the held inventory lot via `rfvFactor = clamp(rfv/100, 0.6, 1.2)` — test-derived, never a caller mark.
- `src/farmbench/engine/forage.ts:401-423` `advanceCuring` re-derives windrow moisture from `dailyWeather` (drying by temperature/humidity, `+9` points when `precipMm > 1`) and cuts quality by 6 for a rain hit; the windrow status becomes `ready` only when moisture is within the safe band.
- `src/farmbench/engine/crop-quality.ts:1005` `advanceStoredCropQuality`; `src/farmbench/engine/agronomy.ts:36,1599` calls it in the Night agronomy pass; `src/farmbench/engine/market-system.ts:368` notes sale paths must use it rather than duplicating shrink.
- `src/farmbench/engine/weather.ts:319` `dailyWeather(seed, day)` is the seeded generator that drives rain/humidity for both paths.

## Observed state changes / rejection codes (source-derived)

- A rain-delayed cutting gains moisture and loses quality before baling; once baled wet, the lot loses quality every Night and can be flagged `unsaleable`.
- A spilled/aged lot is regraded and revalued in place; `consumeInventoryQuantity` keeps quantity and `valueCents` proportional (`storage-logistics.ts:481-510`), so NAV tracks the downgrade.
- No rejection code is emitted by the Night decay; it is a state consequence, observable through `get_forage_status`/`manage_forage` and notices.

## Assessment

Quality decay is state-derived and clock-driven. No finding. `needs runtime confirmation` for the exact seed-1 quality trajectory.
