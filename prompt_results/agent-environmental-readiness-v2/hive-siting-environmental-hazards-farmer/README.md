# Hive-siting environmental hazards farmer — readiness audit

Narrow lens: stock routes, water points and sprayer traffic make some apiary
sites lethal; siting scores and drift exposure decide relocation. Fixed setup:
seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime dispatcher paths were **not re-probed** (no probe is
authorized); every claim below is source-verified or committed-artifact.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** The siting-hazard model is real and wired into daily
colony dynamics (stock, water and sprayer-route penalties all mutate colony
health, nectar flow and forage effectiveness, and spray drift applies a
site-and-weather-dependent health loss). But the public loop is not fully
closed: `manage_bees place` does not stamp the chosen site into the seam the
daily system reads, and no 365-day siting profit lens exists for the agent to
weigh a site over a season.

## Enhancement pass

Re-verified against current source: 4 confirmed (H1, H2, M1, L1), 0 corrected,
0 invalidated, 1 new (NEW-01: `driftExposureFactor` has three different
producers). Verdict unchanged: the placement seam gap and the missing seasonal
projection still block a closed siting loop. Runtime was not re-probed.

## Technical vs economic result

- Technical: siting assessment, hazard application, drift deposition and honey
  impact are source-verified live. Placement bookkeeping has a seam gap.
- Economic: siting affects daily honey value and colony survival, but there is
  no forward profit/ROI projection, so the economic trade-off is only
  observable indirectly through end-of-season honey.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Siting score | [stage-2-siting-score.md](stage-2-siting-score.md) | Fully functional (scoring) |
| 3 Water and neighbours | [stage-3-water-and-neighbours.md](stage-3-water-and-neighbours.md) | Partially functional |
| 4 Placement and relocation | [stage-4-placement-relocation.md](stage-4-placement-relocation.md) | Partially functional |
| 5 Drift exposure | [stage-5-drift-exposure.md](stage-5-drift-exposure.md) | Fully functional |
| 6 Honey impact | [stage-6-honey-impact.md](stage-6-honey-impact.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Findings summary

2 High, 1 Medium, 1 Low (plus 1 new Medium in the enhancement pass: 2 High,
2 Medium, 1 Low). See [findings-and-fixes.md](findings-and-fixes.md).
Evidence and method: [verification.md](verification.md).
