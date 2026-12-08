# Egg-shell-quality farmer audit

Lens: shell quality scales egg revenue while a guide-matrix premium may never reach price.
Entity: layer flock → eggs lot → livestock product sale.

## Verdict

- **Overall: Fully functional.**
- **Technical support: Fully functional.** `eggShellQualityMultiplier`, the lot `gradeMultiplier`
  and the housing guide premium all have live callers that feed the same revenue number.
- **Economic result: Fully functional.** Free-range housing pays a 1.12 egg premium and shell
  quality and lot grade scale the payable price. One published alias (`RANGE_EGG_PREMIUM_PCT`)
  has no caller, and the shell default of 96% quietly caps flocks without a recorded shell value.

No dispatcher probe was run; all claims are source-derived.

## Enhancement pass

- **Verdict:** original verdict Fully functional -> enhanced verdict Fully functional
  (unchanged; the economic transmission still holds).
- **Counts:** 2 confirmed / 0 corrected / 1 invalidated / 1 new.
- F19-1 is invalidated: `RANGE_EGG_PREMIUM_PCT` is read at `grazing.ts:1010`. NEW-01 adds a
  Medium: `eggShellQualityMultiplier(state)` prices every egg sale from *all* stored egg lots
  (`registry-livestock-sales.ts:557-558`), not the lots being sold. See
  [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | File | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Shell quality | [stage-2-shell-quality.md](stage-2-shell-quality.md) | Functional |
| 3 Grade multiplier | [stage-3-grade-multiplier.md](stage-3-grade-multiplier.md) | Functional |
| 4 Housing guide | [stage-4-housing-guide.md](stage-4-housing-guide.md) | Functional |
| 5 Range premium | [stage-5-range-premium.md](stage-5-range-premium.md) | Functional (alias dead) |
| 6 Public sale | [stage-6-public-sale.md](stage-6-public-sale.md) | Functional |
| 7 Quality payoff | [stage-7-quality-payoff.md](stage-7-quality-payoff.md) | Functional (source-derived) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Functional (magnitude not probed) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
