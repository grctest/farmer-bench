# Popcorn (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [sweet-corn.md](./sweet-corn.md), [corn-silage.md](./corn-silage.md).

## Why Iowa

Iowa is the leading popcorn state, with popcorn production concentrated in
the western and central parts of the state and several popcorn processors and
packagers located in Iowa (for example in the Sioux City area and around
Story City). Popcorn is grown on contract for processors and seed companies,
and some is sold directly at farm stands. It is a genuinely commercial Iowa
specialty corn, not a garden curiosity, so it earns a place in a Central-Iowa
benchmark that already grows field corn.

What the benchmark cannot test today: a specialty corn grown on contract with
quality specs beyond grade and moisture, identity preservation between food
and commodity corn, a popping-expansion quality metric, and a direct-sale
packaging path.

## Fit with the current system

- Reuses: the corn agronomy path (`engine/phenology.ts`, `engine/yield.ts`,
  `engine/harvest.ts`), `engine/crop-quality.ts` (`harvestQualityOverlay`,
  `specialtyCropEconomicsBand`, `advanceStoredCropQuality`),
  `engine/specialty-contracts.ts` (`contractSettlementCents`,
  `ipPremiumCents`, `cleanoutComplete`, `offTypeToleranceMet`),
  `engine/grade-discounts.ts` (`GRADE_DISCOUNTS`), the elevator drying path
  (`engine/drying.ts`), `engine/postharvest.ts` and the `food_hub` and
  `direct_csa` channels.
- Genuinely new: a `popcorn` crop profile with its own yield unit and price
  basis; a `seed-popcorn` product; a popping-expansion quality field; a
  popcorn-specific storage profile (lower grain density, different test
  weight); and a processor contract with an expansion spec and a rejection
  rule.
- Closest existing analogue: field corn with the malting-barley contract
  pattern (a premium contract with a quality spec that can reject the lot).
  Not a relabel: popcorn's value is in expansion ratio and food-grade
  identity, not bushel weight for feed or ethanol.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: the same Central Iowa soils and climate as field
  corn. Good drainage matters more because wet harvest and slow drydown
  hurt popping quality.
- Calendar: planting similar to field corn, a few days later when soil
  warms (`estimate`); harvest later than field corn, once grain is near
  black layer and moisture is low enough to dry without cracking
  (`estimate`). Popcorn has a small harvest window relative to field corn
  before it lodges.
- Nutrients and water: corn-like nitrogen demand (catalog reference 148
  lb/ac for corn); balanced P/K matters for kernel size and expansion.
- Rotation, pests and disease: the same corn complex; corn-on-corn raises
  rootworm and disease pressure. Popcorn must be isolated from field corn by
  a substantial distance to avoid cross-pollination, or planted at a time
  offset (`estimate`), which is a real identity-preservation constraint.
- Harvest form: combine with a corn header, then drying at gentle
  temperatures; over-drying or fast drying cracks kernels and lowers
  expansion. Stored in clean bins, not mixed with commodity corn.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'popcorn'` to `CROP_IDS` in `catalog/schemas.ts`;
   add `catalog/data/crops/popcorn.json` with `category: 'field_crop'`,
   GDD base 10, maturity near or above field corn (`estimate`), a
   `date_range` harvest window, a `lb`-based yield ceiling and price basis,
   and `storage_sensitive` plus `stubble_crop` flags; add `seed-popcorn` to
   `catalog/data/products/seed.json`; add a popcorn grain-handling row with
   its lower test weight; add varieties to `catalog/data/varieties/`.
2. Mechanics stage: add `popcorn` to `TimingCropId` and `PLANTING_SLOPES`;
   add a `poppingExpansionPct` quality field stamped at harvest and aged by
   `advanceStoredCropQuality`; add a popcorn processor contract with a
   minimum expansion ratio and an off-type tolerance; add the isolation
   distance to planting validation (reuse the specialty-contract isolation
   helper `IP_ISOLATION_REQUIRED_M` as a precedent, not the same number);
   add `popcorn` to the `direct_csa` and `food_hub` channels and a
   processor channel.
3. Calibration stage: yield (lb/ac), expansion ratio distribution, price
   bands and drying-crack loss against USDA NASS and ISU Extension.

Existing runs stay byte-identical because the id is absent from the opening
farm and default rotation.

## Equipment and facilities

- Existing: row-crop tractor, planter, sprayer, combine with corn header,
  grain truck, grain dryer, bins.
- New: dedicated popcorn bins and a small cleaner/packager for direct sales,
  plus a hot-air popper or sample popper for expansion testing.
- Facilities: identity-preserved storage separate from field corn; a
  cleaning line for food grade.

## Markets and buyers

- Popcorn processors and packagers under contract, with grade and expansion
  specs.
- Seed popcorn companies that contract production of seed.
- Direct sales at farm stands and food hubs in retail bags.
- Elevators only as feed corn if the lot fails the food contract, at a deep
  discount.

## Economics

Provisional only (`estimate`). Yield around 3,000–4,000 lb/ac on good
ground; contract price around $0.30–0.40/lb for food-grade popcorn;
commodity corn at 56 lb/bu and $4.60/bu is about $0.08/lb, so the popcorn
premium is large and the rejection risk is real. Calibration must prove that
a conforming contract earns a premium over field corn by a plausible
multiple, and that a rejected lot earns no more than feed corn, within 15%
of an ISU Extension budget.

## Data requests (external sources needed)

- USDA NASS Iowa popcorn acreage and production (if published).
- Popcorn processor contract terms: expansion minimum, moisture, foreign
  material, off-type, price and rejection.
- ISU Extension popcorn production and enterprise budget.
- Typical popping expansion ratios and the effect of drying temperature.
- Seed popcorn prices and isolation requirements.

Each missing item blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crops#Crop quality and rotation memory]]
- [[crop-operations#Quality grading]]
- [[crop-operations#Valuation and moisture]]
- [[marketing-channels#Specialty contracts]]
- [[marketing-channels#Direct channels]]
- [[catalog-domains#Schema and validation]]

When implemented, update the crop-id count in
[[catalog-domains#Schema and validation]], add a popcorn note to
[[crops#Crop quality and rotation memory]] for the expansion metric, and add
it to [[marketing-channels#Specialty contracts]]. Do not edit lat.md before
implementation.

## Risks and open questions

- Expansion quality is hard to observe before popping; the benchmark must
  not hand the agent free information.
- Identity preservation (isolation, clean bins, cleanout) is the real cost.
- Contract rejection could make popcorn worse than field corn, which must be
  a reachable outcome.

1. Is expansion measured at the processor only, or can a farm sample test
   reveal it?
2. Should popcorn share corn's rotation host group?
3. Is direct retail bagging a value-added processing line or a market
   channel?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- Over-drying lowers expansion and the contract settlement.
- A popcorn lot cannot enter an ordinary corn sale path without a discount.
- A cleanout failure blocks the contract premium even with a good sample.
- A 200-seed sweep keeps expansion in a published bounded band.
