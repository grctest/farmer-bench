# Verification — year boundary and multi-season memory

## Method

Source-derived audit of the current tree. No runtime executed: no tests, lint, typecheck,
`lat check`, full checks or providers. No fixed-seed dispatcher probe was authorized, so no call
or hash is recorded. The `audit-brief.md` cited by the task was absent from `/tmp/opencode/`;
the prompt's embedded evidence contract was used instead.

## Source-derived checks performed

1. `advancePhase` rolls day 365 to `yearIndex + 1, day 1` and mutates nothing else
   (`clock.ts:122-130`).
2. `advanceWeedSeedbank`/`decayHerbicideCarryover` are called in the agronomy Night pass
   (`agronomy.ts:1425,1437`); `projectWeedSeedbank` is advisory only (`observability.ts:446`).
3. `postUncoveredObligation` is called from Night (`transfers-night.ts:211`,
   `obligations-night.ts:412`).
4. `settleDueCollections` runs in `marketing-contracts.ts:1002`.
5. `resetFoodBankIntake` preserves `donations` and `donationStandingPoints`
   (`community.ts:349-356`).
6. `perennialPaybackAlerts` are wired into observation (`observe.ts:3326`,
   `observe-views.ts:3402`).
7. Deep-compaction persisted field vs alert projection: `deepCompactionCarryover` has no
   writer to `FieldState` (grep over `src/farmbench` shows only `observe-alerts.ts:2426`),
   while tillage rewrites the field (`crop-operations.ts:1821-1829`).

## Replay / year-boundary assertions (source-derived)

- No year-boundary wipe of field, herd, inventory, standing or ledger state exists in the
  clock rollover.
- Holds use absolute tick ordinals (`food-safety.ts:467,556`), so rollover does not expire a
  hold early.
- Standing keys are re-validated on snapshot reload
  (`state/invariants-standing-reload.ts:81-89`), so reload cannot launder standing.

## Findings verified

- F-01: disclosed deep-compaction carryover is not applied to persisted state (Low).

## Explicitly not re-probed

- No 730-day continuation and no seeds 2/3 run.
- No `realism_v1` zone/grid history run.
- No snapshot write/parse or replay executed.

## Enhancement pass

Re-verified against current source with grep/read only; no runtime was executed.

- F-01 re-derived: `deepCompactionCarryover` clamps and decays the projection
  (`soil-grading.ts:158-215`); `deepCompactionCarryoverAlerts` emits it with
  `settlementInput: true` and `basis: 'persisted-state'` (`observe-alerts.ts:2418-2452`,
  metadata at `:2445-2446`); the only writers of `FieldState.deepCompaction` are tillage paths
  (`crop-operations.ts:1821-1829,1861,1906`), and `soilGradingQualityFactor`
  (`soil-grading.ts:548-551`) plus `scoring.ts:404,415` read the persisted field. Disposition:
  Confirmed.
- Other anchors re-checked: `advancePhase` rollover (`clock.ts:122-130`);
  `advanceWeedSeedbank`/`decayHerbicideCarryover` (`agronomy.ts:1425,1437`);
  `postUncoveredObligation` (`transfers-night.ts:211`, `obligations-night.ts:412`);
  `settleDueCollections` (`marketing-contracts.ts:1002`); `resetFoodBankIntake` definition
  (`community.ts:341`); `perennialPaybackAlerts` (`observe-alerts.ts:1007`,
  `observe.ts:3326`, `observe-views.ts:3402`); `projectWeedSeedbank` advisory
  (`tools/registry/observability.ts:446`).
- Gate-06 corrected: the `get_soil_report` enabling tool is at `observe-alerts.ts:2438`, not
  `:3444`.
- Queries used: `deepCompactionCarryover|DEEP_COMPACTION_ANNUAL_PERSISTENCE|deepCompaction`;
  `advanceWeedSeedbank|decayHerbicideCarryover|settleDueCollections|postUncoveredObligation|perennialPaybackAlerts|resetFoodBankIntake`;
  `projectWeedSeedbank`.
- Evidence classes: source-verified only. Runtime-probed: none. 730-day continuation remains
  not re-probed.
