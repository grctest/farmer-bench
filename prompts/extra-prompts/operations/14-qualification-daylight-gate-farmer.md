# Prompt: The qualification-daylight-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: only qualified, non-fatigued operators within daylight bind orders**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Scheduling loop` — the operator binding gate inside each scheduling phase.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — qualification, authority and standing-roster rules.
- `lat.md/environmental-systems.md#Worker safety` — fatigue and daylight safety limits on work.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what qualification, fatigue and daylight gating are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent assigns and swaps operators across work orders, overworks one operator to build fatigue, and schedules near the daylight edges. It checks that only qualified, rested, daylight operators bind and that the next eligible order is not skipped. The audit is not about whether the farm is broadly profitable; it is about whether qualification, fatigue and daylight gating are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see operator skill, authority, fatigue and daylight windows before binding orders?
2. **Qualification gate** — does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?
3. **Fatigue gate** — does an over-fatigued operator fail the binding gate rather than bind anyway?
4. **Daylight gate** — are only operators inside daylight hours considered for binding?
5. **Queue selection** — does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?
6. **System wiring** — does `createSchedulerSystem` wire these gates into the live scheduling pass?
7. **Negative probe** — assign an unqualified or fatigued operator; does the order stay queued, not bound?
8. **Evidence and settlement** — does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** an unqualified or fatigued operator is bound to an order, or the next eligible order is skipped, because the qualification/daylight gate is advisory rather than enforced. Specifically verify:

- `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` — find its live caller chain; does it truly gate binding by skill, authority and fatigue?
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` — are the qualification and daylight gates wired into the live scheduler?
- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` — does it advance to the next eligible order without skipping one that qualifies?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- bound-operator status and work-order state in the tool/status view — do the bound operator's qualification, fatigue and daylight window surface so the agent can verify a legal binding?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient, market or unrelated livestock tech trees except where operator gating directly changes them. The lens is whether qualification, fatigue and daylight gating are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/qualification-daylight-gate-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
