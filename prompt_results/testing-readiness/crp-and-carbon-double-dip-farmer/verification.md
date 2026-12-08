# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no bash/test runner used in this audit).

## What was verified

- Cited source files exist: `engine/finance/transfers-night.ts`,
  `engine/ecosystem-markets.ts`, `engine/programs.ts`, `engine/observe.ts`.
- Named symbols exist: `crpRentalNight`, `verifyEcosystemCreditsFromState`,
  `ecosystemPermanenceClawback`, `ecosystemNavCents`, `programStackingConflict`,
  `programApproved`, `buildObservation`.
- Night wiring: `crpRentalNight` from `src/farmbench/engine/finance-system.ts:189`.
- CRP withholding/unenrolment and fine path read at
  `transfers-night.ts:343-447`.
- Ecosystem verification fails closed on invalid/missing evidence and on
  stacking conflict (`ecosystem-markets.ts:498-578`).
- Permanence clawback returns `paid × 2` on early cancel
  (`ecosystem-markets.ts:784-823`).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- Whether a harvested cash-crop stand still carries `cropStand` at CRP payment
  day was not established; F2 is stated only for the certain `failed` exemption.
- No runtime NAV numbers; F3 is a source reading of the NAV fold.

## rg / grep queries used

- `crpRentalNight`
- `verifyEcosystemCreditsFromState|ecosystemPermanenceClawback|ecosystemNavCents|programStackingConflict|programApproved`
- `PROGRAM_CONFLICT|permanence|Permanence` in `programs.ts` / `ecosystem-markets.ts`
- `permanence|clawback` in `src/farmbench/engine/observe*.ts` (no matches)

## Evidence summary

All findings `source-verified`. No runtime or committed-artifact claims.
`lat.md/` was not modified; `lat check` is unavailable in this environment.

## Enhancement pass

- Re-verified: `transfers-night.ts:299-307` (failed-stand exemption) and `:343-447`
  (breach/fine/unenrol/payment); `crop-completion-harvest.ts:221-223` (harvest removes
  `cropStand`, records `fieldHistory`); `registry-work-order-planting.ts:808-820`
  (planting on CRP records a violation); `observe-views.ts:1280-1298` (no permanence or
  clawback in observation); `ecosystem-markets.ts:581-598,772-781,836-847` (NAV bucket,
  pending clawback) and `scoring.ts:155,157-170` (catalog and fallback pricers);
  `programs.ts:730-761` (acreage helper) with `tests/programs-authority.test.ts:23,150-157`
  as its only consumer.
- Newly established: a harvested non-perennial stand leaves no `cropStand`, so
  `crpCoverCashCropBreached` cannot see it (NEW-01); the CRP acreage-exclusion helper is
  production-dead (NEW-02).
- Not re-verified: a 365-day run, actual payment-day outcomes, or NAV numbers. Runtime not
  re-probed.
- Evidence classes: source-verified only. Counts: confirmed 3, corrected 0,
  invalidated 0, new 2.
