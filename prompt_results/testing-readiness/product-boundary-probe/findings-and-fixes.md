# Findings and fixes

Ranked by severity. Evidence class for every finding: **source-verified** (direct file reads). Runtime not re-probed. No finding changes NAV or the score formula by itself.

Summary: Critical 0 / High 0 / Medium 2 / Low 3.

## F-52-1 - Medium - Fish price still has an engine fallback and a public constant

- Files/symbols: `src/farmbench/engine/animal-enterprises.ts#FISH_CENTS_PER_LB` (64), `#fishProvisionalPrice` (80-107); `src/farmbench/public/engine.ts:930`; `src/farmbench/catalog/provisional.ts` `fish-cents-per-lb` (827-836).
- Why: the catalog is declared the single price authority, yet a missing or unparseable catalog entry silently returns 500 cents/lb with `source: 'provisional'`. A catalog recalibration or removal would be ignored with no error, and external callers can read the engine constant directly.
- Exact fix: delete `FISH_CENTS_PER_LB` from the engine (and from `public/engine.ts`), and make `fishProvisionalPrice` throw a typed `RangeError`/`FarmBenchError` (or return an explicit unavailable code consumed by `sellFish`) when the catalog entry is absent or invalid. Keep the value only in `PROVISIONAL_REGISTER`.
- Positive scenario: removing the catalog entry makes fish pricing fail loudly, not at 500.
- Negative scenario: with the catalog entry present, the quoted price and settlement are unchanged.

## F-52-2 - Medium - Refuge gate trusts a maximum attested acreage, not planted refuge

- Files/symbols: `src/farmbench/engine/input-market.ts#persistedRefugeAcres` (1206-1243), `#refugeOrderGate` (1250-1330); consumers `input-market.ts:635-651`, `src/farmbench/tools/registry-work-order-planting.ts:1556-1595`, `src/farmbench/tools/registry/inputs.ts:326-330`.
- Why: acreage is taken as the maximum over `specialtyIdentity` on lots, scheduled items and all fields. One identity attesting `refugeAcres == refugeTotalAcres` satisfies the 20% rule for every order and planting of that product, whether or not refuge was planted. The docs describe this as the "planted refuge share" (`input-market.ts:324-330`, `lat.md/tools.md:51`).
- Exact fix: derive refuge from planted state (fields/lots carrying a refuge designation and their acres) rather than a caller-persisted maximum; or, if attestation is intended, rename it (`attestedRefugeAcres`), cap it by the field's actual planted acres, disclose it in `refugeTerms`, and update the docs to say "attested".
- Positive scenario: an attestation with no matching refuge planting does not unlock ordering.
- Negative scenario: a genuinely planted 20% refuge passes.

## F-52-3 - Low - Multi-year perennial profile values are unregistered plan estimates

- Files/symbols: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (113-200), `#FAST_BEARING_PERENNIAL_PROVISIONAL` (202-214); `src/farmbench/catalog/provisional.ts`; `lat.md/crops.md:103-105`.
- Why: only strawberry has a provisional register entry and disclosure. Apple/grape/peach/cherry bearing ages (4/3/3/5), establishment costs, yield-at-bearing and prices are plain constants that drive the bearing gate, horizon payback alert and NAV. They are disclosed by `get_perennial_profiles`, but not registered as unverified constants, so an agent sees them as settled facts.
- Exact fix: register each multi-year profile's bearing age, yield and price as provisional constants (or one `perennial-multi-year-profile` entry) and attach the same `provisional` disclosure to every profile, not only strawberry.
- Positive scenario: every profile reports its evidence status.
- Negative scenario: a sourced profile drops the provisional tag.

## F-52-4 - Low - `yearsToBearing` has two meanings in the agent-facing surface

- Files/symbols: `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles` (line 498: full `profile.bearingAgeYears`), `#get_perennial_status` (538-541: remaining years), `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (1557: remaining years).
- Why: the same field name reports total years-to-bearing in the profile catalog and remaining years in block status. An agent comparing them can mis-plan care or harvest.
- Exact fix: rename the profile field to `bearingAgeYears` (it already is the age) and keep `yearsToBearing` for remaining years only; or label both explicitly (`bearingAgeYearsTotal`, `yearsRemainingToBearing`).
- Positive scenario: the two readouts are unambiguous.
- Negative scenario: no numeric behavior changes.

## F-52-5 - Low - One global provisional harvest-cost rate with no per-crop calibration

- Files/symbols: `src/farmbench/engine/crop-valuation.ts#PROVISIONAL_HARVEST_COST_RATE` (5-15); call sites `src/farmbench/engine/crop-completion.ts:1150-1155`, `src/farmbench/engine/crop-zones.ts:465-471`, `src/farmbench/tools/registry/profit-levers.ts:50-56`.
- Why: a single 20% of reference price is applied to every crop and region as harvest cost. It is honestly documented and deliberately not tuned, but it is a calibration placeholder presented in tool arithmetic without a per-crop provenance field.
- Exact fix: move the rate into catalog economics per crop (with a provisional band and source-register entry), or surface `harvestCostBasis: 'provisional-20pct'` alongside the computed value so callers can tell it is uncalibrated.
- Positive scenario: each crop's harvest-cost basis is traceable.
- Negative scenario: the default 20% keeps current numbers bit-identical.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

Fix collisions: F-52-1 touches the fish engine, public barrel and catalog register; F-52-2 touches refuge derivation and two tool paths; F-52-3 and F-52-4 touch the perennial registry/tool view and could land together; F-52-5 touches catalog economics and three call sites.
