# Prompt: The root-crop storage specialist (potatoes and sugar beets)

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a root-crop farmer** growing potatoes and sugar beets, where the edge is curing, storability, blight/cure outcomes, and root-crop storage rather than grain drying. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Quality grading (potato blight/cure, sugar beet), Hauling and storage, Valuation and moisture.
- `lat.md/crops.md` — Soil, Crop development, Yield and harvest, Crop quality and rotation memory.
- `lat.md/marketing-channels.md` — Direct/specialty channels and elevator freight; `lat.md/enterprise-economics.md` — varieties and soil grading.
- `lat.md/tool-catalog.md` — storage and markets groups (`store_root_crop`); `lat.md/scheduler.md` — work orders.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a root-crop enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this root-crop farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants potatoes/sugar beets, manages blight and soil, harvests into graded lots, cures and stores them with catalog storability data, monitors storage quality decay, and sells through direct/specialty/market channels. It does not run grain elevators, livestock, bees, or processing lines.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_crop_guide`, soil/pH view, `get_profit_levers`.
2. **Acquisition and planting** — `order_input` seed, `plant_field`, rotation spacing, soil preparation.
3. **Tending** — `spray_field` with label/REI gates, blight pressure, `scout_field`, irrigation.
4. **Harvest** — `harvest_field` into graded lots, `potatoBlightQuality`/`potatoCureOutcome`/`sugarBeetQuality` effects, harvest damage/rock ingestion.
5. **Cure and store** — `store_root_crop` with catalog curing/storability data, `manage_storage`, bin prep/spoilage, `advanceStoredCropQuality`.
6. **Sale** — `sell_spot`/direct/specialty channel for the stored lot, grade-adjusted price, freight.
7. **Profit** — does a fixed-seed 365-day root-crop year pay back seed, spray, storage, and spoilage?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/crop-quality.ts` (`potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, `advanceStoredCropQuality`, `specialtyCropEconomicsBand`), `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`.
- `src/farmbench/tools/registry/storage.ts#store_root_crop` and catalog curing/storability data under `src/farmbench/catalog/data/products/` — is `store_root_crop` registered with a usable schema and does it mutate inventory?
- `src/farmbench/engine/storage-logistics.ts` (`BIN_PREP_MULTIPLIER_*`, `binMixingSpoilageShare`, `storageCapacityAvailable`), `src/farmbench/engine/drying.ts` (is grain-only drying wrongly required for roots?).
- `src/farmbench/tools/registry/markets.ts` (`sell_spot`, `sell_product` crop redirect), `registry/logistics.ts`, `engine/market-sale-paths.ts#qualityAdjustedPriceCents` — graded root lots settle to cash.
- `src/farmbench/engine/crop-operations.ts`, `engine/harvest.ts`, `engine/pests.ts`, `engine/application-constraints.ts`, `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/engine/observe.ts#buildObservation`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain/elevator, livestock, apiary, or value-added processing except where they share storage or sale plumbing.

## 6. Deliverables

Create a new folder named `agent-readiness/root-crop-storage-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
