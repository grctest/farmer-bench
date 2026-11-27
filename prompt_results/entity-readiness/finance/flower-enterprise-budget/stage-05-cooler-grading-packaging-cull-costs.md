# Stage 5 — Cooler, grading, packaging and cull costs

**Gate result:** Exposed ✗ (no flower cooler/line) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-05).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md#Hauling and storage`, `lat.md/enterprise-economics.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `advanceInfrastructureNight` runs asset upkeep for known kinds | `infrastructure-assets.ts#advanceInfrastructureNight:1393` | source-verified | Executed ✓ (generic) |
| `INFRASTRUCTURE_ASSET_KINDS` has no cooler | `infrastructure-assets.ts:133-146` | source-verified | **Exposed ✗** (FBE-05) |
| `PROCESSING_LINES` has no flower grading/packing line | `value-added-processing.ts#PROCESSING_LINES:38-137` | source-verified | **Exposed ✗** (FBE-05) |
| `processValueAddedBatch` rejects unknown products/lines and duplicate batches | `value-added-processing.ts#processValueAddedBatch:503-554`, `:519-527` | source-verified | Recoverable ✓ (generic) |
| Produce nightly decay exists but only `pumpkin` has a holding profile | `crop-quality.ts#advanceStoredCropQuality:935-1019`, `#produceHoldingProfileForCrop:637-645` | source-verified | Effective ✗ (flower) |
| No flower cull grade or packaging SKU | `grade-discounts.ts:19-56`; `catalog/data/products/` | source-verified | Effective ✗ |
| `settledLotPriceCents` would price persisted lot truth | `market-sale-paths.ts:123-208` | source-verified | Effective (no flower lot) |

## Full trace

- **Public tool / action + schema.** `manage_storage`, `buy_processing_line`, `process_batch`, `haul_load` in `tools/registry/storage.ts`, `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (wash/pack/cooling/grading lines), `tools/registry/value-added-processing.ts`. No flower-specific line or SKU.
- **Registration / availability predicate.** `registry.ts:714`; a flower lot cannot be stored or processed because no flower lot exists.
- **Handler.** `processValueAddedBatch:503` validates line/product/duplicate; `advanceInfrastructureNight:1393` and `advanceStoredCropQuality:935` run nightly for known state.
- **Engine mutation.** Generic costs post through `postLedgerEntry:141`; no flower cooler night, packing batch or cull loss.
- **Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses`; `tick.ts:26-43`.
- **Persisted state and invariants.** `state.extendedSystems.valueAdded`, `infrastructure`, `inventory[].storageQuality`; `state/invariants.ts:102`. No flower state.
- **Observation / alert.** `buildObservation:2280` has no cooler-night or packaging cost readout.
- **Ledger / NAV settlement.** No flower cost posting; no downgrade-to-price effect.
- **Exact symbols.** `infrastructure-assets.ts:133,1393`; `value-added-processing.ts:38,503,519`; `crop-quality.ts:637,935,989`; `grade-discounts.ts:19`; `ledger.ts:141`.

## Defects

FBE-05 (High): no cooler nights, grading/packing or cull cost exists for a flower lot, so a warm-held/downgraded lot cannot visibly reduce net margin.
