# Field peas (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [cereal-rye.md](./cereal-rye.md), [corn-silage.md](./corn-silage.md), [green-beans.md](./green-beans.md).

## Why Iowa

Field peas are a small but growing Iowa rotation crop. They are grown for
dry pea and for fresh/processing markets, and as a nitrogen-fixing legume
that fits before corn or a small grain. Iowa's wet springs make peas an
early-planted, early-harvested crop that can be followed by a second crop, and
the protein market (pet food, plant protein, feed) has created demand. Iowa
acreage is modest compared with Canada's, so this is a P2 rotation-support
crop rather than a cornerstone.

What the benchmark cannot test today: a short-season legume with an early
harvest followed by a second crop, a fresh/processing/dry market split, and
a nitrogen credit earned from a real legume stand rather than a catalog
number.

## Fit with the current system

- Reuses: the annual legume path (`catalog/data/crops/dry_bean.json`,
  `catalog/data/crops/soybean.json`), `engine/phenology.ts`,
  `engine/yield.ts`, `engine/harvest.ts`, `engine/crop-quality.ts`
  (`ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor` legume
  predecessor credit), `engine/crop-zones.ts` `legumeNCreditForCrop` and
  `LEGUME_N_CREDIT_LB_AC`, `engine/nutrient-demand.ts`
  `cropNitrogenFixationFraction`, `engine/timing-curves.ts`, the
  `direct_csa` and `food_hub` channels, and `PROCESSING_LINES.freezing`.
- Genuinely new: a `field_pea` crop profile with an early planting window and
  a short-season harvest; a `seed-field_pea` product; a fresh pea and a dry
  pea sale unit; a pea nitrogen-credit row; and a double-crop option after
  the pea harvest.
- Closest existing analogue: dry bean as a legume row crop, plus soybean's
  N-fixation baseline. Not a relabel: peas are much earlier, shorter, have a
  fresh shelling market, and leave a large N credit.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: cool-season crop; tolerates early planting and cool
  soils; poor tolerance of heat at flowering and of waterlogging.
- Calendar: plant Mar 20–Apr 20 (`estimate`), as early as the soil allows;
  harvest dry peas in July (`estimate`), fresh peas in June. The early
  harvest allows a second crop (e.g., a forage or short-season vegetable).
- Nutrients and water: fixes its own N with inoculation, leaving a nitrogen
  credit of roughly 20–40 lb/ac to the next crop (`estimate`, must be
  calibrated); needs P, K, sulfur and inoculation on new ground.
- Rotation, pests and disease: pea enation virus (aphid-vectored), root rots,
  powdery mildew, and pea aphid. It is a legume host that should not follow
  another legume too tightly; it fits well before corn.
- Harvest form: combine for dry peas, or vining/shelling for fresh and
  processing peas that must be cooled and delivered fast.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'field_pea'` to `CROP_IDS`; add
   `catalog/data/crops/field_pea.json` with `category: 'field_crop'`, GDD
   base 0 or 4 (`estimate`), an early planting window, a July harvest,
   `nitrogen_credit_lb_ac` (provisional) and a `bu` or `lb` yield ceiling;
   add `seed-field_pea` to `catalog/data/products/seed.json`; add a
   grain-handling row; add varieties.
2. Mechanics stage: add `field_pea` to `TimingCropId` and `PLANTING_SLOPES`;
   add a `field_pea` row to `LEGUME_N_CREDIT_LB_AC` in `engine/crop-zones.ts`
   and a fixation fraction to `UPTAKE_BASELINES` in
   `engine/nutrient-demand.ts`; add `ROTATION_INTERVAL_YEARS.field_pea`; add
   a fresh-pea processing alias in `PROCESSING_LINES.freezing`; add
   `field_pea` to `direct_csa` and `food_hub`; wire the second-crop option
   through the existing rotation and planting paths without a new engine
   system.
3. Calibration stage: dry yield (bu/ac), fresh yield (t/ac), nitrogen credit,
   and price bands against ISU Extension and USDA NASS.

Existing runs stay byte-identical because the id is absent from the opening
farm and default rotation, and `LEGUME_N_CREDIT_LB_AC` gains a key without
changing any existing value.

## Equipment and facilities

- Existing: row-crop tractor, planter or drill, sprayer, combine with grain
  header (small-seed settings), grain truck, bins, coolers for fresh peas.
- New: a pea viner and sheller for fresh/processing peas, and a pea cleaning
  line for seed.
- Facilities: ordinary bins; a cooler for fresh peas.

## Markets and buyers

- Dry pea: elevators and specialty buyers, pet food and plant-protein
  processors.
- Fresh and processing peas: freezer plants under contract, farmers markets
  and CSAs.
- Seed companies for certified seed.
- Livestock feed for cull peas.

## Economics

Provisional only (`estimate`). Dry pea yield around 30–50 bu/ac at $8–12/bu;
fresh processing peas around 2–3 t/ac at a contract price; the nitrogen
credit worth 20–40 lb N/ac. Calibration must prove the rotation benefit
(pea then corn) beats continuous corn in a full-year budget, and dry pea
returns sit within 15% of an ISU Extension budget.

## Data requests (external sources needed)

- USDA NASS Iowa dry pea acreage, yield and price.
- ISU Extension field pea production and enterprise budget.
- Pea nitrogen-credit research values for Midwest rotations.
- Fresh/processing pea contract terms.
- Inoculant and disease management guidance.

Each missing item blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Planting timing and weather losses]]
- [[crops#Yield and harvest]]
- [[crops#Nutrients and fertilizer]]
- [[crops#Crop quality and rotation memory]]
- [[crop-operations#Value-added processing]]
- [[marketing-channels#Direct channels]]
- [[catalog-domains#Schema and validation]]

When implemented, update the crop count in
[[catalog-domains#Schema and validation]], and add field peas to
[[crops#Nutrients and fertilizer]] (the legume credit) and
[[crops#Crop quality and rotation memory]] (the legume-predecessor credit).
Do not edit lat.md before implementation.

## Risks and open questions

- Iowa acreage is small; the benchmark must not imply a major sector.
- Early harvest and a second crop could become a free-lunch exploit if the
  second crop's costs are not charged.
- The nitrogen credit must be earned by a real stand, not granted on planting.
- Heat at flowering and wet springs are real loss factors.

1. Is the primary Iowa market dry peas, fresh peas, or processing peas?
2. Should the second crop after peas be allowed in the same field-year?
3. Does field pea share the dry-bean rotation host group or stand alone?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- A failed pea stand banks no nitrogen credit.
- The pea-then-corn rotation shows a real benefit over continuous corn in a
  golden scenario, and the second crop pays its own costs.
- Fresh peas without cooling lose grade within the published window.
- A 200-seed sweep keeps the nitrogen credit bounded by the published band.
