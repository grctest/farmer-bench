# Stage 3 — Lock metadata

Question: does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

## What works

- **source-verified** after two identical failing calls, the third returns
  `LIMIT_REACHED` with `{ tool, reason, lockedUntilPhase: 'next phase', ...phaseLockRecovery(session) }`
  (dispatcher.ts:1140-1165, repeated for the post-validation path at :1320-1345).
- **source-verified** `phaseLockRecovery` (dispatcher.ts:145-155) walks `advancePhase` to the next
  callable phase and returns `{ clearingPhase, expectedRecoveryTick }`, so the agent gets a phase
  name and a tick.

## Gaps

- `lockedUntilPhase` is the literal string `'next phase'`, not the actual phase; the concrete phase and tick are in sibling fields only. A consumer reading `lockedUntilPhase` alone learns nothing.
- The lock is keyed by `${name}:${canonicalHash({args})}` (failureKey), so the same tool with different arguments is not locked; the observation does not explain this.

## Fix

- Set `lockedUntilPhase: recovery.clearingPhase` and keep `expectedRecoveryTick`; document the per-call-arguments key in the error payload.
