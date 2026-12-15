# Prompt: The batch-rollback farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a failed batch restores every mutable seam that the snapshot actually captures**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Session snapshots and perturbation` — which mutable seams a session snapshot captures and how restore works.
- `lat.md/tools.md#Dispatcher sessions` — the dispatcher's session and batch semantics.
- `lat.md/scheduler.md#Carry-over and resume` — work-order carry-over/resume state that lives in `run.state` and may be a seam a rollback can miss.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what atomic batch rollback is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Drive an **intra-batch** probe: from one session created with `--seed 1`, capture the mutable state, submit a `invokeBatch` whose early steps mutate grid and work-order state and whose later step fails, then compare the same session's state immediately before and after the failed batch. Do not compare against a fresh run byte-for-byte; there is no public surface for that and it is not the seam. The audit is not about whether the farm is broadly profitable; it is about whether batch rollback is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the session's mutable state before submitting a batch?
2. **Snapshot** — does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?
3. **Batch execute** — does `invokeBatch` apply each step through the tool path in order?
4. **Failure trigger** — does a mid-batch failing step abort deterministically and skip later calls?
5. **Restore** — does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?
6. **Grid residue** — is the deep-cloned grid raster restored with no mutated cells surviving?
7. **Resume/carry-over residue** — do work-order carry-over fields inside `run.state` survive because `run` is held by reference?
8. **Evidence and settlement** — does the before/after intra-batch comparison show the snapshot's guarantees holding in state, or is rollback partial?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `snapshotSessionMutable` deep-clones the grid store but holds `run` by reference, so seams that live only in `run.state` may survive a rollback. Specifically verify:

- `src/farmbench/runner/dispatcher.ts#invokeBatch` — find its live callers; confirm what it snapshots before running calls and whether any failed step still triggers a restore and skips later calls.
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` — confirm it deep-clones the grid store (`cloneGridStore`) but stores `run: session.run` by reference; enumerate exactly which seams are captured.
- `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` — confirm it fully restores the captured watermarks and reverts `run` to the snapshot reference; find its live callers (a published restore with no caller is a finding).
- `src/farmbench/runner/dispatcher.ts#invokeTool` — trace how a failing step's envelope propagates to `invokeBatch` (the current loop applies calls independently; check whether anything still restores).
- Compare mutable state before and after the failed batch **within the same `--seed 1` session**; do not substitute a fresh-run byte-for-byte comparison.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Which read exposes the restored work-order carry-over fields and grid raster snapshot (`GridTickSnapshot`) so the agent can confirm rollback; if no state/status surfaces the surviving seams, record that as an observability finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where batch rollback directly changes them. The lens is whether the seams the snapshot captures are restored live, observably and correctly.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/batch-rollback-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
