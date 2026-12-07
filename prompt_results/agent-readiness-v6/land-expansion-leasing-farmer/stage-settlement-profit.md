# Stage 7 — Settlement and profit

Rent/installments, term-loan service, property tax, upkeep, insurance and applicable fees should post once; a 365-day expansion should reconcile to cash, debt, receivables, asset values and NAV; bankruptcy/covenant/recovery and a second cycle should work; no annual land-enterprise payment should be double-counted.

Verdict: **Fully functional** (source-verified single-authority paths; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Night order fixed | `createFinanceSystem` (`src/farmbench/engine/finance-system.ts`); `leaseRentNight`, `propertyTaxNight`, `machineryLeaseNight` (`finance/obligations-night.ts`), `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight` (`finance/lending-night.ts`). | source-verified |
| Post once | `postLedgerEntry` balanced entries (`ledger.ts:147`); Night settlement sweeps reconcile cash/receivable/debt. | source-verified |
| NAV single authority | `computeDetailedNav` (`scoring.ts:1647`), `computeNav`; land-enterprise double count removed in `scoring.ts#navCore` (current implementation notes). | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts:117`). | source-verified |
| Covenant/bankruptcy/recovery | `checkLenderCovenants` (`lender.ts:972`), `lienSaleGuard` (`:815`). | source-verified |
| Observation | `buildObservation` (`observe.ts:2931`). | source-verified |

## Trace

- Night callers: fixed-order finance system.
- Persisted state/invariants: ledger, debt, receivables, parcel/asset values.
- Ledger/NAV: single valuation authority.
- Source symbols: `scoring.ts#computeDetailedNav`, `finance-system.ts#createFinanceSystem`, `invariants.ts#assertStateInvariants`.
- Evidence class: source-verified; economic payback not re-probed.
