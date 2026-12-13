# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Multi-season care/harvest; establish/remove cycles |
| Handler | `perennialBlockFactor`, `harvestBlock`, `removeBlock` |
| Second season terminal state | Yes; bearing from year 3, one harvest record per year, bounded history |
| Support cost vs viability | Establishment 2,200,000¢/ac; gross at bearing ≈ 8,000 lb × 80¢ = 640,000¢/ac before quality; juvenile in a 365-day run |
| Guard paths | Not bearing, already harvested, duplicate lot, refused grade, lien, flower-lot unit |
| Harness faults | None found |
| Economical weakness | Thin costs 26,000¢/ac without raising the factor above target-load baseline (GR-01); disease never accrues (GR-03) |
| Exact source symbol | `PERENNIAL_PROFILES.grape`, `perennialBlockFactor` |
| Evidence class | source-verified |
