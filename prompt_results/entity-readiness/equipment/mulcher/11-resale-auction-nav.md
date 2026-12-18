# Stage 11: Resale, auction and NAV

**Stage verdict: Partially functional.** Evidence class: **source-verified** (arithmetic over published constants). Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` registered |
| Reachable | PASS | condition/cash/lien gates with codes |
| Executed | PASS | handlers price from engine helpers and post ledger once |
| Effective | PARTIAL | sale price is engine-derived; used NAV at acquisition is 59% below price |
| Observable and recoverable | PASS | quotes, reserve failures, lien-release enabling tool |
| Settled and durable | PASS | NAV counts machine once; cash/inventory post once |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Resale authority:** `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (line 506) = full-condition basis × condition/100; `realisticResaleValueCents` (line 580) applies hours/age depreciation and `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` through `transaction-friction.ts#appraisalResaleCents` (wear = min(0.6, hours/5000), aging = min(0.4, years×0.05), ×0.75); `machineSaleQuoteCents` (line 1905) is the single primary-sale gross.
- **Auction authority:** `auctionRealisedGrossCents` (line 1954) = book × condition/100 × 1/(1+hours/4000) × age factor (4%/yr, floor 0.4) × seeded ±10% noise (`machinery.auction` RNG stream); `auctionSettlement` (line 2106) subtracts `AUCTION_COMMISSION_RATE=0.03` and `AUCTION_TRANSPORT_CENTS=15000`; `AUCTION_RELIST_COST_CENTS=7500`; `auctionMeetsReserve`/`auctionHammerWithReserve` gate settlement. Each helper has live callers in `machinery-auction.ts#auctionToolEntries` and the resale tool (not a combined wrapper).
- **Private sale/auction/relist:** all consume persisted `condition`, `engineHours`, `resaleValueCents` and `fullConditionValueCents`; no buyer-supplied price honoured (caller price keys echoed as ignored); one `postLedgerEntry`; inventory removes the machine once. A pledged unit is refused until lien release (lender gate).
- **NAV:** `src/farmbench/engine/scoring.ts` NAV machinery bucket = sum of `machine.resaleValueCents` (lines 780–781); a sold machine leaves inventory and proceeds post to cash — never both. Forced-liquidation haircuts applied at the terminal basis; `scoreFarmRun` uses the same NAV components at opening and termination.
- **Used NAV arithmetic (MULCHER-M-02):** basis = 1,200,000¢ × 58/100 = 696,000¢; wear = 2000/5000 = 0.4; `machineAgeYears(2000)=2` → aging = 0.1; afterWear = 696,000 × 0.5 = 348,000¢; haircut ×0.75 = **261,000¢**. Paid 630,000¢ → ≈41% of price booked as NAV, a ≈59% immediate NAV drop. Source-verified arithmetic; intentional in code but not explained in the buy-time result.
- **Evidence class:** source-verified / committed-artifact.

## Entity-specific checks

- `resaleValueAtCondition`/`auctionRealisedGrossCents` consume persisted condition, hours and fees; helpers are separately wired.
- Private sale, auction and relist share the same condition truth and post cash/inventory once.
- `scoreFarmRun` counts either the asset or proceeds, never both.

## Findings

- **MULCHER-M-02 (Medium, open):** used purchase mints NAV far below its price. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
