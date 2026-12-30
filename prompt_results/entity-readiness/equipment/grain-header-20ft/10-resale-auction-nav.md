# 10. Resale, auction and NAV

## Scope

Condition-priced resale and auction, source-truth fees, once-only ledger and
NAV posting, worn vs maintained price, removal from inventory, scoring.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Starting resale 800000¢ is condition-derived | `scenario.ts#buildStartingState` recomputes resale; `resaleValueAtCondition` (`machinery.ts:493`) reads `fullConditionValueCents` | source-verified | pass |
| Direct sale priced from state | `sell_machine` (`registry/machinery.ts:1503`) uses `machineSaleQuoteCents` (`machinery.ts:1982`), ignores caller price keys and echoes `ignoredArgs` | source-verified | pass |
| Auction priced from state | `machineryAuctionQuoteFor` (`machinery-auction.ts`) calls `auctionRealisedGrossCents` (`machinery.ts:2058`); seeded noise; capped at persisted NAV mark + noise band | source-verified | pass |
| Auction fees from source truth | `settle_machine_auction` uses `auctionSettlement` (commission) and `dealerQuote` for reserve/failed fee; no caller price | source-verified | pass |
| Ledger posts once | `sellMachine` (`equipment-acquisition.ts`) / `settle_machine_auction` post through `postLedgerEntry`; listing state prevents re-settle (`AUCTION_CLOSED`, `NEEDS_RELIST`) | source-verified | pass |
| Worn/grounded header fetches less | `auctionRealisedGrossCents` and `appraisalResaleCents` multiply by condition; `resaleValueCents` falls with condition | source-verified | pass |
| Sale removes header from fleet | `sellMachine` filters `machines` and `detachSoldMachine` clears references; second sale returns `UNKNOWN_MACHINE` | source-verified | pass |
| `scoreFarmRun` counts disposal | `scoring.ts` NAV sum uses `machine.resaleValueCents`; sold machine absent from fleet | source-verified | pass |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-01 | committed-artifact | expectation only |

## Full trace

- **Exposed tools:** `sell_machine` (order 45), `list_machine_auction`
  (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7),
  `get_machinery_status`, `get_balance_sheet`.
- **Handler:** `machinery.ts` sell; `machinery-auction.ts` list/settle/relist.
- **Engine mutation:** `sellMachine` removes the record and credits cash;
  auction settlement pays gross minus commission/transport and removes the
  machine on sale; failed reserve posts the once fee.
- **Persisted state:** `machineAuctions` listing status/reserve,
  `resaleValueCents`, `fullConditionValueCents`, `acquisitionYearIndex/Day`.
- **Observation/alert:** `get_machinery_status` publishes `saleQuoteCents`,
  `conditionAtResaleCents`, `estimatedAgeYears`, `navMark`.
- **Ledger/NAV:** `postLedgerEntry` cash/deferred receivable and `equipment`
  disposal; `scoreFarmRun` reads remaining resale values.
- **Evidence class:** source-verified.

## Stage verdict

**Fully functional (source-verified).** Pricing authority, once-only posting,
removal and scoring are wired and caller-price-proof.
