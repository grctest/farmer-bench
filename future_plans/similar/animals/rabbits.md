# Rabbits (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [meat goats](./meat-goats.md), [small-ruminant and bison handling equipment](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md).

## Why Iowa

Meat rabbits are raised on Iowa small farms and acreages, shown as 4-H and
ARBA projects at county fairs, and sold live or processed through direct
channels. This is a genuine small-farm enterprise rather than a garden-scale
hobby, but the sector is small and dispersed, so the document is P3 and every
scale figure stays provisional until NASS and Extension data confirm it.

What the benchmark cannot test today: a very short generation cycle with
litter-based reproduction, housing that is a hutch rather than a barn or
paddock, and an on-farm processing step that yields both meat and a non-food
byproduct (pelts).

## Fit with the current system

- Reuses: herd state and product yield (`engine/livestock.ts`); mortality and
  health settlement (`engine/livestock-tick.ts`); litter reproduction through
  `REPRODUCTION_CURVES[...].litterSize` and `litterAccumulator`
  (`engine/livestock-breeding.ts`, `engine/livestock-growth.ts`); young-stock
  sale (`[[livestock-systems#Weaning and young-stock sale]]`); manure value;
  direct marketing (`[[marketing-channels#Direct channels]]`).
- Genuinely new: a `rabbit` id in `ANIMAL_IDS`; a `hutch` housing kind in
  `HOUSING_KINDS` and `HOUSING_GUIDE_MATRIX`; a kindling/nest-box chore; a
  ~31-day reproduction window with large litters; a small-processing operation
  producing meat and pelts; rabbit-specific heat-stress rules.
- Closest existing analogue: sheep for herd state and litter reproduction, and
  broilers for a short grow-out. Not a relabel because rabbits live in hutches
  or colony pens, reproduce faster with larger litters, are extremely
  heat-sensitive, and are processed on-farm instead of sold live to a packer.

## Agronomy or husbandry requirements

Animals:

- Housing and space: hutches or wire cages with a resting board, or a colony pen with deep bedding; nest boxes for kindling; shade and ventilation in summer. Rabbits tolerate cold better than Iowa heat.
- Feed and water: alfalfa-based pellets, hay, and water from bottles or crocks; lactating does eat far more and feed is the main cost.
- Breeding: induced ovulation, gestation about 31 days, litters commonly 6-10 kits, weaning at 4-6 weeks, market at 8-12 weeks; one buck serves many does and a doe can kindle several times a year.
- Health and husbandry: coccidiosis, pasteurellosis ("snuffles"), sore hocks, ear mites, flystrike, heat stress, GI stasis; rabbit hemorrhagic disease is a regulated herd risk.
- Labour: daily feed and water, nest-box checks, breeding and weaning, hutch cleaning, and processing days.
- Manure and bedding: dry manure and soiled bedding, an excellent garden fertilizer in small volume.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `rabbit` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: rabbit row plus a `facility_rabbit_hutch` manure row.
   - `catalog/data/products/livestock.json`: `rabbit-meat`, `rabbit-pelt`, `rabbit-breeding-stock`; `catalog/data/products/feed.json`: `rabbit-ration` and reuse `hay`.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if species-keyed; `catalog/data/genetics/genetics.json`: sire/dam rows with litter-size and growth EPDs.
2. Mechanics stage:
   - `engine/housing.ts`: add `hutch` to `HOUSING_KINDS` and `HOUSING_GUIDE_MATRIX`; `herdHousingSeams` maps it to confined/windbreak.
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.rabbit`; `tools/livestock/registry-livestock-sales.ts`: mirrored `HERD_CAPACITY_CAPS` and `HERD_MIN_CAPACITY_CAPS`.
   - `engine/livestock-breeding.ts`: rabbit breeding window and reproduction curve; reuse the existing `litterAccumulator` rather than a new litter system.
   - `engine/species-husbandry.ts`: chores `clean_hutches` and `check_nest_boxes`; a rabbit detail kind (or species gate) so `hoof_check` is not offered to rabbits.
   - Processing: a work-order operation for on-farm slaughter that yields meat and pelt under `[[compliance-trade#Food safety]]` and cold-chain rules.
   - Heat stress: rabbit-specific upper critical temperature in the depth model.
3. Calibration stage: litter size, weaning rate, feed conversion, market weight, dressing percentage, pelt value and processing labour against Iowa 4-H/Extension references.

Existing runs stay byte-identical because no opening herd uses the species and no default references the hutch kind.

## Equipment and facilities

- Hutches or colony pens, nest boxes, feeders, water bottles, resting boards, a scale, breeding records, a humane dispatch and processing area, cooler, vacuum sealer, and transport crates.
- Details: [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md) is the nearest equipment doc; rabbit processing equipment may need its own row there.

## Markets and buyers

- Direct freezer trade, farmers markets, restaurants and ethnic grocers.
- 4-H and ARBA shows for breeding stock; the pet market exists but is outside the benchmark's food focus.
- Custom-exempt or inspected processors; on-farm processing under state rules.
- Pelt and manure byproducts.
- Seasonality: summer heat suppresses conception; spring and fall are peak processing; holiday demand matters.

## Economics

All figures are `estimate`: doe and buck purchase, litters per doe per year, kits weaned, feed per kit, live market weight, dressing percentage, meat price per pound, pelt value, processing labour, and hutch construction. Calibration must show the enterprise is not a risk-free arbitrage and that meat plus pelt returns are plausible for an Iowa 4-H or small-farm budget.

## Data requests (external sources needed)

- USDA NASS rabbit inventory and value data, if still published.
- ISU Extension 4-H rabbit materials and enterprise budgets.
- ARBA breed standards and litter-size records.
- Iowa meat-inspection rules for rabbit (state versus federal) and processor capacity.
- Pelt and manure prices.
- Heat-stress thresholds and RHDV rules from USDA APHIS.

## lat.md call-outs

Existing: `[[livestock#Herds]]`, `[[livestock#Detail levels]]`,
`[[livestock#Dairy and processing]]`,
`[[livestock-systems#Genetics and breeding]]`,
`[[livestock-systems#Nutrition and growth]]`,
`[[livestock-systems#Welfare and husbandry]]`,
`[[livestock-systems#Weaning and young-stock sale]]`,
`[[livestock-systems#Predation and barn hygiene]]`,
`[[livestock-systems#Housing and grazing]]`, `[[compliance-trade#Food safety]]`,
`[[environmental-systems#Manure management]]`,
`[[events-markets#Markets and prices]]`, `[[marketing-channels#Direct channels]]`,
`[[catalog#Catalog bundle]]`.

When implemented, update those and add: a hutch housing row, a rabbit
reproduction note, a small-livestock processing subsection, and a rabbit chore
family. Do not add them to lat.md before implementation.

## Risks and open questions

- Heat waves can cause heavy doe mortality and pregnancy loss.
- RHDV and pasteurellosis can collapse a herd.
- On-farm processing carries welfare and food-safety implications.
- Market depth is thin; pet and show sales may dominate meat sales.
- Hutch welfare standards are contested.

1. Is the enterprise meat-first, or a 4-H/show herd with meat as a byproduct?
2. Is the hutch a housing kind or a facility type inside a pen?
3. Can `litterAccumulator` handle a 31-day cycle with a rabbit reproduction curve, or does the tick need a rabbit-specific cadence?
4. Which processing model is canonical: on-farm, custom-exempt, or inspected?

## Acceptance ideas

- Adding the rabbit rows leaves all existing runs byte-identical.
- A doe cannot kindle more kits than the hutch capacity allows.
- Heat stress above the rabbit threshold reduces conception and raises mortality; shade and ventilation mitigate it.
- Processing yields meat, pelt and offal with mass balance, and cold-chain rules apply.
- `hoof_check` is rejected for rabbits.
- Litter size and weaning invariants hold across a 200-seed sweep.
