# Stage 10: Resale, auction and NAV

Verdict: **Functional**, with the used-basis caveat.

Trace: `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:541`) →
`realisticResaleValueCents` (`618`) → `scoreFarmRun` NAV
(`src/farmbench/engine/scoring.ts:814-817`) → auction tools
(`src/farmbench/tools/registry/machinery-auction.ts`) →
`auctionRealisedGrossCents` (`2032`) → `auctionSettlement` (`2183`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Prices from condition/hours against 600,000¢ | starting fleet `resale_value_cents:600000`; `machinery.ts:541-553`; `src/farmbench/engine/transaction-friction.ts:127-142` | Condition once, then hours/age and haircut | source-verified |
| 3% + 15,000¢ transport | `machinery.ts:1899-1901, 2183-2202` | Matches | source-verified |
| 4%/yr, 0.4 floor, ±10%, 7,500¢ relist | `machinery.ts:1904-1915, 2065-2078`; `machinery-auction.ts:364` | Matches | source-verified |
| NAV counts implement; lease removes it | `scoring.ts:814-817`; `machinery.ts:623`; `machinery-system.ts:1641` | Matches | source-verified |
| No double sale | `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` (`src/farmbench/engine/ledger.ts`) | One posting | source-verified |

## Findings

- **USED-BASIS** (Medium): used cost 630,000¢ vs NAV
  `1,200,000 × 0.58 = 696,000`; wear 0.4 + age 0.1 → ×0.5 = 348,000; ×0.75 =
  **261,000¢**. Fix: price used listings from the appraisal basis. Positive:
  used NAV ≈ paid price minus a stated margin. Negative: no used flip mint.
