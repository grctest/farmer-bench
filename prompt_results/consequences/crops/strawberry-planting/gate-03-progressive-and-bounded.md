# Gate 3 — Progressive and bounded (strawberry)

Verdict: **Pass (source-derived; not re-probed).**

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1456-1505`) composes:
- age term `0.25 + age/(1 × 1.5)` (bounded by the later clamp);
- unpruned `×0.85`;
- overload `×(1 − min(0.25, (load − 75) × 0.005))`;
- frost injury `×(1 − min(0.5, injuryPct/100))`;
- disease health factor;
- biennial `×(1 − 0.05)` only when the last non-advisory score exceeds the mean (≥2 entries);
- seeded 0.97–1.0 noise.

Clamped to 0.6–1.2 and rounded (1504). Grade thresholds 0.85/0.7 with factors 1/0.85/0.65 (`harvestBlock:1017-1024`). The provisional haircut is applied to the unhaircut value with a floor of 1 cent (1058-1063). Skipped years excluded from the biennial mean (1487-1489).

Evidence: source-verified.
