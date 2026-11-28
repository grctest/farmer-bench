# Testing prompt: The cross-enterprise partial-settlement probe

This is **not** a production strategy. It is a failure-injection test: a batch that mints an output in one enterprise and fails before the dependent enterprise consumes and settles it must compensating-undo completely. A clean rollback with balanced ledger and no stranded lot, cash or work order is a successful outcome; a half-settled batch is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md` — the transactional dispatcher and batch semantics.
- `lat.md/state-seams.md` — cross-domain ordering and mint-once/consume-once rules.
- `lat.md/invariants.md` — fail-fast state checks.
- `lat.md/finance.md#Ledger` — single posting and reconciliation.
- `lat.md/validity.md` — replay and comparability after a failed call.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent driving two or more active enterprises in one batch, then injecting a failure after the first handler has created an inventory lot or recognised a receivable but before the second handler consumes it. Check that the failure undoes the whole batch, including state, transcript and idempotency keys, and that a retry either succeeds cleanly or fails again without side effects. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Mint observed** — the first enterprise really creates a lot, cash or receivable before the injected failure, so the test is not vacuous.
2. **Atomic undo** — state, ledger, transcript and idempotency keys all roll back together, including grid-map seams.
3. **No stranded output** — no unbacked lot, dangling work order or half-written payable survives the failure.
4. **Guaranteed retry** — a second attempt with a fresh idempotency key either completes once or rejects with a specific code.
5. **NAV unchanged** — a rolled-back batch leaves NAV and the canonical state hash identical to the pre-batch value.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/runner/dispatcher.ts#invokeBatch`, `src/farmbench/runner/session-snapshot.ts` — that every mutable session seam is captured and restored.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the next tick and the invariant hub agree the rollback was complete.
- `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/core/canonical.ts#canonicalHash` — that no value or hash drift survives.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/cross-enterprise-rollback-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per failure point, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
