# Prompt: The capacity-binding farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every field order binds real slots or queues without spending seed early**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Capacity` — how field orders bind machinery/labor slots or queue.
- `lat.md/tool-domains.md#Work-order tools` — the public tools that create and activate work orders.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what correct capacity binding without early seed spend is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent creates planting and crop orders, checks whether each binds a real scheduler slot or only a queue entry, and watches seed inventory at creation versus activation. It flags any path where seed is deducted before a slot exists. The audit is not about whether the farm is broadly profitable; it is about whether capacity binding is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see available machine/labor capacity before placing an order?
2. **Resource derivation** — does `capacityResourcesForState` reflect the live state's real slots?
3. **Phase capacity** — is `phaseCapacity` the actual per-phase limit applied to orders?
4. **Order creation** — does `createPlantingWorkOrder` register intent without consuming seed?
5. **Activation gate** — does `maybeActivateCropWorkOrder` activate only when a slot is bound?
6. **Queue path** — does a QUEUED order hold its place without spending seed?
7. **Bound path** — does an activated order deduct seed exactly once at the right moment?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that binding holds, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a bound order settles seed at binding, but cancelling it before any field effect lands reverses no seed lot and no ledger entry, stranding the seed. Specifically verify:

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — find its live callers and confirm it reflects real capacity.
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` — confirm the documented phase limit is enforced, not just computed.
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` — does activation require a bound slot before any seed deduction?
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` — confirm creation is seed-neutral.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where capacity binding directly changes them. The lens is whether real slot binding without early seed spend is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/capacity-binding-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
