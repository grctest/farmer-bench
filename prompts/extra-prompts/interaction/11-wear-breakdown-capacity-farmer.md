# Prompt: The wear-breakdown capacity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: fleet wear, breakdown grounding, lay-up and repair delay rebind dispatch capacity and charge finance, not just purchase count**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Machinery wear` — condition decay, breakdown hazard, grounding and repair pricing.
- `lat.md/scheduler.md#Capacity` — how the serviceable fleet becomes schedulable slots.
- `lat.md/machinery-labor.md#Acquisition and auctions` — buying promises slots; lay-up signals seasonal removal.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what wear-driven capacity rebinding is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Buy kit with `buy_machine`, watch `get_action_capacity` and `get_machinery_status`, work the fleet through `end_phase` and work orders, then repair with `repair_machine`/`manage_shop`. Use a fixed-seed dispatcher probe (`createRun({seed:'1'})` → `createSession` → `invokeTool`, as in the maintenance-shop probes) for state/capacity/ledger evidence. The audit is not about whether the farm is broadly profitable; it is about whether capacity follows machine condition and breakdown is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `get_machinery_status` and `get_action_capacity` show condition, hours, `outOfService`, and fleet-derived slots?
2. **Acquisition** — `buy_machine` promises extra slots; does capacity actually rise and stay bound to that machine?
3. **Wear** — after real work through `end_phase`, does `applyMachineWear` decay condition and does capacity respond before grounding?
4. **Breakdown and grounding** — do `rollBreakdown`/`machineGrounded` actually remove a slot (not just a flag), and do paused orders resume on repair?
5. **Lay-up** — in a freezing season, does `MACHINE_LAY_UP_NOTICE` and its cost post at all in a standard season?
6. **Repair and delay** — do `repairQuoteCents`/`repairPartsDelayDays` charge and withhold the slot for the modeled downtime?
7. **Finance** — do wear, breakdown, lay-up and repair post real ledger cost rather than a notice-only record?
8. **Evidence and settlement** — does a fixed-seed year show slots falling with condition and cost charged, or is the fleet cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** buying machines promises slots that wear and breakdown silently remove without a finance posting or an agent-visible notice. Specifically verify:

- `src/farmbench/engine/machinery.ts#applyMachineWear` — find its live caller; does decayed condition feed the capacity resource count?
- `src/farmbench/engine/machinery.ts#rollBreakdown`, `src/farmbench/engine/machinery.ts#machineGrounded` — live callers; do they set `outOfService` the scheduler actually excludes, and post any cost?
- `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairPartsDelayDays` — live callers; does delay bind slots and does the quote charge the ledger?
- `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE` — find its live caller; is it emitted in a standard season or gated to `realism_v1` only?
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — does it count only the serviceable fleet, so grounding rebinds slots?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_machinery_status`, `get_action_capacity` and `src/farmbench/engine/observe.ts#buildObservation` must surface grounded/broken machines, the lay-up code and the repair finance posting so the agent can plan around real slots.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit auctions, marketing, or labor systems except where wear or grounding directly changes them. The lens is whether wear-driven capacity rebinding is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
