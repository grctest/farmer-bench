# Findings and fixes — `seed-* / variety ids`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding has an exact fix and a positive/negative regression pair.

## F-01 — Prompt SKU count stale (Low)

`seed.json` contains **17** `seed-*` SKUs, not 15; the two extras are `seed-cut_flowers` and `seed-sunflower_flowers` (source-counted).
- **Fix.** Update the prompt/design note to 17 and note the two flower SKUs.
- **Positive regression.** Catalog lint reports 17 seed products.
- **Negative regression.** No SKU silently dropped from the count assertion.

## F-02 — Population not fully persisted into stand (Medium)

Stale audit claimed `seedPopulationForCrop` was called only for canola at crop-completion.ts:943 and `createCropStand` had no population input. **Current source:** a live plant-order caller computes `effectiveSeedsPerAcre` and an out-of-band warning (registry-work-order-planting.ts:796-806), and a public read tool reports band/planted/final stand (registry/w3-read-tools.ts:380-392). The persisted `CropStand` still stores only `populationFactor` and a canola-only `targetPlantsPerAcre` (crop-completion.ts:1025-1028), so the catalog population row does not fully reach stand state. Downgraded High → Medium and marked partially resolved.
- **Fix.** Thread a generic planted/final population into `CropStandInput` (phenology.ts:254) at crop-completion.ts:1012 and crop-zones.ts:497 and use it in emergence/yield.
- **Positive regression.** Two rates produce distinct persisted stand populations and yields.
- **Negative regression.** Out-of-band rates are rejected or visibly discounted rather than warned only.

## F-03 — `realism/seed_skus.json` is a stub (Medium)

The file contains one boolean rule (`seed_skus_rule_1`, value true), no SKU rows; it is not a live population authority.
- **Fix.** Populate it with the 17 SKUs and validated populations, or delete it if it is not an authority.
- **Positive regression.** Loader rejects a catalog SKU absent from the realism table.
- **Negative regression.** No silent fallback to a default population.

## F-04 — Variety coverage incomplete (Medium)

`varieties.json` has 9 rows covering 7 crops and engine `VARIETIES` has 13 rows covering corn/corn_early/soybean/oats/winter_wheat/sorghum/sunflower/canola; flower crops `cut_flowers`/`sunflower_flowers` have no variety row in either source.
- **Fix.** Add at least one catalog and one engine variety per `CROP_IDS` entry, or publish the uncovered set in `provenanceGaps`.
- **Positive regression.** `rankVarietiesCanonical` returns a row for every crop.
- **Negative regression.** Uncovered crops disclose the gap instead of an empty list.

## Resolved / now-fixed (verified this re-run)

**Partially resolved:** the stale 'population never leaves the catalog' finding is now partly closed by `registry-work-order-planting.ts:796-806` (live out-of-band warning) and `registry/w3-read-tools.ts:380-392` (public population read tool). The persisted-stand half remains open (F-02).
**Confirmed live:** ordering, integer quantity, supplier lead, deposit, delivery, lot creation, crop-identity gate and at-most-once seed consumption were re-verified and remain closed.

## Non-findings (source-verified PASS)

Where the stage bodies show no open finding, the applicable gates pass in current source: single registry entry, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live settlement/Night paths, observation and invariant coverage. No money-mint or harness-crash path was found in the audited seam.
