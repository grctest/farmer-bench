# Stage 6 — Value-added sales (flower value-added)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `sell_direct` and `sell_product` for `processed_*` lots, with `finishedGoodSaleGate`, `finishedGoodPriceCentsPerKg`, `traceabilityComplete`, and `finishedGoodSaleBlock`; verify all outlets reject spoiled or untraceable goods and ignore caller prices.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92` (`sell_direct`); `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214` (`sell_product`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`channel` admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Channel/lot validation. |
| Handler | `src/farmbench/tools/registry/market-channels.ts:320-588`; `src/farmbench/tools/registry/markets.ts:214` | source-verified | Sale gates applied per outlet. |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:342`, `#finishedGoodPriceCentsPerKg:145`, `#gradedLotSaleGate:257`; `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock:342`, `#traceabilityComplete:310`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Spoilage/withdrawal/traceability gates; engine price. |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310` | source-verified | Receivables settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Bounded lots; unique ids. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | `get_market_standing` visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Cash/crop-sales posting. |

## Positive path

Sale gates are real and caller-price-safe: `finishedGoodSaleGate:342` and `finishedGoodSaleBlock:342` reject spoiled/untraceable goods, `finishedGoodPriceCentsPerKg:145` reads the engine register by `processed_*` kind (caller prices ignored), `traceabilityComplete:310` enforces lineage, and `settledLotPriceCents:123` refuses caller marks (`market-sale-paths.ts:120-122,184-189`). Every accepted outlet enforces the same gates.

## Negative / guard path

`finishedGoodPriceCentsPerKg:145` returns `undefined` unless the product id starts with `processed_` and the suffix is a known processing kind (`PROCESSING_LINES:38`). Since no bouquet/wreath/dried kind exists, no flower finished good can be priced or sold. `sell_product` for a crop product redirects to grain outlets (`tool-catalog.md:29`). The generic sale loop is sound but cannot name a flower finished good.

## Findings

- **FV-04 (Critical):** add flower finished-good prices to `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:145` keyed by the new line kinds; see [findings-and-fixes.md](findings-and-fixes.md).
