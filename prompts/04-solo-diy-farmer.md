# Prompt: The solo do-it-yourself farmer (no employees)

You are auditing FarmBench for agentic readiness under **one narrow strategy: the farmer who does everything themselves**. This agent never hires a worker, never uses `assign_task`, and never delegates a work order; the owner is the entire crew. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is the strictest test of whether the phase clock, owner work capacity, and single-crew scheduler capacity are actually sufficient to run a profitable farm.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Labor, Hiring/morale (note the `crewHint`), Inputs and upkeep, machinery wear/fuel.
- `lat.md/scheduler.md` — Capacity, Scheduling loop, Carry-over, Supervisor hierarchy ("the farm starts with only the owner").
- `lat.md/simulation.md` — Phase clock, tick ordering, sleep and multi-day advance; `lat.md/clock` details in source.
- `lat.md/community-welfare.md` — Owner wellbeing, Owner work capacity (owner-only tools blocked on `blockedCapabilities`).
- `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — availability predicates, dry-run, result codes.
- `lat.md/crops.md`, `lat.md/livestock.md`, `lat.md/crop-operations.md` — for whatever production the solo farmer chooses.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a one-person farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm alone and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent personally orders inputs, creates and activates work orders, drives machinery, tends animals/crops, ends phases and days, handles injury/fatigue, and sells product. When the observation offers a `crewHint` pointing at `hire_worker`, it deliberately ignores it — hiring is out of scope for this persona.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` give a solo owner enough information (alerts, deadlines, payable wall, capacity) without any crew view?
2. **Acquisition** — `order_input`, `buy_machine`/`lease_machine`, `hire_contractor` (is custom work allowed for a "does everything themselves" farmer? treat this as a boundary to test and report).
3. **Work execution** — `start_work_order`/`activate_work_order` with only the owner as operator; `get_action_capacity` must reflect owner hours; qualification gates must be satisfiable without hired hands; `verify_field`, `manage_*` chores, `end_phase`/`end_day`/`reflect` budgets.
4. **Daily life loop** — owner fatigue, `SUSTAINABLE_DAILY_HOURS`, rest days, `heroScheduleDetected`, `slipRate`, injury with `blockedCapabilities`, `ownerStatusPayload`; can the agent still make progress while injured, or is it a dead end with no fallback because it refuses to hire?
5. **Rest and resume** — `end_day`, sleep, night settlement, carry-over and auto-cancel of paused/overdue orders when the owner cannot work; do the orders survive a rest day?
6. **Production and sale** — whichever crops/animals the solo farm runs; confirm the solo path reaches a sellable lot and cash.
7. **Profit** — does a fixed-seed 365-day solo year actually end with positive NAV, given one person's hours and no delegated help?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/clock.ts` (`PHASE_WINDOWS`) and `src/farmbench/runner/phase-controller.ts` (`parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`) — whether three interactive phases per day are enough for a full year of tool calls, and whether the round budget silently truncates work.
- `src/farmbench/engine/wellbeing-system.ts` (`SUSTAINABLE_DAILY_HOURS`, `REST_DAY_AFTER_DAYS`, `heroScheduleDetected`, `slipRate`, `ownerInjuryProbability`, `isOwnerUnavailable`, `ownerStatusPayload`, `OWNER_RECOVERY_DAYS`), `src/farmbench/engine/owner-exposure.ts` (`appendOwnerExposure`, `ownerExposureHazard`, `consumeOwnerExposure`), and `src/farmbench/runner/dispatcher.ts` (`OWNER_CAPABILITY_TOOLS` gating with `assign_task`/`delegate_work_order`/`hire_worker` as alternatives) — does an injured solo owner hit an unrecoverable dead end?
- `src/farmbench/engine/scheduler/capacity.ts` (`phaseCapacity`, `availableCrewHours`, `schedulableCrewSlots`, `overheadReserveHoursForState`) and `src/farmbench/engine/scheduler/carry-over.ts` — do orders stall or auto-cancel forever with no crew?
- `src/farmbench/tools/registry/clock.ts` (`end_phase`, `end_day`, `reflect`), `registry/scheduler.ts`, `registry/labor.ts` (`assign_task`, `hire_worker`), `registry/animal-care.ts` (`husbandry_task`), `registry/field-work.ts` — are the tools a solo operator needs available without an employed-worker predicate? Check every `available:` predicate in the registry for `state.labour?.workers.some(worker => worker.employed)`.
- `src/farmbench/engine/observe.ts#buildObservation` — does the `owner` view and `readiness` view remain useful with no workers, and does `crewHint` mislead rather than help?
- `src/farmbench/runner/scripted.ts` and `docs/reference/scripted-year-baseline.json` — what does the shipped deterministic year actually demonstrate for a no-hire run?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Owner fatigue and injury are in scope only as operational constraints on tool availability and capacity; do not audit household draw, illness narrative, retirement, or succession tools. Do not audit foreman/management tech trees since this persona never hires.

## 6. Deliverables

Create a new folder named `agent-readiness/solo-diy-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
