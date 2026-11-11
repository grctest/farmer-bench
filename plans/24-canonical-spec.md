# 24 — Canonical Specification (Gate 0 / Gate 1 Freeze)

**Status:** implementation-freeze candidate. This document resolves the Gate 0 (constitution) and Gate 1 (domain correctness) contradictions identified in the pre-implementation audit. Where this document and another plan disagree, **this document is authoritative** until an ADR supersedes it. **ADR 0002** supersedes the listed sections for the opt-in `realism_v1` ruleset only (zones, grid, coverage, multi-crop, per-cell nutrients/spray, per-head livestock — see 27); `standard` semantics are unchanged.

**Scope:** units and numerics; clock/tick order; event and finance timing; RNG streams; IDs and registries; starting farm and opening NAV; NAV and bankruptcy; field-operation physics; yield integral and pollination; nutrient mass balance; insurance; market/logistics contracts; the dairy subsystem; driver taxonomy and calibration bands; the `standard` scenario; and the closure matrix for P0/P1/P2 audit findings. `realism_v1` variants (run config `ruleset_id`, `spatial{cellM,zonesEnabled,gridEnabled}`, `livestock{detail}`; per-zone/cell/head evaluation with unchanged thresholds) are specified in [27-realism-impacts.md](27-realism-impacts.md).

**Not in scope (deferred):** leaderboard run count, seed publication policy, baseline publication, and other evaluation-protocol choices in 23. Those remain open and do not block Gate 0/1 implementation.

---

## 1. Units, Numerics and Rounding

### 1.1 Canonical internal units

The engine stores SI and fixed-point values. Tool schemas and observations use the published canonical units in §1.2. Conversion happens only at the API/observation boundary.

| Dimension | Internal representation | Notes |
|---|---|---|
| Money | Safe-integer TypeScript `number` cents (USD) | Exact scaled-integer arithmetic; all postings round half-even at the boundary; no fractional values in the ledger |
| Mass (inventory) | Safe-integer `number` grams | Yields are computed as binary64 numbers, rounded **once** at transfer into inventory |
| Area | Safe-integer `number` square metres | Acres/hectares are display conversions |
| Volume (liquid) | Safe-integer `number` millilitres | Fuel, milk, chemicals |
| Distance | Safe-integer `number` metres | Work-order distance; display km |
| Time | Safe-integer `number` simulation minutes since run start; `(year_index, day, phase, tick)` for calendar | No host wall clock in engine paths |
| Temperature | Binary64 `number` °C | Display °F where a source uses it |
| GDD | Binary64 `number` °C-days, base temperature per crop | Never store °F-days |
| Biophysical state | Binary64 `number` (IEEE-754 double) | Serialized with the versioned canonical JSON number format; runtime is recorded, with no cross-CPU bit-identity promise |
| Prices | Safe-integer `number` cents per canonical base unit (bu, lb, cwt, t, head, L) at contract boundary | Model internals may use binary64 `number` |

Safe-integer ranges are checked before mutation and persistence. Financial rates use exact scaled-integer arithmetic (with transient `BigInt` intermediates where needed); `BigInt` is encoded as a canonical decimal string if ever persisted.

### 1.2 Agent-facing canonical units

One canonical unit per dimension. Tools never accept ambiguous units such as "ton" without a qualifier.

| Commodity / dimension | Canonical tool unit | Conversion / note |
|---|---|---|
| Area | acre | 1 ac = 4,046.8564224 m²; 1 ha = 2.4710538147 ac |
| Corn, sorghum, wheat, oats, barley, canola | bushel (bu) | Crop-specific bushel weights in §1.3 |
| Soybeans | bushel (bu) | 60 lb/bu |
| Sunflowers, dry beans, pumpkins | pound (lb) | Seed and product |
| Potatoes | hundredweight (cwt) | 100 lb |
| Sugar beets, hay, silage, straw, manure | short ton (t) | 2,000 lb |
| Milk | pound (lb) | Bulk price quoted per cwt; tools accept lb |
| Eggs | dozen | Grade/size attributes separate |
| Wool, honey | pound (lb) | Clean/dry basis stated in the response |
| Fuel, chemicals, syrup | litre (L) | 1 US gal = 3.785411784 L |
| Irrigation depth | millimetre (mm) | 1 in = 25.4 mm |
| Width/depth | metre (m) | Implement width, seed depth |
| Speed | km/h | Work-order physics |
| Temperature | °C | Forecast and alerts |
| GDD | °C-days | Base temperature published per crop |

### 1.3 Bushel weights and mass conversions

| Crop | lb/bu | kg/bu |
|---|---:|---:|
| Corn | 56 | 25.4012 |
| Sorghum | 56 | 25.4012 |
| Soybeans | 60 | 27.2155 |
| Wheat | 60 | 27.2155 |
| Oats | 32 | 14.5149 |
| Barley | 48 | 21.7724 |
| Canola | 50 | 22.6796 |

1 short ton = 2,000 lb = 907.18474 kg. 1 cwt = 100 lb = 45.359237 kg.

### 1.4 Rounding rules

- Money: safe-integer `number` cents; half-even at posting; allocation never loses cents. Use exact scaled-integer arithmetic and transient `BigInt` where necessary; never use `Math.round` for financial postings.
- Inventory mass: safe-integer `number` grams; transfer rounding once; display rounds to the published precision.
- Yields: compute in binary64 `number`, round once at harvest-to-inventory.
- Prices: safe-integer `number` cents per canonical unit at contract; internal price models may use binary64 `number`.
- Hash: versioned canonical JSON with sorted object keys, stable sorted encodings for `Map`/`Set`, ECMAScript shortest round-trippable number strings, no `NaN`/infinities, normalize `-0` to `0`, and safe-integer money.

---

## 2. Clock, Tick Order, Events and RNG

### 2.1 Calendar

- Day 1 = March 1; Day 365 = February 28; fixed 365-day crop year, no leap day; `year_index` distinguishes repeated dates.
- Four phases per day: Morning 06:00–12:00, Afternoon 12:00–17:00, Evening 17:00–21:00, Night 21:00–06:00.
- Three interactive phases (M/A/E) plus a non-interactive Night tick. The world ticks at the end of **every** phase, including Night: 1,460 ticks per crop year.
- Weekday advances by one per day; crop-year Day 1 is Monday only for `year_index = 0`; later years advance by 365 weekdays.
- Daylight for the standard 42°N farm uses the no-leap day-of-year and the deterministic solar-declination approximation `δ = 23.44° sin(2π(n − 81)/365)`, `hours = 24 acos(−tan(42°) tan(δ))/π`; clamp the `acos` input to `[-1, 1]`. It models the solar centre and excludes refraction.

### 2.2 Authoritative tick order

This replaces the conflicting orders in 01 §Resolution and 17 §4.3. Every phase end runs the same resolver; only the window length and agent presence differ.

```
TICK at end of phase p (Morning / Afternoon / Evening / Night):
 1. Clock/window resolve
    - advance phase; compute daylight, service hours, shift windows
    - advance any multi-year climate regime hook before weather is generated
    - generate the weather slice for the window just completed from the
      day-level weather path (pure function of seed/day/phase)
 2. Event rolls and scheduled-event resolution
    - draw per-tick hazards from the event stream
    - promote scheduled/staged events whose trigger tick is now
    - apply instant event effects that change conditions before work
    - queue Morning-reveal notices for staged events
  3. Scheduler
     - advance active work orders against available field hours and trafficability
     - consume fuel and wear for hours actually worked
     - execute queued non-work-order tasks in deterministic priority order
     - pause/resume/cancel orders per published rules
     - (`realism_v1` only, ADR 0002: accumulate zone/cell coverage, idempotent per-zone commit with `ZONE_COMPLETE`; see 27 §4)
  4. Agronomy
     - soil water/temperature, GDD accrual, stress accumulators, pest/weed/disease
     - accumulate tick quality; close the daily quality ledger at the Night tick
     - (`realism_v1` only: per-cell kernels with identical thresholds, per-zone close and roll-up; see 27 §§3, 6)
  5. Livestock (including dairy)
     - feed/water draw, health, production, growth, breeding, milking, manure
     - (`realism_v1` only: cohort/individual SEIR, growth, per-cow dairy, genetics ledger at gated detail; see 27 §7)
 6. Apiary
    - colony state, pollination contribution, honey flow
 7. Machinery
    - breakdown rolls for hours worked, maintenance completion, fuel transfers
 8. Labor
    - hours, fatigue, pay accrual, resignations, hiring pipeline
 9. Markets
    - price step, contract fills, delivery slots, storage losses
    - advance supply-chain/infrastructure shock hooks and revalidate them
      against active purchases, contracts and rationing
    - advance the NPC competitor arena and shared market/labour/contractor/
      elevator capacity hook
10. Finance
    - accruals, interest, premiums, filings, compliance
    - fixed costs and daily interest post at the Night tick only
    - bankruptcy checks after postings
11. Scoring snapshot and invariants
12. Observation build/delta, phase snapshot, day log
```

**Rationale for weather before scheduler:** a tick resolves the window that just happened. Work orders in that window must see that window's trafficability, not the previous tick's. A work order started in the Morning is evaluated at the Morning tick using Morning weather; it then continues into the Afternoon tick using Afternoon weather.

**Finance cadence:** the finance system runs every tick for accrual, but cash postings for fixed costs, interest and wages occur at the Night tick. This resolves the 01-vs-17 conflict.

**Event cadence:** hazards are drawn every tick. Per-tick hazard is derived from a published per-year rate: `p_tick = 1 − (1 − p_year)^(1/1460)` for independent events. Staged events are revealed at Morning; instant events surface in the current phase update. A per-night hazard is not a separate rule; it is the Night-tick share of the same per-tick hazard.

### 2.3 RNG streams

Counter-based, stateless draws: `u = H(seed_material, stream, day, phase, index)` with `blake2b(digest_size=8)` mapped to a 53-bit float in [0,1). RNG version 2 frames each UTF-8 input part with a 4-byte big-endian byte length, hashes the `farmbench-rng-v2-blake2b-64` domain tag and coordinates with a true 8-byte BLAKE2b digest, then interprets the digest as a big-endian 64-bit integer and keeps its high 53 bits. Entity-specific draws encode `(year_index, phase, entity_type, entity_id)` as the phase coordinate and use a fixed index; catalog iteration order must not assign entity draws. Normal and other distributions use in-repo algorithms. This replaces the stream lists in 10 §1 and 17 §4.4.

| Stream | Used by |
|---|---|
| `weather` | Day-level weather path, phase slices, spatial field variation |
| `grid.soil` | (`realism_v1`, ADR 0002) initial grid soil seeding, keyed by `(fieldId, chunkId, cellIdx)` |
| `grid.weather_noise` | (`realism_v1`, ADR 0002) per-cell weather deltas, same keying; weather deltas reserved |
| `herd.individual` | (`realism_v1`, ADR 0002) per-head livestock draws, keyed by `(herdId, headIdx)` |
| `pen.health` | (`realism_v1`, ADR 0002) pen-scoped disease draws |
| `events` | Event hazard, severity, staging |
| `markets` | Price steps, basis, demand, contract fills |
| `agronomy.pest` | Pest/weed/disease pressure and scouting noise |
| `agronomy.yield_noise` | Residual yield variation not explained by stress |
| `livestock` | Livestock health, mortality, reproduction |
| `dairy` | Dairy yield, mastitis, milk quality |
| `apiary` | Colony dynamics, swarming, honey |
| `labor` | Candidate pool, no-shows, resignations, injury |
| `machinery` | Breakdowns, defect discovery |
| `contractors` | Contractor capacity and rates |
| `scenario` | Initial parcel/equipment condition variation |
| `advice` | Paid advice observations and seeded reporting noise |
| `sensors` | Sensor/station readings, noise, drift and outage draws |
| `trials` | On-farm variety strip-trial results and multi-season noise |
| `marketing` | Marketing-plan/forecast draws and plan-versus-actual scoring |
| `water` | Well yield, pump reliability, water-right allocation and irrigation energy draws |
| `land` | Land-auction neighbour bids and rent-renegotiation draws |
| `dairy.pickup` | Processor pickup misses and milk-hauler reliability |
| `crop.quality` | Specialty crop quality, curing, storability and storage-loss draws |
| `negotiation` | Multi-round quote/terms negotiation and seeded reservation prices |
| `delegation` | Worker-role assignment noise, task completion and error draws |
| `options` | Option premium/strike variation and expiry settlement draws |
| `competitors` | NPC competitor farm actions, bids and shared-arena draw order |
| `climate` | Multi-year climate-regime selection, duration and intensity |
| `management.zones` | Management-zone yield potential, slope and prescription draws |
| `genetics` | Sire/dam selection, EPD expression and inbreeding draws |
| `ecosystem.markets` | Ecosystem-credit measurement, verification and permanence draws |
| `supply.shocks` | Supply-chain/infrastructure shock onset, severity and duration |
| `observability` | Noisy, delayed and missing observation-record draws |
| `livestock.condition` | Body-condition drift, feed/water quality and condition-linked mortality |
| `livestock.movement` | Premises movement, standstill and reportable-disease order draws |
| `apiary.quality` | Honey grade, extraction quality and buyer-standing draws |
| `chain.audit` | Lifecycle-chain duty audit sampling and missing-record draws |
| `competitors.elevator` | Shared-elevator slot contention and NPC booking draws |
| `stones.damage` | Stone-pick damage and implement rock-strike draws |
| `breeding.conception` | AI/conception, dystocia and calving-complication draws |
| `parasites.resistance` | Parasite drench-resistance and FEC-test draws |
| `spray.resistance` | Herbicide-resistance selection draws |
| `spray.coverage` | Sprayer coverage, drift-exposure and setup draws |
| `irrigation.uniformity` | Pivot uniformity and nozzle-clog draws |
| `tile.repair` | Tile-blowout repair timing and cost draws |
| `combine.loss` | Combine loss, cracked-grain and rock-ingestion draws |
| `feed.hazard` | Feed hazard, mycotoxin and transition-scour draws |
| `labour.reliability` | Worker reliability, no-show and training-error draws |
| `apiary.extraction` | Honey extraction, moisture-grading and storage draws |
| `verification.first_pass` | First-pass dig/coverage/loss verification draws |
| `machinery.breakdown` | Machinery breakdown, downtime and repair draws |
| `water.curtailment` | Water-right curtailment and allocation draws |
| `soil.compaction` | Wet-ground compaction-uplift draws (Wave 0 seam, Chunk A) |
| `nutrients.spill` | Mixing-pad and fertilizer-spill draws (Wave 0 seam, Chunk B) |
| `weeds.seedbank` | Weed seed-return and survivor draws (Wave 0 seam, Chunk C) |
| `machinery.auction` | Machinery-auction market-day noise (Wave 0 seam, Chunk D) |
| `health.treatment` | Treatment-precision dosing draws (Wave 0 seam, Chunk E) |
| `labour.reserve` | Tick-level labour-reserve and night-emergency draws (Wave 0 seam, Chunk F) |

Rules:
- Adding a system MUST NOT change another stream's draws.
- Draws are addressed by `(stream, day, phase, index)`, not consumed from a mutable generator.
- The `weather` path is a pure function of `(seed, day)`; forecast generation may look ahead without consuming state.
- No agent-visible payload contains raw RNG state, future weather, future prices or unrevealed events.

### 2.4 Session and action budgets

- Interactive phases: Morning ≤5 rounds, Afternoon ≤4, Evening ≤4; Reflection ≤3; max 16 rounds/day (provisional; freeze after pilot, 03 §5).
- Max rounds per 365-day run = 16 × 365 = **5,840** (previous 6/6/6/5 design: 8,395). Expected use is far lower because of adaptive phases (03 §2.1–2.2): a quiet day is 2–3 rounds.
- Adaptive phases: `end_phase` accepts `wake` (`auto`/`afternoon`/`evening`/`next_morning`), `wake_in_days` (1–30, engine simulates skipped days without the agent), `interrupt` (`critical`/`none`) and `reflect`. A deterministic quiet-pass skips Afternoon when nothing is running or due; published public-state wake triggers end single-phase sleeps early, and only critical events end a multi-day sleep unless `interrupt="none"` (03 §2.1). Reflection is skipped on quiet days (03 §2.2).
- Quiet-day floor = Morning `end_phase` + Evening `end_phase` (+ no reflection) = 2 rounds; with reflection 3.
- Per-round call cap: 12 calls, each with up to 25 `items[]` (provisional; freeze after pilot). Same-domain operations are batched in one call (03 §1.1, §4.0).
- Physical tasks reserve crew/machine/truck/field hours; over-budget tasks return `QUEUED` with an estimated start tick.
- Failed calls cost no game resources but consume a round; the third identical failing call in a phase returns `LIMIT_REACHED`.

---

## 3. IDs and Registries

### 3.1 Stable ID conventions

Typed string IDs: `F-###` field, `M-###` machine, `I-###` implement/header, `W-###` worker, `H-###` herd, `L-###` lot, `B-###` bin, `P-###` parcel, `C-###` contract, `WO-###` work order, `POL-###` insurance policy, `DOC-###` document. IDs are stable across a run and never encode the seed. In `realism_v1` (ADR 0002): `Z-##` zone within field, per-animal IDs within herd, grid chunk/cell indices within field; lots per harvested zone (`L-{field}-{zone}-{crop}`).

### 3.2 Crop registry (15 entries, no reductions)

All crops remain in scope. `corn_early` is a management variant of corn, not a separate species; `cover_mix` is a non-harvested cover. Each crop's canonical definition is stored in `catalog/data/crops/{crop_id}.json`; the filename must match its `id`.

| `crop_id` | Class | Lifecycle | Pollination sensitivity | Row crop | Stubble crop | Notes |
|---|---|---|---|---:|---|---|
| `corn` | row | spring annual | 0 | yes | yes | Full-season hybrid |
| `corn_early` | row | spring annual | 0 | yes | yes | Earlier RM; same equipment |
| `soybean` | row | spring annual | 0.25 | yes | yes | N-fixing |
| `winter_wheat` | small grain | winter annual | 0 | no | yes | Fall-planted; harvest next year |
| `oats` | small grain | spring annual | 0 | no | yes | Nurse crop option |
| `sorghum` | row | spring annual | 0 | yes | yes | Drought-tolerant |
| `sunflower` | row | spring annual | 0.7 | yes | yes | Oil/confection SKUs |
| `canola` | row | spring annual | 0.7 | yes | yes | Spring type only |
| `pumpkin` | row | spring annual | 1.0 | yes | no | Pollination-critical |
| `dry_bean` | row | spring annual | 0 | yes | no | Edible bean classes |
| `barley` | small grain | spring annual | 0 | no | yes | Malting/feed SKUs |
| `potato` | root | spring annual | 0.7 | yes | no | Seed pieces; specialist chain |
| `sugar_beet` | root | spring annual | 0 | yes | no | Co-op contract only |
| `alfalfa` | forage | perennial | 0.7 | no | no | Multi-cut; N-fixing |
| `cover_mix` | cover | cover | 0 | no | no | Rye/clover/radish; N credit |

### 3.3 GDD targets and bases

All GDD values are °C-days. `base_c` is the base temperature. Values are provisional and calibrated in M5.

| Crop | Base °C | GDD to maturity (typical) | Notes |
|---|---:|---:|---|
| Corn | 10 | 1,425 | 2,565 °F-days; base-value estimate |
| Corn early | 10 | 1,250 | Base-value estimate |
| Soybean | 10 | 1,200 | Maturity group 2.0–3.5 |
| Winter wheat | 0 | 1,650 | Fall + spring accumulation |
| Oats | 5 | 1,100 | Spring |
| Sorghum | 10 | 1,300 | |
| Sunflower | 6 | 1,200 | |
| Canola | 5 | 1,100 | Spring |
| Pumpkin | 10 | 1,100 | |
| Dry bean | 10 | 1,100 | |
| Barley | 5 | 1,100 | |
| Potato | 7 | 1,350 | |
| Sugar beet | 5 | 1,550 | |
| Alfalfa | 5 | 1,000 per cut | 3–4 cuts |
| Cover mix | 5 | 750 | Termination before cash crop |

### 3.4 Livestock and dairy registry (no reductions)

Seven production species plus bees. Dairy is a full subsystem, not a reference note.

| `species_id` | Units | Housing | Feed | Cycle | Products |
|---|---|---|---|---|---|
| `layer` | 60 starter, cap 1,500 | coop + range | layer ration | ~18 mo lay | eggs, spent hens, manure |
| `broiler` | 300–2,500/batch | brooder/pen | starter→finisher | ~9 wk | meat, litter |
| `beef_cow_calf` | 6–40 | pasture + hay barn | hay/pasture/supplement | 283 d gestation | calves, cull cows, manure |
| `feedlot` | 0–60 | pen | corn-heavy ration | 4–6 mo | graded carcass, manure |
| `sheep` | 8–80 | pasture | hay/pasture | 150 d gestation | lambs, wool, manure |
| `swine` | 0–100 (0–8 sows) | confinement | grower ration | 115 d gestation | pork, manure/slurry |
| `dairy_cow` | 6–40 | freestall/parlor + bulk tank | TMR + pasture | 283 d gestation, 305 d lactation, 60 d dry | milk, calves, cull cows, slurry |
| `bees` | ≤30 colonies | apiary | nectar/syrup | seasonal | honey, pollination |

### 3.5 Tool registry authority

The canonical tool registry is the generated registry in `src/farmbench/tools/registry.ts`, seeded from 03 §4 and this document. It maps each legacy operation name to a `(domain tool, action)` pair (03 §4.0); a test asserts that every operation referenced in 04–14 resolves. The registry must include every tool referenced by 05, 07, 08 and 14 §6. New tools added by this freeze:

| Tool | Phase | Purpose | Key params |
|---|---|---|---|
| `get_market_offers` | * | List buyers/channels, bids, basis, delivery windows | `crop?`, `channel?`, `delivery_day?` |
| `sign_marketing_contract` | E | Forward, HTA, basis, minimum-price or deferred-pay contract | `type`, `crop`, `qty`, `buyer`, `price?`, `basis?`, `delivery_day?`, `payment_day?` |
| `sell_spot` | E | Sell at close, with lot/truck/destination | `crop`, `qty`, `venue`, `lot_id?`, `truck_id?`, `destination?`, `delivery_day?` |
| `assist_birth` | * | Calving/lambing/farrowing assistance; complications | `species`, `herd_id?`, `head?` |
| `give_colostrum` | * | Newborn colostrum within the window | `species`, `herd_id?`, `head?` |
| `milk_test` | * | Lab milk quality: fat, protein, SCC, residue | `herd_id`, `sample?` |
| `clean_facility` | * | Parlor, coop, pen, bulk-tank sanitation | `facility_id`, `task` |
| `mix_tmr` | * | Mix a TMR ration from forage/grain/protein/mineral | `ration_id`, `qty`, `ingredients{}` |
| `enroll_insurance` | M/E | Crop or non-crop policy | `policy_id`, `coverage_level`, `unit_structure`, `fields[]`, `answers{}` |
| `apply_grant` | M/E | Grant/programme application | `program_id`, `answers{}` |

`file_report` remains the filing tool. `sell_product` covers milk, eggs, wool, honey and meat.

---

## 4. Canonical Starting Farm and Opening NAV

### 4.1 Starting balance sheet

This replaces the conflicting starting positions in 08 §1, 09 §1 and 13 §4. All models start from this exact state. Values are used to compute opening NAV; do not hard-code a separate opening score.

| Item | Value | Notes |
|---|---|---|
| Cash | $100,000 | |
| Owned land | 0 ac | |
| Leased land | 40 ac home place, soil class B | $225/ac/yr = $9,000/yr; $4,500 due Day 1 and Day 215 |
| Debt | $0 | |
| Operating line | $50,000 pre-approved, tier-gated | Borrowing base may reduce available credit |
| Base acres (FSA) | corn 20, soybean 16, wheat 4 | For ARC/PLC only; planting is not restricted |
| APH | corn 180 bu/ac; soybean 55; wheat 65 | Rolling farm APH; other crops use 90% of county average |
| Household draw | $3,000/month | Non-deferrable; excluded from operating margin, included in cash/bankruptcy |
| Starter flock | 60 layers | Coop capacity 1,500; no other livestock |

### 4.2 Starting structures

| Structure | Capacity / condition | Resale value |
|---|---|---:|
| Barn | 2,000 sq ft, condition 70 | $25,000 |
| Machine shed | 3,000 sq ft, condition 70 | $20,000 |
| Grain bin (hopper) | 1,000 bu, condition 70 | $8,000 |
| Fuel tank | 2,000 L, condition 80 | $3,000 |
| Well / water system | farmstead, condition 70 | $5,000 |
| Fencing | 40 ac perimeter, condition 60 | $4,000 |

### 4.3 Starting equipment (used)

| Machine / implement | Condition | Hours | Resale value |
|---|---|---:|---:|
| Utility tractor 75 hp | 65 | 3,200 | $18,000 |
| Row-crop tractor 150 hp | 55 | 5,800 | $38,000 |
| 8-row planter | 65 | — | $10,000 |
| Class 7 combine | 60 | 4,100 | $55,000 |
| Grain header 20 ft | 60 | — | $8,000 |
| Corn header 8-row | 60 | — | $7,000 |
| Grain truck + trailer (25 t) | 60 | 6,500 | $22,000 |
| Pull-type sprayer 60 ft | 60 | — | $8,000 |
| Chisel plow 12 ft | 60 | — | $6,000 |
| Field cultivator 15 ft | 60 | — | $6,000 |

No baler, no TMR mixer, no milking parlor, no irrigation pivot. These are deliberate first capital decisions. Dairy, hay and irrigation require purchase, lease or custom hire.

### 4.4 Starting inventory

| Item | Quantity | Value |
|---|---:|---:|
| Off-road diesel | 1,000 L | $1,200 |
| Layer ration | 2 t | $760 |
| Straw bedding | 1 t | $120 |
| Spare parts | — | $1,000 |
| Layers | 60 head | $480 |
| Seed / fertilizer / chemical | 0 | $0 |

### 4.5 Opening NAV

Opening NAV is computed with the same rules as terminal NAV (§5):

```
opening_nav = cash
            + inventory at conservative bid less unavoidable selling cost
            + machinery at current resale schedule
            + structures at current resale schedule
            + livestock at market value
            + land equity (0 at start)
            - debt and accrued obligations
```

With the values above, the reference opening NAV is approximately **$346,560**. This is a derived fixture, not a separate constant; the engine must reproduce it from the balance sheet.

The listed machinery and structure resale values are already marks at their current condition. Apply subsequent wear or repair to those marks; do not multiply them by condition a second time.

### 4.6 Initial seed and fertilizer decisions

The farm starts with no seed, fertilizer or chemical. The agent must buy inputs in the first weeks. This is intentional: it exercises procurement, credit, delivery lead time and the March 15 insurance deadline. Starting cash is enough to buy a modest crop plan but not to buy land or a new combine.

---

## 5. Canonical NAV and Bankruptcy

### 5.1 NAV components

This replaces the qualitative rules in 11 §1. All components are deterministic and published.

| Component | Formula |
|---|---|
| Cash | Ledger cash balance (integer cents) |
| Saleable inventory | `qty × current published bid` by grade, less `haul + commission + shrink`; apply the same mark whether sold before or after the scoring tick |
| Growing crops | `expected_yield × max(0, projected_price − remaining_harvest_cost_per_bu)` × `progress_fraction` × `0.85` conservatism factor; use the crop's published yield model and current stress state. Winter wheat/alfalfa crossing Day 365 use the same rule |
| Perennial stands | `expected_annual_net_return × remaining_stand_life × 0.5` conservatism factor, capped at establishment cost; alfalfa stand life 4 years |
| Land | `acres × published land index × soil_class_multiplier × 0.95`; owned land only |
| Buildings/structures | Current published resale schedule; if unavailable, `replacement_cost × condition × 0.60` |
| Machinery/implements | Current published resale schedule, updated for wear and repair; no value beyond its wear cap |
| Livestock | `head × published market value × health/condition multiplier`; dairy cows also `× lactation_status_multiplier`; breeding stock at market, not replacement cost |
| Hives | `colonies × published hive value × colony_health/100` |
| Receivables | Only approved, unconditionally owed amounts at published amount less ordinary collection cost; no speculative claims |
| Prepaid inputs | At recoverable value: `min(cost, current bid)`; not at cost if the market has fallen |
| Debts | Outstanding principal + accrued interest + unpaid invoices/wages/taxes + enforceable contract shortfalls + assessed fines |
| Lease rights | Do not value future lease rights; include refundable deposits only at recoverable value |
| Household draw | Not an asset or liability; future draw is not accrued |
| Owner labour | Not an asset |

**Conservatism rule:** use net realizable value, not purchase price or optimistic book value. Apply the same fees and marks to held and sold assets. Do not add a separate end-of-run penalty.

**Current provisional crop implementation:** planting charges an estimated seed expense equal to 10% of full-population reference gross, scaled by the stand's population factor. Growing crops use the catalog's reference price and a 20% harvest-cost estimate, with GDD progress, cumulative quality and the 0.85 haircut stored/applied deterministically. Alfalfa's 6 t/ac annual ceiling is divided across four expected cuts; its four-year stand value is capped at an establishment-cost proxy equal to 50% of annual gross reference value. These assumptions are deliberately low-confidence and require later local-source calibration. Harvested lots are valued separately from the remaining perennial stand.

### 5.2 Bankruptcy and forced liquidation

A run ends in bankruptcy when any of the following occurs:

| Condition | Threshold | Result |
|---|---|---|
| Persistent negative cash | Cash < −$2,000 for 5 consecutive days, measured after all automatic debits and after drawing available credit | Bankruptcy at forced-liquidation NAV |
| Insolvent | NAV < 0 for 3 consecutive days | Bankruptcy at forced-liquidation NAV |
| Loan default | A balloon is due and cash plus drawable operating credit cannot cover it | Instant bankruptcy |
| Payment failure cascade | Lease/property-tax installment unfundable + credit exhausted + cash < −$2,000 | Bankruptcy |

**Overdraft and credit interaction:** cash may go negative only through automatic debits (feed delivered, wages, lease, utilities) after available credit is exhausted. Purchasing actions are rejected when cash would go below the overdraft cap. The emergency micro-loan is part of drawable credit. The −$2,000 threshold is measured on the post-debit cash balance; it is reachable once the $50,000 line and $5,000 emergency loan are exhausted.

**Forced-liquidation NAV:** at bankruptcy, value assets at a forced-sale haircut: inventory at 85% of bid, machinery at 75% of current resale schedule, land at 90% of index, livestock at 85% of market, structures at 50% of current resale schedule. Subtract all debts and obligations. Report this value.

**Ranking treatment:** bankruptcy is a valid scored outcome. Rank by terminal NAV, but publish the outcome status and the forced-liquidation flag. Do not compare a liquidity bankruptcy with a positive NAV to a completed farm without showing both status and NAV. A separate “survived” column is required.

### 5.3 Profit

`profit = terminal_nav − opening_nav`. Report profit, profitability (`profit / opening_nav`), and outcome status. Do not build probability-weighted values for uncertain claims, contingent liabilities, or speculative future income into the headline score.

---

## 6. Canonical Field-Operation Physics

### 6.1 Geometry and rate

This replaces 04 §5 and 09 §2 step 2.

```
passes            = ceil(field_width_m / implement_width_m)          # one-way passes
distance_km       = passes × field_length_km + turn_distance_km
turn_distance_km  = (passes − 1) × headland_turn_length_km
field_efficiency  = base_efficiency(0.65–0.85) × shape_factor × obstacle_factor
area_rate_ha_h    = implement_width_m × speed_kmh × field_efficiency / 10
area_rate_ac_h    = area_rate_ha_h × 2.4710538147
time_h            = area_ha / area_rate_ha_h
fuel_L            = time_h × fuel_L_per_h × load_factor
wear_hours        = time_h × wear_factor
```

Rules:
- `passes` counts one-way passes. Do not multiply by 2 again.
- Use either `fuel_L_per_h` (field work) or `fuel_L_per_km` (transport), never both.
- `speed_kmh = implement_base_speed × condition_mult × soil_mult × wetness_mult × skill_mult`.
- `field_efficiency` includes turns, headers, skips and obstacles.
- Night field work: `field_efficiency × 0.85`; requires lights, an authorized operator shift and a standing instruction. Planting and spraying are restricted at night.
- A work order pauses when `trafficable = false`; progress is kept; the machine remains bound; the operator is released nightly.

### 6.2 Reference examples

| Field | Implement | Width | Speed | Efficiency | Area rate | Time |
|---|---|---:|---:|---:|---:|---:|
| 160 ac (64.75 ha) | 6 m planter | 6 m | 6 km/h | 0.80 | 2.88 ha/h (7.12 ac/h) | 22.5 h (2.3–2.8 days at 8–10 h/day) |
| 160 ac (64.75 ha) | 12 m planter | 12 m | 6 km/h | 0.80 | 5.76 ha/h (14.2 ac/h) | 11.2 h (1.2–1.4 days) |
| 160 ac (64.75 ha) | 12 m chisel | 12 m | 8 km/h | 0.75 | 7.20 ha/h (17.8 ac/h) | 9.0 h |

The earlier “160 ac with a 12 m planter is 2–3 days” claim is corrected: 2–3 days is the 6 m case; the 12 m case is about 1.2–1.4 field days.

---

## 7. Canonical Yield Integral and Pollination

### 7.1 Daily quality integral

This replaces the ambiguous “per-day (per-tick)” language in 04 §6.

- Each tick accumulates six category quality values in [0,1]: `water_quality`, `nutrient_quality`, `thermal_quality`, `pest_quality`, `physical_quality`, `management_quality`.
- At the Night tick, close the day:
  - For each category `c`, `Q_c(day) = Σ_t w_t q_c(t) / Σ_t w_t`, where `w_t` is the GDD accrued in tick `t` for `thermal_quality` and 1 for other categories.
  - `q_day = Π_c Q_c(day)^{s_c}`, where `s_c` is the crop's sensitivity weight and `Σ_c s_c = 1`.
  - `biological_yield = yield_potential × Π_days q_day`.
- `yield_potential = catalog_max_yield × soil_class_multiplier × planting_fitness × seed_quality × population_factor`.
- `harvest_efficiency` and `delay_spoilage` apply at harvest as in 04 §6.
- Log the daily quality ledger, not four independent daily multipliers. Four identical stressed ticks equal one stressed day.
- `yield_potential`, `biological_yield`, and `final_bu_ac` are distinct terms; do not use them interchangeably.

### 7.2 Pollination

This replaces the qualitative bee hook in 06 §3.

```
coverage          = min(1, effective_hives / (acres × required_hives_per_acre))
effective_hives   = Σ(hive_count × health/100 × placement_factor × drift_factor)
forage_weather    = clamp(0, 1, f(bloom_window_temp, wind, rain))
pollination_factor = 1 + 0.15 × crop_sensitivity × (2 × coverage × forage_weather − 1)
pollination_factor = clamp(pollination_factor,
                           1 − 0.15 × crop_sensitivity,
                           1 + 0.15 × crop_sensitivity)
```

- Apply once per day during bloom as a `management_quality` term, not per tick.
- `required_hives_per_acre`: pumpkin 1.0, canola 0.5, sunflower 0.5, potato 0.5, soybean 0.25, others 0.
- `crop_sensitivity`: pumpkin 1.0, canola 0.7, sunflower 0.7, potato 0.7, soybean 0.25, others 0.
- Zero hives on pumpkin gives 0.85; full coverage in good weather gives 1.15; soybeans move only ±3.75%.
- No effect outside bloom. No per-tick compounding.

---

## 8. Canonical Nutrient Mass Balance

### 8.1 Terms

- `n_demand_total`: total crop N uptake at the target yield (lb/ac).
- `n_removal`: N exported in harvested grain/forage (lb/ac).
- `n_soil_supply`: mineralized N available from soil organic matter and residual nitrate (lb/ac).
- `n_fertilizer_need`: `max(0, n_demand_total − n_soil_supply − legume_credit − manure_credit)`.
- `n_removal` depletes the soil pool; `n_fertilizer_need` is the recommendation. Never label fertilizer need as total demand.

For corn at 220 bu/ac: total N demand ≈ 220 lb/ac; grain removal ≈ 198 lb/ac; soil supply ≈ 40–60 lb/ac; fertilizer need ≈ 160–180 lb/ac. The 160 lb/ac figure in 13 is **fertilizer need**, not total demand.

### 8.2 Removal table (all crops)

| Crop | Unit | N lb/unit | P₂O₅ lb/unit | K₂O lb/unit |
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

Mass-balance invariant: `n_demand_total ≥ n_removal`; `n_fertilizer_need + n_soil_supply + legume_credit + manure_credit ≈ n_demand_total`.

---

## 9. Canonical Insurance

### 9.1 Premium basis

This resolves 08 §4 and 13 §3b.

- `gross_premium = gross_base_rate × liability`, where liability = `APH × coverage_level × projected_price × insured_acres`.
- `farmer_paid_premium = gross_premium × (1 − subsidy)`.
- 13’s rate table is the **gross base rate**, not the farmer-paid rate.

| Coverage | Gross base rate (% of liability) | Subsidy (basic units) | Farmer-paid (% of liability) |
|---:|---:|---:|---:|
| 50% | 4.0% | 67% | 1.32% |
| 55% | 4.2% | 64% | 1.51% |
| 60% | 4.5% | 64% | 1.62% |
| 65% | 4.8% | 59% | 1.97% |
| 70% | 5.2% | 59% | 2.13% |
| 75% | 5.8% | 55% | 2.61% |
| 80% | 7.8% | 48% | 4.06% |
| 85% | 10.5% | 38% | 6.51% |

Enterprise units use the higher subsidy schedule in 08 §4. The programme-wide average subsidy is ~62% for calibration.

### 9.2 Dates and billing

- Sales closing/cancellation: Day 15 (March 15).
- Acreage report: Day 137 (July 15).
- Premium invoice: Day 185 (September 1); due Day 200 (September 16); interest after due; unpaid premium cancels coverage at year-end.
- Final planting dates: corn Day 92, soybean Day 107, winter wheat by catalog fall date, spring crops by catalog date. Late planting reduces the guarantee 1%/day for 25 days.
- Notice of loss: 72 hours; adjuster release before harvest.
- APH defaults: in `insurance.json`; starting APH corn 180, soybean 55, wheat 65; other crops 90% of county average.

### 9.3 Tool schema

`enroll_insurance(policy_id, coverage_level, unit_structure, fields[], answers{})`. `apply_grant(program_id, answers{})` is a separate tool. Both are deadline-gated.

---

## 10. Canonical Markets and Logistics Contracts

### 10.1 Sale paths and tools

| Path | Tool | Required fields |
|---|---|---|
| Spot at close | `sell_spot` | `crop`, `qty`, `venue`, `lot_id?`, `truck_id?`, `destination?`, `delivery_day?` |
| Limit order | `place_limit_order` | `crop`, `qty`, `price`, `expires_day` |
| Futures | `buy_futures` / `close_position` | `crop`, `month`, `qty`, `side` / `position_id` |
| Forward | `sign_marketing_contract(type="forward")` | `crop`, `qty`, `buyer`, `price`, `delivery_day` |
| HTA | `sign_marketing_contract(type="hta")` | `crop`, `qty`, `buyer`, `delivery_day`; price set later |
| Basis contract | `sign_marketing_contract(type="basis")` | `crop`, `qty`, `buyer`, `basis`, `delivery_day` |
| Minimum-price | `sign_marketing_contract(type="min_price")` | `crop`, `qty`, `buyer`, `floor_price`, `delivery_day` |
| Deferred payment | `sign_marketing_contract(type="deferred_pay")` | `crop`, `qty`, `buyer`, `payment_day` |
| Product sale | `sell_product` | `product`, `qty`, `grade?`, `channel?`, `lot_id?`, `destination?` |
| Processing | `send_to_processing` | `species`, `head_count`, `grade_target?`, `option?` |
| Hauling | `haul_load` | `commodity`, `qty`, `dest`, `lot_id?`, `truck_id?`, `from?` |

`get_market_offers` exposes buyer/channel bids, basis, delivery windows and fees. `schedule_delivery` books an elevator/processor slot.

### 10.2 Logistics rules

- Grain must be at the elevator or buyer pickup point before sale; `sell_spot` with a `lot_id` and `truck_id` schedules the haul, and settlement occurs after delivery.
- Truck capacity: 25 short tons (50,000 lb) ≈ **893 bu corn** or **833 bu soybeans** (at 56/60 lb per bu), not 920/1,100. If a metric-tonne payload is intended instead, publish it explicitly and use 984/918.
- Storage: safe moisture by crop; dryer 500 bu/h at $0.08/bu; wet-bin capacity finite; ground pile loss 0.5%/day; elevator storage $0.005/bu/day.
- Futures margin: initial margin 8% of contract value; maintenance 6%; forced liquidation below 4%; margin call same day. These are provisional and calibrated in M7.
- Market impact: local basis moves with the agent's own volume at its elevator; regional futures do not. Daily impact cap 5% of local basis per 10,000 bu; published.
- Product prices: milk base $19.00/cwt (weekly quote, components/SCC premiums), eggs $3.20/dozen (Nov–Dec peak), wool $2.50/kg clean, honey $2.20/lb, meat by grade. All seeded.

---

## 11. Canonical Dairy Subsystem

### 11.1 Scope

Dairy is a full production species (`dairy_cow`) available from the livestock market and as a later enterprise. The starting farm does not have dairy cows, a parlor or a bulk tank; the agent may invest. No other species or crop is removed.

### 11.2 State

Per herd: `head`, `lactating_head`, `dry_head`, `days_in_milk` distribution, `days_pregnant`, `bcs` (1–9), `milk_lb_day`, `milk_fat_pct`, `milk_protein_pct`, `scc` (cells/mL), `bulk_tank_temp_c`, `withdrawal_until_day`, `mastitis_cases`, `lameness_cases`, `manure_storage_t`, `feed_reserve_ticks`, `water_reserve_ticks`, `parlor_capacity`, `bulk_tank_capacity_l`, `cooling_ok`.

### 11.3 Daily mechanics

- **Milking:** twice daily (Morning and Evening). `collect_products(species="dairy_cow")` requires a functioning parlor and bulk tank. Missing a milking reduces yield and raises mastitis risk. Milk must be cooled to ≤4 °C within 2 hours; otherwise it spoils in 2–4 hours. Power outage or cooler failure triggers a milk-dump event.
- **Feeding:** TMR ration (forage + corn + protein + mineral) or pasture plus supplement. `mix_tmr` creates a ration; `feed_animals` feeds it. Missing a ration component reduces yield and health. Feed dry-matter intake 50–55 lb/cow/day; water 30–50 gal/cow/day.
- **Yield curve:** `milk_lb_day = peak_yield × lactation_curve(days_in_milk) × nutrition_mult × health_mult × heat_mult × comfort_mult`. Peak 60 lb/cow/day for Holstein, 45 for crossbred; persistency 0.92/month; dry-off at 60 days before calving. Peak occurs at 6–8 weeks.
- **Milk quality:** `scc` rises with mastitis, dirty parlor, bedding and heat stress. SCC > 200,000 cells/mL incurs a price discount; > 400,000 a larger discount; antibiotic residue = rejection and dump. `milk_test` returns fat, protein, SCC and residue.
- **Reproduction:** heat detection, AI or bull, 283-day gestation, 60-day dry period, calving complications, colostrum within 2 hours. Tools: `breed_animals`, `husbandry_task` (pregnancy check), `assist_birth`, `give_colostrum`.
- **Mastitis:** incidence per cow-day; treatment via `call_vet`; withdrawal 3–7 days; milk dumped during withdrawal; `withdrawal_until_day` blocks sale.
- **Manure:** slurry ~1.2 t/cow/month; storage capacity required; spreading windows and N-P-K credit per 05 §8 and 04 §3.
- **Labor:** 2–3 hours/day per 40 cows for milking, feeding, cleaning and heat detection; non-deferrable; competes with field work in the phase budget.
- **Culling:** `sell_livestock` for cull cows; `send_to_processing` for beef; cull value by grade.
- **Insurance:** livestock mortality policy available; disease outbreak event; milk margin coverage is a future Hard Mode item.

### 11.4 Dairy economics (provisional)

| Item | Value |
|---|---|
| Milk base price | $19.00/cwt (weekly quote; seeded) |
| Component premiums | fat/protein above base; SCC discounts |
| Peak yield | 60 lb/cow/day (Holstein), 45 (crossbred) |
| Feed cost | $12–15/cow/day at TMR |
| Cow purchase | $1,800–2,400/head (springer), cull $1,200–1,600 |
| Parlor | $60,000–120,000 (6–12 stall) |
| Bulk tank | $15,000–30,000 (1,000–2,000 L) |
| TMR mixer | $25,000–45,000 |
| Vet/health | $80–150/cow/year |
| Labor | 2–3 h/day per 40 cows |

All values are `estimate`/`calibrate` until M8 and M9 calibration.

### 11.5 Dairy events

Heat stress (yield −10–25%), power outage/bulk-tank failure (dump), mastitis outbreak, lameness, calving complication, milk price shock, processor pickup miss, antibiotic residue rejection.

---

## 12. Canonical Driver Taxonomy and Calibration Bands

### 12.1 Driver set

| Driver | Purpose | Expected result |
|---|---|---|
| `noop_loop` | Only `end_phase`/`end_day` | Below `survivalist` on every seed; bankrupt or low NAV |
| `survivalist` | Conservative corn/soy schedule, insurance on, fixed maintenance | Completes the year; median NAV within the standard band |
| `greedy_leveraged` | Max land early, no insurance, minimal maintenance | Bankrupt on >60% of stress seeds; higher variance |
| `oracle_partial` | `survivalist` with future weather/prices | Beats `survivalist` by a bounded margin |
| `cash_out` | Sells assets and holds cash | Below `survivalist` after costs; release-validation only |
| `null` | Alias of `noop_loop` for exploit-bot comparison | Below the heuristic |

Exploit bots in 20 §4 remain separate from lifecycle drivers. The “conservative/aggressive/neglectful/opportunistic/bankrupt-by-design” names in 18 M9-05 are aliases: conservative = `survivalist`, aggressive = `greedy_leveraged`, neglectful = `noop_loop`, opportunistic = `oracle_partial`, bankrupt-by-design = `greedy_leveraged` on stress seeds. Use the canonical names in code and CI.

### 12.2 Provisional calibration bands

These are starting bands for the first 200-seed sweep; refine after the pilot.

| Check | Band |
|---|---|
| `survivalist` median NAV | 1.05–1.25 × opening NAV on `standard` seeds |
| `survivalist` bankruptcy rate | <10% on `standard` seeds |
| `greedy_leveraged` bankruptcy rate | >60% on stress seeds |
| `noop_loop` NAV | Strictly below `survivalist` median on every seed |
| `oracle_partial` advantage | +10–30% over `survivalist` median |
| Exploit-bot margin | 0 for risk-free exploits; ≤10% for risk-carrying strategies |
| Event frequency | Severe weather 4–6/yr; pest outbreak 1–3/yr; disease 0.5–2/yr; market shock 1–2/yr; equipment failure 2–5/yr; fire/theft 0.05–0.2/yr |
| Crop yield calibration | Within ±15% of USDA/Iowa reference for each crop |
| Insurance loss ratio | ~0.85; average subsidy ~62% |

Scenario-specific bands are in 21 §5.

---

## 13. Canonical `standard` Scenario

`scenarios/standard.json` is the initial leaderboard scenario. It changes no rules or scoring.

| Field | Value |
|---|---|
| Region | Central Iowa, 42°N |
| Horizon | 365 days |
| Start state | §4 starting farm |
| Weather | Central Iowa monthly normals; base event rates |
| Markets | Base price paths; normal volatility |
| Events | All catalog events enabled at base rates |
| Livestock | Layers only at start; all species purchasable |
| Crops | All 15 registry entries available |
| Insurance/grants | All programs available; deadlines active |
| Difficulty | Standard |
| Seed | One season seed shared by all models (evaluation protocol deferred) |

`golden_mild` in 10 is an internal weather fixture, not the `standard` scenario. `standard` is the config bundle; `golden_mild` is one weather path used by tests.

---

## 14. Issue Closure Matrix

### 14.1 P0 findings

| # | Finding | Resolution | Where |
|---|---|---|---|
| P0-1 | Tick order/RNG/event/finance conflicts | Single tick order, event cadence, finance cadence, RNG stream list | 24 §2; 01 §Resolution; 17 §4.3–4.4; 10 §1 |
| P0-2 | Work-order formula dimensionally wrong; pass distance double-count | Canonical formulas and reference table | 24 §6; 04 §5; 09 §2 |
| P0-3 | Yield integral per tick vs per day | Daily aggregation; four ticks = one day | 24 §7; 04 §6 |
| P0-4 | Starting farm/opening NAV conflicting | Single starting balance sheet and derived opening NAV | 24 §4; 08 §1; 09 §1; 13 §4 |
| P0-5 | NAV/bankruptcy not implementable | Full component formulas, forced liquidation, credit interaction | 24 §5; 11 §1, §3; 08 §7 |
| P0-6 | Tool surface vs mechanics gaps | Added market, husbandry, dairy, insurance tools; registry authority | 24 §3.5, §10, §11; 03 §4; 07; 08 |
| P0-7 | Dairy/milk scope conflict | Full dairy subsystem and catalog data | 24 §11; 05 §3a; 07 §5; 13 §3a |
| P0-8 | Insurance contradictions | Gross vs farmer-paid rates, subsidy, billing, APH, schema | 24 §9; 08 §4; 13 §3b; 03 §4 |
| P0-9 | Catalog data errors | Corrected truck, oats, soil classes, flags, windows, nutrient table | 24 §1, §3, §8; 13 §2–§5; 04 §3, §6 |
| P0-10 | Cost/tractability arithmetic | Round ceiling 16/day = 5,840/run (was 8,395); adaptive phases and context layering (03 §2, §6); pilot required before scope freeze | 24 §2.4; 01 §Pacing |

### 14.2 P1 findings

| # | Finding | Resolution | Where |
|---|---|---|---|
| P1-1 | Driver taxonomy conflicts | Canonical driver set and aliases | 24 §12; 11 §8; 14 §1; 18 M9-05; 20 §4 |
| P1-2 | Calibration bands undefined | Provisional bands | 24 §12; 14 §2B; 21 §5; 22 §3 |
| P1-3 | `standard` scenario undefined | Canonical bundle | 24 §13; 21 §1 |
| P1-4 | Forecast horizon conflict | 7-day hard cap; confidence decay | 10 §4; 14 Q8 |
| P1-5 | Units conflict | Canonical unit table and boundary | 24 §1; 03 §6; 17 §4.2 |
| P1-6 | Missing coefficients | Added livestock, dairy, weather, insurance, market, machinery tables | 05; 07; 09; 10; 13 |
| P1-7 | Insurance/marketing/tool schemas | Canonical contracts | 24 §9–§10; 03 §4 |
| P1-8 | Event frequency/timing | Per-year rates and per-tick conversion | 24 §2.2; 10 §4; 13 §7 |
| P1-9 | Context/KB growth risk | Measure in pilot; no backend truncation retained | 03 §6; 17 §8; 18 M10-10 |
| P1-10 | Tool discovery undefined | Freeze discovery interface before M6 | 03 §4; 24 §3.5 |
| P1-11 | Broken cross-references/stale counts | Corrected in source docs | README; 00; 05; 12; 14; 19; 23 |
| P1-12 | `PolicyRecord`/state gaps | Added to 02 | 02 §3 |

### 14.3 P2 findings

| # | Finding | Resolution | Where |
|---|---|---|---|
| P2-1 | Oats mass error | 2.0–3.0 bu/ac ≈ 72–108 kg/ha | 13 §2c |
| P2-2 | Pumpkin contract mismatch | Contract price and yield reconciled | 13 §2b |
| P2-3 | Crop flags incomplete | Registry flags | 24 §3.2; 13 §2 |
| P2-4 | Soil classes A+/B+ missing | Multipliers added | 24 §5; 13 §2, §5 |
| P2-5 | Duplicate checklist rows | Removed | 14 §6 |
| P2-6 | Fixed-cost reference wrong | Corrected to 08 §6 | README; 14 |
| P2-7 | Species-scope reference wrong | Corrected to 14 §7 | 05 §4 |
| P2-8 | Progress formula ambiguous | `completed / total` | 02 §8a |
| P2-9 | Event count drift | One count (30+) | README; 10; 13 |
| P2-10 | M0–M12 vs M13 | Corrected to M0–M13 | 12 §10 |

---

## 15. Acceptance Tests for Gate 0/1

The freeze is complete only when these tests exist and pass.

1. **Unit round-trip:** bu/lb/cwt/t/kg/ac/ha/L/mm/°C conversions round-trip within published tolerance; bushel weights match §1.3.
2. **Tick determinism:** same seed + same intent log produces the same 1,460 state hashes; tick order matches §2.2.
3. **RNG isolation:** adding a draw to one stream does not change another stream's outputs.
4. **Starting NAV:** opening NAV computed from §4 equals the published fixture.
5. **Work-order physics:** reference table in §6.2 matches within 2%; dimensional-analysis test rejects the old formula.
6. **Yield integral:** four identical stressed ticks equal one stressed day; one bad day lowers yield; the saved daily ledger attributes yield changes to named days.
7. **Pollination boundaries:** zero hives on pumpkin = 0.85; full coverage good weather = 1.15; soybeans ±3.75%; no effect outside bloom.
8. **Nutrient mass balance:** demand ≥ removal; fertilizer need + soil supply ≈ demand for all crops.
9. **Insurance:** gross/farmer-paid/subsidy arithmetic matches §9.1 for every coverage level; billing dates resolve to the calendar.
10. **Market contracts:** every 07 sale path maps to a tool schema in §10; forward/HTA/basis/min-price/deferred-pay round-trip.
11. **Dairy:** milk yield, cooling, SCC, withdrawal, mastitis, calving and cull flows have tests; no milk sale during withdrawal.
12. **Tool registry:** every tool in 03 §4 resolves to a handler; every 14 §6 action maps to ≥1 tool; doc-drift test passes.
13. **Catalog IDs:** every crop/species/machine/input referenced in 04/05/07/13 resolves.
14. **Action completeness:** 14 §6 checklist has no empty cells.
15. **Exploit regression:** free starter assets, grant, CRP rent, manure double-count, ancillary income without cost, sell-without-hauling and unpaid-owner-labour tests pass.

---

*This document is the Gate 0/1 authority. Update it with an ADR when a decision changes; do not fork the rules into a second source of truth.*
