# Stage 11 — Resale, auction and NAV

**Stage verdict: Partially functional.** Evidence: source-verified. No runtime probe.

`machineSaleQuoteCents` prices from persisted condition/hours/options via `resaleValueAtCondition` + `appraisalResaleCents`; auction gross applies 3% commission, 15,000¢ transport, 4%/year depreciation floored at 0.4, hours depreciation and ±10% seeded noise; relist costs 7,500¢ once at failed settlement. Private sale, auction and relist consume the same condition truth, post cash once and remove the asset; `scoreFarmRun` sums the remaining machines' `resaleValueCents` (never both asset and proceeds). Partial: the used-purchase NAV mint caveat (LM-USED-NAV).

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery.ts#sell_machine` (45), `tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified | Price-like caller args echoed in `ignoredArgs`; reserve optional. |
| Reachable | Pass | `lienSaleGuard`, `boundMachineIds`, `machine.leased` gate | source-verified | Leased/liened/in-use machines refused with named enabling tools. |
| Executed | Pass | `sell_machine.invoke` (1520–1584); auction settle/relist handlers | source-verified | Balanced ledger once; listing closed; failed fee once. |
| Effective | Pass | `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `auctionSettlement` | source-verified | Condition/hours/options/fees all engine-derived; no caller price. |
| Observable/recoverable | Pass | `NEEDS_RELIST` → `relist_machine_auction`, `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`, `MACHINE_DELIVERED` | source-verified | Codes registered in `tool-codes.ts`. |
| Settled/durable | Pass | `applyEffects` `cash`/`equipment`/gain-loss postings; NAV sum at 780–783 | source-verified | Sale removes the machine; no double count. |
| Repeatable/economical | Partial (economic) | LM-USED-NAV | source-verified | Technical re-sale works; used NAV caveat remains. |

## Complete trace

- **Public tool/action + exact schema.** `sell_machine` (machinery, `sell`, `M/A/E`) with `machineId` and ignored price keys; `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (machinery domain, orders 45.5–45.7); reserve and machineId keys; caller price/transport labels echoed as ignored.
- **Registration and availability.** `machineryToolEntries` spreads `auctionToolEntries` at 1607; duplicate names rejected by `TOOL_BY_NAME`; `auctionToolEntries` descriptions pin the gross-vs-net and relist-fee semantics.
- **Handler.** `sell_machine.invoke`: ignore price labels, find machine, refuse leased (`LEASED_MACHINE`), liened (`SALE_REQUIRES_LIEN_RELEASE`), in-use (`MACHINE_IN_USE`); `grossCents = machineSaleQuoteCents(machine, clock)`, `settlement = auctionSettlement(gross)`, `bookValue = machineBookValueCents(...)`; builds balanced entries (`cash` debit, `equipment` credit, gain/loss), posts via `applyEffects`, `sellMachine(posted, ..., cashAlreadyPosted: true)`, `closeMachineAuctionListings`. Auction: `settle_machine_auction` draws `auctionHammerWithReserve`, posts sale fees or stamps `not_sold` with one 7,500¢ fee (`relistCostCents`), `relist_machine_auction` reopens without charging again (lines 390–504).
- **Engine mutation.** `engine/machinery.ts#AUCTION_COMMISSION_RATE = 0.03` (1820), `#AUCTION_TRANSPORT_CENTS = 15_000` (1823), `#AUCTION_MARKET_NOISE_PCT = 0.1` (1826), `#AUCTION_RELIST_COST_CENTS = 7_500` (1829), `#AUCTION_HOURS_SCALE = 4000` (1832), `#AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (1835), `#AUCTION_MIN_AGE_FACTOR = 0.4` (1837), `#machineAgeYearsAt` (1859–1890), `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (1897), `#machineSaleQuoteCents` (1905–1910), `#machineBookValueCents` (1918–1933), `#auctionRealisedGrossCents` (1954–2010), `#auctionMeetsReserve` (2013–2027), `#auctionHammerWithReserve` (2033+), `#auctionSettlement` (2106+). `transaction-friction.ts#appraisalResaleCents` (122–137).
- **Scheduler/Night caller.** Auction listings settle through tool calls; leased machines repossessed by `repossessExpiredLeases` at Night; sale closes open listings.
- **Persisted state and invariants.** `machine.resaleValueCents`, `fullConditionValueCents`, `condition`, `engineHours`, `leased`, listing `status`/`relistCostCents`; ledger journal; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`; `NEEDS_RELIST` and lien notices with enabling tools.
- **Ledger/NAV settlement.** Sale posted once; `scoring.ts#rawNavSums` machinery = Σ `machine.resaleValueCents` (780–783); cash from sale enters NAV through the cash balance; no machine remains after sale, so no double count.
- **Exact source symbols.** `src/farmbench/tools/registry/machinery.ts#sell_machine` (1458–1606); `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineSaleQuoteCents`, `#resaleValueAtCondition`; `src/farmbench/engine/scoring.ts` (780–783).
- **Evidence class.** source-verified.

## Findings / resolved

- **LM-USED-NAV** (Medium, open) — see `findings-and-fixes.md`.
- No other open finding in this stage.

Back to the [pack index](README.md).
