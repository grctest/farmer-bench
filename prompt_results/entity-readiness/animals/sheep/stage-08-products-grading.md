# Stage 8 - Products and quality grading: wool and lamb

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Prices | `lamb` 180c/lb; `wool` 113c/lb; `manure` 2c/kg (`src/farmbench/catalog/data/products/livestock.json`) | source-verified |
| Wool clip | `WOOL_KG_PER_HEAD = 3.5` (`src/farmbench/engine/animal-enterprises.ts`); one clip per year guarded by `woolLastShearYearIndex === clock.yearIndex` | source-verified |
| Wool grade | `#woolGradeForHerd` -> `fleeceConditionGrade(herd, ordinal, false)` from persisted fleece/health state (A/B/C), never a caller label | source-verified |
| Lamb grade | `#processorDeliveryAcceptance` derives acceptance from persisted herd truth | source-verified |
| Sale gate | `livestockSaleGate` before shipment; caller price keys ignored | source-verified |

## Findings

None new. A second shear in the same year yields nothing, and an unshorn/struck fleece grades lower through the persisted condition path.
