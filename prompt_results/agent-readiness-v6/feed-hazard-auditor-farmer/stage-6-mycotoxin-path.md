# Stage 6 — Mycotoxin path

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `get_storage_status` and `manage_storage` trace wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed use and sale-side quality from weather/storage state rather than caller labels?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#preSaleStorageRiskView`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#advanceWetHoldingClocks`; `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Night | `src/farmbench/engine/market-system.ts#createMarketSystem` (storage shrink) and `src/farmbench/engine/agronomy.ts#createAgronomySystem` (stored-quality aging) consume the same persisted lot truth
| Readouts | `observabilityToolEntries` (`storage risk`, `bin prep status`, pest exposure) agree with the aging path
| Caller labels | `moldRisk` from a caller cannot lower the assay-derived risk
| Persisted state | lot moisture/quality, structure condition
| Ledger/NAV | spoil losses reduce inventory value
| Invariant | storage invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
