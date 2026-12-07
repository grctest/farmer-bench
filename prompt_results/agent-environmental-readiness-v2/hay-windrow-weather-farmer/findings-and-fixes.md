# Findings and fixes — hay windrow weather

No Critical or High findings. One Medium and three Low, all source-verified.

## FB56-M1 — No cut-timing/curing counterfactual

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1512` (`58-forage-seed-byproduct-farmer`, a `saleLens` on hay lot value)
- Why: The environmental counterfactual harness prices a hay lot at two sale values; it does not compare a well-timed cut against a rain-delayed one. So a fixed-seed year cannot attribute the feed/cash delta to curing decisions, and the lens's economic claim is not isolated. (The harness does have a forage sale lens, so the prompt-note "no forage counterfactual" is only true for the curing mechanic.)
- Exact fix: Add a curing lens that runs the same opening state twice — cut on a forecast dry window vs cut before a rain front — through `beginForageCut`/`advanceForageNight`/`baleForage`, and compares lot quality, feed cover days and cash.
- Regression scenario (positive): the dry-window arm yields higher lot quality and fewer emergency-feed dollars than the rained-on arm on the same seed.
- Regression scenario (negative): with identical weather on both arms the delta is zero.

## FB56-L1 — `corn_silage` product branch is unreachable

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:1048`
- Why: `productId = windrow.cropId === 'corn_silage' ? 'silage' : 'hay'`, but `FORAGE_CROPS` contains only `alfalfa` and `cover_mix` (`:80`) and cuts are gated by `isForageCropId` (`:424`), so no windrow can ever carry `corn_silage`.
- Exact fix: Add a `corn_silage` profile to `FORAGE_CROPS` (with catalog handling bands) or delete the silage branch and always mint `hay`.
- Regression scenario (positive): a corn-silage cut produces a `silage` lot.
- Regression scenario (negative): an alfalfa cut still produces a `hay` lot unchanged.

## FB56-L2 — Cut-day rain is not cured

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:694`
- Why: `advanceForageNight` skips `advanceCuring` when `record.cutYearIndex*365 + record.cutDay === ordinal`, so a rain event on the cut day never raises windrow moisture or rain hits.
- Exact fix: Cure on the cut day too (start the windrow at the post-weather value) or apply the cut-day rain delta inside `beginForageCut`.
- Regression scenario (positive): cutting on a rainy day yields higher starting moisture and a rain hit.
- Regression scenario (negative): cutting on a dry day is unchanged.

## FB56-L3 — Binary bale moisture discount

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:952`
- Why: `moistureFactor` is 1 inside the safe band and 0.75 above it, so a bale at safe+1% and safe+8% are priced the same while combustion risk (continuous) differs.
- Exact fix: Make `moistureFactor` continuous between the safe ceiling and the severe gate.
- Regression scenario (positive): a wetter bale is priced lower than a marginally wet one.
- Regression scenario (negative): a bale inside the safe band is priced at 1.0 as today.
