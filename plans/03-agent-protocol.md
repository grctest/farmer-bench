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

`VALIDATION_ERROR` · `UNKNOWN_ID` · `INSUFFICIENT_FUNDS` · `INSUFFICIENT_INVENTORY` · `WRONG_PHASE` · `WRONG_SEASON` · `NO_OPERATOR` · `MACHINE_BUSY` · `OPERATOR_BUSY` · `FIELD_NOT_READY` · `FIELD_NOT_TRAFFICABLE` · `WORK_ORDER_PAUSED` · `CAPACITY_EXCEEDED` · `DEADLINE_PASSED` · `CONTRACT_VIOLATION` · `LIMIT_REACHED` · `EVENT_LOCKED`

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
- Stall policy: harness force-closes phases that hit timeout; persistent infinite loops surface as aborted runs (methodology note, FoodTruck precedent).

---

## 3. Observations

### 3.1 Morning briefing (pushed)

```json
{
  "date": {"day": 256, "iso": "2027-11-11", "season": "fall", "phase": "morning"},
  "cash": {"balance": 41200.55, "credit_available": 15000, "overdraft_active": false},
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

**Provisional count: ~65 rows (~60 unique tool names; a few rows bundle variants)** — Information 16 · Field & Operations 19 (17–23, 21a, 23a–23d, 24–30) · Livestock 8 (31–38) · Markets & Logistics 6 (39–44) · Finance & Land 5 (45–49) · Labor 4 (50a–50d) · Memory 5 (51–55) · Control 2 (end_phase, end_day). (Final numbering settled at implementation.)

> Phase key: **\*** = any interactive phase (M/A/E) · **M** · **A** · **E** · **R** reflection only. Availability is *necessary but not sufficient* — condition gates still apply.

### 📊 Information (16) — all phases (\*)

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

*Financial note:* tools 2–3 query the **complete append-only ledger** for the whole year — the KB's auto-records (30-day detail + permanent monthly summaries) are a convenience cache, never the only source (02 §14).

### 🚜 Field & Operations (18) — \* unless noted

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
| 25 | `resume_work_order` | \* | Restart a paused order if conditions allow | `order_id` |
| 26 | `cancel_work_order` | \* | Abandon (sunk cost; binding released) | `order_id` |
| 27 | `repair_equipment` | \* | Workshop repair (time + cost) | `machine_id`, `express?` |
| 28 | `construct_structure` | \* | Silo/barn/well/fence/greenhouse; multi-day build work order | `type`, `location`, `capacity?` |
| 29 | `set_automation` | E recommended | Night rules: irrigation timer, frost heater, auto-feeder, security, **overnight work continuation** | `rule_type`, `trigger`, `params` |
| 30 | `schedule_maintenance` | E recommended | Book overnight service (executes Night tick) | `machine_id`, `when` |

*(Count note: rows 17–30 include pause/resume/cancel as one logical group; final numbering at implementation.)*

### 🐄 Livestock (8) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 31 | `feed_animals` | \* | Top up ration for remaining ticks; **may be called multiple times per day** if herds outpace morning fill | `species`, `feed_type`, `amount` |
| 32 | `call_vet` | M/A | Vet arrives same window (fee); treatment applied | `species`, `issue?`, `treatment?` |
| 33 | `vaccinate` | M/A | Preventive | `species`, `vaccine` |
| 34 | `breed_animals` | \* | Start gestation | `species`, `method` |
| 35 | `collect_products` | \* | Eggs/milk/wool → inventory | `species` |
| 36 | `send_to_processing` | \* | Ship head; grade/cash after kill-cycle delay | `species`, `head_count`, `grade_target?` |
| 37 | `move_herd` | \* | Pasture rotation / isolation / lambing pen | `species`, `dest` |
| 38 | `manage_hives` | \* | Inspect, feed syrup, requeen, split, mite treatment | `task`, `qty?` |

*Note:* parturition and disease events can fire on **any tick**; `call_vet`/`move_herd` in the same phase the alert surfaces is often the correct triage.

### 📈 Markets & Logistics (6)

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 39 | `sell_spot` | E | Sell at today's close | `crop`, `qty_bu`, `venue` |
| 40 | `place_limit_order` | E | Standing offer | `crop`, `qty`, `price`, `expires_day` |
| 41 | `buy_futures` | E | Open hedge; posts margin | `crop`, `month`, `qty_bu`, `side` |
| 42 | `close_position` | E | Offset position | `position_id` |
| 43 | `haul_load` | \* | Truck work order to elevator/processor (truck+driver bound) | `commodity`, `qty`, `dest` |
| 44 | `sign_forward_contract` | E | Lock delivery obligation | `crop`, `qty`, `buyer` |

### 💰 Finance & Land (5)

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 45 | `buy_land` | E | Purchase parcel | `parcel_id` |
| 46 | `lease_land` | E | Start/extend lease | `parcel_id?`, `acres` |
| 47 | `sell_or_return_land` | E | Exit lease / sell | `parcel_id` |
| 48 | `take_loan` | M/E | Draw credit tier | `tier`, `amount` |
| 49 | `enroll_insurance` / `apply_grant` | M/E | Insurance (deadline-gated); grant application parsed from `read_document` | `program_id`, `fields[]` / `answers{}` |

### 👷 Labor (4) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 50a | `hire_worker` | M/E | Accept candidate (+ optional wage bid) | `candidate_id`, `wage?` |
| 50b | `fire_or_end_contract` | E | Terminate | `worker_id` |
| 50c | `assign_task` | \* | One-off task not tied to a work order (feeding assist, scouting) | `worker_id`, `task`, `target`, `duration` |
| 50d | `book_contractor` | \* | Reserve custom-hire crew (combine etc.) — **rates & availability move with regional harvest demand; booking late = higher price or sold out** | `service`, `window_start_day`, `acres?` |

*(`dispatch_machine` folded into the WorkOrder-starting field tools 18–23 — starting an op *is* the dispatch.)*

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
  "hint": "Progress 41% kept. Resume when trafficable or assign elsewhere after pause_work_order." } }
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
    "note": "Rate rises as regional harvest demand books up. Current quote valid 7 days." } }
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

Each morning's briefing includes auto-records + the agent's scratchpad/KV (or index + fetch-on-demand if size warrants — open question).

Nothing else crosses sessions: no chat history, no engine hints.

---

## 7. Prompting Principles (system prompt outline)

Fixed and identical for all models (~4–6K tokens):

1. Role: you own and run this farm.
2. World summary: tick model, phases as time blocks, published catalogs & cost structures, work-order mechanics.
3. Full tool schemas with one-line descriptions.
4. **Agronomy stance:** the world publishes *mechanics* (GDD system, stage names, trafficability rules, replacement rates) but **does not** spoon-feed agronomic judgment — when it is safe to plant, how a crop will respond to a heat wave, and what moisture a combine tolerates are partly the model's own world knowledge. `get_crop_guide` is a reference bulletin, not an answer key.
5. Memory doctrine: "You will not remember this conversation tomorrow. Record what matters."
6. No mention of: evaluation, scoring, leaderboard, seeds, simulation length, or "the AI."

**Not in the prompt:** formula coefficients (yield internals, price internals, event probabilities) — learnable only through observation across runs.

---

*Next: [04-agronomy.md](04-agronomy.md) — crop growth, soil, work-order physics, and day-by-day yield formation.*
