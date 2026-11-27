# Stage 5: Sale resolution

**Auditor question.** Trace resolveCertificationSale; is the premium actually paid through the public tool?

## Design claim

A certified sale through `sell_spot`/`sell_product` should pay the premium.

## Source-verified evidence

`engine/certifications.ts#resolveCertificationSale` (`:884-1040`) filters active applications by crop and outlet, computes an eligible premium, then recomputes with `requireRecords:true`; `paidPct = fraudCaught ? 0 : premiumPct`. It also suspends the application, records a `certification_fraud` violation and posts a notice/fine when an audit fires and records are incomplete. Public tool mapping: `apply_certification`, `log_certification_record`, `sell_spot`, `sell_product` (`tools/registry.ts`).

## Runtime / artifact evidence

Committed `certification_welfare_sale` scenario shows `sell_spot` code `OK` and cash flow (artifact-backed); no independent dispatcher replay was performed here.

## Verdict

**WORKS — paid through public sale tools with a fail-closed premium when records fail.**

## Fix

None.

