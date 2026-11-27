# 05 — Restore

## Question
Does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## Documented intent
Docs: restore makes failure counts/locks monotonic and clears the roll-up cache.

## Source-verified trace
`session-snapshot.ts#restoreSessionMutable`:102-160 restores scalar counters (106-115), merges failure counts and locked calls monotonically (122-134), resets `idempotency` (135), truncates transcript (136-140), clears/rebuilds `gridWorld.store` (141-144), clears `rollupCache.entries` (147), restores reflection/tool cache (148-149), nulls `snapshotCache` (150), truncates persistence (151-159).

## Runtime probe
Runtime-probed (`--seed 1`): after the failed batch, session state hash equaled the pre-batch hash and `finance.debtCents` returned 5000→0.

## Verdict
**WORKS** for captured seams. Note failure counts/locks are intentionally monotonic, so a failed batch can still leave a session-level 3-strike lock.

## Finding and fix
Document the monotonic-lock side effect in the agent-facing error model.

**Fix:**
