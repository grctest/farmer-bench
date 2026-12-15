# Cereal rye (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [triticale.md](./triticale.md), [grass-hay.md](./grass-hay.md), [corn-silage.md](./corn-silage.md).

## Why Iowa

Cereal rye is the most reliable cover crop in Iowa because it establishes
late, overwinters, and grows in cold soil. It is also a real cash crop and a
forage: grain rye for cover-crop seed, distilling, milling and feed; rye
straw for bedding and mulch; and spring rye for early forage. Cereal rye is
the backbone of Iowa's cover-crop and grazing programs.

The plan is about rye as a harvestable crop, not as a cover. `cover_mix`
already includes rye as a component in `catalog/data/crops/cover_mix.json`,
and `engine/intercropping.ts` already has a `cereal_rye` companion profile
with a 25 kg/ha nitrogen credit and 3,000 kg/ha forage. Neither produces a rye
grain lot or a rye forage enterprise. This plan makes rye a stand that can be
harvested for grain, straw or forage, while keeping the cover role intact.

What the benchmark cannot test today: a winter-annual grain with a fall
planting and next-summer harvest crossing the year boundary (winter wheat is
the only existing example), a dual-purpose cover-to-forage-to-grain decision,
and rye's particular rotation effects.

## Fit with the current system

- Reuses: the winter wheat overwintering pattern
  (`catalog/data/crops/winter_wheat.json` with `year_offset: 1`, vernalization
  in `engine/phenology.ts` `vernalizationProgress`), `engine/timing-curves.ts`,
  `engine/yield.ts`, `engine/harvest.ts`, `engine/crop-quality.ts`
  (`ROTATION_INTERVAL_YEARS`, `ROTATION_PATHOGEN_HOST_GROUPS` already maps
  `rye` to the small-grain group, `harvestQualityOverlay`), the forage
  enterprise (`engine/forage.ts`, `COVER_FORAGE_STANDS` already includes
  `cereal_rye`, `INTERCROP_PROFILES.cereal_rye`), `engine/nutrient-recommendations.ts`
  (cereal-rye immobilization penalty), and the soil amendment credit path.
- Genuinely new: `'cereal_rye'` in `CROP_IDS`; a catalog profile with a fall
  planting window and a next-year harvest; a `seed-cereal_rye` product; a
  rye straw product (or reuse `straw-bedding`); a rye forage profile in
  `FORAGE_CROPS`; and the dual-purpose guard that stops one stand being
  grazed, cut for forage and combined for grain in the same year.
- Closest existing analogue: winter wheat as a winter annual, plus `cover_mix`
  for the cover role. Not a relabel: rye is earlier-maturing, taller,
  strawier, often terminated for cover, and can be grazed or chopped before a
  grain harvest.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: very cold-tolerant; the best Iowa cover for late
  planting. Wide soil range, but it can lodge on rich ground.
- Calendar: plant Sep 1–Oct 15 (`estimate`), overwinter, resume growth in
  March, harvest grain in late June–early July (`estimate`), earlier than
  winter wheat. Spring-planted rye (Mar–Apr) is a forage-only option.
- Nutrients and water: modest N need for grain (60–80 lb/ac `estimate`),
  but its large biomass can immobilize nitrogen for the following corn if
  terminated late; `engine/nutrient-recommendations.ts` already prices that.
- Rotation, pests and disease: ergot is the key disease risk, especially on
  wet flowering years; rye is a host for some small-grain diseases and for
  Hessian fly. Itself is a good preceding crop for soybean and a poor one for
  corn if killed late.
- Harvest form: grain combine, straw baling, or forage chopping/grazing. The
  same stand can be grazed in fall or spring, then harvested, but not all
  three.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'cereal_rye'` to `CROP_IDS`; add
   `catalog/data/crops/cereal_rye.json` with `category: 'field_crop'`,
   GDD base 0 or 4 (`estimate`), `vernalization_included: true`, a fall
   planting window, a `year_offset: 1` harvest, `stubble_crop` and
   `straw_yielding` flags; add `seed-cereal_rye` to
   `catalog/data/products/seed.json`; reuse `straw-bedding` or add a rye
   straw row; add a grain-handling profile; add varieties.
2. Mechanics stage: add `cereal_rye` to `TimingCropId` and `PLANTING_SLOPES`
   (mirroring `cover_mix`'s rye component for the cover window and
   `winter_wheat` for the grain window); add `FORAGE_CROPS.cereal_rye`;
   extend the dual-purpose guard so a graze, forage cut and grain harvest
   cannot triple-dip one stand; add `cereal_rye` to the `spot_elevator` and
   `food_hub` channels; keep `cover_mix` unchanged.
3. Calibration stage: grain yield, straw yield, forage yield, ergot risk and
   N-immobilization bands against ISU Extension and USDA NASS.

Existing runs stay byte-identical because no opening farm plants
`cereal_rye`; `cover_mix` and the intercrop profile keep their current ids
and numbers.

## Equipment and facilities

- Existing: small-grain drill or air seeder, combine with grain header,
  baler, forage cutter, grain truck, bins, dryer.
- New: little to nothing; rye uses the winter-wheat and hay equipment
  already catalogued.
- Facilities: ordinary grain storage; straw storage under roof.

## Markets and buyers

- Elevators for feed rye and cover-crop seed.
- Seed companies buying foundation and certified rye seed.
- Distilleries and mills for food-grade and distilling rye.
- Livestock owners for rye straw bedding and spring forage.
- Direct sales of rye flour or cover-crop seed at food hubs.

## Economics

Provisional only (`estimate`). Grain yield around 40–60 bu/ac; straw around
1.5–2.5 t/ac; spring forage around 2–4 t dry matter/ac. Prices: feed rye
near wheat at a discount; cover-crop seed can be much higher; straw is priced
by the bedding market. Calibration must prove that dual-purpose (graze then
harvest) beats single-use by a plausible margin without being a free lunch,
within 15% of an ISU Extension budget.

## Data requests (external sources needed)

- USDA NASS Iowa rye acreage, yield and production.
- Cover-crop seed prices and demand from seed companies and conservation programs.
- ISU Extension cereal rye cover-crop and forage guidance.
- Straw and bedding market prices.
- Ergot loss data and market rejection thresholds.

Each missing item blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Planting timing and weather losses]]
- [[crops#Yield and harvest]]
- [[crops#Crop quality and rotation memory]]
- [[crops#Forage enterprise]]
- [[crops#Intercropping and polyculture]]
- [[crops#Nutrients and fertilizer]]
- [[catalog-domains#Schema and validation]]

When implemented, update the crop count in
[[catalog-domains#Schema and validation]], add rye to
[[crops#Intercropping and polyculture]] as the now-harvestable version of the
existing companion, and add it to [[crops#Forage enterprise]]. Do not edit
lat.md before implementation.

## Risks and open questions

- Double counting: rye grazed, cut and combined in one year.
- Ergot must be a real rejection risk, not cosmetic.
- The cover-crop N-immobilization penalty must still apply when rye is
  terminated late for cash-crop planting.
- Fall grazing and spring grain compete for the same biomass.

1. Should `cereal_rye` be one crop with harvest-mode flags, or a grain crop
   plus the existing cover profile?
2. Is rye straw a separate product or the existing `straw-bedding`?
3. Does rye get its own rotation entry, or stay in the small-grain host
   group it already shares?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- `cover_mix` and `INTERCROP_PROFILES.cereal_rye` keep their exact numbers.
- A stand grazed in fall cannot also be combined for grain that year.
- Late termination still prices the N immobilization penalty for the next corn.
- The winter rye stand survives the Day 365 boundary and settles on next-year harvest.
