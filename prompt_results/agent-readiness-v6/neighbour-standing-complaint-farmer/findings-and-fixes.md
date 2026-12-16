# Findings and fixes - neighbour-standing complaint farmer

Source-only audit; no runtime probe. The prompt's resolved items NSC-01 and F112-01..03 were not re-reported.

## F112-04 (Low) - Standing recovery cannot carry into a second season

- Claim (source-verified): neighbour standing lives inside one run's `FarmState` and is bounded per neighbour; every attempt starts from the canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), so the stage-5 "second season starts from persisted standing" gate cannot hold across attempts. Within a 365-day run there is a single crop year, so the recovery is visible only in that run's report/archive.
- Effect: the strategy's long-horizon reputation compounding is not observable in the benchmark's season format; it is a scenario-design consequence, not a settlement bug.
- Fix: add an optional opening variant (in `SEED_VARIED_OPENINGS` style) carrying a persisted standing profile, or document the gate as within-run. Code-side: expose standing in the run result record (a bounded field in `src/farmbench/runner/results.ts`) so a next attempt can be seeded by an operator.
- Positive regression: an opening with neighbour standing 30 vs 70 produces different first-sale terms in the same seed.
- Negative regression: the canonical opening remains byte-identical (no hash change).
