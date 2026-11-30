# Prompt: The mud-trafficability machine-wear farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: mud, frost, and machine wear** whose edge is knowing when saturated or frozen soil blocks fieldwork and whether pushing through it wears machines down. The purpose is to find out whether this narrower trafficability tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil, moisture, and trafficability.
- `lat.md/machinery-labor.md` — Machine wear, fuel burn, and breakdowns.
- `lat.md/season-workflows.md` — Work windows and seasonal field-access constraints.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — field and machinery tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, soil moisture and work windows, work orders, and the public tool surface are supposed to work, and what a trafficability-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this field-access-smart farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks soil trafficability, respects work windows, schedules only when fields are fit, and accounts for wear and fuel from muddy or frozen work. It does not chase crop marketing, livestock, or energy — field access and machine health are the whole edge, and this audit specifically tests whether mud blocks work and adds wear, or is only advisory.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_machinery_status`; does the agent see soil moisture, frozen state, and trafficability?
2. **Trafficability** — `isTrafficable`, `soilTrafficabilityReason`; is fieldwork genuinely blocked when soil is saturated or frozen?
3. **Work windows** — `assessWorkWindow`; do fit conditions gate the available work window?
4. **Scheduling** — `runScheduler`; does the scheduler refuse or reschedule blocked work, not just warn?
5. **Wear and fuel** — `applyMachineWear`, `machineFuelBurnL`; does muddy or frozen work add real wear and fuel burn?
6. **Consequence** — do blocked or forced work cause actual breakdowns, delays, and costs?
7. **Profit** — does a fixed-seed 365-day year punish pushing through mud and reward patience, or is trafficability cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`soilTrafficabilityReason`, `isTrafficable`) — is the block real and reason-specific?
- `src/farmbench/engine/machinery.ts#` (`applyMachineWear`, `machineFuelBurnL`) — is there any weather-driven wear or fuel term?
- `src/farmbench/engine/scheduler/index.ts#runScheduler` — does scheduling actually honour trafficability?
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` — do work windows close when fields are unfit?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do soil and wear states surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient math, pest control, or marketing except where a trafficability decision directly changes them. The lens is whether soil trafficability and weather-driven machine wear are live and consequential, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/soil.ts#coverFractionForField`.
- Relevant changed files: `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/scheduler/index.ts`.
- Resolved since the matching audit: F-03 is partially resolved: harvest work windows now close on trafficability and the frozen Night pause consults soil truth.
- Remaining high-priority caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer/findings-and-fixes.md`.
