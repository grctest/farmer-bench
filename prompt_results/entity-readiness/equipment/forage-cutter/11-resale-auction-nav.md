# Resale, auction and NAV.

## Scope

Verify `resaleValueAtCondition` prices from persisted condition and hours and `auctionRealisedGrossCents` applies 3% plus 15000¢ transport, 4%/year depreciation with a 0.4 floor, ±10% noise and 7500¢ relist. Check private sale, auction and relist consume the same condition truth, `postLedgerEntry` posts cash and inventory once, and `scoreFarmRun` counts either the asset or the proceeds in NAV, never both.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Resale, private sale, auction, relist and NAV resolve to one persisted-condition authority; the prompt's "4%/year, 0.4 floor" wording is superseded by the shared appraisal (documented divergence, Low **F-05**).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Resale from persisted condition/hours | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (fullCondition basis × condition/100); `#realisticResaleValueCents` applies `#appraisalResaleCents` (wear `min(0.6, hours/5000)`, aging `min(0.4, age×0.05)`, 25% haircut) | source-verified | Hours/depreciation applied on the sale/media path |
| Auction noise ±10% | `#auctionRealisedGrossCents`: `AUCTION_MARKET_NOISE_PCT` 0.1 on `machinery.auction` stream; valuation from shared appraisal, capped by `#machineryAuctionQuoteFor` at navMark × 1.1 | source-verified | Seeded, not caller |
| 3% commission + 15,000 transport | `#AUCTION_COMMISSION_RATE` 0.03, `#AUCTION_TRANSPORT_CENTS` 15_000, `#auctionSettlement` | source-verified | Net = gross − commission − transport |
| Relist fee 7,500 | `#AUCTION_RELIST_COST_CENTS` 7_500; `relist_machine_auction` | source-verified | Charged on relist |
| 4%/yr + 0.4 floor | `#AUCTION_AGE_DEPRECIATION_PER_YEAR` 0.04 and `#AUCTION_MIN_AGE_FACTOR` 0.4 are exported **legacy** constants; the live hammer uses `appraisalResaleCents` (5%/yr, capped at 0.4 age share) — documented in-code (F49-02) | source-verified | **F-05 (Low)**: dead legacy constants + doc drift |
| One condition truth across outlets | `sell_machine` uses `#machineSaleQuoteCents`; auction/list/settle use `#machineryAuctionQuoteFor` which ceilings on `machine.resaleValueCents`; both read persisted `condition`, `engineHours`, `resaleValueCents` | source-verified | Same truth |
| Ledger posts once | `sell_machine`: `applyEffects` cash/equipment/gain/loss posting, then `sellMachine(cashAlreadyPosted:true)`; `settle_machine_auction` settles at hammer with reserve gate | source-verified | One posting; asset removed |
| NAV counts asset OR proceeds, never both | `src/farmbench/engine/scoring.ts#scoreFarmRun`: machinery NAV sums `machine.resaleValueCents`; `sellMachine` removes the machine, and the sale posts cash (and disposal gain/loss) | source-verified | No double count |
| Lease cannot be sold | `leased` machines have `resaleValueCents` 0 and `sell_machine` refuses (lease-seized path); repo at expiry via `repossessExpiredLeases` | source-verified | Not an equity asset |

## Full trace

- Public tools: `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_machinery_status` (`saleQuoteCents`, `resaleValueCents`, `conditionAtResaleCents`), `get_auction_quote`.
- Registration: `machineryToolEntries` spreads `auctionToolEntries`.
- Handler → engine: `machineryAuctionQuoteFor` → `auctionRealisedGrossCents` → `auctionSettlement`; ledger via `applyEffects`/`postLedgerEntry`.
- Scheduler/Night: `repossessExpiredLeases` (Night) clears leases.
- Persisted state: `machinery.machines` removal, `ledger`, `finance.cashCents`, `equipment` account, `other_income`/`equipment_disposal_loss`.
- Observation/alert: `get_auction_quote`, `saleQuoteCents` in status.
- NAV: `scoreFarmRun` machinery line; disposal gain/loss booked, asset gone.

## Notes

- Auction noise is seeded by `yearIndex`, `day`, `phase` coordinate and machine id; it is not caller-controlled.
