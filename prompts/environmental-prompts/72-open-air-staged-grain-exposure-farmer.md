# Prompt: The open-air staged-grain exposure farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: harvested grain left staged outdoors overnight suffers uncovered and vermin multipliers plus wet-bin spoilage, rather than sitting inert between field and bin**. Drydown prompts cover moisture, not staged exposure.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Yield and harvest` — harvest-to-bin hand-off and shrink.
- `lat.md/machinery-labor.md#Machinery, labor, and stores` — grain carts and storage.
- `lat.md/weather.md#Daily weather` — rain during staging.
- `lat.md/finance.md#Night settlement` — nightly shrink posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a harvest-logistics loop where grain may be staged overnight.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the harvest readout expose staged-lot cover, moisture and hours before the Night pass?.
2. **Exposure** — does `openAirExposureLossBu` apply the uncovered and vermin multipliers from persisted stage state?.
3. **Wet bin** — does the wet-bin spoilage rate apply per hour when a damp lot enters storage?.
4. **Night writer** — does the shrink ledger post the loss once and regrade the lot, not merely describe it?.
5. **Profit** — does a fixed-seed rain night show a real bushel loss versus a covered and promptly binned counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** an exposure multiplier that never reaches the shrink ledger is a finding. Specifically verify:

- `src/farmbench/engine/drying.ts#openAirExposureLossBu`, `src/farmbench/engine/drying.ts#OPEN_AIR_UNCOVERED_MULTIPLIER`, `src/farmbench/engine/drying.ts#OPEN_AIR_VERMIN_MULTIPLIER` — that staged exposure is priced.
- `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/scoring.ts#computeNav` — that nightly shrink and NAV agree.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`.
- Relevant changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/finance-system.ts`.
- Resolved since the matching audit: hourly wet-bin spoilage, one-time Night posting and stored-lot readouts are resolved.
- Remaining high-priority caveat: [High] staged outdoor lots always pay both the uncovered and vermin multipliers: there is no cover or vermin-control state and no covering tool.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/findings-and-fixes.md`.
