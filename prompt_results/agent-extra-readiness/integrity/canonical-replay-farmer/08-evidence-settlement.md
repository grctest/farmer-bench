# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show bit-identical replay and manifest verification, or is verification cosmetic?

## What works

- Verification is not cosmetic: it recomputes the canonical hash, re-runs the invariant hub, checks catalog/run identity and provenance, and the archive root is independently rebuilt.
- The golden canary provides committed evidence of bit-identical replay over its window, and the nightly harness provides day-granularity double-run determinism evidence.

## What is broken or missing

- No committed artifact covers a full-year byte-for-byte re-run of a scored season, and no runtime probe was possible here (Bun absent). The evidence is deterministic-by-construction plus the canary.

## Evidence

- Committed-artifact: `tests/golden/canary-hashes.ts`; `lat.md/testing.md#Golden runs`. Source-verified: hashing and verification paths.
