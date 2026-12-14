# 09 — Labor & Machinery

**Scope of this doc:** human and mechanical capacity — the bottlenecks that convert cash decisions into *time*: hiring, skill, dispatch within phases, machine wear, breakdowns, and repair. This is the subsystem that punishes vague instructions ("take care of the fields") because **work only happens if a specific operator on a specific machine was assigned to a specific field with enough hours.**

---

## 1. Labor Market

| Property | current design (provisional) |
|---|---|
| Candidate pool | 12–16 candidates, refreshed **weekly** (seeded roster with names, skills, wages, reliability) |
| Hiring cap | Up to 6 concurrent (open Q — farms feel bigger than food trucks) |
| Employment types | **Salaried season** (contract N days, guaranteed daily wage) · **Day labor** (posted daily, wage fluctuates with regional demand events) · **Contractor services** (custom operators — own machine, per-hour fee; for hire when fleet too small) |
| Skills (1–10) | `machinery` (ops speed/quality), `field` (agronomy tasks, scouting), `livestock` (feeding/vet-assist/product), `logistics` (trucking, hauling) |
| Reliability | 0.6–0.98: no-show probability per assigned day; reports at Morning |
| Wages | **Daily bands (published):** unskilled $18–25/day, semi-skilled $28–40, skilled $45–65, specialist (vet-tech/machinery) $70–100. Season-end crunch windows add +25–40% to new hires (seeded). Wage-bid mechanic (`hire_worker(wage?)`) lets the agent over-ask to secure scarce candidates. |
| Payroll burden | Employer taxes/workers' comp/benefits add ~15–25% on top of wage (published); the true labour cost is not the headline wage |
| Hours & rest | Daily hour caps; mandatory rest after a night shift; overtime premium beyond the cap; fatigue raises injury/no-show risk. A worker cannot be assigned every tick forever. |
| Certification | Sprayer applicator licence, CDL/truck qualification, equipment-specific training. `certify_worker` gates certain tasks. |
| Firing | Severance = 1 day wage; seasonal contracts break early → reputation hit (harder hires next refresh — `reputation` coupling) |
| Resignation | Workers quit if wages go unpaid, are worked past caps without overtime pay, or are persistently assigned hazardous work; a quitting worker leaves at the next Morning and lowers labour-pool standing (08 §6) |
| Fatigue | >6 consecutive heavy days → output multiplier drops + wage demand rises next contract |

**Quality ladder:** top-skill workers appear rarely and are poached quickly (if the agent waits, the pool's best are gone — weekly refresh means *deliberate* HR timing). Open question: let agents post a wage *offer* above asking to secure candidates (bid mechanic à la FoodTruck's wage setting) — **include for the planned system**: `hire_worker(wage?)` allows over-ask.

**Schedule control:** `set_worker_schedule` (03 §4) sets a hired worker's upcoming Morning/Afternoon/Evening shifts, weekly rest days, and dated leave using an explicit schedule payload and effective day. The engine rejects schedules exceeding shift, weekly-hour, overtime, or mandatory-rest limits. It cannot remove a worker from an active work-order binding; conflicting future bookings must be reassigned before the schedule takes effect. Last-minute changes can reduce satisfaction as described in §11.2.

### The owner-operator is a worker too

The agent is the farm manager; the farm also has a physical owner, modelled as a built-in worker `W-owner` with these properties:

- **Labour is unpriced** (no wage entry): owners on small farms work for less than minimum wage or nothing when that is what the farm needs to survive. Owner hours never appear as a labour cost in the P&L.
- **Willing to absorb extreme load:** a much higher daily-hour cap and overtime tolerance than hired workers — but not infinite. Fatigue, error-rate and accident risk still accumulate with sustained long days and night work; they just accumulate more slowly and the owner does not refuse or resign.
- **Assumed fit and able-bodied for the whole run:** no owner death, retirement or frailty events in the planned system. (Injury is still possible like any worker on an accident roll, with the same lost-days consequences — the farm's key person is its single point of failure.)
- **Skill:** 6–7 in every category, reliability 1.0.
- **Contrast with hired workers:** hired labour treats the farm as an ordinary job. Workers refuse sustained overtime unless paid premium, expect days off, quit if wages go unpaid or conditions are persistently bad, and can simply leave for another farm — the agent cannot burn them out to save the operation.

This makes the early cash-poor game coherent: the owner can drive the combine themselves, but then is not available to haul, feed or scout. It also makes hiring a genuine trade-off — hired hours cost cash, owner hours cost fatigue and opportunity.

**Safety incidents.** Fatigue, night work, untrained operators and worn machinery feed a small seeded injury/near-miss hazard (lost worker-days, workers'-comp claim, insurance premium impact). Rarely severe; present so that "run everyone 18 hours" has a priced downside.

### Seasonal labor demand

Planting (Apr–May) and harvest (Sep–Oct) windows need *surge* capacity; the model must hire ahead — pools tighten during crunch (seeded supply curve). Winter idle hires bleed cash: the seasonal headcount game is half the labor test.

---

## 2. Dispatch Model (how work actually happens)

Work is issued as **explicit bindings** in any interactive phase (03-agent-protocol stance) — not pre-assigned to phase "types." Two tools cover the space:

```
assign_task(worker, task, target, duration)                  → one-off non-machine task
start <field op tool>(machine, operator, field, ...)         → creates a multi-day WorkOrder
```

### WorkOrder mechanics (physics, not abstraction)

Per 01-game-loop §Multi-Day and 04-agronomy §5:

1. **Geometry:** `passes = ceil(field_width_m / implement_width_m)`; `distance_km = passes × field_length_km + (passes − 1) × headland_turn_km`. Passes are one-way; do not double the distance. A 160-acre field with a 12 m planter is ~11 field hours (about 1.2–1.4 days), not 2–3 days; the 6 m planter is the 2–3 day case.
2. **Rate:** `area_rate_ha_h = width_m × speed_kmh × field_efficiency / 10`; `area_rate_ac_h = area_rate_ha_h × 2.4710538147`, scaled by machine condition, soil, wetness, operator skill. Published speed bands (planting 5–8 km/h, combining 4–6 km/h). The missing `/10` and `2.471` in the earlier formula were dimensional errors (24 §6).
3. **Progress by available field hours:** remaining distance shrinks each Morning/Afternoon/Evening tick while conditions and daylight hold; the Night tick only advances an order if an overnight standing instruction, lights and an operator shift are in place. Fuel and wear debit ∝ distance × effort.
4. **Binding:** machine **and** operator are committed until complete, weather-paused, or cancelled — they cannot be reassigned meanwhile. This is how labor contention across planting/harvest/livestock becomes real.
5. **Weather pause:** rain/too-wet at a tick → `paused_weather`; progress kept; resume rules below.
6. **Fatigue:** consecutive assigned ticks degrade the rate multiplier and raise wage pressure (§1) — the cost of "run it through the night tick."
7. **No implicit defaults:** untargeted machines/workers idle each tick = wasted capacity (the cost of vague plans).
8. **Phase budget:** non-work-order chores (feeding, scouting, loading, hauling, refuelling, husbandry) reserve spare crew/truck hours; over-budget work queues or rolls to the next tick (01 §Phase Action Budget). The agent sees the queue via `get_action_capacity`.

### The instruction-precision & scheduling test

A model that says "spray everything" must issue *per-field* calls with product + machine + operator — the schema forces enumeration. Round budget (10/phase) forces **prioritization under capacity limits**, and multi-day work orders force **forward scheduling**: the combine bound to Field 1's harvest isn't available for Field 2's haul-out next Tuesday unless the first order finished. Batching multiple calls per round helps only if sequencing is sensible (FoodTruck's "hyperactive" models wasted rounds on noise; here they also burn machine-days on thrash).

### Weather-pause resume policy and queue priority

Paused orders must not turn into a re-issue chore. The rule is deterministic and published:

1. **Auto-resume is the default.** A `paused_weather` order resumes by itself at the first tick where its own trafficability and weather conditions pass **and** its bound machine and operator are free. No agent call is needed. The agent keeps `pause_work_order` / `cancel` for the cases where it wants a different outcome, and `paused_operator` (agent-paused) orders never auto-resume.
2. **Conditions are per order.** A rain band does not resume everything at once: each field has its own soil-moisture and drainage state (04 §5), so well-drained fields clear before poorly drained ones. The briefing lists the predicted clear tick per paused order (a noisy estimate from the forecast).
3. **Contention order.** When more orders are eligible than machines, operators or hours allow, the engine ranks them by (a) the agent's explicit `priority` field on the order (integer, default 0; set at creation or via `reorder_work_order`), then (b) the order's creation tick (oldest first), then (c) order id. This is the only tie-break; there is no hidden preference for crop type or value.
4. **A weather pause does not free the machine.** The machine stays committed to the paused order (operators are released nightly; see carry-over below). To redeploy the machine to a field that is ready, the agent must pause or cancel the first order. This is the intended decision: a combine bound to a still-wet field sits idle while a dry field waits.
5. **Standing resume gates.** An order may carry a `resume_conditions` object limited to the fixed set `{min_soil_temp, max_soil_moisture, wind_below, no_rain_next_ticks}` (published). This is not the conditional-start order system left outside the planned system (14 decision 34): it only gates an order that already exists and holds its machine.
6. **Telemetry.** Resumes, idle-while-paused hours and priority overrides are logged (11 diagnostics), so micromanagement and neglected pauses are both visible.

**Carry-over across ticks and days (no daily cache clear, no zombies).**
- A paused order is persistent state, not a per-day plan. Nothing is cleared at the start of planning; the Morning briefing lists every paused order with its progress, days paused, bound machine and predicted clear tick.
- **Resume is processed by the engine at tick resolution**, before the agent's round for that phase and after weather is known. An order can therefore restart in the Night tick only if the overnight rules in §2 rule 3 allow it, otherwise at the next Morning tick.
- **Operator binding is per shift.** At the end of each day the operator is released from a paused order (people go home). At resume the engine re-assigns the same operator if free and certified, else the next free certified crew member by seniority; if none is free the order stays `paused_weather` with a `NO_OPERATOR` notice. **Machine binding persists** (it stays in the field) for up to 5 paused days; after that the order becomes `stale`, the machine is released, and resume requires a compatible free machine.
- **Re-validation before every resume.** The engine re-checks the order against current rules: agronomic window (04), label/PHI/REI (04 §6), programme deadlines, final planting date, soil temperature, remaining crop state. If the window has closed the order is auto-cancelled with `WEATHER_WINDOW_CLOSED`, the sunk cost is booked, and the briefing says why. If the work is no longer valid (e.g., the crop was already harvested by another order) it is cancelled with `UNKNOWN_ID`-style notice. A paused order therefore cannot execute stale instructions.
- **Hard cap:** an order paused for more than 21 days is auto-cancelled. An agent-paused order (`paused_operator`) is never auto-resumed but is also subject to the 21-day cap and to re-validation if the agent resumes it.

### Custom-hire contractor market (combine scarcity)

If the agent's own combine dies — or it never owned one — the fallback is `book_contractor` (custom-hire crew). This is a **seasonal scarcity market**, not a magic price list:

- The region has a finite pool of contractor combine capacity (seeded), counted in **crew-days per week**.
- As the regional harvest window approaches, **NPC farms book it up** — `capacity_remaining_pct` falls and `quoted_rate_per_ac` rises (demand curve, seeded per run).
- The rate follows a published function of remaining capacity, `rate = base × (1 + k × (1 − remaining)^p)`, with a **ceiling at a published multiple of base (provisional 2.5×)**. The ceiling does not expand when capacity is gone.
- At **0% remaining capacity**, `book_contractor` returns `CONTRACTOR_UNAVAILABLE` with the next week that has capacity. No price, bribe or prepayment changes this. Cash cannot create crews that do not exist.
- Booking early locks a rate for a window (with a cancellation penalty if unused); an already confirmed booking is honoured except in the contractor-breakdown event (10 §4), which delays the crew by days.
- The regional demand curve is **published as an index** (`regional_harvest_progress`, `contractor_booked_pct` per service) every Morning, with noise on future weeks only. A model that watches it can forecast the crunch; one that ignores it meets the cliff.
- Consequences are the ordinary physical ones: the crop stays standing (field loss, lodging, snow and price effects from 04 §7), the farm buys a used combine (13 §4 lead times) or leases one (03 tool 57), or it harvests with a smaller machine over more days. There is no forced "manual harvest" fallback.
- Other contractor services (spraying, tile, hauling, baling, trucking) use the same capacity model with their own seasonal curves.

This is the machinery analog of the grain carry trade: actuarial timing under uncertainty, with a cliff.

---

## 3. Machinery Fleet

### planned fleet catalog (see 13 for details)

| Class | Roles | Notes |
|---|---|---|
| Utility tractor | Light ops, implements carrier | Cheap, always useful |
| Row-crop tractor (large) | Tillage, planting, spraying, harvest haul | Power tiers gate implement compatibility |
| Combine | Harvest all grain | Primary bottleneck machine; no combine = no corn harvest (contractor fallback: scarcity + rate risk §2) |
| Planter/seeder | Planting | Working width → pass-distance math |
| Sprayer | Chemical application | Booms differ; calibration wear |
| Trucks (2) | Haul grain/feed/animals | Pairs with logistics (07) |
| Balers/hay equipment | Forage & cover-crop management | Needed if hay/straw strategy |
| Implements | Attached to tractors, own condition + width class | Worn implement = slower + lower uniformity |
| Specialty tillage (subsoiler, roller, mulcher, stone picker) | Compaction relief, seedbed firming, residue, stone removal | Low-capex, high-attention-cost tools whose use is documented in the crop guide |
| Root-crop chain (potato planter, potato harvester, beet defoliator + lifter) | Specialist planting and harvest for potatoes and sugar beets | Expensive, slow, single-purpose, long lead time; custom hire is the usual alternative for small acreage (13 §4) |
| Headers (grain, corn) | Combine attachments | Separate assets; wrong header blocks the work order (`IMPLEMENT_INCOMPATIBLE`) |

### Starting shed: the canonical used fleet is frozen in [24 §4.3](24-canonical-spec.md) — utility and row-crop tractors, planter, combine with grain and corn headers, grain truck, sprayer, chisel plow and field cultivator, all at condition 55–65. It is enough for the 40-acre home place and creates the first large capital decision: repair vs. upgrade vs. contractor booking ahead of harvest. No baler, TMR mixer, parlor or irrigation pivot is included; those are deliberate purchases.

### Acquisition, leasing & disposal

Capital allocation is only real if machines can change hands:

- `buy_equipment` — new (lead time 2–6 weeks for large/specialist) or used (discounted, pre-worn condition); cash, financing or trade-in.
- `lease_equipment` — starting fee + recurring fee; the pressure valve when the harvest window is close and cash is tight.
- `sell_equipment` — depreciation schedule × condition; trade-in reduces the next purchase.
- **Implements and headers are separate assets.** A combine without the right header cannot harvest the crop; a tractor without the implement cannot start the work order. `configure_machine` attaches/changes them, and switching at the field edge costs time.

Fleet planners should also compare **own vs. custom-hire** honestly: ownership carries depreciation, insurance, maintenance, storage, and a machine that sits idle most of the year; custom hire carries scarcity and rate risk (09 §2). Neither should dominate every seed.

---

## 4. Wear, Maintenance & Breakdowns

### Wear accrual (hours-based for field work, matching 24 §6)

```
wear_hours = time_h × wear_factor(operation, soil, machine_tier)
condition −= wear_per_hour(machine_tier) × wear_hours

fuel_used  = time_h × fuel_L_per_h(tier, wear, load)      # field work
fuel_used  = distance_km × fuel_L_per_km                  # transport only
```

Do not charge both `L/h` and `L/km` for the same work. The earlier distance-only form is superseded; it remains valid only for road transport.

Condition bands (published):
- **100–70:** normal
- **70–40:** slower (−10–20% speed), fuel up, minor-failure probability begins
- **40–20:** major-failure risk each operating tick (visible warning at 40 → deadline feel)
- **<20:** likely inoperable soon; `out_of_service` on roll

### Maintenance

- `schedule_maintenance(machine_id, when)` (Evening-preferred) → executes at the **Night tick**: cost = parts + service fee, condition restored toward cap, service-due (km/hours) reset.
- **Contractor cancellation penalty (published):** 25% of quoted fee if a booked window is unused; partial use refunded pro-rata by acres actually harvested.
- Schedule basis: **wear/distance intervals (published): every 500 km or 100 engine-hours, whichever first.** Parts cost ≈ 2% of machine value per service; service fee $120; express (same-day) +50% cost, −1 day downtime. Service during a critical window conflicts with work time (maintenance the night before harvest = day lost? — trade: schedule *between* windows).
- **Mechanic capacity, parts and distance:** repairs are not instant even when the agent has cash. A dealer/mechanic may be booked during harvest, and a major part may have a 1–5 day lead time (seeded supplier/event state). `repair_equipment` returns a realistic `ready_tick`, not just a cost. Keeping a small parts inventory and a workshop is a real risk-management choice.
- **Breakdown** (when risk rolls): machine `out_of_service` for **1–2 days (minor) or 3–7 days (major)**; unscheduled repair costs express fee (+50%) + longer downtime (parts availability seeded by supplier events). Risk roll per operating tick when condition < 40: probability ≈ (40 − condition)/40 × 0.02 per tick, rising to 0.08/tick below condition 20. During a breakdown:
  - Standing work orders stall (progress frozen, bindings held or released per policy) → planting/harvest windows slip (04: irreversibility).
  - Fallbacks: second machine, contractor custom-hire (§2 scarcity). Hand harvest is only a small-scale specialty option for crops/areas that explicitly allow it; it is never a general grain-harvest fallback (see 03/13).

### The causal chain this is built to create

> skip service in July → combine condition 34 → Day 201 breakdown mid-harvest (work order stalled at 40%) → 4-day repair + wet weather closes the window → 18% of corn harvested late (integral + grade loss) → operating line due (08) unfunded → credit downgrade → feed supplier COD (05) → herd starving...

Multi-system chains from *one forgotten Evening booking* — exactly the delayed-cause diagnosis the benchmark wants models (and blog posts) to surface.

---

## 5. Structures & Construction (labor adjacent)

`construct_structure(type, location)` builds over multiple days as a worker-bound work order (same binding discipline). Structures (02-world-state §8): silo, dryer, workshop (repair speed+cap), well/pump upgrades, greenhouse, cold storage, fence. Opportunity cost: construction labor vs. field labor *during the same windows*.

---

## 6. Energy & Inputs Common to Both

- **Fuel:** diesel in tank inventory; pumps at yard/elevator. Machine-hour burn draws tank; empty tank = no field ops (the "forgot to order diesel" intra-day dependency from the original concept). Fuel price ticker + shock events (07). **Yard tank capacity: 2,000 L; delivery standard = next-Morning (order in Evening); delivery fee $0.15/L; elevator pump available at cost + $0.20/L premium.** Field burn converts from published L/hr (13) at operating speed: L/km ≈ L/hr ÷ speed_kph.
- **Electricity:** structures (dryer, cooler, pumps, barn fans/heaters, waterers) draw from grid at $0.12/kWh, posted Nightly (small but nonzero; blackout event (10) can spoil cooling-dependent products or freeze livestock water).
- **Refuelling:** machines have their own tank; `refuel_machine` draws from the yard tank or elevator pump. A machine that runs dry stops work even if the farm has diesel in the yard. Field refuelling needs a truck/pump and costs time. Winter diesel gelling is a cold-weather failure mode.
- **Transport:** moving a machine between distant parcels (`move_machine`) is a travel work order — time, fuel, and possibly a wide-load permit. The `location` field is not cosmetic.
- **Grain tank:** a combine stops when its tank fills; `unload_combine` with a truck/grain cart is part of the harvest system, not a footnote (07 §4).

---

## 7. Skill & XP Progression

Workers gain XP on assigned tasks → slow skill growth + wage re-negotiation pressure at contract renewal (mirrors FoodTruck's level-up). Reliability can improve slightly with tenure. Gives multi-month retention value (contrast: turnover = retraining + hiring-market timing).

---

## 8. Legal, Safety and Operating Constraints

These are the rules and hazards that real farm work operates under. They are modelled as published constraints and priced risks, not as flavour text.

### Safety hazards

| Hazard | Trigger factors | Consequence |
|---|---|---|
| PTO/belt entanglement | Un-shielded or worn driveline, working on running machinery, fatigue | Severe injury; weeks lost; permanent skill loss; liability claim |
| Grain-bin engulfment / confined-space | Entering bin with a crusted or bridged grain; single-person entry; no lock-out; no rescue plan | Life-threatening; large permanent loss for the farm |
| Tractor rollover / road collision | Steep slope, loader up, night transport, slow-moving vehicle without marking, fatigue | Injury; machine loss; liability |
| Chemical exposure | Missing PPE or REI breach, wind drift | Illness; days lost; Worker Protection Standard violation |
| Livestock handling | Aggressive animals, calving, poor facilities, lone worker | Injury (a leading farm injury class) |
| Heat illness / cold stress | Long hours in heat (a hot August harvest), winter feeding in blizzards | Productivity loss; incident if no breaks, water, shade |
| Fatigue incidents | Hours over the cap, night shifts, no rest | Higher accident rate and error rate (09 §1) |
| Fire | Dry chaff buildup, hot bearings, welding sparks, dust | Machine or crop loss (10 §4) |

Safety mitigation is a visible set of decisions: training/briefing (per-task safety briefing costs a worker-hour), PPE stock, lock-out/tag-out and guards on machines (maintenance), second-person rule for bins and confined spaces, first-aid/extinguisher inventory, shorter shifts, and emergency-plan documents. Each lowers hazard probability and each has a time or money cost. The owner-operator is a single point of failure: an owner injury at the wrong date is the largest risk to a one-person operation (§1).

### Legal and regulatory constraints

| Area | Constraint |
|---|---|
| Pesticide applicator | Restricted-use products require a certified applicator; private-applicator certification is a document and renewal deadline; a hired worker needs a licensed supervisor or own certification |
| Worker Protection Standard | REI signage, PPE, training, decontamination supplies for workers; violations are inspection findings |
| Employment | Minimum wage and overtime rules for hired workers, with agricultural exemptions where applicable (published `policy` flags), workers' compensation, I-9/work-authorisation, record keeping; child-labour limits (not used) |
| Road use | Seasonal weight restrictions on county roads and bridges in spring thaw (about Days 10–60 in the calendar), posted bridge limits that block loaded combines/tandem grain carts/triaxle trucks; implement width over 8.5 ft needs a permit or escort, SMV signage, daylight hours; field-to-field moves count as travel time and must respect these |
| CDL / farm exemption | Farm drivers are exempt from CDL inside a state distance limit (published); beyond it or for commercial hauling a CDL driver is required; hired haulage is the alternative |
| Fuel | Dyed off-road diesel for farm use; use in on-road licensed vehicles is a fine; fuel tank spill and secondary-containment rules for storage over a threshold |
| Water | Well and drainage permits; discharge rules; setback from streams; irrigation allocations where applicable |
| Manure and livestock | Manure application plans, setbacks, winter-application bans on frozen/snow-covered ground, phosphorus index, animal-unit thresholds for permits, mortality disposal rules, odour and neighbour complaints, animal-welfare and movement rules during quarantine events |
| Pesticide records | Application records kept for a minimum period (product, rate, date, field, applicator); inspection can request them |
| Transport of animals/food | Movement and traceability records, withdrawal periods before slaughter or milk shipment (05), food-safety audit requirements for buyers (GAP-style) in specific channels |
| Zoning, neighbours and nuisance | Dust, noise, night work and odour complaints from non-farm neighbours; complaint count affects reputation and, in extremes, a restriction notice |
| Environmental programmes | Conservation-compliance (tillage and wetland rules) as a condition for programme payments (08 §5) |

Each constraint appears as a document in `read_document`, a tool error code (`REGULATORY_BLOCK`, `LICENSE_REQUIRED`, `ROAD_RESTRICTED`) with the rule reference, and, where applicable, an inspection event with a seeded date.

### Machine settings, calibration and consumables

| Item | Effect |
|---|---|
| Planter/drill calibration | Wrong seed-meter or down-force setting changes seeding rate and spacing (population error and uneven emergence); check at season start |
| Sprayer calibration | Nozzle wear, pressure and boom height change the applied rate and drift; an uncalibrated sprayer under- or over-applies product (yield loss, resistance pressure, waste, label violation) |
| Combine settings | Cylinder speed, concave clearance, fan, sieve and ground speed trade grain loss against cracked grain and capacity; settings change with crop and moisture; a worker's skill modifies how well they are set |
| Tyre pressure and ballast | Compaction vs. traction and fuel use; wrong ballast raises slip and fuel burn |
| GPS guidance/autosteer | Subscription and receiver; reduces overlap and operator fatigue (typically 5–10% less overlap), an RTK correction signal can fail or be unavailable |
| Fluids, filters, grease and winterisation | Scheduled by hours; neglect raises breakdown hazard; freezing damage if the machine is not winterised in a cold-snap event |
| Parts and dealer service | Parts lead times (stocked vs. order, peak-season delays); dealer service queue in harvest; own repair skill vs. paid mechanic; a repair that needs parts not on hand idles the machine for days |
| Software/electronics | Faults, firmware, subscription lapse; an irrelevant hardware dependency cuts availability for a day or more |

`calibrate_equipment(machine_id, kind)` (03 §4) consumes worker-hours and removes the calibration debit; `get_equipment_status` (with `detail=true`) surfaces condition, parts needs and settings state.

### Seasonal rhythm of a real farm year (calendar checkpoints)

To make explicit that most real farming risk is calendar risk, these dated events are fixed in the engine calendar and surface in the briefing: Mar 1 lease year turnover and first rent installment; Mar 15 crop insurance sales closing; Mar 31 property tax and spring thaw end; Apr 15 first estimated tax; Apr 20–May 10 prime corn planting window; May 31 corn final planting date; Jun 15 soybean final planting date; Jun 15 estimated tax; Jul 15 acreage report and FSA enrolment deadline; Sept 1 lease notice date and insurance premium billing; Sept 15 estimated tax; Sept 30 property tax; late Sept–Nov harvest and drying; Oct 1 second rent installment; Oct fall tillage/anhydrous window opens when soil temperature falls below 10 °C; Dec 1 forage/rainfall-index insurance sales closing; Dec 31 tax year-end; Jan 15 final estimated tax; Jan 30 livestock/bee disaster-programme applications; Feb winter feed, equipment repair and seed ordering; Feb 28 lease year ends. Seeds and inputs ordered in winter reduce price; tile and construction contractors are cheaper in off-season.

---

## 9. Intended Diagnostic Patterns

| Failure | Signal in logs |
|---|---|
| Vague planner | Low machine utilization %, unassigned worker-days |
| Over-hirer | Wage burn peaks vs. throughput (FoodTruck's "bled out from overstaffing") |
| Maintenance denier | Condition curve → breakdown timeline correlating with harvest loss |
| No bottleneck foresight | Contractor fees paid at crunch prices for combine hours |
| Diesel forgetter | Zero-operation days despite standing crop need |
| Overhead denier | Rising deferred-upkeep debt, then fence escapes, bin hot spots, failed inspections, lowered lease and insurance outcomes |
| Hero scheduler | Field hours booked at 100% of nominal capacity with no overhead reserve; hours silently diverted; late work orders |

---

## 10. Overhead Work, Odd Jobs and Farmstead Upkeep

Real farms lose 15–30% of available hours to work that is not planting, spraying or harvesting: greasing, fixing, hauling, paperwork, parts runs, mowing, and waiting. These hours are why paper schedules fail. The benchmark represents them explicitly so an agent cannot assume that every labour-hour is field time.

### 10.1 Upkeep ledger (mechanic)

The world state holds an **upkeep ledger** (`upkeep_items[]`, 02 §3): recurring or triggered jobs, each with a `kind`, `target` (asset, field, herd or farm), `due_window`, `hours`, `materials_cost`, `skill/certification` (if any), `consequence_if_deferred`, and a `debt_points` value.

1. **Generation.** Items are generated from the asset list by the rules in `upkeep.json`: per machine (service intervals, daily greasing during heavy use), per bin and building, per fence length, per animal head, per field (ditches, culverts, field entrances), per farm (admin, bookkeeping, mail, errands). Weather and events add triggered items (storm debris, snow removal, thaw-washed lanes).
2. **Reserve.** A published **overhead reserve** (hours/day) is deducted from each worker's phase capacity before work orders are scheduled; reserve rises with asset count, livestock, and season (harvest and calving). `get_upkeep` shows the reserve and itemised due items. Agents can ignore the reserve only by deferring items.
3. **Deferral.** Any upkeep item may be deferred (default) or done by `assign_task(kind="upkeep", item_id)` or a contractor/service (`book_contractor` for some kinds). Deferred items accrue **deferred-upkeep debt** by category (machinery, structures, land, fences, records, livestock, admin). Debt is visible and converts into events and penalties: a probability uplift on breakdowns/escapes/fires/inspection failures, an asset-valuation haircut, a landlord-standing effect, and (for admin items) late fees or lost documents.
4. **Detectability.** Many consequences have a *lagged* appearance. Debt is shown as a coarse level (low/medium/high) per category, with a noisy detail view from an inspection tool or vet/mechanic visit.
5. **Peak effects.** The reserve is highest when the agent has the least spare hours (planting, harvest, calving), and deferring in peak is the common, plausible failure.

### 10.2 Catalogue of odd jobs (each is a data row in `upkeep.json`)

| Category | Jobs | Typical consequence of neglect |
|---|---|---|
| **Machinery daily/periodic** | Grease points, oil/hydraulic/coolant checks, air and fuel filters, belts and chains, tyre pressure/ballast, battery maintenance, knife/sickle/disc sharpening, cutting-edge replacement, washing and cab cleaning, winterising/de-winterising, fuel filter water drain, trailer lights and brakes, hitch pins and safety chains, hydraulic leak checks | Breakdown probability uplift; wear acceleration; failed road inspection; fire risk (dirt and chaff build-up on combines) |
| **Grain system** | Bin cleaning before harvest, sweep and sanitation, fan/duct inspection, auger and leg inspection, moisture-meter calibration, scale calibration, roof leak check, rodent bait stations, bin-top safety rails, probe/cable testing | Insects and mold start in dirty bins; wet-grain loss; failed grain-buyer inspection |
| **Land and field edges** | Ditch and fence-row mowing, noxious-weed control on non-crop areas (a legal duty), brush and tree removal, culvert and tile intake cleaning, field-entrance grading and gravel, lane repair after rain, erosion gully repair, stone and debris removal, windbreak maintenance, snow-fence setup, field-edge wildlife damage repair | Weed seed spread to neighbours (complaint, fine), road washouts, tile blockage, delayed field access |
| **Roads and yard** | Gravel the lane, grade the farmyard, plow snow, salt, bridge/culvert checks, mud management for trucks, dust control, signage | Missed deliveries, stuck trucks, accident liability |
| **Buildings and utilities** | Roof and gutter repair, door/hinge and latch repair, barn ventilation service, wiring and breaker inspections, extinguisher check, generator test run, well-pump and pressure-tank service, water-line freeze protection, propane tank inspection, fuel tank containment check, pest and bird proofing | Fire/outage/freeze events, insurance claim denial, animal escapes |
| **Livestock chores** (beyond rations) | Fence walks and repairs, water-tank cleaning, tank heater setup, mineral feeder refill, bedding, manure scraping and stacking, hoof trimming, ear-tag/ID records, parasite-control rounds, gate and chute maintenance, mortality disposal, wildlife and predator control, visitor biosecurity logs | Escapes, welfare scoring, regulation traps (05 §4) |
| **Bees** | Equipment repair, frame cleaning, wax rendering, hive-box assembly in winter, moving equipment, swarm calls, queen-excluder checks | Colony loss, delayed supers, lost honey crop |
| **Admin and records** | Bookkeeping reconcile, receipts and scale tickets filing, bank/online banking, supplier orders, quotes, insurance and programme paperwork, licence renewals, labour paperwork (payroll tax, work eligibility, workers' compensation), tax-prep documents, record backups, bills | Late fees, missing evidence for claims, failed audits, lost grants |
| **Errands and logistics** | Parts runs (2–4 h round trip), fuel and propane deliveries, seed/chem pickup, vet-supply pickup, elevator waits, moving machines between fields (move time), trips to the FSA/insurance office, hauling water to remote fields, dead-battery recovery | Hours lost from the field; delays that move planting dates |
| **People and household** | Family illness, school and childcare, meal runs to the field, funerals and community events, spouse and child labour limits, hospital visits | Owner-hours reductions at random but scheduled-ahead moments (notice appears when planned) |
| **Training and compliance** | Pesticide-applicator recertification, first-aid and grain-rescue training, tractor safety, farm safety days, annual meetings (co-op, drainage district, landlords) | Licence lapse blocks tasks; safety hazard rates rise |
| **Seasonal set-up and tear-down** | Spring: de-winterise, check tile outlets, calibrate planter, clean seed tenders; summer: fly control, fan checks, bale hauling; fall: combine prep, dryer test, bin readiness, fuel storage fill, fall fence repair, water-line shutdown; winter: shop overhaul, inventory, planning | Missing set-up compounds into peak-season failures |

### 10.3 Acceptance and tests
- **Reserve accounting test:** for random farms, scheduled field hours + overhead hours never exceed total worker hours; a deferral increases available field hours now and increases expected cost later.
- **Debt conversion test:** with identical weather, the deferred-all strategy has strictly higher breakdown, escape and inspection-failure rates than the do-all strategy over 200 seeds; the do-all strategy has a lower field-hour supply in peak.
- **Dominance guard:** neither "never defer" nor "always defer" may win in all scenario families; the best strategy defers low-value items at peak and recovers them in slack periods.
- **Detectability test:** debt levels at "high" are visible; every consequence event cites the neglected item class in its audit trail (so agents can learn).

---

## 11. Owner Wellbeing, Hired-Labour Management and Seasonal Crews

### 11.1 Owner fatigue and stress (the owner is not a machine)

Owner labour is unpriced (§1) but is not free. Owner state includes `fatigue`, `sleep_debt`, `stress`, and `health`:
- **Fatigue and sleep debt** rise with hours over a published sustainable load (≈ 10 h/day over a week), night work and consecutive days without rest; they reduce speed, raise error rate (wrong rate, wrong field, missed step: a "slip" check on each work order) and raise injury probability (§8). A rest day or reduced hours clears them slowly.
- **Stress** rises with financial distress (credit demand, unpaid bills), crop disasters and livestock losses; it affects the same slip rate and the owner's willingness to accept long peaks. It is published in coarse bands to the agent (the agent sees a "status" line, not the true number).
- **Health events:** illness and injury are seeded; a minor illness costs 1–3 phases, a major one weeks. Time off, sick cover (a hired worker, a neighbour's help via custom hire) and health insurance matter (08 §4).
- **Consequence for the agent:** a plan that schedules the owner at 100% of the daily cap through a six-week peak is allowed but sees more slips and injuries. The reserve (§10) plus a rest-day rule protects against the "hero schedule" failure.
- **Not modelled:** psychological detail beyond these state variables; the aim is a priced downside to overwork, not a clinical model.

### 11.2 Hired-labour management beyond hiring

| Topic | Rule |
|---|---|
| **Onboarding and training** | New hires start at lower speed and higher slip rate for a published ramp (days); training and certification (50e) shorten it. Safety briefing before first machine use is a requirement (§8) |
| **Scheduling and time off** | Weekly rest day, holidays, and request-for-leave events; unfair or last-minute changes lower job satisfaction (a counterparty score) |
| **Pay and benefits** | Wage, overtime, bonus (`pay_bonus` as a hire-option field), housing (a farm structure can be allocated), meals, fuel/phone allowances; unpaid or late wages lower the labour-pool standing and cause quitting |
| **Performance and discipline** | Slip and damage rates are recorded per worker; the agent may coach (training), reassign or end the contract (50b). A fired worker does not leave a reference effect beyond the labour-pool standing |
| **Retention in peak** | Workers receive offers from neighbours at peak; a retention bonus or a wage raise is a priced decision; poaching events appear in 10 §4 |
| **Paperwork** | Work authorisation, payroll deductions, tax deposits (quarterly), year-end forms; late deposits are penalised (08 §6 filings) |
| **Reliability** | No-shows, late arrivals, vehicle problems, family emergencies; reliability stat per worker; unreliable workers are cheaper |
| **Training in the off-season** | Winter sessions (pesticide licence, CDL, grain-rescue, first-aid) are cheaper and conflict less (§8, §10) |

### 11.3 Seasonal and specialised crews

- **Detasseling/roguing crews** (seed-production contracts, 07 §3): a large seasonal labour demand in a narrow window, hired through a labour contractor with a per-acre price.
- **Harvest crews** (potato, pumpkin, hand-harvest): hired by the day with a published crew size and quality; poor supervision lowers grade; a crew leader is a certified role.
- **Livestock help** at calving and lambing: night-watch shifts as `assign_task` kinds.
- **Contracted trucking and hauling crews:** CDL drivers by the day (§2 custom hire).
- **Skilled trades:** electrician (bins and dryers), mechanic (machine overhaul), plumber (waterers), welder, and tile installer; booked through `book_contractor` with lead times and call-out fees. Using an unqualified worker for electrical or dryer work causes a safety event (§8).

---

## 12. Information Network and Learning (not everything is on the dashboard)

Farmers obtain much of their operational knowledge from other people. This is a legitimate, noisy information layer, kept separate from the engine's published truth (03 §3).

| Source | What it gives | Cost and noise |
|---|---|---|
| **Neighbour and co-op talk ("coffee-shop network")** | Local conditions: who has started planting, local yields from early fields, where the elevator is backed up, whether a custom crew has availability, local land and equipment for sale, price rumours | Free but noisy, may be stale or wrong (a published reliability band), consumes owner time; produces *rumour* items in the briefing with a source tag and confidence |
| **Extension and university bulletins** | Planting-date guidance, pest alerts, variety trials, market outlook | Free; lagged; accuracy published; some bulletins are generic and not field-specific |
| **Agronomist or crop consultant (CCA)** | Field-level recommendations, scouting service, nutrient plan, variable-rate maps | Paid (per acre or visit); accuracy parameter and conflict-of-interest model (a seller of inputs recommends more product) |
| **Veterinarian, nutritionist, hoof trimmer, AI technician** | Herd-level advice, protocols, prescriptions | Paid; vet-client relationship gates prescription feed and some drugs (05 §4) |
| **Lender, accountant, tax preparer, lawyer** | Financial and legal advice, lease review, entity choice | Paid; lawyer review of a lease catches hidden clauses (08 §2) |
| **Equipment dealers and parts counters** | Quotes, lead times, availability | Sales incentive; seasonal promotions |
| **Field days, workshops, trade shows, co-op annual meetings** | Training, certifications, networking, early information on programmes (08 §5), new products, equipment demos | A few seeded events per year with a time cost and a possible fee; certifications and a "knowledge" flag that reduces a published risk (e.g., a resistance management workshop lowers herbicide-resistance build-up) |
| **Market analyst and brokerage** | Marketing advice and signals | Paid; track-record statistics published; hedging advice can be wrong |
| **Weather services** | Forecast products of different horizons | Free vs. paid tiers with different published skill (10) |

**Mechanics.** `attend_event(event_id)` (03) consumes owner hours and optionally money, produces a briefing item or flag, and records attendance in the KB for the agent. `get_advice` (03 tool 16c) takes a `source`; every source has published accuracy and bias. Rumour items are never state changes; they are observations with a tag, so an agent that treats them as facts is measurable (INF challenge class).

---

## 13. Farm Waste, Disposal and Environmental Housekeeping

Compliance obligations that cost time and money and sit underneath safety and neighbour relations. Each is an `upkeep_items` kind (§10) and a regulation row (`regulations.json`).

| Waste or duty | Rule and cost | Failure consequence |
|---|---|---|
| **Pesticide containers and leftovers** | Triple-rinse/pressure-rinse and return or dispose through a collection event (seasonal, scheduled); leftover chemical stored in a locked, labelled, ventilated space; expired chemical disposal fee | Fine; unsafe storage fire/spill event; label violation if an expired product is applied |
| **Spills and rinsate** | Mixing/loading pad or a distance from wells and water bodies (`labels.json`, 09 §8); spill kit; reporting threshold | Contamination event; liability (08 §4 pollution rider); standing hit with the regulator |
| **Used oil, filters, batteries, tyres, scrap metal** | Return to a dealer or recycler; each has a disposal fee or a small refund | Fine on inspection; yard clutter; fire risk |
| **Plastic and twine (silage wrap, seed bags, baler twine)** | Collection or recycling programme; burning is illegal | Fine; neighbour complaint |
| **Dead stock** | Rendering pickup, composting or burial rule with setbacks and depth; timeline of 24–72 hours; biosecurity logging | Disease spread, welfare and regulatory penalties (05 §4) |
| **Manure storage and spills** | Setbacks, storage capacity, freeboard before spring, spill reporting | Fines, fish-kill event, neighbour complaint |
| **Grain-dust and burn rules** | Dust control for bins and dryers; no residue burning where banned | Fire, regulatory notice |
| **Wells and abandoned structures** | Decommission unused wells; cap old tile outlets; keep chemicals away from wellheads; water testing | Contamination, loss of a water source |
| **Noxious weeds and invasive species** | Statutory control on non-crop land (§10), enforceable by notice; cost is mowing/spraying | Notice-to-comply with deadline; fine and contractor cost if ignored |
| **Wildlife and endangered-species rules** | Buffers, nest rules for conservation lands (08 §5 CRP), and depredation permits | Programme clawback; fine |

---

*Next: [10-weather-events.md](10-weather-events.md) — seeded weather, forecasts, and the black-swan catalog.*
