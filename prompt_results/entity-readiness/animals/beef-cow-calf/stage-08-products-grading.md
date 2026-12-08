# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed; verdict raised from Partially functional after BC-F06 was invalidated).

| Gate | Evidence | Class |
|---|---|---|
| Products | `products/livestock.json`: `beef-calf` 150,000c/head, `cull-cow` 140,000c/head, `manure` 2c/kg | source-verified |
| Species mapping | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` maps `beef-calf`/`cull-cow` to `beef_cow_calf` | source-verified |
| Grade from truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` derives acceptance from persisted herd truth (not caller labels); grade carried from `calfCullGrade` (`:1041-1059`) via `calfPreSaleQuote` (`:1061-1099`) | source-verified |
| Gate | `livestockSaleGate` runs before shipment; withdrawal blocks | source-verified |
| No override | caller price keys ignored on catalog sales | source-verified |

## Findings

### BC-F06 - Pre-sale calf grade remains unproven (Medium -> invalidated)

The prompt records C-F4 (no pre-sale calf grade) as open. Current source has `processorDeliveryAcceptance`, but I could not verify a beef-calf-specific grade path in this session (repeated I/O errors on `livestock-processing.ts` sections, and no runtime probe). Until traced, a calf's grade cannot be claimed; only the sale gate and catalog price are established.

**Enhancement pass - invalidated.** The grade path is present and live: `calfCullGrade` derives A/B/C from persisted weight, condition, welfare and marbling EPD (`livestock-processing.ts:1041-1059`), `calfPreSaleQuote` prices it with `gradeMultiplier` (`:1061-1099`), and the sale outlet computes it at `tools/livestock/registry-livestock-depth.ts:630` and applies `gradeMultiplier(deliveryGrade)` at `:762`. Quote tools expose it too (`tools/registry/quotes.ts:489`, `tools/registry/foundation.ts:663`). The earlier failure was an I/O limit, not a source gap.

- Fix: none.
- Positive regression: a 250 kg healthy calf sells above a 120 kg sick calf (the demerit order in `calfCullGrade`).
- Negative regression: a caller-supplied grade argument cannot change settlement (`carcassGrade` is outlet-supplied; `processorDeliveryAcceptance` ignores caller grade args).
