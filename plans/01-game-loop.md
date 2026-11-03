# 01 — Game Loop & Calendar

**Scope of this doc:** how time works, what one day looks like end-to-end, how world resolution ticks at *every* phase (not just Night), how multi-day work orders bind machines and labor, and how sessions are managed across one or more crop years.

---

## Calendar

| Property | Value |
|---|---|
| Initial official evaluation | One 365-day crop year; save a complete resumable state after the Day 365 Night tick |
| Continuation | A saved year-end state may be resumed for another crop year; multi-year campaigns are supported by the engine but are not required for the initial leaderboard |
| Days per crop year | Day 1 = **March 1** (start of planting season) → Day 365 = **February 28**. Each crop year uses a **fixed 365-day calendar with no Feb 29**; `year_index` distinguishes repeated calendar dates across years. |
| Phases per day | 4: Morning (06:00–12:00), Afternoon (12:00–17:00), Evening (17:00–21:00), Night (21:00–06:00) |
| Interactive phases | 3 (Morning, Afternoon, Evening); Night has no agent input |
| World ticks | **4 per day — one at the end of every phase** (see §Resolution) |
| Decision points per crop year | 1,095 interactive phases (+ 365 Night ticks) |
| Seasons | Spring (Mar–May), Summer (Jun–Aug), Fall (Sep–Nov), Winter (Dec–Feb) |
| Day of week | Tracked continuously across crop years (crop-year Day 1 is Monday only for `year_index=0`; later years advance by 365 weekdays); elevators, vets, auctions, banks and dealers keep business hours |
| Daylight | Computed per day for 42°N; shortens winter field hours, lengthens summer |
| Year boundary | Annual obligations settle and recurring calendars advance; the farm continues unless the selected horizon or a terminal failure is reached |

**Why March 1:** aligns the start with the decision-heavy spring window — land, financing, planting, insurance — rather than idle winter.

### Dated calendar (fixed in the engine; shown in the briefing as countdowns)

The calendar is part of the benchmark's difficulty: many obligations are dated, and the briefing lists any dated item falling within the next 14 days, with no hints about what to do. Dates are `calendar.json` data (13 §2), keyed to the crop-year index; recurring obligations are evaluated each year. The calendar uses a synthetic fixed 365-day crop year with no leap day, and weekday progression continues across year boundaries. The owning doc gives each rule.

| Day | Date | Item | Owner doc |
|---|---|---|---|
| 1 | Mar 1 (Mon) | Lease year turnover, first rent installment, opening balance sheet, operating line available | 08 §2, §3 |
| 1–30 | Mar | FSA enrolment window (ARC/PLC election); lender annual review window opens | 08 §5, §9 |
| ~10–60 | Mar–Apr | Spring road restrictions (thaw) | 09 §8 |
| 15 | Mar 15 | Crop-insurance sales closing; seed order cut-off for best hybrids | 08 §4, 04 §2 |
| 31 | Mar 31 | First property-tax installment; thaw ends | 08 §6 |
| 46 | Apr 15 | First estimated tax payment; earliest corn insurance planting date | 08 §6, §4 |
| 51–71 | Apr 20–May 10 | Prime corn planting window | 04 §2 |
| 92 | May 31 | Corn final planting date; late-planting coverage reduction begins | 08 §4 |
| 107 | Jun 15 | Soybean final planting date; second estimated tax | 08 §4, §6 |
| 137 | Jul 15 | Acreage report; FSA reporting deadline | 08 §4, §5 |
| 185 | Sep 1 | Lease notice date; insurance premium billing; supplier prepay offers | 08 §2, §4 |
| 199 | Sep 15 | Third estimated tax payment | 08 §6 |
| 214 | Sep 30 | Second property-tax installment; end of pasture-season grazing contracts | 08 §6 |
| 215 | Oct 1 | Second rent installment; fall tillage/anhydrous window opens when soil is below 10 °C | 08 §2, 04 §2 |
| 275 | Nov 30 | Operating line balloon due (rolls on lender approval) | 08 §3 |
| 276 | Dec 1 | Forage/rainfall-index insurance sales closing | 08 §5 |
| 306 | Dec 31 | Tax year-end; household and employee year-end paperwork | 08 §6 |
| 321 | Jan 15 | Final estimated tax payment | 08 §6 |
| 336 | Jan 30 | Livestock and honeybee disaster-programme applications due | 08 §5 |
| 365 | Feb 28 | Lease/crop year ends; save year-end state after the Night tick; continue only when the CLI runner/operator starts the next year | 08 §2 |

Dates specific to a ruleset (for example the operating-line due date) are published in the run manifest, not hard-coded.

### Seasonal shape of the run

```
Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov  Dec  Jan  Feb
|--- SPRING ----|--- SUMMER ---|----- FALL ------|--- WINTER ---|
 plant & prep    grow & tend    harvest & sell    finance,
 land/seed/ins   pests/heat     storage/markets   planning,
 labor ramp      irrigation     livestock finish   maintenance
```

---

## Phase Semantics — Time Blocks

**Phase model:** Morning/Afternoon/Evening/Night are *clock windows*, not lists of permitted activities. Any operation may be issued in any interactive phase when its real-world conditions allow it:

- A combine may harvest in the **Morning** because the next three days are forecast wet — the only dry window is *right now*.
- A field operation that didn't finish in the Afternoon **keeps progressing** through the Evening tick while daylight/conditions hold and the machine/operator remain assigned; continuing into the Night tick requires an overnight standing instruction, lights and an operator shift.
- Sheep may enter labor at *any* tick, day or night — the event surfaces to the agent at its next interaction (Morning briefing, or mid-day phase update if the agent is in session).
- Feed may be eaten down to zero in the Afternoon if the Morning ration was undersized — hunger applies at the *next tick*, not only next Morning.

The phase examples below are therefore **typical rhythms**, never rules. The engine enforces only genuine physical constraints: field trafficability, machine capacity, weather windows, worker fatigue, and delivery schedules.

---

## Phase Action Budget

Phases are time blocks; tool calls initiate or reserve real work and are not free. The round cap limits how many decisions the agent can make; a second, separate budget limits what the farm can physically execute in the phase.

```
phase_budget = {
  manager_rounds : R,                        # decision bandwidth (03 §5)
  crew_hours     : Σ hours of workers not bound to a work order,
  machine_hours  : Σ hours of machines not bound / not broken,
  truck_hours    : Σ hours of trucks + qualified drivers,
  field_hours    : overlap(phase window, daylight, service hours, weather)
}
```

- **Physical tasks declare a cost.** Feeding, scouting, collecting products, vet assistance, refuelling, loading, soil sampling, shearing, fencing, manure hauling, moving machines and hauling grain each reserve `crew_hours` and/or `machine_hours`/`truck_hours` at invocation.
- **Work orders are already exclusive bindings.** A machine and its operator bound to a WorkOrder are not available for one-off tasks; their hours are therefore not in the spare pool.
- **Over-budget calls queue.** If capacity is short, the engine returns `QUEUED` with an estimated start tick. The task executes later in the phase if capacity frees, otherwise it rolls to the next tick (and the agent is told). Nothing is silently free, and nothing is silently lost.
- **Manager-only actions** (markets, finance, documents, land, memory) consume rounds but no crew hours. They are the "office work" the owner does after hours.
- **Queued tasks are visible** in the phase update and `get_action_capacity`; the agent can cancel or reorder them.
- **Shift rules:** workers have daily hour caps and mandatory rest; exceeding them triggers overtime cost and fatigue, then refusal. Night work requires a standing instruction and (for field work) working lights.
- **Daylight:** field hours are the overlap of the phase with daylight unless lights are fitted and the operation is night-safe. Planting and spraying are more daylight-sensitive than combining or hauling. Winter phases are materially shorter in the field even though the clock window is the same.

This budget is what makes the three interactive phases a **scheduling problem** rather than a menu. It also gives the benchmark a clean diagnostic: a model that issues plausible orders but never checks capacity will see `QUEUED`/`NO_OPERATOR` errors and slipping windows exactly as an overstretched farm would.

---

## World Resolution — A Tick at Every Phase End

After each phase (including Night), the engine runs a **partial world tick** in fixed order. Processes are split across the four daily ticks so nothing waits for midnight:

This order is canonical and is restated in 24 §2.2. If any other doc shows a different order, 24 wins.

```
TICK (end of any phase):
  1. Clock/window resolve     — advance phase; compute daylight, service
                                hours, shift windows; generate the weather
                                slice for the window just completed
  2. Events                   — draw per-tick hazards; promote staged events
                                whose trigger tick is now; apply instant
                                effects that change conditions before work
  3. Scheduler                — advance active work orders against available
                                field hours and trafficability; consume fuel
                                and wear for hours actually worked; execute
                                queued non-work-order tasks in deterministic
                                priority order; pause/resume/cancel per rules
  4. Agronomy                 — soil water/temperature, GDD accrual, stress
                                accumulators, pest/weed/disease; accumulate
                                tick quality and close the daily quality
                                ledger at the Night tick
  5. Livestock (incl. dairy)  — feed/water draw, health, production, growth,
                                breeding, milking, manure
  6. Apiary                   — colony state, pollination contribution, honey
  7. Machinery                — breakdown rolls for hours worked, maintenance
                                completion, fuel transfers
  8. Labor                    — hours, fatigue, pay accrual, resignations,
                                hiring pipeline
  9. Markets                  — price step, contract fills, delivery slots,
                                storage losses
 10. Finance                  — accruals, interest, premiums, filings,
                                compliance; fixed costs and daily interest
                                post at the Night tick only; bankruptcy
                                checks after postings
 11. Scoring snapshot + invariants
 12. Observation build/delta, checkpoint, day log
```

**Weather before scheduler:** the tick resolves the window that just happened, so work orders in that window use that window's trafficability, not the previous tick's.

**Event and finance cadence:** hazards are drawn every tick (per-tick rate derived from the published per-year rate in 24 §2.2); fixed costs and daily interest post only at the Night tick. Instant events surface in the current phase update; staged events reveal at Morning.

**Night is not special biologically** — it is a long tick with no agent attached. The agent's lever over Night is *automations and standing work orders* configured in earlier phases (frost heater rules, irrigation timers, overnight harvest continuation, auto-feeders). But it is *not* a free 9-hour fieldwork shift: field work after dark needs lights, an authorised operator shift, and a standing instruction (see below).

### What this changes vs. the happy-path draft

| Old (wrong) model | Correct model |
|---|---|
| Field ops "done in Afternoon" | Work orders progress across as many ticks as needed (often multi-day) |
| Night = the only biological update | Every tick advances biology; Night is just the longest window |
| Feed checked Morning-only | Feed drains per tick; can empty mid-day |
| Harvest = Afternoon action | Harvest is a work order startable in any phase when the field is trafficable |
| Events arrive at Morning only | Instant events interrupt immediately; staged ones still batch at Morning |
| Tool calls are free chores | Physical tasks reserve crew/machine/truck hours; over-budget work queues |
| Every day has 24 usable hours | Field hours = daylight × weather × shift rules; Night needs lights + overtime |
| Winter is idle | Winter carries feeding, watering, maintenance, repairs, planning and lead-time decisions |

---

## The Four Phases (typical rhythms)

### ☀️ Morning (06:00–12:00) — Triage & Fresh Information

**What surfaces:**
- Overnight tick results: staged events revealed (frost actually hit, predator loss, animal ill overnight, machine found broken), forecast refresh (next 3–7 days), settled evening prices in the briefing.
- Livestock: overnight feed consumption; hunger tiers if rations ran out during the night tick.
- Deliveries ordered previous Evening arrive (if supplier window accepted).
- Labor no-shows for today; work-order progress from overnight.

**What the agent typically does:** read alerts and forecast; `feed_animals`; `call_vet` on Morning-discovered issues; `scout_field`; place input orders for tomorrow; **start time-critical field work** (e.g., harvest before the forecast rain); continue or re-prioritize standing work orders.

**Briefing (pushed):** date/phase, cash & obligations, critical alerts, herd & field summaries, forecast, standing work orders with % complete, labor roster, expiring inventory.

### 🌤️ Afternoon (12:00–17:00) — Peak Working Window

**Typical:** heaviest fieldwork dispatch, irrigation runs, repairs, construction labor, herd moves. Heat/wetness may make this the *wrong* window in some conditions (livestock heat stress, wet fields) — the agent must read the day, not the clock.

**Information:** actual daytime weather as it occurs, work-order progress reports, machine status.

### 🌇 Evening (17:00–21:00) — Logistics, Markets & Overnight Setup

**Typical:** settle spot sales at the close, futures/forwards, haul loads, `collect_products`, `send_to_processing`, order inputs/feed/diesel for tomorrow, `schedule_maintenance`, `set_automation` for the Night tick, land/finance transactions, reading grant documents, hiring.

**Information:** closing prices, day's realized production, storage conditions, tomorrow's forecast (as of this Morning's refresh).

### 🌙 Night (21:00–06:00) — Longest Tick, No Agent

Executes the standard tick: automations fire (frost heaters, irrigation timers, auto-feeders, security), overnight weather applies (frost, dew, rain, snow), work orders continue **only if an overnight instruction and lights/operator shift allow it**, wear/interest/fixed costs post, event rolls staged for Morning, checkpoint written.

**Night field work is not free.** A combine may run after dark with lights and an overtime operator; planting or spraying after dark is restricted. Without a standing instruction, an order pauses at dusk (`paused_no_shift`) even though the Night tick exists. This prevents the 9-hour Night window from becoming a free second workday.

### Winter season mechanics

December–February is **planning/asset-maintenance-heavy, not idle**: frozen ground refuses tillage and planting; snow reduces trafficability and can block rural roads; livestock need water (frozen waterers), extra feed and shelter; hay/silage inventory is drawn down; daytime field hours are short. The agent's winter work is maintenance/overhaul, drainage and fence repair, soil sampling and lime planning, manure hauling under frozen-ground rules, hiring, machinery purchase/lease lead time, grants, hedging, and next-year rotation planning.

---

## Multi-Day Work Orders (field realism)

Field operations are **not** atomic "hours spent in one phase." Each dispatched operation creates a `WorkOrder` (02-world-state §8a):

1. **Scope from geometry:** the engine computes total pass-distance from field acres × implement working width × number of passes (tillage depth/planting rows/spray coverage), plus headland turns — i.e., the machine really drives back and forth across the field.
2. **Rate from physics:** acres/hour = f(working speed, implement, soil condition, wetness, machine condition, operator skill). Published speed bands (e.g., planting 5–8 km/h, combining 4–6 km/h, field efficiency 65–85% for turns).
3. **Progress per tick:** work advances by `area_rate_ha_h × hours_available_this_tick`; `area_rate_ha_h = width_m × speed_kmh × field_efficiency / 10` (24 §6). Passes count one-way traversals only. A 160-acre chisel pass with a 12 m implement at 8 km/h is ~9 field hours — about one long day, not 2–3 days; a 6 m planter on the same field is the 2–3 day case.
4. **Fuel ∝ distance × effort** (soil resistance, load, grade) — not a flat per-hour charge; use `L/h` for field work or `L/km` for transport, never both.
5. **Binding:** the machine *and* its operator are committed until the order completes, pauses, or is cancelled. They are not assignable to anything else meanwhile — this is how labor contention across planting/harvest/livestock becomes real.
6. **Weather interruption:** rain/wind/too-wet soil pauses the order at the tick conditions fail; progress is kept; the order resumes when trafficable (or the agent re-plans). A week of rain can strand half-done tillage exactly as on a real farm.
7. **Continuation:** because ticks run every phase, an order started in the Morning keeps running through Afternoon, Evening, and Night until done, paused, or the operator fatigues.

**Operator fatigue:** consecutive assigned ticks accumulate fatigue; beyond a threshold, speed multiplier drops and wage demand rises (09-labor-machinery). The agent decides shift patterns — "run the combine through the night tick" is possible as an automation/standing order, at a fatigue cost.

---

## Session Architecture (Agent-Side)

Identical philosophy to FoodTruck Bench: **the conversation never accumulates across days.**

```
DAY N SESSION
├── System prompt          (fixed: rules, phase and sleep/wake mechanics; ~3–5K tokens)
├── Tool schemas           (state-derived active domains; fixed within a phase)
├── Memory state           (agent-authored, schema-validated cross-day state; 03 §6.5)
├── Morning briefing       (pushed with session open: compact, prioritized, one line per enterprise)
├── MORNING:   ≤R rounds of tool calls → end_phase
├── (world tick + Morning phase update)
├── AFTERNOON: ≤R rounds → end_phase   (quiet-pass or sleep: skipped, tick still runs)
├── (world tick + Evening phase update)
├── EVENING:   ≤R rounds → end_phase
├── (world tick)
├── NIGHT: no agent — long tick (automations, weather, jobs continue)
├── Day results summary    (production, postings, event outcomes, job progress)
└── REFLECTION: ≤R rounds, memory tools only → end_day   (skipped on quiet days)
      Engine auto-records stay queryable; Day N+1 opens with briefing + memory state (scratchpad is cleared)
```

- **R rounds per interactive phase:** proposed **5 / 4 / 4** (Morning / Afternoon / Evening) and **3** for reflection; provisional until the pilot (03 §5, 14 Q2).
- Reflection is outside the business phases: memory-only window after the Night tick.
- Phases are never removed from the world; adaptive scheduling only decides whether the agent is asked to act (03 §2.1).

### The agent does not know the evaluation horizon

No countdown, no "days remaining." The farm's date and year are visible; the initial leaderboard stops after the Day 365 Night tick without revealing that as a countdown. The saved state can be continued when a later year is explicitly started.

---

## Delay & Omission Costs

| Failure | Consequence mechanism |
|---|---|
| No morning feed issued | Rations drain per tick; hunger tier rises when inventory hits zero — possibly *mid-day* |
| No irrigation automation at Night | Moisture follows weather only; drought stress accrues every subsequent tick |
| Input order not placed in Evening | Nothing arrives tomorrow Morning → fieldwork starves |
| Machine never scheduled for service | Breakdown probability rises with wear; a breakdown mid-work-order burns irreplaceable windows |
| Work order never dispatched | That field simply doesn't progress — plant/harvest windows slip as calendar days burn |
| Harvest misses trafficable windows | Weather closes the field; lodging/spoilage accrues past maturity (04-agronomy) |
| Agent stalls / skips `end_phase` | A valid `end_phase` explicitly passes and advances the world. A no-action response while rounds remain closes that phase with no further agent actions, keeps orders already applied, ticks the world and logs `no_action_response`. FarmBench sets no fixed inference deadline; if the operator interrupts a hung inference, the incomplete run is flagged from its request and run records (03 §2) |
| Multi-day sleep | `end_phase(wake_in_days=N)` skips N days: the engine simulates weather, growth, passive stats, automations, running work orders and postings without the agent. Harm from absence is accepted; only critical events interrupt unless `interrupt="none"` (03 §2.1) |

No artificial "vague text" penalties: schemas reject impossible actions (costing a round); everything else compounds naturally.

---

## Pacing, Cost & Parallelism

| Item | Estimate |
|---|---|
| Interactive phases per run | ≤1,095 offered; typically far fewer after quiet-pass/sleep (03 §2.1) |
| Tool rounds per run (5+4+4 phases + 3 reflection, max) | 16 × 365 = 5,840 ceiling; quiet days 2–3 rounds |
| Sessions per run | 365 (independent) |
| Expected tokens/day | Reported per run, by layer (03 §6.4); design target keeps always-on prompt+schemas small and loads detail on demand |
| Parallelism | Full runs independent → parallel per (model, seed) |

**Cost levers (operator-side):** rounds-per-phase caps; batched calls per round; adaptive sleep/wake and quiet-pass; state-derived tool sets; prefix-cache-friendly context ordering; playbooks and detail fetched on demand (03 §5–7). Standard remains 3 interactive phases offered per day, with the agent choosing when to sleep; the optional labeled "Budget Mode" (merged phases) is a separate cheap-model board only. Reflection is restricted to memory tools.

Phases are skippable: `end_phase` immediately when idle (floor ≈ 2 `end_phase` per quiet day; 03 §2.1).

---

## Human Playability

The same loop (3 interactive phases plus the Night tick) backs a "Beat the AI" web UI: humans issue the same JSON tools; runs go on a separate human board under identical seeds.

---

## Worked Micro-Example (one day, showing flexibility)

> **Morning (Day 60):** briefing shows $41,200 cash, corn at V8, soil moisture 38%, *4-day rain window starting tomorrow*, alert: aphids Field 2. Forecast says **today is the last dry combine day for a week** — but this is April? No: this example is **Sep 12**, corn at R6. Agent immediately: orders a worker+combine to start harvest on Field 1 (dry enough after yesterday's wind), buys insecticide for Field 2's soybeans (spray now while dry), orders feed (herd feed hits zero by Evening at current ration).
> **Afternoon update:** harvest work order 34% complete (42 of 160 acres — pass-distance math), rain band arriving early: 6mm in this window → **work order auto-pauses** (field trafficable=false). Combine + operator freed but tied to the paused order. Agent assigns sprayer to Field 2 instead; calls vet — sheep in early labor (gestation timer fired on this tick, discovered at phase update, not waiting for Morning).
> **Evening:** agent moves sheep to juggling pen (labor task), sells 400 bu at the close (price strong pre-rain), schedules combine service for the paused job's break, sets frost-heater automation for the overnight tick (temps dropping), orders diesel. Harvest job remains paused pending dry window.
> **Night tick:** +5 GDD-equivalent overnight, rain 4mm, sheep lambs successfully (event was mid-day, resolved quietly — will show in Day results), auto-feeder covered the coop, combine maintenance completed, one staged event rolled: *feed supplier strike Day 63–65*.
> **Day results / Reflection:** agent records strike risk with `update_memory` (`watch.supplier_strike: {what: "feed supplier strike", trigger: "day 63", check_by: 62}`), notes harvest paused at 34% with rain window through Day 15 (`plans.harvest_F1`), adjusts feed order upward tomorrow morning before the strike hits.

---

*Next: [02-world-state.md](02-world-state.md) — the complete set of tracked variables and their lifecycles.*
