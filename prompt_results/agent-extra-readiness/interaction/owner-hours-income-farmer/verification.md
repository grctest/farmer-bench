# Verification

## Fixed setup

- Seed: 42 (brief fixes 42; persona example `--seed 1`)
- Ruleset: `realism_v1`
- Opening scenario: `standard diversified farm`
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no model provider)

## What was verified

- `get_owner_status` exposes `hoursWorked`, fatigue, stress, sleep debt, band,
  slip rate and rest recommendation (`wellbeing-system.ts:325-349`, `:400-424`;
  `tools/registry/observe.ts:1700-1712`).
- `record_ancillary_income` is registered and provider-visible, phase `M/A/E`
  (`finance.ts:2383-2388`).
- Wage settlement uses `offFarmWageCents` and `ancillaryIncomeCents`
  (`ancillary-income.ts:54-104`; `finance.ts:2553-2559`).
- The hour guard is conditional on `ownerHours` being supplied or
  `offFarmHours > 0` (`finance.ts:2540-2552`).
- Custom work requires `completedHarvestWorkEvidence` (`finance.ts:178-206`,
  `:2509-2522`).
- Phase and season caps truncate the recorded amount and are published in the
  response (`ancillary-income.ts:36-79`; `finance.ts:2578-2590`,
  `:2797-2817`).

## What was not verified

- No runtime season or dispatcher probe was executed, so no observed payout or
  rejection sequence is claimed.
- Owner fatigue after ancillary work is not observed because the handler does
  not write it (F04-2).

## Search queries used

- `rg "get_owner_status|ownerStatusPayload|record_ancillary_income" src/farmbench`
- `rg "record_ancillary_income|ownerHourConflict|offFarmWageCents|cappedAncillaryIncomeCents|seasonAncillaryRemainingCents|completedHarvestWorkEvidence" src/farmbench/tools/registry/finance.ts`
- `rg "enterpriseId" src/farmbench` (context for shared helpers)

## Evidence summary

Source-verified: 4 findings (2 Medium, 2 Low). Caps and settlement are
functional; the owner-hour bound is the weak seam.
