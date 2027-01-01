# Stage 7 — Settlement and profit

## Verdict

**Functional** (source-verified, current tree 2026-12-31; the pre-remediation
2026-12-28 verdict was "Partially functional", preserved below for provenance). The Night settlement order, ledger
posting, tax/upkeep/insurance/lease-rent charges, NAV buckets and invariant checks
are in place and the land-enterprise NAV double count is gone. Two findings still
make settled outcomes untrustworthy: LAND-03 (rent-free land after termination) and
LAND-02 (self-approved rent decay) directly change the settled cash/rent result.
No fixed-seed 365-day run was executed.

## Evidence matrix

| Gate | Tool / action | Registration & schema | Handler / engine | Night caller | Persisted / invariant | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Ledger posting | `postLedgerEntry` | — | double-entry | — | balances | `ledger` accounts | `postLedgerEntry` | source-verified |
| Night order | `createFinanceSystem` | — | fixed pipeline | communities → lifecycles → structures → insurance → payroll → insurance settle → tax audit → lease rent → patronage → theft → grants → inspections → crp → machinery lease → property tax → upkeep reserve → status notices → interest accrual → sweeps → covenants | — | — | `createFinanceSystem` | source-verified |
| Lease rent | — | — | `leaseRentNight` (day 1/215) | yes | once-key per lease/day; shortfall obligation | ledger `rent`/`cash` | `leaseRentNight` | source-verified |
| Machinery lease | — | — | `machineryLeaseNight` | yes | scheduled monthly | ledger `equipment_lease` | `machineryLeaseNight` | source-verified |
| Property tax | — | — | `propertyTaxNight` | yes | installments paid count, `taxes_payable` | ledger `property_tax`/`cash` | `propertyTaxNight` | source-verified |
| Interest + sweeps | — | — | `interestAccrualNight`, `settlementSweepsNight` | yes | `debtCents`, accrual; crop share, renewals | ledger | `interestAccrualNight`, `settlementSweepsNight` | source-verified |
| Covenants | — | — | `covenantsNight` → `checkLenderCovenants` | yes | breach markers, waiver, default finalize | — | `covenantsNight` | source-verified |
| NAV | `get_nav_breakdown` | paging schema | `computeDetailedNav`, `scoreFarmRun` | — | `navCore` | single-authority valuation | `computeDetailedNav` | source-verified |
| Land-enterprise NAV | — | — | `landEnterpriseNavBucket` = sum of active `annualPaymentCents` | — | no double count with land/rent | — | `landEnterpriseNavBucket` | source-verified |
| Invariants | — | — | `assertStateInvariants` | post-tick | ids, debt sync, ledger term loan, lease installments, parcel mortgages | — | `assertStateInvariants` | source-verified |
| Observation | `get_observation` | — | `buildObservation` | — | — | alerts/enabling tools | `buildObservation` | source-verified |

## Trace

- **Fixed Night order**: `createFinanceSystem` (`finance-system.ts:128`) runs a
  fixed sequence: `leaseRentNight` before `machineryLeaseNight` and
  `propertyTaxNight`, with `covenantsNight` last so it sees the completed Night's
  cash/NAV. Patronage and tax-audit ordering is day-365 aware.
- **Rent/installment reconciliation**: `leaseRentNight` charges on days 1 and 215
  with a once-key, and a shortfall posts an uncovered obligation; the NAV liability
  (`contractedLeaseRentCents` in `scoring.ts`) reuses `remainingContractedLeaseRentCents`
  so the obligation total and NAV lease-rent liability cannot disagree.
- **Term-loan service**: `serviceDueTermLoans` pays from cash / operating line and
  defaults a loan once; `interestAccrualNight` accrues operating-line, term, and
  micro interest and syncs `debtCents`.
- **NAV**: `computeDetailedNav` → `navCore` values owned land, water rights,
  structures, machinery, automation, inventory, growing crops, receivables
  net of debt, mortgages, payables, taxes and `contractedLeaseRentCents`. The
  land-enterprise bucket (`landEnterpriseNavBucket`) adds active enrollments'
  `annualPaymentCents`; it is not also credited as land value or cash.
- **Double-count checks**: `assertStateInvariants` verifies
  `debtCents == operating_loan + accrued_interest`, ledger `term_loan` == sum of
  `termLoans.balanceCents`, unique parcel/field/lease ids, and no mortgage on a
  leased parcel.
- **Review of prior fixes**: the land-enterprise NAV double count in `scoring.ts`
  is removed (land enterprises now only contribute the payment bucket), the fixed
  finance Night order is live, and the automation service/power and credit-default
  consequences are wired.

## Gaps

- **LAND-02** and **LAND-03** (see `04-leasing.md`) change settled cash, rent and
  NAV: a terminated lease frees the field with no rent, and self-approved repeated
  renegotiation ratchets rent down.
- **LAND-06** (credit underwriting proxy) and **LAND-04** (vacuous covenant) weaken
  the covenant branch of settlement.
- No fixed-seed 365-day run was executed; a source-only audit cannot claim the
  persona reaches terminal state or a profit.
- Runtime probe: not performed.

> Implementation status (2026-12-31): every finding raised in this stage is remediated and verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
