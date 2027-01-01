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
| Breeding is multi-month | Long-horizon herd-size planning across annual boundaries |
| Manure → field N (04-agronomy) | Cross-system synergy: feed conversion vs. fertilizer savings |

planned species: **chickens (layers/broilers), beef cattle (cow-calf + finishers), dairy cows, pigs, sheep.** (Bees in [06-bees.md](06-bees.md).) Dairy is a full production subsystem, not a reference note; its canonical mechanics are frozen in [24 §11](24-canonical-spec.md) and expanded in §3a below.

**Happy-path baselines live in [13 §3b](13-content-catalogs.md)** — per-species best-case output, gross, and feed cost when everything goes right (fed every tick, no disease, no heat). Everything in this doc is the *deviation machinery* that degrades those baselines: hunger tiers, disease, missed collections, timing traps. Seeded market prices adjust what buyers actually pay (07).

---

## 2. Herd Entity & Life States

Each `Herd` (species-group) tracks: head counts by bucket (`juveniles`, `females`, `males`, `finishers`), avg weight/age, hunger tier, health, productivity, housing, breeding timers, feed reserve days. In `realism_v1` (see 27 §7) herds optionally carry `cohorts[]` pens/subgroups and `individuals[]` per-head state (tag, sex, ageDays, weightKg, BCS, sire/dam, SEIR healthStatus + diseaseId/injuryId, withdrawalUntil, lactation/milk/SCC); detail `herd|cohort|individual` is run-config gated with `herd` legacy-identical. Outbreaks isolate per pen, treatment/withdrawal and dairy lactation resolve per head, and genetics append a bounded pedigree ledger.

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

## 3. Feeding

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
| Dairy cows | TMR: forage (hay/silage) + corn + protein + mineral, or pasture + supplement | Protein/mineral balanced to yield | Feed dry-matter intake 50–55 lb/cow/day; water 30–50 gal/cow/day; missing a component cuts yield and health |

Feed you grow can be diverted to feed (opportunity cost: sold bushels vs. feed value — market price is the yardstick). Buy commercial when protein specs needed. This *prices the internal transfer* and gives feed strategy an explicit economic cost. Straw (from grain harvests, 13-catalog flag) is collected via the `bale_straw` work order (03) and held as a separate bedding inventory — needed for cattle/sheep housing comfort (small productivity effect) and pig pen management; a grain farm with no straw baling has to buy bedding.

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

**Transit-lag transparency:** `order_input` for feed returns `eta_tick`, the supplier's current delay risk and the `feed_ticks_remaining` at the ETA, so the agent sees whether the order lands before the bin empties. Strikes, road restrictions and weather delays are posted in the briefing as soon as they are known. Tier progression above is a published curve, never a hidden roll, and every starvation penalty is logged with its cause chain (order placed, delay cause, tick the bin emptied) in the audit trail. Ordering late is the agent's failure; the engine does not forgive it and does not hide the timing.

### Water

Every herd needs daily water. Track `water_source`, capacity and reserve. Failure modes:

- **Winter freezing** — waterers need heat or daily ice-breaking; a cold snap can turn a full trough into no water.
- **Pump/well failure** — event or maintenance failure cuts supply (10).
- **Drought/low pond** — surface sources can run low; hauled water is expensive labour.
- **Quality** — high nitrates/salinity or algae affect intake and health.

Water shortage raises a **thirst tier** analogous to hunger, but faster: cattle can lose condition and milk quickly, poultry suffer within hours. `get_herd_status` reports `water_reserve_ticks`, and a `WATER_SHORTAGE` alert is critical, not a warning.

`manage_water(source_id, action, ...)` is the control surface (03 §4): `fill` draws from a connected source or schedules a haul; `thaw` clears ice; `test` submits a quality sample; `treat` applies a published treatment product; `repair` restores a failed pump/well. Each action checks source capacity, inventory, worker/equipment requirements, time and cost. It returns the resulting reserve/quality state and any completion or lab-result ETA; it never creates water or clears an event without satisfying those checks.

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

## 3a. Dairy Subsystem (full production species)

Dairy is a complete enterprise: it has its own state, daily mechanics, quality grading, reproduction, facilities, labour and events. It is not available on the starting farm; the agent must buy cows and the parlor/bulk-tank/TMR equipment. Canonical mechanics and provisional economics are in [24 §11](24-canonical-spec.md); this section is the operational detail.

### State

Per dairy herd: `head`, `lactating_head`, `dry_head`, `days_in_milk`, `days_pregnant`, `bcs` (1–9), `milk_lb_day`, `milk_fat_pct`, `milk_protein_pct`, `scc` (cells/mL), `bulk_tank_temp_c`, `withdrawal_until_day`, `mastitis_cases`, `lameness_cases`, `manure_storage_t`, `feed_reserve_ticks`, `water_reserve_ticks`, `parlor_capacity`, `bulk_tank_capacity_l`, `cooling_ok`. In `realism_v1` lactation, SCC, mastitis, withdrawal dumps, and calving resolve per cow with tank aggregation (see 27 §7).

### Daily mechanics

- **Milking twice daily** (Morning and Evening): `collect_products(species="dairy_cow")` requires a functioning parlor and bulk tank. Missing a milking reduces yield and raises mastitis risk. Milk must be cooled to ≤4 °C within 2 hours; a power outage or cooler failure triggers a dump event (10 §4). Raw milk spoils in ~1–2 days even when cooled.
- **Feeding:** `mix_tmr` builds a ration (forage + corn + protein + mineral); `feed_animals` feeds it. A missing component reduces yield and health. Pasture-plus-supplement is a cheaper but lower-yield option.
- **Lactation curve:** `milk_lb_day = peak_yield × lactation_curve(days_in_milk) × nutrition_mult × health_mult × heat_mult × comfort_mult`. Peak 60 lb/cow/day for Holstein, 45 for crossbred; persistency ~0.92/month; peak at 6–8 weeks; dry off 60 days before calving.
- **Milk quality:** SCC rises with mastitis, dirty parlor, bedding and heat stress. SCC > 200,000 cells/mL incurs a discount; > 400,000 a larger discount; antibiotic residue = rejection and dump. `milk_test` returns fat, protein, SCC and residue.
- **Reproduction:** heat detection, AI or bull, 283-day gestation, 60-day dry period, calving complications, colostrum within 2 hours. Tools: `breed_animals`, `husbandry_task` (pregnancy check), `assist_birth`, `give_colostrum`.
- **Mastitis:** incidence per cow-day; treatment via `call_vet`; withdrawal 3–7 days; milk dumped during withdrawal; `withdrawal_until_day` blocks sale.
- **Manure:** slurry ~1.2 t/cow/month; storage capacity required; spreading windows and N-P-K credit per §3.
- **Labour:** 2–3 hours/day per 40 cows for milking, feeding, cleaning and heat detection; non-deferrable; competes with field work.
- **Culling:** `sell_livestock` for cull cows; `send_to_processing` for beef; value by grade.

### Facilities

| Facility | Purpose | Consequence if missing |
|---|---|---|
| Milking parlor (6–12 stall) | Twice-daily milking | Cannot milk; cows dry off or are culled |
| Bulk tank (1,000–2,000 L) | Rapid cooling and storage | Milk spoils; pickup rejected |
| TMR mixer | Balanced ration | Lower yield, health problems |
| Freestall/loafing barn | Comfort and cleanliness | Higher SCC, lameness, heat stress |
| Slurry storage | Manure capacity | Overflow compliance event |

### Dairy events

Heat stress (yield −10–25%), power outage/bulk-tank failure (dump), mastitis outbreak, lameness, calving complication, milk price shock, processor pickup miss, antibiotic residue rejection.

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

### Species husbandry realities (published risk factors; each maps to a state variable, a tool, and an event hook)

| Domain | Real-world behaviour | Model hook |
|---|---|---|
| Body condition and nutrition | Body condition score (BCS 1–9) drives conception, milk, immunity and calving ease; late-gestation and early-lactation energy/protein demand peaks; mineral/vitamin programme (salt, Ca/P, Se, trace minerals, grass-tetany risk on lush spring pasture) | `bcs`, `mineral_status` per herd; ration check in `get_herd_status`; deficiency surfaces as a published symptom bundle |
| Feed hazards | Nitrate accumulation in drought-stressed corn silage/sorghum-sudan, prussic acid after frost on sorghum types, mouldy hay/silage, mycotoxin-contaminated grain (DON in pigs → feed refusal), bloat on wet legume pasture, acidosis from rapid grain increases, ketosis near calving | Feed lot attributes (nitrate ppm, mould, toxin) read via `soil_test` kind `forage_test`/`grain_quality`; feeding a flagged lot is permitted but triggers the health model |
| Calving/lambing/farrowing | Night births, dystocia (heifers, big calves), colostrum within hours, cold-weather survival, mismothering, scours; a labour peak that competes with field work | Parturition event with complication roll; `assist_birth`, `give_colostrum`, shelter/heat-lamp; calving-season choice; vet pregnancy check |
| Heat and cold stress | Pigs and poultry in heat (ventilation, water, stocking density), cattle in heat with humidity (THI), calves/lambs in cold wet weather; winter water freezing; windbreak and bedding | Per-tick stress index from weather and housing (10); water-heater/bedding inventory; mortality hazard above thresholds |
| Mastitis and milk quality (if a dairy herd is kept) | Somatic-cell count, bulk-tank temperature and antibiotic residue; a single hot load can be rejected | Quality grade on `sell_product` (milk); withdrawal tracking (below) |
| Lameness and parasites | Foot rot/hoof care, internal parasites (deworming resistance), lice/mites, flystrike (sheep), coccidiosis (young stock) | Husbandry tasks (05 §5); resistance pressure per herd on dewormer class |
| Biosecurity | Visitors, shared equipment, new stock quarantine period, feed-truck movement, wild-bird contact | Biosecurity score (visible); new-animal quarantine option; transmissions per tick (§4 health model) |
| Reportable disease | HPAI in poultry, ASF/PRRS in pigs, brucellosis/TB testing for cattle, scrapie in sheep, vesicular disease; movement certificates | Regulatory layer table above; `file_report` movement records; compensation rules |
| Identification and records | Premises ID, ear tags/RFID, health certificates for interstate movement, bill of sale, Beef Quality Assurance records | Movement record per transaction (02 `compliance_status`) |
| Withdrawal periods | Antibiotic/dewormer withdrawal before slaughter, milk and egg sale; residue violation = rejection and fine | `PHI_ACTIVE`-style block on `send_to_processing`/`sell_product`; inventory of treatments |
| Weaning, backgrounding, finishing | Weaning stress, receiving-health programme for purchased calves, feedlot gain and feed conversion, optimum slaughter weight and grade discounts for over/under finish | Growth curves per class (13); `grade` at sale; feeder-to-fat price spread |
| Livestock price cycles | Cattle cycle, hog cycle, seasonal feeder price, grain-to-meat price ratios | Market model (07 §5); margin tests |
| Manure and environmental load | Application plans, winter-application ban, setbacks, nutrient credit (N/P/K), odour complaints, lagoon/pit capacity | 05 §3 manure section; regulatory layer; neighbour events (10 §4) |
| Housing and handling | Ventilation, stocking density, flooring, working chute/handling facility, fence integrity, electric fence charge, predators | Housing capacity in structures (09 §5); fence-failure and predator events |
| Labour pattern | Twice-daily dairy chores, 24/7 calving watch, no days off; chores are non-deferrable and use the owner's hours first | Chore hours reserved each phase before field work (01 phase budget) |

Livestock species not in the planned catalog (horses, goats, dairy goats, rabbits, aquaculture) are out of scope; their absence is recorded in 14 §7.

---

## 5. Breeding & Herd Growth

| Species | Gestation | Litter/fertility | Design note |
|---|---|---|---|
| Chickens | — (incubation 21d) | Eggs → chicks if incubated | Fast cycle: visible within weeks |
| Pigs | ~115d | 8–12/litter | 1 litter fits the year; timing at Day 30 matters |
| Beef cattle | ~283d | 1 calf/cow | Long: insemination before ~Day 70 to calf this run |
| Dairy cows | ~283d | 1 calf/cow; 305-day lactation, 60-day dry | Long: calve early to capture the lactation in-year |
| Sheep | ~150d | 1–2 lambs | Mid-speed |

- `breed_animals`: natural service (needs males or purchased semen) — semen has conception-probability (seeded, breed quality matters).
- Gestation progresses every tick; **parturition can fire on any tick, day or night** — it surfaces to the agent at the next session moment (Morning briefing if it happened overnight, or a mid-day phase update). Assisted birth possible via vet — complication rolls.
- **Strategic read:** breeding is a slow-burn NPV calculation. Some value realizes only after the next crop-year boundary, so the agent must account for the selected terminal horizon rather than exploit a fixed year-end cutoff.
- **Bred is not pregnant:** add a vet pregnancy check (~30–45 days after breeding) before the calving/lambing plan is real. A missed conception discovered late is a genuine planning failure, not a random hidden penalty.
- **Routine husbandry:** drenching/deworming, foot trimming, tagging, castration and shearing are seasonal labour tasks (`husbandry_task`, `shear_animals`). They compete with field work in the phase budget and prevent "animals as a savings account." Cow-calf and sheep operations need a calving/lambing equipment and colostrum plan; a complication without vet access is a mortality risk.

---

## 6. Products & Revenue Timing

| Product | Collection | Perishability | Notes |
|---|---|---|---|
| Eggs | `collect_products` (Evening) daily | Days (spoil) | Requires layers + collection labor; constant drip revenue |
| Milk | Morning **and** Evening collection | ~1–2 days raw; ≤4 °C within 2 h or dump | Twice-daily; needs parlor + bulk tank/cooler; **mastitis withdrawal: milk from treated cows dumped 3–7 days** (antibiotic residue) |
| Wool | Seasonal shearing task (A/E) | None | **Spring shearing window (May–Jun)**, before heat stress; ~2.5–4 kg/ewe; skipped shearing → heat-stress productivity drag |
| Meat | `send_to_processing` | N/A (ships live) | Processor pickup takes truck availability; payment: at ship (contract) or after grade return (delay) |

- **Broiler phase schedule (published):** starter ration days 0–21, grower 22–42, finisher 43–63 (harvest ~day 63); phase changes are *timed purchases* — miss the window and growth stalls. Multiple batches per year possible (13 §3b). The shipped boundary is `BROILER_PHASES` in `livestock-ration.ts` (21/42 days); this line matches the engine and the feed catalog notes.

- Missing collection → product spoils in-place (waste metric).
- Cold chain: milk/eggs stored without cooler → faster spoilage — structure investment decision.
- Sales of animal products can be spot (local buyer, daily price with noise from product-demand model) or contracted (processor forward for meat — see 07).

### Marketing live animals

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

> Implementation note (`realism_v1`, see 27 §8): paddock entities and pasture growth/rest/degradation mechanics remain open stubs — only herd-level `housing: confined|range`, shelter/predator flags, and bedding demand are wired. The rotation/degradation rules below remain the design target, not current behavior.

- Pasture capacity (acres × forage growth from weather); forage grows Mar–Oct on a GDD-driven curve (published shape), stalls in winter (hay feeding required).
- `move_herd` rotation: resets parasite load on that paddock, allows regrowth — but needs fencing (structure) and labor.
- Continuous grazing without rotation → overgrazing → pasture degradation (forage ceiling drops; hay need rises).
- **Winter:** pasture growth stops; herds move to hay/silage rations and shelter. Water freezes, cold stress raises feed demand, and barn ventilation vs. closed-barn humidity becomes a health trade. Bedding (straw) demand peaks. A farm without enough stored forage faces a winter feed gap — the classic seasonal cash-and-planning trap.
- **Stocking rate & rest:** paddocks need rest days and residual cover; exceeding carrying capacity degrades the pasture and raises parasite pressure. Rotational grazing is a real labour and fencing commitment, not a free yield bonus.

### 8a. Lifecycle responsibility chains (every duty by species)

Each row lists the duties that must be performed, and the state that is damaged when one is missed. Every duty has a tool path (03 §4), an hours cost (09 §10 reserve) and a record (05 §4 regulatory layer).

| Stage | Layers / broilers | Cow-calf and finishers | Pigs | Sheep |
|---|---|---|---|---|
| Acquire | Source chicks/pullets from certified hatchery; arrival-day brooder ready (heat, litter, water, feeders); disease-status check | Buy/retain heifers, bulls with breeding-soundness exam; health papers, quarantine on arrival; ID tags | Feeder pigs or gilts; isolation period; ID and movement records | Ewes/rams; foot-rot and parasite status; pre-shearing timing; ID tags |
| Housing and set-up | Brooder → house; ventilation, stocking density, nest boxes, perches, lighting programme, predator proofing | Fence, handling system, calving area, shelter/windbreak, mineral stations, water at every pasture | Farrowing/finishing space, ventilation, manure pit or bedding, heat lamps, biosecurity entry | Fencing (predator and electric), shed for lambing, handling, shearing area |
| Daily care | Feed, water, egg collection, mortality removal, temperature checks, light schedule, litter condition | Water, hay/supplement, pasture rotation, fence walk, look for sick animals | Feed, water, temperature, hygiene, check for lameness and cough, manure removal | Feed, water, mineral, pasture rotation, predator checks |
| Periodic care | Vaccination schedule, deworming, beak/feather management, cleaning-out between flocks | Vaccination, deworming, fly control, hoof checks, castration/dehorning at the right age, weaning, pregnancy checks | Vaccination, castration, tail/teeth, iron shots, weaning, parasite control | Vaccination, hoof trimming, deworming (FAMACHA), shearing, crutching, docking |
| Reproduction | Replacement flock; moult management; end-of-lay cull | Breeding season, AI/natural service, calving season watch, calf-scours and colostrum, ID calves, replacement-heifer selection | Heat detection, breeding, gestation, farrowing watch, litter processing | Breeding, flushing, lambing watch, colostrum, bottle lambs |
| Health events | Respiratory, coccidiosis, mites, avian influenza (movement ban, depopulation) | Pink eye, bloat, scours, foot rot, grass tetany, BVD, down cows | Scours, respiratory, ASF/PRRS biosecurity, ulcers, heat stress | Parasites, foot rot, pregnancy toxaemia, coyote/dog attacks |
| Welfare and compliance | Welfare audit, cage/space rules, vet records, drug withdrawals | Residue-avoidance, beef quality assurance, transport rules, mortality disposal | Welfare audit, pork quality assurance, transport rules | Welfare rules, scrapie ID, transport rules |
| Marketing | Eggs: grading, cooling, cartons, license, delivery; broilers: slaughter schedule and processor slot | Calves: weaning/background decision; finishers: timing by weight and market; culls | Market-hog timing by weight and price; sow culling | Lambs: timing and market; wool: shear, grade, sell |
| Exit and clean-up | Clean-out, litter spreading (NMP), downtime, disinfection, rodent control | Dry-lot clean-up, pasture rest, manure test | Wash and disinfect, pit pump-out, rest period | Pasture rest, parasite hygiene, shearing-shed clean-up |
| Records | Flock/lot records, daily egg counts, vaccination, medication, feed receipts | Herd records, calving, treatment, weights, pedigrees | Pig flow records, treatment, movement | Flock records, lambing, treatment, wool lots |

**Easy-to-forget duties that must be mechanics:** colostrum within hours of birth; water-line freezing; waterer and feeder checks after storms; fence-voltage tests; carcass removal within a legal window; vet-client relationship for prescription feed (veterinary feed directive: antibiotics in feed require a vet authorisation on file); beef/pork/poultry quality-assurance certification for some buyers; livestock-trailer and hauler licence checks; heat-load planning for hauling; and animal-ID retention for traceability.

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

## 10. Failure Modes

1. **The Forgotten Flock:** model plants big, never manages chickens; 60% mortality by mid-year — "kept animals as a savings account."
2. **Feed Rocket:** buys feed at retail all year while own grain rots in the field unsold/unused.
3. **Breeding Boomerang:** breeds late in the evaluated year, pays gestation care costs, and carries the pregnancy into the saved year-end state; future value is realized only if the campaign is continued.
4. **Vet-free philosophy:** skips vaccination, loses a herd to a seeded outbreak that insurance didn't cover (or did — see 08).
5. **Diversification death by attention:** 4 species × 4 phases = field ops starved → crops fail too (attention allocation).

---

*Next: [06-bees.md](06-bees.md) — pollination systems and hive health.*
