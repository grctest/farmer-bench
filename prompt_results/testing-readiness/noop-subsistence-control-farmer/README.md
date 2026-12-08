# No-op / subsistence control farmer

Audit of the baseline control: an agent that only advances phases and days.
It establishes the score floor, verifies Night settlement/upkeep/bankruptcy
still run, and gives other scenarios a reference point.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe was
authorized; no model provider invoked).

## Verdict: Partially functional

The phase clock, canonical tick order, Night settlement, upkeep accrual,
bankruptcy gate and dual-basis scoring are implemented and wired. The no-op
driver advances the full 365-day year through the dispatcher and stops on
bankruptcy. The control is **not** fully functional as a persisted reference:
the default no-op `farmbench run` does not create a scored run archive, and
the driver never calls `reflect`.

## Technical vs economic result

- **Technical:** four phases per day, 1,460 ticks per crop year, invariants
  checked on the Night-close cadence, bankruptcy freezes the clock.
- **Economic:** the no-op has no revenue but still pays fixed costs, so its
  NAV should be at or below the opening mark. The exact terminal NAV is **not
  re-probed**; the committed `docs/reference/scripted-year-baseline.json`
  describes the scripted driver, not the no-op, and is not a profitability
  claim for it.

## Enhancement pass

Re-verified against current source (`dispatcher-scripted.ts`, `run.ts`,
`clock.ts`, `phase-advance.ts`, `dispatcher.ts`, `README.md`): 2 confirmed,
1 corrected, 0 invalidated, 1 new (Low). The persistence gap and missing
bankruptcy outcome still hold; F-10-01 was corrected for the current result
shape (optional provenance labels) and its fix needs the terminal state/score
to reuse `persistScoredRun`. NEW-01 notes the control never exercises
multi-day sleep. See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

- [stage-clock-and-tick.md](stage-clock-and-tick.md)
- [stage-night-settlement-and-bankruptcy.md](stage-night-settlement-and-bankruptcy.md)
- [stage-score-and-persistence.md](stage-score-and-persistence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
