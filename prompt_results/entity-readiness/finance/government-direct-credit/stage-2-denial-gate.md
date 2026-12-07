# Stage 2 — Denial gate

**Stage verdict: partially functional.**

`creditDecision` requires a recorded commercial denial and a current adverse screen for government direct, and only an adverse `request_credit` writes the authoritative denial. The guaranteed fallback named on refusal is advisory only.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` (`finance-credit.ts:156`); advisory `record_credit_denial` (`finance-credit.ts:704`). |
| Reachable | Denial record is written by a denied commercial product request (`finance-credit.ts:317-328`). |
| Executed | `creditDecision` (`credit.ts:259-358`); handler `finance-credit.ts:297-316`. |
| Effective | `government_direct`: no denial → refused `COMMERCIAL_DENIAL_REQUIRED`; `commercialDenialScreen === null` → refused `NO_COMMERCIAL_DENIAL`; missing filings → `FILING_REQUIRED`; else approved (`credit.ts:275-312`). |
| Observable | Refusal data includes `reason`, `product:'government_guaranteed'`, `lagDays`, `denialOnRecord`, `fsaFallbackProduct`, `advisoryOnly:true`, `fallbackDisbursementScheduled:false` (`finance-credit.ts:339-355`). |
| Settled | Refusal posts nothing (except a guarantee fee on an approved path). |
| Repeatable | Denial marker persists in applications and is not cleared. |

## Trace

- Authority: `commercialDenialOnRecord` checks for any `commercial_denial:` entry (`credit.ts:786-792`).
- Writer: only the denied-request branch for `COMMERCIAL_CREDIT_PRODUCTS` writes `commercial_denial:<product>` (`finance-credit.ts:317-328`); `record_credit_denial` writes `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY` (`finance-credit.ts:721-740`).
- Fallback: `creditDecision` returns `product:'government_guaranteed'` with `CREDIT_FALLBACK_ADVISORY_LAG_DAYS` but the handler returns `CREDIT_DENIED` and schedules nothing (`finance-credit.ts:317-356`).

## Assessment

The denial gate is state-bound and a caller-forged denial claim cannot substitute for it. The fallback is not disbursed (GOV-01), and the denial marker is not scoped by product or year (GOV-05).
