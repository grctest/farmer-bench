# Stage 3: Readiness

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `report_crop_loss`, `get_insurance_status`, day-365 Night settlement | `insurance.ts`; `insurance-night.ts:140-344` |
| Reachable | A persisted claim on the policy | `insurance-engine.ts:1134-1140` |
| Executed | `cropClaimReadiness` checks coverage day, claim year, notice, documents and adjuster hold | `insurance-engine.ts:1128-1154` |
| Effective | Settlement blocks with a specific reason before any posting | `insurance-night.ts:310-338` |
| Observable | `INSURANCE_CLAIM_BLOCKED` plus a denial notice naming the reason | `insurance-night.ts:322-337` |
| Settled | No cash when blocked | same |
| Repeatable | Policy stamped `settledYear` either way | `insurance-night.ts:317-321`, `:340-344` |

## Trace and notes

- The 72-hour notice is derived from `rmaClaimTimeliness` plus `CROP_CLAIM_NOTICE_DAYS` (`insurance-engine.ts:1091-1098`).
- `reportCropLossNotice` persists `claimDocumentsComplete` from a caller boolean (`:1098`), but readiness also receives the state-derived `documentsFiled` check at settlement (`insurance-night.ts:310-315`), so a caller flag alone cannot unlock payment. The persisted flag is still caller-controlled evidence (Low, F-03).
- Readiness is evaluated at day 365 in the Night pass, and a blocked claim is settled at zero rather than left open.

Findings: F-03 (Low).
