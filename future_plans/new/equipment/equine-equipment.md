# Equine equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [horses.md](../animals/horses.md).

## Why Iowa

Iowa's equine economy is service and facility capital, not a meat enterprise: boarding stables, lesson and training barns, 4-H and show families, trail riders, draft teams at county fairs, carriage and hayride operators, and breeding farms. The densest boarding and lesson demand sits around Des Moines and Ames. There is no equine slaughter outlet in Iowa, so the equipment serves a living animal valued by age, training, temperament and show record.

What the benchmark cannot test today: stall capacity as housing, arena and round-pen scheduling, trailer haul, saddle and harness capital, and the manure handling of a barn full of horses.

## Fit with the current system

- Reuses: `skid_loader` with forks for manure and bedding, `baler_hay_equipment` for hay, `utility_tractor_75` and `grain_truck_25t` for haul, the `construct` capability, and housing kinds (`engine/housing.ts#HOUSING_KINDS`) with `[[livestock-systems#Housing and grazing]]`.
- Reuses labour, work orders and upkeep (`[[scheduler#Work orders]]`, `[[machinery-labor#Machinery wear]]`, `[[machinery-labor#Inputs and upkeep]]`), direct sales (`[[marketing-channels#Direct channels]]`) and agritourism (`[[enterprise-economics#Diversified enterprises]]`).
- Genuinely new: `specialist` rows for stall banks, arena footing and drag, round-pen panels, a horse trailer, tack sets, draft harness, a small manure spreader and stock-tank heaters; capacities in horses, arena hours and trailer loads.
- Closest existing analogue: the milking parlor and bulk tank as facility specialists that gate an animal enterprise, and the hay baler. Not a relabel: horses produce no product lot, and the revenue is boarding, lessons and services, so the equipment gates custody and scheduling rather than a milking collect.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Housing and space: stalls with runout, arena and round pen, a quarantine stall, tack room and wash rack.
- Feed and water: hay feeders, grain, salt and minerals, and heated water in winter.
- Health and husbandry: farrier every several weeks, dental and vet care, vaccination, deworming and leg wraps.
- Labour: daily feed, stall cleaning, turnout, exercise and lessons; seasonal hay and fair peaks.
- Manure and bedding: stall bedding and manure accumulate daily; the skid loader moves it and the spreader applies it.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add `specialist` rows `horse_stall_bank`, `arena_footing_drag`, `round_pen_panels`, `horse_trailer`, `tack_set`, `draft_harness`, `manure_spreader_small` and `stock_tank_heater`. Until new capabilities exist they carry `construct` (fixed gear), `haul` (trailer) or `fertilize` (spreader), `mount: self_propelled`, `tier: T1`, `crop_scope: []` and `estimate`/`low` provenance.
   - `catalog/data/animals/animals.json`: a stall-barn housing facility row if the species document needs a capacity unit; no new products.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `tend_horse`, `exercise_horse` and `haul_horse` only if horses need scheduled work; an arena drag can reuse `till`.
   - `engine/housing.ts`: stall capacity per barn, with quarantine as a separate capacity.
   - Tool surface: `buy_machine`, `create_housing`, `assign_task`, `manage_workforce` for farrier and trainer duties, and `book_contractor` if a farrier is a capped service pool.
   - Work-order operations: arena drag, manure haul and trailer trips; boarding and lessons are service contracts, not work orders.
3. Calibration stage: stalls per barn, arena hours per lesson, trailer loads, farrier visits per year and bedding per horse against Iowa boarding references.

Existing runs stay byte-identical because none of these rows are in the starting fleet and no opening enterprise references them.

## Equipment and facilities

All capacities and prices are `estimate` and need dealer and barn input.

- Stall bank: roughly a dozen stalls per barn with mats, buckets and hay feeders; capital per stall is in the low thousands `estimate`.
- Arena: fenced footing with a drag; an indoor arena is a building cost, an outdoor arena much less.
- Round pen: panels and gate for groundwork and training; hundreds to low thousands `estimate`.
- Horse trailer: two- to four-horse bumper or gooseneck; thousands to tens of thousands `estimate`, and it needs tires, brakes and floor inspection.
- Tack: saddles, bridles, pads and helmets; a draft harness is a separate several-hundred-to-thousands set.
- Manure: reuse `skid_loader`; the small spreader is hundreds to low thousands.
- Buildings: stall barn, tack room, hay storage and arena; reuse the existing structure kinds where possible.

## Markets and buyers

Equipment comes from dealers, consignment sales and farm auctions; used tack and trailers are normal. The enterprise it serves sells boarding, lessons, training, trail access, draft services and agritourism. Clients are monthly boarders, lesson families and event organizers; horses themselves sell privately or at auction and are illiquid.

## Economics

Provisional only (`estimate`): board per horse per month, lesson rate, training rate, bedding and hay per horse, farrier and vet per year, trailer and arena capital. Calibration must show boarding covers feed, labour and facility upkeep across a year and that lessons pay for arena time; a horse is not a licence to print money, and training value must not be free.

## Data requests (external sources needed)

- USDA NASS Iowa equine inventory and value series.
- Iowa boarding, lesson and training rate surveys (ISU Extension or Iowa horse industry sources).
- Dealer prices for stalls, arenas, round pens, trailers, tack and harness.
- Farrier, vet and insurance costs per horse.
- Iowa liability and signage requirements for lessons and boarding.
- Bedding and manure volume per horse.

Each missing item blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[livestock-systems#Housing and grazing]]`
- `[[enterprise-economics#Diversified enterprises]]`
- `[[marketing-channels#Direct channels]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Inputs and upkeep]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[environmental-systems#Manure management]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add an equine equipment note to the operations catalog. Do not add it to lat.md before implementation.

## Risks and open questions

- Liability from lessons, boarders and trailer use is a real cost, not a footnote.
- Horse welfare and neglect must be costly; a horse is not inventory that idles for free.
- Boarding revenue concentrates in a few clients who can leave together.
- Used tack and trailers are a hidden-quality market; condition must matter.
- Gameability: stall capacity must bound horses, not be bypassed by a tool argument.

1. Are horses an enterprise, an asset, or both?
2. Is boarding a service contract with a monthly ledger entry?
3. Does the trailer belong in `equipment.json` or in logistics?
4. Is the farrier a contractor pool or a hired worker?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A barn cannot hold more horses than its stalls through a tool argument.
- A trailer cannot haul more horses than its load rating.
- Arena drag and trailer maintenance wear, and can break down.
- Boarding income stops when a boarder leaves, and a neglected horse loses condition and value.
