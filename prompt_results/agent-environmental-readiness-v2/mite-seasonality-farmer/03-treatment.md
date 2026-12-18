# Stage 3 - Treatment

Question: does `manage_bees treat` actually reduce mites and impose a
withdrawal period, gated by the guard? Source-verified; no runtime probe was run.

## What works

- Routing: `manage_bees` (`src/farmbench/tools/livestock/apiary.ts` 42-54)
  dispatches `action === 'treat'` to `manageBeesTreat`
  (`src/farmbench/tools/livestock/registry-livestock-bees.ts` 211), which is
  implemented at `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
  564-840.
- Guards before mutation: apiary chore labour (`beeChoreBlocked`, 570-571);
  an already-running treatment or withdrawal (588-597); honey on the hive
  without `force` (598-612, `LABEL_VIOLATION` with catalog-derived withdrawal
  days); catalog rules and the `mite-treatment` product plus its unit (613-650);
  positive-cost and inventory checks (651-674).
- Effects: consumes one dose and books chemical/inventory (689-694, 764-780);
  applies the immediate efficacy to the colony (`miteLevelAfterTreatment`,
  675-677, 737); stamps `miteTreatment` with the start tick, starting level,
  accumulated growth and `immediateKnockdownApplied` (743-748); sets
  `honeyWithdrawalUntilTick = now + (mite_treatment_days + mite_post_treatment_withdrawal_days) * 4`
  (678-681, 749) - 42 + 14 = 56 days from `apiary.json` 20-21.
- The engine then runs the treatment cycle every phase: growth is suppressed
  for the window (`apiary-quality.ts#varroaTreatmentGrowthFactor` 111-124), the
  48-hour immediate knockdown is available (`bees.ts` 1424-1430, already
  applied by the tool), the cumulative efficacy settles at
  `mite_treatment_days * 4` ticks (`bees.ts` 1431-1436), and the treatment
  state clears. `tests/unit/engine/bees.test.ts` 298-353 covers the cycle.
- Withdrawal is enforced on all honey sale outlets through
  `apiarySaleBlocked` and the lot hold (see stage 6).

## Gaps for an agent

- The 42-day growth-suppression window is `VARROA_TREATMENT_WINDOW_DAYS`, a
  separate hardcoded constant, not `rules.mite_treatment_days`; at the
  window-edge tick, growth is applied before the final knockdown adds it back
  (Medium, M1).
- The tool returns the immediate post-treatment level (`miteLevelAfterTreatment`,
  818, 822) and `cumulativeEfficacyPct` (817), but not an expected level at the
  end of the cumulative cycle before the agent buys the dose - a minor readout
  gap, not carried as a numbered finding.
- `treatmentDueDay` is `day + 42`, which can exceed 365 without a year index
  (Low, L7).
- `calibratedTreatmentEfficacyPct` is persisted but never read (Low, L5).

## Verdict

**Reachable and functional**: treatment validates, charges, knocks mites down,
suppresses growth for the window and imposes a real 56-day withdrawal. The
residual defect is the hardcoded window coupling (M1), not reachability.
