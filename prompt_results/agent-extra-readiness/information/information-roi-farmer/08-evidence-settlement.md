# Stage 8 — Evidence and settlement

Question: does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

## What works

- The whole loop is deterministic, so a paid-vs-unpaid A/B on one seed is reproducible: same state, same purchases, same decisions, same hashes.
- Every purchase leaves ledger evidence and every delivered read leaves state, so the A/B can be assembled from archives.

## What is broken or missing

- No committed A/B exists. The reference-year lens set prices 120 seams and none is an information purchase, and no golden attempt runs paid-vs-unpaid (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- No dispatcher A/B was executed in this audit; with pure deterministic helpers and no test target for the pairing, none was indispensable.

## Evidence

- Source-verified determinism; committed-artifact lens registry.
