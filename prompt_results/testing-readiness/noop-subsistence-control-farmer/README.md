# No-op / subsistence control farmer

Source-only audit of the deliberate do-nothing control: advance phases and days
until day 365 with no farming actions, and check that the phase clock, Night
settlement, upkeep debt, bankruptcy gate, score floor and persistence behave as
documented.

Fixed setup described by the prompt: seed 1, single shipped ruleset
(`realism_v1`), 365-day horizon, only `end_phase`, `end_day`, `reflect` and
sleep. **Runtime: not re-probed.** Per the overnight re-run rules no app,
dispatcher probe, test suite or live model provider was run; exact terminal NAV
and outcome for seed 1 are not measured here.

## Verdict: Control behaves as designed; no High or Medium defect found

The no-op loop advances every phase through the canonical tick, runs the
ordered Night finance composer once per day, freezes on bankruptcy, and scores
on the documented dual-basis rule. Four Low findings concern what the control
does *not* expose or exercise: the result envelope drops the NAV basis and
bankruptcy reason, the control never touches persistence, `reflect`/sleep are
not exercised, and the committed reference artifact still says
`ruleset: "standard"`. See [findings-and-fixes.md](findings-and-fixes.md).

## Technical vs economic result

- **Technical:** `runDispatcherNoopYears` calls only `end_phase` (or `end_day`
  in a reflection window) until `years * 1460` ticks elapse or
  `bankruptcyReason` is non-null (`src/farmbench/runner/dispatcher-scripted.ts:35-111`).
  `runTick` advances the clock first and runs the exact canonical system set
  (`src/farmbench/engine/tick.ts:87-120,127-163`).
- **Economic:** this is a floor, not a profitability claim. The committed
  no-op baseline for seed 1 is NAV 12,083,605 cents against a 35,110,638-cent
  opening (`src/farmbench/validity/baselines.ts:110-133`), i.e. a large loss
  from unpaid obligations and no revenue. The published scripted-year artifact
  is likewise unprofitable on seeds 1-3 (`docs/reference/scripted-year-baseline.json:14-45`).

## Documents

- [stage-clock-and-tick.md](stage-clock-and-tick.md)
- [stage-night-settlement-and-bankruptcy.md](stage-night-settlement-and-bankruptcy.md)
- [stage-score-and-persistence.md](stage-score-and-persistence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
