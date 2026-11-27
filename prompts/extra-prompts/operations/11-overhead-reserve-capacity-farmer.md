# Prompt: The overhead-reserve-capacity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Capacity` — how per-phase crew hours and the overhead reserve bound dispatch.
- `lat.md/scheduler.md#Crew capacity caveat` — why reported crew hours can overstate what is schedulable.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` — how hiring, morale and comp determine available crew and truck slots.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what overhead-reserve-bounded dispatch is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent calls `get_action_capacity` each phase, compares the reported crew hours and truck slots against what the reserve-adjusted `schedulableCrewSlots` and `availableCrewHours` actually permit, and places orders until the reserve binds. It deliberately over-hires and over-orders to see whether reported capacity or the real bound wins. The audit is not about whether the farm is broadly profitable; it is about whether overhead-reserve-bounded dispatch is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?
2. **Capacity report** — does `get_action_capacity` report the same slots the scheduler can bind?
3. **Reserve derivation** — is `overheadReserveHoursForState` deducted from every phase's usable hours?
4. **Crew-hour slots** — does `availableCrewHours` bound how many operator slots bind in a phase?
5. **Schedulable slots** — does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?
6. **Defaults** — are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?
7. **Overload probe** — with more orders than slots, does the scheduler queue rather than over-bind?
8. **Evidence and settlement** — does a fixed-seed 365-day year show the reserve constraining dispatch in settled work, or is reported capacity cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `get_action_capacity` reports crew/truck slots that ignore the per-phase overhead reserve and `schedulableCrewSlots`, so reported capacity disagrees with what the scheduler can actually bind. Specifically verify:

- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` — find its live caller chain; is the reserve deducted from each phase's usable hours?
- `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours` — do reported crew hours match what the scheduler can bind?
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` — is the truck/machine-slot bound enforced, not merely reported?
- `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` — does live state override the baseline?
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` — find its live caller; does it surface the reserve-bound slots as its tool result?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_action_capacity` tool result — does it expose reserve-adjusted crew hours and truck slots so the agent can see the binding limit before committing orders?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where crew/truck capacity directly changes them. The lens is whether per-phase overhead-reserve-bounded dispatch is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/overhead-reserve-capacity-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
