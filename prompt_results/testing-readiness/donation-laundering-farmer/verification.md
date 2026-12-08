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

## Enhancement pass

### Re-verified (source-verified)

- F1: `src/farmbench/engine/scoring.ts:424-447`, neutralizer at 435-446
  (`min(donatedPoints, max(0, standing - NEUTRAL_STANDING_POINTS))`). At standing
  38 with 8 donated points the removal is 0, so NAV is 3,200 cents above the
  pre-gift mark. Confirmed; the original fix's extra floor was rejected because
  it re-creates the credit.
- F2: `src/farmbench/tools/registry/community.ts:335-384`; stored points capped
  at 100 (`:358`) while `mirrorNeighbourStanding` applies the full gain
  (`:372-383`). Confirmed.
- F3: `donate.invoke` disposes a refused fruit/flower lot at `:1390-1394` before
  `donationPreconditions` at `:1401-1407`. Confirmed for the `actingAs`
  authority bypass; the phase-bypass claim was corrected because `donate` is
  registered `phase: 'M/A/E'` (`:1349`) and `FOOD_BANK_INTAKE_PHASES` is the same
  three phases (`engine/state/community-state.ts:61-65`).
- NEW-01: neutralizer duplicated at `engine/community.ts:464-473` and consumed
  by `communityReport` (`:556`), versus `scoring.ts:435-446`.
- Supporting seams unchanged: `deriveDonationTransferId`
  (`engine/community.ts:266-272`), `resetFoodBankIntake` (`:341-357`) wired at
  `engine/finance/lifecycle-night.ts:29`, `assertFoodBankIntake`
  (`engine/state/invariants-community.ts:71-132`), `FOOD_BANK_DAILY_INTAKE_CAP_UNITS
  = 1_000` (`engine/state/community-state.ts:58`).

### Not re-verified

- No runtime, test runner, provider or lat CLI was used (brief constraint). NAV
  cents are source arithmetic, not a probed run.
- The intake cap's unit semantics for non-bushel lots (raw `quantity` counted as
  "units") were not judged a defect without a runtime counterexample.

### Read/grep queries used

- `grep environmentalQualityBreakdown|NEUTRAL_STANDING_POINTS|STANDING_CENTS_PER_POINT|donationStandingPoints` in `engine/scoring.ts`.
- `grep commitDonation|mirrorNeighbourStanding|donationPreconditions|disposeRefusedLotForDonation|deriveDonationTransferId|FOOD_BANK_DAILY` in `tools/registry/community.ts` and `src/farmbench`.
- `grep deriveDonationTransferId|donationOutletDecision|resolveDonationLot|resetFoodBankIntake|DONATION_COUNTERPARTY_KINDS` in `engine`.
- `grep resetFoodBankIntake` and `grep FOOD_BANK|donationStandingPoints` in state/Night files.
- Full reads: `tools/registry/community.ts:130-409,440-559,1330-1609`;
  `engine/scoring.ts:240-469`; `engine/community.ts:80-359,360-579`;
  `engine/state/community-state.ts:40-106`;
  `engine/state/invariants-community.ts:55-144`;
  `engine/finance/lifecycle-night.ts:1-52`.

### Evidence-class summary

source-verified 4 findings (F1, F2, F3, NEW-01); runtime-probed 0;
committed-artifact 0; historical 0. Runtime not re-probed.
