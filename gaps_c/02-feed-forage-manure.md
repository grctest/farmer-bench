# 02 — Feed, forage, and manure logistics

Year-round feed budgeting plus the physical forage/manure cycle: cutting/harvest timing, silage fermentation and shrink, commodity feed buys, lagoon/pile storage levels, and spreading windows.

## What's covered today

- Rations, TMR components, growth curves, FCR, bunk space, thermal intake, ration-switch penalty — [[livestock-systems#Nutrition and growth]].
- Reserves fill by id order, hunger/thirst tiers, freeze, coverage days, condition drift, mortality — [[nutrient-herd-detail#Reserves and mortality]].
- Pasture growth, rest/residual, stocking density, grazing rotation — [[livestock-systems#Housing and grazing]].
- Manure nutrients, setbacks, winter-ban, incorporation timing; MMP thresholds/fees — [[environmental-systems#Manure management]], [[environmental-systems#Manure application]].
- Inputs market with macro pricing, shocks, caps, seed deposits — [[machinery-labor#Inputs and upkeep]].
- Storage/bin prep/spoilage, hauling — [[crop-operations#Hauling and storage]].

## Missing farmer/worker tasks

1. **Forage budget.** Fall feed inventory vs winter head-days; buy hay early vs risk spring shortage. No agent-visible "tons of hay-equivalent per animal-day" planner exists.
2. **Hay/silage making.** First/second/third cut timing (quality vs yield tradeoff, rain risk on windrows), bale wrapping, silage inoculant/packing, fermentation shrink, silo-face management. Forage quality pricing exists for alfalfa in [[crops#Crop quality and rotation memory]] but not the making operation.
3. **Feed sampling and shrink.** Core sampling stored silage/hay, mycotoxin screen on new corn, bunk/pile shrink from weather and face losses.
4. **Concentrate procurement.** Forward-booking soybean meal/corn, protein-mineral premix, milk replacer; delivery lead times under [[events-markets#Supply shocks and competitors]] rationing.
5. **Manure storage levels.** Lagoon/pit/pile capacity in days-to-full; overflow and complaint/penalty risk beyond the current fee/plan layer. Spreading competes with fieldwork for the same [[scheduler#Capacity]] crew/machine slots.
6. **Spreading windows.** Incorporation timing exists in [[environmental-systems#Manure application]] but there is no custom-applicator booking (dragline vs tanker) parallel to [[machinery-labor#Contractor capacity]], nor nutrient-credit substitution into the fertilizer plan in [[crops#Nutrients and fertilizer]].

## Animal/crop care at stake

Ration discontinuity and bunk competition cut gain and milk components; moldy/mycotoxin feed triggers the health/hazard paths in [[livestock-systems#Disease and health]] and [[nutrient-herd-detail#Body condition and hazards]]. Late-cut forage lowers digestible energy, raising purchased-feed cost. Full lagoons force winter spreading during bans, creating the exact compliance + neighbor-standing failure the sim wants to test via [[environmental-systems#Manure application]] and [[community-welfare#Community standing]].

## Implementation sketch

- **State seams:** `forageStores` (lot, cut date, quality band, shrink), `manureStorage` (capacity, days-to-full, storage type). Follow seam ownership in [[state-seams#Manure and advanced systems]] and validation in [[invariants#Sensing, water, waste, manure]].
- **Scheduler:** `cut_hay`, `chop_silage`, `wrap_bales`, `haul_manure`, `spread_manure` as work-order operations alongside [[scheduler#Work orders]], gated by trafficability in [[crops#Soil]] and weather windows in [[weather#Field weather]].
- **Night passes:** fermentation shrink, pile runoff, lagoon accumulation vs herd size from [[enterprise-economics#Upkeep, insurance, and lending]]-style accrual; face-spoilage rate tied to removal rate.
- **Tools:** `plan_forage_budget`, `book_feed_delivery`, `sample_feed`, `book_manure_applicator`, `get_storage_levels`. Price through [[finance#Ledger]] and [[machinery-labor#Inputs and upkeep]]; applicator capacity mirrors [[machinery-labor#Contractor capacity]].
- **Accelerators:** [[livestock-systems#Nutrition and growth]], [[crop-operations#Hauling and storage]], [[precision-agronomy#Scouting]] (for pre-cut quality), [[information-programs#Programs]] (nutrient-plan linkage).

## Agent test

"October inventory covers 70% of winter needs; spring hay price volatile; lagoon at 80%. Build a forage + manure plan: cut vs buy, applicator booking before freeze, no winter-ban spread, no stock-out."
