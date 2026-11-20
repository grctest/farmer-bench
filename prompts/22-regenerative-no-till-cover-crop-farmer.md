# Prompt: The regenerative no-till / cover-crop crop farmer

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a soil-health-driven crop farmer** who uses no-till/reduced-tillage, companion cover crops, and biological/organic soil amendments instead of conventional tillage and synthetic-only inputs. The purpose is to find out whether this narrower production tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Tillage strategy and field plans, Intercropping and polyculture, Soil amendments and biologicals, Nutrients and fertilizer, Crop quality and rotation memory.
- `lat.md/crop-operations.md` — Operation handlers, Nutrient uptake and settlement.
- `lat.md/nutrient-herd-detail.md` — uptake shapes and nitrogen credits; `lat.md/land-water.md` — crop history and rotation.
- `lat.md/environmental-systems.md` — nutrient plans; `lat.md/enterprise-economics.md` — soil grading and varieties.
- `lat.md/tool-catalog.md` — intercropping/soil-amendment tools; `lat.md/scheduler.md` — work orders.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a regenerative crop enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this regenerative crop farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sets a no-till/strip-till policy, records a crop plan and budget, plants a cash crop with a companion cover (clover/vetch/cereal rye), applies compost/biochar/mycorrhizal inoculant/seed treatment, terminates the cover for its nitrogen credit and residue, and harvests/sells the cash crop. It does not run livestock, bees, processing, or greenhouse capital.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_field_budget`, `get_crop_guide`, rotation/soil history; can the agent see which fields are eligible for no-till?
2. **Policy and plan** — `set_tillage_system`, `record_crop_plan`, `cropPlanBudget`; is the field's `tillageSystem` actually read by operation handlers?
3. **Inputs and planting** — `order_input` seed/cover seed/amendments, `plant_field`, `plant_intercrop`, `apply_soil_amendment`, `get_amendment_status`.
4. **Tending** — `graze_cover_crop` is out of scope for this no-livestock persona but must not be required; scouting, nutrient uptake, `amendmentUptakeFactor`, `amendmentWaterFactor`.
5. **Termination** — `terminate_intercrop`, `coverCropNitrogenCredit`, residue return, `get_intercrop_status`; check that a `till` order on a no-till field is refused with a useful reason.
6. **Harvest and sale** — `harvest_field`, grade/yield effects from rotation and amendments, drying/storage, `sell_spot`.
7. **Profit** — does a fixed-seed 365-day no-till + cover-crop year produce a positive margin after cover seed and amendment costs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/tillage-policy.ts` (`TILLAGE_POLICIES`, `tillagePolicyFor`), `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone`.
- `src/farmbench/engine/intercropping.ts` (`INTERCROP_PROFILES`, `plantIntercrop`, `terminateIntercrop`, `intercropFactor`), `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`.
- `src/farmbench/engine/soil-amendments.ts` (`AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCredit`), `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`.
- `src/farmbench/engine/crop-plan.ts` (`recordCropPlan`, `cropPlanBudget`), `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/tools/registry/farm-plan.ts` and `registry/field-work.ts#set_tillage_system`.
- `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — status/alerts and schemas usable by a native tool caller.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, bees, greenhouse, or processing tech trees except where they supply an amendment or a sale path.

## 6. Deliverables

Create a new folder named `agent-readiness/regenerative-no-till-cover-crop-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
