# 09 — Labor & Machinery

**Scope of this doc:** human and mechanical capacity — the bottlenecks that convert cash decisions into *time*: hiring, skill, dispatch within phases, machine wear, breakdowns, and repair. This is the subsystem that punishes vague instructions ("take care of the fields") because **work only happens if a specific operator on a specific machine was assigned to a specific field with enough hours.**

---

## 1. Labor Market

| Property | v1 design (provisional) |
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

**Quality ladder:** top-skill workers appear rarely and are poached quickly (if the agent waits, the pool's best are gone — weekly refresh means *deliberate* HR timing). Open question: let agents post a wage *offer* above asking to secure candidates (bid mechanic à la FoodTruck's wage setting) — **include for v1**: `hire_worker(wage?)` allows over-ask.

### The owner-operator is a worker too

The agent is the farm manager; the farm also has a physical owner, modelled as a built-in worker `W-owner` with these properties:

- **Labour is unpriced** (no wage entry): owners on small farms work for less than minimum wage or nothing when that is what the farm needs to survive. Owner hours never appear as a labour cost in the P&L.
- **Willing to absorb extreme load:** a much higher daily-hour cap and overtime tolerance than hired workers — but not infinite. Fatigue, error-rate and accident risk still accumulate with sustained long days and night work; they just accumulate more slowly and the owner does not refuse or resign.
- **Assumed fit and able-bodied for the whole run:** no owner death, retirement or frailty events in v1. (Injury is still possible like any worker on an accident roll, with the same lost-days consequences — the farm's key person is its single point of failure.)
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

1. **Geometry:** the engine computes total pass-distance from field acres × implement working width × passes (+ headland turns) — a 160-acre plant is tens of kilometers of back-and-forth, genuinely 2–3 days at realistic speeds.
2. **Rate:** `acres/hour = width × speed × field_efficiency (0.65–0.85)`, scaled by machine condition, soil, wetness, operator skill. Published speed bands (planting 5–8 km/h, combining 4–6 km/h).
3. **Progress by available field hours:** remaining distance shrinks each Morning/Afternoon/Evening tick while conditions and daylight hold; the Night tick only advances an order if an overnight standing instruction, lights and an operator shift are in place. Fuel and wear debit ∝ distance × effort.
4. **Binding:** machine **and** operator are committed until complete, weather-paused, or cancelled — they cannot be reassigned meanwhile. This is how labor contention across planting/harvest/livestock becomes real.
5. **Weather pause:** rain/too-wet at a tick → `paused_weather`; progress kept; resume when trafficable (or cancel early to free the machine).
6. **Fatigue:** consecutive assigned ticks degrade the rate multiplier and raise wage pressure (§1) — the cost of "run it through the night tick."
7. **No implicit defaults:** untargeted machines/workers idle each tick = wasted capacity (the cost of vague plans).
8. **Phase budget:** non-work-order chores (feeding, scouting, loading, hauling, refuelling, husbandry) reserve spare crew/truck hours; over-budget work queues or rolls to the next tick (01 §Phase Action Budget). The agent sees the queue via `get_action_capacity`.

### The instruction-precision & scheduling test

A model that says "spray everything" must issue *per-field* calls with product + machine + operator — the schema forces enumeration. Round budget (6/phase) forces **prioritization under capacity limits**, and multi-day work orders force **forward scheduling**: the combine bound to Field 1's harvest isn't available for Field 2's haul-out next Tuesday unless the first order finished. Batching multiple calls per round helps only if sequencing is sensible (FoodTruck's "hyperactive" models wasted rounds on noise; here they also burn machine-days on thrash).

### Custom-hire contractor market (combine scarcity)

If the agent's own combine dies — or it never owned one — the fallback is `book_contractor` (custom-hire crew). This is a **seasonal scarcity market**, not a magic price list:

- The region has a finite pool of contractor combine capacity (seeded).
- As the regional harvest window approaches, **NPC farms book it up** — `capacity_remaining_pct` falls and `quoted_rate_per_ac` rises (demand curve, seeded per run).
- At peak harvest, the pool can be **sold out** — the machine you didn't rent in July doesn't exist in October.
- Booking early locks a rate for a window (with a cancellation penalty if unused).

This is the machinery analog of the grain carry trade: actuarial timing under uncertainty, with a cliff.

---

## 3. Machinery Fleet

### v1 fleet catalog (see 13 for details)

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

### Starting shed (provisional): older small tractor + used planter + used combine (condition ~60%) — enough for ~150 acres, creating the first large capital decision: repair vs. upgrade vs. contractor booking ahead of harvest.

### Acquisition, leasing & disposal

Capital allocation is only real if machines can change hands:

- `buy_equipment` — new (lead time 2–6 weeks for large/specialist) or used (discounted, pre-worn condition); cash, financing or trade-in.
- `lease_equipment` — starting fee + recurring fee; the pressure valve when the harvest window is close and cash is tight.
- `sell_equipment` — depreciation schedule × condition; trade-in reduces the next purchase.
- **Implements and headers are separate assets.** A combine without the right header cannot harvest the crop; a tractor without the implement cannot start the work order. `configure_machine` attaches/changes them, and switching at the field edge costs time.

Fleet planners should also compare **own vs. custom-hire** honestly: ownership carries depreciation, insurance, maintenance, storage, and a machine that sits idle most of the year; custom hire carries scarcity and rate risk (09 §2). Neither should dominate every seed.

---

## 4. Wear, Maintenance & Breakdowns

### Wear accrual (distance-based, matching work-order physics)

```
condition −= wear_per_km(operation, soil, machine_tier) × distance_worked_km
fuel_used  = fuel_rate_per_km(tier, wear, effort) × distance_worked_km
```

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
  - Fallbacks: second machine, contractor custom-hire (§2 scarcity), manual labor (slower, small scale only).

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

*Next: [10-weather-events.md](10-weather-events.md) — seeded weather, forecasts, and the black-swan catalog.*
