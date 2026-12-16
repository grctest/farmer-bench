# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year with a sell/re-buy pivot show no collisions, or are recycled ids recorded at settlement?

## What works

- Field and machine ids are provably monotonically allocated above references, so the headline sell/re-buy pivot for those entities is safe.
- Everything is deterministic, so a pivot harness can reproduce and assert id-set deltas exactly.

## What is broken or missing

- No committed pivot probe exists; the recycling risk for length-derived families (Stage 4) is unmeasured. The hub cannot see it even if it occurs (Stage 7).
- A full-year pivot probe was not executed here.

## Evidence

- Source-verified allocators; committed-artifact test specifications do not include a pivot id-set assertion.
