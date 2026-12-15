# Prompt: The strictly crops-only farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a strictly crops-only farmer**. This agent plants, tends, harvests, stores, and sells crops — and never buys livestock, hires out animals, or uses bee/orchard/animal tools. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crops.md` — Soil; Crop development; Yield and harvest; Planting timing and weather losses; Crop quality and rotation memory; Nutrients and fertilizer; Tillage strategy and field plans; Precision imagery and decision support.
- `lat.md/crop-operations.md` — Interventions; Nutrient uptake and settlement; Hauling and storage; Quality grading; Valuation and moisture; Harvest losses and field history; Operation handlers; Harvest logistics.
- `lat.md/scheduler.md` — Work orders; Coverage and zones; Capacity; Scheduling loop; Carry-over and resume; Standing night automations; Crew capacity caveat.
- `lat.md/nutrient-herd-detail.md` — Uptake shapes; Recommendations; Timing and retention.
- `lat.md/machinery-labor.md` — Machinery wear; Fuel and logistics; Labor; Inputs and upkeep; Contractor capacity; `lat.md/weather.md` — Field weather; Work windows; `lat.md/land-water.md` — Water rights; Drainage; Irrigation timing; Water operations.
- `lat.md/marketing-channels.md` — Forward contracts and collections; Elevator and freight; `lat.md/events-markets.md` — Markets and prices; Supply shocks and competitors; Market report rhythm; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md` — Field and animals; Markets and logistics; `lat.md/tool-plumbing.md` — Work-order variants; Machinery and operations tools; `lat.md/tool-domains.md` — Work-order tools; Schema fallbacks; Argument normalization.
- `lat.md/agent-readiness.md` (absent from this checkout) — Strictly crops-only farmer; V4 scenario sweep (current implemented state); `lat.md/remediation-state.md` (absent from this checkout) — Agent-readiness v4 remediation sweep; `lat.md/code-quality-improvements.md` (absent from this checkout) — Error handling and trust boundaries; Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a crops-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this crop farm and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent orders seed/fertilizer/lime/crop protection, waits for delivery, creates and activates work orders, scouts and sprays, fertilizes and irrigates, harvests, dries and stores grain, hauls to elevator, and sells spot or on contract. It does not buy animals, collect eggs/milk/honey, or manage herds.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_field_status`, `get_crop_guide`, `get_observation`, soil/weather views, and `get_action_capacity`; can the agent see trafficability, growth stage, pending inputs, work-order resume conditions, and the next enabling tool?
2. **Acquisition** — `order_input` for seed/fertilizer/lime/crop protection, `get_input_market`, supplier shocks, bulk rules, deposits, and `pendingInputs`; verify catalog pricing, delivery dates, inventory units, and that planting cannot silently consume undelivered seed.
3. **Work orders** — `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, and `harvest_field` create proposals; trace proposal → `activate_work_order` or queue → `runScheduler` → completion handler, plus `start_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, coverage masks, qualified machine/operator binding, and actionable activation/recovery results. `scout_field` and `soil_test` are direct scouting/sampling actions, not scheduler orders; verify their records, cash/owner-time costs, and the soil test's 1–3 business-day result latency.
4. **Tending** — scouting, pest/disease pressure, label and REI gates, weather windows, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, cover crops/rotation, and soil amendments; verify each accepted operation changes soil/crop state and that blocked work remains recoverable rather than paid and forgotten.
5. **Harvest and storage** — `harvest_field` → grade/moisture/dockage → `store_grain`/`manage_storage`/`store_root_crop`, drying capacity, bin preparation, spoilage, and optional `manage_harvest`; check integer lot quantities, unit conversions, provenance, storage caps, and Night quality changes.
6. **Marketing** — Evening `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, and `schedule_delivery`; `scheduleHaulBooking` is a helper, not a registered tool, so verify `sell_spot` with `scheduleHaul:true` and the crop redirect from `sell_product`, including freight, shrink, moisture dockage, liens, and collections.
7. **Profit** — reconcile a fixed-seed 365-day rotation through seed, fertilizer, fuel, drying, freight, insurance/FSA costs, receivables, inventory, and NAV; repeat a second crop/season path, verify guard failures and terminal state, and do not infer persona profitability from the scripted reference.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`, `src/farmbench/engine/scheduler/work-orders.ts#isOrderCoverageComplete`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` — prove proposals bind or queue, activation is actionable, scheduler qualification/capacity is real, and paused/overdue orders resume or cancel with correct costs.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas`, and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` — compare every handler action, required argument alternative, snake_case alias, phase, and generated fallback; do not assume an `['action']`-only schema or a missing machine/operator path.
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `src/farmbench/engine/drying.ts#estimateDrying`, and `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` — trace yield, grade, moisture, nutrient export, drying, and storage into persisted lots; check caller-trusted rates, unit/quantity integrity, duplicate lot ids, and rejection rollback.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`, `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — distinguish registered tools from helpers, verify delivery/slot/freight/moisture settlement, and prove caller prices cannot override engine quotes or duplicate cash/receivable postings.
- `src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — compare `standard` and `realism_v1` source paths where zone behavior is claimed, preserve standard comparability, and verify alerts, ledger cash, inventory, liabilities, and NAV across ticks and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit animals, bees, orchard, greenhouse, processing, or employee-management tech trees except where a crop action depends on them (e.g., machinery capacity, hired custom harvest). Hired labor is in scope only as a capacity input, not as a management simulation.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/crops-only-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.
Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
Resolved since audit: CRO-04 - the opportunity slice reserves a persona-critical slot via `PERSONA_CRITICAL_OPPORTUNITY_IDS`; proposed orders no longer consume seed before binding. CRO-03 zone truth is no longer realism-only: every opening field carries zones + `gridRef` via `src/farmbench/engine/scenario.ts#attachRealismZonesToField`, so `gridTickEnabled` is true in standard runs.
Still open (High): CRO-01 - no fixed-seed crops-only margin; the reference mixed driver is unprofitable on seeds 1-3. Also open: `sell_spot` guards the first same-crop lot but settles the delivery-preferred lot when no `lotId` is passed; a mixed bushel/pound crop without a lot id is redirected by `lots[0].unit`.
