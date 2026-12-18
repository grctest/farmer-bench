# Stage 10: Resale, auction and NAV

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe. Auction/settlement/NAV wiring is complete; the used-unit acquisition basis is the open economic finding.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` |
| Reachable | PASS | leased kit barred from auction; reserve/failed-sale/relist paths visible |
| Executed | PASS | seeded gross, reserve check, commission/transport settlement, once-keyed relist fee |
| Effective | PARTIAL | condition/hours/age/noise are real; used acquisition basis writes down NAV ~59% |
| Observable and recoverable | PASS | auction mark and reserve basis disclosed; `not_sold` → `relist_machine_auction` |
| Settled and durable | PASS | `sell_machine`/auction post once; year rollover keeps book/resale; invariants at tick |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `sell_machine` (`machinery.ts#machineryToolEntries`, order 45); `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`machinery-auction.ts#auctionToolEntries`, orders 45.5–45.7); `get_nav_breakdown`.
- **Registration / availability.** Separate registries assembled into one `TOOL_REGISTRY`; leased machines refused at list/settle/relist (`machinery-auction.ts`, lines 50, 432).
- **Engine math.** `resaleValueAtCondition` = full-condition basis × condition / 100 (`machinery.ts`, lines 506–518). `realisticResaleValueCents` = condition once, then `appraisalResaleCents` wear `min(0.6, hours/5000)` + age `min(0.4, age×0.05)` and haircut `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`transaction-friction.ts#appraisalResaleCents`, lines 122–137). Auction: `auctionRealisedGrossCents` = book × condition × `1/(1+hours/4000)` × `max(0.4, 1 - ageYears×0.04)` × (1 + ±10% seeded noise on `machinery.auction` stream) (machinery.ts, lines 1954–2010); `auctionSettlement` subtracts 3% commission and 15,000¢ transport, floors net at 0 (lines 2106–2123); failed reserve posts the 7,500¢ relist fee once at settlement and relisting never charges it again (`machinery-auction.ts`, lines 234–286, 390–505). `bookCents` passed to auction is the stable `fullConditionValueCents` basis (`machinery-labor.md#Acquisition and auctions`).
- **Mutation / settlement.** Auction settlement posts balanced cash/asset/income entries and removes the machine once; `sell_machine` uses `machineSaleQuoteCents` with `machineBookValueCents` for gain/loss; `withDryerDisposed`-style once-only removal pattern is mirrored for machines. Ledger once-keys prevent double posting across a tick/year boundary.
- **NAV / scoring.** `computeNav` sums `machine.resaleValueCents` (lines 780–784) and `receivables` at par (line 811); forced liquidation applies machinery haircut 0.75 (`scoring.ts`, lines 1050–1063); terminal NAV uses holding for completed outcomes. Lease return removes the machine via `repossessExpiredLeases`, so no NAV asset or auction proceeds remain.
- **Observation / invariants.** Auction mark and book value published via status (`machineBookValueCents`, purchase-cost-capped); `assertStateInvariants` reconciles ledger cash and machine seams.
- **Exact symbols / evidence.** `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_RELIST_COST_CENTS`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `machinery-auction.ts#auctionToolEntries`, `scoring.ts#computeNav`. **Source-verified.**

## Entity-specific checks

- 3% commission, 15,000¢ transport, 4%/yr age depreciation with 0.4 floor, ±10% noise, 7,500¢ failed-sale relist — all match the prompt's expected values.
- Resale is computed from real condition and hours; no caller price is accepted.
- Used purchase basis (`fullConditionValueCents = 6,500,000`, `resaleValueCents ≈ 1,413,750` for 3,412,500¢ paid) is the open finding `PL16-USED-BASIS`.

## Findings

- `PL16-USED-BASIS` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
