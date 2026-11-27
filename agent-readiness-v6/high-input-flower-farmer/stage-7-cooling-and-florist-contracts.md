# Stage 7 — Cooling and florist contracts (high-input premium flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; committed-artifact note.

**Scope:** `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`, `settleDueCollections`; standing, delivery windows, IP/identity gates, caller-price rejection, receivables, and one-time inventory/cash posting.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92`; `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries:368`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214` | source-verified | Sale/contract tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `contract_id`/`lot_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Contract id/document validation. |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts:368` (`sign`/`file`/`settle` cases) | source-verified | Contract lifecycle live for supported programs. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123`; `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents:322`, `#cleanoutComplete:246`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Engine price, IP gate, receivables, one-time consumption. |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:310` | source-verified | Due collections settle. |
| Persisted state / invariants | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:128`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Standing and contract status bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280`; `get_market_standing` | source-verified | Delivery windows visible for supported contracts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Cash/receivable posting reconciled. |
| Channel/program catalog | `src/farmbench/catalog/data/markets/markets.json#channels:3-115` | source-verified | No florist channel; no flower contract program. |

## Positive path

Contract and sale plumbing is real: `settledLotPriceCents:123` rejects caller marks (`market-sale-paths.ts:120-122,184-189`), `identityPreservedSettlementCents:322` and `cleanoutComplete:246` enforce identity/cleanout, `buyerStandingBlock:128` gates the buyer, `settleDueCollections:310` posts receivables, and `consumeInventoryQuantity:481` consumes inventory once — at every accepted outlet.

## Negative / guard path

No florist contract program or channel exists: `specialtyMarketToolEntries:368` supports only the shipped specialty programs, and `markets.json#channels:3-115` has no florist entry. With no flower lot (Stages 2/6), there is nothing to cool, pledge, or settle. `sell_direct` cannot route a flower bunch, and the committed baseline is a whole-farm driver (committed-artifact, `README.md:3`), not a florist-contract payback reference.

## Findings

- **HF-05 (Critical):** add a florist contract program and channel at `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries:368` and `src/farmbench/catalog/data/markets/markets.json#channels:3`, with standing/delivery-window gates.
- **HF-07 (Medium):** no flower delivery-window or standing observation published.
