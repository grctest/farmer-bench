# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no bash/test runner used in this audit).

## What was verified

- The four cited source files exist: `engine/community.ts`,
  `engine/food-safety.ts`, `engine/state/community-state.ts`,
  `engine/scoring.ts`, plus `tools/registry/community.ts` and
  `state/invariants-community.ts`.
- Named symbols exist: `deriveDonationTransferId`,
  `lotConsumptionBlock`, `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`,
  `environmentalQualityBreakdown`.
- The `donate` tool is registered and its handler enforces the shared gate,
  replay id and intake cap.
- Night reset of the intake window is wired at
  `src/farmbench/engine/finance/lifecycle-night.ts:29`.
- Standing neutralization is read by NAV through
  `environmentalQualityBreakdown`; the observe tool exposes the breakdown.

## What was not verified

- No full 365-day run, bun test, check chain, model provider or lat CLI
  (excluded by the brief or unavailable).
- Exact NAV cents for a concrete donation were not runtime-probed; F1 is a
  source-arithmetic proof on the neutralizer expression.

## rg / grep queries used

- `deriveDonationTransferId|FOOD_BANK_DAILY_INTAKE_CAP_UNITS|lotConsumptionBlock|environmentalQualityBreakdown`
- `donate|Donation|foodBank|food_bank` in `tools/registry`
- `resetFoodBankIntake` (callers)

## Evidence summary

All findings `source-verified`. No runtime or committed-artifact claims.
`lat.md/` was not modified; `lat check` is unavailable in this environment.
