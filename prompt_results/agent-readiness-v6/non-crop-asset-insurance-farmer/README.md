# Non-crop asset-insurance farmer audit

Narrow strategy: insure buildings and machinery under a non-crop policy, then test premium, coinsurance, notice, inspection and lapse on an actual asset loss.

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current ruleset**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Overall verdict

**Partially functional -> Partially functional** (enhanced verdict unchanged).

Enhancement pass: 3 confirmed (INS-01, INS-02, INS-03), 1 corrected (INS-04 scope), 0 invalidated, 2 new (NEW-01, NEW-02).

Technical result: policy registration, premium posting, coinsurance arithmetic and once-only claim markers exist in source. The asset policy is not yet a trustworthy enterprise: an inspection helper has no live caller, the claim notice clock trusts a caller-supplied loss day, a mere owned asset can be treated as a total loss, and a lapsed policy can be re-enrolled without paying a premium.

Economic result: **not verifiable from source alone.** No fixed-seed 365-day run was probed. The presence of a critical claim-evidence gap means source-level economics cannot be treated as sound even if a run were profitable.

## Index

- [stage-1-policy-authority.md](stage-1-policy-authority.md)
- [stage-2-inspection.md](stage-2-inspection.md)
- [stage-3-loss.md](stage-3-loss.md)
- [stage-4-claim.md](stage-4-claim.md)
- [stage-5-lapse.md](stage-5-lapse.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime-probed claim is made.
