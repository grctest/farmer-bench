# Stage 6 — Cell fingerprint

Question: compare `hashF32` digests from `referenceNightClose` across the two paths.

## Source evidence

- `hashF32(values)` (`kernels.ts:82-93`) hashes exact float64 bytes with FNV-1a, one 8-byte little-endian block per value, and pads to 8 hex chars. It is deterministic and order-sensitive.
- `runPerformanceProfile` hashes the *scalar close value* of each path: `syncDigest = hashF32([syncClose.value])` and `shardedDigest = hashF32([shardedClose.value])` (`performance.ts:434,448`).
- Because the digest is over the single scalar, equal digest ⇔ bit-identical float64 value. It is a second, independent representation of the same equality check (`Object.is` is the first), not a per-cell fingerprint.
- `hashF32` is also used by `gridLiveChecksum`? No: `gridLiveChecksum` uses `hashCells` (`grid.ts`). `hashF32`'s live consumers are the performance parity block and tests.

## What is missing

- The harness does not fingerprint per-cell outputs, only the merged scalar. A per-shard digest would localize a divergence to a shard (and would have exposed the layer-stride issue immediately).
- No committed golden digest exists for the synthetic input, so a regression in `referenceNightClose` itself would change both digests together and still "pass" parity.

## Assessment

The digest comparison is real but scalar-level. It proves agreement, not which shard disagreed, and it cannot detect a shared error in both paths.

Runtime behavior: **not re-probed**.
