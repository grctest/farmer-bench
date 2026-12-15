# Future plans: Iowa content backlog

Proposed additions to FarmBench's crop, animal and equipment content, each in
its own document. Nothing here is implemented. The benchmark is set in Central
Iowa, so inclusion is decided by real Iowa farming, not by what a farming game
happens to ship.

The existing [emergency-preemption.md](./emergency-preemption.md) is an
engine-mechanics proposal and is unrelated to this content register. The
[Iowa coverage map](./iowa-coverage-map.md) inventories every Iowa farm
product against its coverage status.

## Ground rules

1. **Iowa-only.** If nobody farms or raises it in Iowa, it does not get a
   document. Climate-infeasible crops (cotton, rice, sugarcane, citrus, coffee,
   tea, peanuts, olives, cranberries, tobacco) are excluded outright.
2. **Popular or commercially real.** A garden crop or a four-head hobby flock
   needs a stated reason. The register records the decision either way so
   nothing is silently dropped.
3. **One document per crop, animal or equipment family**, named
   `<kebab-case>.md` under `similar/` or `new/`, in `animals/`, `crops/` or
   `equipment/`.
4. **Every document follows [TEMPLATE.md](./TEMPLATE.md)**: Iowa rationale, fit
   with the current system, agronomy/husbandry needs, staged implementation,
   equipment, buyers, economics, external data requests, lat.md call-outs,
   risks and acceptance ideas.
5. **Provisional numbers stay provisional.** Any yield, price or cost that is
   not sourced from the repository is tagged `estimate` and listed as a
   calibration request.

## What `similar` and `new` mean

- **`similar/`** - expressible by adding catalog rows and profiles plus wiring
  into an engine subsystem that already exists (annual crop stand, forage
  enterprise, perennial block, poultry lifecycle, small-ruminant herd, root
  crop logistics, existing tool families). Mostly data, schema and tool-surface
  work; no new engine subsystem.
- **`new/`** - needs at least one new engine subsystem or state seam: a new
  enterprise type, processing chain, marketing/handling path, non-food animal
  economics, or indoor/forest product system.

The split is about implementation effort, not importance. A `new/` item can be
Iowa-critical and a `similar/` item can be niche.

Priority tags inside each document: **P1** next, **P2** soon, **P3** later.

## Directory layout

```
future_plans/
  README.md            this register
  TEMPLATE.md          required document shape
  similar/
    README.md          index of data-and-wiring additions
    animals/ crops/ equipment/
  new/
    README.md          index of additions needing new mechanics
    animals/ crops/ equipment/
```

## Register

Every candidate considered is listed. `doc` means a document exists or is being
written in this pass; `later` means the register records it but no document is
planned yet; `excluded` means it is out, with the reason.

### Animals

| Candidate | Iowa status | Decision | Doc |
| --- | --- | --- | --- |
| Turkeys | Major Iowa poultry sector | similar, P1 | [turkeys.md](./similar/animals/turkeys.md) |
| Meat goats | Real Iowa small-ruminant sector | similar, P2 | [meat-goats.md](./similar/animals/meat-goats.md) |
| Rabbits | Iowa meat/4-H breeders and small farms | similar, P3 | [rabbits.md](./similar/animals/rabbits.md) |
| Ducks | Small Iowa poultry flocks | similar, P3 | [ducks.md](./similar/animals/ducks.md) |
| Geese | Small Iowa poultry flocks | similar, P3 | [geese.md](./similar/animals/geese.md) |
| Bison | Several Iowa bison ranches | similar, P3 | [bison.md](./similar/animals/bison.md) |
| Quail | Game-bird farms and hunting preserves | similar, P3 | [quail.md](./similar/animals/quail.md) |
| Pheasants | Game-bird farms and hunting preserves | similar, P3 | [pheasants.md](./similar/animals/pheasants.md) |
| Dairy goats | Iowa dairy-goat and cheese farms | new, P2 | [dairy-goats.md](./new/animals/dairy-goats.md) |
| Horses | Widespread Iowa equine use and boarding | new, P3 | [horses.md](./new/animals/horses.md) |
| Llamas/alpacas | Fiber and guardian use on Iowa acreages | similar, P3 | [llamas-alpacas.md](./similar/animals/llamas-alpacas.md) |
| Farmed deer/elk | Regulated Iowa cervid farms | new, P3 | [farmed-deer-and-elk.md](./new/animals/farmed-deer-and-elk.md) |
| Farmed trout | Iowa trout/RAS farms | new, P3 | [farmed-trout.md](./new/animals/farmed-trout.md) |
| Angora goats | Niche Iowa mohair flocks | similar, P3 | [angora-goats.md](./similar/animals/angora-goats.md) |
| Squab pigeons | Niche Iowa lofts | similar, P3 | [squab-pigeons.md](./similar/animals/squab-pigeons.md) |
| Mason bees | Orchard/vegetable pollination | similar, P3 | [mason-bees.md](./similar/animals/mason-bees.md) |
| Veal calves | Iowa dairy-beef/veal | similar, P3 | [veal-calves.md](./similar/animals/veal-calves.md) |
| Donkeys (guardian) | Occasional Iowa guardian use | later - variant of guardian dog | - |
| Guinea fowl | Hobby flocks | later - hobby scale | - |
| Dairy sheep | Very small Iowa presence | later - niche | - |
| Mink | Declining fur sector | excluded - not a growing Iowa enterprise | - |
| Worms/vermicompost | Hobby/niche | later - tiny scale | - |
| Oxen/draft cattle | Hobby | later - hobby scale | - |
| Aquaculture | Already supported by the pond enterprise in `engine/animal-enterprises.ts` | already in system | - |

### Crops

| Candidate | Iowa status | Decision | Doc |
| --- | --- | --- | --- |
| Corn silage | Standard Iowa dairy/beef feed | similar, P1 | [corn-silage.md](./similar/crops/corn-silage.md) |
| Sweet corn | Iowa processing and fresh market | similar, P1 | [sweet-corn.md](./similar/crops/sweet-corn.md) |
| Popcorn | Iowa specialty corn | similar, P2 | [popcorn.md](./similar/crops/popcorn.md) |
| Cereal rye | Iowa cover and cash grain | similar, P2 | [cereal-rye.md](./similar/crops/cereal-rye.md) |
| Triticale | Iowa forage/cover | similar, P3 | [triticale.md](./similar/crops/triticale.md) |
| Spring wheat/spelt | Iowa niche grains | similar, P3 | [spring-wheat-and-spelt.md](./similar/crops/spring-wheat-and-spelt.md) |
| Annual forage grasses | Iowa forage (sudangrass, millet, annual rye) | similar, P3 | [annual-forage-grasses.md](./similar/crops/annual-forage-grasses.md) |
| Identity-preserved grains | Waxy corn, high-oleic/food-grade soy, blue corn | similar, P2 | [identity-preserved-grains.md](./similar/crops/identity-preserved-grains.md) |
| Wheatgrass | Iowa juice/powder growers | similar, P3 | [wheatgrass.md](./similar/crops/wheatgrass.md) |
| Sweet sorghum | Iowa syrup producers | similar, P3 | [sweet-sorghum.md](./similar/crops/sweet-sorghum.md) |
| Kernza | ISU-bred perennial grain | similar, P3 | [kernza.md](./similar/crops/kernza.md) |
| Hardy small fruits | Hardy kiwi, fig, serviceberry, sea buckthorn, nanking cherry | similar, P3 | [hardy-small-fruits.md](./similar/crops/hardy-small-fruits.md) |
| Field peas | Iowa rotation crop | similar, P2 | [field-peas.md](./similar/crops/field-peas.md) |
| Buckwheat | Iowa niche grain/cover | similar, P3 | [buckwheat.md](./similar/crops/buckwheat.md) |
| Flax | Iowa niche grain | similar, P3 | [flax.md](./similar/crops/flax.md) |
| Grass hay | Iowa hay ground | similar, P1 | [grass-hay.md](./similar/crops/grass-hay.md) |
| Horseradish | Tama County specialty | similar, P3 | [horseradish.md](./similar/crops/horseradish.md) |
| Green beans (processing) | Iowa processing vegetables | similar, P2 | [green-beans.md](./similar/crops/green-beans.md) |
| Sweet potatoes | Iowa market farms | similar, P3 | [sweet-potatoes.md](./similar/crops/sweet-potatoes.md) |
| Apples | Iowa orchards | similar, P2 | [apples.md](./similar/crops/apples.md) |
| Grapes | Iowa vineyards/wineries | similar, P2 | [grapes.md](./similar/crops/grapes.md) |
| Strawberries | Iowa U-pick/market farms | similar, P1 | [strawberries.md](./similar/crops/strawberries.md) |
| Raspberries | Iowa U-pick/market farms | similar, P2 | [raspberries.md](./similar/crops/raspberries.md) |
| Blueberries | Iowa market farms | similar, P3 | [blueberries.md](./similar/crops/blueberries.md) |
| Peaches | Southern Iowa orchards | similar, P3 | [peaches.md](./similar/crops/peaches.md) |
| Cherries | Iowa orchards | similar, P3 | [cherries.md](./similar/crops/cherries.md) |
| Pears | Iowa orchards | similar, P3 | [pears.md](./similar/crops/pears.md) |
| Plums | Iowa orchards | similar, P3 | [plums.md](./similar/crops/plums.md) |
| Tomatoes | Iowa market farms/high tunnels | new, P1 | [tomatoes.md](./new/crops/tomatoes.md) |
| Peppers | Iowa market farms | new, P2 | [peppers.md](./new/crops/peppers.md) |
| Cabbage | Iowa processing/fresh market | new, P2 | [cabbage.md](./new/crops/cabbage.md) |
| Onions | Iowa market farms | new, P2 | [onions.md](./new/crops/onions.md) |
| Garlic | Iowa market farms | new, P2 | [garlic.md](./new/crops/garlic.md) |
| Lettuce/greens | Iowa market farms | new, P2 | [lettuce-greens.md](./new/crops/lettuce-greens.md) |
| Carrots | Iowa market farms | new, P3 | [carrots.md](./new/crops/carrots.md) |
| Melons | Iowa market farms | new, P3 | [melons.md](./new/crops/melons.md) |
| Cucumbers | Iowa market farms | new, P3 | [cucumbers.md](./new/crops/cucumbers.md) |
| Winter squash | Iowa market farms | new, P3 | [winter-squash.md](./new/crops/winter-squash.md) |
| Asparagus | Iowa perennial vegetable farms | new, P3 | [asparagus.md](./new/crops/asparagus.md) |
| Rhubarb | Iowa perennial vegetable farms | new, P3 | [rhubarb.md](./new/crops/rhubarb.md) |
| Beets | Iowa market farms | new, P3 | [beets.md](./new/crops/beets.md) |
| Broccoli | Iowa market farms | new, P3 | [broccoli.md](./new/crops/broccoli.md) |
| Cauliflower | Iowa market farms | new, P3 | [cauliflower.md](./new/crops/cauliflower.md) |
| Radishes | Iowa market farms | new, P3 | [radishes.md](./new/crops/radishes.md) |
| Parsnips | Iowa market farms | new, P3 | [parsnips.md](./new/crops/parsnips.md) |
| Eggplant | Iowa market farms/high tunnels | new, P3 | [eggplant.md](./new/crops/eggplant.md) |
| Leeks | Iowa market farms | new, P3 | [leeks.md](./new/crops/leeks.md) |
| Mushrooms | Iowa indoor/log growers | new, P2 | [mushrooms.md](./new/crops/mushrooms.md) |
| Maple syrup | Northeast Iowa sugarbushes | new, P3 | [maple-syrup.md](./new/crops/maple-syrup.md) |
| Christmas trees | Iowa choose-and-cut farms | new, P3 | [christmas-trees.md](./new/crops/christmas-trees.md) |
| Tree nuts | Iowa walnut/hazelnut/chestnut | new, P3 | [tree-nuts.md](./new/crops/tree-nuts.md) |
| Hops | Iowa hop growers | new, P3 | [hops.md](./new/crops/hops.md) |
| Hemp | Iowa licensed hemp | new, P3 | [hemp.md](./new/crops/hemp.md) |
| Native seed / biomass grasses | Iowa prairie seed and energy grass | new, P3 | [native-seed-and-biomass.md](./new/crops/native-seed-and-biomass.md) |
| Culinary herbs | Iowa herb growers | new, P3 | [culinary-herbs.md](./new/crops/culinary-herbs.md) |
| Microgreens | Iowa indoor growers | new, P3 | [microgreens.md](./new/crops/microgreens.md) |
| Sod/turf | Iowa sod farms | new, P3 | [sod.md](./new/crops/sod.md) |
| Nursery stock | Iowa nurseries/landscape suppliers | new, P3 | [nursery-stock.md](./new/crops/nursery-stock.md) |
| Greenhouse floriculture | Iowa bedding-plant/poinsettia growers | new, P3 | [greenhouse-floriculture.md](./new/crops/greenhouse-floriculture.md) |
| Sprouts and fodder | Iowa indoor food/feed growers | new, P3 | [sprouts-and-fodder.md](./new/crops/sprouts-and-fodder.md) |
| Honeyberry | Emerging Iowa interest | later - niche; would join the hardy small fruits umbrella | - |
| Pawpaw | Native but niche | later - small tree, outside the current small/medium plant scope | - |
| Blackberries | Marginal Iowa hardiness | similar, P3 | [blackberries.md](./similar/crops/blackberries.md) |
| Currants/gooseberries | Niche Iowa plantings | later - niche | - |
| Elderberry | Growing Iowa interest | similar, P3 | [elderberries.md](./similar/crops/elderberries.md) |
| Aronia | Growing Iowa interest | later - niche; shares the shrub-fruit pattern with elderberries | - |
| Lavender | Iowa lavender farms | later - niche | - |
| Ginseng | Woodland niche | excluded for now - woodland botanicals out of scope | - |
| Quinoa/amaranth | Niche | later - no Iowa commercial base | - |
| Camelina | Niche | later - no Iowa commercial base | - |
| Lentils/chickpeas | Not an Iowa crop | excluded - not farmed here at scale | - |
| Edamame | Niche | later - soybean variant | - |
| Corn seed production | Contract enterprise | excluded for now - seed production out of scope | - |
| Cotton, rice, sugarcane, citrus, coffee, tea, peanuts, olives, cranberries, tobacco | Climate-infeasible or absent | excluded - cannot be farmed in Iowa | - |
| Poplar/willow biomass | Forestry-adjacent | excluded - see native grass biomass | - |

### Equipment

| Candidate | Serves | Decision | Doc |
| --- | --- | --- | --- |
| Poultry additions | Turkeys, ducks, geese, game birds | similar, P2 | [poultry-additions-equipment.md](./similar/equipment/poultry-additions-equipment.md) |
| Small-ruminant and bison handling | Goats, rabbits, bison | similar, P3 | [small-ruminant-and-bison-handling-equipment.md](./similar/equipment/small-ruminant-and-bison-handling-equipment.md) |
| Orchard and berry equipment | Apples through plums, berries | similar, P2 | [orchard-and-berry-equipment.md](./similar/equipment/orchard-and-berry-equipment.md) |
| Llama/alpaca fiber equipment | Llamas/alpacas | similar, P3 | [llama-alpaca-fiber-equipment.md](./similar/equipment/llama-alpaca-fiber-equipment.md) |
| Cervid handling equipment | Farmed deer/elk | new, P3 | [cervid-handling-equipment.md](./new/equipment/cervid-handling-equipment.md) |
| Nursery and sod equipment | Nursery stock, sod | new, P3 | [nursery-and-sod-equipment.md](./new/equipment/nursery-and-sod-equipment.md) |
| Herb and microgreen equipment | Culinary herbs, microgreens | new, P3 | [herb-and-microgreen-equipment.md](./new/equipment/herb-and-microgreen-equipment.md) |
| Trout RAS equipment | Farmed trout | new, P3 | [trout-ras-equipment.md](./new/equipment/trout-ras-equipment.md) |
| Dairy-goat equipment | Dairy goats | new, P2 | [dairy-goat-equipment.md](./new/equipment/dairy-goat-equipment.md) |
| Equine equipment | Horses | new, P3 | [equine-equipment.md](./new/equipment/equine-equipment.md) |
| Vegetable equipment | Vegetable enterprise | new, P1 | [vegetable-equipment.md](./new/equipment/vegetable-equipment.md) |
| Mushroom equipment | Mushrooms | new, P3 | [mushroom-equipment.md](./new/equipment/mushroom-equipment.md) |
| Maple equipment | Maple syrup | new, P3 | [maple-equipment.md](./new/equipment/maple-equipment.md) |
| Christmas-tree equipment | Christmas trees | new, P3 | [christmas-tree-equipment.md](./new/equipment/christmas-tree-equipment.md) |
| Hops and hemp equipment | Hops, hemp | new, P3 | [hops-and-hemp-equipment.md](./new/equipment/hops-and-hemp-equipment.md) |
| Native-seed equipment | Native seed/biomass | new, P3 | [native-seed-equipment.md](./new/equipment/native-seed-equipment.md) |
| Tree-nut equipment | Tree nuts | new, P3 | [tree-nut-equipment.md](./new/equipment/tree-nut-equipment.md) |

## Adding a new plan

1. Pick the smallest existing analogue and read its lat.md sections.
2. Copy `TEMPLATE.md` to the correct subfolder and fill every section.
3. Add a row to this register and to the subfolder README.
4. If it is `new/`, name the engine subsystem it needs; if it is `similar/`,
   name the subsystem it reuses.
5. Never edit `lat.md/` for an unimplemented proposal. The call-outs section in
   the document lists what would change later.
