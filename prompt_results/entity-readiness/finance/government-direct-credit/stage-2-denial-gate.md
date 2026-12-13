# Stage 2 - Denial gate

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Gate

`creditDecision(rating, amount, 'government_direct', prerequisites)` requires, in order:
1. `commercialDenialOnRecord === true`, else `COMMERCIAL_DENIAL_REQUIRED` and the guaranteed product is named as the fallback;
2. `commercialDenialScreen !== null`, else `NO_COMMERCIAL_DENIAL`;
3. `cashFlowProjectionFiled` and `farmPlanFiled`, else `FILING_REQUIRED`.

`commercialDenialScreen` is computed in the handler from `commercialDenialReason({workingCapitalRatio, debtToAsset, dscr})`, which are derived from state (cash, debt, NAV). The caller cannot set it.

## Authority of the denial marker

- The authoritative `commercial_denial:<product>` marker is written only by an adverse `request_credit` outcome on a commercial product (and never for `SUPPLIER_HOLD`).
- `record_credit_denial` writes only `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY` with `authoritative: false`, so a caller-forged denial cannot unlock the product.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Denial and filings are required | `credit.ts#creditDecision` 275-311 | source-verified |
| Screen is state-derived | `request_credit` 283-294 | source-verified |
| Caller claim is non-authoritative | `record_credit_denial` handler; `credit.ts#commercialDenialOnRecord` | source-verified |

## Verdict

Fully functional.
