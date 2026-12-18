# Stage 2 — Denial gate (government direct credit)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

`creditDecision('government_direct')` enforces the denial gate and the calibrated screen presence. But the sibling `government_direct_ownership` product bypasses the gate even though it is listed in `REQUIRES_COMMERCIAL_DENIAL`, the calibrated commercial-denial screen never actually denies a commercial application, and a caller-forged denial claim is non-authoritative (correct).

## Gate levels

- **Exposed** — Pass: authoritative denial is written only by an adverse commercial `request_credit` outcome (`finance-credit.ts:336-357`). The read-only `record_credit_denial` tool writes `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY` with `authoritative: false` (`:738-775`).
- **Reachable** — Partial: with an A/B rating the calibrated denial screen is computed (`commercialDenialReason`) but `creditDecision` ignores it for commercial products, so the only writer of `commercial_denial:<product>` is a rating-C `equipment_term` request (GOV-24-07).
- **Executed / Effective** — Partial: gate enforced for `government_direct` only; `government_direct_ownership` is approved without it (GOV-24-01).
- **Observable / Recoverable** — Pass: denial reasons and `enablingTool` are returned; `commercialDenialOnRecord` reads only `commercial_denial:` (`credit.ts:912`), so `record_credit_denial` cannot unlock underwriting.

## Complete trace

| Layer | Value | Exact source symbol | Evidence |
|---|---|---|---|
| Public tool | `request_credit`, `record_credit_denial`, `get_credit_status` | `finance-credit.ts#request_credit` (`:174`), `#record_credit_denial` (`:738`), `finance.ts#get_credit_status` (`:1262`) | source-verified |
| Handler | Derives `denialOnRecord`, `screen`, filing flags from state; writes `commercial_denial:<product>` only when a commercial product is denied for a reason other than `SUPPLIER_HOLD` | `finance-credit.ts#request_credit` `:279-310`, `:336-357` | source-verified |
| Engine mutation | `creditDecision` checks `commercialDenialOnRecord !== true` and `commercialDenialScreen === null`; `creditProductAvailable` checks `requiresCommercialDenial` | `credit.ts#creditDecision` `:401-431`, `#creditProductAvailable` `:779-810` | source-verified |
| Night caller | none at the gate (underwriting is tool-time; the Night tail only settles approved disbursements) | `lending-night.ts#interestAccrualNight` `:90` | source-verified |
| Observation | `get_credit_status` publishes `denialOnRecord`, `commercialDenialScreen`, `availabilityReason`; denial response names `enablingTool` | `finance.ts#get_credit_status` `:1278-1281`, `:1380-1445`; `finance-credit.ts#creditDenialEnablingTool` (`:151`) | source-verified |
| Ledger effect | none on a denial (no guarantee fee for commercial products; fee branch is `government_guaranteed` only) | `finance-credit.ts#request_credit` `:416-489` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Authoritative denial required | `creditDecision('government_direct')` → `COMMERCIAL_DENIAL_REQUIRED` unless `commercialDenialOnRecord === true` (`credit.ts:401-409`) | Pass |
| Screen presence | `commercialDenialScreen === null` → `NO_COMMERCIAL_DENIAL` (`credit.ts:411-419`) | Pass |
| Forged claim non-authoritative | `record_credit_denial` writes `unverified_denial_claim:`, returns `authoritative:false`; `commercialDenialOnRecord` ignores it | Pass |
| Denial written by lender path | only adverse commercial `request_credit` outcome appends `commercial_denial:<product>` (`finance-credit.ts:339-347`) | Pass (but see GOV-24-07) |
| Calibrated screen denies commercial credit | `commercialDenialReason` is computed in the handler and passed as a prerequisite, but `creditDecision` never reads it for `equipment_term`/`dealer_financing`/`supplier_credit` | **Gap (GOV-24-07)** |
| All denial-gated products gated | `REQUIRES_COMMERCIAL_DENIAL = {government_direct, government_direct_ownership}` (`credit.ts:44`), but `creditDecision` only checks `product === 'government_direct'`; `government_direct_ownership` approves at A/B with no denial | **Gap (GOV-24-01)** |
| Next enabling tool disclosed | `creditDenialEnablingTool` maps reasons to `request_credit`/`file_lender_package`/`clear_supplier_hold`/`build_structure` | Pass |

## Reachability note (source-derived)

A C-rated farm requesting `equipment_term` is denied `RATING_TOO_LOW`, which writes `commercial_denial:equipment_term`; after a verified projection and filed plan, `government_direct` becomes approvable. An A/B-rated farm that fails the calibrated working-capital/DSCR screen is nevertheless approved for commercial credit, so no denial marker is written and `government_direct` is unreachable. No runtime probe was run to confirm dispatcher admission.

## Findings

- **GOV-24-01 (High)** — `government_direct_ownership` bypasses the denial gate in `creditDecision`.
- **GOV-24-07 (Medium)** — calibrated commercial-denial screen never denies a commercial application.

## Resolved since prior audit

- Caller-forged denial (`record_credit_denial`) is non-authoritative — unchanged, no re-report.
- Prior GOV-02 note ("supplier hold writes an authoritative commercial denial"): **not present in current source** — `record_returned_payment` writes `SUPPLIER_HOLD_PREFIX` and a rating event only; the sole `commercial_denial:` writer is an adverse commercial `request_credit`. Cross-checked, not open.
