# Gate 3 — Progressive and bounded (apple)

Verdict: **Pass (source-derived; not re-probed).**

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1456-1505`) composes, in order:
- age term `0.25 + age / (bearingAge × 1.5)`;
- unpruned `×0.85`;
- overload `×(1 − min(0.25, (load − 65) × 0.005))`;
- frost injury `×(1 − min(0.5, injuryPct/100))`;
- disease health factor from `blockStandHealth01`;
- biennial `×(1 − 0.18)` only when the last non-advisory score exceeds the mean and ≥2 history entries;
- a seeded 0.97–1.0 noise term.

The result is clamped to the published 0.6–1.2 band and rounded to three decimals (1504). Grade thresholds are 0.85/0.7 (US No.1 / No.2 / sample) with grade factors 1/0.85/0.65 (`harvestBlock:1017-1024`). No arbitrary reset exists; skipped years are excluded from the biennial mean (`yieldHistory.filter(advisory/skipped)`, 1487-1489).

Evidence: source-verified.
