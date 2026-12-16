# Distress, payables, and Night settlement

Docs: `lat.md/finance.md#Night settlement`, `#Obligations, tax, and bankruptcy`; `lat.md/finance-night.md`; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.
Source: `src/farmbench/engine/credit.ts`, `finance.ts`, `finance/obligations-night.ts`, `finance/lending-night.ts`, `finance-system.ts`.

## Attempts and observed gates (source-verified)

### 1. Persistent overdraft

- `applyOverdraftDistress` (credit.ts:705) charges prolonged overdrafts at most once per crop year, stamped by `OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX` = `distress_fee:` (credit.ts:573). A repeated overdraft in the same year cannot re-charge.
- `insolventDays` increments on a negative-NAV night and **resets to 0** when NAV is non-negative (lending-night.ts:180-181), so distress counters are not permanently sticky.

### 2. Repeated emergency micro-credit

- Interest is charged once per 10-day period via `TermLoanState.microInterestChargedThroughDay`, not nightly (`accrueEmergencyMicroInterest`, finance.ts:572; `emergencyMicroLoanInterestCents`, credit.ts:486).
- Total exposure is capped at 500,000c.

### 3. Missed term payment / payroll

- `serviceDueTermLoans` (finance.ts:641) settles scheduled payments and remembers a default marker so a later Night does not repeat the rating hit (finance.ts:661-689).
- Uncovered obligations are booked through `postUncoveredObligation` rather than truncating the liability; payroll fines post in `payrollPenaltyNight`.

### 4. Payable wall visibility

- `upcomingObligationItems` (obligations-night.ts:63) feeds both `get_upcoming_obligations` (finance.ts tool 1123) and `Observation.cashFlow`, plus `project_cash_flow` through `buildCashFlowReport`. The shortfall is visible before it is too late - guarded.

### 5. Night ordering and double-post

- `createFinanceSystem` (finance-system.ts:130) runs one fixed order; every wrapper is a no-op unless its seam exists. Settlement is once-keyed (see `lat.md/finance.md#Final finance parity pass`), and the covenant pass is last so lender/overdraft counters see complete Night cash and NAV.
- `covenantsNight` (lending-night.ts) promotes the payment-failure candidate when cash < -200,000c and debt has reached the operating line.

## Verdict

**guarded**: once-per-period interest and distress stamps, capped micro-credit, visible payable wall, and one ordered Night composer. Runtime double-post behavior was not probed (requires Bun), but the source uses persisted once keys.
