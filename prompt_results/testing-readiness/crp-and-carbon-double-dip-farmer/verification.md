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
