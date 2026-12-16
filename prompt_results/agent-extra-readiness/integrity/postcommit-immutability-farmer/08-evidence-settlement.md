# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show committed rows immutable, or is post-commit mutation silently accepted or only logged?

## What works

- Post-commit mutation is neither accepted nor merely logged: the commit path throws on a content change, and the read path throws on a digest mismatch.
- `persistScoredRun` seals the store, manifest and archive together, giving an external root to compare against.

## What is broken or missing

- No committed tamper-probe artifact demonstrates the rejection end to end, and no runtime probe was possible here because the Bun runtime is not installed in this environment. The evidence is source-verified plus the test specifications.

## Evidence

- Source-verified; committed test specifications (`lat.md/tests/unit-catalog.md` persistence suites).
