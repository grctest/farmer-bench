# 04 — Agronomy: Crops, Soil & Yield

**Scope of this doc:** the crop growth engine — how fields advance each tick, what the agent controls, the physics of field operations (work orders), and **day-by-day yield formation** (every day from planting to harvest is scored, not a one-shot end calculation).

Formulas and all score-relevant constants must be specified in the rules/catalogs; calibration values may be marked provisional, but must be resolved before comparative evaluation. The agent need not be given agronomic recommendations or an answer key: the challenge is applying knowledge to the observed state and published mechanics, not guessing undisclosed scoring math.

**What the model must bring:** the engine publishes mechanics (GDD system, stage names, trafficability rules, N replacement rates, a `get_crop_guide` bulletin) but **not** agronomic wisdom. *When is it safe to plant given a 5°C soil temp and a cold forecast? Will this heat wave hit at tasseling? Is a combine safe on this ground after 6mm of rain?* — that judgment is partly the model's own world knowledge, transferred from training. The benchmark tests deciding what to do with partial information; it does not re-teach farming inside the prompt.

---

## 1. Crop Lifecycle

Each crop spec (13-content-catalogs) defines:

| Parameter | Meaning | Example (corn) |
|---|---|---|
| `gdd_base` | Base temp for degree-day accumulation | 10 °C |
| `gdd_to_maturity` | Season GDD from planting | ~1,300 |
| `plant_window` / `optimal_window` | Viable vs. fitness-1.0 planting dates | Apr 15–Jun 5 / Apr 25–May 20 |
| `soil_temp_min_plant` | Minimum 2-inch soil temp to plant | 10 °C |
| `water_profile` | Stage-weighted sensitivity (corn critical at R1) | §4 |
| `trafficability_profile` | Soil-moisture limits for field ops by stage/machine class | §5 |
| `n_demand_lb_ac` | Total N uptake at target yield (not fertilizer need) | ~220 lb/ac @ 220 bu; grain removal ~198 |
| `n_fertilizer_need_lb_ac` | Recommended N after soil supply, legume and manure credits | ~160–180 lb/ac @ 220 bu |
| `harvest_window_days` | Days post-maturity before lodging/spoilage losses | 21 |
| `yield_max_bu_ac` | Ceiling on best soil | 220 |
| `quality_sensitivity` | How strongly each stress type hits the quality integral (§6) | per-crop table |

**Stages** (VE→V6→VT→R1→R6 for corn) are indexed by *fraction of GDD to maturity* — stretches/compresses with daily weather. Emergence after planting is delayed by cold soil (also raises disease risk during the delay).

### GDD per tick

GDD accrues **every tick** (01 §Resolution), using that window's temperature band (daytime warmth in M/A/E, overnight contribution at Night). Sum across the four daily windows = the day's GDD. Growth stalls when moisture/nutrient stress bands are active or after a hard frost.

---

## 2. Soil

Per-field: **N, P, K (lb/ac), pH, organic matter, erosion index, compaction, seedbank.** In `realism_v1` these are per-zone via `zoneSoils` override with acres-weighted roll-up to the field mean (see 27 §§2–3, 6); grid kernels evaluate water/nutrient/burn per cell with identical thresholds to the scalar rules below.

### Soil information is sampled, not omniscient

`get_soil_report` returns a **free coarse estimate** from prior records and a generic soil-class model. Accurate values require `soil_test` ($/field, 1–3 day lab turnaround) and carry measurement error. This matters because NMP compliance (08 §5) is built on documented tests, and because over- or under-fertilising a field you never sampled should be a real risk rather than an arithmetic mistake. Fields remember their last test date; the report states the age of the estimate.

### Nutrient budget (each tick)

```
N_available = N_soil + fertilizer_applied − crop_uptake − leaching(heavy rain) − volatilization
P, K: slower cycles; uptake + fertilizer/manure + fixation losses
```

- Leaching strips nitrate after big rains — punishes over-application ahead of storms.
- Uptake follows the demand curve; unmet N → yellowing (stand_health) and permanent integral damage that day (§6).

### pH & lime

Crop optimum band (corn 6.0–6.8); outside band → nutrient lockout. Lime acts over weeks (delayed feedback). Fields carry a **`lime_status`** (adequate / depleted) that depletes with harvest removals; when depleted, `get_field_status` flags "lime recommended" — applying lime (spreader pass, then incorporate via tillage) restores status over the following weeks. Roughly every third harvest on a given field without lime → visible yield-ceiling drag until limed. The exact deterministic response curve and constants must be specified in the rules/catalog before comparative evaluation; no scoring-relevant curve is seed-tuned.

### Organic matter (OM)

**Builds:** cover crops, manure, reduced tillage. **Declines:** bare fallow, intensive moldboard, residue removal. OM multiplies water-holding and nutrient retention — a within-year stewardship lever (±0.1–0.3%/yr is meaningful).

### Rotation, residue and carryover

Fields carry `prior_crop_history` across crop years. Corn-on-corn raises rootworm/disease pressure and N demand; a soybean or legume year credits N; some herbicides restrict the following crop for a stated interval. These are *published* modifiers in `get_crop_guide`, not hidden penalties. Residue cover reduces erosion but can keep soil cooler/wetter in spring and harbour pests — the rotation decision is a multi-factor trade, not a single "rotate for +N" bonus. Soil condition and carryover persist across annual boundaries; annual harvest, nutrient removal, cover, erosion and amendments update the starting state for the next crop year.

### Erosion & compaction

- **Erosion:** bare soil × heavy rain × slope → topsoil loss → yield-ceiling hit for the run. Covers/residue prevent it; floods spike it.
- **Compaction:** machines on soil above moisture threshold (work orders §5) → compaction+; slows future ops and harms roots. Relieved by tillage — which costs OM. Triangle: *stewardship vs. tillage vs. timeliness.*

### Field infrastructure and drainage

| Attribute (per field) | Effect |
|---|---|
| `tile_drained` (none / partial / full) and `tile_condition` | Full tile lowers the water table: trafficable 1–3 days sooner after rain, fewer waterlogging days, higher yield ceiling in poorly drained soils (Clarion-Webster-Nicollet type), and more nitrate loss through the tile outlet in wet springs. Condition degrades (root intrusion, collapse); a blowout or blocked outlet is an event with a repair work order |
| Tile installation | Contractor job only: ~$800–1,200/ac, multi-day, soil-moisture window, requires landlord consent on rented land; pays back over many seasons |
| `wet_spot_pct` | Low spots drown out in wet springs (stand loss, replant); only partly recoverable |
| `waterways` / terraces | Grassed waterways and terraces cut gully erosion; maintenance cost; compliance link to conservation programmes |
| Field size/shape and access | Headland and turning losses (§5), road access limits (width/weight, 09 §8), distance-to-yard haul time |
| Buffers and setbacks | Streams, wells, sinkholes, neighbours' homes and sensitive crops impose application setbacks (§3 constraints) |

### Hybrid and variety selection

Seed is a set of choices, not a single price. Each seed SKU in `13` carries published ratings (1–9 or text) that the agent reads in `get_crop_guide` and the seed catalog:

| Attribute | Notes |
|---|---|
| Relative maturity (RM) | Corn 100–114 days (GDD to black layer ~2,350–2,800); soybean maturity groups 2.0–3.5. Longer maturity yields more when the season allows but needs more GDD, finishes later (higher drying cost, frost risk, harvest-window pressure), and dries down less in the field. Switching to a shorter RM after the planting date passes a published cutoff is the standard hedge |
| Traits | Insect (Bt rootworm/corn-borer), herbicide tolerance, drought-tolerance packages; trait cost vs. pest pressure; refuge requirement (Bt-refuge compliance) |
| Disease ratings | Gray leaf spot, tar spot, northern corn leaf blight, SDS, white mold, SCN resistance source (PI 88788 vs. Peking), frogeye, Phytophthora gene/tolerance |
| Standability and drydown | Stalk strength/green-snap tolerance, root lodging, harvest moisture and drydown rate |
| Seed treatment | Fungicide + insecticide + biological/nematode/inoculant packages; value is highest in cold, wet or no-till soils and in soybean-after-soybean; adds cost per unit |
| Ordering | Early-order discount; hot SKUs sell out; replant seed availability limited and late-season SKUs shifted; seed delivery date (dealer lead time) and seed-corn-bag returns policy |
| Soy specifics | Inoculation for new soybean ground; planting depth/date effects on yield; double-crop soybean after wheat has a published yield haircut and a planting deadline |

The *relative maturity × planting date × growing season GDD* interaction is the central hybrid decision; the seed catalog and crop guide publish the GDD and expected black-layer date so the agent can reason from numbers.

### Pest, disease and weed complex (Central Iowa)

Pressures are daily scalars per field driven by weather, rotation, residue, hybrid/variety rating and prior-year inoculum. Scouting (`scout_field`) returns a noisy reading based on scout skill and time; published action thresholds are in `get_crop_guide`.

| Crop | Items and their drivers |
|---|---|
| Corn | Gray leaf spot, northern leaf blight, tar spot (cool, humid, late-season), common rust, stalk rots (stress), Gibberella/Fusarium ear rot with DON, Aspergillus ear rot with aflatoxin (hot, dry stress), corn rootworm (corn-on-corn, Bt, soil insecticide), European corn borer, western bean cutworm, armyworm, Japanese beetle, nematodes |
| Soybean | White mould (Sclerotinia, cool/wet at flowering), sudden death syndrome (cool/wet early, SCN synergy), soybean cyst nematode (egg-count soil test, resistance-source rotation), Phytophthora, brown stem rot, frogeye leaf spot, soybean aphid (250 aphids/plant, 80% of plants infested threshold), bean leaf beetle, spider mites (drought), green stem syndrome |
| Winter wheat | Fusarium head blight/scab (rain at flowering, DON, fungicide timing window Feekes 10.5.1), leaf/stripe rust, Hessian fly, barley yellow dwarf (aphid-vectored, fall-planting date) |
| Oats/barley | Crown rust, scab (DON in malting barley rejects the lot), lodging |
| Sunflower/canola/beans/pumpkin/potato/beet | Sclerotinia head rot, blackleg, white mould, bacterial blight, powdery mildew/Phytophthora in cucurbits, late blight and PVY/blackleg in potatoes, Cercospora leaf spot in beets; rooted in the catalog rows |
| Weeds | Waterhemp (late-emerging, multiple-resistant: glyphosate/ALS/PPO/HPPD/atrazine), giant ragweed, marestail (fall + spring flushes), foxtail, velvetleaf, common lambsquarters, volunteer corn; seedbank carried between years; escapes seed; control windows are by weed height (e.g., waterhemp ≤ 4 in post) |

**Herbicide programmes:** preplant burndown (+ residual), pre-emergence residual, early post, late post/layered residual, and site-of-action rotation to slow resistance (resistance pressure per field and site of action is tracked and surfaced only through scouting and bulletins). A missed post window grows weed height past label limits: efficacy falls and yield loss is irreversible.

**Label and application constraints (hard checks with published fields):**
- Wind band and direction relative to sensitive crops/neighbours, **bee-hazard restrictions (no applications of toxic insecticides or some fungicide tank mixes during bloom/when colonies are foraging; apply in the evening; notify beekeepers, 06 §5)**, inversion/temperature limits, boom-height/nozzle class (drift reduction), buffer distance, max single and annual rate, **crop-stage cut-off date**, rainfast period, pre-harvest interval (PHI), re-entry interval (REI), plant-back restrictions, tank-mix incompatibility, and restricted-use pesticide applicator certification.
- Drift or off-target damage to a neighbour's sensitive crop or an organic/specialty field triggers a complaint event, remediation cost, and reputation loss (08 §6).
- Fungicide timing: corn at VT–R2, soybean at R3, wheat at Feekes 10.5.1; value depends on disease risk, price and hybrid rating; a wasted application is a real cost.

### Planting, emergence and harvest timing penalties

| Realistic effect | Model |
|---|---|
| Planting-date yield curve | Corn is near-flat for Apr 20–May 10, then loses roughly 0.3–1% per day later; soybeans lose ~0.3–0.5% per day after mid-May; planting very early risks frost, crusting and cold-injury stands |
| Soil temperature and moisture at planting | Corn ≥ 10 °C (50 °F) and rising; soybeans ≥ 10 °C; planting into cold/wet soil reduces stand and raises seedling disease; seed treatment partially offsets |
| Crusting and emergence | A heavy rain after planting crusts silt-loam soils; rotary-hoe pass or replant decision; emergence delay in cold |
| Frost on emerged crops | Corn survives frost below the growing point until about V5–V6; soybeans are vulnerable once the growing point emerges; wheat and canola are more tolerant |
| Wind and green snap | Corn at roughly V8–V12 is vulnerable to green snap in strong wind (hybrid rating matters); later lodging is a harvest-loss factor |
| Hail and heat at flowering | Pollination failure when silking coincides with extreme heat/drought; poor kernel set; soybeans abort flowers/pods under heat-water stress |
| Pre-harvest drydown | Corn field drydown ~0.5–0.75 moisture points/day in early October, ~0.25 in late October, ~0 in November; soybean moisture falls from 18% to 11–13% in days of dry weather and rewets after rain; shatter and header loss when over-dry; leaving corn in the field exposes it to ear drop, stalk lodging and snow |
| Harvest-time quality | Moisture, test weight, damaged kernels, DON/aflatoxin, foreign material: all feed the elevator grade table in 07 §3 |
| Late harvest wet fields | Ruts and compaction from harvesting too wet; combine bogging; haul equipment limited by soil (§5 trafficability) |

**Nutrient timing rules to encode:** fall anhydrous only when soil temperature stays below about 10 °C (50 °F) and is falling; spring pre-plant, split or side-dress (V6) N reduces loss; nitrification inhibitors and ESN-type products; wet-spring N loss (leaching and denitrification) triggers the late-spring nitrate test and a rescue side-dress decision; soybeans normally need no N but need P/K/pH and inoculant on new ground; zinc/sulfur/boron needs in specific soils; maximum return to N (MRTN) published rate bands by rotation (corn-after-soy ~140–150 lb N/ac, corn-after-corn ~190–200 lb N/ac, at published price ratios); P and K by soil-test category (very low–optimum–very high) with build and maintenance rates; lime by buffer pH to target 6.5 (corn/soy) / 6.8+ (alfalfa).

---

## 3. Fertilizer & Amendments

| Product | Effect | Latency |
|---|---|---|
| Anhydrous / ammonium N | +N lb/ac | Fast (pre-plant or side-dress) |
| UAN via irrigation | +N | Same window |
| DAP/MAP (P), potash (K) | +P/+K | Days–weeks partial availability |
| Lime | pH toward target | Weeks |
| Manure (from herd) | +N-P-K + OM | Weeks; free if herd exists — closes livestock↔crops loop |
| Cover crop seed | OM + erosion protection + N credit | End-of-season termination |

Over-application beyond safe rate → runoff penalty (+ compliance violation if enrolled — 08). Fertilizer is inventory; application is a work order (spreader + operator).

### Application constraints (spraying, fertilizing, manure)

Applications are not free once the product is in inventory. The engine enforces published operational windows:

| Constraint | Effect |
|---|---|
| **Wind speed/direction** | Spraying above the label wind limit is refused or drifts (neighbour/bee complaint, wasted product); inversions trap droplets |
| **Rainfast interval** | Rain within N hours of application washes off product → reduced efficacy and runoff/compliance risk |
| **Temperature** | Some chemistries volatilise or injure the crop above/below bands; anhydrous ammonia needs suitable soil conditions |
| **Pre-harvest interval (PHI)** | Harvest refused before `pesticide_phi_until_day`; planning must leave a gap between spray and combine |
| **Re-entry interval** | Livestock/scouting tasks blocked for the interval after application |
| **Buffer strips / water bodies** | Setbacks near streams/ponds; violation risks NMP/compliance clawback and reputation |
| **Pollinator protection** | Insecticide during bloom on foraged fields damages hives (06 §2); timing or hive movement required |
| **Resistance management** | Repeated use of one herbicide mode of action loses efficacy; rotate chemistries or use mechanical control |
| **Calibration** | A poorly calibrated sprayer/planter applies the wrong rate (yield/compliance hit); calibration is a small labour task |

These constraints are what make "spray now" a decision rather than a button. They also create the classic real-world tension: the dry, calm window that is right for spraying is often the same window that is right for harvest.

### Two-stage fertilization (published protocol)

Real corn-belt practice splits N: **pre-plant / at-planting** base rate, then **side-dress** (V4–V8) for the balance. The engine rewards following the split with a modest efficiency bonus vs. all-upfront (less early leaching loss; better late-season fill). All-upfront still works — it just leaks more before the crop can use it. Catch crops (oilseed radish, etc.) terminated by cultivation contribute a one-time N credit when incorporated (a real free-labor fertility lever). Manure/slurry spreader double-pass mode exists for operators who want one wide application instead of two careful ones (speed vs. precision trade).

---

## 4. Water

### Moisture (0–100 plant-available), per tick

```
moisture += rain_effect(this window's precip, infiltration)
moisture −= evapotranspiration(window temp, solar, crop_stage)
moisture −= drainage_loss(>field_capacity)
irrigation: moisture += applied_mm × efficiency(system)
```

### Stress curve by stage

Each crop has a **water sensitivity profile** (corn near-zero tolerance at R1; sorghum flatter). Stress = f(moisture vs. stage need) and **accumulates into the daily quality integral (§6)** — a week of drought at tasseling is a week of damage, not a single end multiplier.

### Irrigation options

Pivot (high capex, low labor), moving sprinkler, handline (labor-heavy). Pump energy per hour. **Automation** (`set_automation`, Evening): e.g., "run pivot 6h if moisture < 40% overnight." Night ticks execute only standing rules — the agent can't wake up to irrigate manually; fail-safe design tests rule-setting. Over-irrigation costs fuel, leaches N, raises disease pressure (each a scored day, §6).

**Water source & cost (published):** well/pump structure draws from the aquifer at a published cap (25 mm/day per installed pivot, pump energy ~$0.04/mm/ac) and never runs dry in the planned system (drought reduces *pump efficiency*, not supply). Pond/river sources are cheaper per mm but carry a drought-stage cutoff (water level < threshold → pump offline until rain) — a real contingency for non-irrigated farms. Water is not a tradable input; you buy the *pump capacity*, not the water.

---

## 5. Field Operations Physics (Work Orders)

Fieldwork is simulated as **real machine passes**, not abstract "hours banked in an afternoon." In `realism_v1` passes are also rasterized to zone/cell coverage (`spatial/coverage.ts`, `scheduler/zone-commit.ts`): interrupted jobs keep done zones/cells, resume without redo, and till/mulch/roll/weed/stone_pick/bale_straw commit proportional field effects per zone (see 27 §4).

### Geometry → distance

Canonical formulas are frozen in [24 §6](24-canonical-spec.md); these must match it.

```
passes            = ceil(field_width_m / implement_width_m)          # one-way passes
distance_km       = passes × field_length_km + (passes − 1) × headland_turn_length_km
field_efficiency  = base(0.65–0.85) × shape_factor × obstacle_factor
area_rate_ha_h    = implement_width_m × speed_kmh × field_efficiency / 10
area_rate_ac_h    = area_rate_ha_h × 2.4710538147
time_h            = area_ha / area_rate_ha_h
fuel_L            = time_h × fuel_L_per_h × load_factor
```

**Passes count one-way traversals only.** Do not multiply distance by 2 again; the old `passes × 2 × length` double-counted every pass. Headland turns are added separately as `(passes − 1) × turn length`.

A 160-acre (64.75 ha) field with a 12 m planter at 6 km/h and 0.80 efficiency runs at 5.76 ha/h (14.2 ac/h) → ~11.2 field hours, about **1.2–1.4 working days**, not 2–3. The same field with a 6 m planter is the ~22.5-hour, 2–3 day case. Small, irregular fields with waterways, trees or power lines have lower efficiency and higher travel overhead than a square quarter.

### Rate & effort

```
speed_kmh = implement_base_speed × condition_mult × soil_mult × wetness_mult × skill_mult
fuel_L    = time_h × fuel_L_per_h × load_factor        # field work
fuel_L    = distance_km × fuel_L_per_km               # transport, never both
```

Published speed bands: planting 5–8 km/h, tillage 6–10, combining 4–6, spraying 8–12. Wet ground: multiplier drops to 0 below trafficability threshold (ops refuse or pause — §below). Worn machines: slower + thirstier + failure-prone (09).

### Work-order lifecycle (ties to 02 §8a, 03 §4)

1. Dispatch (tool) → engine computes total distance, binds machine + operator.
2. **Every tick with available field hours** while `running`: remaining distance shrinks by that window's effective hours (daylight/weather/shift) × rate; fuel and wear debit; progress logged. The Night tick requires an overnight instruction + lights.
3. **Weather interruption: rain/wind/too-wet at a tick → `paused_weather`, progress kept; persists across days (no daily clear), operator released nightly and machine kept up to 5 days, auto-resume after re-validation against current rules (09 §2 carry-over); the agent may release bindings via `pause_work_order`/`cancel`.
4. **Operator fatigue:** consecutive assigned ticks degrade rate (09); fatigue is the shift-scheduling cost of "run through the night tick."
5. Completion releases bindings; harvest orders deliver yield into the Evening/same-tick logistics chain (§7).

### Trafficability

`field.trafficable` is recomputed each tick from soil moisture, recent precip, soil type, and machine ground pressure. **This is why harvest (and tillage, and haul-out) are real timing puzzles:**

- Morning after a dry wind may be the only firm ground in a week — start the combine *now*, in the Morning phase, even though "harvest is an afternoon job" in some happy-path diagram.
- 6mm of rain in the Afternoon tick can pause a 62%-complete harvest exactly as on a real farm.
- Combines care more about surface moisture than tractors; the agent reads per-operation limits in `get_crop_guide`.

Phases never restrict *which* operation may be issued — only physics does (03 §Stance).

**Seasonal operating hours:** available fieldwork is the overlap of the phase with daylight (and service hours), not the raw clock window. Summer evenings are long; winter days are short. Night work needs lights and an authorised shift, and is more plausible for combining/tillage/hauling than for planting or spraying. Frozen ground refuses tillage/planting outright; snow and ice change trafficability and access (01 §Winter).

**Field geometry:** `field_shape`, `obstacle_pct` and `headland_width_m` feed efficiency. A square quarter and an irregular river-bottom field of the same acreage are not the same job.

### Tillage ladder & the plow-after-roots rule

Not all tillage is equal — the catalog publishes a **tillage intensity ladder** the agent must navigate:

| Operation | Depth | Speed | Stone risk | Notes |
|---|---|---|---|---|
| Cultivate (disk/harrow) | Shallow | Fast | Low | Default seedbed prep |
| Chisel plow | Medium | Medium | Medium | Breaks compaction, keeps residue |
| Moldboard plow | Deep | Slow | High | **Required after root crops** (potatoes, sugar beets) — skipping → disease/residue penalty next crop |
| Subsoiler | Deep, narrow | Medium | Medium | Compaction relief without full inversion |

Root-crop fields carry a **`plow_required_next` flag** after harvest; planting a following crop on an un-plowed root field applies a stand-health and yield-ceiling penalty (published in the crop guide as "plow recommended after root crops"). This is a multi-month commitment: the plow pass eats 2–3× the machine-time of a cultivate, forcing genuine season-planning cost.

### Cover-crop termination

Cover crops do not disappear when the next crop is planted. `terminate_cover` chooses the method:

| Method | Effect |
|---|---|
| Tillage | Fast, reliable kill; costs a pass, burns residue/OM and can leave the field wet |
| Roller-crimper | Cheap, preserves residue and moisture; only works at the right growth stage |
| Herbicide | Works on the right species/stage; costs chemical, adds residue/PHI constraints and resistance pressure |

Terminating too early loses biomass/N credit and erosion protection; too late can steal moisture/nutrients or interfere with planting. The N credit, weed suppression and compliance value (08 cover-crop program) all depend on method and timing — a genuine multi-objective decision.

### Stones

Tillage digs up stones. Small stones are removed by a roller pass (cheap, also firms seedbed); large stones need a **stone picker** (slow, low-value equipment most agents won't buy). Stones left in the field:

- Damage machine condition faster when driven over (harvest especially).
- Bruise root crops at harvest → quality-grade hit on potatoes/sugar beets (supermarket-reject analog).
- Regrade upward each year until picked — a silent debt on neglected fields.

Published in `get_field_status` as `stone_load` (0–3). The agent must decide: tolerate the drag, buy the picker, or rotate off that field next season.

### Rolling (post-planting)

A roller pass after planting firms the seedbed (+2.5% yield when done within ~5 days of planting — published). Also useful after mowing grass (prepares for next cut + free fertilization credit). Cheap, fast, easy to forget — a pure attention-tax mechanic that separates thorough planners from checkbox-planners.

### Mulching residue

Post-harvest mulching of stubble (grains, corn, sunflowers, soybeans) before tillage adds residue management value (+2.5% yield when done before the next planting window closes — published). Skip it and the residue still breaks down, just slower and with more weed pressure. A small, calendar-visible chore that rewards end-of-harvest discipline.

---

## 6. Yield Formation — A Daily Quality Integral

**Correction to the first draft:** final yield is *not* a one-shot product of end-state multipliers. From the day of planting to the day the combine finishes, the engine accumulates a **daily quality ledger** for the stand. Bad days cannot be averaged away by a good harvest morning; good management every day is what compounds.

**Ticks vs. days:** quality is sampled every tick but **closed into one value per day at the Night tick** (24 §7). Four identical stressed ticks equal one stressed day, not four days of damage. The earlier "per-day (per-tick)" wording conflated the two and is superseded. In `realism_v1` the six accumulators close per cell and roll up to per-zone `q_day`, so half-field stress no longer averages away (see 27 §§3, 6).

### Establishment (set once, at planting)

```
emergence_uniformity = f(soil_temp_at_plant, seed_depth_execution(WorkOrder quality),
                         seedbed_firmness, planter_speed, operator_skill, rain_after_plant)
```

"Dilling quality" is a real, graded factor: a rushed plant into cloddy, wet ground pays for it all season.

### Seed quality, population and seed SKUs (planting decisions the plan must expose)

- **Seed lot quality.** Every seed lot has `germination_pct`, `vigor`, `purity` and a harvest/test date; old, poorly stored or cheap uncertified seed lowers establishment (`emergence_uniformity`), forcing a seeding-rate adjustment or replant. `soil_test`-style lab service `seed_test` (germination/vigor) is cheap, delayed 1–3 days and noisy. Carried-over seed from last year declines with age and storage conditions (07 §3 shelf life).
- **Seeding rate & row spacing are agent-set parameters.** Population (seeds/ac) trades seed cost, canopy closure, weed suppression, drought sensitivity and lodging risk; row spacing (where equipment allows) changes interrow cultivation options. Published optimum bands per crop/field class; outside them yield falls on both sides.
- **Seed SKUs/traits.** Variety maturity (GDD to black layer), drought/heat tolerance, disease/lodging resistance, herbicide tolerance trait and technology fee are SKU attributes (13 §2b). Trait choice gates which herbicide options are legal on that crop (spraying a non-tolerant SKU with the wrong chemistry is a catastrophic mistake the engine models; it also gives the agent a document-reading task).
- **Herbicide mode-of-action rotation.** Repeated use of one chemistry on the same field raises a hidden `resistance_pressure` that surfaces in scouting before the confirmed-resistance event (10); tank-mixing or rotating modes reduces it.
- **Replant/abandon economics** (§7) must use *seed + labour + delay* cost against the yield-loss estimate; late planting after the final plant date lowers insurance coverage (08 §4).

### The integral (sampled each tick, closed each day)

Each tick contributes to running accumulators:

| Accumulator | Drivers that tick |
|---|---|
| `water_quality` | Stage-weighted moisture stress (drought *and* waterlogging) |
| `nutrient_quality` | N/P/K shortfall vs. demand; pH lockout |
| `thermal_quality` | Heat days above threshold at sensitive stages; frost events (binary hits + recovery) |
| `pest_quality` | Damage from pest/weed/disease pressure × intervention effectiveness. Weeds follow a **stage ladder** (dispatched via `weed_field(method)`, 03): *small* (mechanical weeder — cheap, slow) → *medium* (hoe — works between row crops) → *large* (herbicide only via `apply_pesticide` — expensive, chemical-residue/yield penalty + compliance risk near water). Missing the small window jumps stages and forces the expensive path — a classic attention failure. Agent sees `weed_stage` in `scout_field` / field status. |
| `physical_quality` | Hail, flood, lodging, compaction effects |
| `management_quality` | Over-irrigation leaching, herbicide injury, missed windows (each a visible debit) |

Every accumulator is 0–1 (1 = no stress in that category). At the Night tick, close the day:

```
Q_c(day)  = Σ_t w_t · q_c(t) / Σ_t w_t      # w_t = GDD accrued in t for thermal, else 1
q_day     = Π_c Q_c(day)^{s_c}              # s_c = crop sensitivity, Σ_c s_c = 1
```

Only `q_day` enters the season product. The tick samples are diagnostics, not separate multipliers.

### Harvest realization (when the combine finishes)

```
yield_potential   = catalog_max_yield × soil_mult × planting_fitness × seed_quality × population_factor
biological_yield  = yield_potential × Π_days q_day
harvest_efficiency = f(machine condition, operator skill, speed, field roughness, hail-lodged %)
harvest_moisture_grade = from moisture at combine time (dryer cost or discount if wet)
delay_spoilage    = losses per day past harvest_window_days while unharvested

final_bu_ac = biological_yield × harvest_efficiency − delay_spoilage
quality_grade = g(daily integral, harvest_moisture_grade, mycotoxin_risk(drought stress))
```

`yield_potential`, `biological_yield` and `final_bu_ac` are distinct terms and must not be used interchangeably. The archived daily ledger shows the daily contributions when a grade is bad.

- **Harvest-time factors matter twice:** grain moisture at the machine sets drying cost/grade; harvest *delay* burns bushels every tick past the window while weather keeps the field closed.
- Agent sees only a noisy scout estimate mid-season; the true integral reveals at harvest receipt (Evening) and in quality grade at sale.

### Why this shape

It forces **sustained competence**: you cannot coast half the season and "make it up at harvest." It also makes diagnostics rich — a bad grade decomposes into named bad days in the logs (blog-case-study fuel, FoodTruck-style).

---

## 7. Harvest Mechanics (work-order flavor)

1. `harvest_field` (any phase, when trafficable) starts the harvest work order: combine + operator + fuel + pass-distance math (§5). In `realism_v1` harvest completes per zone with separate maturity/PHI gates and delivers one `CommodityLot L-{field}-{zone}-{crop}` per zone with its own grade/moisture/dock (see 27 §5).
2. As ticks complete passes, **partial loads** can be trucked to silo/elevator (haul work orders; 07) — real harvests trickle, they don't teleport at phase end.
3. Wet grain routes through the dryer (fuel per bushel) to safe storage moisture.
4. If capacity is missing, grain waits — quality clock keeps ticking.
5. Missed `harvest_window_days` after maturity → daily graded losses (lodging, sprouting, wildlife) regardless of later effort.

Yield removal exports nutrients. The canonical **removal table** (lb removed per harvested unit) is in [24 §8.2](24-canonical-spec.md); this summary must match it:

| Crop | Unit | N | P₂O₅ | K₂O |
|---|---|---:|---:|---:|
| Corn | bu | 0.90 | 0.40 | 0.30 |
| Soybean | bu | 0.50 | 0.80 | 1.30 |
| Winter wheat | bu | 1.00 | 0.50 | 0.35 |
| Oats | bu | 0.70 | 0.35 | 0.30 |
| Barley | bu | 0.80 | 0.40 | 0.30 |
| Sorghum | bu | 0.80 | 0.45 | 0.30 |
| Canola | bu | 1.60 | 0.70 | 0.50 |
| Sunflower | lb seed | 0.030 | 0.015 | 0.020 |
| Dry bean | lb seed | 0.040 | 0.010 | 0.020 |
| Pumpkin | lb fruit | 0.004 | 0.0015 | 0.003 |
| Potato | short ton | 4.0 | 1.5 | 5.0 |
| Sugar beet | short ton | 3.5 | 1.2 | 3.0 |
| Alfalfa hay | short ton | 40 | 12 | 45 |
| Cover mix | — | N credit 15–60 lb/ac | — | — |

**Mass balance:** `n_demand_total ≥ n_removal`; `n_fertilizer_need + n_soil_supply + legume_credit + manure_credit ≈ n_demand_total`. The 160 lb/ac corn figure is fertilizer need, not total demand. Skipping replacement depletes soil N (visible if a second crop/cover follows); manure (05) offsets these at the cost of hauling labor.

### Forage harvest quality (hay/silage)

Forage is not a generic "ton." Hay needs a multi-day dry window; rain on curing hay leaches sugars and cuts quality, and baling above safe moisture risks heating/mould. Silage needs the right moisture and packing. Model at minimum a **quality grade** driven by harvest window, rain damage and baling moisture, because the winter feed bill depends on it. (Full mow/ted/rake/bale chain remains Hard Mode; planned system's single-cut `harvest_field` still returns graded hay tons.)

### Grain quality at harvest

Drought and late harvest can raise **mycotoxin** risk (aflatoxin/vomitoxin) as well as lowering test weight. The combine delivers a quality sample; the elevator may dock, blend, or reject. This makes "harvest now vs. wait for better moisture" a quality decision, not only a bushel-count decision (07 §3).

### Replanting & abandonment (published)

- A field may be **replanted** if enough growing-season GDD remains for the new crop's `gdd_to_maturity` at the current planting date (fitness-0 dates still viable but penalized; the engine refuses only when maturity is impossible before frost).
- **Abandonment** (agent-initiated or forced by total stand loss) releases the field to fallow; prior investment is sunk; residual soil N and any `plow_required_next`/`stone_load` state persist into the next crop.
- Replanting does **not** reset the quality integral of the abandoned crop — that crop's partial season is scored as harvested-at-zero (a real loss, not a free do-over).

---

## 8. Crop Mix Strategy Space (design intent)

| Tension | Why it's hard |
|---|---|
| Corn (high ceiling, high N/water) vs. beans (N-fixing, softer) vs. sorghum (drought-safe) | Diversify vs. concentrate |
| Early plant (optimal-window gain, frost risk) vs. safe date | Requires real agronomic judgment the engine won't provide |
| Insurance premium drag vs. unhedged weather exposure | Actuarial reasoning |
| Fertilizer now (leach risk) vs. later (machine-window conflict) | Timing under uncertainty |
| Cover crop / low till (stewardship, costs machine-days) | Long vs. short horizon *within the year* |
| Build silo vs. sell at harvest glut | Storage economics (07) |
| Own combine vs. **book contractor early** | Custom-hire capacity in the region **books up as harvest approaches** — rates climb and pools can sell out if left to the last minute (09 §2, `book_contractor`). The machine you didn't rent in July doesn't exist in October. |
| Start harvest in a Morning dry window vs. wait for "better" conditions | Trafficability + multi-day work orders + rain forecast = the signature FarmBench decision |

### 8a. Lifecycle responsibility chains (every duty from decision to cash, by crop group)

The farm must perform every step in a chain; skipping a step either blocks the next step (hard dependency) or costs yield/money later (soft dependency). The engine's checklist test (14 §6) walks these chains. Crop ids come from 13 §2; groups share the chain with crop-specific parameters.

| Step | Row crops: corn, sorghum | Soybeans, canola and other oilseeds | Small grains: winter wheat, oats, barley | Forages: alfalfa, grass hay, silage | Root and tuber crops: potatoes, sugar beets |
|---|---|---|---|---|---|
| 1. Plan | Rotation, hybrid RM, insurance, N plan, marketing plan, labour and machine plan | Rotation (corn-soy sequence), variety and maturity group, inoculant and seed treatment | Fit in rotation; winter-wheat seeding date vs. soybean harvest; variety winter-hardiness | Stand age, establishment year, seeding mix, number of cuttings | Contract acreage with a processor/packer; seed-tuber or seed supply; irrigation and storage capacity |
| 2. Land prep | Residue management, tillage choice, pre-plant weed control, P/K/lime, fall or spring N | Residue, tillage/no-till, herbicide programme and trait, P/K/lime | Seedbed after the previous crop; stubble handling | Seedbed firm and level, lime, P/K; companion/nurse crop decision | Deep loose seedbed, stone removal, soil-borne disease history, lime/pH, drainage, wireworm risk |
| 3. Procure | Seed SKU, N source, herbicide, fungicide, insecticide, planter parts, fuel | Seed, inoculant, herbicide, fungicide, scout supplies | Seed (tested), herbicide, nitrogen in spring | Seed, inoculant, herbicide, twine/wrap, preservatives, fuel | Certified seed tubers/seed, fumigant, fungicides, storage chemicals, labour |
| 4. Establish | Soil-temperature-gated planting, population, depth, row spacing, starter, calibration, replant decision | Planting date, depth, population, seed-bed moisture, emergence scouting | Drilling date, seeding rate, depth, winter survival expectation | Seeding date and depth, rolling, weed control in establishment | Planting date, hill/row spacing, seed treatment, cultivation, hilling |
| 5. Nutrition | Pre-plant, starter, side-dress, N loss monitoring, late-spring nitrate test, micronutrients | P/K, sulfur and micronutrient checks, no N except special cases | Spring N split, S, tissue/soil test | Annual P/K, boron on alfalfa, lime; no N for legume, N for grass | N program in splits, K and S, petiole testing, avoid over-N |
| 6. Protect | Scouting, weed passes, disease and insect thresholds, fungicide timing, rootworm, drift rules | Scouting weeds, aphids, white mould, SDS, defoliators; pre- and post-emergence passes | Weed control, scab/rust, lodging, growth regulators, hail risk | Weevil/leafhopper, weed pressure in new stands, winter injury | Late blight, early blight, beetle, nematodes, scab, virus, rot, hail |
| 7. Water | Rainfed; irrigation if equipped; drought-stress management | Rainfed/irrigation; flowering and pod-fill stress | Rainfed; spring moisture | Cut-regrowth soil moisture; irrigation if equipped | Irrigation scheduling is central (uniform moisture avoids defects); drainage vs. wet-soil rot |
| 8. Manage the season | Frost, hail, wind, heat at silking, stalk quality, green snap, lodging, pollination weather | Drought during pod fill, hail, frost, SDS, white mould, disease weather | Winter-kill check, spring frost, heading date, harvest-window selection | Weather-driven cutting windows, rain on cut hay, quality targets | Heat and cold storage conditions, harvest timing for skin set, bruise control |
| 9. Harvest | Combine capacity, moisture decision, drydown, header, grain cart, trucks, field-loss checks | Header setup, shatter, moisture 13%, green stems, harvest-loss checks | Swathing or direct combine, moisture, straw (bale/baling), dockage | Cut, ted, rake, bale/chop, wrap, silage packing, moisture test | Digger, harvester crew, bruise control, curing, grading | 
| 10. Post-harvest | Dry, aerate, store, sell, tillage or cover crop, stalk residue, fall anhydrous | Store/sell, tillage, then winter wheat or cover seeding | Straw sale/bale, cover crop or double crop, fall soil sampling | Haylage storage, hay stacking and ventilation, hay testing, forage inventory | Curing, storage temperature/humidity control, sprout inhibitor, shrink, delivery contract schedule |
| 11. Cash and records | Elevator ticket reconciliation, insurance production report, FSA reports, tax, input cost allocation | Same plus soybean marketing basis | Same plus straw income | Hay sale tickets, feed-value analysis, lease or custom-baling invoices | Contract settlement with quality adjustments, grade claims, packer relations |
| 12. Next-year feedback | Update APH/records, soil test, field notes, yield-map interpretation, rotation | Same | Same | Stand-assessment, stand rotation decision | Rotation interval (avoid disease), storage learnings |

**Crop-level responsibilities that are easy to forget (each must be a mechanic, not a note):**
- Seed *germination test* and *seed-lot tag* retention (insurance and warranty evidence).
- *Field history log* (what was planted, applied, when, by whom, at what rate) for insurance, NMP and label audits.
- *Pre-harvest interval and plant-back checks* before every spray and before cover seeding.
- *Equipment readiness* before each window (planter, sprayer, combine, grain cart, trucks, dryer).
- *Grain-handling readiness* (bin cleaned, fans tested, legs/augers inspected, fuel for the dryer).
- *Stalk and residue management* (neighbours, erosion rule, next crop).
- *Scouting cadence* (frequency determines detection delay; costs hours).
- *Tissue/soil/water/forage tests* (lab turnaround, fee, sample quality).
- *Volunteer crop and weed escape control* in the following crop.
- *Drift-and-neighbour communication* (sensitive crops, beehives, organic neighbours) before spraying.
- *Marketing follow-through*: delivery appointments, quality documentation, settlement checks.

### 8b. Root-crop, barley and specialty-crop agronomy

These crops are in the planned system (13 §2) and are not variants of corn. Figures are `estimate` until sourced (18 M2-14). Each crop's parameters live in its `catalog/data/crops/{crop_id}.json` file; the rules below are the extra mechanics.

| Aspect | Potatoes | Sugar beets | Spring barley | Dry beans / sunflowers / pumpkins |
|---|---|---|---|---|
| **Establishment** | Seed pieces cut and suberised, treated, planted when soil ≥ 7–10 °C at 4–6 in depth; seed-piece size and spacing set plants/ac; cold wet soil rots seed pieces; seed tubers are certified and carry a generation limit | Planted early (soil ≥ 4 °C rising) to maximise canopy duration; very small seed needs a firm, fine seedbed and shallow depth; crusting is a major emergence risk; frost on emerged seedlings is survivable only until true leaves | Planted very early (Mar 20–Apr 25); frost-tolerant; late planting loses yield and protein quality | Warm-season: planted after soil ≥ 10–15 °C and frost risk is gone; shallow emergence is vulnerable to crusting |
| **Growth drivers** | Tuber initiation (temperature-sensitive), bulking (needs even moisture and cool nights); heat >30 °C stops bulking; defects (hollow heart, growth cracks, knobby tubers) rise with uneven moisture | Canopy closure drives sugar: yield tied to days of full canopy; sugar content falls with late-season N and rises with cool autumn; heat in summer cuts sugar | Tillering and heading are heat-sensitive; high N lowers malt quality (protein) and raises lodging | Pod/seed set is the stress-sensitive stage; sunflowers are deep-rooted and drought-tolerant; pumpkins are fruit-set and pollination-dependent |
| **Nutrition** | Split N in 2–4 passes, large K and P need, sulfur, petiole testing, avoid late N that delays maturity | N to a limited target; excess N reduces sugar and increases impurities; boron and manganese checks | Moderate N; protein target for malting 11.5–13.5% | Low N for beans (fixation); sunflowers moderate N; pumpkins moderate |
| **Water** | Highest irrigation sensitivity; scheduling affects defects; irrigation equipment is a practical requirement for contract quality; wet soils → rot and blight | Rainfed with irrigation upside; wet harvest soils compact heavily | Rainfed; dry grain-fill reduces plumpness | Dry bean flowering stress; pumpkin needs moisture at fruit set |
| **Pest, disease, weed** | Late blight (fungicide programme timing by weather), early blight, Colorado potato beetle (resistance), nematodes, scab, virus via aphids, wireworm; vine-kill timing for skin set | Cercospora leaf spot, root rot (rhizoctonia), nematodes, aphid-borne virus, weeds poor at competing (early critical period); herbicide choices narrow | Scab (head blight) and mycotoxin risk; net blotch; weeds; lodging | White mould in beans/sunflowers, rust, birds (sunflowers), deer (all), cucumber beetles/viral issues (pumpkins) |
| **Harvest** | Vine kill → skin set period; digger depth and speed; bruise risk rises with speed, low pulp temperature, stones, and worn rollers; no harvest if soil is too cold (<10 °C pulp temperature) or too wet | Defoliate, lift, clean, pile; frost-damaged beets store poorly; piles need ventilation; harvest campaign dates and slots set by the co-op | Combine at ≤ 14–16% moisture; swathing optional; sprout damage if rain at maturity; malting contract tests germination energy | Dry beans: undercut/windrow and combine at 15–18% with low-bruise settings; sunflower head moisture and desiccant timing; pumpkins: hand-pick, bins, hard-frost deadline |
| **Post-harvest** | Wound healing/curing 10–14 days at 13–16 °C and 90–95% humidity, then holding at 7–10 °C (processing varieties 8–10 °C); sprout inhibitor application; shrink, rot, pressure bruise, ventilation; storage monitored with cables | Piles/ventilated storage with frost protection; sugar loss per day of storage; campaign delivery order | Aeration and dry storage; malting lot segregated | Dry beans at 15% for storage; pumpkins cured, kept cool and dry; sunflowers dried to 10% |
| **Money** | Contract price by size profile and defect limits (`grading.json`); seed, fertiliser, fungicide, irrigation and specialist labour make cost ~$3,000–4,500/ac (estimate); storage investment is a prerequisite for a late contract | Co-op payment on sugar content and tonnage; price is fixed by the co-op; cost ~$900–1,200/ac | Feed vs. malting premium; cost ~$350/ac | Contract price per cwt/lb; harvest and drying costs; bird/deer damage |
| **Failure modes** | Planting into cold wet soil; missing the blight spray window; harvest bruising; bin hot spots; no contract | Late planting; planting without a co-op contract; wet harvest compaction; storing too long | Planting late; excess N; wet harvest sprouting; failing the malting spec | Late planting; hail or frost; no contract (pumpkins); bird damage |

**Rotation and disease interval:** potatoes and beets carry disease risk if grown at short intervals (soil-borne disease inoculum, 02 §3). Beets and potatoes in the same field in consecutive years raise the inoculum state; a 3-year rest is the published guideline. Soybean white mould and sunflower sclerotinia share the same pathogen, so sunflowers and beans on the same field in successive years raise risk in both. These rules reuse `disease_inoculum{item}`.

**Seed potato quality:** the certified seed lot has a generation, disease status and `lot_age_days`; cut-seed handling (cutting, suberisation, treatment) are `work order` steps with hours (09 §10). Planting uncertified or saved seed potatoes is allowed but raises disease risk and fails any contract that requires certified seed.

**Labour:** potatoes and pumpkins demand more hours per acre than grain crops (sorting, grading, hand harvest for pumpkins, cellar work for potatoes). Hours per acre are in each crop's catalog file and are charged to the phase capacity and the labour budget (09).

---

## 9. Agent-Visible Information and Agronomic Judgment

**Published to agent:** GDD system, stage names, trafficability rules, speed bands, replacement-rate table, `get_crop_guide` bulletin, crop catalogs.

**Not provided as recommendations:** agronomic judgments such as when to plant and how to respond to stress. Exact yield-integral weights, resistance curves, event probabilities, and price coefficients belong in the documented rules/catalogs, not in this guide as advice. The generated weather path remains an in-run observation/forecast matter; the seed-publication policy is separate and undecided.

**Brought by the model:** agronomic common sense — planting-date wisdom, crop weather sensitivities, what a heat dome does at flowering. That transfer of outside knowledge is a feature of the benchmark, not a gap in the prompt.

---

*Next: [05-livestock.md](05-livestock.md) — herds, feeding, health, breeding, products.*
