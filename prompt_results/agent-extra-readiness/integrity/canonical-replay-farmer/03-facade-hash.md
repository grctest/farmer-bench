# Stage 3 — Facade hash

Does `stateHash` delegate to canonical hashing with no divergent path?

**What works (`source-verified`).** `src/farmbench/engine/facade.ts#stateHash` (`:398-399`) returns `canonicalHashCached(state)`; `canonicalHashCached` (`canonical.ts:53-57`) feeds `canonicalStringifyCached` through the same version-prefixed domain as `canonicalHash`, so the digest is byte-identical. `facade.ts#snapshot` (`:385-393`) carries `stateHash` for scored snapshots.

**What is broken/missing (`source-verified`).** `canonicalStringifyCached` uses an identity-keyed `WeakMap` (`canonical.ts:16-27`) whose correctness relies on callers never mutating a cached object in place; no enforcement exists. See F4.

**Fix.** Restrict the cache to frozen/internal paths or key it by an explicit structural version. See F4 in `findings-and-fixes.md`.
