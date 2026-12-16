# Verification - organic

## Checked

- Source-first document read.
- Current source: `certifications.json` organic row, `certifications.ts` (`certificationStatus`, `certificationUnreachableThisRun`, `certificationCoversCrop`, `certificationPremiumPct`, `certificationRecordsComplete`, `resolveCertificationSale`, `certificationAuditFires`, `suspendCertification`, `reinstateCertification`, `certificationDaysRemaining`, `certificationDaysUntilReinstatement`), `observe-views.ts#salesView`, `reputation.ts#regulatorStandingView`, `lending-night.ts` audit hook.

## Not checked

- No test/provider/dispatcher probe. The 18% premium is unreachable in-run by design; the 9% transitional premium at outlet level is unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
