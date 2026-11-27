# 5. Phase commit — settle exactly once at each boundary

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/phase-advance.ts:98-159` — `advanceSessionPhase` calls `endPhase` and `commitSessionPhase` once per completed phase.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` owns transcript slicing and watermarks (`lat.md/runner-internals.md#Concurrency and commit helpers`).
- `phase-advance.ts:134-146` — budget diagnostics attach exactly once on the final budget tick.

## What works

- A single commit per phase is the live path; idempotency envelopes prevent duplicate replay of a call.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

