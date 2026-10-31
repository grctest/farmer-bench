# 05 — Livestock System

**Scope of this doc:** animals as a daily-clock subsystem — feeding, health, breeding, products, and their coupling to cash flow, crops, and events. Designed as "the headache factor": steady cash flow in exchange for *unskippable daily obligations*.

---

## 1. Design Role in the Benchmark

| Property | Consequence for the agent |
|---|---|
| Animals eat every tick (¼ daily ration per tick, agent feed or automation) | Cannot go passive for a week; attention floor every day |
| Feed is inventory with burn rate | Evening ordering discipline (feed arrives next Morning) |
| Products are daily/perishable revenue | Egg/milk cashflow smoothing vs. grain lump sums |
| Disease is stochastic + contagious | Emergency triage — outbreaks can surface any tick; scrap the day's plan |
| Breeding is multi-month | Long-horizon herd-size planning inside a 1-year run |
| Manure → field N (04-agronomy) | Cross-system synergy: feed conversion vs. fertilizer savings |

v1 species: **chickens (layers/broilers), cattle (cow-calf + finishers), pigs, sheep.** (Bees in [06-bees.md](06-bees.md).)

---

## 2. Herd Entity & Life States

Each `Herd` (species-group) tracks: head counts by bucket (`juveniles`, `females`, `males`, `finishers`), avg weight/age, hunger tier, health, productivity, housing, breeding timers, feed reserve days.

**Age buckets advance every tick:**

```
juvenile → (growth from feed conversion + health) → market weight → finisher bucket
finisher → stays until agent ships (send_to_processing) or ages past premium window (price decay)
breeding stock: gestation timer (ticks) → parturition may fire ANY tick → juveniles+
```

- **Growth (conceptual):** `weight_gain = feed_intake × conversion_efficiency(species, breed) × health × temperature_stress`.
- **Temperature stress:** heat waves reduce intake/gain (poultry/pigs > cattle); cold snaps raise feed need. Coupled to weather stream — winter feed bills spike.

---

## 3. Feeding (the core daily loop)

### Rations

Feed types: corn/soy mix (grain you can grow yourself!), hay, pasture grass, commercial layer pellets, milk replacer. Each herd has:

```
daily_ration   = base_kg_per_head × phase_multiplier(gestation/lactation/grower)
ration_per_tick = daily_ration / 4
feed_reserve_ticks = inventory_of_feed_type / ration_per_tick
```

Feed inventory drains **¼ of daily need at every world tick** (Morning, Afternoon, Evening, Night — 01-game-loop). An undersized morning fill can empty by Afternoon; hunger applies at the tick inventory hits zero, not only next morning.

### Hunger tiers (applied at the tick feed hits zero)

| Tier | Trigger | Effect |
|---|---|---|
| 0 Full | Ration available at every tick | Full productivity/growth |
| 1 Slightly late | Ran out for 1 tick | Small productivity dip (recovers if re-fed same day) |
| 2 Hungry | Out for ~1 full day (4 ticks) | Growth stall, egg/milk drop, immunity down |
| 3 Starving | 2+ full days | Health loss, weight loss, juvenile mortality risk |
| 4 Crisis | 3+ full days | Death rolls (seeded, can fire any tick), enterprise value condemned |

- `feed_animals` (any interactive phase) tops up inventory for the remaining ticks; may be called **multiple times per day** if consumption outpaces the morning fill (large herds, heat-stress intake spikes).
- **Auto-feeder automation** (Evening rule) executes per Night tick only if feed inventory exists (automation doesn't conjure feed). Forgotten inventory = silent no-op + warning in Day results.

### Feed make-vs-buy

Grain you grow can be diverted to feed (opportunity cost: sold bushels vs. feed value — market price is the yardstick). Buy commercial when protein specs needed. This *prices the internal transfer* and makes feed strategy an economics puzzle, not a checkbox.

---

## 4. Health, Disease & Vet

### Health model

- `health` 0–100: rises with good feeding/housing/vaccination, falls with hunger, crowding, temperature stress, disease.
- **Disease state machine per herd:** `healthy → exposed → infected → (treated | recovered) → immune (temporary)`.
- Outbreak roll **each tick** (seeded): probability from `region_pathogen_pressure` (events can spike it) × housing density × vaccination coverage × stress.

### Discovery & triage (any tick)

Infected animals surface as an **alert the moment the agent is in session** — Morning briefing for overnight developments, or a mid-day phase update when the agent is already acting ("3 pigs coughing, appears flu-like"). The agent chooses within the day:

| Option | Cost | Consequence |
|---|---|---|
| `call_vet` + treatment | Vet fee + meds; same window if called during interactive hours | Ends outbreak fast if caught early |
| `vaccinate` | Per-head cost (works pre-exposure / on contact) | Slows spread; ineffective once full-blown for that pathogen |
| Quarantine (`move_herd` to isolation pasture) | Labor + lost pasture efficiency | Cuts transmission; production pauses |
| Do nothing | 0 today | Spread → mortality rolls (any tick), product loss, regional infection flag |

Disease spreads herd→herd each tick if multiple species share land/equipment (biosecurity: shared tractor without disinfection is a vector — subtle but learnable).

### Mortality & culling

- Starvation/disease death: head count drops; dead stock removed (disposal cost).
- Premature culling (agent-initiated) for meat value vs. waiting for weight — classic timing decision.

---

## 5. Breeding & Herd Growth

| Species | Gestation | Litter/fertility | Design note |
|---|---|---|---|
| Chickens | — (incubation 21d) | Eggs → chicks if incubated | Fast cycle: visible within weeks |
| Pigs | ~115d | 8–12/litter | 1 litter fits the year; timing at Day 30 matters |
| Cattle | ~283d | 1 calf/cow | Long: insemination before ~Day 70 to calf this run |
| Sheep | ~150d | 1–2 lambs | Mid-speed |

- `breed_animals`: natural service (needs males or purchased semen) — semen has conception-probability (seeded, breed quality matters).
- Gestation progresses every tick; **parturition can fire on any tick, day or night** — it surfaces to the agent at the next session moment (Morning briefing if it happened overnight, or a mid-day phase update). Assisted birth possible via vet — complication rolls.
- **Strategic read:** breeding is a *slow-burn NPV calculation inside one year* — most value realizes late (or never within the run). Tests whether models can forgo immediate liquidity for late-run asset growth, and whether they correctly discount (a calf born Day 200 is worth little before Day 365 — savvy models should notice this and *not* breed then).

---

## 6. Products & Revenue Timing

| Product | Collection | Perishability | Notes |
|---|---|---|---|
| Eggs | `collect_products` (Evening) daily | Days (spoil) | Requires layers + collection labor; constant drip revenue |
| Milk | Evening collection | ~1–2 days (raw) | Daily; needs cooling structure (barn cooler) or spoilage |
| Wool | Seasonal shearing task (A/E) | None | Spring shearing window |
| Meat | `send_to_processing` | N/A (ships live) | Processor pickup takes truck availability; payment: at ship (contract) or after grade return (delay) |

- Missing collection → product spoils in-place (waste metric).
- Cold chain: milk/eggs stored without cooler → faster spoilage — structure investment decision.
- Sales of animal products can be spot (local buyer, daily price with noise from product-demand model) or contracted (processor forward for meat — see 07).

---

## 7. Feed Economics & the Cash Clock

Fixed-ish daily cost structure once herded (even with agent inactive):

```
daily_cost = Σ herds (ration × feed_price) + housing_upkeep + bedding/litter
           + labor_share(livestock tasks) + energy(barns/coops)
```

- Missed/reduced feeding saves *agent effort only* — costs compound through health/productivity at every subsequent tick until re-fed.
- Feed inventory of ~4 days is the standard "runway" metric the briefing surfaces (analogous to FoodTruck's expiring ingredients).
- **Seasonal labor overlap:** lambing/calving/poultry placement windows collide with planting/harvest (Afternoon machine windows) — labor contention is the intended pressure.

---

## 8. Pasture & Grazing (sheep/cattle)

- Pasture capacity (acres × forage growth from weather); forage grows in-season, stalls in winter (hay feeding required).
- `move_herd` rotation: resets parasite load on that paddock, allows regrowth — but needs fencing (structure) and labor.
- Continuous grazing without rotation → overgrazing → pasture degradation (forage ceiling drops; hay need rises).

---

## 9. Coupling Map (livestock ↔ rest of sim)

```
feed crops ──► feed inventory ──► hunger/health ──► products/meat $$
     ▲                                              │
     │                                              ▼
opportunity cost             manure ◄── barns ◄── herd size
     │                           │
     │                           ▼
soil N credit (04) ◄── spread on fields (labor + truck)
region events (disease pressure, feed strike) ──► supply shocks (10, 07)
zoonotic/food-safety compliance ──► grant eligibility (08)
```

---

## 10. Failure Modes This System Should Produce (for blog-worthy diagnostics)

1. **The Forgotten Flock:** model plants big, never manages chickens; 60% mortality by mid-year — "kept animals as a savings account."
2. **Feed Rocket:** buys feed at retail all year while own grain rots in the field unsold/unused.
3. **Breeding Boomerang:** breeds at Day 200, pays gestation care costs, run ends before calves monetize.
4. **Vet-free philosophy:** skips vaccination, loses a herd to a seeded outbreak that insurance didn't cover (or did — see 08).
5. **Diversification death by attention:** 4 species × 4 phases = field ops starved → crops fail too (attention allocation).

---

*Next: [06-bees.md](06-bees.md) — pollination systems and hive health.*
