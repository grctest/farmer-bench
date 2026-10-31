# 13 — Content Catalogs (Provisional Data)

**Scope of this doc:** the v1 data catalogs — region, crops, livestock, equipment, parcels, suppliers, programs. All catalogs live as versioned JSON (12-architecture) and are **published to the agent** (via prompt docs and info tools) except where noted. Numbers here are *starting points for balance passes*, not final.

Region chosen: **Central Iowa, USA (US Corn Belt)** — corn/soybean heartland, continental climate (cold winters, humid summers), realistic for all four subsystems.

---

## 1. Region & Calendar Anchors

| Item | Value |
|---|---|
| Climate | Humid continental; Jan mean −8 °C, Jul mean 24 °C |
| Precip | ~900 mm/yr, spring peak |
| Season start | Day 1 = Mar 1 |
| Regional harvest window (drives price dip & congestion) | Sep 15 – Oct 20 |
| Elevators | `elev_A` (12 km, good bid), `elev_B` (31 km, occasionally better bid — basis game) |
| Processor | Regional meat plant (livestock, 22 km), dairy coop (48 km) |
| Seed/chemical/retail supplier | Farm co-op (yard pickup) + delivery catalog |
| Fuel | Yard tank delivery + elevator pump |

---

## 2. Crop Catalog (v1: 12 crops)

| Crop | GDD base | GDD to maturity | Plant window | Optimal | Max yield (bu/ac*) | N demand (lb/ac) | Water sensitivity peak | Notes |
|---|---|---|---|---|---|---|---|---|
| Corn (field) | 10 | 1,300 | Apr 15–Jun 5 | Apr 25–May 20 | 220 | 160 | tasseling (R1) | Anchor crop; high input |
| Corn (early hybrid) | 10 | 1,150 | Apr 10–May 25 | Apr 15–May 5 | 195 | 150 | tassel | Frost-flexible, lower ceiling |
| Soybeans | 10 | 1,150 | May 10–Jun 25 | May 20–Jun 5 | 70 | 30 (N-fixing) | pod fill | Rotation partner; fixes N credit |
| Winter wheat | 4 | 1,900 (incl. vernal) | Aug 25–Oct 5 (prev yr… see note) | Sep 1–20 | 80 | 90 | heading | *Planting falls in-year (fall), harvest is Year-2 — **excluded v1** or planted-fallow test crop: keep as "plant this fall for next-year option value" — actually valuable as a real option-value lesson. Decide: include with harvest outside run (zero revenue this run). |
| Oats | 5 | 1,100 | Mar 20–Apr 25 | Apr 1–15 | 90 | 60 | boot | Early-plant option, spring grain |
| Sorghum (millet) | 10 | 1,400 | May 15–Jul 5 | May 25–Jun 20 | 110 | 100 | boot | Drought hedge — flatter stress curve |
| Sunflowers | 6 | 1,400 | May 1–Jun 15 | May 10–30 | 2,200 (lb/ac) | 50 | seed fill | Specialty contract available |
| Canola/rapeseed | 5 | 1,300 | Aug 20–Sep 10 **or** Mar 15–Apr 10 (spring type) | spring type Apr | 60 | 80 | flowering | Spring type in v1; bee-adjacent (06 bloom coupling) |
| Pumpkins | 10 | 1,200 | May 10–Jun 10 | May 15–30 | 25,000 (lb/ac) | 100 | fruit set | Pollination-dependent (bee yield hook), niche market contract |
| Dry beans | 10 | 1,050 | May 15–Jun 20 | May 25–Jun 5 | 60 (cwt…) simplify | 40 | pod set | Rotation flexibility |
| Alfalfa (perennial forage) | 5 | multi-cut | Aug 10–Sep 10 (yr 1) | — | 6 t/ac | (N-syn via Rhiz.) | cutting windows | Hay supply for livestock; per-year cuts |
| Cover crop mixes (crimson clover / rye / radish) | — | not harvested | Sep 1–Oct 5 (post-harvest) or interseed | — | — | N credit / OM | — | Compliance + stewardship tool (08 programs) |

\* All yields × soil class (A: 1.0, B: 0.88, C: 0.72) × planting fitness × season realization (04 formulas).

**Seed varieties:** each crop has 2–3 seed SKUs (early/mid/full-season; trait premium — e.g., pest-trait seed costs more but lowers insecticide need). SKU choice is a real agronomic trade.

**Rotation awareness:** planting corn-on-corn same field → +disease pressure & N demand modifier; soybean follow → N credit +15–30 lb. Published in crop guide. (Within one year each field is single-crop, but *which field* you plant what on reflects your rotation plan across seasons — seed bank & residue state persist in-state.)

---

## 3. Livestock Catalog

| Species | Units | Housing types | Feed types | Key cycle | Products |
|---|---|---|---|---|---|
| Layers (chickens) | 60 starter (open Q), flock up to 1,500 coop cap | Coop (capacity), range | Layer pellets, corn/soy scratch | ~18 mo laying life; hatchery chicks buyable (20 wk to lay) | Eggs (12–15 mo), spent hens |
| Broilers | Batch of 300–2,500 | Brooder/pen | Starter→grower→finisher rations | ~9 wk cycle (multiple batches/yr possible) | Meat (processor) |
| Beef cow-calf | 6–40 head | Pasture (+ hay barn) | Hay, pasture, winter supplement | Gestation 283d; calf crop | Calves (value at year end as stocker), cull cows |
| Feedlot finishers | 0–60 head | Pen | Corn-heavy finishing ration | 4–6 mo to finish | Graded carcass via processor |
| Sheep | 8–80 | Pasture | Hay/pasture | Gestation 150d; twins common | Lamb/mutton, wool (spring shear), milk niche excluded |
| Swine | 0–100 (sow 0–8) | Confinement barn (manure!) | Grower rations | Gestation 115d; litter 8–12 | Pork (processor), manure → fields (04) |

**Manure value table** (published): N-P-K per ton by species → links 05→04 economically.

**Bees:** up to 30 colonies; sugar syrup feed; mite treatment SKU; pollination contract fee schedule by crop/window (06).

---

## 4. Equipment Catalog

| Machine | Tier | Acre/hr class | Fuel L/hr | Price new | Wear cap notes |
|---|---|---|---|---|---|
| Utility tractor (75 hp) | T1 | light ops only | 7 | $28k | Start shed |
| Row-crop tractor (200 hp) | T2 | 6–8 ac/hr tillage | 18 | $95k | Needed for 16-row implements |
| Row-crop tractor (300 hp) | T3 | 9–12 | 26 | $160k | Late-game upgrade |
| Planter 8-row | T1 | 5 ac/hr | (tractor) | $18k | Start shed (used, cond 65) |
| Planter 16-row | T2 | 9 ac/hr | — | $65k | |
| Sprayer (pull-type) | T1 | 7 ac/hr | — | $22k | Calibration wear |
| Self-propelled sprayer | T3 | 14 ac/hr | — | $140k | |
| Combine (used class 7) | T1 | 4 ac/hr | 32 | $95k | Start shed (cond 60) — **deliberate bottleneck** |
| Combine (class 9) | T2 | 7 ac/hr | 45 | $240k | |
| Grain truck + trailer | T1 | 25 t loads | 0.35/km | $40k | Start shed: 1 |
| Second truck | — | — | — | $45k | |
| Baler + hay equip | T1 | — | — | $35k | Optional forage play |
| Skid loader | T1 | utility | 5 | $30k | Feed/yard work speed |
| Irrigation pivot (installed per field) | — | 0.25 in/day | pump $/hr | $120k/quarter | Sold *with* parcels mostly; retrofit option |
| Grain dryer (portable) | — | — | $/bu dried | $28k | Wet-harvest enabler |
| Implements: chisel plow, disk, anhydrous bar, spreader, planter attachments | | | | | Own condition fields |

**Contractor custom-hire market** (seeded): regional pool of combine crews with a **seasonal scarcity curve** — capacity books up as the regional harvest approaches, rates climb, and the pool can sell out if the agent leaves booking too late (09 §2). Rate card published dynamically via `get_market_prices` (not a flat static list).

---

## 5. Parcel Catalog (seeded listings, weekly refresh)

Fixed base set (~8 parcels) + rotating listings:

| Parcel | Acres | Soil | Price/Rent | Features |
|---|---|---|---|---|
| Home place (start lease) | 40 | B | $225/ac rent | Yard, shed, hopper |
| River bottom 80 | 80 | A | $5,200/ac buy | Flood risk flag (erosion/10) |
| Hill quarter | 160 | C | $3,400/ac buy | Low yield ceiling |
| Irrigated 120 | 120 | A+ | $6,800/ac | Pivot installed |
| CRP-ready strip | 35 | C | cheap | Program-eligible (08) |
| Dad's place (option) | 240 | B+ | $7,900/ac | Large; liquidity crusher |
| ... | | | | weekly adds (1–3 listings, seeded soil/rate) |

---

## 6. Supplier Catalog & Quote Rules

| Supplier | Items | Terms |
|---|---|---|
| Co-op (standard) | Seed, fert, chem, feed, fertilizer prepay program | Next-day delivery; bulk tiers at 10/25/50 units (−4/−7/−10%) |
| Chemical dealer | Crop protection SKUs | Quote negotiation seeded (FoodTruck-style: catalog → negotiate → accept) |
| Feed mill | Commercial rations, milk replacer | Strike-event exposure; COD if credit rating < C |
| Fuel terminal | Diesel (spot ticker + delivery fee) | Shock windows |
| Hatchery | Chicks, poults | Weekly delivery slots (order ahead) |
| Semen/embryo | Breeding stock genetics | Conception-rate tied to SKU quality |
| Vet | Services + pharma | Same-day if called before noon |

Programs/grants & insurance docs: `programs.json` + `documents/*.md` (08 §5) — full text documents, traps intact.

---

## 7. Event Catalog File

`events.json`: ~30 entries from 10 §4 with fields: id, class, visibility (instant/staged/slow), severity range, season windows, effect payload (which system + magnitude ranges), response playbook ids (for adaptability scoring), and alert texts. Balance knob: per-night hazard rates per class.

---

## 8. Catalog Versioning & Balance Harness

- Catalogs version with `config_id`; leaderboard rows tagged.
- Balance tools (dev): seed-sweep simulator runs the **lifecycle-test drivers** (14 — `survivalist`, `noop_loop`) across 200 seeds → distribution reports (NAV quartiles, bankruptcy rates, event frequencies) — informs coefficient tuning before each config freeze. These drivers are internal only; they never appear on the public leaderboard.
- **Publish policy:** catalogs are *public* (agent sees them; GitHub includes them). Only *seed selections* stay hidden.

---

*Next: [14-lifecycle-roadmap.md](14-lifecycle-roadmap.md) — lifecycle-test drivers, validation, and the post-v1 roadmap.*
