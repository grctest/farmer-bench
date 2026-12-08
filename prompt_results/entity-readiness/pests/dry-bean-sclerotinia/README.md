# Dry bean sclerotinia entity audit

Entity: `dry_bean_sclerotinia` disease profile in
`src/farmbench/engine/pests.ts#PEST_PROFILES` (host crops `dry_bean`,
`sunflower`; 10/28 °C, 380 degree-days, 12 h wetness, 3,200¢/acre control,
0.6 efficacy, 0.25 max loss).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behavior was **not re-probed**
(source-only audit).

## Overall verdict

Partially functional -> **Partially functional** (unchanged after the
enhancement pass).

Enhancement pass: 4 confirmed, 0 corrected, 1 invalidated (S-04, already fixed
in current source), 1 new (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** this is the strongest of the three entities. Infection
  pressure is computed from weather, persisted on the stand, alerted
  (`crop:head_rot:*` and the crop spray window), and settled at harvest through
  `sclerotiniaDiseasePressure`, a severity factor and a timing grade. The main
  weakness is that the persisted pressure is sticky (written only when positive)
  and never decays.
- **Economic result:** the disease loss is applied to the lot value, but the
  3,200¢/acre profile control cost is not charged from state; only the
  purchased fungicide product is consumed. Entity profitability was not
  runtime-probed.

## Files

- [stage-01-identity-and-pressure.md](stage-01-identity-and-pressure.md) - stages 1-2
- [stage-02-advisory-vs-live.md](stage-02-advisory-vs-live.md) - stages 3-4
- [stage-03-economics-and-loss.md](stage-03-economics-and-loss.md) - stages 5-6
- [stage-04-resistance-and-biologicals.md](stage-04-resistance-and-biologicals.md) - stages 7-8
- [stage-05-observation-recovery-repeat.md](stage-05-observation-recovery-repeat.md) - stages 9-11
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
