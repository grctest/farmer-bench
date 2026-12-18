# Stage 12 — Resale, auction and NAV

**Stage verdict: Partially functional** (auction/resale/NAV read one condition truth and post once; the used acquisition mints an undervalued NAV basis — FC-USED-NAV).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `resaleValueAtCondition` prices from persisted condition | source-verified | `machinery.ts#resaleValueAtCondition` (506) = full-condition basis × condition; hours/age are the separate `realisticResaleValueCents` (580) authority (documented split, not a defect) |
| `auctionRealisedGrossCents` applies fees, depreciation floor and noise | source-verified | `machinery.ts#auctionRealisedGrossCents` (1954): book × condition × hours × age-floor × seeded noise; `#auctionHammerWithReserve` (2033); `auctionSettlement` applies 3% commission + flat 15,000c transport |
| Private sale, auction and relist consume the same condition truth | source-verified | `tools/registry/machinery.ts#sell_machine` (1460) quotes `machineSaleQuoteCents`/`realisticResaleValueCents`; `machinery-auction.ts#auctionToolEntries` list/settle/relist pass `bookCents = fullConditionValueCents(machine)`; relist posts the 7,500c fee once |
| `postLedgerEntry` posts cash and inventory once | source-verified | `ledger.ts#postLedgerEntry` balanced entries + once-key; `sellMachine` removes the asset with `cashAlreadyPosted` so no double cash |
| `computeNav` counts either asset or proceeds, never both | source-verified | `scoring.ts:780–783` sums `machine.resaleValueCents` only for machines still in `state.machinery.machines`; a sale removes the machine, so proceeds appear via cash only |
| Used NAV basis is materially below cash paid | source-verified arithmetic | stage 2 arithmetic (184,875c vs 450,000c) |

## Complete trace

- **Public tool/action and exact schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_machinery_status` (resale quotes/cost basis), `get_nav_breakdown`.
- **Registration and availability predicate.** Auction tools are provider-admitted machinery tools; a leased machine is barred from sale/auction by the lease-expiry/repossession gate (`machineCapabilityVerdict` and `repossessExpiredLeases`).
- **Handler → engine mutation.** `sell_machine` computes the sale quote from `realisticResaleValueCents`, applies `auctionSettlement` (commission/transport), posts a balanced cash/equipment/income-or-loss ledger entry, closes any open listing, removes the machine; auction settle only succeeds when `auctionHammerWithReserve.reserveMet`; failed reserve marks `not_sold` and stamps `relistCostCents`.
- **Scheduler/Night caller.** No scheduler caller for sale; Night repossesses expired leases and publishes resale/depreciation views; scoring reads persisted state at run end.
- **Persisted state and invariants.** `state.machinery.machines`, `finance.cashCents`, `ledger`, `programsState.applications` listing markers; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` shows `conditionAtResaleCents` and resale quote; `get_nav_breakdown` reconciles the machinery bucket; auction failure/relist emit specific codes.
- **Ledger/NAV settlement.** One balanced posting per sale; NAV counts the asset while owned and cash proceeds after sale, never both.
- **Exact source symbols.** `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionHammerWithReserve`, `#USED_MACHINE_SALE_HAIRCUT_PCT`; `tools/registry/machinery.ts#sell_machine`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `scoring.ts:780–783`; `engine/transaction-friction.ts#appraisalResaleCents`.

## Resolved since prior audit

- The "stale Critical-absence premise" is **resolved** (single, correctly scoped catalog entry); the prior FC-USED-NAV finding is **still open** and re-derived from current `realisticResaleValueCents` arithmetic.

## Finding in this stage

- **FC-USED-NAV** (Medium): see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
