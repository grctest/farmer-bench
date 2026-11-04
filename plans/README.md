# FarmBench — Planning Documents

Design and implementation documentation for a farming benchmark for AI agents: a farming equivalent of [FoodTruck Bench](../foodtruckbench/), deterministic and seed-based so model comparisons are fair. Delivery is a local Bun/TypeScript CLI evaluator that runs the simulation in-process and invokes either OpenRouter-hosted models or local Ollama models. **Implementation status is mixed: substantial partial implementations exist across M0–M13, but milestone completion is determined by the acceptance gates in [18-programming-todo-plan.md](18-programming-todo-plan.md), not by module presence. See its Implementation Progress ledger for verified changes and remaining acceptance.**

*(Former working name "AgriBench" was dropped — the name is taken.)*

## Current Design Snapshot

| Decision | Choice |
|---|---|
| Daily structure | **4-phase days** as *time blocks* (Morning → Afternoon → Evening interactive, then a non-interactive Night tick) — **not** activity menus. World **ticks at every phase end**, Night included |
| Action accounting | **Two budgets per phase:** manager rounds (decision bandwidth) + crew/machine/truck/field hours (physical capacity); over-budget tasks queue |
| Day/night | Field hours = daylight × weather × shift rules; Night work needs lights + overtime, not a free 9-hour shift |
| Agent I/O | **JSON tool calls** + schema-validated **memory state** (delta-updated cross-day) with a within-day scratchpad; compact fresh daily briefings with filtered, paginated retrieval of full history |
| Planned scope | **Crops, livestock, and bees** (forestry remains excluded because timber is a multi-decade asset) |
| Run length | N full 365-day runs per model on a committed seed set; default N=5, odd, fixed after the pilot |
| Field operations | **Multi-day work orders** with real pass-distance/speed/fuel physics; machines & operators bound until done or weather-paused; harvest startable in any phase when the field is trafficable |
| Yield formation | **Daily quality integral** from planting to harvest — every day's weather and management is scored, not a one-shot end formula |
| Openness | Open-source simulation, rules, tools, catalogs, and demo scenarios; one operator-held committed seed set is shared by all models per leaderboard season |
| Sessions | Fresh conversation per day: local runner sends system prompt + memory state + relevant briefing; engine records retrieved on demand |
| Determinism | Seeded named RNG streams; same seed ⇒ same weather/events/markets |
| Stack | Bun/TypeScript CLI, `@sinclair/typebox`/Ajv, SQLite (`bun:sqlite`), Bun package manager; `@openrouter/sdk` for hosted inference and `ollama` for local inference; no FastAPI/Docker runtime requirement |
| Primary metric | Median terminal farm net worth across N runs on the season seed set (failed runs scored at their stop point); report profit, profitability and min/max |
| Baselines | **No published scripted floor** — the leaderboard ranks AI models against each other; rule-based drivers are internal lifecycle/regression tests only (14) |

## Document Index

| # | File | Contents |
|---|---|---|
| 00 | [overview.md](00-overview.md) | Vision, what it tests (incl. transferred agronomic knowledge), design principles, scope (no forestry), comparison to FoodTruck Bench, open-source/season-seed policy, success criteria |
| 01 | [game-loop.md](01-game-loop.md) | Calendar; phases as time blocks; **world tick at every phase end**; multi-day work orders; session architecture; delay/omission costs; worked example with harvest weather-window |
| 02 | [world-state.md](02-world-state.md) | Complete domain model: land, soil, crops (with quality integral), herds (per-tick feed), apiary, **WorkOrder entity**, machines, finance, markets, weather, events; full financial ledger and agent-managed memory |
| 03 | [agent-protocol.md](03-agent-protocol.md) | Observations/briefings, tool-call contract, error codes, round **and phase-capacity** budgets, state-derived progressive tool disclosure, work-order/procurement/livestock verbs, agent-managed memory, prompt outline |
| 04 | [agronomy.md](04-agronomy.md) | Crop lifecycle, per-tick GDD, soil N-P-K/OM/erosion, fertilizer, irrigation; **field-operation physics** (pass-distance, speed, trafficability); **daily quality integral** yield formation; harvest mechanics; strategy tensions (incl. early contractor booking) |
| 05 | [livestock.md](05-livestock.md) | Herds, per-tick feeding (¼ ration/tick, can empty mid-day), disease/vet (any tick), breeding (parturition any tick), products, pasture, cross-system couplings |
| 06 | [bees.md](06-bees.md) | Apiaries, colony dynamics per tick, pollination yield hooks, honey, bee-specific events *(forestry removed)* |
| 07 | [markets-logistics.md](07-markets-logistics.md) | Spot price factor model, spot/limit/futures/forward sale paths, storage & carry trade, hauling, livestock product markets, input supply |
| 08 | [finance-land.md](08-finance-land.md) | Buy vs lease land, credit tiers & loans, insurance, USDA-style grant documents with traps, fixed costs, bankruptcy rules |
| 09 | [labor-machinery.md](09-labor-machinery.md) | Labor market, **work-order dispatch & binding**, distance-based wear, maintenance/breakdown chains, **custom-hire contractor scarcity market** |
| 10 | [weather-events.md](10-weather-events.md) | RNG stream architecture, weather generator, forecast information design, black-swan event catalog (30+), determinism and seed-observation rules |
| 11 | [scoring.md](11-scoring.md) | Farm net-worth definition (incl. apiary), profit/profitability, bankruptcy and failure handling, median-N leaderboard, internal lifecycle drivers |
| 12 | [architecture.md](12-architecture.md) | Package layout (`src/farmbench/`), tick execution flow, local CLI/provider interface, SQLite schema, determinism checklist, per-model run archives, implementation order |
| 13 | [content-catalogs.md](13-content-catalogs.md) | Provisional data: Central Iowa region, 15 crops (**full economics: seeds/ha, sow/harvest windows, gross $/ha, seeded prices**), 7 livestock species incl. dairy (**happy-path best-case baselines + manure N-P-K**), equipment fleet (lead times), parcels, suppliers, contractor market, events file |
| 14 | [lifecycle-roadmap.md](14-lifecycle-roadmap.md) | **Lifecycle-test drivers (internal only — not leaderboard)**, validation/trust program, engineering plan, open-questions backlog, **farming-year acceptance checklist**, deferred/excluded work |
| 15 | [fs25-reference-data.md](15-fs25-reference-data.md) | **Complete fs25 source extraction:** 26-crop master table (yield/price/seeds/sow/harvest), month→run-day map, field-work bonus stack, machinery role chains, animal reference & happy-path anchors, feed/forage chain, production chains, storage/quality rules, clarkson regulatory traps, seasonal price anchors |
| 16 | [hard-mode-and-advanced-concepts.md](16-hard-mode-and-advanced-concepts.md) | Candidate backlog of deferred mechanics (`HM-xx`): process-level agronomy, precision ag, options and competitors, regulation, advanced livestock and bees, delegation and arenas, methodology extensions, engine fidelity; prioritisation tiers and data-model considerations |
| 17 | [implementation-spec.md](17-implementation-spec.md) | Implementation design: tech stack and tooling, repository and runtime file layout, effects-based state engine, numeric conventions, RNG streams, tick order, tool registry and generated docs, OpenRouter/Ollama adapters, CLI evaluator, persistence/recovery, quality gates and security |
| 18 | [programming-todo-plan.md](18-programming-todo-plan.md) | Programming work breakdown: milestones M0–M13, task IDs with size, dependencies and acceptance tests, vertical-slice gates, cross-cutting items, team split, implementation risk register |
| 20 | [adversarial-play-and-hardening.md](20-adversarial-play-and-hardening.md) | Exploit catalogue (24 vectors) with engine defences, optional evidence flags, exploit-bot CI suite, engine invariants |
| 21 | [scenario-library.md](21-scenario-library.md) | Named stress scenarios (weather, market, operational, composite) as config bundles with intended tests, failure modes, driver bands and register mapping |
| 22 | [run-diagnostics-and-failure-taxonomy.md](22-run-diagnostics-and-failure-taxonomy.md) | Archived run records and optional factual summaries; no causal score attribution |
| 23 | [benchmark-validity-and-evaluation-protocol.md](23-benchmark-validity-and-evaluation-protocol.md) | Season-specific construct, open-source/committed-seed-set policy, median-N ranking, archive integrity, validity gates, errata and dispute process |
| 19 | [farming-realities-register.md](19-farming-realities-register.md) | Register of farming realities by domain with fidelity levels F0–F3, challenge classes, status codes, calibration sources and bands, realism review protocol, exclusions, coverage-audit procedure |
| 24 | [canonical-spec.md](24-canonical-spec.md) | **Gate 0/1 authority:** units and numerics, tick order/events/finance cadence, RNG streams, IDs, starting farm and opening NAV, NAV/bankruptcy, work-order physics, yield integral/pollination, nutrient mass balance, insurance, markets/logistics, full dairy subsystem, driver taxonomy/calibration bands, `standard` scenario, P0/P1/P2 closure matrix, acceptance tests |

## Reading Order

Start with **00** (vision) → **01** (loop/ticks/work orders) → **03** (agent's view) → **04** (agronomy + yield integral); **05–10** are the system rules (any order); **11–12** are measurement and machinery; **13–14** are data and plans. Use the acceptance checklist in **14 §6** before freezing scope.

## Status

- Planning docs drafted: 20 files (00–19) plus 20 (adversarial hardening), 21 (scenario library), 22 (diagnostics), 23 (validity and evaluation protocol), 24 (canonical Gate 0/1 spec) plus this index (06 renamed from forestry-bees → bees; forestry removed throughout).
- **Implementation progress:** catalogs and simulation/evaluation modules span multiple milestones, but many are scaffolding or partial integrations. As of 2026-11-04, `bun run check` passes (212 tests); `bun run run-smoke` and CLI help pass locally. `bun run catalog:lint` reports gross revenue and provenance only, with no cost-based margins and 105 estimate/low-confidence rows. The no-op golden covers 1,460 ticks, snapshot restore validates deterministic continuation, configured work-order capacity is enforced, and archive verification is implemented; the dispatcher-driven crop-year, whole-farm annual run, complete NAV/calibration, N×M evaluator, and V1–V9 release command remain unproven or incomplete. GitHub CI has been added but has not yet run remotely. Consult the task-by-task evidence and remaining acceptance in [18-programming-todo-plan.md](18-programming-todo-plan.md); do not infer milestone completion from file presence.
- **Gate 0/1 freeze pass:** [24-canonical-spec.md](24-canonical-spec.md) resolves the pre-implementation contradictions in units, tick order/event/finance cadence, RNG streams, starting farm/opening NAV, NAV/bankruptcy, work-order physics, yield integral/pollination, nutrient mass balance, insurance, markets/logistics, dairy, driver taxonomy and the `standard` scenario. Docs 01/02/03/04/05/06/07/08/09/10/11/12/13/14/17/18/19 are reconciled to it; where they disagree, 24 wins.
- **fs25 realism pass complete**: mechanics landed in 04/05/07/08/10; **full source datasets preserved in [15-fs25-reference-data.md](15-fs25-reference-data.md)** — 26-crop table (yield L/ha, $/1,000 L, gross $/ha, seeds L/ha, sow/harvest month windows), field-work bonus magnitudes, machinery role chains, animal happy-path anchors, feed/forage production chain, production-chain inventory, storage/sale quality rules, regulatory traps, seasonal price anchors. Fictional brand names, keyboard shortcuts, UX, and forestry dropped per scope rules.
- Catalogs (13) enriched: crop economics table (seeds/ha + sow/harvest windows + gross $/ha, USDA-calibrated with fs25 cross-refs) and livestock happy-path baselines (13 §3b) from which 05's issue machinery degrades. **All dollar figures are base anchors — quotes/bids/closes vary with the common season seed (07).**
- **Rate & cost schedule pass complete**: provisional dollar bands consolidated in a 13 rate-schedule table (vet, hatchery, semen, maintenance/breakdown risk, fuel tank, electricity, storage/dryer, insurance/loan, bee costs, contractor penalty, depreciation); wage bands in 09 §1; fixed-cost cadence table in 08 §2.
- **Tool-catalog gap closure**: `weed_field`, `roll_field`, `mulch_field`, `pick_stones`, `bale_straw` added (03); WorkOrder operation enum expanded (02 §8); straw/forage loops wired through 04 → 05 → 13.
- **Action-surface & realism audit (folded into the docs; standalone audit retired):** added procurement/sales/equipment/livestock/refuel/unload/soil-test/obligation tools (03, now ~100 rows/~96 names); phase operating budget + daylight/shift rules (01); winter/snow/frozen-ground mechanics (10); grain-tank/unload logistics (07); livestock water/feed storage/manure/marketing (05); labour hours/overtime/certification and equipment acquisition (09); farm-net-worth completeness and the single-season evaluation protocol (11); catalog anchors (13).
- **Realism addenda (latest):** `dry_run` previews, paid `get_advice`, `file_report` compliance filings, owner-operator worker, household draw, macro rate/input-index coupling, counterparty standing, seed quality/population/traits, per-field patchy weather, wildlife/fire/theft/stock-out events, fixed 365-day calendar, potatoes/sugar beets/barley included in the planned catalog with specialist equipment (cotton/rice/sugarcane excluded on climate grounds).
- Next steps: continue the ordered, evidence-based milestones in [18-programming-todo-plan.md](18-programming-todo-plan.md), with [24-canonical-spec.md](24-canonical-spec.md) authoritative for engine behavior. Hold real-model pilot usage until explicitly resumed; the M10 pilot is not currently authorized.
