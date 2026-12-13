# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Repeated prune/thin/harvest seasons |
| Handler | `perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Age term `0.25 + age/(bearingAge × 1.5)` (bearing 3); ×0.85 missed prune; overload `1 − min(0.25, (load − 70) × 0.005)`; winter injury `1 − min(0.5, injury/100)`; disease health factor; biennial `1 − 0.07` after an above-mean year; ±3% seeded noise |
| Clamps | Factor 0.6..1.2, 3 dp; injury/load 0..100; history max 4 |
| Integer quantities | Pounds and cents rounded; grade at 0.85/0.7 |
| Persisted before/after | Full care at bearing ≈ (0.25 + 3/4.5) = 0.917 × noise; missed prune ×0.85 |
| Exact source symbol | `perennialBlockFactor` |
| Evidence class | source-verified |
