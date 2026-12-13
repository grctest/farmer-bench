# Stage 11: Resale, auction and NAV

Verdict: **Functional**, with the used-basis caveat.

Trace: `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:541`) →
`realisticResaleValueCents` (`618`) → `scoreFarmRun` NAV
(`src/farmbench/engine/scoring.ts:814-817`) → auction tools
(`src/farmbench/tools/registry/machinery-auction.ts`) →
`auctionRealisedGrossCents` (`2032`) → `auctionSettlement` (`2183`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Prices from persisted condition and hours | `machinery.ts:541-553`; `src/farmbench/engine/transaction-friction.ts:127-142` | Condition once, then hours/age and haircut | source-verified |
| 3% fee + 15,000¢ transport | `AUCTION_COMMISSION_RATE` `machinery.ts:1899`; `AUCTION_TRANSPORT_CENTS` `1901`; settlement `2183-2202` | Matches | source-verified |
| 4%/yr, 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts:1904-1915, 2065-2078`; `machinery-auction.ts:364` | Matches | source-verified |
| Every outlet consumes the same condition truth | `resaleValueAtCondition` used by NAV, sale quote and auction gross input | Yes | source-verified |
| Cash/inventory post once | `postLedgerEntry` `src/farmbench/engine/ledger.ts`; once-keyed settlement | One posting | source-verified |
| NAV counts asset or proceeds, never both | Machine removed from `state.machinery.machines` on sale (`sellMachine` `equipment-acquisition.ts:90`); proceeds hit cash | No double count | source-verified |

## Findings

- **USED-BASIS** (Medium): used cost 367,500¢ vs NAV
  `700,000 × 0.58 = 406,000`; wear 0.4 + age 0.1 → ×0.5 = 203,000; ×0.75 =
  **152,250¢** (loss ≈215,250¢). Fix: price used listings from the appraisal
  basis. Positive: used NAV ≈ paid price minus a stated margin. Negative: no used
  flip mint.
