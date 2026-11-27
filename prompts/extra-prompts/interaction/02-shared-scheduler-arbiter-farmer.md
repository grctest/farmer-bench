# Prompt: The shared-scheduler arbiter farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: multi-enterprise work orders are prioritized without starvation**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Scheduling loop` — how queued work orders are selected, prioritized, preempted and dispatched each tick.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — how a whole-farm plan feeds many enterprises into one shared queue.
- `lat.md/scheduler.md#Carry-over and resume` — how unserved orders survive to later ticks.
- `lat.md/state-model.md#Active domains` — the multi-enterprise context the queue must arbitrate across.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what multi-enterprise work orders prioritized without starvation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a whole-farm plan, queues work orders for several enterprises, and watches which orders the scheduler actually dispatches across phases. It deliberately queues a high-priority enterprise and a low-priority one to see whether the low-priority orders ever run, and it reconciles completions against the ledger. The audit is not about whether the farm is broadly profitable; it is about whether fair priority arbitration is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the queued work orders, their priorities and their originating enterprises before dispatch?
2. **Plan intake** — does a whole-farm plan convert enterprise intentions into real queued orders with a priority and an enterprise identity?
3. **Priority sort** — trace `sortWorkOrders`; is the comparator truly ordering by priority, and is it the one the live scheduler calls?
4. **Preemption** — trace `preemptForHigherPriority`; does a higher-priority order actually displace an in-progress or queued lower-priority one through a live path?
5. **Selection** — trace `selectNextQueuedOrder`; does it pick by the same comparator, and does it account for the enterprise that submitted the order?
6. **Dispatch loop** — trace `runScheduler`; does the live loop call the sort/preempt/select helpers, and are chosen orders actually settled?
7. **Starvation check** — with strict priority, confirm late-submitted or low-priority enterprise orders eventually run rather than being starved forever.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that every enterprise's orders make progress, or is arbitration cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a strict priority comparator that ignores enterprise identity may starve orders from late domains, so the "prioritized without starvation" promise holds only for the first enterprise in the queue. Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` — find its live callers; is this the comparator the dispatch loop actually uses, and does it break ties fairly?
- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` — is preemption reachable from a live tick, or is it an advisory helper?
- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` — does selection consider enterprise id / aging so low-priority domains are not starved?
- `src/farmbench/engine/scheduler/index.ts#runScheduler` — does the live loop call these helpers in a way that lets all enterprises progress?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see queue priorities and enterprise ownership before it submits orders?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees (for example crop nutrient math or market pricing) except where multi-enterprise scheduling directly changes them. The lens is whether fair priority arbitration is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/shared-scheduler-arbiter-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
