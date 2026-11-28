# Stage 6 — Re-run probe

Running the same fixed seed twice, do hashes/frames/manifests match byte-for-byte?

**What works (`source-verified` / `committed-artifact`).** `src/farmbench/core/canonical.ts#canonicalHash` gives an insertion-order-independent digest; `writeSnapshotImpl` reuses an existing `(run_id, tick, state_hash)` row (`snapshot-storage.ts:77-82`) so reflection retries cannot duplicate frames; `writeRunManifest` seals `canonicalHash(state)` plus catalog/provenance (`run-manifest.ts:53-74`). `src/farmbench/validity/nightly-harness.ts` source-specifies equal terminal hashes for two runs of the same driver seed (`lat.md/validity.md#Nightly harness`, `committed-artifact`).

**What is broken/missing.** The persona cannot perform or observe the byte comparison from inside a season (F2). No `runtime-probed` result: `bun` is unavailable here (Node 26 only).

**Fix.** Expose `stateHash`/`frameHash` through a tool (F2); re-run the fixed-seed probe with `bun` available to upgrade this stage.
