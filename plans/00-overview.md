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

1. **Deterministic world, explicit rules.** Same seed ⇒ same weather, events, market path, and NPC rolls. The simulation and scoring rules are open source. Official leaderboard runs use an operator-controlled secret seed set shared by every model in that leaderboard season; seed secrecy supplements a tool-only execution boundary and is not claimed to make the benchmark cheat-proof.
2. **Identical conditions for every model.** Same system prompt, state-derived tools, starting states, and committed season seed set for every model in that season. N defaults to five odd-numbered runs and is frozen after pilot evidence; no prompt tuning, hints, or human intervention mid-run. A new season uses a new seed set.
3. **Structured actions, structured cross-day memory.** All world-changing operations are validated JSON tool calls (TypeBox/JSON-Schema checked at runtime). Cross-day memory is a schema-validated memory state the agent edits with delta tool calls (03 §6.5, after SKILL.state); free-text scratchpad exists only for within-day working notes. This deliberately departs from FoodTruck Bench's free-text diary.
4. **Agent-managed memory and relevant context.** Each day begins with a fresh conversation, the complete structured memory state and a compact current-state briefing; the engine's historical records are retrieved on demand with filters and pagination. The selected model/runtime's context window is the limit; FarmBench discovers it where possible and never silently truncates information.
5. **The agent doesn't know the finish line.** No countdown, no "days remaining." The farm behaves as if it continues; the initial leaderboard records the state after Day 365, and the engine can continue from that saved state when instructed.
6. **Failure is data.** Bankruptcy, collapse, and ruin are valid, recorded outcomes — included on the leaderboard. They are often the most informative runs.
7. **Scripted agents are for lifecycle testing, not leaderboard floors.** Simple rule-based drivers exist to exercise the selected multi-year horizon cheaply (no tokens) and regression-test the engine — not as a published "beat the script" bar. The leaderboard ranks AI models against each other.
8. **Full audit trail.** Every model run has its own new folder with day logs, state snapshots, provider conversations, tool calls/results and metadata for post-run statistical analysis; archives are inspected, not re-executed.
9. **One local evaluator, explicit providers.** The FarmBench Bun/TypeScript CLI runs the simulation and inference loop, using `@openrouter/sdk` for hosted models or `ollama` for local models. The engine is not a Docker/FastAPI service; provider credentials remain local and out of run artifacts.
10. **Every action costs real capacity.** Rounds limit decisions; crew/machine/truck/field hours limit execution; daylight and shift rules limit the day. A plausible plan that ignores capacity produces queued work and missed windows, not free progress.
11. **Complete action surface.** If a real farm operation is in scope, there is a legal tool for it in an interactive phase (or a documented Night automation). The farming-year checklist in [14 §6](14-lifecycle-roadmap.md) is the acceptance test.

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
| Determinism | Same seed/weather/events per comparison | Open-source rules and engine; a new operator-held committed seed set is shared by all models each leaderboard season |
| Tools | 34 + 5 reflection | ~105 rows / ~100 names (see 03-agent-protocol) |
| Memory | Memory state + engine records (FoodTruck: scratchpad + KV + rolling records) | Schema-validated memory state edited by delta tool calls (cross-day) + within-day scratchpad; engine auto-records on demand |
| Runs per model | Repeated runs with a median (methodology) | N runs (default 5) on the season seed set; median run by terminal NAV; failed runs scored at their stop point, no restarts |
| Baseline | Rule-based scripted agent (floor) | **No published baseline** — rule-based drivers used internally only for engine lifecycle/regression testing |

## Official Evaluation Boundary

The simulation source, rules, tools, and demo scenarios are open source. Official evaluation is operator-run by the local CLI with provider credentials controlled by the operator; the model receives only the registered FarmBench tools, not shell, filesystem, or arbitrary network access to the runner. A committed secret seed set is shared across models for each leaderboard season; new seasons use new seed sets. Keep seeds private in public artifacts while preserving them for authorized audit. This reduces scenario memorization but does not make an open simulator cheat-proof; document this limitation.

## What We Are Explicitly Not

- Not a 3D/visual farming game. No graphics — text + JSON only.
- Not a pure strategy puzzle with an optimal solution. Weather and markets ensure distributional outcomes.
- Not a closed-book trivia test of farming facts. The engine publishes *mechanics* (GDD, stages, trafficability, replacement rates) but **does not spoon-feed agronomic judgment** — deciding when to plant given a cold soil temp and a frosty forecast, or how a heat wave will hit a crop at flowering, is knowledge the model must **bring from its own training and apply**. The test is what it *does* with that knowledge under uncertainty.
- Not micro-turn twitch gameplay. Decisions are deliberative; phases structure *time*, not reflexes, and world processes (feed draw, growth, work orders) advance at every tick where conditions, daylight and shift rules allow — not on a fixed "Night only" schedule.

## Success Criteria for the Planned Benchmark

1. Every model in a leaderboard season receives the same deterministic world and starting position.
2. The one-year season produces a useful, directly comparable result; publish it as performance on that season's configuration, not as a statistically general result across all possible years.
3. Each run archive contains enough ordered evidence to analyze agent behavior and reproduce reported statistics; internal lifecycle tests validate the simulation on the recorded development runtime, without promising cross-CPU bit-identical replay.
4. Cost per full run is tractable and reported; model reasoning is not artificially capped to force a result.
5. No model can trivially "game" the loop (e.g., by never engaging a subsystem) without a NAV penalty — verified by the lifecycle drivers.

---

*Next: [01-game-loop.md](01-game-loop.md) — calendar, phases, and the per-day session structure.*
