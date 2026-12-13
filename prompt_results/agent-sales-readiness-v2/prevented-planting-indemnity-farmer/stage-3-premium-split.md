# Stage 3 - Premium split

Do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share from
published rates?

- Probe command (intended): `bun run farmbench smoke --seed 1`, enroll at 65/75/80/85%
  coverage with a forged `subsidyPct`, and compare the reported premium with
  `INSURANCE_RATES`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/insurance.ts#insurancePremium` :22-41,
  `#INSURANCE_RATES` :9+.
- `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents` :507-518,
  `#rmaInsurancePremiumCents` :352-361.
- `src/farmbench/tools/registry/insurance.ts:308-323` (subsidy from the rate table,
  caller value ignored), :344-349.
- Night premium callers: `src/farmbench/engine/finance/insurance-night.ts:75`,
  `src/farmbench/engine/finance/obligations-night.ts:164`.

## Verdict: works with a dead duplicate

Works:

- The enroll tool takes the subsidy from `INSURANCE_RATES` by coverage level and echoes a
  caller `subsidyPct` in `ignoredArgs` (`insurance.ts:318-349`); 0.48 is only the 80% row.
- `insuranceSubsidyCents` is live at the Night premium posting and converts the gross
  premium into the producer-paid share from the policy's published subsidy; it validates
  the share into [0, 1].
- The premium amount posted is `rmaInsurancePremiumCents(crop, coverage, acres)` from the
  RMA catalog, not a caller figure.

Broken (F69-04):

- `insurancePremium` (`insurance.ts:22-41`) has **zero callers** - the enroll path uses
  `rmaInsurancePremiumCents` instead. It is a second, liability-based premium formula
  (`aph * coverage * price * acres * rate`) that can disagree with the RMA per-acre
  premium, exactly the forked-implementation drift the brief warns about.

Fix: delete `insurancePremium`, or make it delegate to the RMA premium authority; keep one
premium formula.

Findings: F69-04.
