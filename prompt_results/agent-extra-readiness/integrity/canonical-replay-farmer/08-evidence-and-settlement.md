# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed 365-day year should show bit-identical replay and manifest verification; verification must not be cosmetic.

**Source-verified settlement summary.**
- Canonical hashing is a single strict implementation (`core/canonical.ts:11-181`) and the facade delegates (`facade.ts:397-399` → `canonicalHashCached` → `canonicalHash`).
- Persisted state/opening hashes use the same canonical bytes (`snapshot-storage.ts:72-73`, `run-store.ts:862-869`), and read-side re-verification fails closed (`snapshot-storage.ts:328-350`).
- Replay frames are deterministically ordered by tick/seq/id (`replay-cursor.ts:225-242`); live CLI caller `cli/commands/timeline.ts:78`.
- Manifest write/verify binds runId, state hash, catalog hash and provenance (`run-manifest.ts:52-120`); live CLI verification also asserts invariants (`cli/commands/verify-run.ts:28`).
- Publication gates and nightly harness recompute hashes from evidence rather than trusting flags (`lat.md/validity.md`, `validity/nightly-harness.ts:188,206`).

**What works (source-verified).** Hashing, manifest sealing and replay ordering are live and deterministic; verification is not cosmetic on the shipped CLI path. The "matching hash accepted without checking invariants" seam exists only in the standalone helper.

**What is broken/missing for an agent.**
1. No dispatcher tool exposes canonical hash or replay frame hash, so the persona cannot verify bit-identity in-session (Stages 1, 4).
2. `verifyRunManifest` omits domain validity (Stage 7) for public/external callers.
3. Two hash domains (version-prefixed canonicalHash vs bare persisted sha256) lack a shared comparison helper (Stage 3).
4. **Probe blocker:** `bun` unavailable; no double run, manifest verification run, or `bun test` execution is claimed.

**Settlement verdict.** Core guarantees are live in source; observability and the helper-level validity gap remain. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
