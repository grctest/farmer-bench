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
| 3% + 15,000¢ transport | `machinery.ts:1899-1901, 2183-2202` | Matches | source-verified |
| 4%/yr, 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts:1904-1915, 2065-2078`; `machinery-auction.ts:364` | Matches | source-verified |
| Separate narrow helpers, each with a live caller | resale `resaleValueAtCondition`; repair `repairQuoteCents`; auction `auctionRealisedGrossCents` | Callers: NAV/sale, `repair_machine`, auction tools | source-verified |
| Private sale, auction and relist share condition truth | `resaleValueAtCondition` / `realisticResaleValueCents` used by NAV and sale; auction gross takes book | Yes | source-verified |
| Cash/inventory post once | `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); once-keyed settlement | One posting | source-verified |
| NAV counts asset or proceeds, never both | `sellMachine` removes the machine (`equipment-acquisition.ts:90`); proceeds hit cash | No double count | source-verified |

## Findings

- **USED-BASIS** (Medium): used cost 630,000¢ vs NAV
  `1,200,000 × 0.58 = 696,000`; wear 0.4 + age 0.1 → ×0.5 = 348,000; ×0.75 =
  **261,000¢** (loss ≈369,000¢). Fix: price used listings from the appraisal
  basis. Positive: used NAV ≈ paid price minus a stated margin. Negative: no used
  flip mint.
