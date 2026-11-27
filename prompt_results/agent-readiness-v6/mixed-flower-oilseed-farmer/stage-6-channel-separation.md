# Stage 6 — Channel separation (mixed flower + oilseed sunflower)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `sell_direct` for flower bunches versus `sell_product`, `sell_spot`, `sign_specialty_contract` for sunflower; verify `identityPreservedSettlementCents`, `cleanoutComplete`, caller-price rejection through `settledLotPriceCents`, buyer standing, and that each channel rejects the other enterprise's lot.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92`; `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries:368` | source-verified | Sale/contract tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`channel` admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Channel validated (`UNKNOWN_CHANNEL`). |
| Handler | `src/farmbench/tools/registry/market-channels.ts:320-588`; `src/farmbench/tools/registry/markets-specialty.ts:368` | source-verified | Lot/channel/contract gates. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123`; `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents:322`, `#cleanoutComplete:246`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Engine price, IP gate, one-time consumption. |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310` | source-verified | Receivables settle. |
| Persisted state / invariants | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:128`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Standing and id uniqueness. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280`; `get_market_standing` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Cash vs receivable. |
| Channel catalog | `src/farmbench/catalog/data/markets/markets.json#channels:3-115` | source-verified | `sunflower` accepted on all five channels; no flower channel. |

## Positive path

Sunflower sale separation is real: `settledLotPriceCents:123` refuses caller marks (`market-sale-paths.ts:120-122,184-189`), `identityPreservedSettlementCents:322` and `cleanoutComplete:246` enforce IP identity, `buyerStandingBlock:128` gates the buyer, and `consumeInventoryQuantity:481` consumes once. `markets.json:3-115` gives elevator/coop/direct outlets for sunflower.

## Negative / guard path

The two-way rejection test is vacuous: no flower lot can be minted, so no channel can be tested against "the other enterprise's lot." There is no florist channel (`markets.json:3-115`) and no enterprise tag on a lot (`storage-state.ts:39`) that would let a channel distinguish a flower bunch from a sunflower pound lot. A shared path that cannot name either product distinctly is evidence of absence, not proof of separation.

## Findings

- **MS-04 (Critical):** add a flower channel and an enterprise/product gate in `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92` and `src/farmbench/catalog/data/markets/markets.json#channels:3` so each channel rejects the other lot with a specific code.
- **MS-02:** no lot namespace to key that gate on.
