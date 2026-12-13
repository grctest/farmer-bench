# Gate 10 — Repeatable and economical

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Multi-season care/harvest; establish→remove cycles |
| Handler | `perennialBlockFactor`, `harvestBlock`, `removeBlock` |
| Second season terminal state | Yes: a block bears each year from year 4, harvest records one entry, and history remains bounded. A second season never throws. |
| Support cost vs viability | Establishment 1,800,000¢/ac; apple gross at bearing ≈ 20,000 lb × 45¢ = 900,000¢/ac before quality; within a 365-day run a new block is juvenile and earns nothing, only removal salvage. |
| Guard paths fail safely | Not bearing → `NOT_BEARING`; already harvested → `ALREADY_HARVESTED`; duplicate lot → `DUPLICATE_LOT`; refused grade → `QUALITY_REFUSED`; pledged → `SALE_REQUIRES_LIEN_RELEASE` |
| Harness faults | None found |
| Economical weakness | The annual thin costs 32,000¢/ac but cannot raise the factor above its target-load baseline (AP-01); disease never accrues in life (AP-03) |
| Exact source symbol | `PERENNIAL_PROFILES.apple`, `perennialBlockFactor` |
| Evidence class | source-verified |
