# Stage 5 — Mutation probe

**Design claim.** The agent attempts to rewrite an already-committed row through any public path and expects rejection.

**Source-verified probe paths.**
- *State-level rewrite via dispatcher tools:* every mutating tool returns a new `FarmState`; `endPhase` (`facade.ts:268`) asserts no catalog references and asserts invariants at night close, then `commitSessionPhase` → `store.commitPhase` → `persistLedgerAndEvents`. If a handler produced a posting with an existing `id` but different content, the conflict branch throws `ledger posting … changed after commit` (`snapshot-storage.ts:199`) / `event … changed after commit` (`:218`) inside the commit transaction, so the phase commit aborts. This is real enforcement, not a logged notice.
- *Posting ids are engine-assigned:* `postLedgerEntry` (`engine/ledger.ts:141-200`) mints `POST-${n}` from `postings.length + 1` (`:191`), so a tool caller cannot choose an existing posting id; it can only cause an id collision via a rollback/reflection that reproduces a different posting at the same sequence number, which the conflict branch catches.
- *Pre-watermark blind spot:* `postingStart` / `eventStart` are `watermarks.*Count` unless the array shrank below the watermark, in which case they reset to 0 (`snapshot-storage.ts:155-160`). Rows at index `< postingStart` are never revisited by the write path. A caller that mutates an already-committed posting *in state* while keeping the same array length escapes the write-side check. The snapshot digest still changes, so `parseSnapshotRow` would flag a tampered `state_json` **if** the attacker cannot recompute `state_hash`; but the separate ledger evidence table would keep the old row, creating a state/evidence divergence.

**What works.** The realistic public-surface mutation (re-post at an existing id) is rejected with a thrown error and rolls back the phase.

**What is broken/missing.** No test or guard covers an in-place rewrite of a sub-watermark row, and there is no public tool to attempt a rewrite of a stored row directly (the store's `writeSnapshot`/`commitPhase` are write APIs, not a "patch row" API). The suspected "silently accepted or only logged" seam is therefore **not source-verified** for the fresh-store path, but remains plausible for legacy rows and pre-watermark mutation.

**Fix.** Verify *all* committed rows on every commit when `schemaVersion >= 10` (use the dedup index, not the watermark slice), and add a unit test that mutates a sub-watermark posting in `state` and asserts the commit throws.

**Evidence class:** source-verified code-path analysis. No runtime probe run (bun unavailable); no dispatcher `--seed 1` invocation claimed.
