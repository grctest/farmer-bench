# Prompt: The wet-traffic-compaction farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: wheel traffic on wet soil permanently adds compaction that degrades infiltration, trafficability and yield until relief is earned**. The purpose is to find out whether compaction is a dynamic physical consequence of field operations, not a static soil-class attribute displayed for decoration.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Soil` — texture, compaction and field capacity.
- `lat.md/crops.md#Yield and harvest` — compaction as a yield multiplier.
- `lat.md/crops.md#Tillage strategy and field plans` — tillage relief and retained compaction.
- `lat.md/weather.md#Daily weather` — rain and thaw that make soil trafficable or not.
- `lat.md/spatial-internals.md` — cell infiltration and compaction modifiers.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to field-crop operations where wet-window traffic is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `get_field_status` expose current compaction, soil moisture and trafficability before an operation is committed?.
2. **Wet-window decision** — do `work-windows` and trafficability gate a heavy pass, so driving on a field at field capacity is a real decision with a cost?.
3. **Compaction debit** — do `compactionUplift` and the implement's stamped weight add persistent compaction on the wet pass, rather than a notice that expires?.
4. **Relief** — do tillage, freeze-thaw and rooting relieve the documented share of compaction, and does a deep ripping pass bind to a real work order?.
5. **Consequence** — does `compactionYieldFactor` and the cell infiltration modifier reach final yield and cash, with the same persisted value used by every reader?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a published compaction helper with no live operation caller, or a yield factor that reads a different value from the one written by traffic, is a finding. Specifically verify:

- `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` — that wet soil and machine weight drive one bounded compaction model.
- `src/farmbench/engine/crop-operations.ts` — that the tillage and planting handlers write compaction once and honour the stamped implement weight.
- `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/observe-views.ts` — that trafficability gates work and the same compaction is disclosed to the agent.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#slopePctForField`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.
- Relevant changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/work-windows.ts`.
- Resolved since the matching audit: the suspected dead compaction helper and divergent yield-factor reader are resolved; persisted compaction is live.
- Remaining high-priority caveat: [Medium] operation-time uplift still uses static saturation instead of live WFPS and no paired lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer/findings-and-fixes.md`.
