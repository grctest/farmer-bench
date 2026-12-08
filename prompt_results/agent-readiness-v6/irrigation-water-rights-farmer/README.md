# Irrigation and water-rights farmer audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon. Source-only audit; runtime **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass). Water rights, irrigation completion, VRI, sensors, frost protection, winterisation and burst-pipe outcomes are implemented with real engine symbols and Night callers. But irrigation accounting is inconsistent: the permit and pumping energy are charged on the **ordered/applied** millimetres while soil water is credited on the **acre-weighted effective** millimetres after VRI, stage, uniformity and setback multipliers. That both wastes paid water under VRI and credits more soil water than was pumped at peak stages.

- Technical result: **Partially functional**.
- Economic result: **Not established** (no fixed-seed 365-day run).

## Enhancement pass

Re-verified against current source: 3 original findings -> 3 confirmed (F27-01 High, F27-02 Medium, F27-03 Low), 0 corrected, 0 invalidated, 0 new. Verdict unchanged.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Rights](stage-2-rights.md)
3. [Scheduling](stage-3-scheduling.md)
4. [Precision water](stage-4-precision-water.md)
5. [Frost and winter](stage-5-frost-winter.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)

## Evidence basis

Source under `src/farmbench` read directly; docs under `lat.md/` (non-test) plus README/CHANGELOG. No tests, check chain, provider or lat CLI were run.
