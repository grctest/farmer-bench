# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Repeated seasons |
| Handler | `perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Age `0.25 + age/(bearingAge × 1.5)` (bearing 5); ×0.85 missed prune; overload `1 − min(0.25, (load − 68) × 0.005)`; injury `1 − min(0.5, injury/100)`; disease health; biennial `1 − 0.1` after above-mean; ±3% noise |
| Clamps | 0.6..1.2, 3 dp; load/injury 0..100; history 4 |
| Integer quantities | Pounds/cents rounded; grade 0.85/0.7 |
| Persisted before/after | Full care at bearing 5 ≈ (0.25 + 5/7.5) = 0.917 × noise; missed prune ×0.85 |
| Exact source symbol | `perennialBlockFactor` |
| Evidence class | source-verified |
