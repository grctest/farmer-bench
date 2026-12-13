# Stage 3 - Claim readiness

Program path: `report_crop_loss` -> `cropClaimReadiness` -> year-end
`insuranceSettlementNight`.

Design intent: [[lat.md/information-programs.md#Insurance]] - crop losses use
`report_crop_loss` for the 72-hour notice, a provisional adjuster hold, and
document completion; year-end settlement enforces the workflow with
`cropClaimReadiness`.

## Source verification

- `cropClaimReadiness`
  ([[src/farmbench/engine/insurance-engine.ts#cropClaimReadiness]], insurance-engine.ts:1160-1186)
  fails closed in order: `no_claim` (no coverage for the loss day, wrong claim
  year, or no loss/report day), `late_notice` (`claimNoticeMet !== true`),
  `missing_documents` (`claimDocumentsComplete !== true` or a state-derived
  `documentsFiled === false`), `adjuster_hold` (`day < adjusterHoldUntilDay`).
  Only then `ready`.
- `report_crop_loss` (registry/insurance.ts:419-687) derives
  `documentsComplete` from [[src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop]]
  (insurance-engine.ts:1076-1092) - filed acreage report plus a proof document
  for the crop - and echoes caller `documentsComplete`, `yearIndex`,
  `reportedDay` and a superseded `lossDay` in `ignoredArgs`
  (registry/insurance.ts:500-519). It refuses cancelled/lapsed policies
  (:462-487), a second claim in the same year (:488-499), future or pre-day
  report/loss dates (:538-570) and a loss before the coverage start (:571-586).
- Settlement ([[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]],
  insurance-night.ts:131-377) re-derives `claimDocumentsFiledForCrop`
  (:310-315), denies with a recorded `INSURANCE_CLAIM_DENIED` notice when not
  ready (:316-338), and pays indemnity only on the measured shortfall against
  `APH x coverage` (:268, :340-359). A fraud audit denies indemnity and fines
  25% of premium when insured acres exceed planted acres by 5%
  (insurance-night.ts:169-259).

## State effect (source-derived)

A free-text proof with no acreage report cannot make `documentsComplete`
true, so `report_crop_loss` returns `MISSING_DOCUMENT` and writes no policy
claim fields. If a claim is recorded but the documents are later found
incomplete, settlement denies the indemnity and records the denial - it does
not pay.

## Caveat

The readiness gate substantiates documents, not a loss event: `report_crop_loss`
accepts a caller `lossDay` up to the current day without requiring a recorded
event, and the proof document can be filed from any current-year field event
(see `stage-document-closure.md`). This matches the documented "recorded field
event" intent only as far as the closure route enforces it.

## Verdict

Effective. Runtime not re-probed.
