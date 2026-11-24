# Prompt: The bin-and-silo steward farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a stored-grain guardian** whose edge is conditioning — prepping and baiting bins, tracking wet-holding clocks, aerating to equilibrium, and keeping stored grain sound until sale. The purpose is to find out whether this narrower storage tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Hauling and storage (bin prep, spoilage, wet holding, mycotoxin, intake bounds).
- `lat.md/land-water.md` — Farm utilities and power (failed bins/silos raising shrink).
- `lat.md/marketing-channels.md` — Elevator moisture disposition and grade at sale.
- `lat.md/machinery-labor.md` — Inputs and upkeep (bin capital, upkeep categories).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — storage/logistics tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a sound-storage operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spoilage-free farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent preps bins before fill, watches wet-holding clocks and heating risk, aerates toward equilibrium, and sells before quality decays. It does not dry with fuel, choose elevators, or contract — storage conditioning is the whole edge, and unlike the dry-down farmer it manages grain already in the bin rather than moisture at harvest.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — bin/silo inventory and condition; does the agent see prep state, fill levels, and holding clocks?
2. **Preparation** — prepped versus baited multipliers on spoilage, and their costs.
3. **Intake** — storage capacity bounds, mixing losses on commingling, intake discipline.
4. **Holding** — wet-holding clocks advancing, silo heating risk, aeration equilibrium tracking.
5. **Failure interaction** — failed bins/silos raising nightly shrink through the power/infrastructure path.
6. **Quality aging** — stored-quality aging of grades and its effect on settled sale value.
7. **Profit** — does a fixed-seed 365-day year reward prepped, watched storage and punish neglect through shrink and grade loss, or is storage cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a sound-storage year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/storage-logistics.ts#` (`BIN_PREP_MULTIPLIER_PREPPED`, `BIN_PREP_MULTIPLIER_BAITED`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `storageCapacityAvailable`).
- `src/farmbench/engine/drying.ts#` (`aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex`, `safeStorageMoisture`), `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`.
- `src/farmbench/engine/infrastructure-assets.ts#` (bin/silo inspection, failure rolls, and `failedStorageSpoilageFactor` — not `land-water.ts` or `storage-logistics.ts`; the factor is also read on the sale side in `src/farmbench/engine/market-system.ts`) and `src/farmbench/engine/power-system.ts`.
- Storage/intake tools in `src/farmbench/tools/registry/logistics.ts#` and `src/farmbench/tools/registry/field-work.ts#` — are prep, intake, and aeration actions registered with usable schemas?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do holding clocks, heating risk, and shrink warnings surface with enabling tools before grain is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dryer fuel batches, elevator choice, contracts, or bin capital acquisition except where a storage decision directly changes them. The lens is whether storage conditioning is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/bin-silo-steward-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
