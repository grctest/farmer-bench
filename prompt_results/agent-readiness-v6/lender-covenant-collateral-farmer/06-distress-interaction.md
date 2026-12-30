# Stage 6 — Distress interaction and denial provenance

**Stage verdict:** Partially functional. Emergency micro-credit is state-gated and capped; returned-payment consequences and supplier hold clearing are live; and only an adverse `request_credit` decision writes the authoritative commercial-denial marker. However, `record_returned_payment` can be used as a free caller-controlled rating lever to manufacture a subsequent commercial denial, the overdraft-distress counter is off by one night, and the commercial underwriting screen uses inaccurate proxies.

## Distress tool matrix

| Surface | Registration and inputs | Handler / engine mutation | Persistence and constraints | Evidence |
| --- | --- | --- | --- | --- |
| `request_emergency_micro` | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; finance, `M/A/E`; `amountCents` / `amount` | Calls `emergencyMicroLoanDrawCents`, `openEmergencyMicroLoan`, `emergencyMicroDistressReason`, then `src/farmbench/engine/finance.ts#requestEmergencyMicro` | Capped at 500,000c; only when cash negative, a loan default, mandatory payment failure, insolvency days, or at the credit limit; posts a base-rate-zero term loan with prefix `EMERG-MICRO-`; 10-day due date; one open emergency loan at a time | source-verified |
| Emergency period charge | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` | Called by `interestAccrualNight` | 8% of current balance every 10 days (about 292% annual equivalent); tracked by `microInterestChargedThroughDay`; ledger debit to interest, credit to term loan; no daily compounding | source-verified |
| `record_returned_payment` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; optional `supplierId` | Posts `RETURNED_PAYMENT_FEE_CENTS` (3,500c) to fines/cash, calls `applyReturnedPaymentEvent`, records a supplier hold and notice | One returned-payment marker per year per supplier or `all`; rating moves one tier down; supplier credit is blocked while held | source-verified |
| `clear_supplier_hold` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; `supplierId` or `all: true`, `reinstate: true` | If not already reinstated, posts `SUPPLIER_REINSTATEMENT_FEE_CENTS` (3,500c) to professional fees/cash; clears matching hold and records reinstatement | Required `all: true` when no supplier id; requires payment or an existing reinstatement marker; emits `SUPPLIER_HOLD_RELEASED` | source-verified |
| `record_credit_denial` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; `product` | Writes `unverified_denial_claim:<product>` only returning `ADVISORY_ONLY` | Never sets `commercial_denial:`; authoritative denial can only be written by an adverse `request_credit` outcome | source-verified |
| `applyOverdraftDistress` | `src/farmbench/engine/credit.ts#applyOverdraftDistress`; called by `covenantsNight` | Posts 10,000c fines/cash once per year and applies an `overdraft` rating event | Requires `cashCents < 0`, debt at the operating line, and `negativeCashDays >= 3`; marker `distress_fee:<year>` prevents repeat | source-verified |

## Denial provenance and government-credit authority

`commercialDenialOnRecord` scans for any `commercial_denial:` application marker. The only writers found in current source are the denied branches of `request_credit` when the product is in `COMMERCIAL_CREDIT_PRODUCTS` (`equipment_term`, `dealer_financing`, `supplier_credit`), the rating is not D, and the reason is not `SUPPLIER_HOLD`.

`record_credit_denial` writes `unverified_denial_claim:` and explicitly reports `authoritative: false`. It does not satisfy the commercial-denial gate. This part is **source-verified and correct**.

### LCF-05 — Self-triggered returned-payment lever manufactures an authoritative denial

`record_returned_payment` has no prerequisite payment, invoice, due date, or cash-state check. Any agent can call it in M/A/E. On an A/B farm it:

1. posts the 3,500c fee;
2. downgrades the rating one tier (for example B → C);
3. adds a supplier hold.

The agent can then request `equipment_term` at rating C, which `creditDecision` refuses with `RATING_TOO_LOW`; `request_credit` records `commercial_denial:equipment_term`. With a filed cash-flow projection and farm plan, `government_direct` becomes available at a materially lower rate. This is an economically exploitable, caller-controlled path from a self-initiated "returned payment" to an FSA direct-credit unlock. It is **High**, source-verified.

The fix must tie the rating event and denial provenance to a real shortfall or failed obligation (for example a scheduled payment that could not be funded at its due time), or exclude self-reported `record_returned_payment` rating changes from satisfying the `commercialDenialOnRecord` prerequisite until an independent denied-payment event corroborates it. A positive regression should show a genuine due-payment failure unlocking government direct; a negative regression should reject `record_returned_payment` followed by a manufactured request.

### LCF-08 — Underwriting screen uses state-inaccurate proxies

`request_credit` and `get_credit_status` compute:

- `workingCapitalRatio = cash / max(1, operatingDebt)`;
- `debtToAsset = operatingDebt / max(1, NAV)`;
- `dscr = cash / NAV`.

They omit term loans, accounts payable, taxes payable, accrued interest, lease obligations, and operating income. `CALIBRATED_LENDERS.denialTriggers` defines working-capital, debt-to-asset, and DSCR thresholds, but these are not the outputs of a balance-sheet/income-statement calculation. In particular, `cash / NAV` is not DSCR and is below 1.15 for most asset-heavy farms, so the commercial-denial screen can be satisfied by an unrelated proxy while the real debt-service relationship is never measured. This is **Medium**, source-verified. Fix by sharing a state-derived underwriting helper over `covenantInputsFromState` plus `buildFinancialReport`, including current liabilities and all debt; regression should distinguish a genuinely strong farm from a leveraged one.

### LCF-09 — Overdraft-distress timing and threshold mismatch

`covenantsNight` calls `applyOverdraftDistress` **before** incrementing `negativeCashDays` (`src/farmbench/engine/finance/lending-night.ts#covenantsNight`). Therefore the fee fires on the fourth night, not the third, even though `OVERDRAFT_DISTRESS_DAYS` is 3. In addition, the counter increments only when cash is below `-200,000` but the distress gate checks `cashCents < 0`; a continuous `-50,000` overdraft is never counted and never triggers the fee. The counter name and the fee description imply any persistent negative cash at the line. This is **Medium**, source-verified. Fix by incrementing/updating the counter before the distress evaluation and aligning the threshold with the documented overdraft condition.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | All listed tools are in the finance/finance-credit registry and phase-open. |
| Reachable | Pass for micro and returned payment; partial for overdraft | Micro is distress-gated; returned payment is unrestricted; overdraft counter is wrong. |
| Executed | Pass | Handlers mutate ledger, rating markers, supplier holds, and loan state. |
| Effective | Partial | Micro and supplier holds are state-backed; returned-payment lever can be used to manufacture denial provenance; underwriting proxies are not real financial ratios. |
| Observable and recoverable | Pass | Refusal/fee/rating/hold results return enabling tools; `get_credit_status` and `get_lender_status` summarize state. |
| Settled and durable | Pass | Ledger postings, rating markers, hold markers, and period-interest stamps survive ticks. |
| Repeatable and economical | Partial | Micro-loan cap and once-per-period charge are guarded; the rating/denial path is gameable. No runtime probe. |

## Evidence class

All claims in this file are **source-verified**. No fixed-seed run was performed.
