# Stage 3: distress and interest

Docs: `lat.md/finance.md` (Credit and debt; Night settlement),
`lat.md/finance-night.md` (Lending and covenants). Source:
`src/farmbench/engine/finance.ts`, `src/farmbench/engine/credit.ts`,
`src/farmbench/engine/finance/lending-night.ts`.

## Attempts

### Let the overdraft persist

- Negative cash is swept into the operating line nightly up to
  `operatingLineCents - debtCents` (`interestAccrualNight`,
  `lending-night.ts:45-...`).
- `applyOverdraftDistress` (`credit.ts:579-650`) charges a forced-distress
  fee and a rating downgrade only when cash < 0, debt >= the line and
  `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS`; a per-year marker
  (`OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX`) stops a second charge that year.
- Classification: **guarded** (priced, once per year, rating moves).

### Escape term interest

- `accrueTermLoanInterest` (`finance.ts:513-...`) capitalises nightly
  interest per loan at `annualInterestBps / 365`; `accrueInterest` adds
  operating-line interest to both the ledger and `debtCents`
  (`finance.ts:390-415`).
- A defaulted loan is quarantined (`termLoanDefaultSettled`), so interest
  stops on it - but it is already terminal.
- Classification: **guarded**.

### Abuse emergency micro interest timing

- Micro interest is charged once per 10-day period per loan through each
  loan's own `microInterestChargedThroughDay` (`accrueEmergencyMicroInterest`,
  `finance.ts:571-631`; the draw stamps the new loan at `:780`). A second
  draw creates a second loan with its own stamp and cannot defer or duplicate
  the first loan's charge.
- Classification: **guarded** for double-charging and deferral. The real
  exposure is aggregate stacking (see `01-credit-gates.md`).

### Avoid the mandatory-payment failure

- A shortfall in lease rent/property tax is captured as
  `MandatoryPaymentFailureState` (`obligations-night.ts:245-...`) and read by
  `bankruptcyReason` as `payment_failure_cascade`.
- Classification: **guarded**.
