# Stage 10: Resale, auction and NAV

Verdict: **Functional**, with the used-basis caveat.

Trace: `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:541`) →
`realisticResaleValueCents` (`machinery.ts:618`) → `scoreFarmRun` machinery NAV
(`src/farmbench/engine/scoring.ts:814-817`) → auction tools
(`src/farmbench/tools/registry/machinery-auction.ts`) →
`auctionRealisedGrossCents` (`machinery.ts:2032`) → `auctionSettlement`
(`machinery.ts:2183`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Priced from condition and hours against the 800,000¢ reference | Starting fleet `resale_value_cents:800000`; `resaleValueAtCondition` `machinery.ts:541-553`; appraisal `src/farmbench/engine/transaction-friction.ts:127-142` | Condition applied once, then hours/age haircut | source-verified |
| 3% commission + 15,000¢ transport | `AUCTION_COMMISSION_RATE` `machinery.ts:1899`; `AUCTION_TRANSPORT_CENTS` `1901`; settlement `2183-2202` | Matches | source-verified |
| 4%/yr depreciation, 0.4 floor | `machinery.ts:1913-1915, 2065-2069` | Matches | source-verified |
| ±10% noise | `machinery.ts:1904, 2077-2078` | Matches | source-verified |
| 7,500¢ relist on failed sale | `machinery.ts:1907`; `machinery-auction.ts:364` | Charged on relist only | source-verified |
| Implement and receivable counted in NAV | `scoring.ts:814-817` plus cash/receivables components | Yes | source-verified |
| Lease return removes it | `realisticResaleValueCents` leased → 0 (`machinery.ts:623`); `repossessExpiredLeases` (`machinery-system.ts:1641`) | No NAV; removed at expiry | source-verified |
| No double sale across tick/year | settlement state + `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` (`src/farmbench/engine/ledger.ts`) | One posting per settlement | source-verified |

## Findings

- **USED-BASIS** (Medium): a used sprayer costs 1,155,000¢ but its stamped NAV
  is condition-58 × hours/age appraisal × 0.75 haircut ≈ 588,000¢ (2,200,000 ×
  0.58 = 1,276,000; wear 0.4 + age 0.1 → ×0.5; ×0.75). Roughly half the purchase
  price disappears at the tick. Fix: price used listings from the appraisal
  basis. Positive: used NAV ≈ paid price minus a stated margin. Negative: a used
  flip cannot mint NAV.
- Note: a new machine keeps `resaleValueCents = purchase price` until the first
  condition write, while its sale quote already applies the 0.75 haircut; this
  is a deliberate source comment, not scored as a defect here.
