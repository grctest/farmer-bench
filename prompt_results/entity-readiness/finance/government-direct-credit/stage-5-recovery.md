# Stage 5 - Recovery

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Caller-forged denial

`record_credit_denial` writes `unverified_denial_claim:<product>` and returns
`ADVISORY_ONLY` (`authoritative: false`). `commercialDenialOnRecord` reads only
`commercial_denial:` markers, so the forged claim changes no gate. The authoritative marker
is written solely by an adverse commercial request outcome.

## Second application

- While a disbursement for the product is pending, `hasPendingCreditDisbursement` refuses
  with `DUPLICATE_CREDIT_REQUEST` and the pending id/due day.
- After the disbursement settles, the pending check no longer applies, and `request_credit`
  can approve another loan for the same product in the same year. Each loan is balanced
  (cash + debt), so this is not a ledger mint, but the per-product cap is per loan, not
  aggregate, and the guard message's "per product per year" rule is not enforced
  (GOV-07).
- Ids cannot collide: the persisted `credit_request_seq` and `uniqueId` over `scheduled`.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Forged denial is non-authoritative | `record_credit_denial`; `commercialDenialOnRecord` | source-verified |
| Pending duplicates are refused | `request_credit` 208-226 | source-verified |
| Post-disbursement repeat is allowed | absence of an aggregate check | source-verified |

## Verdict

Partially functional: forged-denial recovery is sound; aggregate exposure is not bounded.
