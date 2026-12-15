# Prompt: The thermal-index-early-warning farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: thermal-index early warning** — the way THI and wind-chill indices should flag dangerous herd conditions before losses land, and whether these indices and danger thresholds actually reach the agent in time. The purpose is to find out whether this narrower early-warning tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — thermal stress and herd hazards.
- `lat.md/weather.md` — daily tMax, wind-chill and daily weather.
- `lat.md/information-programs.md` — advisory and early-warning information delivery.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — observation and advisory tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a warned, responsive herd manager is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this early-warning herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent computes THI and wind-chill from daily weather, watches danger thresholds before heat or cold losses land, and acts on warnings that reach it. It does not itself design rations, run breeding programmes or market output — timely thermal warnings and responses are the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — daily weather, THI and wind-chill, danger thresholds and herd exposure; does the agent see the indices at all?
2. **Heat index** — `heatStressIndex`, the heat danger band and how it is computed from tMax.
3. **Cold index** — `coldStressIndex`, the wind-chill danger band and threshold.
4. **Danger flags** — `stressIsDangerous`, threshold crossings and when warnings fire.
5. **Delivery** — do the indices and danger flags reach the agent through observation and tools before losses?
6. **Response** — do warning-driven actions mutate herd state before damage occurs?
7. **Profit** — does a fixed-seed 365-day year reward early response and punish ignored warnings, or are the indices cosmetic no-ops?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block timely warnings. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-depth.ts#` (`heatStressIndex`, `coldStressIndex`, `stressIsDangerous`).
- `src/farmbench/engine/livestock.ts` — re-exports: are the index helpers exported so callers outside the module can use them?
- `src/farmbench/engine/observe.ts#buildObservation` — do the indices and danger flags actually surface in the agent's observation?
- `src/farmbench/tools/input-schema-fallbacks.*` — do advisory tools expose the index data to native tool callers?
- Explicitly check for the gap that these helpers may have **no live tick or tool caller** — confirm whether `heatStressIndex`, `coldStressIndex` and `stressIsDangerous` are invoked anywhere at runtime or are dead helpers no agent can benefit from.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the ration, shelter or housing mitigation math beyond warning delivery, or breeding and marketing except where a warning changes them. The lens is whether thermal indices are live, delivered early, and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/thermal-index-early-warning-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`.
- Relevant changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: the 'no live caller' hypothesis is false (the indices run in the tick, readouts and breeding) and the thermal counterfactual is present.
- Remaining high-priority caveat: [Medium] two heat-danger rules still disagree (the fixed THI-80 rule is never used for heat), danger booleans carry no enabling tool and delivery remains observation-only.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/thermal-index-early-warning-farmer/findings-and-fixes.md`.
