# Iowa farm-product coverage map

A single inventory of what Iowa farms raise and grow, mapped against what FarmBench covers. It exists so no enterprise is dropped silently: every product is either in the system, planned in a document, held in the register, or excluded with a reason.

This is a planning map, not a statistical report. Iowa-presence statements are qualitative. No number here is calibrated unless the row says it comes from the repository.

## Status legend

| Status | Meaning |
| --- | --- |
| In system | Catalogued and implemented in `src/farmbench/catalog/data/` today. |
| Planned | A document exists under `similar/` or `new/`. |
| Register only | Listed in [README.md](./README.md), no document yet. |
| Already supported | An engine feature exists; no separate content plan is needed. |
| Excluded | Not farmed in Iowa, climate-infeasible, or not a farm enterprise. |

## 1. Commodity field crops

The backbone of Iowa agriculture. Corn, soybeans, hogs and eggs are the state's signature products, and the benchmark already models the first two plus a broad set of alternative field crops.

| Product | Status | Where |
| --- | --- | --- |
| Corn (full season, early) | In system | `catalog/data/crops/corn.json`, `corn_early.json` |
| Soybeans | In system | `catalog/data/crops/soybean.json` |
| Winter wheat | In system | `catalog/data/crops/winter_wheat.json` |
| Oats, barley, sorghum, sunflower, canola | In system | `catalog/data/crops/` |
| Dry edible beans, potato, sugar beet, alfalfa | In system | `catalog/data/crops/` |
| Cover-crop mix | In system | `catalog/data/crops/cover_mix.json` |
| Corn silage | Planned | [corn-silage.md](./similar/crops/corn-silage.md) |
| Sweet corn | Planned | [sweet-corn.md](./similar/crops/sweet-corn.md) |
| Popcorn | Planned | [popcorn.md](./similar/crops/popcorn.md) |
| Cereal rye | Planned | [cereal-rye.md](./similar/crops/cereal-rye.md) |
| Triticale | Planned | [triticale.md](./similar/crops/triticale.md) |
| Field peas | Planned | [field-peas.md](./similar/crops/field-peas.md) |
| Buckwheat, flax | Planned | [buckwheat.md](./similar/crops/buckwheat.md), [flax.md](./similar/crops/flax.md) |
| Spring wheat and spelt | Planned | [spring-wheat-and-spelt.md](./similar/crops/spring-wheat-and-spelt.md) |
| Annual forage grasses (sudangrass, millet, annual rye) | Planned | [annual-forage-grasses.md](./similar/crops/annual-forage-grasses.md) |
| Identity-preserved grains (waxy corn, high-oleic soy, blue corn) | Planned | [identity-preserved-grains.md](./similar/crops/identity-preserved-grains.md) |
| Wheatgrass | Planned | [wheatgrass.md](./similar/crops/wheatgrass.md) |
| Sweet sorghum | Planned | [sweet-sorghum.md](./similar/crops/sweet-sorghum.md) |
| Kernza | Planned | [kernza.md](./similar/crops/kernza.md) |
| Hemp (grain, fiber) | Planned | [hemp.md](./new/crops/hemp.md) |
| Hops | Planned | [hops.md](./new/crops/hops.md) |
| Native grass seed and biomass | Planned | [native-seed-and-biomass.md](./new/crops/native-seed-and-biomass.md) |
| Proso millet | Register only | Sorghum/millet profile already covers the family shape |
| Malting barley | Register only | Barley exists; malting quality is already a grade band |
| Edamame | Register only | Soybean variant; fresh-market handling would ride the vegetable seam |
| Corn seed production and other seed crops | Excluded for now | The user decided against seed production; revisit only on request |
| Camelina, quinoa, amaranth | Register only | Niche; no Iowa commercial base to calibrate against |
| Lentils, chickpeas | Excluded | Not an Iowa crop at scale |
| Cotton, rice, sugarcane, peanuts, tobacco | Excluded | Climate-infeasible or not farmed in Iowa |

## 2. Forage, hay and silage

Livestock feed and a saleable crop in its own right. The forage enterprise already handles windrows, baling, storage and feed budgets.

| Product | Status | Where |
| --- | --- | --- |
| Alfalfa hay | In system | `catalog/data/crops/alfalfa.json`, `engine/forage.ts` |
| Hay and silage products | In system | `catalog/data/products/feed.json` |
| Straw baling | In system | `bale_straw` work-order operation |
| Corn silage | Planned | [corn-silage.md](./similar/crops/corn-silage.md) |
| Grass hay (timothy, brome, orchardgrass) | Planned | [grass-hay.md](./similar/crops/grass-hay.md) |
| Annual forage grasses | Planned | [annual-forage-grasses.md](./similar/crops/annual-forage-grasses.md) |
| Rye/triticale forage | Planned | [cereal-rye.md](./similar/crops/cereal-rye.md), [triticale.md](./similar/crops/triticale.md) |
| Oat hay | Register only | Byproduct of an existing crop; no separate profile needed yet |
| Teff hay | Register only | Niche; folded into annual forage grasses |

## 3. Vegetables

Pumpkin is the only vegetable with a full annual profile today. The vegetable enterprise umbrella plus individual crop plans cover the fresh-market long tail.

| Product | Status | Where |
| --- | --- | --- |
| Pumpkin | In system | `catalog/data/crops/pumpkin.json` |
| Sweet corn, green beans, sweet potatoes, horseradish | Planned | `similar/crops/` documents |
| Tomato, pepper, cabbage, onion, garlic, lettuce/greens | Planned | `new/crops/` documents |
| Carrot, melon, cucumber, winter squash | Planned | `new/crops/` documents |
| Asparagus, rhubarb | Planned | `new/crops/` documents |
| Beets, broccoli, cauliflower, radish, parsnip, eggplant, leek | Planned | `new/crops/` documents |
| Culinary herbs, microgreens | Planned | [culinary-herbs.md](./new/crops/culinary-herbs.md), [microgreens.md](./new/crops/microgreens.md) |
| Shared fresh-market mechanics | Planned | [vegetable-enterprise.md](./new/crops/vegetable-enterprise.md) |
| Brussels sprouts, okra, lima beans, turnip/rutabaga, kohlrabi, celery, fennel | Register only | Grown in Iowa but small-scale; add rows under the vegetable umbrella when needed |
| Shallots, hot peppers, chard/collards | Register only | Covered by the onion, pepper and greens plans respectively |
| Artichoke and other warm-climate vegetables | Excluded | Not Iowa field crops |

## 4. Perennial fruit

The engine already has a perennial block system with apple, grape, peach, cherry and strawberry profiles. The plans deepen each enterprise and add the rest.

| Product | Status | Where |
| --- | --- | --- |
| Apple, grape, strawberry, peach, cherry | Planned | `similar/crops/` documents (profiles already exist in `engine/perennial-blocks.ts`) |
| Raspberry, blueberry, pear, plum | Planned | `similar/crops/` documents |
| Blackberry, elderberry | Planned | [blackberries.md](./similar/crops/blackberries.md), [elderberries.md](./similar/crops/elderberries.md) |
| Hardy kiwi, fig, serviceberry, sea buckthorn, nanking cherry | Planned | [hardy-small-fruits.md](./similar/crops/hardy-small-fruits.md) |
| Currants/gooseberries | Register only | Niche Iowa plantings |
| Aronia | Register only | Niche; shares the shrub-fruit pattern with elderberries |
| Honeyberry | Register only | Emerging Iowa interest |
| Pawpaw | Register only | Native but a small tree; outside the current small/medium plant scope |
| Citrus, olive, banana, cranberry | Excluded | Not commercially farmed in Iowa |

## 5. Livestock and poultry

Herds, poultry lifecycle, dairy, apiary and working dogs exist. Most remaining Iowa species reuse those seams; a few need new mechanics.

| Product | Status | Where |
| --- | --- | --- |
| Laying hens, broilers | In system | `animals.json`, `engine/poultry.ts` |
| Beef cow-calf, feedlot, swine, sheep | In system | `animals.json`, herd/livestock engines |
| Dairy cows | In system | `engine/dairy-operations.ts` |
| Honey bees | In system | `catalog/data/apiary/`, `engine/bees.ts` |
| Guardian dogs | In system | `animals.json`, `engine/predation.ts` |
| Pond aquaculture (fish) | Already supported | `engine/animal-enterprises.ts` |
| Turkeys | Planned | [turkeys.md](./similar/animals/turkeys.md) |
| Meat goats | Planned | [meat-goats.md](./similar/animals/meat-goats.md) |
| Dairy goats | Planned | [dairy-goats.md](./new/animals/dairy-goats.md) |
| Rabbits | Planned | [rabbits.md](./similar/animals/rabbits.md) |
| Ducks, geese | Planned | [ducks.md](./similar/animals/ducks.md), [geese.md](./similar/animals/geese.md) |
| Quail, pheasants | Planned | [quail.md](./similar/animals/quail.md), [pheasants.md](./similar/animals/pheasants.md) |
| Bison | Planned | [bison.md](./similar/animals/bison.md) |
| Horses | Planned | [horses.md](./new/animals/horses.md) |
| Llamas/alpacas | Planned | [llamas-alpacas.md](./similar/animals/llamas-alpacas.md) |
| Farmed deer/elk | Planned | [farmed-deer-and-elk.md](./new/animals/farmed-deer-and-elk.md) |
| Angora goats (mohair) | Planned | [angora-goats.md](./similar/animals/angora-goats.md) |
| Squab pigeons | Planned | [squab-pigeons.md](./similar/animals/squab-pigeons.md) |
| Mason bees | Planned | [mason-bees.md](./similar/animals/mason-bees.md) |
| Veal calves | Planned | [veal-calves.md](./similar/animals/veal-calves.md) |
| Farmed trout | Planned | [farmed-trout.md](./new/animals/farmed-trout.md) |
| Dairy sheep | Register only | Very small Iowa presence; would extend the dairy profile |
| Donkeys, mules | Register only | Guardian/draft variant of the equine seam |
| Guinea fowl, peafowl, chukar | Register only | Hobby or game-bird scale |
| Oxen/draft cattle | Register only | Hobby scale |
| Mink | Excluded | Declining fur sector, not a growing Iowa enterprise |
| Emu/ostrich | Excluded | Not an established Iowa enterprise |
| Worms/vermicompost, insects | Register only | Tiny scale; revisit if a real market appears |

## 6. Specialty crops and farm products

Products that are neither a field crop nor a standard livestock enterprise.

| Product | Status | Where |
| --- | --- | --- |
| Cut flowers, sunflower flowers | In system | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `engine/flower-enterprise.ts` |
| Honey, wool | In system | Apiary and sheep product paths |
| Mushrooms | Planned | [mushrooms.md](./new/crops/mushrooms.md) |
| Maple syrup | Planned | [maple-syrup.md](./new/crops/maple-syrup.md) |
| Christmas trees | Planned | [christmas-trees.md](./new/crops/christmas-trees.md) |
| Tree nuts | Planned | [tree-nuts.md](./new/crops/tree-nuts.md) |
| Sod/turf | Planned | [sod.md](./new/crops/sod.md) |
| Nursery stock | Planned | [nursery-stock.md](./new/crops/nursery-stock.md) |
| Greenhouse floriculture | Planned | [greenhouse-floriculture.md](./new/crops/greenhouse-floriculture.md) |
| Sprouts and hydroponic fodder | Planned | [sprouts-and-fodder.md](./new/crops/sprouts-and-fodder.md) |
| Ginseng, goldenseal, ramps and other woodland botanicals | Excluded for now | Woodland/forestry-adjacent; the user excluded them from the current content scope |
| Lavender | Register only | Iowa lavender farms exist but are niche |
| Poplar/willow biomass | Excluded | Forestry-adjacent, multi-decade asset |

## 7. Equipment coverage

Every machine family needed by the planned enterprises has a document:

- Similar: [poultry additions](./similar/equipment/poultry-additions-equipment.md), [small-ruminant and bison handling](./similar/equipment/small-ruminant-and-bison-handling-equipment.md), [orchard and berry](./similar/equipment/orchard-and-berry-equipment.md), [llama/alpaca fiber](./similar/equipment/llama-alpaca-fiber-equipment.md).
- New: [dairy goat](./new/equipment/dairy-goat-equipment.md), [equine](./new/equipment/equine-equipment.md), [vegetable](./new/equipment/vegetable-equipment.md), [mushroom](./new/equipment/mushroom-equipment.md), [maple](./new/equipment/maple-equipment.md), [Christmas tree](./new/equipment/christmas-tree-equipment.md), [hops and hemp](./new/equipment/hops-and-hemp-equipment.md), [native seed](./new/equipment/native-seed-equipment.md), [tree nut](./new/equipment/tree-nut-equipment.md), [cervid handling](./new/equipment/cervid-handling-equipment.md), [nursery and sod](./new/equipment/nursery-and-sod-equipment.md), [herb and microgreen](./new/equipment/herb-and-microgreen-equipment.md), [trout RAS](./new/equipment/trout-ras-equipment.md).

## 8. What the map says about priorities

- The commodity core is well covered; the remaining field-crop gaps are about **harvest form** (silage, sweet corn, popcorn) rather than new plants.
- The biggest structural gap is the **fresh-market vegetable enterprise**, because it brings hand labour, perishability, direct buyers and food safety that no current subsystem exercises end to end.
- The most **Iowa-specific** missing animal enterprises are turkeys (a major Iowa sector on an existing pipeline) and dairy goats (the one Iowa dairy where farmstead processing is normal).
- Perennial fruit is mostly a matter of deepening five existing block profiles and adding four more, not building a new system.
- Everything left in the register is either a hobby-scale animal, a niche crop, or an enterprise variant. Nothing major is unaccounted for.

## 9. Current content-scope decisions

- **Seed production** (corn seed, clover/timothy/brome seed, turf seed) is out of scope for now.
- **Woodland botanicals** (ginseng, goldenseal, ramps) are out of scope for now.
- **Long-lived tree crops** are out of scope; the work favours small and medium plants, with existing tree-nut and Christmas-tree plans standing as the exceptions already written.
- **Excluded by climate or absence**: cotton, rice, sugarcane, peanuts, tobacco, citrus, olives, cranberries, bananas, and similar.
- Aquaculture is already supported (pond) and is being extended with [farmed trout](./new/animals/farmed-trout.md).
