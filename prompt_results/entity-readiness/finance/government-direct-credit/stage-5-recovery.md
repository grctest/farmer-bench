# Stage 5 — Recovery (government direct credit)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

A caller-forged denial claim is non-authoritative and a second *pending* application is rejected. But two underwriting authorities can disagree, the guaranteed fallback is advisory-only, and the duplicate guard is pending-only — a re-application after settlement can create a second loan in the same crop year.

## Gate levels

- **Exposed / Recoverable** — Pass: `record_credit_denial` writes `unverified_denial_claim:<product>` with `ADVISORY_ONLY` and `authoritative:false` (`finance-credit.ts:738-775`); `commercialDenialOnRecord` reads only `commercial_denial:` (`credit.ts:912`).
- **Effective** — Partial: `creditProductAvailable` is computed but only echoed as `availabilityReason`; `creditDecision` is the actual gate (`finance-credit.ts:311-335`). `creditProductAvailable` omits the filing checks, so it can report available while the decision denies `FILING_REQUIRED` (GOV-24-03).
- **Repeatable / Economical** — Partial: pending duplicate rejected (GOV-01 resolved), but post-settlement re-application is not blocked (GOV-24-08).
- **Observable** — Partial: denial reason, lag and enabling tool are disclosed, but the fallback does not pay (GOV-24-02) and the status lag can disagree (GOV-24-05).

## Complete trace

| Layer | Value | Exact source symbol | Evidence |
|---|---|---|---|
| Public tool | `request_credit`, `get_credit_status`, `record_credit_denial` | `finance-credit.ts#request_credit` (`:174`), `#record_credit_denial` (`:738`), `finance.ts#get_credit_status` (`:1262`) | source-verified |
| Handler | `hasPendingCreditDisbursement` → `DUPLICATE_CREDIT_REQUEST`; forged flags echoed; `availabilityReason` echoed from `creditProductAvailable`; decision from `creditDecision` | `finance-credit.ts#request_credit` `:209-251`, `:311-377` | source-verified |
| Engine mutation | `COMMERCIAL_DENIAL_PREFIX` / `UNVERIFIED_DENIAL_CLAIM_PREFIX` are distinct; `hasPendingCreditDisbursement` scans only `state.scheduled` | `credit.ts#COMMERCIAL_DENIAL_PREFIX` (`:837`), `#UNVERIFIED_DENIAL_CLAIM_PREFIX` (`:840`), `#hasPendingCreditDisbursement` (`:1014`) | source-verified |
| Night caller | `settleDueCreditDisbursements` removes the scheduled item after settlement; no product-level query remains | `finance.ts#settleDueCreditDisbursements` `:1026-1028` | source-verified |
| Observation | `get_credit_status` returns both `availability.reason` and the decision; denial returns `advisoryOnly`, `fallbackDisbursementScheduled` | `finance.ts#get_credit_status` `:1388-1445`; `finance-credit.ts#request_credit` `:360-377` | source-verified |
| Ledger effect | Forged denial writes no posting; a second approved request would post another cash/term-loan pair | `finance-credit.ts#record_credit_denial` `:757-774`; `finance.ts#issueTermLoan` `:476-493` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Forged denial prefix | `record_credit_denial` writes only `unverified_denial_claim:`; `commercialDenialOnRecord` ignores it | Pass |
| Second *pending* application | `DUPLICATE_CREDIT_REQUEST` from `hasPendingCreditDisbursement` | Pass |
| Second loan from duplicate id | `issueTermLoan` rejects an existing loan id | Pass |
| Post-settlement re-application | guard scans `state.scheduled` only; after settlement no record blocks a second `CRD-…` id in the same year | **Gap (GOV-24-08)** |
| One underwriting authority | `creditProductAvailable` computed and echoed, not used as the gate; omits filing checks | **Gap (GOV-24-03)** |
| Guaranteed fallback pays | returns `approved:false`, `advisoryOnly:true`, `fallbackDisbursementScheduled:false`; a second, ungated `request_credit(product='government_guaranteed')` is the only disbursement path | **Gap (GOV-24-02)** |

## Findings

- **GOV-24-03 (Low)** — two underwriting screens can disagree on `FILING_REQUIRED`.
- **GOV-24-02 (Medium)** — documented fallback does not disburse.
- **GOV-24-08 (Low)** — post-settlement re-application creates a second loan (residual, distinct from resolved GOV-01).

## Resolved since prior audit

- GOV-01 pending-duplicate guard — present, closed, not re-reported.
- Prior GOV-A / GOV-B re-derived: GOV-A persists as GOV-24-03 (now with the precise `FILING_REQUIRED` divergence); GOV-B persists as GOV-24-02 (advisory fallback still does not pay).
- Caller filing/rating flags echoed in `ignoredArgs`, calibrated caps, and Night settlement are unchanged.
