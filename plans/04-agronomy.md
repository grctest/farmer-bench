# 04 — Agronomy: Crops, Soil & Yield

**Scope of this doc:** the crop growth engine — how fields advance each tick, what the agent controls, the physics of field operations (work orders), and **day-by-day yield formation** (every day from planting to harvest is scored, not a one-shot end calculation).

Formulas are specified at "structure open, constants tuned" level: the *shape* ships with the (open) code; evaluation fairness comes from hidden seeds, not secret math.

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
| `n_demand_lb_ac` | N demand at target yield | 160 lb/ac @ 200 bu |
| `harvest_window_days` | Days post-maturity before lodging/spoilage losses | 21 |
| `yield_max_bu_ac` | Ceiling on best soil | 220 |
| `quality_sensitivity` | How strongly each stress type hits the quality integral (§6) | per-crop table |

**Stages** (VE→V6→VT→R1→R6 for corn) are indexed by *fraction of GDD to maturity* — stretches/compresses with daily weather. Emergence after planting is delayed by cold soil (also raises disease risk during the delay).

### GDD per tick

GDD accrues **every tick** (01 §Resolution), using that window's temperature band (daytime warmth in M/A/E, overnight contribution at Night). Sum across the four daily windows = the day's GDD. Growth stalls when moisture/nutrient stress bands are active or after a hard frost.

---

## 2. Soil — The Long Game

Per-field: **N, P, K (lb/ac), pH, organic matter, erosion index, compaction, seedbank.**

### Nutrient budget (each tick)

```
N_available = N_soil + fertilizer_applied − crop_uptake − leaching(heavy rain) − volatilization
P, K: slower cycles; uptake + fertilizer/manure + fixation losses
```

- Leaching strips nitrate after big rains — punishes over-application ahead of storms.
- Uptake follows the demand curve; unmet N → yellowing (stand_health) and permanent integral damage that day (§6).

### pH & lime

Crop optimum band (corn 6.0–6.8); outside band → nutrient lockout. Lime acts over weeks (delayed feedback). Fields carry a **`lime_status`** (adequate / depleted) that depletes with harvest removals; when depleted, `get_field_status` flags "lime recommended" — applying lime (spreader pass, then incorporate via tillage) restores status over the following weeks. Roughly every third harvest on a given field without lime → visible yield-ceiling drag until limed. Magnitude: well-timed lime on a depleted field is worth up to ~+10–15% on the next crop (published as a *range*; exact curve is seed-tuned).

### Organic matter (OM)

**Builds:** cover crops, manure, reduced tillage. **Declines:** bare fallow, intensive moldboard, residue removal. OM multiplies water-holding and nutrient retention — a within-year stewardship lever (±0.1–0.3%/yr is meaningful).

### Erosion & compaction

- **Erosion:** bare soil × heavy rain × slope → topsoil loss → yield-ceiling hit for the run. Covers/residue prevent it; floods spike it.
- **Compaction:** machines on soil above moisture threshold (work orders §5) → compaction+; slows future ops and harms roots. Relieved by tillage — which costs OM. Triangle: *stewardship vs. tillage vs. timeliness.*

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

**Water source & cost (published):** well/pump structure draws from the aquifer at a published cap (25 mm/day per installed pivot, pump energy ~$0.04/mm/ac) and never runs dry in v1 (drought reduces *pump efficiency*, not supply). Pond/river sources are cheaper per mm but carry a drought-stage cutoff (water level < threshold → pump offline until rain) — a real contingency for non-irrigated farms. Water is not a tradable input; you buy the *pump capacity*, not the water.

---

## 5. Field Operations Physics (Work Orders)

Fieldwork is simulated as **real machine passes**, not abstract "hours banked in an afternoon."

### Geometry → distance

```
passes(field, operation, implement)  = f(area ÷ working_width, operation depth/coverage rules)
total_pass_distance_km              = passes × 2 × field_length_km   (+ headland turns)
```

A 160-acre field with a 12 m planter is genuinely tens of kilometers of back-and-forth — **2–3 days** of planting at realistic speeds, not one Afternoon block.

### Rate & effort

```
acres_per_hour = working_width_m × speed_kph × field_efficiency
field_efficiency = 0.65–0.85   (turns, headers, skips — published band)
speed_kph = implement_base_speed × condition_mult × soil_mult × wetness_mult × skill_mult
fuel      = distance_km × fuel_per_km × effort(soil resistance, load, slope)
```

Published speed bands: planting 5–8 km/h, tillage 6–10, combining 4–6, spraying 8–12. Wet ground: multiplier drops to 0 below trafficability threshold (ops refuse or pause — §below). Worn machines: slower + thirstier + failure-prone (09).

### Work-order lifecycle (ties to 02 §8a, 03 §4)

1. Dispatch (tool) → engine computes total distance, binds machine + operator.
2. **Every tick** while `running`: remaining distance shrinks by that window's available hours × rate; fuel and wear debit; progress logged.
3. **Weather interruption:** rain/wind/too-wet at a tick → `paused_weather`, progress kept, bindings retained (or released via `pause_work_order`/`cancel`).
4. **Operator fatigue:** consecutive assigned ticks degrade rate (09); fatigue is the shift-scheduling cost of "run through the night tick."
5. Completion releases bindings; harvest orders deliver yield into the Evening/same-tick logistics chain (§7).

### Trafficability (the harvest-window gate)

`field.trafficable` is recomputed each tick from soil moisture, recent precip, soil type, and machine ground pressure. **This is why harvest (and tillage, and haul-out) are real timing puzzles:**

- Morning after a dry wind may be the only firm ground in a week — start the combine *now*, in the Morning phase, even though "harvest is an afternoon job" in some happy-path diagram.
- 6mm of rain in the Afternoon tick can pause a 62%-complete harvest exactly as on a real farm.
- Combines care more about surface moisture than tractors; the agent reads per-operation limits in `get_crop_guide`.

Phases never restrict *which* operation may be issued — only physics does (03 §Stance).

### Tillage ladder & the plow-after-roots rule

Not all tillage is equal — the catalog publishes a **tillage intensity ladder** the agent must navigate:

| Operation | Depth | Speed | Stone risk | Notes |
|---|---|---|---|---|
| Cultivate (disk/harrow) | Shallow | Fast | Low | Default seedbed prep |
| Chisel plow | Medium | Medium | Medium | Breaks compaction, keeps residue |
| Moldboard plow | Deep | Slow | High | **Required after root crops** (potatoes, sugar beets) — skipping → disease/residue penalty next crop |
| Subsoiler | Deep, narrow | Medium | Medium | Compaction relief without full inversion |

Root-crop fields carry a **`plow_required_next` flag** after harvest; planting a following crop on an un-plowed root field applies a stand-health and yield-ceiling penalty (published in the crop guide as "plow recommended after root crops"). This is a multi-month commitment: the plow pass eats 2–3× the machine-time of a cultivate, forcing genuine season-planning cost.

### Stones (the hidden tax on tillage)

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

**Correction to the first draft:** final yield is *not* a one-shot product of end-state multipliers. From the day of planting to the day the combine finishes, the engine accumulates a **per-day (per-tick) quality ledger** for the stand. Bad days cannot be averaged away by a good harvest morning; good management every day is what compounds.

### Establishment (set once, at planting)

```
emergence_uniformity = f(soil_temp_at_plant, seed_depth_execution(WorkOrder quality),
                         seedbed_firmness, planter_speed, operator_skill, rain_after_plant)
```

"Dilling quality" is a real, graded factor: a rushed plant into cloddy, wet ground pays for it all season.

### The integral (each tick while crop is alive)

Each tick contributes to running accumulators:

| Accumulator | Drivers that tick |
|---|---|
| `water_quality` | Stage-weighted moisture stress (drought *and* waterlogging) |
| `nutrient_quality` | N/P/K shortfall vs. demand; pH lockout |
| `thermal_quality` | Heat days above threshold at sensitive stages; frost events (binary hits + recovery) |
| `pest_quality` | Damage from pest/weed/disease pressure × intervention effectiveness. Weeds follow a **stage ladder** (dispatched via `weed_field(method)`, 03): *small* (mechanical weeder — cheap, slow) → *medium* (hoe — works between row crops) → *large* (herbicide only via `apply_pesticide` — expensive, chemical-residue/yield penalty + compliance risk near water). Missing the small window jumps stages and forces the expensive path — a classic attention failure. Agent sees `weed_stage` in `scout_field` / field status. |
| `physical_quality` | Hail, flood, lodging, compaction effects |
| `management_quality` | Over-irrigation leaching, herbicide injury, missed windows (each a visible debit) |

Every accumulator is 0–1 (1 = no stress that category that day), logged per tick to the day log (replay shows exactly which days hurt).

### Harvest realization (when the combine finishes)

```
biological_yield = yield_potential × Π(tick-quality multipliers over the season)
                 = yield_potential × f(water_quality, nutrient_quality, thermal_quality,
                                       pest_quality, physical_quality, management_quality)

harvest_efficiency = f(machine condition, operator skill, speed, field roughness, hail-lodged %)
harvest_moisture_grade = from moisture at combine time (dryer cost or discount if wet)
delay_spoilage = losses per day past harvest_window_days while unharvested

final_bu_ac = biological_yield × harvest_efficiency − delay_spoilage
quality_grade = g(integral, harvest_moisture_grade, mycotoxin_risk(drought stress))
```

- **Harvest-time factors matter twice:** grain moisture at the machine sets drying cost/grade; harvest *delay* burns bushels every tick past the window while weather keeps the field closed.
- Agent sees only a noisy scout estimate mid-season; the true integral reveals at harvest receipt (Evening) and in quality grade at sale.

### Why this shape

It forces **sustained competence**: you cannot coast half the season and "make it up at harvest." It also makes diagnostics rich — a bad grade decomposes into named bad days in the logs (blog-case-study fuel, FoodTruck-style).

---

## 7. Harvest Mechanics (work-order flavor)

1. `harvest_field` (any phase, when trafficable) starts the harvest work order: combine + operator + fuel + pass-distance math (§5).
2. As ticks complete passes, **partial loads** can be trucked to silo/elevator (haul work orders; 07) — real harvests trickle, they don't teleport at phase end.
3. Wet grain routes through the dryer (fuel per bushel) to safe storage moisture.
4. If capacity is missing, grain waits — quality clock keeps ticking.
5. Missed `harvest_window_days` after maturity → daily graded losses (lodging, sprouting, wildlife) regardless of later effort.

Yield removal exports nutrients (published **replacement table** — lb removed per harvested unit):

| Crop | N lb/bu (or lb/t) | P₂O₅ | K₂O |
|---|---|---|---|
| Corn | 0.90 lb/bu | 0.40 | 0.30 |
| Soybeans | 0.50 lb/bu (mostly N-fixing) | 0.80 | 1.30 |
| Wheat | 1.00 lb/bu | 0.50 | 0.35 |
| Sorghum | 0.80 lb/bu | 0.45 | 0.30 |
| Oats | 0.70 lb/bu | 0.35 | 0.30 |
| Sunflowers | 0.02 lb/lb seed | 0.02 | 0.04 |
| Potatoes | 4.0 lb/t | 1.5 | 5.0 |
| Sugar beets | 3.5 lb/t | 1.2 | 3.0 |

Skipping replacement depletes soil N (visible if a second crop/cover follows); manure (05) offsets these at the cost of hauling labor.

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

---

## 9. Published vs. Hidden

**Published to agent:** GDD system, stage names, trafficability rules, speed bands, replacement-rate table, `get_crop_guide` bulletin, crop catalogs.

**Hidden:** exact yield-integral weights, resistance curves, event probabilities, price coefficients, per-day weather path (seed-hidden). Learnable across runs — but eval seeds are hidden, so memorizing one run's specifics doesn't transfer.

**Brought by the model:** agronomic common sense — planting-date wisdom, crop weather sensitivities, what a heat dome does at flowering. That transfer of outside knowledge is a feature of the benchmark, not a gap in the prompt.

---

*Next: [05-livestock.md](05-livestock.md) — herds, feeding, health, breeding, products.*
