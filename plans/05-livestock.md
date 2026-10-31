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

**Happy-path baselines live in [13 §3b](13-content-catalogs.md)** — per-species best-case output, gross, and feed cost when everything goes right (fed every tick, no disease, no heat). Everything in this doc is the *deviation machinery* that degrades those baselines: hunger tiers, disease, missed collections, timing traps. Seeded market prices adjust what buyers actually pay (07).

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
- **Temperature stress:** heat waves reduce intake/gain (poultry/pigs > cattle); cold snaps raise feed need (+8–15% ration below 0 °C for ruminants, +15–25% for poultry/pigs). Coupled to weather stream — winter feed bills spike.
- **Feed conversion ratios (published, best-case):** layers ~2.2 kg feed/kg eggs; broilers ~1.8; pigs ~3.0; cattle ~6.0; sheep ~5.0. Published as FCR bands; exact by breed/SKU.

---

## 3. Feeding (the core daily loop)

### Rations

Feed types (published per species — mismatched feed = productivity drag, not just "any calories"):

| Species | Base ration | Protein / supplement | Notes |
|---|---|---|---|
| Layers | Grain (wheat/barley/corn) | Layer pellets (calcium) | Simplest; grain you grow works directly |
| Broilers | Starter→grower→finisher phases | Soy meal | Phase changes are timed purchases |
| Beef cows | Hay + pasture | Winter energy supplement | Grass-only finishers grade lower at processor |
| Feedlot finishers | Corn-heavy | Corn/soy finishing ration | Grade premium vs. grass-fed — input choice → carcass price |
| Sheep | Hay + pasture | Mineral block | Low-maintenance, stable wool/milk |
| Pigs | **Base grain (corn or sorghum) + protein (soy/canola/sunflower) + root crops** | Mineral | Complex multi-input ration — the "grew corn, forgot soy" trap |

Feed you grow can be diverted to feed (opportunity cost: sold bushels vs. feed value — market price is the yardstick). Buy commercial when protein specs needed. This *prices the internal transfer* and makes feed strategy an economics puzzle, not a checkbox. Straw (from grain harvests, 13-catalog flag) is collected via the `bale_straw` work order (03) and held as a separate bedding inventory — needed for cattle/sheep housing comfort (small productivity effect) and pig pen management; a grain farm with no straw baling has to buy bedding.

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

### Water (the forgotten input)

Every herd needs daily water. Track `water_source`, capacity and reserve. Failure modes:

- **Winter freezing** — waterers need heat or daily ice-breaking; a cold snap can turn a full trough into no water.
- **Pump/well failure** — event or maintenance failure cuts supply (10).
- **Drought/low pond** — surface sources can run low; hauled water is expensive labour.
- **Quality** — high nitrates/salinity or algae affect intake and health.

Water shortage raises a **thirst tier** analogous to hunger, but faster: cattle can lose condition and milk quickly, poultry suffer within hours. `get_herd_status` reports `water_reserve_ticks`, and a `WATER_SHORTAGE` alert is critical, not a warning.

### Feed storage & spoilage

Feed is not a single undifferentiated inventory. Hay, silage, straw, grain feed, pellets and mineral live in different structures with different rules:

- Hay baled too wet heats and moulds; silage needs packing/cover; feed bins keep pellets dry.
- Storage capacity is finite; overflow means buying at retail or wasting harvest.
- Spoiled feed is a waste-metric hit and can cause disease.
- Winter feed inventory (hay/silage) is the real test of whether the forage enterprise was planned; a "winter feed gap" alert should appear before the herd is short.

### Manure & slurry

Herds produce manure daily; it goes into storage with finite capacity, then back to fields:

- Storage needs capacity and runoff control; overflowing storage is a compliance/reputation event.
- Spreading is a **work order** with timing rules: not on frozen/saturated ground (unless a documented winter rule applies), incorporation time, setbacks from water, and a nutrient-availability factor.
- Application method and timing change how much N actually reaches the crop (04 §3).
- Neighbour complaints are a real social/reputational cost of poor manure management.

---

## 4. Health, Disease & Vet

### Health model

- `health` 0–100: rises with good feeding/housing/vaccination, falls with hunger, crowding, temperature stress, disease.
- **Disease state machine per herd:** `healthy → exposed → infected → (treated | recovered) → immune (temporary)`.
- Outbreak roll **each tick** (seeded): probability from `region_pathogen_pressure` (events can spike it) × housing density × vaccination coverage × stress.

### Discovery & triage (any tick)

Infected animals surface as an **alert the moment the agent is in session** — Morning briefing for overnight developments, or a mid-day phase update when the agent is already acting ("3 pigs coughing, appears flu-like"). The agent chooses within the day:

**Vet economics (published, 13 §rate schedule):** farm call $75; treatment $40–120/head; vaccination $3/head. Vet arrives same window if called during interactive hours; called after noon → next-Morning arrival (a real timing gate).

| Option | Cost | Consequence |
|---|---|---|
| `call_vet` + treatment | Vet fee + meds; same window if called during interactive hours | Ends outbreak fast if caught early |
| `vaccinate` | Per-head cost (works pre-exposure / on contact) | Slows spread; ineffective once full-blown for that pathogen |
| Quarantine (`move_herd` to isolation pasture) | Labor + lost pasture efficiency | Cuts transmission; production pauses |
| Do nothing | 0 today | Spread → mortality rolls (any tick), product loss, regional infection flag |

Disease spreads herd→herd each tick if multiple species share land/equipment (biosecurity: shared tractor without disinfection is a vector — subtle but learnable).

### Regulatory layer (clarkson-derived traps, adapted to US)

Serious outbreaks can escalate from *private vet decision* to **government order** — the agent loses free choice:

| Order | Effect | Why it's a trap |
|---|---|---|
| **Movement standstill** | No buying/selling/moving of that species for N days (seeded 4–21d) | Live-animal sale plans stall; contracted deliveries breach |
| **Mandatory culling** | Whole infected premises depopulated; compensation at *pre-outbreak* market value | Tests whether the agent carries insurance that actually covers a depop event |
| **Premises ID + movement paperwork** | Every `send_to_processing` / herd purchase writes a movement record; missing/incorrect records → compliance fine + reputation hit | Paperwork is invisible until an inspection day hits — models that don't track records get burned late |

These surface via `events.json` with `compliance` visibility class and appear in `get_upcoming_obligations` once issued. Ignoring a standing order doesn't make it go away — it compounds into clawbacks at the next inspection.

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
- **Bred is not pregnant:** add a vet pregnancy check (~30–45 days after breeding) before the calving/lambing plan is real. A missed conception discovered late is a genuine planning failure, not a random hidden penalty.
- **Routine husbandry:** drenching/deworming, foot trimming, tagging, castration and shearing are seasonal labour tasks (`husbandry_task`, `shear_animals`). They compete with field work in the phase budget and prevent "animals as a savings account." Cow-calf and sheep operations need a calving/lambing equipment and colostrum plan; a complication without vet access is a mortality risk.

---

## 6. Products & Revenue Timing

| Product | Collection | Perishability | Notes |
|---|---|---|---|
| Eggs | `collect_products` (Evening) daily | Days (spoil) | Requires layers + collection labor; constant drip revenue |
| Milk | Evening collection | ~1–2 days (raw) | Daily; needs cooling structure (barn cooler) or spoilage; **mastitis withdrawal: milk from treated cows dumped 3–7 days** (antibiotic residue) |
| Wool | Seasonal shearing task (A/E) | None | **Spring shearing window (May–Jun)**, before heat stress; ~2.5–4 kg/ewe; skipped shearing → heat-stress productivity drag |
| Meat | `send_to_processing` | N/A (ships live) | Processor pickup takes truck availability; payment: at ship (contract) or after grade return (delay) |

- **Broiler phase schedule (published):** starter ration days 0–14, grower 14–28, finisher 28–63 (harvest ~day 63); phase changes are *timed purchases* — miss the window and growth stalls. Multiple batches per year possible (13 §3b).

- Missing collection → product spoils in-place (waste metric).
- Cold chain: milk/eggs stored without cooler → faster spoilage — structure investment decision.
- Sales of animal products can be spot (local buyer, daily price with noise from product-demand model) or contracted (processor forward for meat — see 07).

### Marketing live animals (not just the processor)

`send_to_processing` is one channel. Live-animal sales also happen at **auction** or by **direct/private treaty**, with different economics:

- **Commission** (auction fee), **transport** cost, and **weigh shrink** (typically 2–4% liveweight) reduce the realised price.
- **Timing**: auction days and seasonal demand matter; selling a finished animal a week early/late changes grade and price.
- **Health/movement paperwork**: premises ID and movement records can block a sale (05 §4).
- **Buying stock**: hatchery (chicks), auction, private treaty or bred stock; purchased animals can arrive with disease, so isolation/quarantine is a real decision.

This is why `sell_livestock` exists separately from `send_to_processing`: the processor is convenient but not always the best price, and a model that only knows one channel leaves money on the table.

### Cold chain & product quality

Milk needs cooling within hours; eggs need collection and cool storage; meat returns from the processor with a cold-chain requirement. A power outage, cooler failure or missed collection is a quality/spoilage event, not merely a lost sale (07 §5, 10).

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

- Pasture capacity (acres × forage growth from weather); forage grows Mar–Oct on a GDD-driven curve (published shape), stalls in winter (hay feeding required).
- `move_herd` rotation: resets parasite load on that paddock, allows regrowth — but needs fencing (structure) and labor.
- Continuous grazing without rotation → overgrazing → pasture degradation (forage ceiling drops; hay need rises).
- **Winter:** pasture growth stops; herds move to hay/silage rations and shelter. Water freezes, cold stress raises feed demand, and barn ventilation vs. closed-barn humidity becomes a health trade. Bedding (straw) demand peaks. A farm without enough stored forage faces a winter feed gap — the classic seasonal cash-and-planning trap.
- **Stocking rate & rest:** paddocks need rest days and residual cover; exceeding carrying capacity degrades the pasture and raises parasite pressure. Rotational grazing is a real labour and fencing commitment, not a free yield bonus.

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
