# Stage 3 — Drying authority

Verifies drying charges fuel/time once and writes a bounded moisture reduction from persisted state.

| Claim | Evidence | Class |
|---|---|---|
| Dry tool exposed | `tools/registry/storage.ts:700-838` uses `dryGrainLot` for full and partial-capacity dries | source-verified |
| Bounded moisture + dry-matter conservation | `engine/drying.ts#dryGrainLot:436-490` calls `#estimateDrying:132`, sets `moisturePct` to target and recomputes quantity/value | source-verified |
| Grade rewritten from persisted lot | `:476-482` calls `grainGradeAfterDrying(lot.grade, target, …)` | source-verified |
| Fuel single authority | `dryerFuelGallonsPerBuPerPoint` / calibrated band reported at `storage.ts:825` | source-verified |
| Second pass cannot double-charge | `estimateDrying:145-178` returns zero cost, zero fuel and zero hours when `moisturePct <= targetMoisturePct` | source-verified |
| Ledger effect once | `dryingFeePaidCents` accumulates only when a real reduction occurs (`dryGrainLot:465-470`) | source-verified |

**Trace:** `dry_grain` → `dryGrainLot` → lot moisture/grade/quantity + `dryingFeePaidCents` → cash/fuel debit.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **drying authority**, the current source is partially functional: `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
