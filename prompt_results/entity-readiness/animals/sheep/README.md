# Sheep flock entity audit (source-only)

Audit of FarmBench's `sheep` animal ("Sheep") as one end-to-end flock enterprise.
Ruleset: `realism_v1` (the only mode). Recorded persona: seed `7`, default opening
scenario, 365-day horizon, 8-80 head flock. No seed was run: runtime behavior is
**not re-probed** (no dispatcher probe, no live model provider, no full test suite,
per the re-run rules).

## Verdict

- **Overall: Partially functional.**
- **Technical support: partial.** Acquisition, housing/grazing, ration + copper
  trap, heat/flystrike, treatments/withdrawal, 147-day gestation with 1.5 litter,
  wool clip, lamb/wool grading, cull classification, manure and deadstock gates
  are implemented and wired. Two copper-settlement defects, a re-breeding age
  gate, and several dead/aliased surfaces keep it short of fully functional.
- **Economic viability: not verified.** Prices are provisional catalog anchors
  (lamb 180 c/lb, wool 113 c/lb, 25,000 c/head) and no fixed-seed 365-day run was
  executed. No profitability claim is made.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 5 |
| Low | 14 |

## Stage index

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Fully functional (source) |
| 2 | Housing and siting | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional |
| 3 | Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional |
| 4 | Weather and thermal conditions | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional |
| 5 | Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional |
| 6 | Breeding and lifecycle timing | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | Partially functional |
| 7 | Daily management chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Partially functional |
| 8 | Products and quality grading | [stage-08-products-grading.md](stage-08-products-grading.md) | Partially functional |
| 9 | Sell or cull, price by quality | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) | Fully functional (source) |
| 10 | Byproducts and manure | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) | Fully functional (source) |
| 11 | Death, disposal, disease failure | [stage-11-death-disposal.md](stage-11-death-disposal.md) | Partially functional |
| 12 | Profit, invariants, repeatability | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Not verifiable (economic); partial technical |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md); what was and
was not verified is in [verification.md](verification.md).

## Evidence classes

Every material claim is labelled **source-verified** (read from current source),
**committed-artifact** (a checked-in artifact, dated evidence only),
**runtime-probed** (none in this audit) or **historical** (prior report, not
current authority). Source-derived arithmetic can prove an impossibility; it
cannot prove a dispatcher path succeeds.
