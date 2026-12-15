# Greenhouse floriculture (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md), [orchard-and-berry-equipment.md](../../similar/equipment/orchard-and-berry-equipment.md).

## Why Iowa

Iowa has a real greenhouse and garden-center sector: bedding plants and hanging baskets in spring, mums in fall and poinsettias for Christmas, often attached to a retail garden center or landscape business. It is small next to corn and soybeans but genuine Iowa farming, concentrated around the metros and in family greenhouses, and heavily seasonal - the year's margin can sit in a few spring weekends and one holiday window.

What the benchmark cannot test today: a protected-cultivation enterprise whose product is a potted plant or flat rather than a field crop or cut stem, a bench-space limit, retail walk-in demand beside wholesale orders, and a crop that loses value while it waits because it was not watered, not pinched, or not sold before the holiday.

## Fit with the current system

- Reuses protected structures and greenhouse climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`, `#CLIMATE_ENERGY_CENTS`) and `[[crops#Greenhouse climate and IPM]]`.
- Reuses transplant nursery batches for plugs and cuttings (`engine/transplants.ts#raiseTransplants`, `#useTransplantBatch`, `TRANSPLANT_CROPS`).
- Reuses flower postharvest and demand patterns (`engine/flower-enterprise.ts#settleFloristDemand`, `engine/flower-quality.ts`, `engine/postharvest.ts#POSTHARVEST_LINES`), direct channels (`engine/direct-channels.ts#directSalePriceCents`, `#directCapacityRemaining`) and buyer standing (`engine/buyer-standing.ts`).
- Reuses labour and task assignment (`engine/labour-system.ts`, `engine/task-assignments.ts#planChore`).
- Genuinely new: a floriculture enterprise with bench space, a potting and pinching calendar, saleable potted lots, retail demand curves, holiday seasonality and shrink.
- Closest analogue: the cut-flower enterprise. Not a relabel: the unit is a living potted plant held for weeks, the buyer is often a retail customer on the property, value peaks on calendar holidays, and an unsold plant degrades or dies while occupying bench space the next crop needs.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: no field soil; a protected structure with heat, vents and humidity control. Bench temperature and humidity drive growth and disease, and winter heating dominates energy cost (`estimate`).
- Calendar: spring bedding plants and baskets keyed to the run's frost-free date; mums potted through spring and sold in fall; poinsettias propagated in summer, pinched and sold from late November. Poinsettia and mum timing turns on day length (`engine/chill-photoperiod.ts#dayLengthHours`).
- Nutrients and water: soilless media, controlled-release plus liquid feed, bench or drip irrigation; overwatering and drought both kill.
- Rotation, pests and disease: not a rotation crop. Botrytis, root rots, thrips, whitefly, fungus gnats and aphids; the greenhouse disease factor and sticky-card scouting are the right model.
- Harvest form: none in the field sense. Pot, pinch, space, stake and grade into saleable pots, flats and baskets, hand-handled and sold by the pot, flat or basket.

## Implementation proposal

1. Data-only stage: floriculture crop and product rows (`bedding_flat`, `hanging_basket`, `poinsettia_pot`, `mum_pot`), container/media/fertilizer rows, retail and wholesale plant channel entries in `catalog/data/markets/markets.json`, and bench/structure rows in `catalog/data/equipment.json`, all tagged `estimate`.
2. Mechanics stage: a new `engine/floriculture-enterprise.ts` with `FloricultureState`, `FLORICULTURE_CROPS` (potting date, bench days, pinch date, sale window, cold tolerance), `potUpCuttings`, `advanceFloricultureNight`, `pricePottedPlant` and `sellPottedPlant`. Bench space is a capacity in square feet or flats, checked at every potting. Shrink reads humidity, temperature, last watering and days past the sale window; seasonality multiplies base price on a calendar curve. The `manage_floriculture` tool covers pot, pinch, space, water and sell with typed codes. Invariants: bench occupancy never exceeds capacity, no lot prices without a grade, and a dead plant cannot be sold.
3. Calibration stage: plants per bench square foot, saleable share, shrink, heating energy per structure-night and prices against Iowa garden-center references.

Existing runs stay byte-identical because no opening farm has a floriculture enterprise and the state key is absent from old saves.

## Equipment and facilities

- Existing that fits: a greenhouse or high tunnel, a cooler, water supply, and the postharvest flower grading bench.
- Needed: potting bench and flat filler, bench irrigation, hanging-basket racks, carts, a retail checkout and display area, and a small cooler.

Details and planned catalog rows: [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md) for propagation and wash space, and [orchard-and-berry-equipment.md](../../similar/equipment/orchard-and-berry-equipment.md) for the cold-room and packing pattern.

## Markets and buyers

- Retail walk-in customers at an on-site garden center, with weekend peaks and a short spring window.
- Wholesale to garden centers, hardware stores, landscapers and municipalities.
- Holiday pre-orders from churches, offices and fundraisers for poinsettias.
- Farmers markets and fundraisers for surplus stock.

Grading is by shape, colour, pest cleanliness and bloom stage. Perishability is high inside the sale window and absolute after it; a wholesale order is a commitment that bench space must already cover.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Plants per bench sq ft | no anchor | `estimate` | By crop and pot size |
| Price per flat, basket or pot | no anchor | `estimate` | Retail vs wholesale |
| Shrink share | no anchor | `estimate` | Unsold and unwatered stock |
| Heating energy per night | catalog climate cost | `estimate` | Existing greenhouse constant |
| Labour minutes per pot | no anchor | `estimate` | Pot, pinch, water, sell |

A calibration pass must prove that a season of bench space pays for media, pots, heat, labour and shrink, that poinsettias recover their bench-months in one holiday window, and that no crop is risk-free money.

## Data requests (external sources needed)

- USDA NASS Iowa nursery, greenhouse and floriculture survey data.
- ISU Extension floriculture and greenhouse enterprise budgets.
- Iowa garden-center price lists for flats, baskets, mums and poinsettias.
- Grower records for bench space per plant, shrink and saleable share.
- Greenhouse heating energy and fuel prices for an Iowa winter.
- Poinsettia and mum schedules with photoperiod and pinch dates.

Each missing number blocks a calibration claim and keeps the enterprise `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[flowers#Markets and settlement]]`
- `[[crop-operations#Specialty post-harvest and protected cultivation]]`
- `[[marketing-channels#Direct channels]]`
- `[[machinery-labor#Labor]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Floriculture enterprise" section to `lat.md/crops.md` and a retail plant channel note under marketing channels. Do not add it to lat.md before implementation.

## Risks and open questions

- Heating an Iowa greenhouse through winter can swallow the poinsettia margin; energy must be a real cost.
- Shrink is invisible until it is a bench of dead plants; it must be legible in the observation.
- Seasonality concentrates cash flow and labour into a few weeks.
- Retail demand could be gamed by pricing high; the curve must be capacity- and week-aware.
- Pests and disease spread fast in a dense bench house.

1. Is a potted plant a crop stand on a protected field, or its own enterprise lot?
2. Is retail walk-in demand a channel, or an on-farm market with hours and staffing?
3. Do poinsettias and mums use the existing photoperiod gate or a floriculture calendar?
4. How much of the retail experience is in the first slice?

## Acceptance ideas

- Adding floriculture rows leaves every existing opening and golden run byte-identical, with no operation touching field soil pools.
- Bench occupancy never exceeds capacity through any tool argument.
- An unsold poinsettia past its window loses grade, then dies, and disposal costs money.
- Winter heating posts to utilities every heated night.
- A wholesale order larger than standing saleable plants is refused.
- The same plant sells for more in its peak week, and the multiplier is visible to the agent.
