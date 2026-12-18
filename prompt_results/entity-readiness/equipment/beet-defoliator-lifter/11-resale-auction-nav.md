# Stage 11 — Resale, auction and NAV

**Stage verdict: Fully functional (with one economic finding).** Evidence: source-verified arithmetic.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| `resaleValueAtCondition` prices from persisted condition/hours | `machinery.ts#resaleValueAtCondition` (basis × condition/100), `#realisticResaleValueCents` (condition → hours/age depreciation → 0.25 haircut), `#machineSaleQuoteCents` | source-verified |
| Auction 3% + 15,000¢ transport, 4%/yr, 0.4 floor, ±10% noise, 7,500¢ relist | `AUCTION_COMMISSION_RATE=0.03`, `AUCTION_TRANSPORT_CENTS=15_000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04`, `AUCTION_MIN_AGE_FACTOR=0.4`, `AUCTION_MARKET_NOISE_PCT=0.1`, `AUCTION_RELIST_COST_CENTS=7_500`; `#auctionRealisedGrossCents` (1954–2013), `#auctionSettlement` (2106), `machinery-auction.ts` relist path | source-verified |
| Private sale, auction, relist consume same condition truth | `sell_machine` uses `machineSaleQuoteCents` → `auctionSettlement`; `closeMachineAuctionListings` on sale; auction tools read the same `fullConditionValueCents`/condition basis; caller price labels echoed in `ignoredArgs` | source-verified |
| Ledger posts cash and inventory once | `sell_machine` posts `{cash debit proceeds, equipment credit bookValue, gain/loss}` once and `sellMachine(..., {cashAlreadyPosted:true})` removes the asset without a second cash mutation | source-verified |
| `scoreFarmRun` counts asset or proceeds, never both | `scoring.ts#collectRawSums` sums `machine.resaleValueCents` for live machines; sold machines are removed from `state.machinery.machines`, and proceeds appear as cash — no double count | source-verified |

## Used-unit NAV arithmetic (source-verified, not runtime)

`agricultural` used buy: price 4,462,500¢; mint `fullConditionValueCents = 8,500,000`, condition 58, hours 2,000. `resaleValueAtCondition = 4,930,000`; `appraisalResaleCents` wear 0.40, age 0.10 → ×0.50 = 2,465,000; haircut 0.25 → **1,848,750¢** NAV at acquisition (≈41% of price). See BEET-AUD-03.

## Complete loop trace

Exposed: `sell_machine`, auction/relist tools provider-visible. ✅ Reachable: guards `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` with enabling tools; caller prices ignored. ✅ Executed: handler → quote → settlement → ledger → asset removal → listing close. ✅ Effective: cash/NAV/inventory move once; NAV basis consistent with scoring. ✅ Observable: `proceedsCents`, `bookValueCents`, `gainCents`/`lossCents`, `conditionAppliedCents`, `fullConditionValueCents` disclosed. ✅ Settled/durable: invariants checked post-invoke. ✅ Repeatable: seeded auction noise with signed identity. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `machinery.ts#resaleValueAtCondition/#realisticResaleValueCents/#machineSaleQuoteCents` | condition/hours/haircut truth | source-verified |
| `machinery.ts#auctionRealisedGrossCents/#auctionSettlement` + constants | auction fees/depreciation/noise/relist | source-verified |
| `transaction-friction.ts#appraisalResaleCents` | wear/aging/haircut math | source-verified |
| `machinery.ts#sell_machine` (1457–1606) | single posting + asset removal | source-verified |
| `scoring.ts#collectRawSums` | NAV counts live assets only | source-verified |

## Findings

- **BEET-AUD-03 (Medium)** — used purchase mints NAV ≈41% of price paid; exact fix and regressions in `findings-and-fixes.md`. This is an economic-truth defect, not a state-corruption or mint: cash and ledger balance.

## Resolved since prior audit

Prior `BT9-USED-NAV` was marked open; re-derived from current source and confirmed still open with exact arithmetic (not merely inherited).
