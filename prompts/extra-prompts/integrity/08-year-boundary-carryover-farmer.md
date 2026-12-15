# Prompt: The year-boundary carryover farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Carry-over and resume` — how paused orders, TTL, overdue bumps and machine holds survive the crop-year boundary and resume.
- `lat.md/finance-night.md#Lifecycle and structure wear` — how calendar-keyed lifecycle and amortized records age at Night across years.
- `lat.md/core-primitives.md#Calendar` — how absolute run day keys aging versus a resetting crop-year day.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what cross-year carryover is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Near day 365, leave a work order paused, keep a machine hold active, and let lifecycle ages partially elapse, then use a bounded multi-day sleep to cross the boundary and diff persisted work-order and lifecycle state. `autoResumeDecision` has live scheduler-tool callers, so probe whether the bounded caps are honored across the boundary rather than claiming it is orphaned. The audit is not about whether the farm is broadly profitable; it is about whether carryover and its caps are live, observable and correct past day 365.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — from the docs, list the TTL, overdue-bump cap, machine-hold days and calendar-keyed lifecycle records to track.
2. **Pause an order** — pause a work order before day 365 so its TTL starts accumulating.
3. **Machine hold** — hold a machine so `MACHINE_HOLD_DAYS` is keyed and elapsing.
4. **Overdue bump** — let an order go overdue and confirm the priority bump stops at `OVERDUE_BUMP_CAP`.
5. **Cross the boundary** — use a bounded multi-day sleep to move to and past day 365.
6. **Resume decision** — confirm a scheduler tool calls `autoResumeDecision` and passes a monotonic day, not a crop-year day.
7. **Lifecycle aging** — confirm `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary.
8. **Evidence and settlement** — does a fixed-seed 365-day year show TTL, caps, holds and ages intact, or do they reset at the boundary?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** TTL and aging are keyed to `absoluteRunDay`, but a paused order persisted without `pausedYearIndex` falls back to `currentDay - pausedDay` and restarts at the boundary, so the bounded caps may not be honored for legacy or restored orders; `autoResumeDecision` has live scheduler-tool callers, so probe whether those callers pass a monotonic day. Specifically verify:

- `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` — is the paused-order TTL applied continuously across the boundary?
- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` — is the priority bump capped and not exceeded after day 365?
- `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` — does the machine hold survive the boundary?
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` — find its live scheduler-tool callers; do they pass an absolute or crop-year day?
- `src/farmbench/core/calendar.ts#absoluteRunDay` — is aging keyed to continuous run days rather than a resetting crop-year index?
- `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` — does it carry calendar-keyed lifecycles across the boundary?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does the agent's work-order status and overdue alert still show the capped bump and remaining TTL after the boundary, or does the view reset?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the carryover lens directly changes them. The lens is whether cross-year carryover and its bounded caps are live, observable and correctly settled past day 365.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
