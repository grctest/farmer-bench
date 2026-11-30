# Stage 5 — Recovery

Verdict: **Partially functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Disclosed reasons/lag/next tool | `CREDIT_DENIED` data carries `reason`, `lagDays`, `commercialScreen`, `fsaFallbackProduct`; `get_credit_status` names `request_credit` | Pass |
| Forged denial non-authoritative | `record_credit_denial` → `ADVISORY_ONLY`, writes `unverified_denial_claim:` only (`finance-credit.ts:632-673`) | Pass |
| Second application idempotent | no pending-item guard (`finance-credit.ts:147-451`) | Fail (GOV-01) |
| 14-day fallback pays | adverse decision only; no scheduled item | Fail (GOV-03) |
| Debt durable | term loan persists and accrues (`finance.ts#accrueTermLoanInterest:427`) | Pass (source) |

## Complete trace

- **Public tool**: `request_credit`, `record_credit_denial`, `get_credit_status`, `repay_term_loan` (via finance tools), `get_lender_status`.
- **Handler**: a forged claim stores provenance under `UNVERIFIED_DENIAL_CLAIM_PREFIX` and returns `authoritative:false`; `commercialDenialOnRecord` ignores that prefix.
- **Engine mutation**: none from the forged claim; a second approved request would create a second scheduled item (GOV-01).
- **Night caller**: settlement and interest accrual run in the lending tail.
- **Observation**: denial/fallback reasons and caps disclosed; the advisory fallback is not presented as a payable instrument.
- **Ledger/NAV**: term-loan debt persists through tick and year boundary; NAV and covenants read it from the ledger.
- **Exact symbols**: `UNVERIFIED_DENIAL_CLAIM_PREFIX`, `record_credit_denial`, `creditProductAvailable`, `settleDueCreditDisbursements`, `accrueTermLoanInterest`.

## Findings

GOV-01 (Critical), GOV-03 (Medium), GOV-02 (High, cross-stage). No runtime probe was executed; no dispatcher success is claimed.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Post-remediation context: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
