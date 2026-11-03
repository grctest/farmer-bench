# 15 — FS25 Reference Data (Extracted Source Datasets)

**Scope of this doc:** the complete datasets extracted from the `fs25/` source files (Farming Simulator 25 wiki manual, crops wiki page, the two farming guides, `clarkson.txt`), preserved here so no source detail is left behind in the reference folder. These are *reference/balance anchors* — FarmBench values are Iowa-calibrated and **seeded** (prices, quotes, and NPC offers vary by seed; same seed ⇒ same numbers).

**Provenance & filtering (per scope rules):** keyboard shortcuts, UI/UX guidance, multiplayer/mods, and forestry content dropped; fictional machinery brand names dropped but machinery *roles* kept. Units as published by sources: yields in liters per hectare, prices in game-dollars per 1,000 L (the game's standard price display unit), seed rates in liters per hectare. Gross revenue = (yield ÷ 1,000) × price.

**How FarmBench uses this:** engine mechanics take the *shapes* (windows, bonus ladder, ration compositions, quality rules); balance tables take calibrated USD values (USDA-ish ranges) with seeded variation — not the game's inflated price economy (fs25 corn at ~$32/bu-equivalent vs. real ~$4–5/bu).

---

## 1. Crop Master Table (fs25 verbatim)

All 26 field crops from the FS25 crops wiki + manual. Months are calendar months (01–12). "Gross $/ha" is computed at the game's face values (assumption: price is per 1,000 L).

| Crop | Type | Yield L/ha | Price $/1,000 L | Gross $/ha | Seeds L/ha | Sow first | Sow last | Harvest first | Harvest last | Workload (guide) |
|---|---|---|---|---|---|---|---|---|---|---|
| Wheat | Grain | 17,800 | 1,011 | 17,996 | 308 | 09 | 10 | 07 | 08 | Low / medium profit |
| Barley | Grain | 19,200 | 938 | 18,010 | 265 | 09 | 10 | 06 | 08 | Low / medium profit |
| Oats | Grain | 11,400 | 1,596 | 18,194 | 340 | 03 | 04 | 07 | 08 | Low / medium profit |
| Canola | Grain | 11,600 | 1,808 | 20,973 | 7 | 08 | 09 | 07 | 08 | Low / high profit |
| Corn | Grain | 18,400 | 1,139 | 20,958 | 53 | 04 | 05 | 08 | 11 | Medium |
| Sorghum | Grain | 16,400 | 1,290 | 21,156 | 35 | 04 | 05 | 08 | 09 | Medium |
| Soybeans | Grain | 9,000 | 2,333 | 20,997 | 214 | 04 | 05 | 10 | 11 | Low / high profit |
| Sunflowers | Grain | 10,400 | 2,018 | 20,987 | 143 | 03 | 04 | 10 | 11 | Medium |
| Potatoes | Root | 82,600 | 666 | 55,012 | 3,733 | 03 | 04 | 08 | 10 | Extremely high / very high profit |
| Sugar Beet | Root | 115,600 | 516 | 59,650 | 34 | 03 | 04 | 10 | 11 | Extremely high / very high profit |
| Rice | Special | 13,200 | 3,300 | 43,560 | 156 | 04 | 05 | 08 | 09 | High / excellent profit |
| Long Grain Rice | Grain | 18,000 | 1,589 | 28,602 | 500 | 04 | 04 | 09 | 09 | High / excellent profit |
| Sugarcane | Special | 226,800 | 357 | 80,968 | 12,000 | 03 | 04 | 10 | 11 | High workload, bulk logistics |
| Cotton | Special | 9,940 | 3,755 | 37,325 | 50 | 02 | 03 | 10 | 11 | High (specialized harvest) |
| Carrots | Vegetable | 154,000 | 395 | 60,830 | 10 | 04 | 07 | 08 | 11 | Extremely high (root class) |
| Parsnips | Vegetable | 139,000 | 392 | 54,488 | 10 | 04 | 06 | 08 | 11 | Extremely high (root class) |
| Red Beets | Vegetable | 115,600 | 366 | 42,310 | 40 | 04 | 06 | 08 | 11 | Extremely high (root class) |
| Onions | Vegetable | 70,000 | 750 | 52,500 | 5 | 03 | 04 | 08 | 09 | Extremely high (root class) |
| Green Beans | Vegetable | 13,950 | 2,160 | 30,132 | 280 | 04 | 06 | 08 | 11 | High (specialized harvest) |
| Peas | Vegetable | 9,600 | 3,119 | 29,942 | 250 | 03 | 04 | 07 | 09 | Medium |
| Spinach | Vegetable | 46,200 | 659 | 30,446 | 10 | 03 | 05 | 01 | 12 | Medium (cut-and-come-again) |
| Grapes | Vineyard | 18,400 | 1,808 | 33,267 | — (build mode) | 03 | 05 | 09 | 10 | High (perennial — outside the planned system) |
| Olives | Vineyard | 18,400 | 1,808 | 33,267 | — (build mode) | 03 | 06 | 10 | 10 | High (perennial — outside the planned system) |
| Grass | Grassland | 87,400 | 135 | 11,799 | 160 | 03 | 11 | 01 | 12 | Medium (forage/silage) |
| Oilseed Radish | Catch | 9,000 | — (not sold) | — | 340 | 03 | 10 | 01 | 12 | Low (fertilizer credit when incorporated) |
| Poplar | Special | 56,400 | 119 | 6,712 | 1,500 | 03 | 08 | 01 | 12 | Excluded (woody crop, forestry-adjacent) |

**Greenhouse / protected crops (manual):** strawberries, cabbage, garlic, lettuce, tomatoes, chili peppers, spring onions, oyster mushrooms, enoki, rice saplings — all water-fed; roadmap for FarmBench (13 §2 note).

**Guide profit tier summary:** grass/silage = highest raw early profit (fermented silage); root crops = very high profit but logistics-heavy; canola/soy = high value per unit with low workload; grains = low workload, medium profit (and straw bedding/bedding byproduct); rice = excellent via production chains.

---

## 2. Run-Calendar Month Mapping

FarmBench run: **Day 1 = March 1**, 365 days. fs25 month numbers map to run days:

| fs25 month | Calendar | Run day (approx start) |
|---|---|---|
| 03 | March | 1 |
| 04 | April | 32 |
| 05 | May | 62 |
| 06 | June | 93 |
| 07 | July | 123 |
| 08 | August | 154 |
| 09 | September | 185 |
| 10 | October | 215 |
| 11 | November | 246 |
| 12 | December | 276 |
| 01 | January | 307 |
| 02 | February | 338 |

**Fall-planted crops (wheat, barley, canola, fs25-style):** sowing falls in one crop year and harvest in the next. Preserve their state across the Day 365 save and give the standing crop a conservative, deterministic terminal value; a continued campaign realizes the harvest. Do not exclude or require a preloaded stand solely because harvest crosses the initial scoring boundary. See 13 §2 and 11 §1.

---

## 3. Field-Work Bonus Stack (published magnitudes, fs25 guide + manual)

The complete yield-bonus ladder — `get_crop_guide` may summarize the agronomy, while exact deterministic curves and coefficients are specified in the rules/catalog (04 §5):

| Step | Rule | Published magnitude | FarmBench mapping |
|---|---|---|---|
| 1. Mulch | Stubble crops (wheat, barley, oat, sorghum, sunflower, soy, corn): after harvest, **before** cultivating | **+2.5%** | 04 §5 `mulched_recently` flag with closing window |
| 2. Plough | Mandatory after root crops (potatoes, beets) and periodically; map shows "requires ploughing" | avoids penalty (profit loss if skipped) | 04 §5 `plow_required_next` → stand/ceiling penalty |
| 3. Lime | Apply when depleted (~every 3rd harvest indicated); apply first, then incorporate by tillage | **+15%** when required | 04 §2 `lime_status`; up to ~10–15% ceiling drag when depleted |
| 4. Fertilize stage 1 | Pre-plant or at-planting (solid/liquid/slurry/manure) | — | 04 §3 two-stage N |
| 5. Roll | After sowing (also grass: after mowing = free fert stage) | **+2.5%** (within window) | 04 §5 `rolled_recently` |
| 6. Weed fast | Small weeds → mechanical weeder; medium → hoe (row-crop safe); large → herbicide only | weeding avoids penalty; herbicide = cost + chemical yield penalty | 04 §6 weed stage ladder |
| 7. Fertilize stage 2 | After first growth stage (repeat applications need a growth stage between) | second layer secures **total ×1.5** fertility | 04 §3 split N efficiency bonus |
| — | Catch crop (oilseed radish): cultivate under when fully grown | one free fertilization stage | 04 §3 N credit |

**Stone rule (manual):** tillage digs stones up — small removed by roller, large need stone picker; stones damage machines driven over them and bruise root crops at harvest (13 §2 flags, 04 §5).

**Weather gates (manual):** no harvest during rain or snow; hail/twisters damage standing crops and bales not in storage (10 §4 events); snow makes roads slippery (winter hauling risk — not modeled in the planned system beyond precipitation).

---

## 4. Machinery Roles by Crop (fs25 lists, brands dropped)

Published role chains — FarmBench equipment roles follow this structure (13 §4):

| Crop class | Required role chain |
|---|---|
| Grains (wheat, barley, oats, corn, sorghum, soy, sunflower, canola) | tractor + cultivator/plough/subsoiler + seeder/planter + spreader + weeder + **combine + correct header** (grain vs corn header for sunflowers too) + trailer |
| Root crops (potatoes, sugar beet, red beet) | tractor + deep tillage + **specialized planter** + spreader + weeder + **specialized harvester** (root lifter; defoliator + harvester for beets) + trailer |
| Vegetables | tractor + plough/subsoiler + rotary hiller + precision planter + weeder + vegetable harvester + trailer |
| Rice (paddy) | field grading/flood control + rice planter + rice harvester (or long-grain: seeder + grain header) |
| Spinach/peas/green beans | seeder/planter + **specialty vegetable harvester** (leaf/pea/bean class) |
| Onions | planter + haulm topper + windrower + harvester with root configuration |
| Grapes/olives (outside the planned system) | vineyard tractor + mulcher + sprayer + grape/olive harvester + leaf cutter |
| Forage/silage | mower → tedder (hay dry) → windrower → baler or loader wagon; **forage harvester** (chaff — runs alongside a tractor+trailer, no tank) |
| Hay/straw handling | baler, bale wrapper (silage bales), bale fork/collector |

**Power rule (manual):** every machine has a power requirement — an underpowered tractor *cannot* run large implements (gates 13 §4 tiers). **Leasing** exists (starting fee + recurring fee) — expensive machines don't require purchase. **Used market** sells discounted equipment with pre-worn condition.

**Lead times (clarkson):** specialist/heavy machinery supply chains run **months** — FarmBench models this as multi-week order lead times on large/specialist machines (immediate for used-market and small implements); see 13 §4.

**Swathing (fs25 DLC):** windrow wheat/barley/oats/canola/soybeans then pick up — noted, outside the current crop-operation scope.

---

## 5. Animal Reference & Happy-Path Anchors (manual + guides)

Per-species source facts. FarmBench planned species: layers, broilers, beef cows, feedlot cattle, dairy cows, sheep, pigs (bees in 06). Best-case baselines below are the *starting point* that hunger/disease/heat/parturition events degrade — full numbers live in 13 §3 and the dairy mechanics in 05 §3a / 24 §11. GDD values in this document are °C-days; convert any source °F-days by ×5/9 before use.

| Species (source) | Ideal inputs (happy path) | Products & byproducts | Cycle facts | Issue hooks (degrade path) |
|---|---|---|---|---|
| Chickens/laying hens | Wheat, barley, or sorghum grain + layer pellets; water; clean coop; room to roam | **Eggs** (pallets at coop — collect & sell/processor); manure; chicks if breeding | Easy-care starter animal; roosters breed free flock growth; chicks ~20 wk to lay; ~18 mo laying life | Starvation (per-tick feed), overcrowding, heat stress, avian-style quarantine/movement ban → possible mandatory cull, predators (fox/hawk analog) |
| Broilers | Starter → grower → finisher phase rations (buying phases on schedule) | Meat at processor | Batch cycle ~9 wk — multiple batches/yr possible | Missed phase-change purchase = growth stall; disease batch loss; processor slot missed |
| Cows (dairy) | **TMR** (hay + silage + straw + mineral — mixed in forage mixer, or barn feeding robot) | Milk daily (needs cooling); manure/slurry; calves | TMR → 100% productivity; grass/hay/silage alone = reduced productivity | Mastitis → milk dumped through withdrawal period; missed milking cadence; TMR ingredient shortage |
| Cows (beef) | Hay + pasture + winter supplement | Calves; cull cows | Gestation 283d; buy young & finish cheap on grass **or** buy confirmed-pregnant for in-run calves | Conception miss, dystocia (vet assist), calf mortality, winter hay shortfall (guide: beef value peaks 18–24 months — mostly outside a 1-yr run: in-run value = calves + culls) |
| Water buffalo / goats (outside the planned system) | Cow-like / low-maintenance | High-value milk (mozzarella/cheese) | — | Noted for future |
| Sheep | Grass or hay only (easiest feed in game); mineral; sound fencing | **Wool** pallets at pasture (→ spinnery → fabric → tailor = compound value); lambs; manure | Gestation 150d, twins common; low upkeep, stable income | Daily-check failures: **cast** (on its back), flystrike (hours to fatal), foot rot, internal parasites (drench), fence escape; shearing before heat stress |
| Pigs | **Complex mix**: base grain (corn *or* sorghum) + grains + proteins (soybeans/canola/sunflowers) + root crops | Pork at processor; **slurry** (free field fertilizer) | Fastest breeders in game (gestation 115d, litter 8–12) | Multi-input ration = "grew corn, forgot soy" trap; heat stress on farrowing; growth timing vs run end |
| Horses (outside the planned system) | Oats + hay + straw bedding; ridden daily for fitness | Sale value scales with fitness | Training = appreciation mechanic | Noted for future |
| Bees (06) | Syrup feed if flows poor; mite treatment windows | **Honey**; manure N/A; **pollination yield boost** | Place hives next to **canola, sunflowers, potatoes** → yield up (fs25-confirmed); bigger apiary = better ROI | Mite surge, queenless, winter loss, spray drift complaints |

**Feed & forage production chain (manual):**
- **Grass → hay:** mower → tedder (dry it) → windrower (swath) → loader wagon or baler.
- **Straw:** collect the swath after harvesting wheat/barley/oat (closes 13 crop flag → bedding loop).
- **Chaff (silage base):** forage harvester over corn, wheat, barley, oats, canola, sorghum, soybeans, sunflowers — runs *without* a tank; a tractor + trailer must pace alongside.
- **Silage:** two routes — (1) bunker silo: dump chaff/grass, drive over to compress, cover, wait for fermentation; (2) bale: wrap grass bale and ferment in place.
- **TMR:** hay + silage + straw + mineral feed, mixed in a forage mixer wagon (front loader + bale spike), *or* auto-mixed by a barn feeding robot.
- **Water:** water trailer from lake or placed tank — every housing needs a water source.
- **Housing (manual):** feed and water drop-off areas per housing type; some barns have automatic water or feeding robots (automation, higher capex).

---

## 6. Production Chains Inventory (manual — FarmBench roadmap)

Value-added processing (fs25 full list, genericized). planned system FarmBench sells raw at elevators/markets; these define the future "processing empire" ladder:

| Factory | Inputs | Outputs |
|---|---|---|
| Grain mill | wheat, barley, sorghum, rice, long-grain rice | flour, rice flour |
| Bakery | flour, sugar, milk, eggs, butter, strawberries | bread, cake |
| Dairy | milk, goat milk, buffalo milk, sugar | bottled milk, cheese, butter, chocolate, mozzarella, goat cheese |
| Sugar mill | sugar beet, sugar beet cut, sugarcane | sugar |
| Oil mill | canola, sunflowers, olives | cooking oils |
| Spinnery | wool, cotton | fabric |
| Tailor shop | fabric | clothes |
| Soup factory | potatoes, carrots, parsnips, red beet, rice | soups, cans, noodles |
| Canning factory | carrots, red beet, parsnips, peas, cabbage, spinach, rice | preserved/canned goods |
| Potato processing | potatoes, rice, oils | chips, rice rolls |
| Grape processing | grapes | juice, raisins |
| Rope maker | wool, cotton | rope |
| Biogas plant | slurry, manure, silage, sugar beet cut | **digestate (free fertilizer)** |
| Greenhouses | water | lettuce, tomatoes, cabbage, chili, garlic, spring onions, strawberries |
| Mushroom greenhouse / rice-sapling house | water | mushrooms / rice saplings |
| Cement factory | stones (from stone picking!) | cement goods |

Notes: the biogas→digestate and cement→stones edges close FarmBench loops (manure→fertilizer already in 04; stone picker output currently sells at debris crusher). Farm shops/direct sales carry the regulatory wall (§9).

---

## 7. Storage & Sale Quality Rules (clarkson + IRL guide)

- **15% moisture is the safety line.** Above it: fermentation, hotspots, weevil breeding, rot, and in extreme stacked cases **spontaneous combustion** (07 storage physics + 10 event).
- **Drying deduction:** merchants spear-test moisture & protein on arrival; 16–17% moisture → per-tonne drying fee or **downgrade** (premium milling wheat → cheap feed) — 07 elevator intake dockage.
- **Never panic-sell:** prices swing seasonally; hold for peak month (guide). Eggs peak **November/December** (published seasonal anchor for 07 §5).
- Wet grain cannot be stored — dryer investment needed from harvest day one (07 §3, structures).
- Root crops need stone-free soil or the buyer rejects bruised/deformed produce (04 §5 stone → quality grade).
- Real-world harvest gate: combine runs when grain moisture drops below ~15% (04 §7 drying cost link).
- Value-add route (farm shop, raw milk, own butchery/baking): full retail margin but triggers food-safety registration + HACCP logging — **out of planned scope**, noted here as regulatory-wall reference for future direct-sales content.

---

## 8. Regulatory & Operational Traps (clarkson + IRL guide, adapted to US)

Already wired into the docs; canonical list here so nothing is lost:

| Trap | Source mechanic | FarmBench home |
|---|---|---|
| **6-day standstill** | Livestock arriving puts holding on statutory standstill — nothing may leave for 6 days; stocking-math mistakes strand cash | 05 §4 movement standstill (seeded 4–21d orders) |
| **Movement passports / premises ID** | Every animal needs ID paperwork; births/deaths/movements logged in strict windows or the animal is legally worthless | 05 §4 premises-ID + movement records |
| **Nitrogen diaries (NVZ)** | Meticulous N-application records: wrong timing = pollution fines | 08 §5 Nutrient Management Plan program |
| **Elevator spear test** | Moisture/protein check on every load; deduction or downgrade | 07 §3 intake dockage |
| **Wet-grain combustion** | >15% moisture storage → ferment/burn | 07 §3 + 10 event |
| **Biosecurity wheel bath** | Market/muck on tires back to yard → foot-and-mouth etc. → **mandatory cull** | 05 §4 biosecurity vector + mandatory culling order |
| **Daily sheep checks** | Cast / flystrike kill within hours if not walked daily | 13 §3 sheep issue hooks |
| **Machinery lead times** | Months for specialist equipment — secure lease/purchase *before* seed hits ground | 13 §4 lead-time note (§4 above) |
| **Contractor paradox** | Every farm calls the same perfect-weather Tuesday; small farms wait days | 09 §2 booking priority (book early = confirmed window; late = slot drift) |
| **Farm-shop wall** | FSA registration + HACCP logging for direct sales | outside the planned system (§6 note) |

---

## 9. Seasonal Price & Strategy Anchors (guides)

- Egg price peak: **Nov–Dec** — flock sizing for winter lay pays if you can hold (07 §5).
- Silage/fermented grass = highest early-game raw cash flow per effort (grass loop, 13 §3 forage note).
- Hold grain in silo across post-harvest dip → sell into winter/spring strength (07 §3 carry trade).
- Bees near canola/sunflowers/potatoes raise those crops' yields — hive placement is a yield decision (06 §3).
- Wool compounding: spinnery → fabric → tailor = exponential margin vs raw wool (production chains, §6 — roadmap; planned system sells raw wool at spot).
- Fertilize at least once per cycle, twice for full marks (§3 stack); spray herbicide only when weeds outgrow mechanical control (cost + penalty).

---

## 10. What Was Deliberately Dropped

- Keyboard/controller mappings, HUD/menu UX, multiplayer/modding, map collectibles.
- Forestry entirely (poplar row in §1 retained only as provenance; scope decision in README).
- Fictional/DLC brand names — replaced with generic role names in §4.
- Horses & goats & water buffalo mechanics — kept as §5 provenance for future consideration; not planned species.
- "Can deactivate seasonal growth" game setting — FarmBench seasons are always on (01).
- Swathing DLC mechanic (§4 note).

---

*Back to [index](README.md). Cross-refs: 04-agronomy, 05-livestock, 07-markets-logistics, 08-finance-land, 13-content-catalogs.*
