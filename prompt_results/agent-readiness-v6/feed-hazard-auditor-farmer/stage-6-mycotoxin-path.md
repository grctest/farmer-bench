# Stage 6: Mycotoxin path — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially functional** — storage state drives risk readouts and Night spoilage through live callers; feed-time mold labeling is caller-supplied (F2).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mycotoxin index state-derived | `mycotoxinRiskIndex` `engine/drying.ts:751`; used in readout `:944`, bin-entry `engine/bin-entry.ts:149`, registry `market-channels.ts`/`logistics.ts` | source-verified | pass |
| Sale-side readout | `preSaleStorageRiskView` `drying.ts:985` consumed by `get_storage_status` `observability.ts:315` | source-verified | pass |
| Silo heating from stored moisture/hours | `siloHeatingRisk` `drying.ts` used by `market-system.ts:411` and `observe-views.ts:490-491` with enabling tool | source-verified | pass |
| Wet clocks advance | `advanceWetHoldingClocks` `storage-logistics.ts:405` called by `market-system.ts:302` each phase window | source-verified | pass |
| Failed storage spoilage | `failedStorageSpoilageFactor` `infrastructure-assets.ts:700` used in Night shrink `market-system.ts:388` and `storage.ts:1563` | source-verified | pass |
| Stored-quality aging | `advanceStoredCropQuality` `crop-quality.ts:1005` called by `agronomy.ts:1599` Night pass | source-verified | pass |
| Caller labels cannot override weather state at sale | readouts derive from `lot.moisturePct`/temperature/hours; no caller price/label in `preSaleStorageRiskView` | source-verified | pass |

## Complete trace
- **Tools**: `get_storage_status`, `manage_storage action=dry|aerate|move`, `manage_livestock action=manage_feed_safety action=hold`.
- **Night**: `createMarketSystem` `market-system.ts:198` → wet clocks `:302`, shrink/heating `:362-420`; `createAgronomySystem` `agronomy.ts:775` → stored quality `:1599`.
- **Observation**: `observe-views.ts:433,490-491` surfaces heating + enabling tool.
- **Ledger/NAV**: Night shrink posts `storage` debit once; NAV via `scoreFarmRun`.
