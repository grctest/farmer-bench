# Stage 8 - Products and quality grading

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Products | `products/livestock.json`: `beef-calf` 150,000c/head, `cull-cow` 140,000c/head, `manure` 2c/kg | source-verified |
| Species mapping | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` maps `beef-calf`/`cull-cow` to `beef_cow_calf` | source-verified |
| Grade from truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` derives acceptance from persisted herd truth (not caller labels) | source-verified (beef-specific branch not line-verified) |
| Gate | `livestockSaleGate` runs before shipment; withdrawal blocks | source-verified |
| No override | caller price keys ignored on catalog sales | source-verified |

## Findings

### BC-F06 - Pre-sale calf grade remains unproven (Medium)

The prompt records C-F4 (no pre-sale calf grade) as open. Current source has `processorDeliveryAcceptance`, but I could not verify a beef-calf-specific grade path in this session (repeated I/O errors on `livestock-processing.ts` sections, and no runtime probe). Until traced, a calf's grade cannot be claimed; only the sale gate and catalog price are established.

- Fix (if absent): add a persisted calf grade (weight x EPD frame x health) consumed by `sell_product` for `beef-calf`.
- Positive regression: a 250 kg healthy calf sells above a 120 kg sick calf.
- Negative regression: a caller-supplied grade argument cannot change settlement.
