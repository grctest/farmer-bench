# Stage 8 — Resale and NAV (`skid_loader_blade`)

**Stage verdict:** Fully functional. The attachment is a separate machine record with its own basis, sale settles once, all settling sale outlets enforce the lien gate, and NAV sums it separately from the loader. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` prices from engine quote, 3% commission + transport | `tools/registry/machinery.ts#sell_machine:1467-1600`; `engine/machinery.ts#auctionSettlement:1711-1733`, `#machineSaleQuoteCents:1511-1516` | source-verified | Effective | Pass |
| Lien gate on direct sale | `tools/registry/machinery.ts:1493-1507`; `engine/lender.ts#lienSaleGuard:650+` | source-verified | Effective | Pass |
| Auction list / settle / relist enforce lien + fees | `tools/registry/machinery-auction.ts:28,114,338` (`lienSaleGuard` at :164, :388; `AUCTION_RELIST_COST_CENTS:1435`) | source-verified | Effective | Pass |
| Settlement posts once (gain/loss, cash/equipment) | `tools/registry/machinery.ts:1526-1577`; `engine/equipment-acquisition.ts#sellMachine:83-104` | source-verified | Settled | Pass — second sale returns `UNKNOWN_MACHINE` |
| Separate NAV bucket per machine | `engine/scoring.ts#computeDetailedNav:546-548`, `:633-689` | source-verified | Settled | Pass |

## Full trace

- **Public tool / schema:** `sell_machine` (`phase M/A/E`, schema admits `machineId`), `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Availability:** no predicate; `LEASED_MACHINE` rejects leased kit, `MACHINE_IN_USE` rejects bound machines.
- **Handler / mutation:** gross from `machineSaleQuoteCents` (condition once, hours/age, 25% haircut), `auctionSettlement` nets commission/transport, balanced ledger entries, `sellMachine` filters the machine by `machineId`.
- **Scheduler/Night:** auction expiry/settlement lives in `advanceFinancialLifecycles` / finance Night; no separate attachment path.
- **State / invariants / ledger / NAV:** `state.machinery.machines` removal, `state.ledger`, `finance.cashCents` recomputed; `assertLedgerBalanced`; NAV machinery bucket sums each remaining machine's `resaleValueCents`.
- **Observation:** `get_machinery_status` discloses `saleQuoteCents`, `bookValueCents`, `conditionAtResaleCents`, `estimatedAgeYears`.
- **Source-derived arithmetic (not runtime):** new-buy gross resale 135,000¢, net after auction 115,950¢; used-mint resale 19,575¢, net after auction 3,988¢; lease 12 months 57,600¢. See stage 10; no profitability claim.

## Finding references

- none for this stage.
