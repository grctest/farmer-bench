# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Repeated seasons; first-year harvest |
| Handler | `perennialBlockFactor`, `fastBearingProvisionalHaircutPct` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Age `0.25 + age/(bearingAge × 1.5)` (bearing 1 → 0.917 at age 1); ×0.85 missed prune; overload `1 − min(0.25, (load − 75) × 0.005)`; injury `1 − min(0.5, injury/100)`; disease health; biennial `1 − 0.05` after above-mean; ±3% noise; value × (1 − haircut/100) |
| Clamps | Factor 0.6..1.2; haircut clamped 0..99 by `fastBearingProvisionalHaircutPct`; load/injury 0..100; history 4 |
| Integer quantities | Pounds/cents rounded; grade 0.85/0.7 |
| Persisted before/after | Unhaircut value V → lot `valueCents = max(1, round(V × (1 − h/100)))` with `provisionalUnhaircutValueCents = V` |
| Exact source symbol | `perennialBlockFactor`, `fastBearingProvisionalHaircutPct` |
| Evidence class | source-verified |
