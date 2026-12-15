# Triticale (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [cereal-rye.md](./cereal-rye.md), [grass-hay.md](./grass-hay.md), [corn-silage.md](./corn-silage.md).

## Why Iowa

Triticale is a wheat-rye hybrid grown in Iowa mainly as a cover crop, forage
and, on a smaller scale, a grain crop. Iowa grazing operations and dairy
farms use spring triticale as an early, high-yield forage that can be chopped
for silage or baled as haylage, and it is a common cover in corn-soybean
rotations where it can be harvested for forage before planting. Its Iowa
presence is real but secondary to rye, oats and alfalfa, which is why it is
P3: worth a document, not urgent.

What the benchmark cannot test today: a hybrid small grain whose main Iowa
value is forage rather than grain, and an early spring forage that competes
with the corn planting window.

## Fit with the current system

- Reuses: the small-grain path (`catalog/data/crops/oats.json`,
  `catalog/data/crops/winter_wheat.json`), `engine/phenology.ts`,
  `engine/yield.ts`, `engine/harvest.ts`, `engine/forage.ts` and
  `FORAGE_CROPS`, `engine/forage-constants.ts`, `engine/timing-curves.ts`,
  `engine/crop-quality.ts` rotation host groups (a small grain would join
  the `sorghum_small_grain` group), and the `straw-bedding` product.
- Genuinely new: a `triticale` crop profile with both a spring forage harvest
  and a grain harvest option; a `seed-triticale` product; a `FORAGE_CROPS`
  row; and handling rows for wet forage versus dry grain.
- Closest existing analogue: oats as a spring small grain, plus cereal rye's
  dual cover/forage role. Not a relabel: triticale has its own vernalization
  behaviour, a taller forage-type habit, and a different grain quality than
  either parent.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: tolerates poorer soils and cold better than wheat;
  a good Iowa cover and forage on marginal ground.
- Calendar: spring-type planted Mar 20–Apr 25 (`estimate`), forage harvest
  at boot/heading in late May–early June (`estimate`), grain harvest in
  July–August (`estimate`). Winter-type triticale is planted in fall and
  harvested the following year like winter wheat.
- Nutrients and water: moderate N (70–100 lb/ac for grain `estimate`);
  forage harvest exports more N, P and K per ton than grain harvest.
- Rotation, pests and disease: shares ergot, rust, and Fusarium head blight
  with other small grains; joins the small-grain host group. Good preceding
  crop for soybean; can be a grass weed problem if allowed to shatter.
- Harvest form: forage chopping (haylage) or baling at boot, or combine for
  grain; straw for bedding.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'triticale'` to `CROP_IDS`; add
   `catalog/data/crops/triticale.json` with `category: 'field_crop'`, GDD
   base 0 or 4 (`estimate`), a spring planting window, a `date_range`
   harvest window, `straw_yielding` and `stubble_crop` flags; add
   `seed-triticale` to `catalog/data/products/seed.json`; add grain-handling
   rows for the forage and grain classes; add varieties.
2. Mechanics stage: add `triticale` to `TimingCropId` and `PLANTING_SLOPES`;
   add `FORAGE_CROPS.triticale` with a forage moisture target; add
   `triticale` to the small-grain rotation host group; add `triticale` to the
   `spot_elevator` (feed grain) and `food_hub` channels; keep the annual guard
   that a forage cut blocks a grain harvest of the same stand.
3. Calibration stage: forage yield (t dry matter/ac), grain yield (bu/ac),
   quality and protein bands against ISU Extension.

Existing runs stay byte-identical because the id is absent from the opening
farm and default rotation.

## Equipment and facilities

- Existing: small-grain drill, forage cutter/mower, baler + hay equipment,
  combine with grain header, grain truck, bins.
- New: nothing beyond existing equipment; a haylage/baleage wrapper if
  wrapped storage is modelled (the `bag` storage kind exists).
- Facilities: bunker or bag for haylage; ordinary grain bins.

## Markets and buyers

- Feed for the operator's own cattle or dairy herd, or sale of haylage.
- Elevators for feed grain (discounted versus corn).
- Seed companies for cover-crop and forage seed.
- Food hubs for forage and grain.

## Economics

Provisional only (`estimate`). Forage around 3–5 t dry matter/ac; grain
around 60–80 bu/ac at a feed-grain price below wheat. Calibration must prove
forage haylage returns beat a corn-silage alternative on a dry-matter basis
within 15%, and that grain triticale is priced at a discount to wheat.

## Data requests (external sources needed)

- USDA NASS Iowa triticale acreage and production (if published).
- ISU Extension triticale forage and grain guidance.
- Forage quality (protein, fiber) of triticale haylage.
- Seed prices and cover-crop demand.
- Feed-grain discount versus wheat and corn.

Each missing item blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crops#Forage enterprise]]
- [[crops#Crop quality and rotation memory]]
- [[crops#Planting timing and weather losses]]
- [[catalog-domains#Schema and validation]]

When implemented, update the crop count in
[[catalog-domains#Schema and validation]], add triticale to
[[crops#Forage enterprise]], and note it in
[[crops#Crop quality and rotation memory]] for the small-grain host group. Do
not edit lat.md before implementation.

## Risks and open questions

- Low commercial weight: the doc may overstate an Iowa niche.
- Forage-versus-grain dual use must not double-pay one stand.
- Grain quality is often poor for milling; it is mainly feed.
- Winter versus spring type needs a clear decision.

1. Should triticale be spring-only, winter-only, or both as varieties?
2. Is it primarily a forage crop with a grain byproduct, or the reverse?
3. Does it share oats' equipment chain or rye's?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- A forage cut blocks a grain harvest of the same stand-year.
- Haylage lots enter the same forage storage and budget paths as alfalfa.
- Grain triticale sells only at feed-grain discount, never at wheat price.
- The winter-type stand persists across the Day 365 boundary, if modelled.
