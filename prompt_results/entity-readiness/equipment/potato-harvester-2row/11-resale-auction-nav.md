# 11. Resale, auction and NAV

## Scope

Condition-priced resale, auction fees/noise/relist, private sale, ledger settlement and the single-count NAV.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Resale priced from persisted condition | `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts` 493) = `fullConditionValueCents × condition / 100`; `realisticResaleValueCents` (569) adds wear/age/haircut | source-verified | Pass |
| Shared appraisal basis | `appraisalResaleCents` (`transaction-friction.ts` 122): wear `min(0.6, hours/5000)`, aging `min(0.4, years×0.05)`, then `(1 − haircutPct)` (0.25) | source-verified | Pass |
| Auction gross + noise ±10 % | `auctionRealisedGrossCents` (`machinery.ts` 2058) `AUCTION_MARKET_NOISE_PCT = 0.1` on `machinery.auction` RNG stream | source-verified | Pass |
| 3 % commission + 15,000¢ transport | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000` (1895/1898), applied by `auctionSettlementNetCents` (`machinery.ts` ~2220) | source-verified | Pass |
| Relist fee 7,500¢ | `AUCTION_RELIST_COST_CENTS = 7_500` (1904); `machinery-auction.ts` line 367 | source-verified | Pass |
| 4 %/yr depreciation with 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` / `AUCTION_MIN_AGE_FACTOR = 0.4` remain exported but the live auction uses the shared appraisal (5 %/yr aging capped 0.4) | source-verified | Legacy literal — no live caller (HARV-06) |
| Private sale consumes the same condition truth | `sell_machine` → `machineSaleQuoteCents` → `realisticResaleValueCents(machine, machine.condition)`; leased units barred | source-verified | Pass |
| Auction and private sale share condition/ledger | `sellMachine` (`equipment-acquisition.ts` ~100) removes the asset and credits cash; `detachSoldMachine` clears bindings | source-verified | Pass |
| Settlement posted once | `postLedgerEntry` (`ledger.ts` 150) with once-keyed guards; `ignoredArgs` echoes caller price keys | source-verified | Pass |
| Scores asset **or** proceeds, never both | `scoreFarmRun` (`scoring.ts` 862) sums `machine.resaleValueCents` over remaining machines; a sold machine is removed from `state.machinery.machines` | source-verified | Pass |
| Used purchase NAV consistency | `buy_machine` stamps a used machine's resale via `realisticResaleValueCents` (≈1,479,000) while paying 3,570,000 | source-verified | **Fail** — immediate write-down (HARV-04) |

## End-to-end trace

- **Public tool/action**: `sell_machine` (`action: 'sell_machine'`), `list_machine_auction`, `settle_machine_auction` / `relist_machine_auction` (`machinery-auction.ts`), `get_nav_breakdown`.
- **Schema**: `sell_machine` takes `machineId`; auction tools take `machineId` and optional `reservePriceCents` (caller price keys are echoed in `ignoredArgs`).
- **Handler → engine**: `sell_machine` computes the quote with `machineSaleQuoteCents`, refuses a leased unit, posts cash and calls `sellMachine`; auction settlement calls `auctionRealisedGrossCents` then `auctionSettlementNetCents`.
- **Scheduler/Night caller**: auction listing expiry / settlement on the tick clock.
- **Persisted state**: `state.machinery.machines[]` (removed on sale), `state.ledger`, `finance.cashCents`, `state.auctions`.
- **Observation/alert**: `get_machinery_status` resale/auction quote; `get_nav_breakdown` machinery row.
- **Ledger/NAV**: cash/asset posting; machinery NAV = resale sum; sold asset removed.
- **Invariants**: `assertStateInvariants` prevents negative cash / stray references.

## Verdict

**Partially functional**. Condition-priced resale, auction fees, noise, relist, private sale and single-count NAV all work. The one material issue is the used-purchase resale write-down (HARV-04); the 4 %/yr pond literal in the prompt is legacy documentation drift (HARV-06).
