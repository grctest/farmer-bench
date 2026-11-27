# Step 4 — Equivalence proof (baseline and protocol)

No optimizations were applied, so there is no "after" measurement. This document records the **before** anchors and the exact protocol to run after implementation. Nothing here is a claimed runtime result beyond the listed probes.

## Baseline anchors (runtime-probed, seed 1)

| Anchor | Value | Source |
|---|---|---|
| Synthetic realism checksum | `33.8787` | `bun run bench:tick` |
| Standard tick p50 / p95 | `3.163ms / 22.702ms` | `bun run bench:tick` |
| Realism tick p50 / p95 | `0.358ms / 0.953ms` | `bun run bench:tick` |
| Catalog hash | `e0adb84bb32dc1f57befb5b8f3fab48050a645abd7e6265e7db1f59852978a02` | `bun run catalog` |
| API manifest fingerprint | `f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b` (1,008 exports) | in-memory regeneration vs checked-in file |
| Reference year | "verified (3 seeds, 1 fields, 12 scenarios)" | `bun run reference:check` |

Source-verified correctness invariants to re-check:

- `core/canonical.ts#encode`: keys sorted with `compareCodeUnits` (line 146 + 166-168); `-0` normalized to `0` (line 85); no non-finite numbers, no cycles, no symbol/accessor keys.
- `core/canonical.ts#compareCodeUnits`: UTF-16 comparison, never `localeCompare` (lines 171-181).
- `engine/tick.ts#CANONICAL_SYSTEM_ORDER`: fixed 16-slot order; `assertSameSystemSet` rejects subsets/extras (lines 113-127).
- Season attempt seal: `season/manifests.ts#attemptContentHash` / `#sealManifestContentHashes` (runtime probe showed `latencyMs` excluded but `warnings` and `archivePath` included — see the evidence-chain audit).

## Protocol to run after any optimization

1. `bun run bench:tick` — standard p95 must stay ≤ baseline × 1.1; realism p95 ≤ 500 ms; checksum must remain `33.8787`.
2. `bun run check` (once the unrelated file-size/cycle blockers clear), plus `bun run api:check`, `bun run catalog`, `bun run reference:check`.
3. Golden + determinism tests: `bun test tests/golden tests/unit/parallel-determinism.test.ts tests/unit/parallel-rollup-cache.test.ts tests/unit/zz-todo-v3-contracts.test.ts` (`zz-todo-v3-contracts.test.ts:1057-1066` asserts `canonicalStringifyCached`/`canonicalHashCached` stay byte-identical to the uncached versions).
4. Two fixed-seed runs (`--seed 1`) before and after; compare `snapshot().stateHash`, dated occurrences, and `archiveSeal` byte-for-byte.

## Caveat on determinism tests

`lat.md/testing.md#Determinism and parallelism` and `parallel-determinism.test.ts#H determinism across worker counts` compare `checksumScalar` (6-dp rounding), not raw floats. A runtime probe in the concurrency audit found raw `nightCloseParallel` values at 2/4/8 workers differ from the sync reference by ~1e-16 while 6-dp values agree. Treat 6-dp parity as the published contract; do not claim raw bit-identity across worker counts ≥2 unless a raw comparison test is added.
