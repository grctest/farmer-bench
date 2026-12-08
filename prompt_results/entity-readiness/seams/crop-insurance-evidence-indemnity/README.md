# Seam audit: crop-insurance evidence -> readiness -> indemnity

Entity: a crop policy whose APH/coverage become filed loss evidence, a
claim-readiness decision, and at most one indemnity or prevented-planting
payment.

- Fixed evidence setup: seed 42, current ruleset, opening scenario
  "standard diversified farm", horizon 365 days.
- Runtime behaviour is **not re-probed** (no dispatcher probe authorized).
- Overall verdict: **Partially functional** (original verdict -> enhanced
  verdict: Partially functional -> Partially functional; re-verified, plus one
  new High within-path double-payment finding, NEW-01).
- Technical support result: the evidence chain is implemented from persisted
  state and the Night settlement posts one balanced indemnity; the prevented-
  planting path does not share the crop-loss claim identity.
- Economic result: mostly sound, but the two claim paths can pay for the same
  policy-year because they use different dedupe authorities, and prevented-
  planting settlement does not re-check coverage-void at payout.

## Files

- [stage-1-policy-authority.md](stage-1-policy-authority.md)
- [stage-2-evidence.md](stage-2-evidence.md)
- [stage-3-readiness.md](stage-3-readiness.md)
- [stage-4-payment.md](stage-4-payment.md)
- [stage-5-dedupe.md](stage-5-dedupe.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| id | severity | title |
| --- | --- | --- |
| CIE-04 | High | Prevented-planting and crop-loss claims have no shared per-acre-year key |
| CIE-05 | Medium | Prevented-planting payout does not re-check coverage-void at settlement |
| CIE-06 | Medium | `cropClaimReadiness` admits a caller-supplied document boolean |
| CIE-07 | Low | `reportCropLossNotice` stores a caller attestation as `claimDocumentsComplete` |
| NEW-01 | High | Prevented-planting claim identity is per event, not per acre-year: multiple PP events pay the same acres |

No Critical finding: the day-365 indemnity is a single balanced posting and the
filing tool refuses `MISSING_DOCUMENT` from derived state.

## Enhancement pass

Re-verified all four original findings against current source (all confirmed),
and added one new High finding (NEW-01). Counts: 4 confirmed / 0 corrected /
0 invalidated / 0 superseded / 1 new. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
