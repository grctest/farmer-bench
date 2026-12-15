# Prompt: The postharvest DON mycotoxin sample-grade farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: field Fusarium risk plus warm wet holding composes a mycotoxin index that forces a grain lot to `sample` grade at every sale outlet**. Mycotoxin prompts cover spray interval, not the postharvest interaction.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Yield and harvest` — harvest moisture, grade and mycotoxin.
- `lat.md/precision-agronomy.md#Pest pressure` — head-blight timing risk.
- `lat.md/marketing-channels.md#Elevator and freight` — sample-grade dockage at settlement.
- `lat.md/weather.md#Daily weather` — warm wet holding conditions.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a mycotoxin-susceptible grain enterprise.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the lot readout expose moisture, temperature, wet-holding hours and field DON risk before sale?.
2. **Field risk** — does a head-blight-timing adjustment from the growing season persist onto the harvested lot?.
3. **Storage composition** — does `mycotoxinRiskIndex` combine moisture, temperature and hours into a bounded index from state?.
4. **Grade gate** — does crossing the sample-grade threshold force `sample` in `effectiveGradeForLot` at every outlet, ignoring a caller label?.
5. **Profit** — does the sample dockage reach cash once, and does a cool dry bin show a real counterfactual advantage?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** an index that is displayed but never gates a sale is a finding. Specifically verify:

- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` — that field and storage risk compose into one grade.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the dockage posts once across outlets.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`.
- Relevant changed files: `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
- Resolved since the matching audit: the suspected advisory-only seam is resolved: the grade gate runs at every outlet and field DON composes into the index.
- Remaining high-priority caveat: [High] the sales readout and elevator dockage preview still price the index at a hardcoded 20 C without the catalog profile while the outlet gates are profile-aware.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/findings-and-fixes.md`.
