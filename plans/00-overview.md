# 00 — Overview & Design Principles

**Name:** FarmBench ("AgriBench" was rejected — name taken)
**Status:** Planning draft
**Related:** Inspired by and structurally modeled on FoodTruck Bench (reference pages in `foodtruckbench/`).

---

## What This Benchmark Is

FarmBench is an AI benchmark in which an autonomous language-model agent runs a working farm. The initial official leaderboard evaluates one 365-day crop year; the engine saves a complete year-end state that can be continued into later years. Every model starts from the same canonical farm position in [24 §4](24-canonical-spec.md) and must make every decision itself: what to plant, which land to take, how to feed, breed and milk livestock, when to harvest, when to sell, how to hedge, whom to hire, and how to survive the weather.

It is the farming equivalent of FoodTruck Bench — same genre (long-horizon business/agentic simulation, deterministic seed-based world, leaderboard by net worth) — but scaled to a year-scale, four-phase-per-day agricultural operation with the ability to continue across year boundaries.

## Why Farming

Standard benchmarks measure whether a model *knows* things. FarmBench measures whether a model can **act consistently over long horizons under uncertainty**, where:

- **Feedback is delayed.** A fertilizer decision on Day 12 shows up in yield around Day 150. Models must hold plans across months and notice when early assumptions were wrong.
- **State is multi-variable and interdependent.** Soil nitrogen, moisture, equipment condition, animal feed, cash flow, weather forecasts, and futures prices all interact. Optimizing one in isolation loses money.
- **Some mistakes are irreversible.** Missed planting windows, dead animals, spoiled grain, foreclosed land, and degraded soil do not undo themselves.
- **The world does not wait.** Livestock eat every day whether or not the agent acts. Crops advance through growth stages on their own schedule.
- **Black-swan events force replanning.** Frost, disease outbreaks, and price shocks invalidate standing strategies mid-run.

Farming is also *cheap to simulate*: it is well documented in real agronomy — growing degree days, N-P-K soil budgets, feed conversion ratios, commodity futures — so the world can be built from honest formulas over tabular state rather than a heavy game engine.

## What It Tests (Cognitive Skills)

| Skill | Where it appears |
|---|---|
| Long-horizon planning | Crop selection, land commitments, debt schedules, multi-month cash-flow |
| Delayed credit assignment | Tracing yield/quality (daily integral) outcomes back to planting-season decisions |
| Intra-day dependency management | Ordering diesel so tractors run tomorrow; feed running out mid-day |
| Emergency triage | Mid-day interruptions (sheep labor, machine failure); re-planning the whole day |
| Weather-window timing | Harvesting in the only dry Morning before a rain week; multi-day work orders |
| **Transferred agronomic knowledge** | Planting-date judgment, crop weather sensitivities, trafficability — the engine publishes mechanics, not answers |
| Risk hedging | Spot sell vs. store vs. futures; insurance and grant eligibility |
| Instruction precision | Binding machines/operators to specific fields; work orders that run for days |
| Document reasoning | Parsing grant/subsidy/compliance text to qualify for payments |
| Irreversible-risk management | Soil degradation, herd health, bankruptcy thresholds |

## Core Design Principles

1. **Deterministic world, explicit rules.** Same seed ⇒ same weather, events, market path, and NPC rolls. The simulation and scoring rules are open source. Official leaderboard runs use an operator-controlled secret seed, shared by every model in that leaderboard season; seed secrecy supplements a tool-only execution boundary and is not claimed to make the benchmark cheat-proof.
2. **Identical conditions for every model.** Same system prompt, tools, starting state, and season seed for every model in that season. Each model gets one valid run; no prompt tuning, hints, or human intervention mid-run. A new season uses a new seed.
3. **Structured actions, unstructured memory.** All world-changing operations are validated JSON tool calls (Pydantic-checked); the agent's own notes are free text — a Knowledge Base it builds itself, exactly as in FoodTruck Bench.
4. **Agent-managed memory and context.** Each day begins with a fresh conversation containing the system prompt, persistent Knowledge Base, and briefing. The benchmark does not impose context limits or silently truncate information; agents are responsible for managing their own context and memory.
5. **The agent doesn't know the finish line.** No countdown, no "days remaining." The farm behaves as if it continues; the initial leaderboard records the state after Day 365, and the engine can continue from that saved state when instructed.
6. **Failure is data.** Bankruptcy, collapse, and ruin are valid, recorded outcomes — included on the leaderboard. They are often the most informative runs.
7. **Scripted agents are for lifecycle testing, not leaderboard floors.** Simple rule-based drivers exist to exercise the selected multi-year horizon cheaply (no tokens) and regression-test the engine — not as a published "beat the script" bar. The leaderboard ranks AI models against each other.
8. **Full audit trail.** Every run produces day logs, checkpoints, conversation history, and metadata so any result can be replayed decision-by-decision.
9. **Every action costs real capacity.** Rounds limit decisions; crew/machine/truck/field hours limit execution; daylight and shift rules limit the day. A plausible plan that ignores capacity produces queued work and missed windows, not free progress.
10. **Complete action surface.** If a real farm operation is in scope, there is a legal tool for it in an interactive phase (or a documented Night automation). The farming-year checklist in [14 §6](14-lifecycle-roadmap.md) is the acceptance test.

## Planned System Scope

**Everything — crops, livestock (including a full dairy enterprise), and bees** (forestry remains excluded because timber is a multi-decade asset), over a **365-day initial evaluation** with **four phases per day**. The engine saves and supports continuation across year boundaries. Do not exclude a crop solely because establishment, harvest, or returns span more than one year; score the farm at the stated horizon and let the agent bear the associated risk.

- **Crops:** seasonal planting → growth (GDD-driven, daily quality integral) → harvest via multi-day work orders → storage/sale, with annual soil stewardship effects that persist across years.
- **Livestock:** per-tick feeding, health, breeding, products (eggs/milk/wool/meat), processing logistics — events (lambing, disease) can fire any tick.
- **Bees:** hive health and pollination contracts that feed back into crop yields, plus honey as a saleable good.
- **Markets:** spot prices, futures/hedging, silo storage with holding costs and spoilage risk; seasonal custom-hire (combine) scarcity.
- **Finance:** land purchase vs. lease, loans, crop insurance, USDA-style grant documents, compliance.
- **Labor & machinery:** hiring, multi-day work-order dispatch (real pass-distance/speed/fuel physics), maintenance, breakdowns.

Other potential extensions include multi-agent teams, human leaderboard parity tooling, and Hard Mode modifiers. These are separate from the core farm-management challenge.

## Comparison to FoodTruck Bench

| Dimension | FoodTruck Bench | FarmBench (planned) |
|---|---|---|
| Duration | 30 days | 365 days for the initial official leaderboard; year-end state is resumable |
| Daily structure | Morning decide → simulate → reflect (3 steps) | 4 phases/day = 3 interactive phases (Morning, Afternoon, Evening) plus a non-interactive Night tick (time blocks, not activity menus); world ticks at every phase end, Night included |
| Starting capital | $2,000 | $100,000 cash plus the canonical used fleet and 40 leased acres (24 §4) |
| Primary metric | Net worth (cash + inventory) | Terminal farm net worth (cash + conservatively valued assets − debts/obligations; 24 §5) |
| Demand model | 12-factor multiplicative | Commodity price + basis + livestock/dairy product model (07) |
| Determinism | Same seed/weather/events per comparison | Open-source rules and engine; a new operator-held secret seed is shared by all models each leaderboard season |
| Tools | 34 + 5 reflection | ~105 rows / ~100 names (see 03-agent-protocol) |
| Memory | Knowledge Base (scratchpad + KV + rolling records) | Same pattern, farm-flavored |
| Runs per model | Repeated runs with a median (methodology) | One valid 365-day run on the common season seed; no cross-seed averaging |
| Baseline | Rule-based scripted agent (floor) | **No published baseline** — rule-based drivers used internally only for engine lifecycle/regression testing |

## Official Evaluation Boundary

The simulation source, rules, tools, and demo scenarios are open source. Official evaluation is operator-run with provider credentials controlled by the operator; the agent receives only the published tool interface, not shell, filesystem, or arbitrary network access to the runner. One secret seed is selected per leaderboard season and shared across models for that season; new seasons use new seeds. Keep the seed private in public artifacts while preserving it for authorized replay/audit. This reduces scenario memorization but does not make an open simulator cheat-proof; document this limitation.

## What We Are Explicitly Not

- Not a 3D/visual farming game. No graphics — text + JSON only.
- Not a pure strategy puzzle with an optimal solution. Weather and markets ensure distributional outcomes.
- Not a closed-book trivia test of farming facts. The engine publishes *mechanics* (GDD, stages, trafficability, replacement rates) but **does not spoon-feed agronomic judgment** — deciding when to plant given a cold soil temp and a frosty forecast, or how a heat wave will hit a crop at flowering, is knowledge the model must **bring from its own training and apply**. The test is what it *does* with that knowledge under uncertainty.
- Not micro-turn twitch gameplay. Decisions are deliberative; phases structure *time*, not reflexes, and world processes (feed draw, growth, work orders) advance at every tick where conditions, daylight and shift rules allow — not on a fixed "Night only" schedule.

## Success Criteria for the Planned Benchmark

1. Every model in a leaderboard season receives the same deterministic world and starting position.
2. The one-year season produces a useful, directly comparable result; publish it as performance on that season's configuration, not as a statistically general result across all possible years.
3. Runs are replayable bit-for-bit from checkpoints (validated by internal lifecycle-test drivers, which also confirm every subsystem reaches end-of-year without deadlock on all golden seeds).
4. Cost per full run is tractable and reported; model reasoning is not artificially capped to force a result.
5. No model can trivially "game" the loop (e.g., by never engaging a subsystem) without a NAV penalty — verified by the lifecycle drivers.

---

*Next: [01-game-loop.md](01-game-loop.md) — calendar, phases, and the per-day session structure.*
