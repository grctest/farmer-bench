# Step 1 — Concurrency inventory

Evidence: **[SRC]**.

- **Provider semaphore**: `src/farmbench/runner/semaphore.ts#ProviderSemaphore:19` — bounded, abort-aware; `acquire():60` returns an idempotent release token (`:93-101`), aborted queued acquires are spliced (`:69`, `:107`), and `wake()` grants the oldest waiter (`:83-89`). No shared mutable state escapes the token.
- **Session creation**: `src/farmbench/runner/dispatcher.ts#createSession:369-389` — now clones `run`/`state` before defaulting (`:379-388`); the prior cross-session mutation is gone.
- **Commit boundary**: `src/farmbench/runner/session-commit.ts#commitSessionPhase`, `#snapshotSessionGrid:28-43`, `Math.max` checkpoint merge (`:68-70`), transcript trim (`:111-112`).
- **Spatial pool**: `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync`, `#nightCloseShardedInline`; fallback `kernels.ts#referenceNightClose:60`.
- **Hash arbiter**: `src/farmbench/core/canonical.ts#canonicalHash:37`; `stateHash` uses `canonicalHashCached` (`facade.ts:398-399`), safe now that sessions clone.

Conclusion: the lock coverage gap reported previously is closed; no new shared-seam leak found. [SRC]
