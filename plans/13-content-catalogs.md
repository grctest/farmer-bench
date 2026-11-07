# 13 — Content Catalogs (Provisional Data)

**Scope of this doc:** the planned system data catalogs — region, crops, livestock, equipment, parcels, suppliers, programs. All catalogs live as versioned JSON (12-architecture) and are **published to the agent** (via prompt docs and info tools) except where noted. Numbers here are _starting points for balance passes_, not final.

**File layout:** each crop definition lives in `crops/{crop_id}.json`. Animal data is split by production type in `animals/{animal_type}.json` (for example, layers, broilers, cow-calf, finishers, dairy, pigs, and sheep); breed variants stay within their production-type file. Each filename must match its top-level ID.

**Input/product catalog:** explicit per-unit price anchors live one file per populated category under `catalog/data/products/`; `manifest.json` holds shared supplier quote terms, qualitative input-index relationships, and the category-file list. The layer-ration price is a low-confidence anchor derived from canonical opening stock and checked against the annual feed-cost estimate; egg sales use the published dozen price. Species-specific feed prices, missing seed/crop-protection/bedding SKU prices, daily price variation, and numerical market-index coefficients remain open and are listed in the manifest.

**Catalog value policy:** each tunable scalar has one explicit base value. If the engine varies it, encode the seeded variation as a named distribution around that base rather than leaving an ambiguous prose range. Keep ranges only when they describe a real window, selectable contract bound, physical capacity, or outcome distribution (for example planting dates or herd capacity); label those as bounds, not as the default value. Where a sourced reference is itself a range, the planned-system base is a provisional point estimate and must retain source/provenance for later review.

Region chosen: **Central Iowa, USA (US Corn Belt)** — corn/soybean heartland, continental climate (cold winters, humid summers), realistic for all four subsystems.

---

## 1. Region & Calendar Anchors

| Item                                                    | Value                                                                              |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Climate                                                 | Humid continental; Jan mean −8 °C, Jul mean 24 °C                                  |
| Precip                                                  | ~900 mm/yr, spring peak                                                            |
| Season start                                            | Day 1 = Mar 1                                                                      |
| Regional harvest window (drives price dip & congestion) | Sep 15 – Oct 20                                                                    |
| Elevators                                               | `elev_A` (12 km, good bid), `elev_B` (31 km, occasionally better bid — basis game) |
| Processor                                               | Regional meat plant (livestock, 22 km), dairy coop (48 km)                         |
| Seed/chemical/retail supplier                           | Farm co-op (yard pickup) + delivery catalog                                        |
| Fuel                                                    | Yard tank delivery + elevator pump                                                 |

---

## 2. Crop Catalog (15 currently specified crops)

> **Scope rule (geographic viability and lifecycle):** every catalogued crop needs complete published data: establishment, growth/overwintering, harvest timing, yield, price, input needs, and equipment chain. Cotton, rice and sugarcane are excluded on Central Iowa climate/geographic grounds. Do not exclude a crop merely because establishment or harvest crosses the one-year scoring boundary: represent its persistent state and terminal value so the agent can choose (and bear the risk of) the investment. Table vegetables, vineyards, orchards and other perennials require full, calibrated mechanics before inclusion; their scope status is based on data and subsystem readiness, not the initial horizon. Poplar remains excluded as a forestry-adjacent, multi-decade asset. Root crops and barley retain their specialist logistics.

### 2a. Agronomy (GDD, windows, yield formation inputs)

"Harvest window" below is the **calendar window** (fs25-sourced, 15 §1); distinct from `harvest_window_days` in 04 §1 (days post-maturity before lodging/spoilage losses accrue — 21 for corn).

| Crop                                             | GDD base | GDD to maturity      | Plant window                            | Optimal       | Harvest (calendar)                  | Water sensitivity peak | Notes                                                                                                                                                                  |
| ------------------------------------------------ | -------- | -------------------- | --------------------------------------- | ------------- | ----------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corn (field)                                     | 10       | 1,425                | Apr 15–Jun 5                            | Apr 25–May 20 | Sep 20–Nov 10                       | tasseling (R1)         | Anchor crop; high input                                                                                                                                                |
| Corn (early hybrid)                              | 10       | 1,250                | Apr 10–May 25                           | Apr 15–May 5  | Sep 5–Oct 15                        | tassel                 | Frost-flexible, lower ceiling                                                                                                                                          |
| Soybeans                                         | 10       | 1,200                | May 10–Jun 25                           | May 20–Jun 5  | Sep 25–Nov 15                       | pod fill               | Rotation partner; fixes N credit                                                                                                                                       |
| Winter wheat                                     | 0        | 1,650 (incl. vernal) | Aug 25–Oct 5                            | Sep 1–20      | Jul 5–20 of the following crop year | heading                | Planting and overwintering carry across the Day 365 save; the initial score values the standing crop conservatively, and a continued campaign can realize the harvest. |
| Oats                                             | 5        | 1,100                | Mar 20–Apr 25                           | Apr 1–15      | Jul 5–25                            | boot                   | Early-plant option, spring grain                                                                                                                                       |
| Sorghum (millet)                                 | 10       | 1,300                | May 15–Jul 5                            | May 25–Jun 20 | Sep 15–Oct 31                       | boot                   | Drought hedge — flatter stress curve                                                                                                                                   |
| Sunflowers                                       | 6        | 1,200                | May 1–Jun 15                            | May 10–30     | Oct 1–Nov 10                        | seed fill              | Specialty contract available; **pollination-boosted by hives**                                                                                                         |
| Canola/rapeseed                                  | 5        | 1,100                | Mar 15–Apr 15 (spring type)             | Apr 1–15      | Jul 25–Aug 15                       | flowering              | Spring type in the planned system; bee-adjacent (06 bloom coupling); planting window extended to contain the published optimal window (M2-01)                          |
| Pumpkins                                         | 10       | 1,100                | May 10–Jun 10                           | May 15–30     | Oct 1–20 (pre-hard-frost)           | fruit set              | Pollination-dependent (bee yield hook), niche market contract                                                                                                          |
| Dry beans                                        | 10       | 1,100                | May 15–Jun 20                           | May 25–Jun 5  | Sep 20–Oct 20                       | pod set                | Rotation flexibility                                                                                                                                                   |
| Barley (spring type)                             | 5        | 1,100                | Mar 20–Apr 25                           | Mar 25–Apr 10 | Jul 5–Aug 10                        | heading                | Straw-yielding; malting contract premium with protein/spec window                                                                                                      |
| Potatoes                                         | 7        | 1,350                | Mar 25–May 5                            | Apr 5–25      | Aug 15–Oct 15                       | tuber bulking          | Root crop: seed-piece planting, stone-sensitive harvest, `plow_required_next`, bulk tonnage logistics; fs25-boosted by hives                                           |
| Sugar beets                                      | 5        | 1,550                | Mar 25–Apr 30                           | Apr 1–20      | Sep 20–Nov 15                       | midsummer canopy       | Root crop: defoliator + lifter chain, `plow_required_next`; sells via cooperative contract only (nearest processor adds haul distance)                                 |
| Alfalfa (perennial forage)                       | 5        | 1,000 per cut        | Aug 10–Sep 10 (yr 1)                    | —             | cut windows: May/Jun/Aug/Sep        | cutting windows        | Hay supply for livestock; 4 cuts best case                                                                                                                             |
| Cover crop mixes (crimson clover / rye / radish) | 5        | 750                  | Sep 1–Oct 5 (post-harvest) or interseed | —             | terminate spring                    | —                      | Compliance + stewardship tool (08 programs); oilseed radish variant = catch-crop N credit (15 §3)                                                                      |

\* All yields × soil class (A+: 1.05, A: 1.0, B+: 0.94, B: 0.88, C: 0.72) × planting fitness × season realization (04 formulas). GDD values are °C-days and must match [24 §3.3](24-canonical-spec.md); they are provisional until M5 calibration.

### 2b. Seed rates & economics (fs25 seed data + USDA-calibrated prices)

Seed rates are fs25 per-hectare liter figures where the crop exists in fs25 (cross-ref 15 §1), estimates marked _est._ otherwise. **Prices are base estimates only — exogenous quotes, bids, closes and market shocks are seeded per season (07); the same seed gives each model the same underlying market conditions, with local impacts from its own actions resolved by the published rules.**

| Crop                | Seeds L/ha (fs25 source)                     | Max yield (bu/ac*) | N demand (lb/ac)  | Base price                                                        | Gross $/ha est (at base)                                          | fs25 gross $/ha (game ref)     |
| ------------------- | -------------------------------------------- | ------------------ | ----------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------ |
| Corn (field)        | 53                                           | 220                | 160               | $4.60/bu                                                          | ~2,500                                                            | 20,958                         |
| Corn (early hybrid) | 53                                           | 195                | 150               | $4.60/bu                                                          | ~2,220                                                            | —                              |
| Soybeans            | 214                                          | 70                 | 30 (N-fixing)     | $11.50/bu                                                         | ~1,990                                                            | 20,997                         |
| Winter wheat        | 308                                          | 80                 | 90                | $6.00/bu                                                          | ~1,190                                                            | 17,996                         |
| Oats                | 340                                          | 90                 | 60                | $4.00/bu                                                          | ~890                                                              | 18,194                         |
| Sorghum             | 35                                           | 110                | 100               | $4.50/bu                                                          | ~1,220                                                            | 21,156                         |
| Sunflowers          | 143                                          | 2,200 (lb/ac)      | 50                | $0.25/lb                                                          | ~1,360                                                            | 20,987                         |
| Canola              | 7                                            | 60                 | 80                | $10.50/bu                                                         | ~1,560                                                            | 20,973                         |
| Pumpkins            | 15 _est._                                    | 25,000 (lb/ac)     | 100               | contract $600/ac _est._                                           | ~1,480                                                            | not in fs25                    |
| Dry beans           | 80 _est._                                    | 2,000 (lb/ac)      | 40                | $0.35/lb                                                          | ~1,730                                                            | not in fs25                    |
| Barley (spring)     | 265                                          | 95 (bu/ac)         | 80                | $4.50/bu feed; malting contract +30% with protein 11.5–13.5% spec | ~1,060                                                            | 18,010                         |
| Potatoes            | 3,733 (seed pieces, ~2,400 lb/ac _est._)     | 550 (cwt/ac)       | 200               | $12.00/cwt                                                        | ~16,300 gross; very high input cost (seed, fert, specialist hire) | 55,012                         |
| Sugar beets         | 34                                           | 35 (t/ac)          | 150               | $48/t coop contract                                               | ~4,140                                                            | 59,650                         |
| Alfalfa hay         | 25 _est._                                    | 6 t/ac             | (N-fixing)        | $200/t                                                            | ~2,960                                                            | not in fs25 (grass 11,799 ref) |
| Cover mixes         | 150 rye / 20 clover / 340 radish _est./fs25_ | —                  | N credit 38 lb/ac | —                                                                 | no revenue; soil-services credit $50/ac _est._                    | radish: not sold               |

\* Yields in §2a/§2b are **USDA-calibrated Iowa ceilings** on class-A soil at optimal planting; fs25's game-economy yields/prices (15 §1) are provenance anchors, not copied — fs25 corn ≈ 211 bu/ac-equivalent but its prices run ~7× real-world, so FarmBench keeps real price shapes and lets seeds move them.

### 2c. Agronomic seeding rates (the rates the engine uses; fs25 litres above are provenance only)

The engine meters seed in real units. All values are typical Midwest extension recommendations, tagged `estimate`, and verified in 18 M2-14 against Iowa State and seed-company guidance. Per-hectare values are per-acre × 2.471.

| Crop                 | Target seeding rate (per acre)                       | Per hectare   | Typical final stand | Notes                                                                   |
| -------------------- | ---------------------------------------------------- | ------------- | ------------------- | ----------------------------------------------------------------------- |
| Corn (field / early) | 33,500 seeds                                         | ~82,800       | 95.5% of planted    | Population is a yield and cost lever; seed priced per 80,000-kernel bag |
| Soybeans             | 140,000 seeds                                        | ~346,000      | 87.5%               | Seed cost per 140,000-seed unit                                         |
| Winter wheat         | 1.35 million seeds (~105 lb)                         | ~3.34 million | 85%                 | Fall seeding                                                            |
| Oats                 | 2.5 bu (~80 lb)                                      | ~90 kg        | 85%                 | Spring seeding; nurse crop option (32 lb/bu)                            |
| Barley (spring)      | 90 lb (≈1.4 million seeds)                           | ~101 kg       | 85%                 |                                                                         |
| Sorghum (grain)      | 70,000 seeds                                         | ~173,000      | 85%                 | Seed treated for safener                                                |
| Sunflowers           | 22,000 seeds                                         | ~54,000       | 90%                 | Oil vs. confection types differ                                         |
| Canola (spring)      | 5.5 lb (≈0.73 million seeds)                         | ~6.2 kg       | 65%                 | Very small seed; shallow depth                                          |
| Pumpkins             | 1.5 lb (≈3,000 seeds in hills)                       | ~1.7 kg       | 85%                 | Plant spacing drives fruit size                                         |
| Dry beans            | 105,000 seeds                                        | ~259,000      | 87.5%               | Row width varies by class                                               |
| Potatoes             | 2,200 lb seed pieces (~2 oz each) at 11 in spacing   | ~2,468 kg     | —                   | Certified seed lots; disease-free seed required                         |
| Sugar beets          | 55,000 seeds (final stand ~35,000 plants)            | ~136,000      | 65%                 | Pelleted seed; thinning not needed with precision singulation           |
| Alfalfa              | 17.5 lb                                              | ~19.8 kg      | 50%                 | Seeded alone or with a companion crop                                   |
| Cover mixes          | Rye 70 lb; crimson clover 16 lb; oilseed radish 7 lb | per catalog   | 60%                 | Broadcast vs. drilled affects stand                                     |

**Units.** GDD in the tables above are **°C-days** with the stated base in °C (base 10 °C = 50 °F). So corn at 1,300 °C-days is about 2,340 °F-days. Per-acre yields are US-customary for continuity with USDA/Iowa State sources; the engine stores SI and converts at the API boundary (17).

**Seed varieties:** each crop has 2–3 seed SKUs (early/mid/full-season; trait premium — e.g., pest-trait seed costs more but lowers insecticide need). SKU choice is a real agronomic trade. Seed _prices_ come from the supplier catalog (§6), seeded per run.

### Crop insurance & replanting cross-check

Insurance enrolment (08 §4) must match the planted crop on each enrolled unit; a mid-season replant (04 §7) onto an insured field keeps coverage only if the new crop is on the same plan's covered-crop list and the replant is inside the plan's window. Prevented-planting and late-planting rules use the final-planting dates in the table below.

### Dated rules and tables required in the catalogs (data files)

| File                       | Contents                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `insurance.json`           | Plans (YP/RP/RP-HPE/SCO-style), coverage levels, subsidy by level and unit type, base-rate bands by yield variability, final planting dates and late-planting periods per crop, prevented-planting percentages, replant provisions, notice windows, APH defaults per soil class and crop, projected-price and harvest-price reference months |
| `leases.json`              | Lease types and terms, rent bands per soil class, installment dates, notice dates, crop-share splits, improvement clauses, landlord archetypes                                                                                                                                                                                               |
| `tax.json`                 | Brackets, self-employment parameters, estimated-payment dates, expensing and depreciation limits, prepaid-expense cap                                                                                                                                                                                                                        |
| `programs.json`            | Conservation and cost-share programmes, ARC/PLC reference prices, payment limits and enrolment windows, eligibility clauses                                                                                                                                                                                                                  |
| `grading.json`             | Elevator base grades, moisture shrink factors, drying charges, test-weight and damage discount schedules, toxin limits and treatments, hours and queue model, scale-ticket format                                                                                                                                                            |
| `seed_skus.json`           | Hybrid/variety SKUs: RM, GDD to maturity, traits, disease/standability/drydown ratings, treatment options, price, availability                                                                                                                                                                                                               |
| `pests.json`               | Disease, insect and weed items: host crop, drivers, scouting method, threshold, treatments, resistance groups, yield-loss function                                                                                                                                                                                                           |
| `labels.json`              | Chemical products with label limits: wind, buffer, PHI, REI, crop-stage cut-off, rainfast, plant-back, bee hazard, rate limits, RUP flag                                                                                                                                                                                                     |
| `regulations.json`         | Road-restriction calendar, weight/width rules, CDL distance, WPS requirements, manure/setback rules, inspection templates                                                                                                                                                                                                                    |
| `safety.json`              | Hazard probabilities, mitigations, injury severity tables, lost-days, workers'-comp cost                                                                                                                                                                                                                                                     |
| `calibration.json`         | Machine calibration parameters, GPS overlap effects, tyre/ballast effects, parts lead times                                                                                                                                                                                                                                                  |
| `husbandry.json`           | Per-species BCS, mineral needs, feed hazards, stress indices, withdrawal times, biosecurity parameters                                                                                                                                                                                                                                       |
| `upkeep.json`              | Odd-job and overhead rules (09 §10): per-asset generation, intervals, hours, materials, debt points, consequence tables, overhead-reserve formula                                                                                                                                                                                            |
| `programmes_ext.json`      | Extended programme documents (08 §5 A–F): eligibility, rates, windows, funds pools, stacking matrix, traps, ad hoc event templates                                                                                                                                                                                                           |
| `credit_products.json`     | Government, guaranteed, storage-facility, dealer and supplier credit terms (08 §3)                                                                                                                                                                                                                                                           |
| `ancillary.json`           | Off-farm wage bands, custom-work rate schedule, rental and easement offer generators, hunting-lease rates, caps per phase                                                                                                                                                                                                                    |
| `chains.json`              | Crop-group and species lifecycle chains (04 §8a, 05 §8a) as machine-readable duty lists for the checklist-completeness test                                                                                                                                                                                                                  |
| `lenders.json`             | Lender profiles: spreads by rating, borrowing-base advance rates, covenant sets, review windows, waiver fees, lien rules (08 §9)                                                                                                                                                                                                             |
| `insurance_misc.json`      | Non-crop policies (property, machinery, liability/umbrella, workers' comp, health/disability/life, pollution, vehicle): rates, deductibles, exclusions, renewal calendar (08 §4)                                                                                                                                                             |
| `contracts_specialty.json` | Non-GMO/IP, high-oleic, seed-production, ethanol/processor, malting, practice-premium and grain-bank programmes with spec tables and rejection rules (07 §3)                                                                                                                                                                                 |
| `community.json`           | Information sources (accuracy/bias), field-day/workshop calendar, rumour generators, certification and knowledge-flag effects (09 §12)                                                                                                                                                                                                       |
| `waste.json`               | Disposal duties, collection-day calendar, fees, setbacks, spill thresholds (09 §13)                                                                                                                                                                                                                                                          |
| `wellbeing.json`           | Fatigue/sleep/stress/health parameters, sustainable load, slip-rate curves, illness rates, onboarding ramps (09 §11)                                                                                                                                                                                                                         |

Each row carries `source` and `confidence` (17 §5) and a validation band (19 §4).

**Rotation awareness:** planting corn-on-corn on the same field → +disease pressure and N demand modifier; soybean follow → N credit +23 lb. Published in crop guide. Each field has one active crop at a time; its crop history, seed bank, and residue state persist across crop years.

### Crop-type flags (published)

Each crop carries flags the engine uses for mechanics routing (mirrors real equipment/market logic, brand names dropped):

| Flag                    | Crops                                                                          | Consequence                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `root_crop`             | potatoes, sugar beets                                                          | Requires post-harvest plow pass; stone-sensitive at harvest; heavy logistics (bulk tonnage) |
| `row_crop`              | corn, soybeans, sunflowers, potatoes                                           | Mechanical weeder can't run between rows — must use hoe or herbicide once weeds >small      |
| `stubble_crop`          | wheat, barley, oats, sorghum, sunflowers, soybeans, corn                       | Eligible for post-harvest mulch bonus                                                       |
| `pollination_dependent` | pumpkins (strong), canola/sunflowers/potatoes (fs25-boosted), soybeans (light) | Hive coverage multiplies yield during bloom (06)                                            |
| `storage_sensitive`     | corn, all grain                                                                | Wet harvest → dryer required; spoilage/combustion risk if held wet (07)                     |
| `straw_yielding`        | wheat, barley, oats                                                            | Straw residue collectible for livestock bedding/feed — closes a forage loop                 |

### Specialty / protected culture (roadmap, not planned system)

Current catalog omissions are not all permanent exclusions. Cotton, rice and sugarcane are climate-infeasible at 42°N; poplar is forestry-adjacent. Table vegetables, protected culture, vineyards, orchards and other perennials remain candidates pending complete calibrated mechanics and tools. Their multi-year lifecycle alone is not a reason to exclude them; if included, their growing/established state must persist and have a deterministic end-of-year valuation.

---

## 3. Livestock Catalog

### 3a. Species & housing

| Species           | Units                                                    | Housing types                               | Feed types                                                      | Key cycle                                                  | Products                                                        |
| ----------------- | -------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| Layers (chickens) | 60 starter (canonical start), flock up to 1,500 coop cap | Coop (capacity), range                      | Layer pellets, corn/soy scratch                                 | ~18 mo laying life; hatchery chicks buyable (20 wk to lay) | Eggs (12–15 mo), spent hens                                     |
| Broilers          | Batch of 300–2,500                                       | Brooder/pen                                 | Starter→grower→finisher rations                                 | ~9 wk cycle (multiple batches/yr possible)                 | Meat (processor)                                                |
| Beef cow-calf     | 6–40 head                                                | Pasture (+ hay barn)                        | Hay, pasture, winter supplement                                 | Gestation 283d; calf crop                                  | Calves (value at year end as stocker), cull cows                |
| Feedlot finishers | 0–60 head                                                | Pen                                         | Corn-heavy finishing ration                                     | 4–6 mo to finish                                           | Graded carcass via processor                                    |
| Sheep             | 8–80                                                     | Pasture                                     | Hay/pasture                                                     | Gestation 150d; twins common                               | Lamb/mutton, wool (spring shear), milk niche excluded           |
| Swine             | 0–100 (sow 0–8)                                          | Confinement barn (manure!)                  | Grower rations                                                  | Gestation 115d; litter 8–12                                | Pork (processor), manure → fields (04)                          |
| Dairy cows        | 6–40                                                     | Freestall/loafing barn + parlor + bulk tank | TMR (forage + corn + protein + mineral) or pasture + supplement | 283d gestation; 305d lactation; 60d dry                    | Milk (twice-daily, processor pickup), calves, cull cows, slurry |

**Bees:** up to 30 colonies; sugar syrup feed; mite treatment SKU; pollination contract fee schedule by crop/window (06). Hives near **canola, sunflowers** raise those crops' yields (fs25-confirmed, 06 §3); potatoes get the fs25 boost as well.

**Water & feed storage:** every species needs daily water (trough/well/pump, winter freeze risk); hay/silage/pellets need dry storage with spoilage risk; manure/slurry needs storage capacity and spreading windows (05 §3, §8).

### 3b. Happy-path best-case baselines (the ideal the engine degrades from)

Every number is the _no-issues_ ceiling — fed at every tick, no disease, no heat stress, no missed collections. Actual results = baseline × the deviation multipliers in 05 (hunger tiers, disease, heat, productivity drift) × seeded market prices. **Prices are seeded (07): these dollars are base anchors, and buyers pay seeded variation per run.**

| Species                           | Ideal inputs (every tick)                                                              | Best-case output / yr (starter scale)                                                   | Best-case gross est (base prices)                            | Byproducts                                       | Feed cost est                                          | Downgrade hooks (05)                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layers (60 hens)                  | Layer ration 110 g/hen/day + water; density ≤ cap; coop clean                          | ~85% lay → **~51 eggs/day ≈ 18,600 eggs/yr** (~1,550 doz)                               | ~$4,900 @ $3.20/doz (**egg price peaks Nov–Dec**)            | Manure; spent hens (~$2/yr value); hatch if bred | ~2.4 t feed ≈ $920                                     | Hunger tiers, heat (lay −20%+), avian quarantine order/movement ban, predator loss, missed collection (spoilage)                                      |
| Broilers (1,000 head × 4 batches) | Phase rations on schedule; 9-wk turn; heat-managed brooder                             | **4 batches ≈ 8,000 kg live birds**                                                     | ~$13,000 @ $1.60/kg live                                     | Litter (manure credit)                           | ~14 t feed ≈ $5,600 (FCR ~1.8)                         | Missed phase purchase = growth stall; batch disease; processor slot missed; heat spike mortality                                                      |
| Beef cow-calf (12 cows)           | Pasture + hay; supplement in winter; bred **confirmed-pregnant at Day 1** (happy path) | 90% wean → **~11 calves × ~600 lb** by fall; 1 cull cow                                 | ~$9,400 calves + ~$1,200 cull                                | Manure (pasture & barn)                          | ~$5,400 hay/supplement ($450/cow)                      | Conception miss (if breeding in-run: 283d gestation from Day 70+ barely lands), dystocia, calf mortality, hay shortfall, calving-crash labor overlap  |
| Feedlot (40 head in @750 lb)      | Corn-heavy ration, water, pen management; in by ~Day 60, 5-mo finish                   | **40 × 1,350 lb out**, ~4.3 lb/day gain, FCR ~6                                         | base margin ~$300/head ≈ **$12,000** (seeded cattle market)  | Manure (scraped to fields)                       | purchase ≈ $33k + feed ≈ $10k (capital-heavy!)         | Basis/price slide during feeding, ration shortfall, health pull, processor grade discount                                                             |
| Sheep (40 ewes)                   | Grass/hay only; sound fences; bred ~Day 30                                             | 1.7 lambs/ewe → **~68 lambs** weaned ~Day 240, marketed ~125 lb by Day 330; spring wool | ~$11,000 lambs + ~$400 wool @ $2.50/kg                       | Manure; flock growth                             | ~$2,400 hay/pasture upkeep                             | **Cast/flystrike (daily checks), foot rot, parasites**, fence escape, predator, shearing miss (heat stress)                                           |
| Pigs (2 sows + litter)            | Complex ration every tick (base grain + protein + roots); farrowing room cool          | 2 sows × **~10 piglets** farrowed ~Day 145, marketed ~250 lb by Day ~330                | ~$3,750 pork @ $0.75/lb + ~$300 cull sows                    | **Slurry ≈ 3.5 t/yr → N-P-K credit on fields**   | ~$1,800 complete ration                                | Ration component gap ("forgot soy"), heat at farrow, litter timing too late to finish in-run, disease                                                 |
| Dairy (20 cows)                   | TMR every tick + water; twice-daily milking; parlor/bulk tank clean; cooling ≤4 °C     | 20 × ~60 lb/day × 305 d ≈ **3,660 cwt milk**; ~18 calves; 2 culls                       | ~$69,500 milk @ $19/cwt + ~$3,000 calves/culls (before feed) | Slurry ~24 t/yr; manure N-P-K credit             | ~$65,700 TMR at ~$9/cow/day (homegrown forage at cost) | SCC discounts, mastitis/withdrawal dump, missed milking, heat stress, bulk-tank/power failure, calving complication, thin margin if feed is purchased |

_(All quantities provisional tunables for the balance harness —14 §6 driver sweeps calibrate them.)_

**Manure value table** (published, per ton, approximate agronomic N–P₂O₅–K₂O):

| Source                   | N lb/t                               | P₂O₅ lb/t | K₂O lb/t | Form                              |
| ------------------------ | ------------------------------------ | --------- | -------- | --------------------------------- |
| Layer manure             | 55                                   | 40        | 30       | Dry solid                         |
| Broiler litter           | 50                                   | 45        | 35       | Dry solid                         |
| Beef manure (w/ bedding) | 12                                   | 6         | 10       | Dry solid                         |
| Cattle slurry            | ~60% of solid N by volume conversion | —         | —        | Liquid (tanker)                   |
| Pig manure               | 12                                   | 9         | 6        | Solid or slurry                   |
| Dairy slurry             | 10                                   | 4         | 8        | Liquid (tanker); ~1.2 t/cow/month |
| Sheep manure             | 18                                   | 7         | 15       | Dry, concentrated                 |

Closed loop: herds → manure/slurry → spreader work order → soil N credit (04 §3) — free fertility only if you haul it.

### Provisional rate & cost schedule (planned system balance anchors)

All figures are _starting points for the balance harness_ (14 §6) and are seeded where noted. Final values come from `survivalist` sweeps across 200 seeds before config freeze.

| Item                                    | Value                                                                                                    | Source doc  |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------- |
| Vet farm call                           | $75                                                                                                      | 05 §4       |
| Vet treatment base (per head)           | $80; specific treatment SKUs have fixed published prices                                                 | 05 §4       |
| Vaccination (per head)                  | $3                                                                                                       | 05 §4       |
| Hatchery chicks                         | $3.50/chick; weekly delivery slots                                                                       | 13 §3       |
| Semen straw                             | $25; standard-SKU conception baseline 68%; each alternative SKU has an explicit rate in `seed_skus.json` | 13 §6       |
| Vet-tech / machinery specialist wage    | $85/day                                                                                                  | 09 §1       |
| Equipment repair (minor/major)          | 1 d / 5 d; express −1 d, minimum 1 d                                                                     | 09 §4       |
| Maintenance service fee                 | $120 + parts (≈2% machine value)                                                                         | 09 §4       |
| Breakdown risk (condition < 40)         | (40−cond)/40 × 0.02/tick; capped at 0.08/tick below condition 20                                         | 09 §4       |
| Yard fuel tank                          | 2,000 L; delivery next-Morning; fee $0.15/L; elevator pump +$0.20/L                                      | 09 §6       |
| Electricity                             | $0.12/kWh (nightly)                                                                                      | 09 §6       |
| Irrigation pump energy                  | $0.04/mm/ac; 25 mm/day cap per pivot                                                                     | 04 §4       |
| Grain dryer                             | 500 bu/hr, $0.08/bu                                                                                      | 07 §3       |
| Storage lease (elevator)                | $0.005/bu/day                                                                                            | 07 §3       |
| Ground pile loss                        | 0.5%/day                                                                                                 | 07 §3       |
| Truck capacity                          | 25 short tons ≈ 893 bu corn / 833 bu soy (24 §1.3)                                                       | 07 §4       |
| Contractor cancellation                 | 25% of quoted fee if unused                                                                              | 09 §2       |
| Soil test (per composite)               | $15 per composite; standard sampling uses one 15-core composite per 20 acres or fraction thereof         | 08 §5 (NMP); user-supplied protocol, provisional |
| Synthetic fertilizer NMP filing fee     | $0; voluntary record only                                                                               | 08 §5       |
| Manure MMP initial filing fee           | $250 quote when scenario CFO capacity exceeds 500 AU; no filing/charge workflow                         | Iowa Code § 459; IAC 567 Ch. 65 |
| Manure MMP annual fee                   | $0.15/AU quote, capped at $500; no annual collection workflow                                           | Iowa Code § 459; IAC 567 Ch. 65 |
| Insurance gross base rate (by coverage) | 50%=4.0%, 65%=4.8%, 75%=5.8%, 85%=10.5% of liability; farmer pays after subsidy (24 §9.1)                | 08 §4       |
| Loan rates                              | prime 7.5% + spread by tier/rating                                                                       | 08 §3       |
| Interest accrual                        | daily, posted Night                                                                                      | 08 §3       |
| Mite treatment (bees)                   | $8/colony/treatment, 2 treatments/season                                                                 | 06 §2       |
| Requeening / split                      | $45 / $60 per colony                                                                                     | 06 §2       |
| Winter syrup (bees)                     | 15 kg/colony @ $1.20/kg                                                                                  | 06 §2       |
| Honey extraction labor                  | 1 worker-day per 200 kg                                                                                  | 06 §4       |
| Pollination contract fee (seeded)       | $50/hive/bloom window                                                                                    | 06 §3       |
| Equipment depreciation                  | 8%/yr straight-line × condition band (0.5–1.0)                                                           | 11 §1       |
| Pasture forage growth                   | GDD-driven Mar–Oct; winter dormancy Nov–Feb                                                              | 05 §8       |

### Additional operational anchors (gap-closure pass)

| Item                     | Provisional value                                                                        | Source doc   |
| ------------------------ | ---------------------------------------------------------------------------------------- | ------------ |
| Used equipment           | 52.5% of new price, reference condition 58%; dealer lead time 1 week                     | 09 §3        |
| Equipment lease          | 2.25% of new value/month, default 12-month term; starting fee 1 month                    | 09 §3        |
| Auction commission       | 3% of sale value                                                                         | 05 §6, 07 §5 |
| Livestock transport      | $3.25/loaded km + driver time; weigh shrink 3%                                           | 05 §6        |
| Chick / started pullet   | $3.50 chick; $15 started pullet                                                          | 13 §3        |
| Feeder cattle / bred cow | $2.50/lb live; $3,200 bred cow                                                           | 13 §3        |
| Sow / ewe                | $325 / $240                                                                              | 13 §3        |
| Diesel base              | $1.18/L (plus delivery fee); winter blend premium                                        | 07 §6, 09 §6 |
| N / P₂O₅ / K₂O           | $0.55 / $0.60 / $0.55 per lb; lime $35/t                                                 | 04 §3        |
| Payroll burden           | 21.5% on wages (taxes, workers' comp, benefits)                                          | 09 §1        |
| Property tax             | $37.50/acre/year on owned land + structures                                              | 08 §6        |
| Grain tank (combine)     | 350 bu; unload rate 2 bu/sec-equivalent                                                  | 07 §4        |
| Truck cycle              | Field→yard/elevator→field; 32 min loading + travel + queue                               | 07 §4        |
| Field-shape efficiency   | Square 1.0; rectangular 0.95; irregular/obstacles 0.86                                   | 04 §5        |
| Daylight (42°N)          | Dec ~9.1 h, Mar ~12 h, Jun ~15.2 h, Sep ~12.4 h                                          | 01, 10 §2    |
| Business hours           | Co-op/dealer/bank Mon–Fri 08:00–17:00; elevator Mon–Sat; vet weekday + emergency premium | 01, 10 §4    |

_These are starting points for the balance harness, not final values. Daylight and service hours are computed/catalogued, not seeded._

---

## 4. Equipment Catalog

| Machine                                                                     | Tier | Acre/hr class         | Fuel L/hr  | Price new     | Wear cap notes                                                                                                        |
| --------------------------------------------------------------------------- | ---- | --------------------- | ---------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| Utility tractor (75 hp)                                                     | T1   | light ops only        | 7          | $28k          | Start shed (used, cond 65)                                                                                            |
| Row-crop tractor (150 hp)                                                   | T2   | 6 ac/hr tillage       | 14         | $70k          | Start shed (used, cond 55)                                                                                            |
| Row-crop tractor (300 hp)                                                   | T3   | 10.5 ac/hr            | 26         | $160k         | Late-game upgrade                                                                                                     |
| Planter 8-row                                                               | T1   | 5 ac/hr               | (tractor)  | $18k          | Start shed (used, cond 65)                                                                                            |
| Planter 16-row                                                              | T2   | 9 ac/hr               | —          | $65k          |                                                                                                                       |
| Sprayer (pull-type)                                                         | T1   | 7 ac/hr               | —          | $22k          | Start shed (used, cond 60); calibration wear                                                                          |
| Self-propelled sprayer                                                      | T3   | 14 ac/hr              | —          | $140k         |                                                                                                                       |
| Combine (used class 7)                                                      | T1   | 4 ac/hr               | 32         | $95k          | Start shed (used, cond 60) — **deliberate bottleneck**                                                                |
| Combine (class 9)                                                           | T2   | 7 ac/hr               | 45         | $240k         |                                                                                                                       |
| Grain truck + trailer                                                       | T1   | 25 short tons         | 0.35/km    | $40k          | Start shed (used, cond 60): 1                                                                                         |
| Chisel plow (12 ft)                                                         | T1   | tillage class         | (tractor)  | $14k          | Start shed (used, cond 60)                                                                                            |
| Field cultivator (15 ft)                                                    | T1   | tillage class         | (tractor)  | $12k          | Start shed (used, cond 60)                                                                                            |
| Second truck                                                                | —    | —                     | —          | $45k          |                                                                                                                       |
| Baler + hay equip                                                           | T1   | —                     | —          | $35k          | Forage play (alfalfa hay) + straw/residue baling (`bale_straw`, 03) for the bedding loop                              |
| Skid loader                                                                 | T1   | utility               | 5          | $30k          | Feed/yard work speed                                                                                                  |
| Irrigation pivot (installed per field)                                      | —    | 25 mm/day (≈1 in/day) | pump $/hr  | $120k/quarter | Sold _with_ parcels mostly; retrofit option                                                                           |
| Grain dryer (portable)                                                      | —    | —                     | $/bu dried | $28k          | Wet-harvest enabler                                                                                                   |
| Implements: chisel plow, disk, anhydrous bar, spreader, planter attachments |      |                       |            |               | Own condition fields                                                                                                  |
| **Subsoiler**                                                               | T1   | tillage class         | (tractor)  | $9k           | Deep compaction relief; cannot create fields or prevent weeds — cheap plow alternative where inversion isn't required |
| **Roller**                                                                  | T1   | high ac/hr            | (tractor)  | $7k           | Post-plant firming (+2.5% yield window); removes small stones; grass-roll credit after mow                            |
| **Mulcher**                                                                 | T1   | 8 ac/hr               | (tractor)  | $12k          | Post-harvest stubble (+2.5% window, before next tillage)                                                              |
| **Stone picker**                                                            | T1   | slow, 3 ac/hr         | (tractor)  | $15k          | Large-stone removal; most agents skip → root-crop quality drag + machine wear                                         |
| **Lime-capable spreader**                                                   | T1   | fert-spread class     | (tractor)  | $24k          | Not all spreaders take lime (published compat flag) — check before buying                                             |
| **Mechanical weeder**                                                       | T1   | slow                  | (tractor)  | $9k           | `weed_field(mechanical)` — small-stage weeds only, no residue                                                         |
| **Row hoe**                                                                 | T1   | medium                | —          | $4k           | `weed_field(hoe)` — between-row crops only (row_crop flag, §2a)                                                       |
| **Forage cutter/mower**                                                     | T1   | 5.5 ac/hr             | (tractor)  | $12k          | Alfalfa/cover-crop cuts via `harvest_field` (forage variant)                                                          |
| **Grain header (20 ft)**                                                    | T1   | —                     | —          | $28k          | Start shed (used, cond 60); required for wheat/barley/oats/canola                                                     |
| **Corn header (8-row)**                                                     | T1   | —                     | —          | $22k          | Start shed (used, cond 60); required for corn/sorghum/sunflowers                                                      |
| **Potato planter (4-row)**                                                  | T2   | 3 ac/hr               | (tractor)  | $26k          | Specialized seed-piece planter; cannot use grain planter                                                              |
| **Potato harvester (2-row trailed)**                                        | T2   | 2 ac/hr               | (tractor)  | $68k          | Root lifter + separation; slow; bruise risk ↑ with worn condition & stones                                            |
| **Beet defoliator + lifter set**                                            | T3   | 2.5 ac/hr             | (tractor)  | $85k          | Sugar-beet chain: top/defoliate then lift; two passes or one combined unit (T3 $150k)                                 |

**Equipment catalog note:** fuel L/hr figures (above) are at typical operating speed; work-order fuel math converts to L/km via `L/hr ÷ speed_kph` (09 §6). Implement condition + width class gate pass-distance math (04 §5). **Power, implement and header compatibility are hard gates:** a 75 hp utility tractor cannot pull a 16-row planter, and a grain combine cannot harvest corn without a corn header. Implements/headers are separate assets that must be bought/leased and attached (`configure_machine`, 03 §4). **Grain tank** capacity (combine) is published and creates the unload/haul bottleneck (07 §4). Repair anchors: minor 1 day, major 5 days; express service −1 day (minimum 1); parts lead time 3 days on major repairs (09 §4). Order lead time: large/specialist machines 4 weeks from order; used-market listings and small implements are immediate (clarkson, 15 §4).

**Contractor custom-hire market** (seeded): regional pool of combine crews and, in smaller numbers, root-harvest crews with a **seasonal scarcity curve** — capacity books up as the regional harvest approaches, rates climb, and the pool can sell out if the agent leaves booking too late (09 §2). Root-crop acres are a strong candidate for custom hire: the specialist machines are expensive, slow and single-purpose. Rate card published dynamically via `get_market_prices` (not a flat static list). Cancellation penalty 25% if unused (09 §2).

**Order lead times (clarkson, 15 §4):** large/specialist machines (class-9 combine, root-crop gear, self-propelled sprayer) are **not same-day** — published lead time 2–6 weeks from order; used-market listings and small implements are immediate. Buying the combine in October doesn't put it in the shed for October. Leasing (09) and contractor booking are the pressure valves.

---

## 5. Parcel Catalog (seeded listings, weekly refresh)

Fixed base set (~8 parcels) + rotating listings:

| Parcel                   | Acres | Soil | Price/Rent    | Features                                   |
| ------------------------ | ----- | ---- | ------------- | ------------------------------------------ |
| Home place (start lease) | 40    | B    | $225/ac rent  | Yard, shed, hopper                         |
| River bottom 80          | 80    | A    | $5,200/ac buy | Flood risk flag (erosion/10)               |
| Hill quarter             | 160   | C    | $3,400/ac buy | Low yield ceiling                          |
| Irrigated 120            | 120   | A+   | $6,800/ac     | Pivot installed                            |
| CRP-ready strip          | 35    | C    | cheap         | Program-eligible (08)                      |
| Dad's place (option)     | 240   | B+   | $7,900/ac     | Large; liquidity crusher                   |
| ...                      |       |      |               | weekly adds (2 listings, seeded soil/rate) |

---

## 6. Supplier Catalog & Quote Rules

| Supplier         | Items                                             | Terms                                                                                                                                                            |
| ---------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Co-op (standard) | Seed, fert, chem, feed, fertilizer prepay program | Next-day delivery; bulk tiers at 10/25/50 units (−4/−7/−10%)                                                                                                     |
| Chemical dealer  | Crop protection SKUs                              | Quote negotiation seeded (FoodTruck-style: catalog → negotiate → accept)                                                                                         |
| Feed mill        | Commercial rations, milk replacer                 | Strike-event exposure; COD if credit rating < C                                                                                                                  |
| Fuel terminal    | Diesel (spot ticker + delivery fee)               | Shock windows                                                                                                                                                    |
| Hatchery         | Chicks, poults                                    | $3.50/chick; weekly delivery slots (order ahead); 20 wk to lay                                                                                                   |
| Semen/embryo     | Breeding stock genetics                           | $25/straw; conception rate 60–75% by SKU quality                                                                                                                 |
| Vet              | Services + pharma                                 | Farm call $75; treatment base $80/head (fixed treatment-SKU prices published separately); vaccination $3/head; same-day if called before noon, else next-Morning |

Programs/grants & insurance docs: `programs.json` + `documents/*.md` (08 §5) — full text documents, traps intact.

---

## 7. Event Catalog File

`events.json`: ~30 entries from 10 §4 with fields: id, class, visibility (instant/staged/slow), severity distribution, season windows, effect payload (which system + an explicit seeded distribution around a single base magnitude), optional response guidance ids, and alert texts. Balance knob: per-night hazard rates per class. Store distribution parameters explicitly; do not encode them as an unexplained scalar range.

---

## 8. Catalog Versioning & Balance Harness

- Catalogs version with `config_id`; leaderboard rows tagged.
- Balance tools (dev): seed-sweep simulator runs the **lifecycle-test drivers** (14 — `survivalist`, `noop_loop`) across 200 seeds → distribution reports (NAV quartiles, bankruptcy rates, event frequencies) — informs coefficient tuning before each config freeze. These drivers are internal only; they never appear on the public leaderboard.
- **Publish/evaluation policy:** source code, rules, catalogs, tools, and demo seeds are public. The official season seed is operator-held and shared across models; keep it out of agent-visible inputs and public bundles, while retaining the private seed and complete run archives for audit. Document the execution boundary and the limits of seed secrecy.

---

_Next: [14-lifecycle-roadmap.md](14-lifecycle-roadmap.md) — lifecycle-test drivers, validation, and the future roadmap._
