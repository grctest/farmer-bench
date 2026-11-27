# Prompt: The bankruptcy terminal freeze farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: bankruptcy freezes settlement and blocks post-termination calls identically in snapshots, dispatcher and scoring**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scoring.md#NAV and outcomes` — how terminal NAV and the bankruptcy outcome are resolved.
- `lat.md/runner-internals.md#Failure classification` — how a terminal/bankrupt run is classified and further calls handled.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — the conditions that trigger bankruptcy and freeze settlement.

From these documents first, understand how the world, the four-phase clock, the relevant terminal-outcome contract, and the public tool surface are supposed to work, and what a consistent bankruptcy freeze is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Drive the farm into bankruptcy, then try further settlement and tool calls through the dispatcher and inspect the snapshot and scoring outcome via `tests/unit/runner/invoke-guards.test.ts` and `tests/unit/scoring/nav-basis.test.ts`, also attempting to pass a caller-supplied `completed` outcome. The audit is not about whether the farm is broadly profitable; it is about whether the bankruptcy freeze is identical across snapshots, dispatcher and scoring, observably and correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the scoring and runner docs; does the agent see a terminal/bankrupt status?
2. **Trigger** — drive to a state where `bankruptcyReason` returns a reason; is bankruptcy surfaced?
3. **Settlement freeze** — in the bankrupt state, do settlement calls stop mutating cash and ledger?
4. **Dispatcher block** — trace `isTerminatedCallBlocked`; are non-reflect, non-`get_` calls blocked after termination?
5. **Snapshot freeze** — does a persisted terminal snapshot carry the same frozen outcome as the live run?
6. **Caller override probe** — pass a caller-supplied `completed` outcome to scoring; is it overridden by bankruptcy?
7. **Consistency probe** — compare snapshot, dispatcher and scoring outcomes; do all three agree?
8. **Evidence and settlement** — does a fixed-seed `--seed 1` year plus the guard/scoring harnesses show the freeze holding identically, or does one path keep settling?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** one path keeps settling after bankruptcy or a caller can override the outcome — terminal blocking may differ between the dispatcher guard, persisted snapshots and scoring. Specifically verify:

- `src/farmbench/engine/scoring.ts#bankruptcyReason` — find its live callers; does scoring, snapshot observation and the dispatcher all consult the same reason?
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — is a caller-supplied `completed` outcome overridden when the terminal state is bankrupt?
- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` — find its live callers; does the dispatcher apply it on every post-termination call?
- `src/farmbench/engine/observe.ts#buildObservation` — does the terminal snapshot use the bankruptcy basis rather than the caller's outcome?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_credit_status`, `get_lender_status` and the terminal-outcome view — does a fixed-seed `--seed 1` run surface the bankruptcy reason and a blocked-call status so the agent cannot keep settling or override the outcome, or is the freeze only partial?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the bankruptcy freeze directly changes them. The lens is whether terminal settlement blocking is live, observable and identical across snapshots, dispatcher and scoring.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
