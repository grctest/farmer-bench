# Prompt: The Clarkson chaos-operator year

You are auditing FarmBench for agentic readiness under **one narrow operator-style lens: a Jeremy-Clarkson-style bumbling but enthusiastic farmer makes every kind of sequencing and judgement error across a year, and the simulation must reject, cost and recover from each mistake without corrupting state**. The purpose is to find out whether the guard surface and recovery paths hold under genuine incompetence — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Guards, limits, and validation` — the full guard chain and expected refusal codes.
- `lat.md/error-model.md#Tool result codes` and `#Validation boundaries` — the error vocabulary.
- `lat.md/simulation.md#Farm state and invariants` — the fail-fast gate.
- `lat.md/design-decisions.md#Immutable state` — state must never be half-applied.
- `lat.md/scheduler.md#Capacity` — capacity, work-order and schedule limits.
- `lat.md/finance.md#Ledger` — money must not be silently minted or lost.

From these documents first, understand which bad actions must be refused with a clear code, which are legal but costly, and what must remain recoverable afterwards.

## 2. Adopt the persona

Adopt the perspective of a bumbling but sincere operator (think Jeremy Clarkson trying to farm) who does not read manuals. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Make realistic mistakes in the wrong order: plant before preparing, buy inputs with no cash, work wet fields, spray in wind, harvest before maturity, feed a ration with no stock, sell something you do not own, take a loan for an unnecessary machine, miss a filing deadline, ignore a maintenance alert. After each mistake, verify that the system explains the refusal, doesn't corrupt state and lets the farm carry on.

## 3. Trace the chaotic year

Walk through the year and check that every mistake is handled honestly (not merely a crash or a silent pass):

1. **Wrong order** — an action attempted before its prerequisite (plant before prep, harvest before mature, sell before harvest) returns a specific, actionable code.
2. **No cash/no stock** — purchases with insufficient funds or empty inventory fail without negative balances or phantom goods.
3. **Wrong conditions** — planting wet, spraying windy, feeding a mismatched ration, applying manure in a ban, all get a clear condition refusal.
4. **Ignored deadlines** — missed filings, notices and renewals produce the documented consequence and remain recoverable.
5. **Impulse spending** — an unnecessary machine or oversized loan is permitted if affordable, but the debt/cash/condition consequences are real, not free.
6. **Ignored upkeep** — deferring maintenance accumulates real debt and failure risk (not a cosmetic warning).
7. **Repeated mistakes** — repeating the same invalid call trips the documented three-strike/lock behaviour and recovers on the next phase.
8. **State integrity** — after each bad action, `assertStateInvariants` passes, no partial ledger posting remains, and the next normal action succeeds.
9. **Observability** — the observation clearly names what went wrong and the next enabling tool, so a beginner can learn from the refusal.
10. **Evidence** — a fixed-seed chaos year produces a record of refusals and consequences without a soft-lock, crash or corrupted save.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the guards cover the chaotic actions and that state is transactional. Specifically verify:

- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeBatch`
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable` — failed batches roll back completely
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/runner/failure-classification.ts#classifyFailure`
- Confirm every refusal in the guard chain has a registered code and that no rejected call mutates the ledger, inventory, clock or transcript.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on error handling, guard behaviour and recoverability under bad operator decisions. Do not weaken or bypass a guard to make a mistake succeed. Report any case where a bad action silently succeeds without a stated consequence.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/clarkson-chaos-year/` under `prompt_results/`. Within it create markdown documents mapping the mistake categories and the guard/recovery response, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-mistake notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed chaotic-action probe showing the observed result.
