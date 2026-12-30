# Stage 3–5: Distress, payables and Night settlement

Intent sources: `lat.md/finance.md` (Credit and debt; Obligations, tax, and bankruptcy; Night settlement), `lat.md/finance-night.md` (Tax and obligations; Lending and covenants), `lat.md/enterprise-economics.md` (Upkeep, insurance, and lending).

Source paths: `src/farmbench/engine/finance.ts#accrueInterest`, `#accrueTermLoanInterest`, `#accrueEmergencyMicroInterest`, `#serviceDueTermLoans`, `#borrowOperatingLine`, `#repayOperatingLine`, `#requestEmergencyMicro`; `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `#emergencyMicroDistressReason`, `#EMERGENCY_MICRO_LOAN_CAP_CENTS`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `#postUncoveredObligation`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `#covenantsNight`; `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`get_upcoming_obligations`, `project_cash_flow`, `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`).

## 3. Distress (runtime-probed)

| Probe | Result |
|---|---|
| `accrueInterest` on 1,000,000c at 1,000 bps for 1 day | `debtCents` 1,000,000 → 1,000,274; `accrued_interest` 274c |
| `applyOverdraftDistress` with `negativeCashDays: 2` | no fee, cash unchanged |
| `applyOverdraftDistress` with `negativeCashDays: 3`, cash < 0, debt at line | posts `OVERDRAFT_DISTRESS` notice, 10,000c fee to `fines`/`cash`, rating event `overdraft` → `C` |
| Repeat same day | no second fee, no second notice (once-per-crop-year marker `distress_fee:<yearIndex>`) |
| Emergency micro 100,000c drawn at day 1 | `EMERG-MICRO-0-1-1`, balance 100,000, due day 11, `microInterestChargedThroughDay: 1` |
| `accrueEmergencyMicroInterest` on same day | no change (100,000) |
| Day 10 | no charge (100,000) |
| Day 11 | +8,000 → 108,000 (8% flat per 10-day period) |
| Day 10 repeat | no charge |
| Annual equivalent published | 292% (`EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT`) |

Source-verified: `gross` term-loan accrual is daily `balance * annualInterestBps / (10000 * 365)` and emergency micro accrual is a flat 8% only once per 10-day period; both are separate Night passes.

### Defect found in this stage

- **Overdraft distress threshold coupling (F6).** `applyOverdraftDistress` requires `negativeCashDays >= 3`, but `covenantsNight` only increments `negativeCashDays` when `cashCents < -200,000`. A farm persistently overdrawn at the line between -1c and -199,999c therefore never accumulates `negativeCashDays` and never receives the distress fee, and never trips `persistent_negative_cash`. The `negativeCashDays` counter conflates the two thresholds.

## 4. Payables (runtime-probed)

| Probe | Result |
|---|---|
| `upcomingObligationItems` at day 20 with 50,000c cash | lease rent installment 54,000c due day 1, flagged overdue; `totalCents: 54000`, `overdueCents: 54000` |
| `project_cash_flow({horizonDays:30})` | `projectedBalanceCents: -4000`, `shortfallCents: 4000`, `critical: true`, `coveredByLineCredit: true` |
| `get_upcoming_obligations({horizonDays:30})` | same total (54,000c), 1 item |

The payable wall aggregates wages payable, scheduled payables (`contractor_booking`, `lease_payment`, `coop_capital_call`, crop share), recorded obligations, term-loan balances (including emergency micro), insurance premiums, lease rent, property-tax installments and any `mandatoryPaymentFailure`. `get_upcoming_obligations` and `Observation.cashFlow` share this function; shortfall is visible before the due day.

### Defect found in this stage

- **Shortfall credit estimate ignores the persisted lender cap (F5).** `project_cash_flow` computes `availableCreditCents = max(0, operatingLineCents - debtCents)`; it does not apply `lenderLineLimitCents` (the package haircut persisted by `file_lender_package`) or pledged-collateral headroom. `coveredByLineCredit` can therefore be optimistic when the filed package limits the line.

## 5. Night settlement (runtime-probed)

`createFinanceSystem()` composes passes in the fixed order documented in `lat.md/finance-night.md`:
community complaints → financial lifecycles → structure wear → insurance billing → payroll penalty → insurance settlement → tax audit → lease rent → patronage → theft → grant receipts → inspection lottery → disposal compounding → CRP rental → machinery leases → property tax → upkeep reserve → status notices → interest accrual (interest, term accrual, micro accrual, term-loan servicing, credit disbursements, negative-cash line draw) → settlement sweeps → consultation/advice/manure/market rhythm → inventory carry → strip trials → **covenants** last.

| Probe | Result |
|---|---|
| Day 306 with operating-line debt and missing package/insurance | `professional_fees` waiver fee posted, 1 `COVENANT_WAIVER` notice, spread step-up 1; `negativeCashDays` 0; `insolventDays` 0 |
| Repeat the same Day-306 Night | no duplicate waiver fee or notice; spread unchanged |
| Same-clock replay of a plain Day-306 Night | `Interest accrual` and `Upkeep reserve` post again (480c and 1,593c) |

Interpretation: within one Night tick every penalty/interest pass runs once, and the once-only keys make covenant penalties and emergency-micro period charges idempotent across same-day re-runs. Daily accrual passes (`accrueInterest`, `upkeepReserveNight`) are intentionally once per Night tick, not once per `(day)`, so a same-clock replay is not a valid tick path.

## Stage status

- Evidence class: `runtime-probed` plus `source-verified` for unexercised branches.
- Findings: F5, F6 (see [findings-and-fixes.md](findings-and-fixes.md)).
