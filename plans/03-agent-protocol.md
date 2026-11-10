# 03 — Agent Protocol & Tool Catalog

**Scope of this doc:** how the agent perceives the world (observations/briefings), the contract for acting (JSON tool calls, validation, errors, rounds), the complete tool catalog with state-derived availability, and the memory system.

Modeled on FoodTruck Bench: JSON function-calling schemas, structured responses, per-phase round budgets, and an agent-authored memory. Unlike FoodTruck Bench's free-text scratchpad and key-value store, cross-day memory here is a schema-validated **memory state** updated by delta tool calls, in the style of SKILL.state (§6.5); free-text scratchpad is kept only for within-day working notes.

**Design stance on phases:** phases are *time blocks*, not activity menus (01-game-loop). Most action tools are available in **any interactive phase (M/A/E)** when their physical conditions allow. Only a few are phase-specific by nature (e.g., memory tools in Reflection; price settlement inherently at the Evening close). The engine — not the calendar — rejects impossible actions (`FIELD_NOT_TRAFFICABLE`, `MACHINE_BUSY`, wrong season, etc.). The local evaluation runner calls the selected model and executes its returned tools directly against the in-process simulation; FarmBench does not expose a FastAPI tool server.

---

## 1. Transport Contract

- **Interface:** provider-native JSON function/tool calls. The CLI runner sends the tool schemas to the selected inference endpoint, dispatches returned calls to the in-process tool registry, and sends tool results back to the model. There is no network-facing FarmBench API server.
- **Validation:** every request schema-checked at runtime from the shared TypeBox/JSON Schema definitions; every mutation additionally checked against engine state.
- **Envelope (all responses):**

```json
{ "ok": true,  "phase": "afternoon", "day": 60, "data": { ... } }
{ "ok": false, "error": { "code": "INSUFFICIENT_FUNDS", "message": "...", "hint": "cash 41200 < cost 46000" } }
```

- **Batching:** a model response may contain multiple calls; mutations apply in received order (order dependencies within a round behave predictably). Provider request/response transport is owned by the runner, not the simulation engine.
- **Determinism:** any tool consulting randomness draws from its seeded stream — same state + seed ⇒ same result.

### Error codes (initial set)

`VALIDATION_ERROR` · `UNKNOWN_ID` · `TOOL_NOT_AVAILABLE` · `INSUFFICIENT_FUNDS` · `INSUFFICIENT_INVENTORY` · `WRONG_PHASE` · `WRONG_SEASON` · `NO_OPERATOR` · `NOT_CERTIFIED` · `MACHINE_BUSY` · `OPERATOR_BUSY` · `IMPLEMENT_INCOMPATIBLE` · `NO_FUEL` · `FIELD_NOT_READY` · `FIELD_NOT_TRAFFICABLE` · `WORK_ORDER_PAUSED` · `TANK_FULL` · `PHI_ACTIVE` · `WEATHER_WINDOW_CLOSED` · `CAPACITY_EXCEEDED` · `QUEUED` · `STORAGE_FULL` · `DEADLINE_PASSED` · `CONTRACT_VIOLATION` · `LIMIT_REACHED` · `EVENT_LOCKED` · `LABEL_VIOLATION` · `REGULATORY_BLOCK` · `LICENSE_REQUIRED` · `ROAD_RESTRICTED` · `SAFETY_BLOCK` · `CONTRACTOR_UNAVAILABLE` · `PROGRAM_CONFLICT` · `SALE_REQUIRES_LIEN_RELEASE` · `MEMORY_SCHEMA_VIOLATION` · `MEMORY_SECTION_FULL` · `CONFIRM_REQUIRED` · `UNKNOWN_ACTION` · `BATCH_TOO_LARGE`

`TOOL_NOT_AVAILABLE` is a state-eligibility response, not an engine failure: it consumes a round, changes no state, and names the public prerequisite and relevant enterprise-entry tool.

`QUEUED` is a success-with-wait response, not an error: the task was accepted but cannot start until capacity frees. Hints must name the blocking resource and an estimated start tick.

**Dry run / preview.** Every mutating tool accepts `"dry_run": true`. The engine validates it exactly as for a real call and returns the cost, fuel/seed/chemical use, crew/machine hours, estimated completion tick, queue position and every blocking error — but changes nothing and consumes no sim time. A dry run still costs one round and uses only *observable/published* estimates (never hidden state or true future weather), so it cannot leak the seed. Purpose: let the agent plan multi-step operations (will 160 ac of corn plant before the forecast rain? can I afford this?) without a wasted real action, and remove an unfair advantage for models that happen to guess the cost model.

Errors **cost a round** but never advance or corrupt the sim. Unparseable JSON → `VALIDATION_ERROR` with schema excerpt.

### 1.1 Batched operations (`items[]`)

A phase has few rounds and each round has a call cap, but a farm can have far more chores than that (spraying twelve fields, feeding five herds, selling six lots). So every **mutating domain tool** (§4.0) takes an array of *similar* operations in one call, and read tools accept id lists.

```json
{ "tool": "field_work", "action": "spray",
  "items": [
    {"ref": "s1", "field_id": "F1", "product": "fungicide-A", "target": "leaf_rust", "machine_id": "M-spray-1", "operator": "W-ortiz"},
    {"ref": "s2", "field_id": "F2", "product": "fungicide-A", "target": "leaf_rust", "machine_id": "M-spray-1", "operator": "W-ortiz"} ],
  "atomic": false, "dry_run": false, "idempotency_key": "k-0412-1" }

{ "ok": true, "phase": "morning", "day": 160, "data": {
  "results": [ {"ref": "s1", "ok": true, "data": {"work_order": "WO-141", "est_ticks": 2}},
               {"ref": "s2", "ok": true, "data": {"work_order": "WO-142", "status": "queued", "est_start_tick": "afternoon"}} ],
  "summary": {"ok": 2, "failed": 0, "queued": 1} } }
```

Rules:
- **Homogeneous.** All items in one call share the same tool and `action`. Different actions go in separate calls in the same round (up to the call cap). This keeps each call's schema and validation specific; there is no catch-all "do farm things" call and no mixed-action batch.
- **Ordered and independent by default.** Items execute in array order, so an earlier item's reservation (crew, machine, cash, storage) is visible to later ones and a later item can legitimately return `QUEUED` or `INSUFFICIENT_FUNDS`. Each item returns its own result keyed by the caller's `ref`; one item failing does not fail the others. `"atomic": true` validates the whole batch first and applies all or nothing.
- **Validation granularity.** A malformed envelope (unknown tool/action, bad JSON, over the size limit) rejects the whole call (`VALIDATION_ERROR`, `UNKNOWN_ACTION`, `BATCH_TOO_LARGE`). A bad item fails alone with its `ref` and the field path, unless `atomic`.
- **One round, one call, N items.** A batch costs one call against the round's call cap and one round, however many items it contains. Provisional limits: **12 calls per round, 25 items per call** (frozen after the pilot, 14 Q2). The physical budget (01 §Phase Action Budget) is the real governor: every item reserves its own crew/machine/truck/field hours and cash, so batching is not a way to do more work than the farm can physically do.
- **Idempotency.** The call-level `idempotency_key` plus the item `ref` identify an item; a harness retry returns the original per-item results and charges nothing (§1).
- **Spam rule per item.** The third identical failing item (same tool, action, arguments and error) within a phase is rejected with `LIMIT_REACHED`; the lock clears at the next phase (§5).
- **Dry run.** `dry_run` applies to every item; items in a dry-run batch see the cumulative effect of earlier ones, so the preview matches what the live batch would do.
- **Compact results.** Per-item success results are short (ids, key numbers, `eta`); full detail is one `get_status` call away. Per-item errors keep their full `hint` (§6.2.5).
- **Reads.** Read tools take id lists (`field_ids[]`, `herd_ids[]`) and `domain` filters, so one call can cover several fields or herds.
- **Phase and eligibility checks apply per item** (`WRONG_PHASE`, `TOOL_NOT_AVAILABLE`, condition gates). Mutation order and determinism are unchanged: same state + seed ⇒ same results.

---

## 2. The Day Session (recap)

```
[Day session opens]
System prompt + compact current-state briefing + relevant alerts/recent changes
  → MORNING   : ≤5 rounds → end_phase
  → world tick + phase update
  → AFTERNOON : ≤4 rounds → end_phase   (may be slept through, §2.1)
  → world tick + phase update
  → EVENING   : ≤4 rounds → end_phase   (may be slept through, §2.1)
  → world tick
  → NIGHT tick (no agent; automations + work orders + weather)
  → Day results + REFLECTION : ≤3 rounds (memory state update + review) → end_day   (skipped on quiet days, §2.2)
[Session closes; KB persists]
```

- Every phase skippable (`end_phase` first call); a fully quiet day costs ≈ 2–3 rounds (§2.1–2.2). Round caps and their rationale are in §5.
- **Phase-locked tools** are rare. Memory reads and `update_memory` are available in every interactive phase (§2.2); the post-Night Reflection window exposes only memory tools, `reflect`, and `end_day`. `sell_spot` executes at the Evening close — placement is allowed only in Evening to keep one settlement event per day. Everything else is condition-gated, not calendar-gated.
- **Inference response and interruption policy.** FarmBench sets no fixed wall-clock deadline and does not automatically retry inference. A valid `end_phase`/`end_day` call is the explicit wait/pass signal; natural-language text is not interpreted as one.
  - A response with no usable tool call or end-of-phase signal (including an empty or text-only response) is logged as `no_action_response`. If rounds remain, the phase closes with no further agent actions: existing orders stand, the world ticks, and the next phase proceeds. This is a phase-level failure, not an automatic run-ending timeout.
  - If the round budget is exhausted, the phase closes normally; the runner does not issue another request to solicit an empty final turn.
  - An explicit provider/API failure ends the run as `provider_failure`. If an inference hangs or loops, the operator may interrupt the run; an interrupted in-flight request is recorded as a failed attempt and scored at the last committed state. If forced termination prevented a final status write, post-run analysis identifies the incomplete request from its durable start record and missing completion record. The cause is not guessed from missing data.
  - Failed or interrupted runs are not restarted or resumed from checkpoints. They are scored at the stop point using forced-liquidation NAV (24 §5.2), flagged with their failure status, and count in the model's median (23 §2a). `harness_error` (an operator engine/CLI bug) is excluded and replaced so the model retains its full number of runs.
- Refresh the state-derived tool schemas at the next phase boundary after an action that activates an enterprise (this is also when purchased assets actually arrive); include the activated domain names in that phase update. Changing the tool set only at phase boundaries keeps the request prefix stable for provider-side caching within a phase (§6.1, §6.4).

### 2.1 Adaptive phases: sleeping and waking

Most days on a farm are routine, so the engine lets the agent spend rounds only where timing matters. Phases are never removed: the world ticks at every phase boundary whether or not the agent is present. What varies is whether the agent is *asked* to act.

`end_phase` takes an optional `wake`:

| `wake` | Effect |
|---|---|
| `auto` (default) | Open the next phase, except the **quiet-pass** below |
| `afternoon` / `evening` | Sleep until that phase (intervening ticks run without the agent) |
| `next_morning` | Sleep until the next Morning session; reflection is skipped unless `reflect=true` or the day was not quiet |
| `wake_in_days: N` (1–30) | **Multi-day sleep.** Skip the agent for N whole days and wake at Morning of day+N. See below |

**Multi-day sleep.** If a crop is growing and nothing needs doing, the agent can skip days or weeks. The engine runs every skipped phase and tick without the agent: weather, crop and animal growth, passive stats, standing automations and already-running work orders, fixed costs, wages, loan and lease obligations, and scheduled deliveries all post as normal. Nothing is paused or softened, and harm from absence (a missed frost, a disease outbreak, a stockout, a missed deadline) is accepted as the model's own decision. The agent is not told about future events beyond what it already knows. Options: `interrupt` (default `critical`: wake early on critical-severity triggers only: critical alert, animal emergency, machine breakdown that stops a running order, a margin call or insolvency event) or `interrupt: "none"` (sleep exactly N days regardless). The full wake-early list below applies to single-phase and next-morning sleeps; a long sleep uses the `critical` subset unless `none` is chosen. Sleeping never skips a mandatory engine event (year-end, bankruptcy checks). The sleep, its length, any interruption and the losses incurred during it are logged for diagnostics (22). On waking, the briefing carries a compact digest of the skipped days (postings, events, work-order outcomes) so the agent can recover context.

**Quiet-pass (default rule).** The Afternoon phase is passed automatically when *all* hold: no mutating call was made this phase, no work order is running or queued, no obligation, delivery slot, appointment or contractor window falls before the Afternoon ends, and no critical alert is unresolved. The pass is logged, the tick still runs, and the agent can override it with an explicit `wake`. Evening is never auto-passed, because it is the commitment point for market settlement, input orders and overnight setup.

**Wake-early triggers.** While asleep the agent is woken at the first phase where any of these public events occurs: a critical alert; a machine breakdown; a work order paused, failed or completed; an animal event (labour, disease, injury); a weather event beyond the published thresholds (frost, hail, storm, flood); a scheduled delivery, appointment or contractor arrival; a limit-order fill; a queued task that started or failed; a deadline falling within the next phase. The list is published, derived only from public run state, and identical for all models. It never uses hidden state or future weather, so it cannot leak the seed.

Sleeping is a planning decision, not a shortcut. An agent that sleeps through Evening cannot place `sell_spot` or tomorrow's input orders that day. The Morning briefing carries a plain `quiet_day_hint` (`no scheduled events, running work orders or near-term deadlines`) so a model can make that call from facts instead of guessing. All rules are in the system prompt in plain language.

### 2.2 Reflection on quiet days

Reflection is offered when the day produced something worth recording: a non-routine posting, an event, a work-order change, a stockout, a loan or contract change. On a day with none of these the session closes without a reflection round, and the day summary is delivered as the opening section of the next Morning briefing. Because `update_memory` is available in every interactive phase (§6.5), nothing important has to wait for reflection; a plan or commitment can be recorded the moment it is made. The agent can always ask for reflection with `end_phase(wake="next_morning", reflect=true)`, so cross-day memory is never lost; it just isn't forced on idle days.

---

## 3. Observations

### 3.1 Morning briefing (pushed)

```json
{
  "date": {"day": 256, "iso": "2027-11-11", "weekday": "Thursday", "season": "fall", "phase": "morning", "daylight_hours": 9.8},
  "cash": {"balance": 41200.55, "credit_available": 15000, "overdraft_active": false},
  "capacity": {"rounds_left": 5, "crew_hours": 14.5, "machine_hours": 9.0,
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
  "kb_monthly_pnl": {"september": {"revenue": 41200, "expenses": 18750, "net": 22450}},
  "yesterday": {"yearIndex": 0, "day": 255, "postingCount": 3,
                "revenueCents": 4120000, "expensesCents": 1875000, "netCents": 2245000,
                "events": [], "completedWorkOrders": []}
}
```

`yesterday` is included in a Morning observation only when the prior day closed without Reflection.

### 3.2 Phase updates (pushed)

Delta after every tick: what work orders progressed/paused and why, weather actually applied, immediate events (sheep lambed, rain started, machine failed mid-op), scan results if `scout_field` resolved.

### 3.3 Day results (pushed, post-Night)

Full-day P&L postings, production/consumption totals, event outcomes, storage changes, GDD/precip accrued, work-order summaries, hunger/labor events that fired overnight.

---

## 4. Tool Catalog

### 4.0 Consolidation: domain tools with `action` and `items[]`

The rows below are the *operations*. Exposed to the model, near-duplicate operations are collapsed into a few **domain tools**, each with an `action` enum and a per-action schema (a discriminated union), so the model sees roughly 25–30 tool definitions instead of ~100. This cuts the per-call schema cost (§7.2) and keeps the tool list scannable, while each action keeps its own required fields and validation. There is deliberately no single catch-all tool.

| Domain tool | Actions (operations from the catalog) |
|---|---|
| `field_work` | `till`, `plant`, `fertilize`, `spray`, `weed`, `irrigate`, `harvest`, `roll`, `mulch`, `pick_stones`, `bale_straw`, `terminate_cover`, `scout` |
| `work_orders` | `pause`, `resume`, `reorder`, `cancel` |
| `machinery` | `repair`, `refuel`, `move`, `configure`, `unload_combine`, `calibrate`, `schedule_maintenance`, `buy`, `lease`, `sell` |
| `livestock` | `feed`, `water`, `vet`, `vaccinate`, `breed`, `collect`, `move`, `hives`, `shear`, `husbandry`, `assist_birth`, `colostrum`, `clean`, `mix_tmr`, `buy`, `sell`, `send_to_processing` |
| `market` | `sell_spot`, `limit_order`, `buy_futures`, `close_position`, `haul`, `sign_contract`, `sell_product`, `schedule_delivery`, `custom_work` |
| `finance_land` | `buy_land`, `lease_land`, `sell_or_return_land`, `loan`, `insurance`, `grant`, `file_report`, `business` |
| `labor` | `hire`, `fire`, `assign_task`, `contractor`, `certify`, `off_farm`, `attend_event`, `schedule` |
| `inputs_storage` | `order_input`, `soil_test`, `manage_storage`, `construct`, `set_automation` |
| `get_status` | domain getters (`field`, `herd`, `machine`, `storage`, `finance`, `labor`, …) with `ids[]` |

Information tools used every day (`get_briefing`, `get_weather`, `get_market_offers`, `get_playbook`, `read_document`, …) and the Memory and Control tools keep their own names. Each mutating domain tool takes `items[]` (§1.1).

**Aliases.** The legacy operation names used in documents 04–14 (`harvest_field`, `feed_animals`, `sell_spot`, `call_vet`, …) remain valid **registry aliases** that resolve to `(domain tool, action)`. They are documentation names and may also be accepted by the harness as a convenience; the registry (`src/farmbench/tools/registry.ts`) is the authority for the mapping, and a test asserts every referenced operation resolves (24 §3.5). Phase gating, eligibility and error codes are defined per *action*, as in the rows below.

The per-action `Phase` column in the tables is unchanged. The `action`-taking tools with different phase rules (for example `market.sell_spot` Evening-only, `livestock.feed` any phase) are gated per action and return `WRONG_PHASE` for that item only.

**Provisional count: ~109 rows (~104 unique tool names after collapsing bundled variants)** — Information 27 (incl. 16a–16j) · Field & Operations 29 (17–23, 21a, 23a–23d, 24–30, 25a, 30a–30i) · Livestock 18 (31–38, 31a, 38a–38i) · Markets & Logistics 11 (39–44, 44a–44d) · Finance & Land 7 (45–49, 49a–49b) · Labor 8 (50a–50h) · Equipment & Asset Market 3 (56–58) · Memory 5 (51–55) · Control 2 (end_phase, end_day). The implementation registry (`src/farmbench/tools/registry.ts`) is the single authority; it currently exposes 187 unique tool names across 38 domains (see `bun run docs:tools`), so treat the row counts above as historical. Every tool referenced by 05/07/08/14 must resolve there (24 §3.5). Tool names and schemas remain design-level until aligned with that registry.

> **Gap-closure pass:** the original catalog had no verbs for buying inputs, buying/selling machines or livestock, selling non-grain products, refuelling, moving machines, unloading a combine, soil testing, or checking obligations — all of which are referenced in the system docs. Rows 16a–16b, 30a–30g, 38a–38d, 44a–44b, 50e and 56–58 close those gaps. This is the intended action coverage; reconcile it with the farming-year checklist in 14 §6 and the generated implementation registry before treating the catalog as final.

### Tool discovery and progressive disclosure

The full action space is intentionally broad. Do not send every tool schema on every model call. At each session start and at each phase boundary, the harness obtains the run's active tool schemas from `GET /runs/{id}/tools`; it sends the same state-derived set to every adapter. The set is held fixed for the duration of a phase. Tools for a currently active enterprise are exposed, while unrelated control surfaces are withheld to reduce prompt overhead (for example, herd-care and milking tools are not sent when the farm has no relevant animals or dairy setup).

Progressive disclosure must not make enterprises undiscoverable or prevent investment. Keep general farm, catalog/guide, land, equipment, construction, input-ordering, and enterprise-entry tools available where applicable. In particular, livestock purchase and facility construction remain discoverable before livestock exists. A successful purchase or construction activates the relevant care/production tools in the next tool-list refresh; newly activated domains are announced in the next phase update. `read_document` and the enterprise catalog expose requirements, so the agent can plan an expansion before owning it.

Eligibility is a deterministic function of public run state and published prerequisites, never model identity, score, or private state. The API reports active domains and the public prerequisite for inactive domains, logs each tool-set version, and rejects calls to inactive schemas with `TOOL_NOT_AVAILABLE` plus the activation condition. The agent can request active schemas by domain; it cannot bypass an unmet prerequisite. CI verifies identical tool lists for identical states, expected activation after a valid purchase/build, and no loss of an entry path to an enterprise.

> Phase key: **\*** = any interactive phase (M/A/E) · **M** · **A** · **E** · **R** reflection only. Availability is *necessary but not sufficient* — condition gates still apply.

### 📊 Information (26) — all phases (\*)

| # | Tool | Purpose | Key params |
|---|---|---|---|
| 1 | `get_farm_overview` | One-page: date, cash, acreage, herd totals, crop totals, alerts count | — |
| 2 | `get_financial_report` | P&L for **any window**: `days=N` (trailing) or `from_day`/`to_day`, or `monthly=true` (full-year monthly summaries) | `days?`, `from_day?`, `to_day?`, `monthly?`, `category?` |
| 3 | `get_ledger` | Full-year transaction list — arbitrary range, filters, cursor pagination | `from_day?`, `to_day?`, `category?`, `cursor?`, `limit?` |
| 4 | `get_weather_forecast` | Daily forecast with approximate confidence bands, within the current crop year | `days` (1–7) |
| 5 | `get_field_status` | Stage, moisture, trafficable, pest/weed/disease (last-scouted + age), work orders on field | `field_id?` |
| 6 | `get_soil_report` | N-P-K, pH, OM, erosion, compaction, seedbank | `field_id` |
| 6a | `get_soybean_nitrogen_guidance` | Plan 04 §2 provisional no-routine-N guidance; exceptional N cases and other nutrient recommendations are not modeled | — |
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
| 16j | `get_playbook` | Read-only how-to for one domain (e.g. `harvest`, `lambing`, `grain_marketing`): the order of steps, which tools to call, which checks to make first, common failure codes and their usual fix. Mechanics and workflow only, never agronomic or market judgment (§7.3). Replaces carrying long instructions in every request | `domain` |

*Financial note:* tools 2–3 query the **complete append-only ledger** for the whole year — the KB's auto-records (30-day detail + permanent monthly summaries) are a convenience cache, never the only source (02 §14).

*Action-capacity note:* task tools reserve capacity from the phase budget (01 §Phase Action Budget). A call that cannot be served returns `QUEUED` with an estimated start tick rather than executing for free. `get_action_capacity` is the planning counterpart to `get_work_orders`.

### 🚜 Field & Operations (29) — \* unless noted

| # | Tool | Phase | Purpose | Key params |
|---|---|---|---|---|
| 17 | `scout_field` | \* | Fresh pest/weed/disease/estimate; costs a worker half-tick; results in next phase update | `field_id`, `worker?` |
| 18 | `till_field` | \* | Starts a multi-day **WorkOrder** (moldboard/chisel/no-till) | `field_id`, `mode`, `machine_id`, `operator` |
| 19 | `plant_field` | \* | Full-field seasonal-crop planting WorkOrder; currently requires a trafficable field, with crop-specific soil-temperature/seedbed gates still pending | `field_id`, `crop`, `seed_units` (total in the first catalog rate unit); optional `machine_id` + `operator` activates immediately |
| 20 | `apply_fertilizer` | \* | N-P-K/lime/manure WorkOrder | `field_id`, `product`, `rate_per_ac`, `machine_id?`, `operator?` |
| 21 | `apply_pesticide` | \* | Spray WorkOrder with target | `field_id`, `product`, `target`, `machine_id`, `operator` |
| 21a | `weed_field` | M/A/E | Mechanical weed control WorkOrder by stage: `mechanical` (small — cheap, slow, no residue), `hoe` (medium, between-row crops only), `herbicide` (large — reroute to `apply_pesticide`, residue/compliance cost). Stage ladder in 04 §6; mis-timing forces the expensive path. | `field_id`, `method`, `machine_id`, `operator` |
| 22 | `irrigate_run` | \* | Manual irrigation run (also possible via Night automation) | `field_id`, `mm` or `hours` |
| 23 | `harvest_field` | \* | Starts a full-field harvest WorkOrder for a mature, priced seasonal crop. Forage/perennial harvest chains, moisture grading and harvest-delay losses remain planned work. | `field_id`; optional `machine_id` + `operator` activates immediately |
| 23a | `roll_field` | M/A/E | Starts rolling WorkOrder: post-plant firming (+2.5% window), small-stone removal, grass-roll credit. | `field_id`, `machine_id`, `operator` |
| 23b | `mulch_field` | M/A/E | Starts mulching WorkOrder: post-harvest stubble (+2.5% window, before next tillage). | `field_id`, `machine_id`, `operator` |
| 23c | `pick_stones` | M/A/E | Starts stone-picking WorkOrder: clears large stones (root-crop quality drag + machine wear otherwise). Slow — schedule ahead of root-crop harvest. | `field_id`, `machine_id`, `operator` |
| 23d | `bale_straw` | M/A/E | Bales the straw swath left by a grain harvest (05 bedding loop, saleable byproduct). Needs baler; competes with forage baling for the machine. | `field_id`, `machine_id`, `operator` |
| 24 | `pause_work_order` | \* | Voluntary pause (free machine/operator early) | `order_id`, `reason` |
| 25 | `activate_work_order` | M/A/E | Bind a machine and operator to start or manually resume an order; weather-paused work auto-resumes at the first eligible field-hours tick (09 §2) | `order_id`, `machine_id`, `operator` |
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
| 31a | `manage_water` | \* | Fill, thaw, test, treat or repair a livestock water system; consumes the relevant water, supplies, labour and equipment (05 §3) | `source_id`, `action`, `amount?`, `product?` |
| 32 | `call_vet` | M/A | Vet arrives same window (fee); treatment applied | `species`, `issue?`, `treatment?` |
| 33 | `vaccinate` | M/A | Preventive | `species`, `vaccine` |
| 34 | `breed_animals` | \* | Start gestation | `species`, `method` |
| 35 | `collect_products` | \* | Eggs/wool → inventory; **dairy milk twice daily (M/E)** requires parlor + bulk tank | `species`, `lot_id?` |
| 36 | `send_to_processing` | \* | Ship head; grade/cash after kill-cycle delay | `species`, `head_count`, `grade_target?` |
| 37 | `move_herd` | \* | Pasture rotation / isolation / lambing pen | `species`, `dest` |
| 38 | `manage_bees` | M/A/E | Inspect or establish colonies, configure placement, manage seasonal pollination offers, split, feed, treat mites or requeen from inventory, or harvest extracted honey in Evening (06 §2–4) | `action` (`inspect`, `establish`, `place`, `offers`, `accept_contract`, `inspect_contracts`, `split`, `feed`, `treat`, `requeen`, `harvest`); `place` uses `colonyId`, `site`; `accept_contract` uses `offerId`, `hiveCount`; `split`/`treat`/`requeen` use `colonyId`, `inventoryLotId`; `treat` also accepts optional `force` |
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
| 44a | `sell_product` | E | Sell eggs/milk/honey/wool/meat by grade and channel; honey auction is available during the catalog nectar season | `product`, `qty`, `grade?`, `channel?` |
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
| 49a | `file_report` | \* | File a compliance/insurance report before its deadline: acreage report, production report, prevented-planting notice, application/NMP records, movement records, `lender_package`, `audit_response`, `waiver_request`, `force_majeure` (08 §5), `dispute` (07, frivolous disputes cost standing; 20 §2 row 9) (08 §6, §9). `report_type=nmp` voluntarily records planned N rates for every farm field without a fee or synthetic-N threshold enforcement; `report_type=application_records` snapshots completed nitrogen applications by crop year and supports revisions. `report_type=mmp` remains unavailable until manure application records and filing documents are modeled. | `report_type`, `fields[]?`, `answers{}`, `year_index?` |
| 49b | `manage_business` | E | Business actions (08 §9): change entity, retirement contribution, offer/withdraw a personal guarantee, buy/redeem co-op equity, request appraisal, choose policy renewal terms | `action`, `params{}` |
| 49c | `get_nmp_status` | \* | Read voluntary synthetic N-plan status and annual nitrogen-record filing status/freshness; use `get_mmp_status` for manure-plan applicability | `year_index?` |
| 49d | `get_mmp_status` | \* | Calculate MMP applicability from scenario-installed CFO design capacity, quote initial/annual fee amounts, and report deferred filing/collection workflows | — |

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
| 50h | `set_worker_schedule` | E | Set a hired worker's upcoming shifts, rest days and planned leave; validates daily/weekly limits and work-order bindings | `worker_id`, `schedule`, `effective_day` |

*(`dispatch_machine` folded into the WorkOrder-starting field tools 18–23 — starting an op *is* the dispatch.)*

### 🏗️ Equipment & Asset Market (3) — E recommended

| # | Tool | Purpose | Key params |
|---|---|---|---|
| 56 | `buy_equipment` | Order new/used machine, implement or header; lead time, financing, trade-in | `item`, `condition?` (used), `finance?`, `trade_in?` |
| 57 | `lease_equipment` | Lease a machine for a term (starting fee + recurring fee) instead of buying | `item`, `term_days` |
| 58 | `sell_equipment` | Sell/trade in a machine or implement; price = depreciation schedule × condition | `machine_id`, `trade_in?` |

*Note:* large/specialist machines carry multi-week lead times (13 §4, 15 §4). Buying the combine in October does not put it in the shed for October; leasing and `book_contractor` are the pressure valves. Implements and headers are separate assets and must be attached (`configure_machine`) before the matching work order can start.

### 🧠 Memory (5) — memory state: read and update in any interactive phase and in Reflection; scratchpad: within-day only

Cross-day memory is the typed **memory state** (§6.5), read and changed only through these tool calls. The text scratchpad is a day-scoped working area and is cleared when the session closes; anything meant for tomorrow must be written to the memory state.

| # | Tool | Purpose | Params |
|---|---|---|---|
| 51 | `update_memory` | Apply a validated delta patch to the memory state: add or change entries, or delete them with `null`. Atomic (all or nothing); returns the applied diff, new `version` and per-section size use | `patch{section→{entry_id→entry\|null}}`, `confirm_delete?` |
| 52 | `get_memory` | Read all memory, section/entry-filtered cursor pages, or paginated archived values | `section?`, `entry_id?`, `archive?`, `cursor?`, `limit?` |
| 53 | `write_scratchpad` | Within-day free-text working notes (arithmetic, drafts, reminders to self for later phases today); cleared at session close and archived in the run bundle only | `text`, `mode` (append/replace/replace_marker) |
| 54 | `read_scratchpad` | Read today's scratchpad; filter and paginate | `marker?`, `cursor?`, `limit?` |
| 55 | `end_day` | Close reflection | — |

### ⏭️ Control

| Tool | Purpose |
|---|---|
| `end_phase` | Finish current phase; world ticks. Optional `wake` (`auto`/`afternoon`/`evening`/`next_morning`), `wake_in_days` (1–30), `interrupt` (`critical`/`none`) and `reflect` (bool); see §2.1–2.2 |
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
| Morning | 5 | All \* + M-preferred (feed, vet, scouting, orders, documents, finance) |
| Afternoon | 4 | All \* + typical fieldwork |
| Evening | 4 | All \* + E-specific (spot/futures, automations, maintenance booking, land, hiring) |
| Reflection | 3 | Memory only + `end_day` |
| **Max/Day** | **16** | |

Why these numbers: a round can carry up to 12 batched calls, so the cap limits *back-and-forth*, not the number of actions. Planning should be batched (check state → act on it in one round). Morning gets one more round because it carries the briefing triage and the heaviest ordering. The figures are provisional and are frozen only after the pilot reports observed rounds per phase (14 Q2); the engine records rounds used per phase from the first run so the cap can be set from data, with a target of the 95th percentile of rounds used on non-quiet days.

**Running out of rounds is never abrupt.** Every response carries `rounds_left`. When one round remains, the tool response includes a plain notice (`last round this phase: batch remaining actions, then end_phase`). On exhaustion the phase closes with an explicit `round_budget_exhausted` message that lists what was queued and what was left undone; orders already issued continue normally, nothing is rolled back, and unfinished intentions can be carried in a note at the next opportunity. The event is logged and counted as a diagnostic (22), not as an error.

**Reporting.** Per run, the CLI runner records rounds per phase, quiet-pass and sleep counts, wake-trigger counts, provider/local token metrics where available, and latency per inference request (§6.4). Cost is reported and never ranked (23 §3e).

**Failed calls, retries and spam (20 §2 rows 9, 12, 13):**
- A call rejected at schema validation (`VALIDATION_ERROR`, `UNKNOWN_ID`) never touches state and is free of game cost, but still counts toward the round's call cap (provisional 12 calls per round, each carrying up to 25 `items[]`, §1.1).
- A call that reaches the engine and fails on a state rule (`INSUFFICIENT_FUNDS`, `FIELD_NOT_READY`, `CONTRACTOR_UNAVAILABLE`, …) is logged and costs nothing in game terms, and it still uses a round.
- The **third identical failing call** (same tool, same arguments, same error) within a phase is rejected with `LIMIT_REACHED` without evaluation; the lock clears at the next phase.
- Mutating calls carry idempotency keys (03 §1); a harness retry with the same key returns the original result and charges nothing.
- Information tools are free of game cost but consume rounds; the oracle defence is that they return only what the farm could know (hours, fees and lags apply to scouting, lab tests and reports).

Two separate budgets apply. Rounds cap *decision bandwidth*; the phase operating budget (01 §Phase Action Budget) caps *physical capacity*. A model can have rounds left and still be unable to feed another herd because the crew is already bound to a work order. Conversely, it can have crew hours left and no rounds to issue orders. Both are visible in the session header (`rounds_left`, `crew_hours_left`, `machine_hours_left`, `field_hours_left`) and via `get_action_capacity`.

---

## 6. Memory System

Three layers:

1. **Auto-records (engine-written, on demand):**
   - Financial detail: **last 30 days** daily P&L (pruned FIFO).
   - Financial monthly: **permanent** 12-month summary table — never pruned.
   - Operations: 30-day rolling (fields, herds, machines, work orders).
   - Market: 30-day closes + season-to-date range.
   - **Full-year ledger** always queryable via `get_ledger` / `get_financial_report` — year-long runs must never hit a "history forgot" wall.
2. **Memory state (agent-authored, cross-day, structured):** a typed, schema-validated document the agent edits with delta patches (§6.5). It replaces FoodTruck Bench's free-text scratchpad and key-value store as the only thing the agent itself carries from one day to the next.
3. **Scratchpad (free text, within-day only):** working notes for the current day, cleared when the session closes.

Each morning starts a fresh conversation, following FoodTruck Bench's daily-session pattern, but does **not** replay the full history or the auto-records. Send the fixed system prompt, the tool schemas, the complete **memory state** (SKILL.state-style; whole), a compact current-farm summary, relevant recent changes, urgent alerts/deadlines, and the current-day transcript. Phase updates contain only new or changed facts plus still-active critical alerts. Do not repeat unchanged inventories, old ledger rows, stale alerts, all crop/animal guides, or prior-day transcripts in every request.

The complete persistent records remain available to the agent on request. `get_memory` and `read_scratchpad` are read-only and available in any interactive phase; `update_memory` and `write_scratchpad` are also available in any interactive phase and in Reflection. Reads support filters and cursor pagination, with explicit `has_more`/next-cursor responses. Ledger and long-history tools also paginate. Nothing in the memory state is ever silently truncated or deleted by the runner: removed entries move to a retrievable archive (§6.5). FarmBench adds no independent token budget; the selected model/runtime's context window is the limit. Preflight discovers and records the advertised context window and effective runtime setting where available. Before each request, compare an available token estimate for the full input (system prompt, tool schemas, memory, briefing and current-day history), plus the configured output allowance, with that window. The runner does not silently truncate or omit content to fit; if a known limit is exceeded, it records a context-limit failure before sending, and otherwise records any provider rejection explicitly.

The standard payload construction rules are identical across models and adapters, but the selected active tools and state facts may change as the public farm state changes. The runner reports payload bytes/tokens, tool-schema count, discovered/effective context window and source sections per request so context growth can be measured. Token counts are provider-reported or explicitly marked estimates. If a provider rejects a payload or cannot continue, classify the reason as specified in 23; never silently summarize or truncate on the model's behalf.

Nothing else crosses sessions: no chat history, no engine hints, no scratchpad.

### 6.1 Context layers

Context is built in layers ordered from most stable to most volatile. The goal is *the right information at the right time*, not the smallest possible prompt: nothing the agent needs for a sound decision is withheld, and nothing it does not need is repeated.

| Layer | Content | Stability | Design target |
|---|---|---|---|
| L0 System prompt | Role, world mechanics, phase/sleep/wake rules, operating and memory doctrine, units (§7) | Fixed for the whole run | ~3–5K tokens |
| L1 Tool schemas | Active-domain tools with full descriptions (§7.2) | Changes only at phase boundaries on enterprise activation | Core ≈ 10–12 tools always on; each domain adds its own; report schema size against the model's discovered context window |
| L2 Memory state | The agent's own cross-day memory state (§6.5), returned whole, minified | Changes when the agent calls `update_memory` | Bounded by section limits (§6.5) |
| L3 Daily briefing | Compact current-farm summary, alerts, deadlines, yesterday's summary | Changes daily | See §6.3 |
| L4 Phase updates and transcript | This day's tool calls, results and deltas | Grows within the day (≤16 rounds) | Bounded by protocol rounds; total payload must fit the selected model/runtime context window |
| On-demand | `get_crop_guide`, `get_playbook`, `read_document`, ledgers, history, archived memory entries | Fetched only when the agent asks | Paginated |

The L0/L1/L2 prefix is identical across the rounds of a phase and, on most days, across the whole day. Layers are always emitted in this order so provider prefix caching applies (§6.4).

### 6.2 Principles

1. **Push what changes a decision; leave the rest to a call.** Alerts, deadlines, capacity and what changed since the last phase are pushed. Reference material, long histories and per-record detail are one tool call away, and the briefing names the tool to call.
2. **Deltas, not repeats.** Phase updates list new or changed facts and still-active critical alerts only. Inventories, herd tables and field lists are not re-sent unless changed. A change is stated with its old and new value (`corn bin B-2: 4,100 → 3,300 bu`) so the model need not diff.
3. **Summaries are complete at the record level.** A summary line is a whole statement with units and a cause (`F1 harvest paused: precip 6 mm, moisture 74 %, resumes when trafficable`). Never cut a sentence, row or JSON value mid-way. If a list is too long, page it at a record boundary with `has_more` and `next_cursor`, and say how many records remain. Sort order is declared and stable (most urgent first, then by id).
4. **Compact encoding, stable shape.** Responses are minified JSON with stable key order, no pretty-print whitespace, no null/empty keys, no restated request echo, ids paired with a short name once, units declared in the schema rather than repeated per value, and shared sub-schemas defined once. The envelope (§1) is kept small and constant.
5. **Hints stay, boilerplate goes.** Error `hint`s and `note`s that name the blocking resource, a start tick or an alternative are the highest-value tokens in the protocol and are kept in full. Generic reminders, repeated disclaimers and restated rules belong in L0 once, not in each response.
6. **Within a day the transcript is kept whole.** At most 16 rounds with compact outputs does not need compaction, and the harness does not summarize or drop earlier turns on the model's behalf. Across days nothing is replayed, only the memory state and the briefing (§6, §6.1).
7. **Never silently shrink.** Any context-window failure is recorded explicitly and not repaired by trimming (§6, 23 §3e). The provider/runtime limit is the only context cap; optional compaction modes, if ever added, are a separate labelled evaluation mode.

### 6.3 Briefing shape

The Morning briefing is built from sections, each with a priority; all sections are always present when non-empty, ordered by urgency:

1. **Yesterday** (only if no reflection ran, §2.2) — day results in a few lines.
2. **Needs attention** — critical/warn alerts, work orders needing a decision, obligations due within the next 3 days, wake triggers fired overnight.
3. **Now** — cash, capacity, one-line status per enterprise (field, herd, storage, machines, crew), forecast for the next 3 days with a pointer to `get_weather_forecast` for 7.
4. **Soon** — obligations and scheduled appointments beyond 3 days, as dated one-liners.
5. **`quiet_day_hint`** (§2.1).

Detail behind any line (full field table, herd roster, ledger, 7-day forecast, contract terms) is fetched with the named tool. The briefing for a large farm still lists *every* active enterprise, just at one line each, so nothing is hidden from the agent; it is only summarized to the level where it can decide what to look at. The line formats are part of the contract and tested for completeness (every alert, every active work order, every due obligation appears).

### 6.4 Measurement

During pilots and every official run the harness records per request: tokens by layer (L0–L4), tool-schema count and tokens, cached vs. uncached input tokens, output and reasoning tokens, and the source sections of the briefing. Per run: total and per-day tokens, cache hit rate, and API dollars. Design targets above are tuned from this data (14 Q2), not enforced as caps (the memory-state section limits in §6.5 are schema rules, not context caps). The memory state is part of every request, so its size per day is reported as its own line item and its growth over the run is a standard diagnostic (22).

The cache-friendly ordering requires no provider-specific behaviour: it is the same ordering for every model. Provider caching policy is disclosed and recorded (23 §3e).

### 6.5 Memory state (cross-day, SKILL.state-style)

**Why.** FoodTruck Bench's free-text scratchpad grows without bound and leaves stale beliefs in the text that a model must reconcile each morning. SKILL.state (Tiwari & Chung, Google; arXiv 2608.26263) replaces an append-only history with an explicit, mutable state edited by validated deltas; in its experiments this kept prompts flat, cut token use by an order of magnitude and removed multi-turn recovery from stale facts. A hard-capped free-text summary and sliding-window truncation performed far worse than structured state at the same size, which is the reason to structure the memory rather than merely shorten it. FarmBench adopts the idea for **cross-day memory only**. Within a day the transcript is kept whole (§6.2.6); the paper's per-step amnesia is not adopted.

**Shape.** One state document per run, versioned, identical schema for every model. Entries are keyed by an id the agent chooses and are typed per section:

| Section | Entry fields | Holds |
|---|---|---|
| `plans` | `text`, `due_day?`, `refs[]?` | Intentions not yet executed (harvest F1 after rain; buy feed before the strike) |
| `commitments` | `what`, `counterparty?`, `due_day`, `refs[]?` | Obligations the agent has taken on or relies on (contracts, bookings, quotes with expiry) |
| `hypotheses` | `claim`, `evidence`, `status` (open/supported/refuted), `check_by?` | Beliefs being tested (price elasticity, a supplier's reliability, a spray timing) |
| `watch` | `what`, `trigger`, `check_by?` | Conditions to look for later (frost risk, pest pressure, basis widening) |
| `beliefs` | `value`, `as_of_day`, `basis?` | Standing estimates (yield per field, feed conversion, price anchors), each with the day it was last confirmed |
| `lessons` | `text`, `source_day?` | Durable rules learned from results |
| `notes` | `text` | A small free-text escape hatch for anything the schema did not anticipate |

`refs[]` holds engine ids (`F-###`, `WO-###`, `C-###`, ...) and is validated (`UNKNOWN_ID` on a bad id). The schema is authored once, published, and versioned with the catalog and prompt hashes; it is never tuned per model.

**Update contract (`update_memory`).**
- A patch is `section → entry_id → entry`, merged into the state; `null` deletes the entry. A call may carry several sections.
- **Atomic and validated.** The engine validates the whole patch against the schema and limits before applying it. An invalid patch changes nothing and returns `MEMORY_SCHEMA_VIOLATION` naming the section, entry and field. A section over its limit returns `MEMORY_SECTION_FULL` with the current size, the limit and the oldest/stalest entry ids so the agent can compact; the harness never trims for it.
- **Delete safeguard.** Deleting more than 3 entries in one patch, or any entry that is the target of an open `refs[]`, requires `confirm_delete: true`; otherwise `CONFIRM_REQUIRED` lists exactly what would be deleted. This guards against the dominant failure the paper reports for weaker models (accidentally dropping existing keys during a merge).
- **Nothing is lost.** A deleted entry moves to an archive with its deletion day, retrievable through `get_memory(archive=true)`. Overwriting an entry archives the prior version.
- **Result.** The response echoes the applied diff, the new `version` and per-section usage (entries and characters against the limit), so the agent sees what changed without re-reading everything.
- **Limits.** Published per-section limits on entries and characters per entry, identical for all models. They are a schema validity rule, not a context cap: they exist so the state stays a state rather than a diary, and violations are explicit and recoverable. Initial values are generous and set from the pilot (14 Q2); the target is a whole-state size that stays small relative to the briefing.

**Public-state hooks.** Dates the agent itself records (`due_day`, `check_by`) are public to the agent, so the briefing's "Needs attention" section lists memory entries whose `due_day`/`check_by` falls within the next phase, and flags an entry whose `refs[]` point at a work order, contract or field that has since closed or changed. This surfaces stale beliefs without the engine judging the agent's content.

**Within-day scratchpad.** `write_scratchpad` / `read_scratchpad` give free-text working space for the current day (arithmetic, drafts, reminders to self for a later phase). It is cleared at session close, never injected into later days, and kept only in the run bundle for diagnostics. Anything worth keeping across days must be written to the memory state.

**Tools, not magic.** All memory access is through ordinary validated tool calls (§4 Memory), logged in the run archive like any other action. Each day's complete memory snapshot is retained for post-run analysis; archive checksums detect altered files (23 §3b). No hidden harness summarisation happens on the model's behalf.

**Known limits (from the paper).** A structured state is only as good as what the agent chose to record; something whose relevance was not recognised when first seen can be missed. Mitigations here: the `notes` escape hatch, on-demand access to the complete auto-records and ledger, and the archive. The state cannot answer questions about history itself; the ledger and auto-records can.

**Unit policy:** all tool schemas use the canonical units in [24 §1.2](24-canonical-spec.md) — acres; bu for grains/oilseeds; lb for milk, wool, honey and seed; cwt for potatoes; short tons for forage/silage/beets; L; km; mm; °C; USD. Money is integer cents at the ledger and USD at the API. Never accept an unqualified "ton"; the canonical ton is the **short ton** (2,000 lb). `get_crop_guide` and `read_document` may quote trade units, but tool parameters are canonical.

---

## 7. Prompting Principles (system prompt outline)

### 7.1 System prompt

Fixed and identical for all models (~3–5K tokens; the earlier 4–6K figure included material that now lives in tool descriptions and playbooks):

1. Role: you own and run this farm.
2. World summary: tick model, phases as time blocks, published catalogs & cost structures, work-order mechanics.
3. **Session rules in plain language:** rounds per phase and batching (`items[]` for many similar actions in one call), `rounds_left`, how `end_phase` `wake`/`wake_in_days`/`interrupt`/`reflect` work (including that skipped days are simulated without you and harm from absence is yours), that `end_phase` is the explicit wait/pass signal and a no-action response closes the phase when rounds remain, the quiet-pass rule, the full wake-early trigger list, and that ticks run whether or not you are present.
4. Tool discovery rules and the schemas for always-available tools; only current state-eligible domain schemas are included. Names `get_playbook` as the place for workflows.
5. **Agronomy stance:** the world publishes *mechanics* (GDD system, stage names, trafficability rules, replacement rates) but **does not** spoon-feed agronomic judgment — when it is safe to plant, how a crop will respond to a heat wave, and what moisture a combine tolerates are partly the model's own world knowledge. `get_crop_guide` is a reference bulletin, not an answer key.
6. Memory doctrine: "You will not remember this conversation tomorrow. Your memory state is the only thing that carries over; keep it current." Explain the sections, that `update_memory` can be called in any phase, that entries need a `due_day`/`check_by` when time-bound, that deleting archives rather than destroys, and give one short worked example patch. Describe the scratchpad as today-only. This is mechanics and format, not a hint about what the agent should believe or do.
7. No mention of: evaluation, scoring, leaderboard, seeds, simulation length, or "the AI."
8. **Operating doctrine:** every physical task needs people, machines, trucks and daylight; work orders bind resources; over-budget tasks queue. Check `get_action_capacity` before issuing a long list of chores. Units are canonical and conversions are published.

### 7.2 Tool description standard

Tool descriptions are the main place where context quality is won or lost. They are written to a template so every tool is self-sufficient and none needs repeated explanation in the prompt:

| Field | Content | Typical size |
|---|---|---|
| Purpose | One sentence: what the tool does in farm terms | 1 line |
| Use when / don't use when | When it is the right tool, and the neighbouring tool to use instead | 1–2 lines |
| Preconditions | What must be true (machine free, field trafficable, season, licence) and which `get_*` tool shows it | 1–2 lines |
| Effects and timing | What it changes, whether it starts a work order, when results appear, what it costs (money, hours, round) | 2–3 lines |
| Returns | The key fields of the response in words | 1 line |
| Common errors | The two or three error codes it usually returns and what each means | 1–2 lines |
| Parameters | Each with type, canonical unit, allowed values, default, and one-clause meaning | In schema |

Target ≈ 80–200 tokens per tool; heavier mutating tools may use more, simple getters less. Descriptions are never shortened by cutting words that carry meaning; they are shortened by removing repetition and by moving long workflows into playbooks. Parameter descriptions use the canonical units (§6, 24 §1.2) so a model never has to guess units. Enumerations use closed `enum`s with the meaning given once. Examples are limited to one per tool when the parameter shape is non-obvious; fuller examples live in the playbook.

### 7.3 Domain playbooks

`get_playbook(domain)` returns a compact workflow for one compartment: for `harvest` this would be *check forecast → check trafficability and moisture → check capacity → confirm machine/operator/truck/storage → start order → plan for pause/resume → arrange hauling and drying*, together with the tools for each step and the usual failure codes and their fixes. Playbooks teach **how to use the interface** and encode no agronomic or market judgment (the stance in §7.1.5 is unchanged). They are:
- versioned and hash-recorded with the catalog,
- identical for every model, and
- fetched only when asked for, so their size does not tax days when the domain is idle.

Per-domain context is therefore *rich where it is used and absent where it is not*: the always-on prompt stays small, while a model about to start its first harvest or first lambing can read the full workflow in one call. The system prompt tells the agent the playbooks exist and lists the domain names; the enterprise catalog and `read_document` still expose prerequisites for domains not yet active.

**Prompt boundary:** score-relevant formulas and coefficients are specified in the rules/catalogs for reproducibility, but need not all be placed in the system prompt. The harness must distinguish documented engine rules from information exposed to the agent in a run; withholding an observation is an information constraint, not a secret scoring rule.

---

*Next: [04-agronomy.md](04-agronomy.md) — crop growth, soil, work-order physics, and day-by-day yield formation.*
