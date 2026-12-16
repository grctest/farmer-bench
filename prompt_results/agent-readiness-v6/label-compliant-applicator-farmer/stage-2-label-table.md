# Stage 2 — Label table

**Verdict: partially functional.** Every real catalog crop-protection SKU has a label, but the table mixes units and carries no policy or crop id into the public check.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_crop_protection_label` publishes labels, stage ladder, REI modes | source-verified |
| Reachable | pass | unknown `productId` → `UNKNOWN_ID` | source-verified |
| Executed | pass | `protectionProductLabel` derives `ProductLabel` from `ProtectionLabel` | source-verified |
| Effective | partial | rate, crop, stage, buffer, pollinator, REI, plant-back and resistance data exist; `maxRateLPerAcre` is copied into `maxRateLbPerAcre` (LA-4) | source-verified |
| Observable | pass | both raw and derived labels are returned | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tool: `get_crop_protection_label` (`w3-read-tools.ts:220-265`).
- Engine table: `CROP_PROTECTION_LABELS` (`application-constraints.ts:695`), `CROP_PROTECTION_LABELS_BY_CROP` (770), `labeledProtectionProductsForCrop` (784), `CROP_STAGE_LADDER` (794).
- Handler: `protectionProductLabel` (`application-constraints.ts:804`).
- Catalog coverage: the products catalog has five real crop-protection SKUs (`fungicide-blight`, `fungicide-generic`, `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`) and all five have labels; `crop-protection-calibration` appears only in the product manifest, not as a product row.
- Catalog notes cannot override engine rules: the engine reads only `CROP_PROTECTION_LABELS`, never catalog descriptions.

## Notes

- LA-4: `ProtectionLabel.maxRateLPerAcre` (L/ac) is assigned to `ProductLabel.maxRateLbPerAcre` (documented lb/ac), and `rate_l_ac` is passed as `rateLbPerAcre`. No lb-priced crop-protection product exists today, so the numbers compare correctly, but the type contract is false and a future lb/ac product would be compared against an L/ac ceiling.
- `reiHours` is hard-coded to 12 in `protectionProductLabel`, so per-product REI data in `ProtectionLabel` does not exist; the "REI" the table publishes is uniform.
