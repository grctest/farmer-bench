# Swine herd entity audit (source-only)

Audit of FarmBench's `swine` animal ("Swine") as one end-to-end herd enterprise.
Ruleset: `realism_v1` (the only mode). Recorded persona: seed `7`, default opening
scenario, 365-day horizon, a 0-100 head herd with at most 8 sows. No seed was run:
runtime behavior is **not re-probed** (no dispatcher probe, no live model provider,
no full test suite, per the re-run rules).

## Verdict

- **Overall: Partially functional.**
- **Technical support: partial.** Acquisition with the 100-head/8-sow caps,
  three distinct facility rows, four-part ration and omission penalty, heat/water/
  ventilation levers, reportable-disease orders with a 3-mile/30-day lock,
  treatments/withdrawals, 114-day gestation with a 10-piglet litter, 160-day sow
  interval, grade-derived pork settlement, aged-sow cull, manure and deadstock
  gates are implemented and wired. Early vet clearance of a reportable lock, a
  fail-open radius for a second swine herd, a dead mycotoxin hazard table and a
  sow-count stamp are the main gaps.
- **Economic viability: not verified, and negative for buy-to-finish at the published anchors.**
  At 30,000 c/head purchase and 75 c/lb pork, a 140 kg market hog is worth
  ~23,149 c (308.6 lb) before feed - a source-derived loss. A 5,000 c piglet
  finished on ~300 kg feed at 30 c/kg (~9,000 c) could clear ~9,000 c. This is
  arithmetic on provisional prices, not a run result.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 7 |
| Low | 6 |

## Stage index

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Partially functional |
| 2 | Housing and siting | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional |
| 3 | Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional |
| 4 | Weather and thermal | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional |
| 5 | Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional |
| 6 | Breeding and lifecycle timing | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | Partially functional |
| 7 | Daily chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Partially functional |
| 8 | Products and quality grading | [stage-08-products-grading.md](stage-08-products-grading.md) | Partially functional |
| 9 | Sell or cull, price by grade | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) | Fully functional (source) |
| 10 | Byproducts and manure | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) | Fully functional (source) |
| 11 | Death, disposal, disease failure | [stage-11-death-disposal.md](stage-11-death-disposal.md) | Partially functional |
| 12 | Profit, invariants, repeatability | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Not verifiable (economic); partial technical |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md); method and
limits are in [verification.md](verification.md).

## Evidence classes

Every material claim is **source-verified**, **committed-artifact**,
**runtime-probed** (none here) or **historical** (prior report, not current
authority). Source-derived arithmetic can prove an impossibility; it cannot prove
a dispatcher path succeeds.
