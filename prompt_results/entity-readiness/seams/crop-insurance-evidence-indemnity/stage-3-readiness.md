# Stage 3 - Readiness

Verdict: **partially functional**.

`cropClaimReadiness` returns specific block reasons from persisted claim
fields, but its signature admits a caller-supplied `documentsFiled` boolean
that overrides the persisted `claimDocumentsComplete`.

## Evidence matrix

| Item | Value |
| --- | --- |
| Engine authority | `cropClaimReadiness` `src/farmbench/engine/insurance-engine.ts:864` |
| Reasons | `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold`, `ready` (`:847-861`) |
| Filed-state re-check | `insurance-night.ts:310-315` supplies `claimDocumentsFiledForCrop(...)` |
| Filing-time read | `insurance.ts:543-547` calls it without the override, so the persisted boolean is used |
| Observation | `report_crop_loss` data carries `ready`/`readiness` (`insurance.ts:585-586`); Night emits `INSURANCE_CLAIM_BLOCKED` plus a denial notice (`insurance-night.ts:322-338`) |
| Evidence class | source-verified |

## Trace

- Notice: `claimNoticeMet !== true` -> `late_notice` (`insurance-engine.ts:882`).
- Documents: `(documentsFiled ?? policy.claimDocumentsComplete) !== true` ->
  `missing_documents` (`:884`).
- Adjuster: `day < adjusterHoldUntilDay` -> `adjuster_hold` (`:887-892`).
- Coverage: the claim loss day must be inside the policy window and belong to
  the current year (`:870-881`).

The Night caller is safe today because it passes derived evidence. The engine
API itself is not fail-closed: any future caller passing `true` bypasses the
persisted documents. Recorded as CIE-06.
