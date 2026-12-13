# Findings and fixes - frost-chain farmer

Severity-ranked. Evidence classes: **source-verified**, **committed-artifact**, **not re-probed**. No runtime probes were authorized.

Counts: **High 5, Medium 2, Low 4.**

| Id | Severity | Summary |
|---|---|---|
| FC-01 | High | Frost guard is consumed one day after the night it was armed for |
| FC-02 | High | Guard survival factor is an unconditional quality penalty, not frost mitigation |
| FC-03 | High | Harvest gate uses a private 5-crop tender list and hardcoded 2 C; field delegate is dead |
| FC-04 | High | Kill-path hardiness table disagrees with the exported shared table |
| FC-06 | High | Frost arms are never pruned and can exceed the 24-record invariant cap |
| FC-05 | Medium | Frost forecasts in arm/harvest paths use regional weather, not field microclimate |
| FC-07 | Medium | Perennial-block harvest has no frost gate despite tender block crops |
| FC-08 | Low | Harvest frost quality risk is a coarse two-level value |
| FC-09 | Low | Frost counterfactual lenses are yield proxies |
| FC-10 | Low | Frost guard state is absent from the observation |
| FC-11 | Low | `get_advice` frost read calls the harvest gate without the field buffer |

## FC-01 - Frost guard consumed one day late

- **Evidence:** source-verified. `water-operations.ts#advanceWaterOpsNight` stamps `frostGuardOrdinal = cropDayOrdinal(clock.yearIndex, clock.day)`; `water-rights.ts#frostGuardActiveOn` and `agronomy.ts#guardedLastNight` require `ordinal === today - 1`; agronomy runs before the labor Night pass (`systems.ts` order).
- **Why it matters:** the 18,000-cent arm resolved against night D protects no stand on night D; it only becomes visible on D+1.
- **Exact fix:** move `advanceWaterOpsNight` before the agronomy system, or have agronomy accept a guard stamped for the current day, or stamp `ordinal + 1` and document that an arm protects the following night.
- **Positive regression:** arming on a forecast-frost evening protects that same night's stand and `get_field_status`/status shows the guard on the intended day.
- **Negative regression:** a warm-night arm is not consumed by a later unrelated frost, and re-arming cannot overwrite a stronger live guard.

## FC-02 - Guard survival factor is an unconditional quality penalty

- **Evidence:** source-verified. `water-rights.ts#frostProtectionOutcome` returns 0.85 (<= 0 C) or 0.7 whenever `protectedCrop`, regardless of temperature; `agronomy.ts` multiplies `thermalQuality` by `frostSurvivalFactor` on the guarded day. On a real frost night `gradedFrostFactor` can be 0, so the product is 0 and the guard cannot restore quality.
- **Why it matters:** a warm day after arming loses 15-30% quality, and the guard does not mitigate the frost quality loss it is supposed to cover (it only suppresses the kill flag).
- **Exact fix:** compute graded frost first; when it is below 1, raise it toward 1 by the guard, e.g. `graded = graded + (1 - graded) * (1 - survivalFactor)` bounded to 1; use neutral 1 when no frost occurred. Keep kill suppression only for the actual frost night.
- **Positive regression:** a guarded frost night retains roughly the survival share of thermal quality, and a warm night after arming has no penalty.
- **Negative regression:** an unguarded severe frost still zeroes quality and fails the stand; a -20 C night is not made survivable.

## FC-03 - Harvest gate private list, hardcoded threshold, dead delegate

- **Evidence:** source-verified. `weather.ts` private `FROST_TENDER_CROPS` (5 ids) and `effectiveForecast > 2`; shared `water-rights.ts#FROST_TENDER_CROPS` (14 ids) with `FROST_CROP_HARDINESS_C`; `water-operations.ts#frostHarvestGateForField` has no production caller (harvest tools call `frostHarvestGate` directly, with the buffer).
- **Why it matters:** oats, barley, flowers, apple, grape, peach, cherry and strawberry harvests are never frost-warned; a naive list swap would over-gate oats/barley at 2 C.
- **Exact fix:** delete the private list; in `frostHarvestGate` read the shared tender list and the crop's `FROST_CROP_HARDINESS_C` threshold (fallback 2 C), like `frostPlantingGate`. Route harvest booking through `frostHarvestGateForField` (or delete it and the parity helper).
- **Positive regression:** apple at -3 C is gated at -2 C, oats at -3 C is not gated at -5 C.
- **Negative regression:** pumpkin/potato at 1 C keep their 0.15/0.4 risk and a warm forecast stays ungated.

## FC-04 - Kill hardiness table disagrees with the shared table

- **Evidence:** source-verified. `crop-kill-gates.ts#hardinessThresholdC` (winter_wheat/oats/barley/canola -5, alfalfa/cover_mix -8, default 0) versus `water-rights.ts#FROST_CROP_HARDINESS_C` (tender annuals +2, orchard -2, strawberry -1).
- **Why it matters:** the same crop id has different frost thresholds at planting, harvest and kill; pumpkins are gated at +2 C but survive the kill path to about -2.2 C, while canola/alfalfa are hardy at kill but absent from the tender list.
- **Exact fix:** make `hardinessThresholdC` delegate to `FROST_CROP_HARDINESS_C[cropId] ?? 0`, add canola/alfalfa to the shared table if their current values are intentional with provenance, and keep the winter-wheat hardening flag separate.
- **Positive regression:** a pumpkin stand at -1 C fails like it is gated at planting; one crop id resolves to one threshold everywhere.
- **Negative regression:** winter wheat stays hardened through `winterWheat`, and unlisted crops keep the 0 C default.

## FC-06 - Frost arms never pruned; invariant cap reachable

- **Evidence:** source-verified. `advanceWaterOpsNight` marks arms resolved but keeps them; `state/invariants-extra.ts#assertWaterOpsState` rejects more than 24; the hub calls it (`state/invariants.ts`), and the facade runs the full hub at Night.
- **Why it matters:** four arms a night for seven protected nights reaches 25, and the next Night close throws - a hard season-ending failure for the frost-chain persona.
- **Exact fix:** prune resolved arms in `advanceWaterOpsNight` (keep unresolved plus the current year, slice to 24) or publish a larger retention cap.
- **Positive regression:** a season with 40 arms validates cleanly.
- **Negative regression:** unresolved arms are never dropped, so a pending guard is never lost.

## FC-05 - Regional weather in arm/harvest forecasts

- **Evidence:** source-verified. `advanceWaterOpsNight` uses `dailyWeather(seed, targetDay).tMinC`; the frost arm eligibility (`tools/registry/water-operations.ts`) prefers a caller `forecastMinC` then `dailyWeather`; harvest booking uses `dailyWeather`; the stand-kill path uses `weatherForField` with the seeded frost pocket.
- **Why it matters:** a frost-pocket field can freeze while the guard records a warm night, and an agent can arm on a warm night by asserting a cold forecast (paying for nothing) or be refused when the real forecast is colder than the caller's number.
- **Exact fix:** resolve all frost forecasts through `weatherForField` with the field's microclimate profile, and ignore/echo the caller `forecastMinC` for eligibility.
- **Positive regression:** arm eligibility, guard result and stand kill agree on the field forecast.
- **Negative regression:** fields without a profile keep the id-derived centroid behaviour.

## FC-07 - Perennial-block harvest has no frost gate

- **Evidence:** source-verified. `perennial-blocks.ts#harvestBlock` never calls a frost gate; `tools/registry/perennial-blocks.ts` has no frost reference; block crops are in the shared hardiness table.
- **Why it matters:** a frosted block harvest is ungraded even though the frost-chain tools list those crops as tender.
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, override)` at the start of `harvestBlock` and carry the quality risk into the fruit lot valuation.
- **Positive regression:** harvesting a strawberry block before a -1 C night warns and prices the risk.
- **Negative regression:** a warm-day block harvest is unchanged and pays no risk factor.

## FC-08 - Coarse harvest frost quality risk

- **Evidence:** source-verified. `weather.ts#frostHarvestGate` returns 0.4 when `effectiveForecast <= 0`, else 0.15.
- **Why it matters:** a -1 C and a -0.1 C forecast price identically, and stage/hardiness do not enter the risk.
- **Exact fix:** scale risk continuously from the gap to the crop threshold, bounded by the current 0.15-0.4 band.
- **Positive regression:** a deeper forecast yields a larger risk than a marginal one.
- **Negative regression:** the existing band extremes are unchanged.

## FC-09 - Frost counterfactual lenses are yield proxies

- **Evidence:** committed-artifact + source-verified. `lifecycle-drivers-environmental.ts` `frost-chain-farmer` is a `cropLens` yield transform; `paired-frost-farmer` is marked as a proxy.
- **Why it matters:** the lens would produce the same delta with all frost code removed, so it cannot show that frost chaining changes NAV.
- **Exact fix:** add a paired lens that runs the same seed with and without a seeded frost event, the frost gate, or arming, and asserts the signed NAV delta with both terminal hashes.
- **Positive regression:** the lens fails if the frost chain is disabled.
- **Negative regression:** existing proxy lanes keep their ids and values.

## FC-10 - Frost guard state absent from the observation

- **Evidence:** source-verified. `frostGuardOrdinal`/`frostGuardSurvivalFactor` are read only by `manage_water_ops` status (`tools/registry/water-operations.ts`), not by `buildObservation`/`get_field_status`.
- **Why it matters:** the agent must know to query a separate tool to see whether protection is live or what it will cost on quality.
- **Exact fix:** add guard active/target day/survival factor to the field observation.
- **Positive regression:** `get_observation` shows the live guard for the affected field.
- **Negative regression:** no guard -> no new field, hashes unchanged.

## FC-11 - `get_advice` frost read omits the field buffer

- **Evidence:** source-verified. `tools/registry/info-advice.ts` calls `frostHarvestGate({cropId, forecastMinC})` without `protectedBufferC`.
- **Why it matters:** a protected structure's buffer is ignored on this advisory path, so advice can warn when the crop is protected.
- **Exact fix:** add `protectedBufferC: frostBufferC(field)` from the resolved field.
- **Positive regression:** advice matches the harvest gate for a protected field.
- **Negative regression:** an unprotected field's advice is unchanged.
