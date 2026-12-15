# Kernza (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [grass-hay.md](./grass-hay.md), [cereal-rye.md](./cereal-rye.md), [spring-wheat-and-spelt.md](./spring-wheat-and-spelt.md).

## Why Iowa

Kernza is the grain of intermediate wheatgrass, a perennial grass. Iowa State
University researchers have worked on its breeding, agronomy and end use for
years, and Iowa has small commercial acreage for specialty millers, bakers,
brewers and livestock forage. It is a deep-rooted perennial that holds soil and
can be cut for forage between grain years.

It is also honestly research-stage: grain yields are low beside annual small
grains, seed supply and markets are thin, and many plantings depend on research
or conservation interest. The benchmark should model that, not a mature commodity.

What the benchmark cannot test today: a multi-year grain stand with grain plus
forage harvest, stand-age yield decline, and an establishment year with no grain.

## Fit with the current system

- Reuses the perennial forage pattern in `catalog/data/crops/alfalfa.json`
  (`basis: per_cut`) and the overwintering pattern in `winter_wheat.json`.
- Reuses `engine/phenology.ts#createCropStand`, `engine/yield.ts#yieldPotential`,
  `engine/harvest.ts#harvestToInventory`, `engine/timing-curves.ts` and
  `engine/crop-quality.ts#refinedRotationQualityFactor`.
- Reuses the forage enterprise (`engine/forage.ts#FORAGE_CROPS`,
  `#beginForageCut`, `#baleForage`) and `engine/nutrient-recommendations.ts` for
  a low-N perennial budget.
- Genuinely new: `kernza` in `CROP_IDS`, a multi-year stand profile, a stand-age
  yield curve, grain and straw products, and a shared-biomass guard.
- Closest analogue: alfalfa's perennial multi-cut stand plus winter wheat's
  small-grain harvest. Not a relabel: one stand yields grain and forage for
  several years, and establishment dominates the economics.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: adapted across Iowa soils; deep roots and drought
  tolerance are the appeal, but seedlings are slow and weak.
- Calendar: plant late summer (Aug-Sep); the establishment year is forage-only;
  grain is harvested July-August from year two; a stand lasts `estimate` three to
  five years.
- Nutrients and water: low N as a perennial (`estimate` 40-80 lb/ac) with starter
  nutrients at establishment; late N invites lodging.
- Rotation, pests and disease: no within-stand rotation; establishment weeds,
  lodging and shattering are the main risks.
- Harvest form: combine the small grain, then bale straw or take a forage cut;
  the two harvests compete for the same biomass.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only: add `kernza` to `CROP_IDS`; add `catalog/data/crops/kernza.json`
   with per-cut GDD, multi-year months, an establishment flag and a grain ceiling;
   add seed, grain and straw rows, a grain-handling profile and varieties. No
   engine change.
2. Mechanics: persist a stand across years with a stand-age record and declining
   yield; refuse grain in the establishment year; add `FORAGE_CROPS.kernza` and a
   shared-biomass guard; add a rotation interval and a termination path.
3. Calibration: establishment survival, grain and forage yield by stand age, and
   specialty grain and forage prices against ISU Extension and grower data.

Existing runs stay byte-identical: no opening farm plants Kernza and the new
state is absent from old saves.

## Equipment and facilities

- Existing: small-grain drill, combine, dryer, baler, forage cutter, truck and bins.
- New: little or nothing; a seed cleaner or dehuller usually belongs to the buyer.
- Facilities: ordinary grain and hay storage; the stand itself is the long-lived asset.

## Markets and buyers

- Specialty millers and bakeries buying Kernza flour.
- Brewers and distillers using the grain.
- Restaurants and food companies marketing perennial-grain products.
- Livestock owners for straw and forage, plus conservation programmes.

The market is thin and contract-driven; without a buyer, grain is a low-value
feed lot.

## Economics

All values are provisional (`estimate`); none is calibrated. Grain yields are
low beside annual wheat, and the specialty premium plus forage and conservation
value is what makes the enterprise plausible. Calibration must prove a multi-year
stand beats a comparable annual rotation only when the premium is paid, and does
not beat it by an implausible factor. If it loses money without subsidies, the
model should say so.

## Data requests (external sources needed)

- ISU Extension intermediate wheatgrass and Kernza agronomy and enterprise data.
- USDA NASS acreage, yield and price for Kernza or intermediate wheatgrass, if reported.
- Grower records for establishment, yield by stand age and termination costs.
- Specialty grain and flour prices, seed prices and availability.
- Forage value and conservation-programme payment terms.

Each missing number blocks a calibration claim and keeps the crop `estimate`/low.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crops#Forage enterprise]]
- [[crops#Crop quality and rotation memory]]
- [[crops#Planting timing and weather losses]]
- [[catalog-domains#Schema and validation]]

When implemented, update the crop count in [[catalog-domains#Schema and validation]],
note the multi-year stand in [[crops#Crop development]] and add Kernza to
[[crops#Forage enterprise]]. Do not edit lat.md yet.

## Risks and open questions

- Overstating the crop: research-stage, thin markets, no money printer.
- Low grain yield and shattering can make harvest uneconomic.
- Establishment failure from weeds and slow early growth.
- Grain and forage harvests compete for the same biomass.

1. Is Kernza one crop with year-indexed stages, or a perennial block plus a grain
   harvest?
2. Does the first slice include forage, or grain only?
3. How is stand age represented: a stand counter or a field-history record?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- No grain is harvested in the establishment year.
- A grain harvest and a full forage cut cannot both take the whole stand.
- Stand yield declines with age and terminates only through a priced path.
- A 200-seed sweep shows no negative biomass or ungraded grain lot.
