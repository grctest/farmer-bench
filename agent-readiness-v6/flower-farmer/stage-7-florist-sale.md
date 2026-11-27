# Stage 7 — Florist sale (flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; committed-artifact note.

**Scope:** `sell_direct` and `sell_product` with `get_market_channels`/`get_market_standing`; channel acceptance, standing and capacity, caller-price rejection through `settledLotPriceCents`, buyer standing, cash versus receivable posting, and one-time inventory consumption.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92` (`sell_direct`), `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214` (`sell_product`), `get_market_channels`/`get_market_standing` in same group | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`channel` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_CHANNEL` for unknown channel (`market-channels.ts:346-347`). |
| Handler | `src/farmbench/tools/registry/market-channels.ts:320-588` (`sell_direct` channel/lot/quantity gates) | source-verified | Channel and lot validated before settlement. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123`; `src/farmbench/engine/direct-channels.ts#directCapacityRemaining:47`, `#directSalePriceCents:33`, `#directStandingDelta:79`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Engine price, capacity, standing, one-time consumption. |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310` | source-verified | Receivables settle at due date. |
| Persisted state / invariants | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:128`; `src/farmbench/engine/food-safety.ts#traceabilityComplete:310`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Standing, withdrawal, unique ids enforced. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280`; `get_market_standing` | source-verified | Capacity/standing visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Cash vs receivable posting reconciled. |
| Channel catalog | `src/farmbench/catalog/data/markets/markets.json#channels:3-115`; `src/farmbench/engine/direct-channels.ts#directPremiumPct:24` | source-verified | Only `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub`; **no florist**. |

## Positive path

Sale plumbing is real and caller-price-safe: `settledLotPriceCents:123` derives price from the graded market quote and booked lot value, explicitly refusing to let a sale caller mint money (`market-sale-paths.ts:120-122,184-189`); `directCapacityRemaining:47` and `directStandingDelta:79` gate volume and standing; `buyerStandingBlock:128` and `traceabilityComplete:310` enforce buyer and food-safety gates; `consumeInventoryQuantity:481` consumes inventory once; and `settleDueCollections:310` posts receivables. `sell_product` for a crop product returns a validation rejection with `redirect: ['sell_spot','settle_elevator']` (`tool-catalog.md:29`), avoiding an opaque `NOT_FOUND`.

## Negative / guard path

There is no florist-facing outlet. The channel catalog contains only elevator/coop/direct-local/direct-CSA/food-hub entries (`markets.json:3-115`), and the direct channels' `crop_ids` lists contain `sunflower` as an oilseed but no flower id (`markets.json:54-114`). No channel accepts a flower lot, so `sell_direct` cannot route a bunch lot and `get_market_standing` has no florist buyer. Because Stages 4–6 cannot mint a flower lot, there is no lot to consume, no cash or receivable to post, and no grade table to price it. The committed scripted-year baseline is a whole-farm driver (`README.md:3`, committed-artifact), not a flower margin; it does not establish florist-sale success for this persona.

## Findings

- **FF-04 (Critical):** add a `florist` direct channel with a flower crop id and lot gate at `src/farmbench/catalog/data/markets/markets.json#channels:3` and `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92`.
- **FF-02 (Critical):** without a stem/bunch unit, no lot can be priced per bunch in `settledLotPriceCents:123`.
