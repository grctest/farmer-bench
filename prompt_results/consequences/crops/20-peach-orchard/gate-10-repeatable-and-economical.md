# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Multi-season care/harvest; establish/remove cycles |
| Handler | `perennialBlockFactor`, `harvestBlock`, `removeBlock` |
| Second season terminal state | Yes; bearing from year 3, one harvest record per year, bounded history |
| Support cost vs viability | Establishment 1,500,000¢/ac; gross at bearing ≈ 15,000 lb × 50¢ = 750,000¢/ac before quality; juvenile within 365 days |
| Guard paths | Not bearing, already harvested, duplicate lot, refused grade, lien, flower unit |
| Harness faults | None found |
| Economical weakness | Thin costs 30,000¢/ac with no factor gain at target load (PE-01); disease never accrues (PE-03) |
| Exact source symbol | `PERENNIAL_PROFILES.peach`, `perennialBlockFactor` |
| Evidence class | source-verified |
