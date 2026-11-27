# Stage 7 — Low-price direct sale and margin comparison (minimum-input flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `sell_direct`/`sell_product` with `settledLotPriceCents` and `directPremiumPct`; compare margin against a high-input baseline under the same seed, verify caller-price rejection, standing/capacity gates, and one-time cash posting.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214` | source-verified | Sale tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`channel` admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Channel validated (`UNKNOWN_CHANNEL`). |
| Handler | `src/farmbench/tools/registry/market-channels.ts:320-588` | source-verified | Lot/channel/quantity gates. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123`; `src/farmbench/engine/direct-channels.ts#directPremiumPct:24`, `#directSalePriceCents:33`, `#directCapacityRemaining:47`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Engine price, capacity, one-time consumption. |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310` | source-verified | Receivables due settlement. |
| Persisted state / invariants | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:128`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Standing and unique-id enforcement. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | `get_market_standing` visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Cash/receivable posting. |
| Channel catalog | `src/farmbench/catalog/data/markets/markets.json#channels:3-115` | source-verified | `direct_local`/`direct_csa`/`food_hub` list oilseed `sunflower`, not flowers. |

## Positive path

Caller-price rejection and one-time posting are real: `settledLotPriceCents:123` ignores caller marks and prices from the graded quote and booked lot value (`market-sale-paths.ts:120-122,184-189`), `directPremiumPct:24`/`directCapacityRemaining:47` apply channel premium and capacity, `buyerStandingBlock:128` gates the buyer, and `consumeInventoryQuantity:481` consumes inventory once. For a supported crop, a low-price direct sale settles real cash.

## Negative / guard path

No flower lot or florist/farm-stand channel exists (`markets.json:3-115`), so the low-price flower sale cannot occur and no low-vs-high-input flower margin can be compared under seed 1. `sell_product` for a crop product redirects to `sell_spot`/`settle_elevator` (`tool-catalog.md:29`), which are grain paths. The committed baseline (committed-artifact, `README.md:3`) is a whole-farm driver, not a flower high-input comparator. Source-only analysis proves absence, not runtime success.

## Findings

- **MF-05 (Critical):** add a florist/farm-stand channel accepting flower lots at `src/farmbench/catalog/data/markets/markets.json#channels:3` and `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92`.
- **MF-08 (High):** no low-input-vs-high-input flower margin reference — add a sanctioned seed-1 paired driver; see [findings-and-fixes.md](findings-and-fixes.md).
