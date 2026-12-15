# Wheatgrass (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [microgreens.md](../../new/crops/microgreens.md), [lettuce-greens.md](../../new/crops/lettuce-greens.md), [herb-and-microgreen-equipment.md](../../new/equipment/herb-and-microgreen-equipment.md).

## Why Iowa

Wheatgrass is grown in Iowa two ways: trays of young grass in greenhouses, sheds
and basements for fresh juice, and field plots cut young for juicing and powder.
Buyers are juice bars, health-food stores, co-ops, CSAs, farmers markets and
online powder customers in college towns and the Des Moines metro.
It is a small indoor and direct-market specialty, but real Iowa farming that
follows the microgreens short-cycle pattern.

What the benchmark cannot test today: a repeated-cut grass tray, a ready-to-eat
raw juice with a days-long shelf life, and food-safety-driven loss.

## Fit with the current system

- Reuses greenhouse climate (`engine/greenhouse-climate.ts#enableGreenhouseClimate`,
  `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`) and protected
  structures (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`).
- Reuses tray batches (`engine/transplants.ts#raiseTransplants`), post-harvest,
  processing (`engine/value-added-processing.ts#PROCESSING_LINES`), direct sales
  (`engine/direct-channels.ts#directSalePriceCents`), food safety and the forage
  cut (`engine/forage.ts#FORAGE_CROPS`).
- Genuinely new: a `wheatgrass` identity, repeated cuts, juice and powder
  products, juicing/dehydration lines, lighting energy and a sanitation record.
- Closest analogue: microgreens trays plus an alfalfa cut. Not a relabel: a
  monocot regrown for cuts, consumed as raw juice or powder, failing through
  contamination rather than stand loss.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: trays on racks or benches, warm germination (`estimate`
  18-24 C), then light and airflow; field grass on ordinary Iowa cropland.
- Calendar: trays reach the first cut in `estimate` 7-10 days and regrow for two
  or three more cuts; field plots are cut `estimate` 60-90 days after drilling.
- Nutrients and water: pre-soaked seed, shallow media, bottom watering and little
  fertilizer for a ten-day crop; field plots need a grass-hay nitrogen budget.
- Rotation, pests and disease: mould and damping-off dominate trays, so
  sanitation matters more than rotation; field stands follow grass rotation rules.
- Harvest form: cut grass by hand or with a greens chopper, juiced fresh or
  dehydrated to powder. Juice is highly perishable and must be chilled.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only: add `wheatgrass` to `CROP_IDS` (or a tray list); add
   `catalog/data/crops/wheatgrass.json` with a short per-cut GDD and low yield
   ceiling; add seed, tray, juice and powder product rows; add juicer, dehydrator
   and grow-light equipment rows. No engine change.
2. Mechanics: wire trays through the transplant batch entity or a small
   `WheatgrassTrayState`; add `wheatgrass_juice`/`wheatgrass_powder` to
   `PROCESSING_LINES`; add `FORAGE_CROPS.wheatgrass`; charge lighting energy and
   require a sanitation record before harvest.
3. Calibration: tray yield, juice recovery, powder ratio, contamination rate,
   labour, energy and prices against Iowa grower references.

Existing runs stay byte-identical: no opening farm grows wheatgrass and it is in no default rotation.

## Equipment and facilities

- Existing that fits: protected structure, water, cooler, crates and scales.
- Needed: trays and domes, rack shelving with LED lights, a seeder, a
  masticating juicer, a dehydrator, bottles, labels and a sanitizer station.
- Facilities: a humidity-controlled room or greenhouse bay, chilled juice holding and dry powder storage.

Details: [herb-and-microgreen-equipment.md](../../new/equipment/herb-and-microgreen-equipment.md).

## Markets and buyers

- Juice bars and smoothie counters, buying fresh juice or trays weekly.
- Health-food stores, food co-ops and grocery produce departments.
- CSAs, farmers markets and online powder subscriptions.
- Restaurants and wellness businesses as a small add-on.

Grading is by colour, height, cleanliness and no mould; raw juice makes records, cold chain and traceability the real constraints.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Tray yield | no anchor | `estimate` | Ounces per tray, by cut |
| Juice recovery | no anchor | `estimate` | mL per tray |
| Juice and powder price | no anchor | `estimate` | Channel and package |

Calibration must prove yields, prices, energy and a real contamination loss
rate, and that no saleable juice comes from a failed tray.

## Data requests (external sources needed)

- ISU Extension or Iowa grower guidance for wheatgrass, if published.
- Iowa grower records for tray yields, cuts, juice recovery and contamination.
- Juice-bar, co-op, grocery and online powder prices by package size.
- Seed prices, LED lighting energy, juicer and dehydrator costs.
- FSMA Produce Safety Rule applicability and Iowa licensing for raw juice.

Each missing number blocks a calibration claim and keeps the enterprise
`estimate`/low.

## lat.md call-outs

Existing:

- [[crops#Greenhouse climate and IPM]]
- [[crop-operations#Specialty post-harvest and protected cultivation]]
- [[crop-operations#Value-added processing]]
- [[marketing-channels#Direct channels]]
- [[compliance-trade#Food safety]]

When implemented, note wheatgrass in the greenhouse and processing sections. Do not edit lat.md before.

## Risks and open questions

- Raw juice can carry pathogens; contamination must be a visible, costly loss.
- Market depth is thin and juice margins can be eaten by labour and waste.
- Powder quality fades with heat and age; shelf life must be dated.
- Tray production must not bypass the soil model.

1. Is wheatgrass a catalog crop id, or a tray enterprise with its own products?
2. Does the first slice model fresh juice, powder, or both?
3. Is field-grown wheatgrass a forage cut or a separate short-cycle stand?

## Acceptance ideas

- Adding wheatgrass rows leaves every opening and golden run byte-identical.
- A tray with an open sanitation failure cannot be harvested as saleable, and
  disposal costs money.
- Lighting energy posts each night and scales with tray area and light hours.
- Juice and powder lots carry a dated shelf life; an expired lot cannot be sold.
- A 200-seed sweep shows no negative tray quantity and no juice above the
  recovered yield.
