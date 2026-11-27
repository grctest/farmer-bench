# Prompt: The paused-TTL-overdue-bump farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: paused orders cancel at the bounded TTL while overdue orders get only a bounded nightly priority bump**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Carry-over and resume` — the bounded resume and cancel rules for paused and overdue orders.
- `lat.md/scheduler.md#Scheduling loop` — how the Night pass bumps overdue priority and enforces the TTL.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what bounded TTL cancellation and bounded nightly priority bumps are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent pauses orders through breakdowns and operator gaps, counts nights until the TTL, lets orders go overdue, and watches the nightly priority bump. It repairs machines and reactivates work to see whether resume respects the bounded rules. The audit is not about whether the farm is broadly profitable; it is about whether bounded TTL cancel and nightly bump are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see paused/overdue status, day counters and resume rules before acting?
2. **Pause creation** — does a breakdown or operator gap create a paused order with a running clock?
3. **TTL boundary** — at `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?
4. **Overdue bump** — nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?
5. **Overdue cancel** — past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?
6. **Resume decision** — does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?
7. **Resume probe** — repair the machine and reactivate; does a still-in-TTL order resume as documented?
8. **Evidence and settlement** — does a fixed-seed 365-day year show the TTL and bump bounds in settled work-order state, or are they advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the TTL and bump caps are ignored, or a generic cancel path bypasses the bounded resume rules, so paused work cancels too early and overdue work jumps priority without a cap. Specifically verify:

- `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` — find its live caller chain; is the paused TTL actually enforced?
- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` — is the nightly priority bump bounded, not unbounded?
- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS` — is the overdue cancel horizon enforced?
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` — does it encode resume/cancel rules that a generic path cannot bypass?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `pausedReason` and work-order status in the tool/status view — do the day counters and pending bump surface so the agent can act before the TTL cancels the order?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient, market or livestock tech trees except where carry-over resume rules directly change them. The lens is whether bounded TTL cancel and nightly priority bump are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/paused-ttl-overdue-bump-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
