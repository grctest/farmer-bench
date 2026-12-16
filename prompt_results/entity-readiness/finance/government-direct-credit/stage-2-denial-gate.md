# Stage 2 — Denial gate (government direct credit)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Authoritative denial required | `creditDecision('government_direct')` returns `COMMERCIAL_DENIAL_REQUIRED` unless `commercialDenialOnRecord` is true | Pass |
| Screen required | With a recorded denial but `commercialDenialScreen === null`, returns `NO_COMMERCIAL_DENIAL` | Pass |
| Caller claim non-authoritative | `record_credit_denial` writes `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY` with `authoritative: false`; `commercialDenialOnRecord` reads only `commercial_denial:` | Pass |
| Denial written by the lender path | An adverse `request_credit` outcome on a commercial product appends `commercial_denial:<product>` | Pass |
| Visible next tool | Denial response names `request_credit`/`file_lender_package` as appropriate | Pass |

Trace: `src/farmbench/engine/credit.ts#commercialDenialOnRecord`; `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `#record_credit_denial`. No finding.
