# Sprouts and fodder (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [microgreens.md](./microgreens.md) (indoor tray sibling), [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md).

## Why Iowa

Two small but real Iowa indoor enterprises share one production shape. Food sprouts (mung, alfalfa, radish) are grown in jars and trays by small Iowa growers and sold through food co-ops, grocery produce departments, restaurants and farmers markets. Hydroponic fodder - barley or oats grown in shallow trays for a few days and fed fresh - is used on Iowa livestock farms as a winter green-feed supplement for dairy, beef, sheep, goats, horses and poultry.

This is a P3 niche on both sides, and the register should say so. The reason to include it is that it is the cheapest indoor enterprise in the benchmark: short cycles, little capital, and a direct link between the crop and animal halves of the simulation.

The two products share a document because the mechanics are the same: a soaked seed tray, a warm humid room, a daily rinse, a mold risk, and a harvest measured in days. They diverge at the endpoint. Sprouts are a ready-to-eat human food with a recall-grade food-safety risk; fodder is an animal feed that must convert to dry matter and enter a herd ration.

What the benchmark cannot test today: a food product whose dominant risk is microbial contamination rather than yield, and a home-grown feed whose value is a ration substitution rather than a cash sale.

## Fit with the current system

- Reuses protected structures and greenhouse climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`) for the warm, humid tray room.
- Reuses food-safety lot identity (`engine/food-safety.ts#traceabilityComplete`), cooler gates and graded lots (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`), and direct channels (`engine/direct-channels.ts#directSalePriceCents`).
- Reuses herd feed reserves and rations (`engine/livestock-nutrition.ts`, `engine/livestock-tick.ts#advanceHerdForTick`) for fodder, and labour (`engine/labour-system.ts`).
- Genuinely new: a sprout tray with soak date, rinse clock, contamination pressure and harvest weight; a fodder tray with a dry-matter yield and a herd feeding action; a sanitation record shared by both.
- Closest existing analogue: a microgreen tray. Not a relabel: a sprout is rinsed repeatedly and eaten whole with a pathogen risk, while fodder is fed to animals and displaces purchased feed.

## Agronomy or husbandry requirements

Crops (food sprouts):

- Ground and climate: no soil. Jars or trays in a warm, humid room, then a light greening phase for leafy sprouts; temperature and rinse frequency drive growth and spoilage.
- Calendar: a three-to-seven day cycle year-round (`estimate`), soaked overnight and rinsed two or three times a day (`estimate`); continuous succession, not a season.
- Nutrients and water: the seed is the nutrient source; clean potable water and sanitized containers are the whole input. No fertilizer.
- Rotation, pests and disease: no rotation. Salmonella, Listeria and E. coli are the defining hazard, along with mold; seed lot quality and sanitation matter more than any field factor.
- Harvest form: drain, chill, hand-pack, and sell by the pound or in containers with a short shelf life.

Animals (hydroponic fodder):

- Housing and space: racks of shallow trays in a shed or greenhouse, warm and humid, with light; a soak tank and a rinse station.
- Feed and water: barley or oats soaked and grown six to eight days (`estimate`), fed fresh as a supplement to a balanced ration of hay, silage and grain; the herd still needs its published winter reserve.
- Breeding: not applicable; no herd of its own.
- Health and husbandry: mold and mycotoxins are the risk, and a sudden ration change can upset rumen or gut health. Fodder is a supplement, not a full ration.
- Labour: daily soak, tray rotation, rinse and cleaning; much of it is the same chore as sprouts.
- Manure and bedding: none directly; spent mats compost.

## Implementation proposal

1. Data-only stage: sprout seed and fodder seed product rows, container rows, tray and rack equipment rows, a sprout market entry in `catalog/data/markets/markets.json`, and a fodder feed row usable by `engine/livestock-nutrition.ts`. All provenance `estimate`.
2. Mechanics stage: a new `engine/sprout-fodder-enterprise.ts` with `SproutTrayState`, `FodderTrayState`, `sowSproutTray`, `rinseSproutTray`, `advanceSproutNight`, `harvestSproutTray`, `disposeSproutTray`, `sowFodderTray`, `harvestFodderTray` and `feedFodderToHerd`. Contamination reads rinse misses, room temperature and a persisted sanitation record through the existing greenhouse disease shape rather than a second model. Fodder converts fresh tray weight to dry matter and adds it to the herd feed reserve, capped by intake. Tools `manage_sprouts` and `manage_fodder` cover sow, rinse, harvest, feed and dispose with typed result codes. Invariants: tray count is bounded, a contaminated tray cannot be sold or fed, and fodder fed never exceeds herd intake.
3. Calibration stage: tray yields, contamination rates, dry-matter share, labour, energy and prices against Iowa references.

Existing runs stay byte-identical because neither enterprise exists on the opening farm and the state keys are absent from old saves.

## Equipment and facilities

- Existing that fits: a cooler, a water supply, a scale, and crates.
- Needed for sprouts: jars and trays, a rinse station, a chiller, a salad spinner or wash line, and sanitizer.
- Needed for fodder: fodder racks, shallow trays, a soak tank, a small pump and light bank.

Details and planned catalog rows: [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md).

## Markets and buyers

- Sprouts: grocery produce departments, food co-ops, restaurants, CSAs and farmers markets. The product is ready-to-eat, so grade and shelf life matter, and one contamination incident is existential.
- Fodder: the farm's own herd. There is no meaningful cash market; the return is the purchased feed it displaces, valued at feed book value.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Sprout yield per lb seed | no anchor | `estimate` | Species dependent |
| Sprout price per lb | no anchor | `estimate` | Channel and grade |
| Fodder fresh kg per tray | no anchor | `estimate` | Barley vs oats |
| Fodder dry-matter share | no anchor | `estimate` | Fed as a supplement |
| Contamination loss share | no anchor | `estimate` | Rinse and sanitation |

A calibration pass must prove the sprout enterprise covers seed, water, chilling and labour, that fodder displaces more feed value than it costs in seed and labour, and that a contaminated tray is always a loss.

## Data requests (external sources needed)

- FDA sprout safety requirements and Iowa licensing for ready-to-eat sales.
- Iowa grower records for sprout yields, rinse schedules, contamination and sanitation.
- ISU Extension or livestock-nutrition sources for fodder dry matter and ration substitution.
- Seed costs for mung, alfalfa, radish, barley and oats.
- Sprout prices in Iowa co-ops, grocery and restaurants.
- Energy and water use for a tray room.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[crop-operations#Specialty post-harvest and protected cultivation]]`
- `[[compliance-trade#Food safety]]`
- `[[marketing-channels#Direct channels]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Nutrition and growth]]`
- `[[machinery-labor#Labor]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Sprouts and fodder" section to `lat.md/crops.md` and a note on home-grown feed under livestock nutrition. Do not add it to lat.md before implementation.

## Risks and open questions

- Pathogen contamination in sprouts is a serious public-health risk and must not be a cosmetic check.
- Fodder economics are often overstated by sellers; the benchmark must not make it free feed.
- Mold can ruin a tray overnight in a humid room.
- The market for sprouts is small and metro-concentrated.
- Water use and wash-water disposal are easy to hide.

1. Is this one enterprise state or two separate seams?
2. Is fodder a feed product, a herd chore, or its own tray enterprise?
3. Does the first slice model the full sprout recall path or only lot traceability and a sale block?
4. Does fodder actually beat stored hay per dry-matter dollar in Iowa, or is it a labour-heavy supplement?

## Acceptance ideas

- Adding sprout and fodder rows leaves every existing opening and golden run byte-identical.
- A contaminated tray cannot be sold as food or fed to a herd, and its disposal costs money.
- A missed rinse raises contamination pressure and posts a real loss.
- Feeding fodder reduces purchased feed reserve and never exceeds intake.
- Tray count never exceeds the published bound through a tool argument.
- A harvested sprout lot gets a chilled, short-dated shelf life, and an uncooled lot loses shelf life.
