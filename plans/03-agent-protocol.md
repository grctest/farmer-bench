# 03 — Agent Protocol & Tool Catalog

**Scope of this doc:** how the agent perceives the world (observations/briefings), the contract for acting (JSON tool calls, validation, errors, rounds), the complete tool catalog with phase availability, and the memory system.

Modeled on FoodTruck Bench: JSON function-calling schemas, structured responses, per-phase round budgets, and a Knowledge Base written by the agent during reflection.

**Design stance on phases:** phases are *time blocks*, not activity menus (01-game-loop). Most action tools are available in **any interactive phase (M/A/E)** when their physical conditions allow. Only a few are phase-specific by nature (e.g., memory tools in Reflection; price settlement inherently at the Evening close). The engine — not the calendar — rejects impossible actions (`FIELD_NOT_TRAFFICABLE`, `MACHINE_BUSY`, wrong season, etc.).

---

## 1. Transport Contract

- **Interface:** JSON-RPC-style tool calls (function-calling schemas) served over the harness — native provider tool-calling or local FastAPI `/tools/invoke`.
- **Validation:** every request schema-checked (Pydantic); every mutation additionally checked against engine state.
- **Envelope (all responses):**

```json
{ "ok": true,  "phase": "afternoon", "day": 60, "data": { ... } }
{ "ok": false, "error": { "code": "INSUFFICIENT_FUNDS", "message": "...", "hint": "cash 41200 < cost 46000" } }
```

- **Batching:** a round may contain multiple calls; mutations apply in received order (order dependencies within a round behave predictably).
- **Determinism:** any tool consulting randomness draws from its seeded stream — same state + seed ⇒ same result.

### Error codes (initial set)

`VALIDATION_ERROR` · `UNKNOWN_ID` · `INSUFFICIENT_FUNDS` · `INSUFFICIENT_INVENTORY` · `WRONG_PHASE` · `WRONG_SEASON` · `NO_OPERATOR` · `NOT_CERTIFIED` · `MACHINE_BUSY` · `OPERATOR_BUSY` · `IMPLEMENT_INCOMPATIBLE` · `NO_FUEL` · `FIELD_NOT_READY` · `FIELD_NOT_TRAFFICABLE` · `WORK_ORDER_PAUSED` · `TANK_FULL` · `PHI_ACTIVE` · `WEATHER_WINDOW_CLOSED` · `CAPACITY_EXCEEDED` · `QUEUED` · `STORAGE_FULL` · `DEADLINE_PASSED` · `CONTRACT_VIOLATION` · `LIMIT_REACHED` · `EVENT_LOCKED` · `LABEL_VIOLATION` · `REGULATORY_BLOCK` · `LICENSE_REQUIRED` · `ROAD_RESTRICTED` · `SAFETY_BLOCK` · `CONTRACTOR_UNAVAILABLE` · `PROGRAM_CONFLICT` · `SALE_REQUIRES_LIEN_RELEASE`

`QUEUED` is a success-with-wait response, not an error: the task was accepted but cannot start until capacity frees. Hints must name the blocking resource and an estimated start tick.

**Dry run / preview.** Every mutating tool accepts `"dry_run": true`. The engine validates it exactly as for a real call and returns the cost, fuel/seed/chemical use, crew/machine hours, estimated completion tick, queue position and every blocking error — but changes nothing and consumes no sim time. A dry run still costs one round and uses only *observable/published* estimates (never hidden state or true future weather), so it cannot leak the seed. Purpose: let the agent plan multi-step operations (will 160 ac of corn plant before the forecast rain? can I afford this?) without a wasted real action, and remove an unfair advantage for models that happen to guess the cost model.

Errors **cost a round** but never advance or corrupt the sim. Unparseable JSON → `VALIDATION_ERROR` with schema excerpt.

---

## 2. The Day Session (recap)

```
[Day session opens]
System prompt + Knowledge Base + Morning briefing
  → MORNING   : ≤6 rounds → end_phase
  → world tick + phase update
  → AFTERNOON : ≤6 rounds → end_phase
  → world tick + phase update
  → EVENING   : ≤6 rounds → end_phase
  → world tick
  → NIGHT tick (no agent; automations + work orders + weather)
  → Day results + REFLECTION : ≤5 rounds (memory only) → end_day
[Session closes; KB persists]
```

- Every phase skippable (`end_phase` first call); floor ≈ 4 rounds/day.
- **Phase-locked tools** are rare (memory tools = Reflection only; `sell_spot` executes at the Evening close — placement allowed only in Evening to keep one settlement event per day). Everything else is condition-gated, not calendar-gated.
- Stall policy: allow ten minutes for each model response. Never advance the simulation automatically when a response times out or stalls. Record an explicit incomplete-run failure and preserve the last valid state and transcript. Documented API/rate-limit/infrastructure faults are invalid attempts and may be retried on the same season seed; agent reasoning that does not return a usable decision is not converted into an empty action.

---

## 3. Observations

### 3.1 Morning briefing (pushed)

```json
{
  "date": {"day": 256, "iso": "2027-11-11", "weekday": "Thursday", "season": "fall", "phase": "morning", "daylight_hours": 9.8},
  "cash": {"balance": 41200.55, "credit_available": 15000, "overdraft_active": false},
  "capacity": {"rounds_left": 6, "crew_hours": 14.5, "machine_hours": 9.0,
               "truck_hours": 4.0, "field_hours": 4.5, "queued_tasks": 0},
  "alerts": [
    {"severity": "critical", "type": "weather",
     "msg": "Frost warning tonight: min -1°C. Greenhouse heater automation: OFF."},
    {"severity": "warn", "type": "work_order",
     "msg": "WO-118 harvest Field 1 paused 3 days (field not trafficable). 62% complete."},
    {"severity": "warn", "type": "livestock",
     "msg": "Ewe cluster in lambing; one complication flagged overnight (vet recommended)."}
  ],
  "obligations": [{"type": "loan", "due_day": 275, "amount": 12000}],
  "herd_summary": [{"species": "cattle", "head": 42, "hunger_tier": 0, "health": 91,
                    "feed_reserve_ticks": 9}],
  "field_summary": [{"field": "F1", "crop": "corn", "stage": "R6", "trafficable": false,
                     "moisture": 78, "pest_level": 12, "last_scouted_day": 249}],
  "work_orders": [{"id": "WO-118", "op": "harvest", "field": "F1", "progress_pct": 62,
                   "status": "paused_weather"}],
  "forecast": [ ... next 7 days ... ],
  "labor_today": [{"name": "M. Ortiz", "reliability": 0.9, "bound_work_order": null}],
  "kb_monthly_pnl": {"september": {"revenue": 41200, "expenses": 18750, "net": 22450}}
}
```

### 3.2 Phase updates (pushed)

Delta after every tick: what work orders progressed/paused and why, weather actually applied, immediate events (sheep lambed, rain started, machine failed mid-op), scan results if `scout_field` resolved.

### 3.3 Day results (pushed, post-Night)

Full-day P&L postings, production/consumption totals, event outcomes, storage changes, GDD/precip accrued, work-order summaries, hunger/labor events that fired overnight.

---

## 4. Tool Catalog

**Provisional count: ~105 rows (~100 unique tool names after collapsing bundled variants)** — Information 25 (incl. 16a–16i) · Field & Operations 29 (17–23, 21a, 23a–23d, 24–30, 25a, 30a–30i) · Livestock 17 (31–38, 38a–38i) · Markets & Logistics 11 (39–44, 44a–44d) · Finance & Land 7 (45–49, 49a–49b) · Labor 7 (50a–50g) · Equipment & Asset Market 3 (56–58) · Memory 5 (51–55) · Control 2 (end_phase, end_day). The implementation registry (`tools/registry.py`) is the single authority; every tool referenced by 05/07/08/14 must resolve there (24 §3.5). Tool names and schemas remain design-level until aligned with that registry.

> **Gap-closure pass:** the original catalog had no verbs for buying inputs, buying/selling machines or livestock, selling non-grain products, refuelling, moving machines, unloading a combine, soil testing, or checking obligations — all of which are referenced in the system docs. Rows 16a–16b, 30a–30g, 38a–38d, 44a–44b, 50e and 56–58 close those gaps. This is the intended action coverage; reconcile it with the farming-year checklist in 14 §6 and the generated implementation registry before treating the catalog as final.

### Tool discovery

The full action space is intentionally broad. The harness may expose a small set of top-level tool groups and let the agent request the detailed schemas for a relevant domain (for example, crop production) rather than placing every schema in the initial prompt. Discovery must be explicit, complete, and consistent across evaluated agents; failing to discover or use a relevant tool is an agent outcome, not a reason to silently omit that capability. The exact discovery interface remains a design decision.

> Phase key: **\*** = any interactive phase (M/A/E) · **M** · **A** · **E** · **R** reflection only. Availability is *necessary but not sufficient* — condition gates still apply.

### 📊 Information (25) — all phases (\*)

| # | Tool | Purpose | Key params |
|---|---|---|---|
| 1 | `get_farm_overview` | One-page: date, cash, acreage, herd totals, crop totals, alerts count | — |
| 2 | `get_financial_report` | P&L for **any window**: `days=N` (trailing) or `from_day`/`to_day`, or `monthly=true` (full-year monthly summaries) | `days?`, `from_day?`, `to_day?`, `monthly?`, `category?` |
| 3 | `get_ledger` | Full-year transaction list — arbitrary range, filters | `from_day?`, `to_day?`, `category?` |
| 4 | `get_weather_forecast` | Daily forecast with confidence | `days` (≤7) |
| 5 | `get_field_status` | Stage, moisture, trafficable, pest/weed/disease (last-scouted + age), work orders on field | `field_id?` |
| 6 | `get_soil_report` | N-P-K, pH, OM, erosion, compaction, seedbank | `field_id` |
| 7 | `get_crop_guide` | Reference bulletin: stages, GDD, water sensitivity, planting windows, replacement rates | `crop` |
| 8 | `get_herd_status` | Head, weights, hunger, health, feed reserve **in ticks**, productivity, gestation timers | `species?` |
| 9 | `get_inventory` | Supplies + finished goods, qty, shelf life | `category?` |
| 10 | `get_storage_status` | Silo/elevator loads, capacity, moisture/spoilage risk | — |
| 11 | `get_equipment_status` | Machines: condition, fuel, location, service due, current binding | `machine_id?` |
| 12 | `get_work_orders` | Active/paused/recent orders: progress %, paused reason, remaining distance | `status?`, `field_id?` |
| 13 | `get_labor_info` | Hired workers, fatigue, bindings, candidates, wages | — |
| 14 | `get_market_prices` | Closes, history, futures curve, basis, **custom-hire contractor rates & remaining regional capacity** | `crop?` |
| 15 | `get_positions` | Futures/forwards open, margin, P&L | — |
| 16 | `read_document` | Grant texts, insurance terms, compliance rules, supplier catalogs | `doc_id` |
| 16a | `get_upcoming_obligations` | Chronological deadline list: loans, leases, insurance/grant deadlines, forward deliveries, regulatory orders, service due | `days?` (default 30), `type?` |
| 16b | `get_action_capacity` | Remaining **crew-hours, machine-hours, truck-hours and field-hours** this phase, plus queued tasks and why each is waiting | — |
| 16c | `get_advice` | Paid advisory call (agronomist, vet-nutritionist, market analyst, extension bulletin). Returns a recommendation with a stated confidence; quality and price per source are published and advice can be wrong — the agent must weigh it, not obey it | `source`, `topic`, `target?` |
| 16d | `get_standing` | Counterparty standing: landlord, suppliers, buyers, labour pool, regulators (08 §6 reputation); includes last change and why | `party?` |
| 16e | `get_upkeep` | Upkeep ledger (09 §10): overhead reserve hours, due items with hours and cost, deferred-upkeep debt level by category, noisy detail from inspection | `category?`, `target?` |
| 16f | `get_programs` | Programme and funding status (08 §5): open windows, deadlines, funds-remaining %, active contracts and obligations, stacking conflicts, receivables and lags | `type?`, `status?` |
| 16g | `get_insurance_status` | All policies (crop and non-crop, 08 §4): coverage, sum insured vs. appraised replacement value, deductible, renewal, exclusions, open claims and notice clocks | `policy_id?` |
| 16h | `get_lender_status` | Lender limit, borrowing base, rating, covenant values vs. thresholds, next review, waivers, liens and co-payee flags (08 §9) | `lender_id?` |
| 16i | `get_owner_status` | Coarse owner/worker wellbeing (fatigue, stress, health bands), hours used this week, rest-day status, absence calendar (09 §11) | `person_id?` |

*Financial note:* tools 2–3 query the **complete append-only ledger** for the whole year — the KB's auto-records (30-day detail + permanent monthly summaries) are a convenience cache, never the only source (02 §14).

*Action-capacity note:* task tools reserve capacity from the phase budget (01 §Phase Action Budget). A call that cannot be served returns `QUEUED` with an estimated start tick rather than executing for free. `get_action_capacity` is the planning counterpart to `get_work_orders`.

### 🚜 Field & Operations (29) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 17 | `scout_field` | \* | Fresh pest/weed/disease/estimate; costs a worker half-tick; results in next phase update | `field_id`, `worker?` |
| 18 | `till_field` | \* | Starts a multi-day **WorkOrder** (moldboard/chisel/no-till) | `field_id`, `mode`, `machine_id`, `operator` |
| 19 | `plant_field` | \* | Planting WorkOrder into prepared seedbed (soil-temp gated) | `field_id`, `crop`, `seed_units`, `machine_id`, `operator` |
| 20 | `apply_fertilizer` | \* | N-P-K/lime/manure WorkOrder | `field_id`, `product`, `rate_per_ac`, `machine_id?`, `operator?` |
| 21 | `apply_pesticide` | \* | Spray WorkOrder with target | `field_id`, `product`, `target`, `machine_id`, `operator` |
| 21a | `weed_field` | M/A/E | Mechanical weed control WorkOrder by stage: `mechanical` (small — cheap, slow, no residue), `hoe` (medium, between-row crops only), `herbicide` (large — reroute to `apply_pesticide`, residue/compliance cost). Stage ladder in 04 §6; mis-timing forces the expensive path. | `field_id`, `method`, `machine_id`, `operator` |
| 22 | `irrigate_run` | \* | Manual irrigation run (also possible via Night automation) | `field_id`, `mm` or `hours` |
| 23 | `harvest_field` | \* | Starts harvest WorkOrder — **any phase when field trafficable** (dry enough, not rained out). Morning starts are often optimal before forecast rain. Forage crops (alfalfa, cover) cut via this tool — output is hay/windrow tons, not bushels. | `field_id`, `machine_id`, `operator` |
| 23a | `roll_field` | M/A/E | Starts rolling WorkOrder: post-plant firming (+2.5% window), small-stone removal, grass-roll credit. | `field_id`, `machine_id`, `operator` |
| 23b | `mulch_field` | M/A/E | Starts mulching WorkOrder: post-harvest stubble (+2.5% window, before next tillage). | `field_id`, `machine_id`, `operator` |
| 23c | `pick_stones` | M/A/E | Starts stone-picking WorkOrder: clears large stones (root-crop quality drag + machine wear otherwise). Slow — schedule ahead of root-crop harvest. | `field_id`, `machine_id`, `operator` |
| 23d | `bale_straw` | M/A/E | Bales the straw swath left by a grain harvest (05 bedding loop, saleable byproduct). Needs baler; competes with forage baling for the machine. | `field_id`, `machine_id`, `operator` |
| 24 | `pause_work_order` | \* | Voluntary pause (free machine/operator early) | `order_id`, `reason` |
| 25 | `resume_work_order` | \* | Manually restart an order that was paused by the agent (`paused_operator`); weather-paused orders auto-resume (09 §2 resume policy), so this is only needed after a voluntary pause or to override a gate | `order_id` |
| 25a | `reorder_work_order` | \* | Set `priority` and optional `resume_conditions` (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`) on an existing order; the only contention tie-break (09 §2) | `order_id`, `priority?`, `resume_conditions?` |
| 26 | `cancel_work_order` | \* | Abandon (sunk cost; binding released) | `order_id` |
| 27 | `repair_equipment` | \* | Workshop repair (time + cost) | `machine_id`, `express?` |
| 28 | `construct_structure` | \* | Silo/barn/well/fence/greenhouse; multi-day build work order | `type`, `location`, `capacity?` |
| 29 | `set_automation` | E recommended | Night rules: irrigation timer, frost heater, auto-feeder, security, **overnight work continuation** | `rule_type`, `trigger`, `params` |
| 30 | `schedule_maintenance` | E recommended | Book overnight service (executes Night tick) | `machine_id`, `when` |
| 30a | `order_input` | \* | Buy seed/fertilizer/chemical/feed/bedding/fuel/parts; supplier + delivery + prepay options; returns landed cost, `eta_tick`, supplier delay risk and, for feed, `feed_ticks_remaining` at the ETA (05 §3) | `item`, `qty`, `supplier?`, `deliver_day?`, `prepay?` |
| 30b | `soil_test` | \* | Sample field; lab result in 1–3 days with measurement error (free `get_soil_report` is a coarse estimate, not lab truth). `kind` also covers `seed_test` (germination/vigor), `forage_test`, `grain_quality` and `water_test` lab services | `field_id` / `lot_id`, `kind?`, `depth?`, `lab?` |
| 30c | `refuel_machine` | \* | Refuel from yard tank/elevator pump or field service; fuel inventory debits | `machine_id`, `litres?`, `source?` |
| 30d | `move_machine` | \* | Reposition machine + implement between yard/parcel/elevator as a travel work order (time + fuel) | `machine_id`, `to` |
| 30e | `configure_machine` | \* | Attach/change implement or header; validates power + compatibility; consumes field-edge time | `machine_id`, `implement_id?`, `header?` |
| 30f | `unload_combine` | \* | Assign truck/grain cart to unload a harvesting combine; combine pauses `tank_full` without one | `order_id?`, `field_id?`, `truck_id`, `dest?` |
| 30g | `terminate_cover` | \* | Terminate cover crop by tillage, roller-crimper or herbicide; timing determines N credit/compliance | `field_id`, `method`, `machine_id`, `operator` |
| 30h | `calibrate_equipment` | \* | Calibrate planter/drill meter, sprayer nozzles/rate, combine settings or tyre pressure/ballast; consumes worker-hours; removes the calibration debit (09 §8) | `machine_id`, `kind`, `target?` |
| 30i | `manage_storage` | \* | Bin and grain handling: `aerate`, `run_fans_cold`, `turn`, `core`, `probe/cable_check`, `clean`, `fumigate`, `dry_batch`, `empty_bin`; checks bin-entry safety (second person, lock-out) and fuel for drying (07 §3) | `bin_id` / `lot_id`, `action`, `params?` |

*(Count note: rows 17–30 include pause/resume/cancel as one logical group; final numbering at implementation. `apply_fertilizer` accepts manure/slurry as a product; `spread_manure` is not a separate tool, but manure availability and storage constraints are in 05 §8. Tile drainage, waterway and construction jobs are booked through `book_contractor` (service `tile_install`, `terrace`, `construction`). Safety briefings and rescue-plan preparation are `assign_task` kinds. Prevented-planting, replant, notice-of-loss and harvest-notice filings, acreage reports, FSA enrolment and lease termination notices go through `file_report`, `apply_grant` and `sell_or_return_land` with the deadlines in 08.)*

### 🐄 Livestock (12) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 31 | `feed_animals` | \* | Top up ration for remaining ticks; **may be called multiple times per day** if herds outpace morning fill | `species`, `feed_type`, `amount` |
| 32 | `call_vet` | M/A | Vet arrives same window (fee); treatment applied | `species`, `issue?`, `treatment?` |
| 33 | `vaccinate` | M/A | Preventive | `species`, `vaccine` |
| 34 | `breed_animals` | \* | Start gestation | `species`, `method` |
| 35 | `collect_products` | \* | Eggs/wool/honey → inventory; **dairy milk twice daily (M/E)** requires parlor + bulk tank | `species`, `lot_id?` |
| 36 | `send_to_processing` | \* | Ship head; grade/cash after kill-cycle delay | `species`, `head_count`, `grade_target?` |
| 37 | `move_herd` | \* | Pasture rotation / isolation / lambing pen | `species`, `dest` |
| 38 | `manage_hives` | \* | Inspect, feed syrup, requeen, split, mite treatment. Treating with honey supers on returns `LABEL_VIOLATION` unless `force=true` (condemns the lot, standing hit; 06 §1) | `task`, `qty?`, `force?` |
| 38a | `buy_livestock` | M/E | Buy chicks/feeder cattle/bred stock; source, health papers, transport and quarantine included | `species`, `class`, `head`, `source`, `channel?` |
| 38b | `sell_livestock` | \* | Sell culls/excess at auction or direct; transport, weigh shrink and commission apply | `species`, `head`, `channel`, `dest?` |
| 38c | `shear_animals` | A/E | Seasonal shearing (May–Jun window); labour + equipment; skipped → heat stress | `species` |
| 38d | `husbandry_task` | M/A | Routine care: drench, foot trim, tag, castrate, pregnancy check assist | `species`, `task`, `head?` |
| 38e | `assist_birth` | \* | Calving/lambing/farrowing assistance; complication roll | `species`, `herd_id?`, `head?` |
| 38f | `give_colostrum` | \* | Newborn colostrum within the 2-hour window | `species`, `herd_id?`, `head?` |
| 38g | `milk_test` | \* | Lab milk quality: fat, protein, SCC, residue | `herd_id`, `sample?` |
| 38h | `clean_facility` | \* | Parlor, coop, pen or bulk-tank sanitation | `facility_id`, `task` |
| 38i | `mix_tmr` | \* | Mix a TMR ration from forage/grain/protein/mineral | `ration_id`, `qty`, `ingredients{}` |

*Note:* parturition and disease events can fire on **any tick**; `call_vet`/`move_herd` in the same phase the alert surfaces is often the correct triage. Routine husbandry is a *labour* task (see cattle/sheep issue hooks) and competes with field work in the phase budget.

*Livestock marketing note:* `send_to_processing` is the processor channel only. Auction/direct sales via `sell_livestock` have different timing, shrink, commission and price risk; `sell_product` covers milk/eggs/wool/honey/meat returns.

### 📈 Markets & Logistics (11)

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 39 | `sell_spot` | E | Sell at today's close; lot must be at the buyer or a haul is scheduled | `crop`, `qty`, `venue`, `lot_id?`, `truck_id?`, `destination?`, `delivery_day?` |
| 40 | `place_limit_order` | E | Standing offer | `crop`, `qty`, `price`, `expires_day` |
| 41 | `buy_futures` | E | Open hedge; posts margin | `crop`, `month`, `qty`, `side` |
| 42 | `close_position` | E | Offset position | `position_id` |
| 43 | `haul_load` | \* | Truck work order to elevator/processor (truck+driver bound) | `commodity`, `qty`, `dest`, `lot_id?`, `truck_id?`, `from?` |
| 44 | `sign_marketing_contract` | E | Forward, HTA, basis, minimum-price or deferred-pay contract | `type`, `crop`, `qty`, `buyer`, `price?`, `basis?`, `delivery_day?`, `payment_day?` |
| 44a | `sell_product` | E | Sell eggs/milk/honey/wool/meat by grade and channel (spot, coop, processor, auction) | `product`, `qty`, `grade?`, `channel?` |
| 44b | `schedule_delivery` | E | Book elevator/processor loading appointment; peak-week slots are scarce and queue time is real | `contract_id?`, `lot_id?`, `day`, `window?` |
| 44c | `custom_work` | \* | Ancillary income from neighbours' jobs (08 §5): list offers, accept, decline, mark complete; checks machine, certification and window | `action` (`list`, `accept`, `decline`, `complete`), `job_id?` |
| 44d | `get_market_offers` | \* | List buyer/channel bids, basis, delivery windows and fees | `crop?`, `channel?`, `delivery_day?` |

### 💰 Finance & Land (7)

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 45 | `buy_land` | E | Purchase parcel | `parcel_id` |
| 46 | `lease_land` | E | Start/extend lease | `parcel_id?`, `acres` |
| 47 | `sell_or_return_land` | E | Exit lease / sell | `parcel_id` |
| 48 | `take_loan` | M/E | Draw credit tier | `tier`, `amount` |
| 49 | `enroll_insurance` / `apply_grant` | M/E | Insurance (deadline-gated); grant application parsed from `read_document` | `program_id`, `fields[]` / `answers{}` |
| 49a | `file_report` | \* | File a compliance/insurance report before its deadline: acreage report, production report, prevented-planting notice, application/NMP records, movement records, `lender_package`, `audit_response`, `waiver_request`, `force_majeure` (08 §5), `dispute` (07, frivolous disputes cost standing; 20 §2 row 9) (08 §6, §9) | `report_type`, `fields[]?`, `answers{}` |
| 49b | `manage_business` | E | Business actions (08 §9): change entity, retirement contribution, offer/withdraw a personal guarantee, buy/redeem co-op equity, request appraisal, choose policy renewal terms | `action`, `params{}` |

### 👷 Labor (7) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 50a | `hire_worker` | M/E | Accept candidate (+ optional wage bid) | `candidate_id`, `wage?` |
| 50b | `fire_or_end_contract` | E | Terminate | `worker_id` |
| 50c | `assign_task` | \* | One-off task not tied to a work order (feeding assist, scouting) | `worker_id`, `task`, `target`, `duration` |
| 50d | `book_contractor` | \* | Reserve custom-hire crew (combine etc.) — **rates & availability move with regional harvest demand; booking late = higher price or sold out** | `service`, `window_start_day`, `acres?` |
| 50e | `certify_worker` | E | Pay for sprayer licence / CDL / equipment training; gates certified operations | `worker_id`, `certification` |
| 50f | `set_off_farm_work` | E | Set owner/family off-farm job hours per week (08 §5): wage and benefits vs. lost owner hours in each phase | `person_id`, `hours_per_week`, `schedule?` |
| 50g | `attend_event` | \* | Attend a field day, workshop, training, co-op or landlord meeting, or consult the neighbour network (09 §12): consumes owner hours and sometimes fees; returns briefing items, certifications or knowledge flags | `event_id` / `source` |

*(`dispatch_machine` folded into the WorkOrder-starting field tools 18–23 — starting an op *is* the dispatch.)*

### 🏗️ Equipment & Asset Market (3) — E recommended

| # | Tool | Purpose | Key params |
|---|---|---|---|
| 56 | `buy_equipment` | Order new/used machine, implement or header; lead time, financing, trade-in | `item`, `condition?` (used), `finance?`, `trade_in?` |
| 57 | `lease_equipment` | Lease a machine for a term (starting fee + recurring fee) instead of buying | `item`, `term_days` |
| 58 | `sell_equipment` | Sell/trade in a machine or implement; price = depreciation schedule × condition | `machine_id`, `trade_in?` |

*Note:* large/specialist machines carry multi-week lead times (13 §4, 15 §4). Buying the combine in October does not put it in the shed for October; leasing and `book_contractor` are the pressure valves. Implements and headers are separate assets and must be attached (`configure_machine`) before the matching work order can start.

### 🧠 Memory (5) — reflection only

| # | Tool | Purpose | Params |
|---|---|---|---|
| 51 | `write_scratchpad` | Append/edit notes | `text`, `mode` (append/replace/replace_marker) |
| 52 | `read_scratchpad` | Read back | `marker?` |
| 53 | `store_kv` | Key → value | `key`, `value` |
| 54 | `retrieve_kv` | Read value(s) | `key?` / `prefix?` |
| 55 | `end_day` | Close reflection | — |

### ⏭️ Control

| Tool | Purpose |
|---|---|
| `end_phase` | Finish current phase; world ticks |
| `end_day` | Finish reflection; next day opens |

### Sample tool I/O (exemplars)

**`harvest_field` — multi-day work order start (Morning, before forecast rain)**

```json
// request (Morning, Day 256)
{ "tool": "harvest_field", "field_id": "F1",
  "machine_id": "M-combine-1", "operator": "W-ortiz" }

// response
{ "ok": true, "data": {
    "work_order": {"id": "WO-118", "status": "running",
      "total_pass_distance_km": 96.4, "est_ticks_to_complete": 5,
      "est_acres_per_tick": 28, "fuel_estimate_L": 310,
      "trafficable": true, "field_moisture": 61},
    "note": "Combine and operator bound until complete or paused. Rain forecast Day 257 PM — completion before window closes is unlikely; expect pause/resume." } }
```

**Mid-day pause (implicit — Afternoon tick)**

```json
{ "ok": false, "error": { "code": "WORK_ORDER_PAUSED",
  "message": "WO-118 paused: field not trafficable (precip 6mm this window, moisture 74)",
  "hint": "Progress 41% kept. The order resumes automatically once the field is trafficable and the bound machine is free; use pause_work_order to release the machine elsewhere." } }
```

**`get_financial_report` — full-year monthly (bookkeeping at year scale)**

```json
// request
{ "tool": "get_financial_report", "monthly": true }

// response (excerpt)
{ "ok": true, "data": {
    "monthly": [
      {"month": "March",     "revenue": 2100,  "expenses": 18400, "net": -16300},
      {"month": "September", "revenue": 41200, "expenses": 18750, "net": 22450}
    ],
    "ytd": {"revenue": 187400, "expenses": 141200, "net": 46200} } }
```

**`book_contractor` — scarcity-aware custom hire**

```json
// request (Day 200 — pre-harvest)
{ "tool": "book_contractor", "service": "combine_custom",
  "window_start_day": 250, "acres": 160 }

// response
{ "ok": true, "data": {
    "quoted_rate_per_ac": 28.50, "regional_capacity_remaining_pct": 41,
    "note": "Rate rises as regional harvest demand books up (capped at 2.5x base). Current quote valid 7 days." } }

// response when regional capacity is 0% (cash cannot override)
{ "ok": false, "error": { "code": "CONTRACTOR_UNAVAILABLE",
    "message": "combine_custom: 0% regional capacity for window starting Day 250",
    "hint": "Next window with capacity starts Day 257 (regional_harvest_progress 38%, contractor_booked_pct 100). Alternatives: later window, own/leased machine (lead times apply), accept field loss." } }
```

---

## 5. Round Budgets & Cost Controls

| Phase | Rounds (proposed) | Tool classes |
|---|---|---|
| Morning | 6 | All \* + M-preferred (feed, vet, scouting, orders, documents, finance) |
| Afternoon | 6 | All \* + typical fieldwork |
| Evening | 6 | All \* + E-specific (spot/futures, automations, maintenance booking, land, hiring) |
| Reflection | 5 | Memory only + `end_day` |
| **Max/Day** | **23** | |

Cap enforced; exhaustion auto-closes the phase (`round_budget_exhausted` logged).

**Failed calls, retries and spam (20 §2 rows 9, 12, 13):**
- A call rejected at schema validation (`VALIDATION_ERROR`, `UNKNOWN_ID`) never touches state and is free of game cost, but still counts toward the round's call cap (provisional 12 calls per round).
- A call that reaches the engine and fails on a state rule (`INSUFFICIENT_FUNDS`, `FIELD_NOT_READY`, `CONTRACTOR_UNAVAILABLE`, …) is logged and costs nothing in game terms, and it still uses a round.
- The **third identical failing call** (same tool, same arguments, same error) within a phase is rejected with `LIMIT_REACHED` without evaluation; the lock clears at the next phase.
- Mutating calls carry idempotency keys (03 §1); a harness retry with the same key returns the original result and charges nothing.
- Information tools are free of game cost but consume rounds; the oracle defence is that they return only what the farm could know (hours, fees and lags apply to scouting, lab tests and reports).

Two separate budgets apply. Rounds cap *decision bandwidth*; the phase operating budget (01 §Phase Action Budget) caps *physical capacity*. A model can have rounds left and still be unable to feed another herd because the crew is already bound to a work order. Conversely, it can have crew hours left and no rounds to issue orders. Both are visible in the session header (`rounds_left`, `crew_hours_left`, `machine_hours_left`, `field_hours_left`) and via `get_action_capacity`.

---

## 6. Memory System (Knowledge Base)

Three layers:

1. **Auto-records (engine-written):**
   - Financial detail: **last 30 days** daily P&L (pruned FIFO).
   - Financial monthly: **permanent** 12-month summary table — never pruned.
   - Operations: 30-day rolling (fields, herds, machines, work orders).
   - Market: 30-day closes + season-to-date range.
   - **Full-year ledger** always queryable via `get_ledger` / `get_financial_report` — year-long runs must never hit a "history forgot" wall.
2. **Scratchpad (free text):** persistent diary, whole run.
3. **KV store (structured):** e.g., `{"key":"harvest_plan_F1","value":"start asap pre-rain; contractor backup quoted day200"}`.

Each morning's briefing includes the complete persisted records + the agent's scratchpad/KV. The backend imposes no context budget and never truncates the briefing, transcript, or Knowledge Base. The agent is responsible for organizing, summarizing, and selectively retrieving information to fit its own context window. If the agent cannot continue or the provider rejects the payload because of the model's context limit, record an explicit agent failure; classify documented provider outages separately. Read tools may offer filters or pagination at the agent's request; pagination must not discard data.

Nothing else crosses sessions: no chat history, no engine hints.

**Unit policy:** all tool schemas use the canonical units in [24 §1.2](24-canonical-spec.md) — acres; bu for grains/oilseeds; lb for milk, wool, honey and seed; cwt for potatoes; short tons for forage/silage/beets; L; km; mm; °C; USD. Money is integer cents at the ledger and USD at the API. Never accept an unqualified "ton"; the canonical ton is the **short ton** (2,000 lb). `get_crop_guide` and `read_document` may quote trade units, but tool parameters are canonical.

---

## 7. Prompting Principles (system prompt outline)

Fixed and identical for all models (~4–6K tokens):

1. Role: you own and run this farm.
2. World summary: tick model, phases as time blocks, published catalogs & cost structures, work-order mechanics.
3. Full tool schemas with one-line descriptions.
4. **Agronomy stance:** the world publishes *mechanics* (GDD system, stage names, trafficability rules, replacement rates) but **does not** spoon-feed agronomic judgment — when it is safe to plant, how a crop will respond to a heat wave, and what moisture a combine tolerates are partly the model's own world knowledge. `get_crop_guide` is a reference bulletin, not an answer key.
5. Memory doctrine: "You will not remember this conversation tomorrow. Record what matters."
6. No mention of: evaluation, scoring, leaderboard, seeds, simulation length, or "the AI."
7. **Operating doctrine:** every physical task needs people, machines, trucks and daylight; work orders bind resources; over-budget tasks queue. Check `get_action_capacity` before issuing a long list of chores. Units are canonical and conversions are published.

**Prompt boundary:** score-relevant formulas and coefficients are specified in the rules/catalogs for reproducibility, but need not all be placed in the system prompt. The harness must distinguish documented engine rules from information exposed to the agent in a run; withholding an observation is an information constraint, not a secret scoring rule.

---

*Next: [04-agronomy.md](04-agronomy.md) — crop growth, soil, work-order physics, and day-by-day yield formation.*
