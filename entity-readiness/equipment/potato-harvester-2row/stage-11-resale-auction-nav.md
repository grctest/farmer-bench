# Stage 11 — Resale, auction and NAV

**Stage verdict:** Functional (`PH2-013` caveat at acquisition). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition and stable full-condition basis | `engine/machinery.ts#resaleValueAtCondition:266-278`, `#fullConditionValueCents:256-263`, `#realisticResaleValueCents:305-315` | `source-verified` | Effective | Pass |
| Auction gross = book × condition × hours × age (4%/yr, 0.4 floor) × ±10% noise on `machinery.auction` stream | `engine/machinery.ts#auctionRealisedGrossCents:1195-1248`, `#machineAgeYears:1130-1136`, constants `:1112,1121,1123` | `source-verified` | Effective | Pass |
| 3% commission + 15,000¢ transport + 7,500¢ relist, state-derived (no caller fees) | `engine/machinery.ts#auctionSettlement:1300-1319`, `#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_RELIST_COST_CENTS:1115`; `tools/registry/machinery-auction.ts:76-92,365-379` | `source-verified` | Settled | Pass |
| Private sale, auction and relist consume the same condition truth | `tools/registry/machinery.ts#sell_machine:511-633` (`:550-551` quote + `auctionSettlement`); `machinery-auction.ts#list_machine_auction:29-110`, `#settle_machine_auction:115-220`, `#relist_machine_auction:321-428` | `source-verified` | Effective | Pass |
| Cash/inventory/asset posted once; NAV counts asset **or** proceeds, never both | `engine/equipment-acquisition.ts#sellMachine:47-68` (`cashAlreadyPosted`), `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts:461-462` sums remaining machines | `source-verified` | Settled / Durable | Pass |
| Guard: lien, in-use machine, already-listed, closed listing, reserve | `tools/registry/machinery.ts:526-547`; `machinery-auction.ts:44-75,131-147,158-198`; `engine/lender.ts#lienSaleGuard` | `source-verified` | Recoverable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (`machineId`), `list_machine_auction` (`machineId`, `reservePriceCents`/`reserve_price_cents`), `settle_machine_auction` (`listingId`), `relist_machine_auction` (`listingId`, optional reserve). Generated closed schemas; `reservePriceCents` is read via aliases (not in fallback keys, so the alias-normalizer/fallback set should be extended — Low, folded into `PH2-014`).
- **Registration / availability predicate:** `auctionToolEntries` spread at `tools/registry/machinery.ts:634`; one registration each; phase M/A/E; provider-visible.
- **Handler:** `sell_machine` checks lien and work-order binding, derives quote and settlement, posts gain/loss and removes asset; auction handlers list/settle/relist with engine-derived hammer and fee math.
- **Engine mutation:** `state.machinery.machines` removal, `state.machineAuctions` status, `state.finance.cashCents` from ledger.
- **Scheduler / Night caller:** sale is synchronous; no Night mutation; scoring at terminal reads the post-sale state.
- **Persisted state + invariants:** unique ids, non-negative money, machineAuction invariants at `invariants-foundation.ts:553-556`; `assertStateInvariants` at tick boundary.
- **Observation / alert:** `assetSales.machines` slice with `enablingTool:'sell_machine'` (`observe-views.ts:846-856`), auction listing view (`:514-549`).
- **Ledger / NAV settlement:** `cash` debit, `equipment` credit, `other_income`/`equipment_disposal_loss`; NAV counts remaining machines only, so no double count.
- **Callers / rollback / duplicates / units:** all guards return unchanged state or a visible `not_sold` status; integer cents; no runtime probe.

## Finding references

- `PH2-013` — used-unit acquisition NAV basis overstated (Low; stage 2).
- `PH2-014` — helper/schema drift around price/reserve keys (Low; stage 2).
