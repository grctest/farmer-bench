# Verification record: CRP (`crp`)

## What was checked and how

- Method: source-first static audit of the current tree. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Claim labels: **source-verified** for all current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/tools/registry/leases.ts` (`enroll_crp` `:2125-2262`, `unenroll_crp` `:2267`)
- `src/farmbench/engine/finance/transfers-night.ts` (`crpPaymentDay` `:328`, `crpRentalNight` `:349-460`)
- `src/farmbench/engine/calibrated-finance.ts` (`CALIBRATED_PROGRAMS.crp` `:356-364`, `crpPaymentDay` `:395`, `crpAnnualPaymentCents` `:416`)
- `src/farmbench/engine/programs.ts` (`crpPaidKey` `:246`, `crpEnrollmentGateCode` `:718`, `crpEnrollmentEffects` `:729`, `postFsaArcPlc` `:1489`)
- `src/farmbench/tools/registry/programs.ts` (`apply_grant` CRP redirect `:529-546`)
- `src/farmbench/tools/registry/observe.ts` (`get_programs` `:1304-1410`)
- `src/farmbench/tools/registry-work-order-planting.ts` (`crp_planting` `:845-860`)
- `src/farmbench/catalog/data/parcels.json:52-56`

## Limits

- No 365-day run proves repeatability; stage 8 stays Not verifiable.
- Economic viability is a projection from published rates, not a run result.
