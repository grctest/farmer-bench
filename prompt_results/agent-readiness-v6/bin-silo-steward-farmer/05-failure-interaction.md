# Stage 5 — Failure interaction

Tools: `inspect_infrastructure_asset` (infrastructure.ts:205-240, M/A/E, requires seed), `repair_infrastructure_asset` (:245-359), `get_infrastructure_status` (:359), `get_bin_safety_status` (:449). Engine: infrastructure-assets.ts#failedStorageSpoilageFactor:1172, drying.ts binEntryAllowed / bin-entry.ts#assertBinEntryState:361 (called in invariants.ts:205).

| Element | Evidence (source-verified) |
|---|---|
| Inspect | Seeded roll via inspectInfrastructureAsset; failed→INSPECTION_DEFECT code with asset payload, else OK; unknown id→UNKNOWN_ID; missing seed→VALIDATION_ERROR (non-destructive) |
| Repair (cash path) | Asset must exist; if not failed and condition≥100 → PRECONDITION_FAILED NO_REPAIR_NEEDED (:321-327) — prevents duplicate charge; cash ≥ asset.repairCostCents else INSUFFICIENT_CASH (:328-334); repairInfrastructureAsset restores condition 100, posts recorded cost once |
| Repair (construct path) | With complete construct work order bound to asset → applyInfrastructureConstruction, costCents 0, NO_CONSTRUCT_REMAINING guard (:260-320) — no second cash charge |
| Night failure | advanceInfrastructureNight rolls failures (lat land-water.md Drainage); failed grain_bin/silo assets raise Night shrink: failedStorageSpoilageFactor scoped by structure.infrastructureAssetId ?? structureId, kinds grain_bin/silo/flower_cooler, factor min(2, 1+step) (:1172-1194); Night multiplies prepMultiplier by it (market-system.ts:518-520) |
| Sale-side | Fresh store_grain refuses failed structure (STRUCTURE_FAILED); move path does not (Stage 3 finding); storage pest gate refuses contaminated lots at sale/haul (lat crop-operations.md storage pests) |
| Persisted | extendedSystems.infrastructure.assets[] {failed, conditionPct, repairCostCents}; invariants assertInfrastructureState + assertBinEntryState |
| Observation | get_infrastructure_status names failed assets + repair enabling tool; Night notices kind-specific (lat) |
| Ledger/NAV | Repair cost once; spoilage via quantity/value shrink (storage ledger), not a separate fine |
| file:symbol | infrastructure.ts inspect/repair entries; infrastructure-assets.ts#failedStorageSpoilageFactor/#advanceInfrastructureNight; bin-entry.ts#assertBinEntryState |
| Evidence | source-verified |
| **Gate verdict** | **Pass (source)** except move-path failed-bin bypass counted in Stage 3 H-42-1 |
