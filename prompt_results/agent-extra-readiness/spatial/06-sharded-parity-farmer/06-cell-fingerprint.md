# Stage 6 — Cell fingerprint

Question: compare `hashF32` digests from `referenceNightClose` across the two paths.

## What works

- **source-verified** `hashF32` hashes exact float64 bytes with FNV-1a, so equal digests mean bit-equal values (modulo a 32-bit collision) and different digests mean a real difference (`kernels.ts:73-84`).
- **source-verified** the harness records `syncDigest` and `shardedDigest` per shard count (`performance.ts:549-563`), so the artifact contains both the pass flag and the digests.

## Gaps

- `hashF32` is 32-bit; a collision is possible though unlikely. The harness also stores the raw double values (`syncValue`, `shardedValue`), so the digest is not the only evidence.
- `verifyNightCloseParity` does not use `hashF32`; it rounds to 6 decimals with `checksumScalar` (`kernels.ts:87-89`), so its `identical` flag can be true for values that differ in the 7th decimal and beyond.

## Fix

- Use `Object.is` (or `hashF32`) in `verifyNightCloseParity` so the two parity helpers agree.
