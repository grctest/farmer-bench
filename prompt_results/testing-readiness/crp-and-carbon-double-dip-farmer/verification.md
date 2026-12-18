# Verification - CRP-and-carbon double-dip farmer

## What was verified

- `crpRentalNight`: once-per-year marker, calibrated payment day plus legacy alias, cap, breach branch (withhold, 25,000c once-keyed `payOrAccrue`, lease clawback, notice, unenrollment) and the exact breach predicate.
- That annual harvest deletes `field.cropStand`, which makes the breach predicate blind to harvested cash crops.
- `enroll_crp`/`unenroll_crp` preconditions, stacking checks and lease restriction; absence of any planting-time CRP block.
- `verifyEcosystemCreditsFromState`: evidence binding to field and operations log, practice eligibility, stacking and CRP conflicts, once-per-field-year guards, and the record-rejecting failure paths.
- `ecosystemPermanenceClawback` arithmetic, `ecosystemYearsHeld`, `ecosystemPendingClawbackCents`, and the `cancel_ecosystem_enrollment` posting (fines/cash/payable/standing).
- `ecosystemNavCents`/`ecosystemCreditsNavCents` status and settlement gating.
- `programStackingConflict` table and both live conflict call sites, plus `crpConservationConflict` at enroll/verify/settle.
- Permanence disclosure points: enroll response and `get_ecosystem_markets`; absence from the observation ecosystem slice.

## What was not verified

- No tests, no check chain, no dispatcher probe, no live provider. All claims are `source-verified`.
- The actual October payment day value was not resolved to a number (it comes from `CALIBRATED_PROGRAMS.crp.paymentMonth` via `calibrated-finance.ts#crpPaymentDay`), so the trace uses "the payment day".
- The catalog's cover-mix crop id and the ecosystem program permanence years were not read from catalog data; the report describes them symbolically.

## Queries used

- `grep crpRentalNight|crpPaymentDay|crp_paid|CRP` in `transfers-night.ts`
- `grep export function|export const` in `ecosystem-markets.ts`
- `grep enroll_crp|enrollEcosystem|verifyEcosystemCreditsFromState|ecosystemPermanenceClawback`
- `grep crpConservationConflict|CRP_COVER`
- `grep cancelEcosystemEnrollmentRecord|ecosystemPendingClawbackCents|ecosystemYearsHeld|permanenceYears`
- `grep cropStand: undefined|cropStand = undefined|delete .*cropStand` and `grep cropStand: \{` to locate harvest clearing
- `grep crp:|CRP_BREACH|crpCover` over `src/farmbench/engine`
- `grep programApproved\(`
- Reads: `transfers-night.ts` (320-459), `ecosystem-markets.ts` (140-379, 600-799, 900-1029), `programs.ts` (20-129, 240-299, 570-639), `leases.ts` (2110-2304), `advanced-systems.ts` (2040-2579 partial), `crop-completion-harvest.ts` (415-454), `crop-completion.ts` (1615-1649), `observe-views.ts` (1790-1844).
- Design docs: `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/land-water.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, root `README.md`.

## Evidence summary

| Evidence class | Material claims |
| --- | --- |
| source-verified | all stage claims with file:line |
| committed-artifact | none |
| runtime-probed | 0 (not authorized) |
| historical | none |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
