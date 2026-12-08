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

## Enhancement pass

Re-verified against current source:

- F04-1: guard `finance.ts:2540-2552`; `accept_custom_job` uses
  `customJobOwnerHours` unconditionally (`engine/custom-job-market.ts:379-391`)
  - confirmed; fix improved because the caller-declared `ownerHours` is still
  the only checked value.
- F04-2: `OWNER_ANCILLARY_HOURS_AVAILABLE` (`finance.ts:157,2540`),
  `ownerHoursForState` (`engine/scheduler/capacity.ts:522-540`),
  `advanceOwnerWellbeingTick` (`engine/labor-system.ts:347-392`),
  `addOwnerHours` (`tools/registry/info-common.ts:39-52`) - confirmed.
- F04-3: `finance.ts:2392-2396,2553`; `offFarmWageCents`
  (`engine/ancillary-income.ts:96-104`) - confirmed.
- F04-4: `observe.ts:1697-1713`; `ownerStatusPayload`
  (`engine/wellbeing-system.ts:388-451`) - confirmed.
- New: day-scoped `customCompletionKey` (`finance.ts:2526-2538,2744-2750`)
  vs the day-independent `customWorkCompletionKey`
  (`engine/finance.ts:228-233`) - NEW-01, superseded to F57-01.

Could not re-verify: any runtime payout/rejection sequence; no dispatcher
probe was authorized and none was run. Runtime: not re-probed.

Queries used: grep
`record_ancillary_income|ownerHourConflict|offFarmWageCents|cappedAncillaryIncomeCents|seasonAncillaryRemainingCents|completedHarvestWorkEvidence`
over `src/farmbench`; grep `workedHoursToday|ownerHoursForState|ownerStatusPayload`;
grep `customWorkCompletionKey|customCompletionKey`; grep
`OWNER_OPERATOR_BANDS|ownerWorkOutcome` in `engine/labor.ts`; reads of
`tools/registry/finance.ts`, `engine/ancillary-income.ts`,
`engine/scheduler/capacity.ts`, `engine/wellbeing-system.ts`,
`engine/labor-system.ts`, `engine/custom-job-market.ts`, `engine/finance.ts`
and `lat.md/community-welfare.md`, `lat.md/enterprise-economics.md`.

Evidence-class summary: 5 source-verified findings (4 originals + 1 new);
0 committed-artifact, 0 runtime-probed, 0 historical; 0 invalidated,
1 superseded (NEW-01 -> F57-01), 0 needs-runtime.
