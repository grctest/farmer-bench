# 01 — Game Loop & Calendar

**Scope of this doc:** how time works, what one day looks like end-to-end, how world resolution ticks at *every* phase (not just Night), how multi-day work orders bind machines and labor, and how sessions/token cost are managed across a 365-day run.

---

## Calendar

| Property | Value |
|---|---|
| Run length | 365 simulated days (one full crop year) |
| Days per year | Day 1 = **March 1** (start of planting season) → Day 365 = **February 28/29** |
| Phases per day | 4: Morning (06:00–12:00), Afternoon (12:00–17:00), Evening (17:00–21:00), Night (21:00–06:00) |
| Interactive phases | 3 (Morning, Afternoon, Evening); Night has no agent input |
| World ticks | **4 per day — one at the end of every phase** (see §Resolution) |
| Decision points per run | 1,095 interactive phases (+ 365 Night ticks) |
| Seasons | Spring (Mar–May), Summer (Jun–Aug), Fall (Sep–Nov), Winter (Dec–Feb) |
| Year boundary | Run ends after Day 365's Night tick |

**Why March 1:** aligns the start with the decision-heavy spring window — land, financing, planting, insurance — rather than idle winter.

### Seasonal shape of the run

```
Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov  Dec  Jan  Feb
|--- SPRING ----|--- SUMMER ---|----- FALL ------|--- WINTER ---|
 plant & prep    grow & tend    harvest & sell    finance,
 land/seed/ins   pests/heat     storage/markets   planning,
 labor ramp      irrigation     livestock finish   maintenance
```

---

## Phases Are Time Blocks — Not Activity Buckets

**Core correction to the first draft of this doc:** Morning/Afternoon/Evening/Night are *clock windows*, not lists of permitted activities. Any operation may be issued in any interactive phase when its real-world conditions allow it:

- A combine may harvest in the **Morning** because the next three days are forecast wet — the only dry window is *right now*.
- A field operation that didn't finish in the Afternoon **keeps progressing** through the Evening and Night ticks while conditions hold and the machine/operator remain assigned.
- Sheep may enter labor at *any* tick, day or night — the event surfaces to the agent at its next interaction (Morning briefing, or mid-day phase update if the agent is in session).
- Feed may be eaten down to zero in the Afternoon if the Morning ration was undersized — hunger applies at the *next tick*, not only next Morning.

The phase examples below are therefore **typical rhythms**, never rules. The engine enforces only genuine physical constraints: field trafficability, machine capacity, weather windows, worker fatigue, and delivery schedules.

---

## World Resolution — A Tick at Every Phase End

After each phase (including Night), the engine runs a **partial world tick** in fixed order. Processes are split across the four daily ticks so nothing waits for midnight:

```
TICK (end of any phase):
  1. Work orders advance      — remaining pass-distance reduced by
                                speed × available hours × field efficiency;
                                fuel consumed ∝ distance × effort
  2. Weather applies          — the portion of today's weather assigned to
                                this window (daytime heat in M/A/E, overnight
                                minima & frost risk at Night); precipitation
                                lands in the window it fell
  3. Biotic processes         — GDD accrues per window (phase-weighted temps);
                                pest/weed spread step; soil moisture in/out
  4. Livestock                — ration consumed this window (feed inventory
                                decrements ¼ of daily need per tick);
                                hunger tier rises if feed hits zero mid-day;
                                gestation timers advance; parturition,
                                disease, mortality rolls may fire ANY tick
  5. Products & storage       — egg/milk clocks, grain dry-down/spoilage step
  6. Machines                 — condition wear for hours actually worked;
                                scheduled maintenance executes at Night tick
  7. Finance                  — daily fixed costs, interest, wage accrual
                                (posted once daily at the Night tick)
  8. Event rolls              — seeded hazards; instant-reveal events surface
                                immediately in the current phase update;
                                staged events wait for Morning reveal
  9. Checkpoint + phase log
```

**Night is not special for the world** — it is simply a 9-hour tick with no agent attached. The agent's lever over Night is *automations and standing work orders* configured in earlier phases (frost heater rules, irrigation timers, overnight harvest continuation, auto-feeders).

### What this changes vs. the happy-path draft

| Old (wrong) model | Correct model |
|---|---|
| Field ops "done in Afternoon" | Work orders progress across as many ticks as needed (often multi-day) |
| Night = the only biological update | Every tick advances biology; Night is just the longest window |
| Feed checked Morning-only | Feed drains per tick; can empty mid-day |
| Harvest = Afternoon action | Harvest is a work order startable in any phase when the field is trafficable |
| Events arrive at Morning only | Instant events interrupt immediately; staged ones still batch at Morning |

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

Executes the standard tick: automations fire (frost heaters, irrigation timers, auto-feeders, security), overnight weather applies (frost, dew, rain), work orders continue while conditions hold, wear/interest/fixed costs post, event rolls staged for Morning, checkpoint written.

---

## Multi-Day Work Orders (field realism)

Field operations are **not** atomic "hours spent in one phase." Each dispatched operation creates a `WorkOrder` (02-world-state §8a):

1. **Scope from geometry:** the engine computes total pass-distance from field acres × implement working width × number of passes (tillage depth/planting rows/spray coverage), plus headland turns — i.e., the machine really drives back and forth across the field.
2. **Rate from physics:** acres/hour = f(working speed, implement, soil condition, wetness, machine condition, operator skill). Published speed bands (e.g., planting 5–8 km/h, combining 4–6 km/h, field efficiency 65–85% for turns).
3. **Progress per tick:** `remaining_distance -= speed × hours_available_this_tick × efficiency`. A 160-acre chisel pass at 7 km/h is genuinely 2–3 days of work — not one Afternoon.
4. **Fuel ∝ distance × effort** (soil resistance, load, grade) — not a flat per-hour charge.
5. **Binding:** the machine *and* its operator are committed until the order completes, pauses, or is cancelled. They are not assignable to anything else meanwhile — this is how labor contention across planting/harvest/livestock becomes real.
6. **Weather interruption:** rain/wind/too-wet soil pauses the order at the tick conditions fail; progress is kept; the order resumes when trafficable (or the agent re-plans). A week of rain can strand half-done tillage exactly as on a real farm.
7. **Continuation:** because ticks run every phase, an order started in the Morning keeps running through Afternoon, Evening, and Night until done, paused, or the operator fatigues.

**Operator fatigue:** consecutive assigned ticks accumulate fatigue; beyond a threshold, speed multiplier drops and wage demand rises (09-labor-machinery). The agent decides shift patterns — "run the combine through the night tick" is possible as an automation/standing order, at a fatigue cost.

---

## Session Architecture (Agent-Side)

Identical philosophy to FoodTruck Bench: **the conversation never accumulates across days.**

```
DAY N SESSION
├── System prompt          (fixed: rules, phase mechanics, tool schemas)
├── Knowledge Base         (agent-authored: scratchpad + KV + auto records)
├── Morning briefing       (pushed with session open)
├── MORNING:   ≤R rounds of tool calls → end_phase
├── (world tick + Morning phase update)
├── AFTERNOON: ≤R rounds → end_phase
├── (world tick + Evening phase update)
├── EVENING:   ≤R rounds → end_phase
├── (world tick)
├── NIGHT: no agent — long tick (automations, weather, jobs continue)
├── Day results summary    (production, postings, event outcomes, job progress)
└── REFLECTION: ≤R rounds, memory tools only → end_day
      Knowledge Base carries into Day N+1
```

- **R rounds per interactive phase:** proposed **6** (open question).
- Reflection is outside the business phases: memory-only window after the Night tick.

### The agent does not know it ends

No countdown, no "days remaining." The farm's date is visible; the harness stops at Day 365.

---

## Delay & Omission Costs (priced by the world, not penalties)

| Failure | Consequence mechanism |
|---|---|
| No morning feed issued | Rations drain per tick; hunger tier rises when inventory hits zero — possibly *mid-day* |
| No irrigation automation at Night | Moisture follows weather only; drought stress accrues every subsequent tick |
| Input order not placed in Evening | Nothing arrives tomorrow Morning → fieldwork starves |
| Machine never scheduled for service | Breakdown probability rises with wear; a breakdown mid-work-order burns irreplaceable windows |
| Work order never dispatched | That field simply doesn't progress — plant/harvest windows slip as calendar days burn |
| Harvest misses trafficable windows | Weather closes the field; lodging/spoilage accrues past maturity (04-agronomy) |
| Agent stalls / skips `end_phase` | Harness timeout = empty phase; world still ticks — turn-based, so wasted time is unexecuted decisions |

No artificial "vague text" penalties: schemas reject impossible actions (costing a round); everything else compounds naturally.

---

## Pacing, Cost & Parallelism

| Item | Estimate |
|---|---|
| Interactive phases per run | 1,095 |
| Tool rounds per run (6×3 phases + 5 reflection, max) | ~6,050 |
| Sessions per run | 365 (independent) |
| Expected tokens/day | ~5–50K depending on KB and activity |
| Parallelism | Full runs independent → parallel per (model, seed) |

**Cost levers (operator-side):** rounds-per-phase cap; batched calls per round; optional labeled "Budget Mode" (merged phases) for cheap-model boards — **v1 Standard = full 3-phase interactive**; reflection restricted to memory tools.

Phases are skippable: `end_phase` immediately when idle (floor ≈ 3 `end_phase` + 1 `end_day` per quiet day).

---

## Human Playability

The same four-phase loop backs a "Beat the AI" web UI: humans issue the same JSON tools; runs go on a separate human board under identical seeds.

---

## Worked Micro-Example (one day, showing flexibility)

> **Morning (Day 60):** briefing shows $41,200 cash, corn at V8, soil moisture 38%, *4-day rain window starting tomorrow*, alert: aphids Field 2. Forecast says **today is the last dry combine day for a week** — but this is April? No: this example is **Sep 12**, corn at R6. Agent immediately: orders a worker+combine to start harvest on Field 1 (dry enough after yesterday's wind), buys insecticide for Field 2's soybeans (spray now while dry), orders feed (herd feed hits zero by Evening at current ration).
> **Afternoon update:** harvest work order 34% complete (42 of 160 acres — pass-distance math), rain band arriving early: 6mm in this window → **work order auto-pauses** (field trafficable=false). Combine + operator freed but tied to the paused order. Agent assigns sprayer to Field 2 instead; calls vet — sheep in early labor (gestation timer fired on this tick, discovered at phase update, not waiting for Morning).
> **Evening:** agent moves sheep to juggling pen (labor task), sells 400 bu at the close (price strong pre-rain), schedules combine service for the paused job's break, sets frost-heater automation for the overnight tick (temps dropping), orders diesel. Harvest job remains paused pending dry window.
> **Night tick:** +5 GDD-equivalent overnight, rain 4mm, sheep lambs successfully (event was mid-day, resolved quietly — will show in Day results), auto-feeder covered the coop, combine maintenance completed, one staged event rolled: *feed supplier strike Day 63–65*.
> **Day results / Reflection:** agent notes strike risk in KV (`supplier_risk: strike_day63`), notes harvest paused at 34% with rain window through Day 15, adjusts feed order upward tomorrow morning before the strike hits.

---

*Next: [02-world-state.md](02-world-state.md) — the complete set of tracked variables and their lifecycles.*
