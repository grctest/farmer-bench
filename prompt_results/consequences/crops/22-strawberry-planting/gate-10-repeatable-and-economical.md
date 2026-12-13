# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | First-year and second-season harvest; establish/remove cycles |
| Handler | `perennialBlockFactor`, `harvestBlock`, `removeBlock` |
| Second season terminal state | Yes; bears at age 1 and again in later years, history bounded |
| Support cost vs viability | Establishment 600,000¢/ac; gross at bearing ≈ 14,000 lb × 110¢ = 1,540,000¢/ac before quality and the 50% provisional haircut |
| Guard paths | Not bearing before establishment day, already harvested, duplicate lot, refused grade, lien, flower unit |
| Harness faults | None found |
| Economical weakness | Thin costs 18,000¢/ac with no factor gain at target load (ST-01); disease never accrues (ST-03); the haircut is a flat register tolerance rather than a calibrated band (ST-05) |
| Exact source symbol | `PERENNIAL_PROFILES.strawberry`, `fastBearingProvisionalHaircutPct` |
| Evidence class | source-verified |
