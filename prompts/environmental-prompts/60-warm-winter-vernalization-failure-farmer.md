# Prompt: The warm-winter-vernalization-failure farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a warm winter fails the chilling requirement so a winter crop never joints and heads, independent of calendar GDD**. The purpose is to find out whether cold-season weather is simulated as a real developmental gate that reaches yield and the agent's decisions, rather than a cosmetic annotation.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop development` — GDD, photoperiod and vernalization.
- `lat.md/crops.md#Planting timing and weather losses` — planting windows and winter survival.
- `lat.md/weather.md#Daily weather` — soil temperature and cold-season weather.
- `lat.md/spatial-realism.md` — per-cell temperature where realism is enabled.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a winter crop whose development depends on chilling; it does not chase livestock, trade grain or run an apiary.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `get_field_status` expose accumulated chilling hours, the crop requirement and the satisfied flag before the agent commits to a winter crop?.
2. **Chilling accrual** — does `chillingHoursSincePlanting` accrue only in the documented cold band, so a warm winter leaves the stand short even when calendar GDD looks normal?.
3. **Development gate** — do `vernalizationProgress` and `vernalizationSatisfied` actually block jointing and heading rather than only annotating the stand?.
4. **Provisional haircut** — does the planting-window winter-survival/vernalization haircut reach yield potential and final grade, or is it published but uncalled?.
5. **Recovery** — can the agent replant or switch to a spring crop after the failed winter, and does the year settle one real cash outcome?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a satisfaction flag or haircut that is written to the stand but never consulted by development or harvest is a finding. Specifically verify:

- `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting`, `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` — that chilling is weather-derived and crop-specific.
- `src/farmbench/engine/phenology.ts#vernalizationProgress`, `src/farmbench/engine/phenology.ts#vernalizationSatisfied` — that the requirement gates stage advance and is observable.
- `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`, `src/farmbench/engine/observe.ts#buildObservation` — that the winter-survival haircut is live and the shortfall is disclosed with the next enabling tool.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#solarGddModifier`.
- Relevant changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: the suspected dead/advisory seam is resolved: Night chill credit gates GDD and reaches yield.
- Remaining high-priority caveat: [Medium] a 365-day run cannot reach the year-offset winter-wheat harvest (`OUTSIDE_HARVEST_WINDOW`) and no vernalization counterfactual lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/findings-and-fixes.md`.
