# Verification — value-added + direct-marketing farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs and root README/CHANGELOG.
- **historical** — prior audit folders, not used as authority.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no test/check chain, CLI, dispatcher or live model.

## Symbol existence check (section 4)

All cited symbols exist: `PROCESSING_LINES` (`engine/value-added-processing.ts:44`), `buildProcessingLine` (`:502`), `processValueAddedBatch` (`:578`), `advanceProcessingNight` (`:824`, called by `engine/labor-system.ts:691`), `finishedGoodSaleGate` (`:417`), `valueAddedToolEntries` (`tools/registry/value-added-processing.ts:18`), `buildPostharvestLine` (`engine/postharvest.ts:320`), `processHarvestLot` (`:397`), `consumeInventoryQuantity` (`engine/storage-logistics.ts:481`), `cropAnimalExpansionToolEntries` (`tools/registry/crop-animal-expansion.ts:63`), `marketsToolEntries` (`tools/registry.ts`), `marketChannelsToolEntries` (`tools/registry.ts`), `specialtyMarketToolEntries` (`tools/registry/markets-specialty.ts:396`), `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), `finishedGoodPriceCentsPerKg` (`engine/value-added-processing.ts:195`), `settleDueCollections` (`engine/marketing-contracts.ts:310`, Night caller at `:944`), `signForwardContract` (`:398`), `FORWARD_PREMIUM_BPS = 450` (`:129`), `identityPreservedSettlementCents` (`engine/specialty-contracts.ts:323`, caller `markets-specialty.ts:1380`), `cleanoutComplete` (`:247`), `refugeComplianceMet` (`:378`), `directCapacityRemaining` (`engine/direct-channels.ts:115`, callers `market-channels.ts:715,882,1066`), `finishedGoodSaleBlock` (`engine/food-safety.ts:342`), `traceabilityComplete` (`:310`), `recordChainAudit` (`engine/chain-audit.ts:115`, caller `value-added-processing.ts:751`), `assertValueAddedState` (`engine/state/invariants-extra.ts:863`, caller `invariants.ts:133`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`). No cited symbol was stale or absent.

## Source-derived facts

- `PROCESSING_LINES` prices (cheese 8500, butter 9500, canning/etc.) are an engine register; the product catalog contains no `processed_*` rows, so `finishedGoodPriceCentsPerKg` derives from the engine profile.
- `advanceProcessingNight` is called by the owner-only Night pass at `engine/labor-system.ts:691`; the spoilage haircut is guarded by `!batch.spoiled` and posts a balanced `losses`/`inventory` entry.
- Spoiled-lot rejection exists in `tools/registry/markets.ts:145-148` and `tools/registry/market-channels.ts:661-664`, but NOT in `tools/registry/markets-specialty.ts` — source-verified parity gap F10-01.
- `finishedGoodSaleGate` checks only traceability and withdrawal; `engine/market-system.ts:1180` and `markets-specialty.ts:995` call it with no separate spoilage check.
- `record_isolation` now has a live writer (`tools/registry/markets-specialty.ts:726`), so the prior "IP isolation no writer" finding is stale/fixed.
- `get_value_added_status` discloses engine prices and expected revenue; `valueAddedAlerts` fires only after spoilage.

## Limits

No dispatcher path was executed and no fixed-seed 365-day season was run. Source reasoning establishes the sale-gate parity defect and the live processing/settlement wiring, but cannot prove a sale settles or that a two-cycle operation pays back.
