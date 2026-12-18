# Stage 6 — Distress interaction (`request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`)

**Gate result:** Partially functional — caps, period interest, holds and provenance are wired; one caller-authority asymmetry is flagged. No runtime probe; all claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ | All four tools in `financeToolEntries`/`financeCreditToolEntries`: `request_emergency_micro` (`finance.ts:530`), `record_returned_payment` (`finance-credit.ts:1128`), `clear_supplier_hold` (`:1210`), `record_credit_denial` (`:738`) | source-verified |
| Reachable | ✔ | Phase `M/A/E`; no prereq tool; `request_emergency_micro` has a state-derived distress gate (`finance.ts:584-595`) | source-verified |
| Executed | ✔ | `requestEmergencyMicro` (`finance.ts:741`) issues one capped term loan with unique id; `applyReturnedPaymentEvent` (`credit.ts:935`) downgrades rating; `postLedgerEntry` posts fee; `clear_supplier_hold` posts reinstatement fee when `reinstate:true` | source-verified |
| Effective | ✔ partial | Distress reason, 8%/10-day charge, rating event, supplier hold and hold clearing all mutate persisted state; but the agent can self-inflict a downgrade/hold via `record_returned_payment` → [RATING-01] | source-verified |
| Observable | ✔ | Rejections are specific: `NOT_ELIGIBLE`/`NO_DISTRESS`, `OPEN_EMERGENCY_LOAN`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED/EXPLICIT_ALL_REQUIRED`, `NO_HOLD`, `REINSTATEMENT_REQUIRED`, `ADVISORY_ONLY` | source-verified |
| Settled | ✔ | Balanced `fines`/`cash` and `professional_fees`/`cash` postings; `accrueEmergencyMicroInterest` posts `interest`/`term_loan` once per 10-day period (`finance.ts:572-634`); over-draft distress posts `fines`/`cash` once per year (`credit.ts:706-776`) | source-verified |
| Repeatable | ✔ | Open micro-loan blocks a second draw; `emergency_micro_seq` + reuse loop prevent id collision (`finance.ts:768-786`); `supplierReinstatementKey` idempotent (`lender.ts:1396-1404`); hold keys dedupe in applications | source-verified |

## Emergency micro

- Distress gate `emergencyMicroDistressReason` (`src/farmbench/engine/credit.ts:268`) accepts `NEGATIVE_CASH`, `LOAN_DEFAULT`, `MANDATORY_PAYMENT_FAILURE`, `INSOLVENT`, or `AT_CREDIT_LIMIT` (debt at line + cash < 10% of line). A healthy farm gets `NOT_ELIGIBLE` (`finance.ts:584-595`).
- Cap `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000c` (`credit.ts:88`, applied by `emergencyMicroLoanDrawCents`, `:501`); flat `EMERGENCY_MICRO_PERIOD_PCT = 8%` per `EMERGENCY_MICRO_PERIOD_DAYS = 10` (~292% annual equivalent, `:125-139`); charge is stamped by `microInterestChargedThroughDay` and runs once per period in `accrueEmergencyMicroInterest` (`finance.ts:590-607`), not every Night.
- Term loan id `EMERG-MICRO-<year>-<day>-<seq>` with cross-year maturity disclosed (`finance.ts:764-767`, `:803-820`).

## Returned payment, supplier holds, reinstatement

- `record_returned_payment` posts a 3,500c `fines`/`cash` fee, applies one rating step down (`applyReturnedPaymentEvent`), and writes `supplier_hold` (or `supplier_hold:<supplierId>`) plus a `credit_rating:<X>` marker (`finance-credit.ts:1134-1203`). No evidence/corroboration is required — [RATING-01].
- `clear_supplier_hold` requires either a prior paid reinstatement marker or `reinstate:true` plus 3,500c cash (`finance-credit.ts:1263-1327`); clearing all holds requires `all:true` (`:1229-1240`).
- `supplierHoldOnRecord` feeds `creditProductAvailable` so a held supplier blocks `supplier_credit` (`credit.ts:806-808`) and `request_credit` refuses with reason `SUPPLIER_HOLD` (`finance-credit.ts:319-329`).

## Denial provenance / government-credit unlock authority

Source-verified: `record_credit_denial` writes only `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY` with `authoritative:false` (`finance-credit.ts:754-774`). The only writer of `commercial_denial:<product>` is an adverse `request_credit` for a commercial product (`finance-credit.ts:338-347`); `commercialDenialOnRecord` (`credit.ts:912-918`) is the sole gate read by `creditDecision` for `government_direct` (`credit.ts:401-419`). A caller-claimed denial therefore cannot unlock government credit — the authority boundary holds.

The path to a genuine denial is source-reachable: degrade to rating C (e.g. via a damaging event), request `equipment_term` → `RATING_TOO_LOW` denial → `commercial_denial:equipment_term` marker → `government_direct` becomes available subject to filed projection/farm plan and the 30/45/60-day lag.

## Overdraft distress

`applyOverdraftDistress` (`credit.ts:706`) requires cash<0 and debt at the operating line for `OVERDRAFT_DISTRESS_DAYS = 3`, charges 10,000c once per year (`distress_fee:<year>` marker) and applies one rating downgrade; `covenantsNight` calls it after rollover (`lending-night.ts:167`). `negativeCashDays`/`insolventDays` counters are maintained in `covenantsNight` (`:176-181`) and feed `bankruptcyReason`.

Fixes & regressions: see [RATING-01](findings-and-fixes.md).
