# Stage 1 — Bin truth

Verifies spread moisture is derived from resident lots and the incoming lot, not a caller-supplied moisture.

| Claim | Evidence | Class |
|---|---|---|
| Bin tool exposed | `tools/registry/storage.ts` bin handler calls `binMixingDecision` at `:1775` | source-verified |
| Spread from resident lots | `engine/storage-logistics.ts#binMixingDecision:743-770` iterates `residentMoisturesPct`, clamps and returns `BIN_MOISTURE_SPREAD` above limit | source-verified |
| Caller moisture is the incoming lot's persisted value | `storage.ts:1775` passes `lot.moisturePct` and resident-lot moistures from inventory | source-verified |
| Spoilage priced from same spread | `#binMixingSpoilageShare:776`, `#binSpoilageLossBu:804` (capped at 0.25 share) | source-verified |
| NAV single-writer | `lat.md/invariants.md` requires unique lot ids and reconciles inventory with NAV | committed-artifact |

**Trace:** `store_grain` → resident lots → `binMixingDecision` → accept/refuse → Night `binSpoilageLossBu` → lot quantity/value.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **bin truth**, the current source is fully functional at the source-wiring level: `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
