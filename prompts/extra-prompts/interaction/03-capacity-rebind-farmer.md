# Prompt: The capacity-rebind farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: buying machines or hiring crew actually rebinds dispatch slots**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Capacity` — how capacity resources are computed and bound to dispatch slots each phase.
- `lat.md/machinery-labor.md#Contractor capacity` — how purchased machinery and hired crew or contractors contribute capacity.
- `lat.md/scheduler.md#Carry-over and resume` — what happens to work that exceeds available slots.
- `lat.md/scheduler.md#Scheduling loop` — where capacity is consulted during dispatch.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what buying machines or hiring crew rebinding dispatch slots is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs a season with baseline capacity, then buys a machine or hires crew through tools and re-runs the same fixed-seed phases to see whether more work orders dispatch in the same window. It compares dispatch counts and idle slots before and after the purchase, using only tool-visible signals. The audit is not about whether the farm is broadly profitable; it is about whether capacity growth is live, observable and correctly rebound into dispatch.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface current capacity resources, dispatch slots and idle capacity before any purchase?
2. **Baseline capacity** — trace `capacityResourcesForState`; does it derive resources from live state (machinery, crew, contractors) rather than a constant?
3. **Phase capacity** — trace `phaseCapacity`; does the per-phase slot count reflect the computed resources and change when capacity grows?
4. **Capacity purchase** — buy a machine or hire crew via a tool; does the state mutation persist and become visible to the capacity computation?
5. **Rebinding** — re-run the same fixed-seed phase; do dispatch slots expand to reflect the new resources instead of a snapshot taken at session start?
6. **Default fallback** — trace `DEFAULT_CAPACITY_RESOURCES`; confirm the defaults are a fallback, not a value frozen into the session that overrides live state.
7. **Throughput check** — confirm more orders actually dispatch and settle after the purchase, not merely a displayed larger number.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that purchases rebind slots and raise throughput, or is capacity cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** capacity resources may be computed from `DEFAULT_CAPACITY_RESOURCES` frozen at session creation, so buying machinery or hiring crew changes state but never rebinds the scheduler's dispatch slots. Specifically verify:

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — find its live callers; does it recompute from live state each phase or read a cached snapshot?
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` — does this derive slot counts from current resources, and is it called on the live dispatch path?
- `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` — is this only a fallback, or a constant captured once and never refreshed after purchases?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see capacity and enabling purchase tools before it invests?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees (for example marketing or crop quality grading) except where capacity changes directly affect them. The lens is whether capacity growth is live, observable and correctly rebound into dispatch slots.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
