# Gate 3 — Progressive and bounded (cherry)

Verdict: **Pass (source-derived; not re-probed).**

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1456-1505`) composes:
- age term `0.25 + age/(5 × 1.5)`;
- unpruned `×0.85`;
- overload `×(1 − min(0.25, (load − 68) × 0.005))`;
- frost injury `×(1 − min(0.5, injuryPct/100))`;
- disease health factor;
- biennial `×(1 − 0.1)` only when the last non-advisory score exceeds the mean (≥2 entries);
- seeded 0.97–1.0 noise.

Clamped to 0.6–1.2, rounded to three decimals (1504). Grade thresholds 0.85/0.7 with factors 1/0.85/0.65 (`harvestBlock:1017-1024`). Skipped years excluded from the biennial mean (1487-1489).

Evidence: source-verified.
