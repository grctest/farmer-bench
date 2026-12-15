# Prompt: The work-order-lifecycle farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: status transitions are legal and terminal orders cannot be rebound**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Work orders` — the legal statuses, operations and lifecycle of a work order.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what a legal-transition, non-rebindable work-order lifecycle is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent creates orders, drives them through their statuses, and attempts illegal transitions and rebinding of completed or cancelled orders. It records whether refusals are clean domain errors or escaping harness faults. The audit is not about whether the farm is broadly profitable; it is about whether the work-order lifecycle is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see each order's current status and available operations before acting?
2. **Status vocabulary** — is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?
3. **Operation vocabulary** — is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?
4. **Legal transitions** — does each documented operation move an order along a permitted edge?
5. **Illegal transitions** — are off-list transitions refused as domain errors rather than crashes?
6. **Terminal rebinding** — can a done/cancelled order be rebound to a new field or operation?
7. **Completion** — does `completeWorkOrder` settle exactly once and fix the order as terminal?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `assertTransition` throws `FarmBenchError` (a clean domain code), but neighbouring lifecycle guards (`completeWorkOrder` below 100%, `resumeWorkOrder`/`advanceWorkOrder` on an invalid status) still throw `TypeError`, which `classifyToolError` maps to a harness fault rather than a clean domain error. Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES` — is this the authoritative status set in every caller?
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` — is this the authoritative operation set accepted by tools?
- `src/farmbench/engine/scheduler/work-orders.ts#assertTransition` — find its live callers and confirm the thrown error type is handled as a domain error end to end.
- `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` — confirm it is the single settlement path and forbids rebinding terminal orders.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where the work-order lifecycle directly changes them. The lens is whether legal transitions and terminal immutability are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
