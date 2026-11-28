# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show bit-identical replay and manifest verification?

**What works (`source-verified`).** Canonical hashing is deterministic with a version domain; `stateHash` delegates with no divergent path; replay frames are ordered and read-only; manifests bind runId/state hash/catalog hash/provenance **and now assert domain invariants**; snapshot rows are content-addressed so retries do not duplicate. The prompt's suspected "hash-valid but domain-invalid passes" seam is **fixed** in current source.

**What is broken/missing (`source-verified`).** (a) No agent-facing hash/frame tool (F2); (b) two hash families without a shared comparator (F3, documented but unnormalized); (c) identity-keyed cache relies on caller immutability (F4). Evidence labels: `source-verified` for F2–F4; the deterministic re-run contract is `committed-artifact` via `nightly-harness.ts`; **no `runtime-probed` claim** (`bun` unavailable; Node 26 only).

**Fix.** F2–F4 in `findings-and-fixes.md`; re-run the byte-for-byte probe with `bun` available.
