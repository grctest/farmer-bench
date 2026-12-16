# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show state unaffected by catalog edits, or can a held reference silently mutate stored runs?

## What works

- The chain (frozen catalog + hash binding + identity/value guard at every boundary + JSON persistence) makes a silent mutation of a stored run by a catalog edit structurally impossible: a restored run either matches the catalog hash or is refused.
- The guard failure is loud (TypeError / INVARIANT_VIOLATION), never a notice.

## What is broken or missing

- No committed probe records the catalog-edit experiment end to end, and no runtime probe was possible here (Bun absent).

## Evidence

- Source-verified; committed-artifact test specifications under `lat.md/tests/`.
