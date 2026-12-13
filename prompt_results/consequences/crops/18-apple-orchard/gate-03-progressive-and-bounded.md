# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Repeated seasons of prune/thin/harvest |
| Handler | `perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Multiplicative factor: age term `0.25 + age/(bearingAge × 1.5)`; ×0.85 for a missed prune season; overload penalty `1 − min(0.25, (load − target) × 0.005)`; winter-injury penalty up to 0.5; disease health factor; biennial `1 − biennialStrength` after an above-mean year; ±3% seeded noise |
| Clamps | Final factor clamped 0.6..1.2 and rounded to 3 dp; injury 0..100; load 0..100; history max 4 |
| Integer quantities | Fruit pounds rounded; value cents rounded; grade thresholds at 0.85/0.7 |
| Persisted before/after | Full care at bearing: ~0.917 age term × noise; missed prune: ×0.85; 50% injury: ×0.5 further |
| Exact source symbol | `perennialBlockFactor`, `boundedYieldHistory` |
| Evidence class | source-verified |

Effects are progressive (age, injury, biennial) and bounded by explicit clamps; no arbitrary reset exists except the paid prune that clears injury.
