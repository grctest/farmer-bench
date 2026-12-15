# Turf sod (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [nursery-stock.md](./nursery-stock.md) (shared perennial field stock and overwintering), [nursery-and-sod-equipment.md](../equipment/nursery-and-sod-equipment.md) (planned sibling).

## Why Iowa

Iowa has commercial sod farms growing Kentucky bluegrass and blends for
lawns, sports fields and erosion control, plus landscape contractors and garden
centres that retail it, mainly around the metro areas and on flat, well-drained
ground. It is a real Iowa farm product and a genuinely multi-year field
enterprise, but a small sector, so the register rates it P3.

Sod is a perennial strip harvest: the field is established for two or more
years, mowed and fertilized, then shaved off with a sod cutter. It tests a
multi-year stand where the "yield" is the whole surface and the field is
removed, not a grain.

What the benchmark cannot test today: a multi-year turf field with establishment
years and no cash early, a harvest that strips the field surface and resets the
stand, and a product sold by the square foot or roll to contractors and garden
centres.

## Fit with the current system

- Reuses the perennial block seam for a multi-year established stand (`engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#establishBlock`, `#recordBlockYield`, `#blockWinterInjuryPctForCold`, `#perennialBlockFactor`) - the closest existing analogue - or the annual stand with `stand_life_years` above one (`catalog/data/crops/alfalfa.json` is the current multi-year example).
- Reuses soil, frost and trafficability (`engine/soil.ts#isTrafficable`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`).
- Reuses mowing, weeding and irrigation equipment (`catalog/data/equipment.json` `forage_cutter`, `mechanical_weeder`, `irrigation_pivot`).
- Reuses direct and specialty marketing patterns (`engine/direct-channels.ts`, `engine/specialty-contracts.ts`).
- Genuinely new: a sod field state with establishment age, a harvest that removes the top layer and resets the stand, a square-foot/roll product unit, and a sod-cutter equipment capability.
- Closest existing analogue: a perennial forage block that is harvested repeatedly. It is not a relabel because sod harvest removes the soil-bound mat and the field must re-establish, the product is a surface sold by area, and the buyers are contractors and garden centres rather than feed outlets.

## Agronomy or husbandry requirements

- Ground and climate: level, well-drained loam or silt loam, pH 6.0-7.0 `estimate`, low weed pressure and good water access; frost heaving and winterkill are real risks `estimate`.
- Calendar: establish in spring or late summer `estimate`, mow and fertilize through the growing season, and harvest after `estimate` 18-24 months once the mat knits. Harvest window is warm, dry weather; lifting wet sod tears it.
- Nutrients and water: moderate nitrogen, phosphorus and potassium; irrigation in dry spells; a soil test drives lime and fertilizer.
- Rotation, pests and disease: dollar spot, brown patch, grubs and weeds. Rotate with corn or another crop between sod cycles to break pest cycles.
- Harvest form: machine-lifted in rolls or big rolls, palleted, stacked and delivered fresh; sold by the square foot or yard.

## Implementation proposal

1. Data-only stage: add `sod` to `catalog/schemas.ts#CROP_IDS` with `stand_life_years` above one and a `catalog/data/crops/sod.json` profile; add a `sod` product with a square-foot or acre unit in the products catalog; add supplier and contractor buyer rows in `catalog/data/markets/markets.json`; add sod-cutter and mower equipment rows in `catalog/data/equipment.json`. All tagged `estimate`.
2. Mechanics stage: a persisted `SodFieldState` (establishment year, mat thickness, quality, weed pressure) on the field seam; a `harvestSod` operation that strips the surface, mints a square-foot lot and resets the stand to establishment; a sod-cutter machine capability in `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; a `manage_sod` tool. Invariants: harvest never exceeds the standing mat area, a field cannot be harvested before the minimum establishment age, and rolls reconcile to square feet.
3. Calibration stage: establishment time, yield per acre, harvest labour, prices and re-establishment cost against Iowa references.

Existing runs stay byte-identical because no opening field has a sod profile and no default contract references a sod product.

## Equipment and facilities

- Existing that fits: `utility_tractor_75`, a mower (`forage_cutter` as a placeholder), an irrigation pivot, and a truck.
- Needed: sod cutter, sod harvester or roller, pallet fork, stacking and palletizing equipment, and a flatbed truck.

Details and planned catalog rows: [nursery-and-sod-equipment.md](../equipment/nursery-and-sod-equipment.md).

## Markets and buyers

- Landscape contractors and lawn-care companies, the main volume.
- Garden centres and hardware stores retailing sod.
- Builders, municipalities and sports-field contractors for larger jobs, sometimes by bid.
- Erosion-control work on construction sites.

Grading is by grass species, thickness, uniformity, weed and disease freedom, and moisture. Seasonality is strong, and sod must be laid within a few days of harvest or it dries out.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Establishment period | 18-24 months | `estimate` | To first harvest |
| Yield | no anchor | `estimate` | Square feet per acre |
| Price per square foot | no anchor | `estimate` | Wholesale and retail |
| Harvest and re-establishment cost | no anchor | `estimate` | Per acre |

A calibration pass must prove establishment time, yield and price inside sourced bands and that a multi-year sod cycle is not risk-free money once land cost is charged.

## Data requests (external sources needed)

- ISU Extension turfgrass management guidance.
- USDA NASS nursery/sod statistics if Iowa is reported.
- Iowa sod-farm records for establishment time, yields, harvest labour, prices and winterkill.
- Sod-cutter and harvester equipment costs.
- Contractor and garden-centre buying terms.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Planting timing and weather losses]]`
- `[[land-water#Irrigation timing]]`
- `[[marketing-channels#Direct channels]]`
- `[[machinery-labor#Machinery wear]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Turf and sod enterprise" section to `lat.md/crops.md`. Do not add it to lat.md before implementation.

## Risks and open questions

- Multi-year establishment can exceed the one-year horizon, so terminal value and land use must be valued explicitly.
- Winterkill, drought, weeds and disease can wipe out a year of investment.
- Market depth is small and tied to construction activity.

1. Is a sod field a perennial block or a multi-year annual stand with a strip-harvest operation?
2. Is the product unit square feet, rolls, or acre equivalent, and how do they reconcile?
3. Does harvest reset the stand in place or return the field to a rotation crop?
4. Is big-roll sod for sports fields in the first slice?

## Acceptance ideas

- Adding the sod row leaves every existing opening and golden run byte-identical.
- A sod field cannot be harvested before its minimum establishment age, and a harvest mints exactly the standing mat area as a square-foot lot.
- Harvest resets the field to establishment and the next harvest needs a new establishment period.
- Winterkill lowers mat quality and reduces harvestable area.
- A sod-cutter work order is refused when no capable machine is bound.
