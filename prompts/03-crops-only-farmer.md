# Prompt: The strictly crops-only farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a strictly crops-only farmer**. This agent plants, tends, harvests, stores, and sells crops — and never buys livestock, hires out animals, or uses bee/orchard/animal tools. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — soil, crop development, yield, planting timing, nutrients, tillage, intercropping, imagery.
- `lat.md/crop-operations.md` — interventions, nutrient settlement, hauling/storage, quality, moisture, operation handlers.
- `lat.md/scheduler.md` — work orders, coverage, capacity, scheduling loop, carry-over.
- `lat.md/nutrient-herd-detail.md` — uptake shapes and nitrogen guidance.
- `lat.md/machinery-labor.md` — machinery wear/fuel, inputs/upkeep; `lat.md/weather.md`; `lat.md/land-water.md` — water rights and drainage.
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — elevator, spot, contracts, prices; `lat.md/enterprise-economics.md` — insurance and FSA programs.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — tool groups, work-order variants, dry-run, result codes.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a crops-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this crop farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent orders seed/fertilizer/lime/crop protection, waits for delivery, creates and activates work orders, scouts and sprays, fertilizes and irrigates, harvests, dries and stores grain, hauls to elevator, and sells spot or on contract. It does not buy animals, collect eggs/milk/honey, or manage herds.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_crop_guide`, observation `pendingInputs`, soil and weather views; can it see field trafficability, growth stage, and input deliveries?
2. **Acquisition** — `order_input` seed/fertilizer/lime/crop protection, `get_input_market`, supplier shocks and bulk rules; check `pendingInputs` so it does not plant before seed arrives.
3. **Work orders** — `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `scout_field`, `soil_test`: create proposal → `activate_work_order` → scheduler completes → `WORK_ORDER_OPERATIONS` handler settles into state. Check `start_work_order`/`activate_work_order`/`cancel_work_order`/`get_action_capacity`, coverage masks, and that a `proposed` order is not silently paid for but never run.
4. **Tending** — scouting, pest/disease pressure, label checks and REI, weather windows, `manage_water_ops`, `set_tillage_system`, cover crops/rotation.
5. **Harvest and storage** — `harvest_field` → grade/moisture/dockage → `store_grain`/`manage_storage`/`store_root_crop`, drying capacity, bin prep/spoilage; `manage_harvest` only if relevant to crop logistics.
6. **Marketing** — `sell_spot` (graded lot by id), `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `scheduleHaulBooking`, freight and moisture dockage; check that crop products passed to `sell_product` return a helpful redirect rather than an opaque `NOT_FOUND`.
7. **Profit** — does a fixed-seed 365-day crop rotation actually produce a positive margin after seed, fertilizer, fuel, drying, freight, and any insurance/FSA costs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts` (`WORK_ORDER_OPERATIONS`, `createWorkOrder`, `advanceWorkOrder`, `completeWorkOrder`, `isOrderCoverageComplete`), `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-lime.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/input-schema-fallbacks.*` — are all arguments the agent must supply present in the provider schema (fallback schemas currently default to `['action']` for unmigrated tools)?
- `src/farmbench/engine/agronomy.ts`, `phenology.ts`, `yield.ts`, `soil.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `elevator.ts`, `market-sale-paths.ts` — confirm yield/grade/moisture settlement actually feeds inventory and sale, and note the doc's warning that `elevator.ts` grade table is a legacy lookup, not the live settlement path.
- `src/farmbench/tools/registry/markets.ts` (`sell_spot`, `sell_product` redirect, `sign_marketing_contract`), `registry/storage.ts`, `registry/logistics.ts`, `registry/inputs.ts`, `registry/profit-levers.ts`.
- `src/farmbench/engine/run-config.ts` and `src/farmbench/engine/tick.ts` — test both `standard` and `realism_v1` where zone-level crop behavior is claimed; ensure standard hashes stay unchanged.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit animals, bees, orchard, greenhouse, processing, or employee-management tech trees except where a crop action depends on them (e.g., machinery capacity, hired custom harvest). Hired labor is in scope only as a capacity input, not as a management simulation.

## 6. Deliverables

Create a new folder named `agent-readiness/crops-only-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
