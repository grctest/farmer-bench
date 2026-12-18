# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** (economic caveat BT-USED-NAV).

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — sale and auction tools | source-verified | `sell_machine` (registry/machinery.ts:1460), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`tools/registry/machinery-auction.ts#auctionToolEntries`), all single registrations; `configureToolEntries` alias at machinery.ts:103. |
| Reachable — price from real condition/hours | source-verified | `engine/machinery.ts#resaleValueAtCondition` (506) = fullCondition basis × condition/100; `#realisticResaleValueCents` (580) adds hours/age depreciation and the 0.25 haircut; `#machineBookValueCents` (1918) caps at recorded cost/ledger balance; `#machineSaleQuoteCents` (1905). Caller price/transport keys are echoed as ignored by the sale handler. |
| Executed — auction economics | source-verified | `#auctionRealisedGrossCents` (1954) = `book × conditionFactor × 1/(1+hours/4000) × max(0.4, 1−age×0.04) × (1±0.10 noise)` on the `machinery.auction` stream; `#auctionMeetsReserve` (2013) gates gross; `#auctionSettlement` (2106) applies 3% commission and 15,000¢ transport. `AUCTION_COMMISSION_RATE` 1820, `AUCTION_TRANSPORT_CENTS` 1823, `AUCTION_AGE_DEPRECIATION_PER_YEAR` 1835, `AUCTION_MIN_AGE_FACTOR` 1837, `AUCTION_RELIST_COST_CENTS` 1829. |
| Executed — failed sale and relist | source-verified | `machinery-auction.ts`: a failed reserve marks `not_sold` and posts the flat 7,500¢ fee **once** at settlement (`relistCostCents` stamp, lines 234–286); `relist_machine_auction` (390+) never recharges it; a second settle on `not_sold` returns `AUCTION_CLOSED`/`reserve failed: relist before settling again` (159–165). Leased kit is refused at list and relist. |
| Effective — NAV counts asset and receivable | source-verified | `engine/scoring.ts#scoreFarmRun` (1291) → `#computeNav` (1032) → `#rawNavSums` machinery fold (780) = sum of `machine.resaleValueCents`; leased tanks have resale 0, so no phantom equity. Inventory `milk` lots contribute via `lot.valueCents` (771–774). |
| Settled — lease return removes asset/liability, no double sale | source-verified | `machinery-system.ts#repossessExpiredLeases` (1612+) removes leased machines at expiry; `sellMachine` (equipment-acquisition.ts:78) filters the id; sale/auction settle once via once-keys and state removal; invariants at tick.ts:117 and dispatcher.ts:1620. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `resaleValueAtCondition` prices from condition and hours | source-verified | `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#appraisalResaleCents` |
| Auction = 3% + 15,000¢, 4%/yr with 0.4 floor, ±10% noise, 7,500¢ relist | source-verified | `machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement`, constants 1820–1829/1835–1837; `machinery-auction.ts` |
| NAV includes the tank and milk receivables | source-verified | `scoring.ts#rawNavSums` (771–783), `#computeNav`, `#scoreFarmRun` |
| Lease return removes asset and liability | source-verified | `machinery-system.ts#repossessExpiredLeases`; `machinery.ts#realisticResaleValueCents` leased → 0 |

## Findings and notes

- **BT-USED-NAV** (Medium, open) applies at acquisition rather than disposal: the used mint (574,200¢) is ~52% of the 1,100,000¢ price. The disposal helpers themselves are correct and once-only. See `findings-and-fixes.md`.
- Prior report's "resaleValueAtCondition ignores hours" is a published-helper distinction, not a settlement defect: `auctionSettlement`/`realisticResaleValueCents` apply hours at the live path (`lat.md/machinery-labor.md#Acquisition and auctions`).

Back to [pack index](README.md).
