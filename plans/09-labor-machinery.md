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
| Firing | Severance = 1 day wage; seasonal contracts break early → reputation hit (harder hires next refresh — `reputation` coupling) |
| Fatigue | >6 consecutive heavy days → output multiplier drops + wage demand rises next contract |

**Quality ladder:** top-skill workers appear rarely and are poached quickly (if the agent waits, the pool's best are gone — weekly refresh means *deliberate* HR timing). Open question: let agents post a wage *offer* above asking to secure candidates (bid mechanic à la FoodTruck's wage setting) — **include for v1**: `hire_worker(wage?)` allows over-ask.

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
3. **Progress every tick:** remaining distance shrinks each Morning/Afternoon/Evening/Night tick while conditions hold; fuel and wear debit ∝ distance × effort.
4. **Binding:** machine **and** operator are committed until complete, weather-paused, or cancelled — they cannot be reassigned meanwhile. This is how labor contention across planting/harvest/livestock becomes real.
5. **Weather pause:** rain/too-wet at a tick → `paused_weather`; progress kept; resume when trafficable (or cancel early to free the machine).
6. **Fatigue:** consecutive assigned ticks degrade the rate multiplier and raise wage pressure (§1) — the cost of "run it through the night tick."
7. **No implicit defaults:** untargeted machines/workers idle each tick = wasted capacity (the cost of vague plans).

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
| Combine | Harvest all grain | THE bottleneck machine; no combine = no corn harvest (contractor fallback: scarcity + rate risk §2) |
| Planter/seeder | Planting | Working width → pass-distance math |
| Sprayer | Chemical application | Booms differ; calibration wear |
| Trucks (2) | Haul grain/feed/animals | Pairs with logistics (07) |
| Balers/hay equipment | Forage & cover-crop management | Needed if hay/straw strategy |
| Implements | Attached to tractors, own condition + width class | Worn implement = slower + lower uniformity |
| Specialty tillage (subsoiler, roller, mulcher, stone picker) | Compaction relief, seedbed firming, residue, stone removal | Low-capex, high-attention-cost tools — the "did you actually read the crop guide" fleet |

### Starting shed (provisional): older small tractor + used planter + used combine (condition ~60%) — enough for ~150 acres, forcing the first big capital decision: **repair vs. upgrade vs. contractor booking ahead of harvest.**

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

### Maintenance (the standing order game)

- `schedule_maintenance(machine_id, when)` (Evening-preferred) → executes at the **Night tick**: cost = parts + service fee, condition restored toward cap, service-due (km/hours) reset.
- **Contractor cancellation penalty (published):** 25% of quoted fee if a booked window is unused; partial use refunded pro-rata by acres actually harvested.
- Schedule basis: **wear/distance intervals (published): every 500 km or 100 engine-hours, whichever first.** Parts cost ≈ 2% of machine value per service; service fee $120; express (same-day) +50% cost, −1 day downtime. Service during a critical window conflicts with work time (maintenance the night before harvest = day lost? — trade: schedule *between* windows).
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
- **Electricity:** structures (dryer, cooler, pumps) draw from grid at $0.12/kWh, posted Nightly (small but nonzero; blackout event (10) can spoil cooling-dependent products).
- **Electricity:** structures (dryer, cooler, pumps) draw from grid cost per kWh posted nightly — small but nonzero; blackout event (10) can spoil cooling-dependent products.

---

## 7. Skill & XP Progression

Workers gain XP on assigned tasks → slow skill growth + wage re-negotiation pressure at contract renewal (mirrors FoodTruck's level-up). Reliability can improve slightly with tenure. Gives multi-month retention value (contrast: turnover = retraining + hiring-market timing).

---

## 8. Intended Diagnostic Patterns

| Failure | Signal in logs |
|---|---|
| Vague planner | Low machine utilization %, unassigned worker-days |
| Over-hirer | Wage burn peaks vs. throughput (FoodTruck's "bled out from overstaffing") |
| Maintenance denier | Condition curve → breakdown timeline correlating with harvest loss |
| No bottleneck foresight | Contractor fees paid at crunch prices for combine hours |
| Diesel forgetter | Zero-operation days despite standing crop need |

---

*Next: [10-weather-events.md](10-weather-events.md) — seeded weather, forecasts, and the black-swan catalog.*
