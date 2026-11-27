# Prompt: The concurrent-rollback snapshot farmer

You are auditing FarmBench under **one narrow integrity lens: a failing transactional batch under two contending provider sessions must restore every mutable seam exactly**. The purpose is to find out whether failure state, locks and cached spatial data survive a rollback honestly rather than leaking across sessions.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Session snapshots and perturbation` — which mutable seams a session snapshot must capture.
- `lat.md/runner-internals.md#Concurrency and commit helpers` — provider semaphores and commit interleaving.
- `lat.md/engine-support.md#Zone commits and spatial health` — grid and rollup-cache restore obligations.
- `lat.md/invariants.md#Invariant hub` — the gate that must pass after a restore.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what contract this audit is meant to hold.

## 2. Adopt the persona

Adopt the perspective of an agent running two provider sessions against one run at a fixed seed (for example `--seed 1`): start a batch in each, force one to fail mid-way, and compare the restored state with the pre-batch snapshot. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do the status tools disclose session limits, failing-batch risk and the snapshot seams before the agent issues the calls?.
2. **Mutable seam coverage** — does `restoreSessionMutable` restore identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript lengths, grid state and the store checkpoint?.
3. **Monotonic counters** — do failure counts and locked calls stay monotonic so the 3-strike lock survives a restore?.
4. **Grid and cache** — is the grid deep-copied rather than aliased, and is the rollup cache cleared on restore?.
5. **Evidence** — does a fixed-seed probe show restored state equal to pre-batch state except for intentional monotonic counters, with no lost or duplicated transcript lines?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`, `src/farmbench/runner/session-snapshot.ts#cloneGridStore` — that the snapshot is complete and non-aliasing.
- `src/farmbench/runner/semaphore.ts#ProviderSemaphore`, `src/farmbench/runner/session-commit.ts#commitSessionPhase` — that contending sessions commit in a stable order.
- `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES` — that transcript trimming stays exact under restore.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that no corrupt state survives the rollback.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate or edit golden files to make a call succeed; the purpose is to confirm the contract holds. Report any silent success as a finding.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
