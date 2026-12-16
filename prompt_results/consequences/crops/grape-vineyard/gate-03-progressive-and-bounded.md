# Gate 3 — Progressive and bounded (grape)

Verdict: **Pass (source-derived; not re-probed).**

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1456-1505`) composes:
- age term `0.25 + age/(3 × 1.5)`;
- unpruned `×0.85`;
- overload `×(1 − min(0.25, (load − 70) × 0.005))`;
- frost injury `×(1 − min(0.5, injuryPct/100))`;
- disease health factor;
- biennial `×(1 − 0.07)` only when the last non-advisory score exceeds the mean (≥2 entries);
- seeded 0.97–1.0 noise.

Clamped to 0.6–1.2 and rounded to three decimals (1504). Training-system yield factors (`TRAINING_SYSTEM_FACTORS`, 242-252: pergola 1.15, spur_pruned 0.96, etc.) multiply at harvest (`harvestBlock:1005-1007`). Grade thresholds 0.85/0.7 (1017-1024). Skipped years are excluded from the biennial mean (1487-1489).

Evidence: source-verified.
